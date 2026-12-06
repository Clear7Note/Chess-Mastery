/**
 * Lesson compiler: turns authored lesson data into concrete, verified positions.
 * It is the single gate between content and the player — if a position, move, line or
 * annotation is not legal on the actual board, it is reported here and never shown as fact.
 */
import { START_FEN, normSan, playLine, tryChess, tryMove, validatePosition, type Move } from '../chess/core';
import { resolveAnnotations } from '../board/annotations';
import type { Beat, Lesson, MoveExplanation, Step } from './schema';

export interface CompiledStep {
  step: Step;
  index: number;
  /** position shown when the step starts */
  fen: string;
  /** position the step leaves behind (after its demonstrated / correct move and reply) */
  fenEnd: string;
  /** for demo/move: the main move and optional reply, already validated */
  main?: Move;
  reply?: Move;
  /** position after the main move but before the reply */
  fenAfterMain?: string;
  /** sequence moves */
  seq?: { move: Move; fen: string }[];
  /** calc: final position of the visualised line */
  calcFen?: string;
  calcMoves?: Move[];
  orient: 'w' | 'b';
}

export interface CompileResult { steps: CompiledStep[]; errors: string[]; warnings: string[] }

export function resolveStart(spec: string | undefined, fallback: string): { fen: string; error?: string } {
  if (!spec) return { fen: fallback };
  const s = spec.trim();
  if (/^\d+\./.test(s)) {
    const r = playLine(START_FEN, s);
    if (!r.ok) return { fen: fallback, error: r.error };
    return { fen: r.fens[r.fens.length - 1] };
  }
  const v = validatePosition(s);
  if (!v.ok) return { fen: fallback, error: `Illegal position "${s}": ${v.error}` };
  return { fen: tryChess(s)!.fen() };
}

export function compileLesson(lesson: Lesson): CompileResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const steps: CompiledStep[] = [];
  let current = START_FEN;
  let orient: 'w' | 'b' = 'w';

  lesson.steps.forEach((step, index) => {
    const where = `${lesson.id} step ${index + 1} (${step.kind}${step.title ? `: ${step.title}` : ''})`;
    const err = (m: string) => errors.push(`${where}: ${m}`);
    const start = resolveStart(step.fen, current);
    if (start.error) err(start.error);
    const fen = start.fen;
    if (step.fen) orient = step.orient ?? (fen.split(' ')[1] === 'b' ? 'b' : 'w');
    if (step.orient) orient = step.orient;
    const cs: CompiledStep = { step, index, fen, fenEnd: fen, orient };

    const checkBeats = (beats: Beat[] | undefined, onFen: string, label: string) => {
      for (const b of beats ?? []) for (const e of resolveAnnotations(b.ann, onFen).errors) err(`${label}: ${e}`);
    };
    const checkLine = (from: string, line: string, label: string) => { const r = playLine(from, line); if (!r.ok) err(`${label}: ${r.error}`); return r; };
    const checkEx = (ex: MoveExplanation | undefined, from: string) => {
      if (!ex) return;
      for (const a of ex.alternatives ?? []) {
        const c = tryChess(from)!;
        if (!tryMove(c, a.san)) err(`explanation alternative ${a.san} is illegal`);
        else if (a.line) checkLine(from, a.line, `alternative ${a.san} line`);
      }
      for (const l of ex.deep?.lines ?? []) checkLine(from, l.moves, `deep line "${l.name}"`);
    };
    const playMain = (san: string, label: string): Move | null => {
      const c = tryChess(fen)!;
      const m = tryMove(c, san);
      if (!m) { err(`${label} "${san}" is illegal in ${fen}`); return null; }
      if (normSan(m.san) !== normSan(san)) warnings.push(`${where}: ${label} written "${san}" but canonical SAN is "${m.san}"`);
      cs.main = m; cs.fenAfterMain = c.fen(); cs.fenEnd = c.fen();
      return m;
    };
    const playReply = (reply: { move: string; beats: Beat[] } | undefined) => {
      if (!reply || !cs.fenAfterMain) return;
      const c = tryChess(cs.fenAfterMain)!;
      const m = tryMove(c, reply.move);
      if (!m) { err(`reply "${reply.move}" is illegal after ${cs.main?.san}`); return; }
      cs.reply = m; cs.fenEnd = c.fen();
      checkBeats(reply.beats, cs.fenEnd, 'reply beat');
    };

    checkBeats(step.beats, fen, 'beat');

    switch (step.kind) {
      case 'demo': {
        if (playMain(step.move, 'demo move')) { checkBeats(step.after, cs.fenAfterMain!, 'after-move beat'); checkEx(step.ex, fen); playReply(step.reply); }
        break;
      }
      case 'sequence': {
        const c = tryChess(fen)!;
        cs.seq = [];
        for (const sm of step.moves) {
          const m = tryMove(c, sm.san);
          if (!m) { err(`sequence move "${sm.san}" is illegal (after ${cs.seq.map((x) => x.move.san).join(' ') || 'start'})`); break; }
          cs.seq.push({ move: m, fen: c.fen() });
          for (const e of resolveAnnotations(sm.ann, c.fen()).errors) err(`sequence annotation: ${e}`);
        }
        cs.fenEnd = c.fen();
        break;
      }
      case 'move': {
        if (!step.accept.length) err('no accepted move');
        if (step.hints.length < 3) warnings.push(`${where}: fewer than 3 progressive hints`);
        step.accept.forEach((a, i) => {
          const c = tryChess(fen)!;
          if (!tryMove(c, a.san)) err(`accepted move "${a.san}" is illegal in ${fen}`);
          if (i === 0) playMain(a.san, 'accepted move');
        });
        for (const w of step.wrong ?? []) {
          const c = tryChess(fen)!;
          if (!tryMove(c, w.san)) err(`"wrong" move "${w.san}" is illegal in ${fen}`);
          else if (w.line) checkLine(fen, w.line, `refutation line for ${w.san}`);
          if (step.accept.some((a) => normSan(a.san) === normSan(w.san))) err(`${w.san} is both accepted and wrong`);
        }
        checkEx(step.ex, fen);
        playReply(step.reply);
        break;
      }
      case 'squares': {
        const c = tryChess(fen)!;
        for (const s of step.answer) {
          if (!/^[a-h][1-8]$/.test(s)) err(`bad answer square ${s}`);
          else if (step.what === 'pieces' && !c.get(s as never)) err(`answer ${s} has no piece on it`);
        }
        for (const e of resolveAnnotations(step.revealAnn, fen).errors) err(`reveal annotation: ${e}`);
        break;
      }
      case 'choice': {
        const n = step.options.filter((o) => o.correct).length;
        if (n === 0) err('no correct option');
        if (!step.multi && n > 1) err('single-choice question has several correct options');
        break;
      }
      case 'candidates': {
        for (const m of step.moves) {
          const c = tryChess(fen)!;
          if (!tryMove(c, m.san)) { err(`candidate "${m.san}" is illegal`); continue; }
          if (m.line) checkLine(fen, m.line, `candidate ${m.san} line`);
          for (const e of resolveAnnotations(m.ann, c.fen()).errors) err(`candidate ${m.san} annotation: ${e}`);
        }
        break;
      }
      case 'calc': {
        const r = checkLine(fen, step.line, 'visualisation line');
        cs.calcMoves = r.moves; cs.calcFen = r.fens[r.fens.length - 1] ?? fen;
        if (r.ok) {
          checkBeats(step.reveal, cs.calcFen, 'reveal beat');
          const q = step.question;
          if (q.type === 'move') for (const a of q.accept) { const c = tryChess(cs.calcFen)!; if (!tryMove(c, a)) err(`calc answer move "${a}" is illegal in the final position`); }
          if (q.type === 'choice' && !q.options.some((o) => o.correct)) err('calc question has no correct option');
        }
        break;
      }
      case 'play': {
        const c = tryChess(fen)!;
        if (c.isGameOver()) err('play step starts from a finished game');
        break;
      }
      default: break;
    }
    steps.push(cs);
    current = cs.fenEnd;
  });

  if (!lesson.steps.some((s) => s.kind === 'review')) warnings.push(`${lesson.id}: no review/principle step`);
  return { steps, errors, warnings };
}

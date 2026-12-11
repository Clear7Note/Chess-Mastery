/**
 * Content validation: the gate every lesson must pass before it is shown as checked.
 *
 *   1. Rules (chess.js): every position, move, line and annotation must be legal on the real board.
 *   2. Engine (Stockfish): every claim about move quality is compared with search.
 *        - accepted answers must be among the best moves
 *        - moves the lesson calls wrong must actually lose something
 *        - "only move" exercises must have a clearly unique solution
 *        - forced mates must be forced
 *
 *   npm run validate:content            all lessons, depth 14
 *   npm run validate:content -- --lesson b1-m3-forks --depth 18
 *   npm run validate:content -- --rules-only
 */
import { writeFileSync } from 'node:fs';
import { resolveAnnotations } from '../src/board/annotations';
import { Chess, START_FEN, playLine, sanTokens, tryChess, tryMove, uciOf } from '../src/chess/core';
import { compileLesson } from '../src/content/compile';
import { CONCEPT_BY_ID } from '../src/content/concepts';
import { DIAGNOSTIC_ITEMS } from '../src/content/diagnostic';
import { ENDGAME_EXERCISES, ENDGAME_RULES, materialLead, pawnOnRank, startsOf } from '../src/content/endgames';
import { LESSONS } from '../src/content/index';
import { MODEL_GAMES } from '../src/content/modelGames';
import { OPENINGS } from '../src/content/openings';
import type { Verdict } from '../src/content/schema';
import { createNodeEngine } from '../src/engine/node';
import { lossBetween } from '../src/engine/judge';
import { formatScore, scoreFor, type EngineLine, type UciEngine } from '../src/engine/uci';

const arg = (name: string, def?: string) => { const i = process.argv.indexOf('--' + name); return i >= 0 ? process.argv[i + 1] : def; };
const only = arg('lesson');
const depth = parseInt(arg('depth', '14')!, 10);
const rulesOnly = process.argv.includes('--rules-only');

let engine: UciEngine | null = null;
const cache = new Map<string, EngineLine[]>();
/** Kings and pawns only: evaluations settle late (a win is often a race many moves long) and searching is cheap, so look deeper. */
/** A step may ask for a deeper search than the standard one (never a shallower one). */
let stepDepth = 0;
const depthFor = (fen: string) => Math.max(stepDepth, /[qrbnQRBN]/.test(fen.split(' ')[0]) ? depth : Math.max(depth, 22));
/**
 * Start every lesson, study and exercise from a clean engine. The search reuses what it remembers from earlier positions,
 * so without this the same lesson can get slightly different scores in a full run and when checked on its own.
 */
const fresh = () => { cache.clear(); engine?.newGame(); };
async function top(fen: string, n = 6): Promise<EngineLine[]> {
  const k = `${fen}|${n}|${depthFor(fen)}`;
  if (process.env.VDEBUG) console.log('top', fen, n);
  if (!cache.has(k)) cache.set(k, (await engine!.analyze(fen, { depth: depthFor(fen), multipv: n })).lines);
  return cache.get(k)!;
}
async function lossOf(fen: string, san: string): Promise<{ loss: number; best: EngineLine; played: EngineLine; rank: number } | null> {
  const c = tryChess(fen); if (!c) return null;
  const m = tryMove(c, san); if (!m) return null;
  const uci = uciOf(m);
  const mover = fen.split(' ')[1] === 'b' ? 'b' : 'w';
  const lines = await top(fen);
  if (!lines.length) return null;
  let played = lines.find((l) => l.pv[0] === uci);
  const rank = played ? lines.indexOf(played) + 1 : 99;
  if (!played) {
    const k = `${fen}|only|${uci}|${depthFor(fen)}`;
    if (process.env.VDEBUG) console.log('only', fen, uci);
    if (!cache.has(k)) cache.set(k, (await engine!.analyze(fen, { depth: depthFor(fen), multipv: 1, searchmoves: [uci] })).lines);
    played = cache.get(k)![0];
  }
  if (!played) return null;
  let loss = lossBetween(lines[0], played, mover);
  // Against a bare king, two decisively winning evaluations differ only in how far the search happened to see.
  const placement = fen.split(' ')[0];
  const defenderBare = !(mover === 'w' ? /[qrbnp]/ : /[QRBNP]/).test(placement);
  if (defenderBare && scoreFor(played, mover) >= 500 && scoreFor(played, mover) < 50000 && scoreFor(lines[0], mover) < 50000) loss = 0;
  return { loss, best: lines[0], played, rank };
}
const bestSan = (fen: string, l: EngineLine) => { const c = new Chess(fen); const m = tryMove(c, l.pv[0]); return m ? m.san : l.pv[0]; };

const VERDICT_MAX: Partial<Record<Verdict, [number, number]>> = { best: [45, 90], good: [90, 140], playable: [150, 220] };
const VERDICT_MIN: Partial<Record<Verdict, [number, number]>> = { inferior: [15, 0], mistake: [70, 30] };

interface Report { id: string; errors: string[]; warnings: string[]; checks: number }

async function validate(): Promise<Report[]> {
  const out: Report[] = [];
  for (const lesson of LESSONS) {
    if (only && lesson.id !== only) continue;
    const comp = compileLesson(lesson);
    const rep: Report = { id: lesson.id, errors: [...comp.errors], warnings: [...comp.warnings], checks: 0 };
    out.push(rep);
    if (rulesOnly || comp.errors.length) continue;
    fresh();
    for (const cs of comp.steps) {
      const step = cs.step;
      stepDepth = (step.kind === 'move' || step.kind === 'candidates') && step.depth ? step.depth : 0;
      // a deeper check starts from a clean engine: what the search remembers from the shallower checks before it would cut it short
      if (stepDepth) { engine?.newGame(); for (const k of [...cache.keys()]) if (k.startsWith(`${cs.fen}|`)) cache.delete(k); }
      const where = `${lesson.id} step ${cs.index + 1} (${step.kind}${step.title ? `: ${step.title}` : ''})`;
      const err = (m: string) => rep.errors.push(`${where}: ${m}`);
      const warn = (m: string) => rep.warnings.push(`${where}: ${m}`);
      const verdictCheck = async (fen: string, san: string, verdict: Verdict, label: string) => {
        const j = await lossOf(fen, san); if (!j) return;
        rep.checks++;
        const mx = VERDICT_MAX[verdict], mn = VERDICT_MIN[verdict];
        const note = `engine: ${bestSan(fen, j.best)} ${formatScore(j.best)}, ${san} ${formatScore(j.played)} (loses ${j.loss}cp)`;
        if (mx) { if (j.loss > mx[1]) err(`${label} ${san} is called "${verdict}" but ${note}`); else if (j.loss > mx[0]) warn(`${label} ${san} is called "${verdict}"; ${note}`); }
        if (mn) { if (j.loss < mn[1]) err(`${label} ${san} is called "${verdict}" but ${note}`); else if (j.loss < mn[0]) warn(`${label} ${san} is called "${verdict}"; ${note}`); }
        if (verdict === 'wrong-plan' && j.loss <= 10 && j.rank === 1) warn(`${label} ${san} is called "wrong-plan" but it is the engine's first choice`);
      };
      const exCheck = async (fen: string, ex: { alternatives?: { san: string; verdict: Verdict }[] } | undefined) => {
        for (const a of ex?.alternatives ?? []) await verdictCheck(fen, a.san, a.verdict, 'alternative');
      };

      if (step.kind === 'demo') {
        if (step.check !== 'none' && cs.main) {
          const j = await lossOf(cs.fen, cs.main.san);
          if (j) {
            rep.checks++;
            const note = `engine prefers ${bestSan(cs.fen, j.best)} ${formatScore(j.best)}; ${cs.main.san} ${formatScore(j.played)} (loses ${j.loss}cp)`;
            if (!step.bad && j.loss > 120) err(`demonstrated move ${cs.main.san} is a mistake by search: ${note}`);
            else if (!step.bad && j.loss > 60) warn(`demonstrated move ${cs.main.san}: ${note}`);
            if (step.bad && j.loss < 50) warn(`move ${cs.main.san} is presented as a mistake but ${note}`);
          }
        }
        await exCheck(cs.fen, step.ex);
      }
      if (step.kind === 'move') {
        const policy = step.check ?? 'top';
        if (policy !== 'none') {
          for (const [i, a] of step.accept.entries()) {
            const j = await lossOf(cs.fen, a.san); if (!j) continue;
            rep.checks++;
            const grade = a.grade ?? (i === 0 ? 'best' : 'good');
            const [soft, hard] = grade === 'best' ? [45, 90] : [90, 140];
            const note = `engine: ${bestSan(cs.fen, j.best)} ${formatScore(j.best)}, ${a.san} ${formatScore(j.played)} (loses ${j.loss}cp)`;
            if (j.loss > hard) err(`accepted move ${a.san} (${grade}) is not good enough; ${note}`);
            else if (j.loss > soft) warn(`accepted move ${a.san} (${grade}); ${note}`);
            if (step.mateIn && i === 0) {
              const mover = cs.fen.split(' ')[1] === 'b' ? 'b' : 'w';
              const mate = j.played.mate === undefined ? null : (mover === 'w' ? j.played.mate : -j.played.mate);
              if (mate === null || mate <= 0 || mate > step.mateIn) err(`claims mate in ${step.mateIn} with ${a.san}, engine says ${formatScore(j.played)}`);
            }
          }
          for (const w of step.wrong ?? []) {
            const j = await lossOf(cs.fen, w.san); if (!j) continue;
            rep.checks++;
            const note = `engine: best ${bestSan(cs.fen, j.best)} ${formatScore(j.best)}, ${w.san} ${formatScore(j.played)} (loses ${j.loss}cp)`;
            if (w.soft) { if (j.loss < 5 && j.rank === 1) warn(`move ${w.san} is marked as a soft error but it is the engine's first choice; ${note}`); continue; }
            if (j.loss < 25) err(`move ${w.san} is marked wrong but search finds it fine (mark it soft if this is a judgement of principle); ${note}`);
            else if (j.loss < 50) warn(`move ${w.san} is marked wrong; ${note}`);
          }
          if (policy === 'unique') {
            const mover = cs.fen.split(' ')[1] === 'b' ? 'b' : 'w';
            const lines = await top(cs.fen);
            const c = new Chess(cs.fen);
            const acceptUci = new Set(step.accept.map((a) => { const cc = new Chess(cs.fen); const m = tryMove(cc, a.san); return m ? uciOf(m) : ''; }));
            const rival = lines.find((l) => !acceptUci.has(l.pv[0]));
            rep.checks++;
            if (rival && c.moves().length > 1) {
              const gap = Math.max(0, Math.min(1500, scoreFor(lines[0], mover)) - Math.max(-1500, Math.min(1500, scoreFor(rival, mover))));
              const bothMate = scoreFor(lines[0], mover) > 50000 && scoreFor(rival, mover) > 50000;
              if (!acceptUci.has(lines[0].pv[0])) err(`"unique" exercise: engine's best ${bestSan(cs.fen, lines[0])} is not an accepted answer`);
              else if (bothMate) warn(`"unique" exercise: ${bestSan(cs.fen, rival)} also mates (${formatScore(rival)})`);
              else if (gap < 60) err(`"unique" exercise: ${bestSan(cs.fen, rival)} ${formatScore(rival)} is nearly as good as the solution ${formatScore(lines[0])}`);
              else if (gap < 100) warn(`"unique" exercise: ${bestSan(cs.fen, rival)} ${formatScore(rival)} is close to the solution ${formatScore(lines[0])}`);
            }
          }
        }
        await exCheck(cs.fen, step.ex);
      }
      if (step.kind === 'candidates') for (const m of step.moves) await verdictCheck(cs.fen, m.san, m.verdict, 'candidate');
      if (step.kind === 'calc' && step.question.type === 'move' && cs.calcFen) {
        for (const a of step.question.accept) {
          const j = await lossOf(cs.calcFen, a); if (!j) continue;
          rep.checks++;
          if (j.loss > 90) err(`calculation answer ${a} loses ${j.loss}cp against ${bestSan(cs.calcFen, j.best)}`);
        }
      }
      if (step.kind === 'play') {
        const lines = await top(cs.fen, 1); const l = lines[0];
        if (l) {
          rep.checks++;
          const mover = cs.fen.split(' ')[1] === 'b' ? 'b' : 'w';
          const s = scoreFor(l, mover);
          // A lone king against king and rook (or queen) is a forced win by theory even when a shallow search shows no mate yet.
          const placement = cs.fen.split(' ')[0];
          const defender = mover === 'w' ? /[qrbnp]/ : /[QRBNP]/;
          const attacker = mover === 'w' ? /[QR]/ : /[qr]/;
          const bareKingWin = !defender.test(placement) && attacker.test(placement);
          if (step.goal.type === 'mate' && s < 50000 && s < 700 && !(bareKingWin && s >= 400)) err(`play goal is checkmate but the engine evaluation is only ${formatScore(l)}`);
          if ((step.goal.type === 'promote' || step.goal.type === 'win-material') && s < 250) err(`play goal is to win but the engine evaluation is ${formatScore(l)}`);
          if ((step.goal.type === 'draw' || step.goal.type === 'hold') && s < -90) err(`play goal is to hold but the engine evaluation is ${formatScore(l)}`);
        }
      }
    }
  }
  return out;
}

/** Evaluation of a position from one side's point of view, in centipawns (mate = very large). Handles finished games. */
async function evalFor(fen: string, color: 'w' | 'b'): Promise<number | null> {
  const c = tryChess(fen); if (!c) return null;
  if (c.isCheckmate()) return c.turn() === color ? -100000 : 100000;
  if (c.isDraw() || c.isStalemate()) return 0;
  const l = (await top(fen, 1))[0];
  return l ? scoreFor(l, color) : null;
}

/** Openings, model games and diagnostic items: the same two gates (rules, then engine) as lessons. */
async function validateExtras(): Promise<Report[]> {
  const out: Report[] = [];
  const annCheck = (rep: Report, where: string, ann: string[] | undefined, fen: string) => { for (const e of resolveAnnotations(ann, fen).errors) rep.errors.push(`${where}: annotation: ${e}`); };
  const conceptCheck = (rep: Report, where: string, ids: string[]) => { for (const id of ids) if (!CONCEPT_BY_ID[id]) rep.errors.push(`${where}: unknown concept "${id}"`); };

  for (const o of OPENINGS) {
    if (only && only !== `opening:${o.id}`) continue;
    const rep: Report = { id: `opening:${o.id}`, errors: [], warnings: [], checks: 0 }; out.push(rep);
    conceptCheck(rep, o.id, o.concepts);
    const line = playLine(START_FEN, o.moves.map((m) => m.san));
    if (!line.ok) { rep.errors.push(`study line: ${line.error}`); continue; }
    fresh();
    o.moves.forEach((m, i) => annCheck(rep, `move ${i + 1} (${m.san})`, m.ann, line.fens[i + 1]));
    const mistakes = (o.mistakes ?? []).map((m) => ({ m, r: playLine(START_FEN, sanTokens(m.line)) }));
    for (const { m, r } of mistakes) if (!r.ok) rep.errors.push(`mistake line "${m.title}": ${r.error}`);
    if (rulesOnly) continue;
    for (const [i, m] of o.moves.entries()) {
      const mover = i % 2 === 0 ? 'w' : 'b';
      // an opening line must be sound for both sides; in a trap only the side the learner is taught to play must be
      if (o.kind === 'trap' && mover !== o.learnSide) continue;
      const j = await lossOf(line.fens[i], m.san); if (!j) continue;
      rep.checks++;
      const note = `engine: ${bestSan(line.fens[i], j.best)} ${formatScore(j.best)}, ${m.san} ${formatScore(j.played)} (loses ${j.loss}cp)`;
      if (j.loss > 110) rep.errors.push(`move ${i + 1} ${m.san} is taught as correct but ${note}`);
      else if (j.loss > 60) rep.warnings.push(`move ${i + 1} ${m.san}: ${note}`);
    }
    for (const { m, r } of mistakes) {
      if (!r.ok) continue;
      const e = await evalFor(r.fens[r.fens.length - 1], m.better); if (e === null) continue;
      rep.checks++;
      if (e < m.by) rep.errors.push(`mistake line "${m.title}" claims ${m.better === 'w' ? 'White' : 'Black'} is better by ${m.by}cp at the end; engine says ${e}cp`);
    }
  }

  if (only) return out;
  for (const g of MODEL_GAMES) {
    const rep: Report = { id: `game:${g.id}`, errors: [], warnings: [], checks: 0 }; out.push(rep);
    conceptCheck(rep, g.id, g.concepts);
    const line = playLine(START_FEN, sanTokens(g.moves));
    if (!line.ok) { rep.errors.push(`game moves: ${line.error}`); continue; }
    fresh();
    const last = new Chess(line.fens[line.fens.length - 1]);
    if (g.result === '1-0' && !(last.isCheckmate() && last.turn() === 'b')) rep.warnings.push('result is 1-0 but the final position is not checkmate (resignation?)');
    for (const n of g.notes) {
      const where = `note at ply ${n.ply}`;
      if (n.ply < 1 || n.ply > line.moves.length) { rep.errors.push(`${where}: outside the game`); continue; }
      annCheck(rep, where, n.ann, line.fens[n.ply]);
      if (n.guess) conceptCheck(rep, where, [n.guess.concept]);
      const sideLine = n.side ? playLine(line.fens[n.side.kind === 'then' ? n.ply : n.ply - 1], sanTokens(n.side.line)) : null;
      if (sideLine && !sideLine.ok) rep.errors.push(`${where}: side line: ${sideLine.error}`);
      if (rulesOnly) continue;
      if (n.guess) {
        const san = line.moves[n.ply - 1].san;
        const j = await lossOf(line.fens[n.ply - 1], san);
        if (j) {
          rep.checks++;
          const note = `engine: ${bestSan(line.fens[n.ply - 1], j.best)} ${formatScore(j.best)}, ${san} ${formatScore(j.played)} (loses ${j.loss}cp)`;
          if (j.loss > 100) rep.errors.push(`${where}: the learner is asked to find ${san} but ${note}`);
          else if (j.loss > 50) rep.warnings.push(`${where}: guess move ${san}: ${note}`);
        }
      }
      if (sideLine?.ok && n.side?.better && n.side.by !== undefined) {
        const e = await evalFor(sideLine.fens[sideLine.fens.length - 1], n.side.better);
        if (e !== null) { rep.checks++; if (e < n.side.by) rep.errors.push(`${where}: side line claims ${n.side.better === 'w' ? 'White' : 'Black'} is better by ${n.side.by}cp; engine says ${e}cp`); }
      }
    }
  }

  const rep: Report = { id: 'diagnostic', errors: [], warnings: [], checks: 0 }; out.push(rep);
  fresh();
  for (const d of DIAGNOSTIC_ITEMS) {
    if (!tryChess(d.fen)) { rep.errors.push(`${d.id}: illegal position`); continue; }
    conceptCheck(rep, d.id, [d.concept]);
    if (d.kind === 'choice') {
      annCheck(rep, d.id, d.ann, d.fen);
      if (d.options.filter((o) => o.correct).length !== 1) rep.errors.push(`${d.id}: exactly one option must be correct`);
    } else for (const a of d.accept) if (!tryMove(new Chess(d.fen), a)) rep.errors.push(`${d.id}: accepted move ${a} is illegal`);
    if (rulesOnly) continue;
    if (d.kind === 'move') for (const a of d.accept) { const j = await lossOf(d.fen, a); if (!j) continue; rep.checks++; if (j.loss > 45) rep.errors.push(`${d.id}: accepted move ${a} loses ${j.loss}cp against ${bestSan(d.fen, j.best)}`); }
    if (d.kind === 'choice' && d.truth) {
      const e = await evalFor(d.fen, 'w'); if (e === null) continue;
      rep.checks++;
      const ok = d.truth === 'white-wins' ? e >= 300 : d.truth === 'black-wins' ? e <= -300 : Math.abs(e) <= 60;
      if (!ok) rep.errors.push(`${d.id}: claims "${d.truth}" but the engine evaluation is ${e}cp for White`);
    }
    if (d.kind === 'choice' && d.moveClaim) {
      const j = await lossOf(d.fen, d.moveClaim.san);
      if (!j) { rep.errors.push(`${d.id}: move ${d.moveClaim.san} is illegal`); continue; }
      rep.checks++;
      if (d.moveClaim.sound && j.loss > 50) rep.errors.push(`${d.id}: ${d.moveClaim.san} is called sound but loses ${j.loss}cp`);
      if (!d.moveClaim.sound && j.loss < 100) rep.errors.push(`${d.id}: ${d.moveClaim.san} is called unsound but loses only ${j.loss}cp`);
    }
  }
  return out;
}

/**
 * Endgame exercises: each fixed starting position must be what the exercise says it is (won, or holdable), and the
 * move limit must leave room. The engine plays the position out against itself to find how long the job takes.
 */
async function validateEndgames(): Promise<Report[]> {
  const out: Report[] = [];
  const R = ENDGAME_RULES;
  for (const ex of ENDGAME_EXERCISES) {
    if (only && only !== `endgame:${ex.id}`) continue;
    const rep: Report = { id: `endgame:${ex.id}`, errors: [], warnings: [], checks: 0 }; out.push(rep);
    if (!CONCEPT_BY_ID[ex.concept]) rep.errors.push(`unknown concept "${ex.concept}"`);
    for (const [i, st] of startsOf(ex).entries()) {
      const where = `start ${i + 1} (${st.goal}, ${st.you === 'w' ? 'White' : 'Black'})`;
      const c0 = tryChess(st.fen);
      if (!c0 || c0.isGameOver()) { rep.errors.push(`${where}: illegal or finished position`); continue; }
      if (rulesOnly) continue;
      fresh();
      const deep = (await engine!.analyze(st.fen, { depth: Math.max(depth, 20), multipv: 1 })).lines[0];
      const e0 = deep ? scoreFor(deep, st.you) : 0; rep.checks++;
      if (st.goal === 'draw' ? e0 < R.START_DRAW : e0 < R.START_WIN) { rep.errors.push(`${where}: the engine evaluation at the start is ${e0}cp for the learner`); continue; }
      if (st.goal === 'draw' && e0 > 150) rep.warnings.push(`${where}: the learner is asked to draw but stands better (${e0}cp)`);
      // self-play
      const c = new Chess(st.fen); const lead0 = materialLead(st.fen, st.you);
      let mine = 0, done = '', sans: string[] = [];
      for (let ply = 0; ply < 160 && !done; ply++) {
        const fen = c.fen(); const mover = c.turn();
        // the opponent searches as deep as it does in the trainer; the learner's side a little deeper, so that it does not drift
        const a = await engine!.analyze(fen, { depth: mover === st.you ? 16 : 13, multipv: 1 });
        const dead = () => c.isStalemate() || c.isInsufficientMaterial() || (st.goal === 'draw' && c.isDraw());
        const m = tryMove(c, a.bestmove ?? a.lines[0]?.pv[0] ?? ''); if (!m) { done = 'engine gave no move'; break; }
        sans.push(m.san);
        if (mover === st.you) {
          mine++;
          if (c.isCheckmate()) done = 'ok';
          else if (dead()) done = st.goal === 'draw' ? 'ok' : 'drawn';
          else if (st.goal === 'promote' && m.promotion && !c.moves({ verbose: true }).some((x) => x.to === m.to)) done = 'ok';
          else if (st.goal === 'draw' && !c.board().flat().some((p) => p && p.type === 'p') && materialLead(c.fen(), st.you) >= 0) done = 'ok';
          else if (st.goal === 'draw' && mine >= st.maxMoves) { const e = await evalFor(c.fen(), st.you); done = e !== null && e > R.DRAW_SLIP ? 'ok' : `lost the thread (${e}cp)`; }
          else if (st.goal !== 'draw' && mine >= 80) done = 'no result in 80 moves';
        } else {
          if (c.isCheckmate()) done = 'learner side was mated';
          else if (dead()) done = st.goal === 'draw' ? 'ok' : 'drawn';
          else if (st.goal === 'win' && materialLead(c.fen(), st.you) - lead0 >= st.gain) { const e = await evalFor(c.fen(), st.you); if (e !== null && e >= R.WIN_SURE) done = 'ok'; }
          if (!done && st.goal === 'win' && st.pawnTo && pawnOnRank(c.fen(), st.you, st.pawnTo)) { const e = await evalFor(c.fen(), st.you); if (e !== null && e >= R.START_WIN) done = 'ok'; }
        }
      }
      rep.checks++;
      if (only || process.env.VDEBUG) console.log(`    ${ex.id} ${where}: start ${e0}cp, engine against itself: ${done} after ${mine} learner moves (limit ${st.maxMoves})\n      ${sans.join(' ')}`);
      if (done !== 'ok') { rep.errors.push(`${where}: engine against itself did not reach the goal: ${done || 'no result'}`); continue; }
      if (st.goal !== 'draw') {
        if (mine > st.maxMoves) rep.errors.push(`${where}: the engine itself needs ${mine} moves; the limit is ${st.maxMoves}`);
        else if (st.maxMoves < Math.ceil(mine * 1.3) + 3) rep.warnings.push(`${where}: the engine needs ${mine} moves and the limit is ${st.maxMoves}: little room for a learner`);
      }
    }
  }
  return out;
}

(async () => {
  if (!rulesOnly) { engine = createNodeEngine(); await engine.init(); }
  const t0 = Date.now();
  const reports = await validate();
  // --lesson opening:<id> checks one opening study
  const extras = only && !only.startsWith('opening:') ? [] : await validateExtras();
  reports.push(...extras);
  // --lesson endgame:<id> checks one endgame exercise
  if (!only || only.startsWith('endgame:')) { const e = await validateEndgames(); extras.push(...e); reports.push(...e); }
  let errors = 0, warnings = 0, checks = 0;
  for (const r of reports) {
    errors += r.errors.length; warnings += r.warnings.length; checks += r.checks;
    const mark = r.errors.length ? 'FAIL' : r.warnings.length ? 'warn' : ' ok ';
    console.log(`[${mark}] ${r.id}  (${r.checks} engine checks)`);
    for (const e of r.errors) console.log(`    ERROR  ${e}`);
    for (const w of r.warnings) console.log(`    warn   ${w}`);
  }
  console.log(`\n${reports.length - extras.length} lessons and ${extras.length} other content sets, ${checks} engine checks at depth ${rulesOnly ? 'n/a' : depth}, ${errors} errors, ${warnings} warnings, ${Math.round((Date.now() - t0) / 1000)}s`);
  if (!only) {
    writeFileSync(new URL('../src/content/data/validation.json', import.meta.url), JSON.stringify({
      generatedAt: new Date().toISOString(), engine: rulesOnly ? null : 'Stockfish 19 Lite (WASM)', depth: rulesOnly ? null : depth,
      lessons: Object.fromEntries(reports.filter((r) => !extras.includes(r)).map((r) => [r.id, { errors: r.errors.length, warnings: r.warnings.length, checks: r.checks }])),
      other: Object.fromEntries(extras.map((r) => [r.id, { errors: r.errors.length, warnings: r.warnings.length, checks: r.checks }])),
    }, null, 1));
  }
  // note: terminating the WASM engine ends the Node process, so it must be the last thing we do
  process.exitCode = errors ? 1 : 0;
  if (engine) engine.terminate(); else process.exit();
  setTimeout(() => process.exit(), 200);
})().catch((e) => { console.error(e); process.exit(2); });

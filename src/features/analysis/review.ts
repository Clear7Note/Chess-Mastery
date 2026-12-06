/**
 * Game review: engine evaluation of every position plus a rule-based sort of each error into the
 * shared mistake taxonomy. The categories describe what happened on the board (a piece was left
 * hanging, a threat was allowed, a tactic was missed); they do not claim to know what the player thought.
 */
import { Chess, PIECE_VALUE, uciLineToSan, uciOf, type Move } from '../../chess/core';
import { captureGain, enPrise, immediateThreats, material } from '../../chess/insight';
import { detectMotifs } from '../../chess/motifs';
import type { MistakeTag } from '../../content/schema';
import { qualityOf, type MoveQuality } from '../../engine/judge';
import { scoreFor, type EngineLine, type UciEngine } from '../../engine/uci';

export interface PlyEval { fen: string; line: EngineLine | null; over?: 'mate' | 'draw' }
export interface Moment {
  ply: number; fen: string; mover: 'w' | 'b'; played: string; playedUci: string; best: string; bestLine: string[]; reply: string | null;
  loss: number; quality: MoveQuality; tags: MistakeTag[];
}
export interface Review { evals: PlyEval[]; moments: Moment[]; depth: number; sides: Record<'w' | 'b', { moves: number; avgLoss: number; inaccuracy: number; mistake: number; blunder: number }> }

export const TAG_LABEL: Record<MistakeTag, string> = {
  'tactical-oversight': 'Missed a tactic', 'hanging-piece': 'Left a piece hanging', 'missed-threat': "Allowed the opponent's threat", calculation: 'Calculation error', 'candidate-generation': 'Did not consider the best move',
  'opening-principle': 'Opening principle', 'positional-evaluation': 'Positional misjudgement', 'premature-attack': 'Premature attack', 'passive-play': 'Passive play', 'wrong-exchange': 'Unfavourable exchange',
  'pawn-structure': 'Pawn structure', 'pawn-break': 'Pawn break', coordination: 'Coordination', 'king-safety': 'King safety', 'missed-plan': 'Missed plan', 'endgame-technique': 'Endgame technique',
} as Record<MistakeTag, string>;
export const TAG_CONCEPT: Partial<Record<MistakeTag, string>> = {
  'hanging-piece': 'awareness.hanging', 'missed-threat': 'awareness.threats', 'tactical-oversight': 'tactics.combination', calculation: 'calc.visualise', 'wrong-exchange': 'awareness.counting',
  'opening-principle': 'opening.development', 'king-safety': 'opening.king-safety', 'endgame-technique': 'endgame.king-activity', 'positional-evaluation': 'activity.worst-piece',
};
export const TAG_ADVICE: Partial<Record<MistakeTag, string>> = {
  'hanging-piece': 'Before you let go of a piece, ask what the move stops defending and whether the piece is safe where it lands.',
  'missed-threat': "Start every move by asking what the opponent's last move threatens. The threat was already on the board.",
  'tactical-oversight': 'Look at every check and capture before choosing a quiet move. The winning idea was a forcing move.',
  calculation: "Follow the forcing line to its end and count the pieces again there, using the opponent's best reply rather than the one you hope for.",
  'wrong-exchange': 'Count attackers and defenders, and compare what each side is left with after the trade.',
  'opening-principle': 'In the opening, each move should develop a piece, fight for the centre or make the king safe.',
  'king-safety': 'Pawn moves in front of your king cannot be taken back. Make them only for a concrete reason.',
  'endgame-technique': 'In the endgame the king is a fighting piece and passed pawns decide. Activate the king first.',
  'positional-evaluation': 'No material was lost at once, but the position got worse. Ask which of your pieces is doing the least and improve it.',
};

const nonPawn = (c: Chess) => { const m = material(c); let n = 0; for (const col of ['w', 'b'] as const) for (const t of ['q', 'r', 'b', 'n'] as const) n += m.counts[col][t] * PIECE_VALUE[t]; return n; };

export function classify(fenBefore: string, move: Move, best: EngineLine, replyUci: string | null, loss: number, ply: number): MistakeTag[] {
  const tags: MistakeTag[] = [];
  const before = new Chess(fenBefore);
  const mover = before.turn(), opp = mover === 'w' ? 'b' : 'w';
  const after = new Chess(move.after);
  // 1 and 2. the reply takes something: was the threat already there before the move (missed threat),
  // or did this move create the problem (left a piece hanging)?
  const hanging = enPrise(after, mover).filter((l) => l.loss >= 2);
  const takesHanging = !!replyUci && hanging.some((h) => h.square === replyUci.slice(2, 4));
  const threats = immediateThreats(before, opp).filter((t) => t.kind === 'mate' || t.gain >= 2);
  const wasThreatened = !!replyUci && threats.some((t) => uciOf(t.move) === replyUci);
  if (wasThreatened && replyUci!.slice(2, 4) !== move.to) tags.push('missed-threat');
  else if (takesHanging) tags.push('hanging-piece');
  // 3. the best move was a tactic
  const bestSans = uciLineToSan(fenBefore, best.pv.slice(0, 5));
  const bm = (() => { try { return new Chess(fenBefore).move(bestSans[0]); } catch { return null; } })();
  const motifs = detectMotifs(fenBefore, best.pv.slice(0, 5)).filter((m) => m !== 'material');
  const bestWins = scoreFor(best, mover) >= 150 || best.mate !== undefined;
  if (!tags.length && bm && bestWins && (motifs.length > 0 || (bm.captured && captureGain(new Chess(fenBefore), bm) >= 2))) tags.push('tactical-oversight');
  // 4. a capture or sacrifice that did not work
  if (!tags.length && move.captured && loss >= 150) tags.push(PIECE_VALUE[move.captured] >= PIECE_VALUE[move.piece] - 1 && loss < 250 ? 'wrong-exchange' : 'calculation');
  if (tags.length) return tags;
  // 5. no immediate material story: sort by phase and by what the move was
  const shield = mover === 'w' ? ['f2', 'g2', 'h2', 'a2', 'b2', 'c2'] : ['f7', 'g7', 'h7', 'a7', 'b7', 'c7'];
  const king = before.board().flat().find((p) => p && p.type === 'k' && p.color === mover)?.square ?? '';
  const castled = ['g1', 'h1', 'b1', 'c1', 'g8', 'h8', 'b8', 'c8'].includes(king);
  if (move.piece === 'p' && castled && shield.includes(move.from) && Math.abs(move.from.charCodeAt(0) - king.charCodeAt(0)) <= 1) return ['king-safety'];
  if (nonPawn(before) <= 14) return ['endgame-technique'];
  if (ply < 24) return ['opening-principle'];
  return ['positional-evaluation'];
}

export async function reviewGame(engine: UciEngine, fens: string[], moves: Move[], depth: number, onProgress: (done: number, total: number) => void, signal: { cancelled: boolean }): Promise<Review | null> {
  const evals: PlyEval[] = [];
  for (let i = 0; i < fens.length; i++) {
    if (signal.cancelled) return null;
    const c = new Chess(fens[i]);
    if (c.isCheckmate()) evals.push({ fen: fens[i], line: null, over: 'mate' });
    else if (c.isDraw() || c.isStalemate()) evals.push({ fen: fens[i], line: null, over: 'draw' });
    else { const a = await engine.analyze(fens[i], { depth, multipv: 1, signal }); evals.push({ fen: fens[i], line: a.lines[0] ?? null }); }
    onProgress(i + 1, fens.length);
  }
  const moments: Moment[] = [];
  const sides: Review['sides'] = { w: { moves: 0, avgLoss: 0, inaccuracy: 0, mistake: 0, blunder: 0 }, b: { moves: 0, avgLoss: 0, inaccuracy: 0, mistake: 0, blunder: 0 } };
  for (let i = 0; i < moves.length; i++) {
    const m = moves[i], mover = m.color, before = evals[i], after = evals[i + 1];
    if (!before.line) continue;
    // the position after the move, scored from the mover's side; a finished game is scored directly
    const played: EngineLine = after.line ?? (after.over === 'mate' ? { multipv: 1, depth, mate: mover === 'w' ? 1 : -1, pv: [] } : { multipv: 1, depth, cp: 0, pv: [] });
    const playedBest = uciOf(m) === before.line.pv[0];
    // Scores are capped at ±8 pawns: the difference between "winning" and "winning by more" (or between two
    // lost positions) is search noise, not a mistake worth a learner's attention.
    const cap = (v: number) => Math.max(-800, Math.min(800, v));
    const loss = playedBest ? 0 : Math.max(0, cap(scoreFor(before.line, mover)) - cap(scoreFor(played, mover)));
    const quality = qualityOf(loss, before.line, played, mover);
    const s = sides[mover]; s.moves++; s.avgLoss += Math.min(loss, 500);
    if (quality === 'inaccuracy') s.inaccuracy++; if (quality === 'mistake') s.mistake++; if (quality === 'blunder') s.blunder++;
    if (loss >= 90 && quality !== 'best' && quality !== 'good') {
      const reply = after.line?.pv[0] ?? null;
      const bestLine = uciLineToSan(fens[i], before.line.pv.slice(0, 6));
      moments.push({ ply: i, fen: fens[i], mover, played: m.san, playedUci: uciOf(m), best: bestLine[0] ?? '', bestLine, reply: reply ? uciLineToSan(fens[i + 1], [reply])[0] ?? null : null, loss, quality, tags: classify(fens[i], m, before.line, reply, loss, i) });
    }
  }
  for (const k of ['w', 'b'] as const) sides[k].avgLoss = sides[k].moves ? Math.round(sides[k].avgLoss / sides[k].moves) : 0;
  return { evals, moments, depth, sides };
}

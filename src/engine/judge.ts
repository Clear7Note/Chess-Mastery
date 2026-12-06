/** Move judgement on top of the raw engine: compare a played move with the engine's best, in pawns lost. */
import { scoreFor, type Analysis, type EngineLine, type UciEngine } from './uci';

export type MoveQuality = 'best' | 'good' | 'inaccuracy' | 'mistake' | 'blunder';
export interface Judgement {
  fen: string;
  played: EngineLine;
  best: EngineLine;
  /** centipawns lost compared with the best move, from the mover's point of view (scores are clamped so mates do not explode the number) */
  loss: number;
  quality: MoveQuality;
  lines: EngineLine[];
  depth: number;
}

const clamp = (v: number) => Math.max(-1500, Math.min(1500, v));
export const lossBetween = (best: EngineLine, played: EngineLine, mover: 'w' | 'b') => Math.max(0, clamp(scoreFor(best, mover)) - clamp(scoreFor(played, mover)));

export function qualityOf(loss: number, best: EngineLine, played: EngineLine, mover: 'w' | 'b'): MoveQuality {
  // Missing a forced mate while still winning comfortably is not treated as a blunder for learners.
  const sb = scoreFor(best, mover), sp = scoreFor(played, mover);
  if (sb > 50000 && sp > 50000) return 'best';
  if (loss <= 25) return 'best';
  if (loss <= 60) return 'good';
  if (loss <= 120) return 'inaccuracy';
  if (loss <= 250) return 'mistake';
  return 'blunder';
}

/**
 * Judge `uci` in `fen`. Moves the engine considers practically equivalent are both "best":
 * a reasonable human move is never called wrong because another is fractionally preferred.
 */
export async function judgeMove(engine: UciEngine, fen: string, uci: string, depth = 12, multipv = 3): Promise<Judgement> {
  const mover = fen.split(' ')[1] === 'b' ? 'b' : 'w';
  const a: Analysis = await engine.analyze(fen, { depth, multipv });
  if (!a.lines.length) throw new Error('No legal moves to analyse');
  const best = a.lines[0];
  let played = a.lines.find((l) => l.pv[0] === uci);
  if (!played) {
    const b = await engine.analyze(fen, { depth, multipv: 1, searchmoves: [uci] });
    played = b.lines[0];
    if (!played) throw new Error(`Engine could not analyse ${uci}`);
  }
  const loss = lossBetween(best, played, mover);
  return { fen, played, best, loss, quality: qualityOf(loss, best, played, mover), lines: a.lines, depth: a.depth };
}

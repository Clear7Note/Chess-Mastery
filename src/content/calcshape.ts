/**
 * The "shape" of a tactical practice position, read off its solution with the rules alone. The calculation
 * drills of stage 3 choose positions by shape: a quiet first move, a line made only of checks and captures,
 * a line that ends in a position where nothing can be taken, and so on.
 *
 * scripts/add-calc-tags.ts stores the result in the bank, so the app does not replay 1,800 solutions when
 * the practice page opens. Positions without a stored shape (an imported set) are worked out on demand.
 */
import { Chess, type Move } from '../chess/core';

export interface PuzzleShape {
  /** the first move is neither a capture nor a check */
  q?: 1;
  /** the first move is a capture */
  c?: 1;
  /** every move of the solving side is a check or a capture */
  f?: 1;
  /** the move that allowed the tactic (pre.blunder) was a capture */
  pc?: 1;
  /**
   * Material won by the solving side over the whole line, in points (pawn 1, knight and bishop 3, rook 5, queen 9),
   * or 'mate'. Present only when the count is positive (or mate) and the line ends in a position in which the
   * other side has no capture at all, so the count cannot change on the next move.
   */
  g?: number | 'mate';
}
const V: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const balance = (c: Chess, me: 'w' | 'b') => { let d = 0; for (const row of c.board()) for (const p of row) if (p) d += p.color === me ? V[p.type] : -V[p.type]; return d; };
const play = (c: Chess, u: string): Move | null => { try { return c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { return null; } };

export function computeShape(p: { fen: string; solution: string[]; pre?: { fen: string; blunder: string } }): PuzzleShape {
  const out: PuzzleShape = {};
  const c = new Chess(p.fen); const me = c.turn();
  const before = balance(c, me);
  const ms: Move[] = [];
  for (const u of p.solution) { const m = play(c, u); if (!m) return {}; ms.push(m); }
  if (!ms.length) return {};
  const forcing = (m: Move) => !!m.captured || /[+#]/.test(m.san);
  if (ms[0].captured) out.c = 1; else if (!forcing(ms[0])) out.q = 1;
  if (ms.filter((_, i) => i % 2 === 0).every(forcing)) out.f = 1;
  if (p.pre) { const pc = new Chess(p.pre.fen); if (play(pc, p.pre.blunder)?.captured) out.pc = 1; }
  if (c.isCheckmate()) out.g = 'mate';
  else {
    const gain = balance(c, me) - before;
    if (gain > 0 && !c.moves({ verbose: true }).some((m) => m.captured)) out.g = gain;
  }
  return out;
}

/** what the solving side took and what it gave up over the line, for the "count the end of the line" drill */
export function materialLedger(fen: string, solution: string[]): { took: string[]; gave: string[]; promoted: string[] } {
  const c = new Chess(fen); const me = c.turn();
  const took: string[] = [], gave: string[] = [], promoted: string[] = [];
  for (const u of solution) {
    const m = play(c, u); if (!m) break;
    if (m.captured) (m.color === me ? took : gave).push(m.captured);
    if (m.promotion && m.color === me) promoted.push(m.promotion);
  }
  return { took, gave, promoted };
}

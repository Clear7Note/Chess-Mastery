/**
 * Pieces with no safe move. A knight, bishop or rook is "shut in" when it stands safely where it is and yet every
 * legal move it has would lose material (or it has no legal move at all), and it is not pinned to its king.
 * The test is a count on the board, not an engine judgement; the practice set adds the engine on top.
 */
import { Chess, type Square } from './core';

export type Side = 'w' | 'b';
const VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const other = (s: Side): Side => (s === 'w' ? 'b' : 'w');
export const PIECE_WORD: Record<string, string> = { n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king', p: 'pawn' };

function kingOf(c: Chess, side: Side): Square | null {
  for (const row of c.board()) for (const p of row) if (p && p.type === 'k' && p.color === side) return p.square;
  return null;
}
/** the same position with `side` to move; null when that is not a legal position (the other king would be in check) */
export function withTurn(fen: string, side: Side): Chess | null {
  const parts = fen.split(' ');
  if (parts[1] === side) return new Chess(fen);
  parts[1] = side; parts[3] = '-';
  try {
    const c = new Chess(parts.join(' '));
    const k = kingOf(c, other(side));
    return !k || c.isAttacked(k, side) ? null : c;
  } catch { return null; }
}

export interface PieceMoves { /** every legal move of the piece, in SAN */ legal: string[]; /** those that do not lose material */ safe: string[] }
/** The moves of the piece on `square`, and which of them are safe. Null when the piece is missing or its side cannot be given the move. */
export function safeMoves(fen: string, square: Square): PieceMoves | null {
  const p = new Chess(fen).get(square);
  if (!p) return null;
  const c = withTurn(fen, p.color);
  if (!c) return null;
  const v = VALUE[p.type];
  const legal: string[] = [], safe: string[] = [];
  for (const m of c.moves({ square, verbose: true })) {
    legal.push(m.san);
    const d = new Chess(c.fen()); d.move(m);
    const takers = d.moves({ verbose: true }).filter((x) => x.to === m.to && x.captured);
    const gain = m.captured ? VALUE[m.captured] : 0;
    if (!takers.length || gain >= v) { safe.push(m.san); continue; }
    if (Math.min(...takers.map((x) => VALUE[x.piece])) < v) continue;
    // attacked only by pieces worth as much or more: safe when it is defended
    if (d.attackers(m.to, p.color).some((s) => s !== m.to)) safe.push(m.san);
  }
  return { legal, safe };
}

/** true when taking the piece away would expose its own king to a check that is not there now */
export function pinnedToKing(fen: string, square: Square): boolean {
  const c = new Chess(fen); const p = c.get(square);
  if (!p) return false;
  const k = kingOf(c, p.color); if (!k) return false;
  if (c.isAttacked(k, other(p.color))) return false;
  c.remove(square);
  return c.isAttacked(k, other(p.color));
}

/** true when the piece can be taken where it stands by something cheaper, or by anything when nothing defends it */
export function enPrise(fen: string, square: Square): boolean {
  const c0 = new Chess(fen); const p = c0.get(square);
  if (!p) return false;
  const c = withTurn(fen, other(p.color));
  if (!c) return false;
  const takers = c.moves({ verbose: true }).filter((x) => x.to === square && x.captured);
  if (!takers.length) return false;
  if (Math.min(...takers.map((x) => VALUE[x.piece])) < VALUE[p.type]) return true;
  return !c0.attackers(square, p.color).length;
}

/** the knights, bishops, rooks and queens of `side` that are en prise where they stand */
export function piecesEnPrise(fen: string, side: Side): Square[] {
  const out: Square[] = [];
  for (const row of new Chess(fen).board()) for (const p of row) if (p && p.color === side && p.type !== 'p' && p.type !== 'k' && enPrise(fen, p.square)) out.push(p.square);
  return out;
}

export interface ShutIn { square: Square; piece: 'n' | 'b' | 'r'; side: Side; legal: string[] }
/** every knight, bishop and rook on the board that has no safe move, is not pinned to its king and is not en prise */
export function shutIn(fen: string): ShutIn[] {
  const out: ShutIn[] = [];
  for (const row of new Chess(fen).board()) for (const p of row) {
    if (!p || (p.type !== 'n' && p.type !== 'b' && p.type !== 'r')) continue;
    const m = safeMoves(fen, p.square);
    if (!m || m.safe.length) continue;
    if (pinnedToKing(fen, p.square) || enPrise(fen, p.square)) continue;
    out.push({ square: p.square, piece: p.type, side: p.color, legal: m.legal });
  }
  return out;
}

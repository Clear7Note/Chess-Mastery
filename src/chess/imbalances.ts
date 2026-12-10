/**
 * The imbalance sheet: the differences between the two sides, read off the board one heading at a time.
 *
 * Nothing here is a judgement. Each row is a count (points, weak pawns, squares, moves), and the "edge" says
 * only which side the count favours and whether the gap is big enough to mention. Which imbalance matters
 * most in a given position is exactly what the count cannot tell, and what the lessons teach.
 */
import { Chess, fileOf, findKing, onBoard, pieces, rankOf, toSquare, tryChess, type Color, type Square } from './core';
import { activity, material, pawnStructure, pieceAttacks } from './insight';

export type ImbalanceKey = 'material' | 'minor' | 'pawns' | 'space' | 'activity' | 'king' | 'development';
export interface ImbalanceRow { key: ImbalanceKey; label: string; w: string; b: string; /** the side the count favours, when the gap is worth mentioning */ edge: Color | null }
export const IMBALANCE_LABEL: Record<ImbalanceKey, string> = {
  material: 'Material', minor: 'Minor pieces', pawns: 'Pawn structure', space: 'Space', activity: 'Piece activity', king: 'King safety', development: 'Development',
};

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const both = <T,>(fn: (col: Color) => T): Record<Color, T> => ({ w: fn('w'), b: fn('b') });
const edgeOf = (w: number, b: number, gap: number): Color | null => (w - b >= gap ? 'w' : b - w >= gap ? 'b' : null);

function minors(c: Chess, col: Color): { text: string; pair: boolean; n: number; b: number } {
  const ps = pieces(c, col); const n = ps.filter((p) => p.type === 'n').length, b = ps.filter((p) => p.type === 'b').length;
  const text = b >= 2 && !n ? 'two bishops' : b >= 2 ? `two bishops and ${plural(n, 'knight')}` : b === 1 && n === 1 ? 'bishop and knight' : b === 1 && n > 1 ? `bishop and ${plural(n, 'knight')}` : b === 1 ? 'one bishop' : n === 2 ? 'two knights' : n === 1 ? 'one knight' : n ? plural(n, 'knight') : 'none';
  return { text, pair: b >= 2, n, b };
}

/** squares beyond the middle of the board that a side's pawns attack: a simple measure of territory */
function territory(c: Chess, col: Color): number {
  const set = new Set<Square>();
  for (const p of pieces(c, col)) if (p.type === 'p') for (const s of pieceAttacks(c, p.square)) if (col === 'w' ? rankOf(s) >= 4 : rankOf(s) <= 3) set.add(s);
  return set.size;
}

function king(c: Chess, col: Color): { shield: number; attackers: number; castled: boolean; home: boolean } {
  const k = findKing(c, col)!; const f = fileOf(k), r = rankOf(k); const dir = col === 'w' ? 1 : -1;
  let shield = 0;
  for (const df of [-1, 0, 1]) for (const dr of [1, 2]) if (onBoard(f + df, r + dr * dir)) { const p = c.get(toSquare(f + df, r + dr * dir)); if (p && p.type === 'p' && p.color === col) shield++; }
  const zone = new Set<Square>([k]);
  for (const df of [-1, 0, 1]) for (const dr of [-1, 0, 1]) if (onBoard(f + df, r + dr)) zone.add(toSquare(f + df, r + dr));
  const attackers = pieces(c, col === 'w' ? 'b' : 'w').filter((p) => p.type !== 'p' && p.type !== 'k' && pieceAttacks(c, p.square).some((s) => zone.has(s))).length;
  const home = k === (col === 'w' ? 'e1' : 'e8');
  return { shield, attackers, castled: !home && (f >= 6 || f <= 2) && r === (col === 'w' ? 0 : 7), home };
}

export function imbalanceSheet(fen: string): ImbalanceRow[] {
  const c = tryChess(fen);
  if (!c) return [];
  const rows: ImbalanceRow[] = [];
  const row = (key: ImbalanceKey, w: string, b: string, edge: Color | null) => rows.push({ key, label: IMBALANCE_LABEL[key], w, b, edge });

  const m = material(c);
  row('material', `${m.w} points`, `${m.b} points`, edgeOf(m.w, m.b, 1));

  const mi = both((col) => minors(c, col));
  row('minor', mi.w.text, mi.b.text, mi.w.pair !== mi.b.pair ? (mi.w.pair ? 'w' : 'b') : null);

  const ps = both((col) => pawnStructure(c, col));
  const weak = both((col) => { const p = ps[col]; return new Set([...p.isolated, ...p.backward, ...p.doubled]).size - new Set(p.doubled.map(fileOf)).size; });
  const pawnText = (col: Color) => {
    const p = ps[col]; const bits: string[] = [plural(p.islands, 'island')];
    if (p.isolated.length) bits.push(`isolated: ${p.isolated.join(' ')}`);
    if (p.doubled.length) bits.push(`doubled: ${p.doubled.join(' ')}`);
    if (p.backward.length) bits.push(`backward: ${p.backward.join(' ')}`);
    if (!p.isolated.length && !p.doubled.length && !p.backward.length) bits.push('no weak pawns');
    if (p.passed.length) bits.push(`passed: ${p.passed.join(' ')}`);
    return bits.join('; ');
  };
  // fewer weak pawns is better; a passed pawn counts for its owner
  row('pawns', pawnText('w'), pawnText('b'), edgeOf(weak.b + ps.w.passed.length, weak.w + ps.b.passed.length, 1));

  const sp = both((col) => territory(c, col));
  row('space', `pawns attack ${plural(sp.w, 'square')} beyond the middle`, `pawns attack ${plural(sp.b, 'square')} beyond the middle`, edgeOf(sp.w, sp.b, 2));

  const act = both((col) => activity(c, col).reduce((a, r) => a + r.mobility, 0));
  row('activity', `pieces have ${plural(act.w, 'safe move')}`, `pieces have ${plural(act.b, 'safe move')}`, edgeOf(act.w, act.b, Math.max(5, Math.round(0.2 * Math.max(act.w, act.b)))));

  const ks = both((col) => king(c, col));
  const queens = pieces(c).some((p) => p.type === 'q');
  const kingText = (col: Color) => `${ks[col].castled ? 'castled' : ks[col].home ? 'not castled' : 'has moved'}, ${plural(ks[col].shield, 'pawn')} in front, ${plural(ks[col].attackers, 'enemy piece')} bearing on it`;
  const safety = (col: Color) => ks[col].shield - ks[col].attackers - (queens && !ks[col].castled ? 1 : 0);
  // with the queens off, an open king is seldom a weakness, so the row is given without an edge
  row('king', kingText('w'), kingText('b'), queens ? edgeOf(safety('w'), safety('b'), 2) : null);

  const move = parseInt(fen.split(' ')[5] ?? '1', 10) || 1;
  if (move <= 16) {
    const dev = both((col) => activity(c, col).filter((a) => (a.type === 'n' || a.type === 'b') && !a.onStart).length + (ks[col].castled ? 1 : 0));
    const devText = (col: Color) => `${plural(activity(c, col).filter((a) => (a.type === 'n' || a.type === 'b') && !a.onStart).length, 'minor piece')} out${ks[col].castled ? ', castled' : ''}`;
    row('development', devText('w'), devText('b'), edgeOf(dev.w, dev.b, 2));
  }
  return rows;
}

/** one line per row with an edge, for a compact summary: "Pawn structure favours White" */
export const imbalanceSummary = (rows: ImbalanceRow[]): string[] => rows.filter((r) => r.edge).map((r) => `${r.label}: ${r.edge === 'w' ? 'White' : 'Black'}`);

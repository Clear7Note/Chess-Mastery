/**
 * Material differences in words: "Black is a pawn down", "White has a rook for a bishop and a pawn".
 * Read off the piece counts of a position; used by the evaluation drills, where the question starts from who has what.
 */
type Counts = Record<'q' | 'r' | 'b' | 'n' | 'p', number>;
const ORDER = ['q', 'r', 'b', 'n', 'p'] as const;
const NAME: Record<(typeof ORDER)[number], [string, string]> = { q: ['queen', 'queens'], r: ['rook', 'rooks'], b: ['bishop', 'bishops'], n: ['knight', 'knights'], p: ['pawn', 'pawns'] };
const NUM = ['no', 'a', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
const VALUE: Counts = { q: 9, r: 5, b: 3, n: 3, p: 1 };

export function pieceCounts(fen: string): { w: Counts; b: Counts } {
  const out = { w: { q: 0, r: 0, b: 0, n: 0, p: 0 }, b: { q: 0, r: 0, b: 0, n: 0, p: 0 } };
  for (const ch of fen.split(' ')[0]) { const t = ch.toLowerCase(); if (t in out.w) out[ch === t ? 'b' : 'w'][t as keyof Counts]++; }
  return out;
}
/** what each side has that the other has not, after the pieces both have are cancelled */
export function extras(fen: string): { w: Partial<Counts>; b: Partial<Counts>; /** points White is ahead */ diff: number } {
  const c = pieceCounts(fen); const w: Partial<Counts> = {}, b: Partial<Counts> = {}; let diff = 0;
  for (const t of ORDER) { const d = c.w[t] - c.b[t]; diff += d * VALUE[t]; if (d > 0) w[t] = d; else if (d < 0) b[t] = -d; }
  return { w, b, diff };
}
const list = (x: Partial<Counts>, bare = false): string => {
  const parts = ORDER.filter((t) => x[t]).map((t) => (bare && x[t] === 1 ? NAME[t][0] : `${NUM[x[t]!] ?? x[t]} ${NAME[t][x[t]! > 1 ? 1 : 0]}`));
  return parts.length <= 1 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
};
/** do the two sides have different pieces (not counting pawns)? */
export const unlikePieces = (fen: string): boolean => { const e = extras(fen); return (['q', 'r', 'b', 'n'] as const).some((t) => e.w[t] || e.b[t]); };
/** "White has a bishop for a knight"; empty when both sides have the same men */
export function unlikeText(fen: string): string {
  const e = extras(fen); const w = list(e.w), b = list(e.b);
  if (!w && !b) return '';
  if (!b) return `White has ${w} more`;
  if (!w) return `Black has ${b} more`;
  // name the bishop pair when that is the whole difference
  const c = pieceCounts(fen);
  const pair = (s: 'w' | 'b') => c[s].b === 2 && c[s === 'w' ? 'b' : 'w'].b < 2;
  const tail = pair('w') ? ', and White has the two bishops' : pair('b') ? ', and Black has the two bishops' : '';
  return `White has ${w} for Black’s ${list(e.b, true)}${tail}`;
}
/** "a pawn down", "the exchange down", "a rook for a bishop and a pawn down": said of the side that is behind */
export function deficitText(fen: string): { behind: 'w' | 'b' | null; points: number; text: string } {
  const e = extras(fen);
  if (e.diff === 0) return { behind: null, points: 0, text: 'Material is level' };
  const behind = e.diff > 0 ? 'b' : 'w'; const mine = behind === 'w' ? e.w : e.b, theirs = behind === 'w' ? e.b : e.w;
  const who = behind === 'w' ? 'White' : 'Black';
  const minor = (x: Partial<Counts>) => (x.b ?? 0) + (x.n ?? 0);
  const only = (x: Partial<Counts>, keys: string[]) => Object.keys(x).every((k) => keys.includes(k));
  let what: string;
  if (!list(mine)) what = `${list(theirs)} down`;
  else if (theirs.r === 1 && only(theirs, ['r', 'p']) && minor(mine) === 1 && only(mine, ['b', 'n', 'p']) && !(theirs.p && mine.p)) what = mine.p ? `the exchange down, with ${list({ p: mine.p })} for it` : theirs.p ? `the exchange and ${list({ p: theirs.p })} down` : 'the exchange down';
  else what = `behind: ${behind === 'w' ? 'Black' : 'White'} has ${list(theirs)} for ${mine.p && only(mine, ['p']) ? list(mine) : `the ${list(mine, true)}`}`;
  return { behind, points: Math.abs(e.diff), text: `${who} is ${what}` };
}

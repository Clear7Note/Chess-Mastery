/**
 * Pawn structures of the middlegame-strategy module, read off the pawns alone.
 *
 * Each test is a plain description of where the pawns stand. None says who is better: an isolated pawn can be a
 * strength or a weakness, which is what the lessons are about. The practice arena uses these to sort positions
 * from the existing sets by structure.
 */
import { fileOf, pieces, rankOf, tryChess, type Chess, type Color, type Square } from './core';

export type StructureId = 'iqp' | 'hanging' | 'majority' | 'carlsbad' | 'colour-complex';
export interface StructureFact { id: StructureId; /** the side that has the structure (the pawn, the pawns, the majority, the weak squares) */ side: Color; /** squares worth marking */ squares: Square[]; /** majority only */ wing?: 'queenside' | 'kingside' }

const pawnsOf = (c: Chess, col: Color) => pieces(c, col).filter((p) => p.type === 'p').map((p) => p.square);
const on = (list: Square[], ...files: number[]) => list.filter((s) => files.includes(fileOf(s)));
/** rank counted from the side's own back rank, 0 to 7 */
const rel = (s: Square, col: Color) => (col === 'w' ? rankOf(s) : 7 - rankOf(s));
const opp = (col: Color): Color => (col === 'w' ? 'b' : 'w');
const dark = (s: Square) => (fileOf(s) + rankOf(s)) % 2 === 0;

/** an isolated pawn on d4 (d5 for Black) with no enemy pawn on the d-file in front of it */
function iqp(c: Chess, col: Color): StructureFact | null {
  const mine = pawnsOf(c, col), theirs = pawnsOf(c, opp(col));
  const d = on(mine, 3);
  if (d.length !== 1 || rel(d[0], col) !== 3 || on(mine, 2, 4).length) return null;
  if (on(theirs, 3).length) return null;
  // the classical picture: the other side still has an e-pawn or a c-pawn at home to blockade behind
  if (!on(theirs, 2, 4).length) return null;
  return { id: 'iqp', side: col, squares: d };
}

/** pawns on c4 and d4 (c5 and d5 for Black), no pawns of the same side on the b- and e-files, no enemy pawns on the c- and d-files */
function hanging(c: Chess, col: Color): StructureFact | null {
  const mine = pawnsOf(c, col), theirs = pawnsOf(c, opp(col));
  const cs = on(mine, 2), ds = on(mine, 3);
  if (cs.length !== 1 || ds.length !== 1 || on(mine, 1, 4).length || on(theirs, 2, 3).length) return null;
  const rc = rel(cs[0], col), rd = rel(ds[0], col);
  // abreast on the fourth rank, or one of them a square further on
  if (Math.min(rc, rd) !== 3 || Math.max(rc, rd) > 4) return null;
  return { id: 'hanging', side: col, squares: [...cs, ...ds] };
}

/**
 * One pawn more than the opponent on one wing (counted on three files or on four), with the same number of pawns
 * in all, so that the opponent has his extra pawn elsewhere, and no passed pawn made yet. The isolated pawn, hanging pawns and the Carlsbad structure are
 * majorities by this count too, and have tests of their own, so they are left out here.
 */
function majority(c: Chess, col: Color): StructureFact | null {
  if (iqp(c, 'w') || iqp(c, 'b') || hanging(c, 'w') || hanging(c, 'b') || carlsbad(c, 'w') || carlsbad(c, 'b')) return null;
  const mine = pawnsOf(c, col), theirs = pawnsOf(c, opp(col));
  if (mine.length !== theirs.length || mine.length < 4) return null;
  for (const [wing, files] of [['queenside', [0, 1, 2]], ['queenside', [0, 1, 2, 3]], ['kingside', [5, 6, 7]], ['kingside', [4, 5, 6, 7]]] as const) {
    const a = on(mine, ...files), b = on(theirs, ...files);
    if (a.length !== b.length + 1 || a.length < 2 || !b.length) continue;
    // a healthy majority: no doubled pawns in it
    if (new Set(a.map(fileOf)).size !== a.length) continue;
    // nothing passed yet: making the passed pawn is the work still to do
    const passed = a.some((s) => !theirs.some((t) => Math.abs(fileOf(t) - fileOf(s)) <= 1 && (col === 'w' ? rankOf(t) > rankOf(s) : rankOf(t) < rankOf(s))));
    if (passed) continue;
    return { id: 'majority', side: col, squares: a, wing };
  }
  return null;
}

/** the exchange structure of the Queen's Gambit: pawns d4 and e3 against c6 and d5, with the c-file half-open for one side and the e-file for the other */
function carlsbad(c: Chess, col: Color): StructureFact | null {
  const mine = pawnsOf(c, col), theirs = pawnsOf(c, opp(col));
  const d = on(mine, 3), td = on(theirs, 3), tc = on(theirs, 2);
  if (d.length !== 1 || rel(d[0], col) !== 3 || on(mine, 2).length || !on(mine, 4).length) return null;
  if (td.length !== 1 || rel(td[0], opp(col)) !== 3 || tc.length !== 1 || rel(tc[0], opp(col)) > 2 || on(theirs, 4).length) return null;
  if (on(mine, 0, 1).length < 2 || on(theirs, 0, 1).length < 2) return null;
  return { id: 'carlsbad', side: col, squares: [...on(mine, 0, 1), ...tc] };
}

/**
 * A weak colour complex round a castled king: the knight's pawn has moved one square, the bishop that would live
 * in the gap is gone, and the opponent still has a queen and a minor piece that can use the holes.
 */
function colourComplex(c: Chess, col: Color): StructureFact | null {
  const k = pieces(c, col).find((p) => p.type === 'k')!.square;
  if (rel(k, col) > 1) return null;
  const kingside = fileOf(k) >= 5, queenside = fileOf(k) <= 2;
  if (!kingside && !queenside) return null;
  const nf = kingside ? 6 : 1; // the knight's file
  const mine = pawnsOf(c, col);
  const np = on(mine, nf);
  if (np.length !== 1 || rel(np[0], col) !== 2) return null;
  // the two squares beside the advanced pawn, on the same rank, are the holes
  const holes = [nf - 1, nf + 1].map((f) => (`${'abcdefgh'[f]}${col === 'w' ? 3 : 6}`) as Square).filter((s) => !mine.includes(s));
  if (holes.length < 2) return null;
  const holeDark = dark(holes[0]);
  if (pieces(c, col).some((p) => p.type === 'b' && dark(p.square) === holeDark)) return null;
  // someone has to be able to use the holes: a queen, and a minor piece that can reach squares of that colour
  const them = pieces(c, opp(col));
  if (!them.some((p) => p.type === 'q') || !them.some((p) => p.type === 'n' || (p.type === 'b' && dark(p.square) === holeDark))) return null;
  return { id: 'colour-complex', side: col, squares: holes };
}

const TESTS = [iqp, hanging, majority, carlsbad, colourComplex];
/** every structure of the module that the position shows, for either side */
export function structuresOf(fen: string): StructureFact[] {
  const c = tryChess(fen);
  if (!c) return [];
  const out: StructureFact[] = [];
  for (const t of TESTS) for (const col of ['w', 'b'] as Color[]) { const f = t(c, col); if (f) out.push(f); }
  return out;
}
export const hasStructure = (fen: string, id: StructureId) => structuresOf(fen).some((s) => s.id === id);

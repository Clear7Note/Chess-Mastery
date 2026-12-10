/**
 * The recurring pawn formations of the advanced-structures module (stage 4), read off the pawns alone.
 *
 * Each test is a plain description of where the centre pawns stand. None says who is better. A formation has an
 * "owner", the side the formation is usually named for, and the "other" side that plays against it; the plans in
 * PLANS are the textbook plans of each side, stated as generalities. Whether a plan works in a given position is
 * a matter for the engine and the lessons, not for this file.
 *
 * Three of the eight (the isolated queen's pawn, hanging pawns and the Carlsbad structure) are the tests of
 * src/chess/structures.ts, reused so that the two modules never disagree about what they are looking at.
 */
import { fileOf, pieces, rankOf, tryChess, type Chess, type Color, type Square } from './core';
import { structuresOf } from './structures';

export const FORMATIONS = ['carlsbad', 'maroczy', 'iqp', 'hanging', 'french', 'sicilian', 'kid', 'stonewall'] as const;
export type FormationId = (typeof FORMATIONS)[number];
export interface FormationFact { id: FormationId; /** the side the formation is named for (see OWNER_HAS) */ owner: Color; /** pawns worth marking */ squares: Square[]; /** sicilian only: which small centre */ variety?: 'e5' | 'e6' | 'fianchetto' }

const pawnsOf = (c: Chess, col: Color) => pieces(c, col).filter((p) => p.type === 'p').map((p) => p.square);
const on = (list: Square[], file: number) => list.filter((s) => fileOf(s) === file);
/** rank counted from the side's own back rank, 0 to 7 */
const rel = (s: Square, col: Color) => (col === 'w' ? rankOf(s) : 7 - rankOf(s));
const opp = (col: Color): Color => (col === 'w' ? 'b' : 'w');
/** the one pawn of a side on a file, if it stands on one of the given ranks (counted from that side's back rank) */
const one = (list: Square[], col: Color, file: number, ...ranks: number[]) => { const f = on(list, file); return f.length === 1 && ranks.includes(rel(f[0], col)) ? f[0] : null; };
const C = 2, D = 3, E = 4, F = 5, G = 6;

/** pawns on c4 and e4 and no d-pawn, against a d-pawn still on its second or third rank and no c-pawn */
function maroczy(c: Chess, col: Color): FormationFact | null {
  const mine = pawnsOf(c, col), theirs = pawnsOf(c, opp(col));
  const cp = one(mine, col, C, 3), ep = one(mine, col, E, 3);
  if (!cp || !ep || on(mine, D).length || on(theirs, C).length) return null;
  const td = one(theirs, opp(col), D, 1, 2);
  if (!td) return null;
  return { id: 'maroczy', owner: col, squares: [cp, ep, td] };
}

/** the French chain: pawns on d4 and e5 against pawns on e6 and d5 */
function french(c: Chess, col: Color): FormationFact | null {
  const mine = pawnsOf(c, col), theirs = pawnsOf(c, opp(col));
  const dp = one(mine, col, D, 3), ep = one(mine, col, E, 4), te = one(theirs, opp(col), E, 2), td = one(theirs, opp(col), D, 3);
  if (!dp || !ep || !te || !td) return null;
  return { id: 'french', owner: col, squares: [dp, ep, td, te] };
}

/** the King's Indian chain: pawns on d5 and e4 against pawns on d6 and e5 */
function kid(c: Chess, col: Color): FormationFact | null {
  const mine = pawnsOf(c, col), theirs = pawnsOf(c, opp(col));
  const dp = one(mine, col, D, 4), ep = one(mine, col, E, 3), td = one(theirs, opp(col), D, 2), te = one(theirs, opp(col), E, 3);
  if (!dp || !ep || !td || !te) return null;
  return { id: 'kid', owner: col, squares: [dp, ep, td, te] };
}

/** the Stonewall: pawns on d5, e6 and f5 (d4, e3 and f4 for White) with the d-pawns face to face */
function stonewall(c: Chess, col: Color): FormationFact | null {
  const mine = pawnsOf(c, col), theirs = pawnsOf(c, opp(col));
  const dp = one(mine, col, D, 3), ep = one(mine, col, E, 2), fp = one(mine, col, F, 3), td = one(theirs, opp(col), D, 3);
  if (!dp || !ep || !fp || !td) return null;
  return { id: 'stonewall', owner: col, squares: [dp, ep, fp] };
}

/**
 * The open Sicilian: the owner has exchanged his c-pawn for the d-pawn, keeps a pawn on d6 and an e-pawn behind
 * or beside it, and faces a pawn on e4 with no pawn on c4 (that would be the Maróczy Bind).
 */
function sicilian(c: Chess, col: Color): FormationFact | null {
  const mine = pawnsOf(c, col), theirs = pawnsOf(c, opp(col));
  if (on(mine, C).length || on(theirs, D).length) return null;
  const dp = one(mine, col, D, 2), ep = one(mine, col, E, 1, 2, 3), te = one(theirs, opp(col), E, 3);
  if (!dp || !ep || !te) return null;
  if (on(theirs, C).some((s) => rel(s, opp(col)) >= 3)) return null;
  const r = rel(ep, col);
  if (r === 1 && !one(mine, col, G, 2)) return null;
  return { id: 'sicilian', owner: col, squares: [dp, ep, te], variety: r === 3 ? 'e5' : r === 2 ? 'e6' : 'fianchetto' };
}

const OWN_TESTS = [maroczy, french, kid, stonewall, sicilian];
/** every formation of the module that the position shows */
export function formationsOf(fen: string): FormationFact[] {
  const c = tryChess(fen);
  if (!c) return [];
  const out: FormationFact[] = [];
  for (const s of structuresOf(fen)) if (s.id === 'carlsbad' || s.id === 'iqp' || s.id === 'hanging') out.push({ id: s.id, owner: s.side, squares: s.squares });
  for (const t of OWN_TESTS) for (const col of ['w', 'b'] as Color[]) { const f = t(c, col); if (f) out.push(f); }
  return out;
}
export const formationOf = (fen: string, id: FormationId) => formationsOf(fen).find((f) => f.id === id) ?? null;

export const FORMATION_NAME: Record<FormationId, string> = {
  carlsbad: 'the Carlsbad structure', maroczy: 'the Maróczy Bind', iqp: 'the isolated queen’s pawn', hanging: 'hanging pawns', french: 'the French pawn chain',
  sicilian: 'the open Sicilian centre', kid: 'the King’s Indian pawn chain', stonewall: 'the Stonewall',
};
/** what the owner has, to complete "White has …" */
export const OWNER_HAS: Record<FormationId, string> = {
  carlsbad: 'the half-open c-file and the queenside minority', maroczy: 'pawns on c4 and e4', iqp: 'the isolated d-pawn', hanging: 'the pawns on the c- and d-files',
  french: 'the head of the chain on the fifth rank', sicilian: 'the half-open c-file and the pawn on the third rank', kid: 'the pawn wedge on the fifth rank', stonewall: 'the wall on the d-, e- and f-files',
};
/** the textbook plans, as generalities: [the owner's, the other side's] */
export const PLANS: Record<FormationId, [string, string]> = {
  carlsbad: ['The minority attack: the b-pawn advances to the fifth rank to leave a weak pawn on the c-file. The other plan is in the centre, with the f-pawn supporting an advance of the e-pawn.', 'Play on the kingside and in the centre: a knight on the e-file outpost, pieces towards the king, and an answer ready for the b-pawn’s arrival, either a pawn beside it or pieces on the square in front of the weak pawn.'],
  maroczy: ['Keep the bind. Stop the b- and d-pawn breaks, keep pieces on the board because space favours the side that has it, and use the square in front of the backward d-pawn.', 'Exchange minor pieces to ease the cramp, play on the dark squares, and prepare a break with the b-pawn or the f-pawn. The d-pawn break usually needs everything behind it.'],
  iqp: ['Active pieces and the kingside: a knight in front of the pawn’s neighbour file, a battery towards the king, and the pawn’s advance when it opens the game on good terms. Avoid exchanges.', 'Blockade the square in front of the pawn, exchange minor pieces, and attack the pawn when few pieces are left.'],
  hanging: ['Keep the two pawns abreast, use the space and the files beside them, and advance one when the advance breaks through.', 'Attack them with pieces and with pawn levers until one has to advance, then blockade the square it leaves behind.'],
  french: ['Play on the kingside, where the advanced pawn gives space, and hold the base of the chain.', 'Attack the chain at both ends: the c-pawn against its base and the f-pawn against its head. Find work for the bishop shut in behind the pawns.'],
  sicilian: ['The half-open c-file and a queenside advance with the b-pawn. The d-pawn break, when it can be played safely, frees the game at a stroke.', 'More space and the half-open d-file: pieces against the d-pawn and the square in front of it, and a pawn advance on the kingside.'],
  kid: ['Play on the queenside, where the pawns point: the c-pawn break against the base of the opposing chain, then the c-file.', 'Play on the kingside: the f-pawn break, and if the centre stays closed, the f- and g-pawns advancing on the king.'],
  stonewall: ['A knight on the outpost in front of the opposing e-pawn, play on the kingside, and a route into the game for the bishop shut in by the wall.', 'A knight on the hole in front of the wall’s e-pawn, an exchange of the dark-squared bishops, and a pawn break in the centre or on the c-file.'],
};

const SIDE = { w: 'White', b: 'Black' } as const;
/** who has the formation in this position, as a sentence: "The Maróczy Bind: White has pawns on c4 and e4." */
export function formationLead(fen: string, fm: FormationId): string {
  const f = formationOf(fen, fm);
  const name = FORMATION_NAME[fm];
  return `${name.charAt(0).toUpperCase()}${name.slice(1)}: ${SIDE[f?.owner ?? 'w']} has ${OWNER_HAS[fm]}.`;
}
/** the textbook plan of the side to move, given the formation and whether the mover is its owner */
export function planOfMover(p: { fm?: FormationId; owner?: boolean }): string { return p.fm ? PLANS[p.fm][p.owner ? 0 : 1] : ''; }
/** the squares of the formation's pawns, for marking */
export const formationSquares = (fen: string, fm: FormationId): Square[] => formationOf(fen, fm)?.squares ?? [];

/** a pawn advance: file, and the rank it arrives on, counted from the mover's own back rank */
type Push = [file: number, toRank: number];
const B = 1;
/** the thematic pawn breaks of each side: [the owner's, the other side's] */
const BREAKS: Record<FormationId, [Push[], Push[]]> = {
  carlsbad: [[[B, 4], [E, 3]], [[C, 3]]],
  maroczy: [[[E, 4], [C, 4]], [[B, 3], [D, 3], [F, 3]]],
  iqp: [[[D, 4]], []],
  hanging: [[[D, 4], [C, 4]], []],
  french: [[[F, 4]], [[C, 3], [F, 2]]],
  sicilian: [[[D, 3], [B, 3]], [[F, 4], [E, 4], [G, 4]]],
  kid: [[[C, 4], [F, 3]], [[F, 3], [C, 2], [B, 3]]],
  stonewall: [[[E, 3], [C, 3], [G, 3]], [[E, 3]]],
};
/** the thematic pawn breaks that the side to move can legally play now, as UCI moves */
export function formationBreaks(c: Chess, f: FormationFact): string[] {
  const col = c.turn();
  const wanted = BREAKS[f.id][col === f.owner ? 0 : 1];
  const out: string[] = [];
  for (const m of c.moves({ verbose: true })) {
    if (m.piece !== 'p' || m.captured || m.promotion) continue;
    if (wanted.some(([file, to]) => fileOf(m.to) === file && rel(m.to, col) === to)) out.push(m.from + m.to);
  }
  return out;
}

export type CentreType = 'closed' | 'open' | 'semi-open';
/**
 * The kind of centre, when the d- and e-pawns make it plain, and null when they do not (pawns in contact that can
 * still capture, or a centre that fits none of the three):
 *   closed: on both centre files a white pawn stands directly in front of a black one
 *   open: neither side has a pawn on the d- or e-file
 *   semi-open: one side has exactly one centre pawn, on its fourth rank; the other side has centre pawns only on
 *     its second and third ranks, and no pawn stands directly in front of another
 */
export function centreType(fen: string): { type: CentreType; side?: Color } | null {
  const c = tryChess(fen);
  if (!c) return null;
  const w = pawnsOf(c, 'w').filter((s) => fileOf(s) === D || fileOf(s) === E), b = pawnsOf(c, 'b').filter((s) => fileOf(s) === D || fileOf(s) === E);
  if (!w.length && !b.length) return { type: 'open' };
  const locked = (file: number) => w.some((s) => fileOf(s) === file && b.some((t) => fileOf(t) === file && rankOf(t) === rankOf(s) + 1));
  if (locked(D) && locked(E)) return { type: 'closed' };
  if (locked(D) || locked(E)) return null;
  // pawns that can capture each other mean the centre is not settled yet
  if (w.some((s) => b.some((t) => Math.abs(fileOf(t) - fileOf(s)) === 1 && rankOf(t) === rankOf(s) + 1))) return null;
  for (const col of ['w', 'b'] as Color[]) {
    const mine = col === 'w' ? w : b, theirs = col === 'w' ? b : w;
    if (mine.length === 1 && rel(mine[0], col) === 3 && theirs.length >= 1 && theirs.every((s) => rel(s, opp(col)) <= 2)) return { type: 'semi-open', side: col };
  }
  return null;
}
export const CENTRE_NAME: Record<CentreType, string> = { closed: 'Closed', open: 'Open', 'semi-open': 'Semi-open' };
/** what each kind of centre asks for, as a generality */
export const CENTRE_ASKS: Record<CentreType, string> = {
  closed: 'The centre pawns are locked, so nothing can pass through the middle. Play moves to the wings, behind pawn breaks, and there is time to manoeuvre. Knights are at home here, and a king can stay in the middle longer than usual.',
  open: 'No pawns stand in the centre. Pieces decide: development, open files and diagonals, and king safety come before everything, and a pawn advance on a wing usually just weakens its own king.',
  'semi-open': 'One side has a pawn in the centre and more space; the other has a half-open file and aims pieces at that pawn. The side with the pawn plays for space and an attack, the other side for pressure on the pawn and a freeing break.',
};

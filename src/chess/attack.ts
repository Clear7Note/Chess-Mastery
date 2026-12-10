/**
 * Attacks on the king, read off the board: who bears on the king's zone, who defends it, and what kind of
 * attacking move a given move is.
 *
 * Everything here is a count or a description of one move. None of it says whether an attack works: that is the
 * engine's verdict, stored with each practice position. The counts ignore pieces lined up behind others, and say so
 * wherever they are shown.
 */
import { PIECE_VALUE, fileOf, findKing, onBoard, other, pieces, rankOf, toSquare, tryChess, type Chess, type Color, type Placed, type Square } from './core';

export interface KingZone {
  king: Square;
  /** the squares next to the king, and the three squares two ranks in front of it */
  zone: Square[];
  /** the king's own pawns on the two ranks in front of it, on its file and the files next to it */
  shield: Square[];
  /** enemy pieces (not pawns, not the king) that attack at least one square of the zone */
  attackers: Placed[];
  /** enemy pawns that attack a square of the zone or stand in it */
  attackingPawns: Square[];
  /** the king's own pieces (not pawns, not the king) that guard at least one square of the zone */
  defenders: Placed[];
}

const forward = (col: Color) => (col === 'w' ? 1 : -1);
/** rank counted from the side's own back rank, 0 to 7 */
export const relRank = (s: Square, col: Color) => (col === 'w' ? rankOf(s) : 7 - rankOf(s));

export function kingZone(c: Chess, col: Color): KingZone | null {
  const king = findKing(c, col);
  if (!king) return null;
  const f = fileOf(king), r = rankOf(king), dir = forward(col), them = other(col);
  const zone: Square[] = [];
  for (const df of [-1, 0, 1]) for (const dr of [-1, 0, 1, 2]) {
    if (df === 0 && dr === 0) continue;
    if (onBoard(f + df, r + dr * dir)) zone.push(toSquare(f + df, r + dr * dir));
  }
  const inZone = new Set<Square>(zone);
  const shield = zone.filter((s) => { const p = c.get(s); const ahead = (rankOf(s) - r) * dir; return !!p && p.type === 'p' && p.color === col && ahead >= 1; });
  const bears = (side: Color) => { const set = new Set<Square>(); for (const s of zone) for (const a of c.attackers(s, side)) set.add(a); return set; };
  const theirs = bears(them), mine = bears(col);
  const attackers = pieces(c, them).filter((p) => p.type !== 'p' && p.type !== 'k' && theirs.has(p.square));
  const attackingPawns = pieces(c, them).filter((p) => p.type === 'p' && (theirs.has(p.square) || inZone.has(p.square))).map((p) => p.square);
  const defenders = pieces(c, col).filter((p) => p.type !== 'p' && p.type !== 'k' && mine.has(p.square));
  return { king, zone, shield, attackers, attackingPawns, defenders };
}

/** where the king lives: castled short, castled long, or still in the middle */
export function kingWing(c: Chess, col: Color): 'kingside' | 'queenside' | 'centre' {
  const k = findKing(c, col)!; const f = fileOf(k);
  return f >= 6 ? 'kingside' : f <= 2 ? 'queenside' : 'centre';
}
/**
 * The king is still in the middle: on its first rank on the d- or e-file, or one step to the side with its own rook
 * still shut in the corner behind it (a king that has moved without castling). A king on c1 or g1 with the rook
 * inside it has castled and does not count.
 */
export function kingInCentre(c: Chess, col: Color): boolean {
  const k = findKing(c, col)!; const f = fileOf(k), r = rankOf(k);
  if (relRank(k, col) !== 0) return false;
  if (f === 3 || f === 4) return true;
  const rookOn = (file: number) => { const p = c.get(toSquare(file, r)); return !!p && p.type === 'r' && p.color === col; };
  if (f === 5) return rookOn(6) || rookOn(7);
  if (f === 2) return rookOn(0) || rookOn(1);
  return false;
}
export const oppositeCastling = (c: Chess): boolean => { const w = kingWing(c, 'w'), b = kingWing(c, 'b'); return w !== 'centre' && b !== 'centre' && w !== b; };

export type AttackTheme = 'king-centre' | 'shield-sacrifice' | 'pawn-storm' | 'line-opening' | 'reinforce';
export const ATTACK_THEMES: AttackTheme[] = ['reinforce', 'line-opening', 'shield-sacrifice', 'king-centre', 'pawn-storm'];

/** an enemy pawn in front of the king, on its file or a neighbouring one, one or two ranks ahead: part of the shelter */
export function shelterPawns(c: Chess, col: Color): Square[] {
  const k = findKing(c, col)!; const dir = forward(col);
  return pieces(c, col).filter((p) => p.type === 'p' && Math.abs(fileOf(p.square) - fileOf(k)) <= 1 && [1, 2].includes((rankOf(p.square) - rankOf(k)) * dir)).map((p) => p.square);
}

/** captures of a shelter pawn by a piece that can be taken back: the sacrifices a learner is tempted by */
export function shieldSacrifices(c: Chess): string[] {
  const me = c.turn(), them = other(me);
  const shelter = new Set(shelterPawns(c, them));
  return c.moves({ verbose: true })
    .filter((m) => m.piece !== 'p' && m.piece !== 'k' && shelter.has(m.to) && c.attackers(m.to, them).length > 0)
    .map((m) => m.from + m.to);
}

/**
 * What kind of attacking move this is, or null when it is not an attacking move by these tests.
 * Tested in order: a sacrifice on the shelter, then (against a king in the centre) a check, a centre pawn move that
 * takes or attacks something, or a move that adds an attacker, then a pawn storm with the kings on opposite wings, then a pawn move that
 * attacks or takes a pawn in front of the king (on its file or up to two files away), then a quiet piece move that
 * adds an attacker to the king's zone as a rook lift, as a battery, or as at least the third piece there.
 */
export function attackTheme(fen: string, uci: string): AttackTheme | null {
  const c = tryChess(fen);
  if (!c) return null;
  const me = c.turn(), them = other(me);
  const from = uci.slice(0, 2) as Square, to = uci.slice(2, 4) as Square;
  const piece = c.get(from); const target = c.get(to);
  if (!piece || piece.color !== me) return null;
  const before = kingZone(c, them);
  if (!before) return null;
  const queen = pieces(c, me).some((p) => p.type === 'q');
  if (!queen) return null;
  // a middlegame: at least six pieces besides kings and pawns are still on the board
  if (pieces(c, 'w').concat(pieces(c, 'b')).filter((p) => p.type !== 'p' && p.type !== 'k').length < 6) return null;
  // a plain win of material is a tactic, not an attack: taking a piece worth as much as the one that takes
  if (target && target.type !== 'p' && PIECE_VALUE[target.type] >= PIECE_VALUE[piece.type]) return null;
  const d = tryChess(fen)!;
  let san: string;
  try { san = d.move({ from, to, promotion: uci[4] }).san; } catch { return null; }
  const after = kingZone(d, them);
  const added = !!after && after.attackers.length > before.attackers.length;
  const check = /[+#]/.test(san);

  if (piece.type !== 'p' && piece.type !== 'k' && target && before.zone.includes(to) && c.attackers(to, them).length > 0 && PIECE_VALUE[piece.type] > PIECE_VALUE[target.type]) return 'shield-sacrifice';
  if (kingInCentre(c, them)) {
    // a centre pawn move that takes something or attacks something: a break, not a developing move
    const hits = piece.type === 'p' && [-1, 1].some((df) => { const f = fileOf(to) + df, r = rankOf(to) + forward(me); if (!onBoard(f, r)) return false; const q = c.get(toSquare(f, r)); return !!q && q.color === them; });
    const centrePawn = piece.type === 'p' && fileOf(to) >= 2 && fileOf(to) <= 5 && (!!target || hits);
    if (check || centrePawn || added) return 'king-centre';
    return null;
  }
  if (piece.type === 'p') {
    // the pawns the lever is aimed at: the shelter, and the pawns one file further out on the same ranks
    // (two files out only towards the edge of the board: with the king on g8 the h-, g- and f-pawns, not the e-pawn)
    const edge = (f: number) => f <= 1 || f >= 6;
    const near = pieces(c, them).filter((p) => { const df = Math.abs(fileOf(p.square) - fileOf(before.king)); return p.type === 'p' && (df <= 1 || (df === 2 && edge(fileOf(p.square)))) && [1, 2].includes((rankOf(p.square) - rankOf(before.king)) * forward(them)); }).map((p) => p.square);
    const touches = near.some((s) => Math.abs(fileOf(s) - fileOf(to)) === 1 && rankOf(s) - rankOf(to) === forward(me)) || (!!target && near.includes(to));
    const wingFile = kingWing(c, them) === 'kingside' ? fileOf(to) >= 5 : fileOf(to) <= 2;
    if (oppositeCastling(c) && wingFile && relRank(to, me) >= 3) return 'pawn-storm';
    if (touches) return 'line-opening';
    return null;
  }
  if (piece.type !== 'k' && !target && !check && added && reinforceKindOn(c, d, from, to, after!)) return 'reinforce';
  return null;
}

export type ReinforceKind = 'lift' | 'battery' | 'join';
const DIRS: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

/** the piece on `sq` stands on one line with another of its own line pieces, and that line runs into the king's zone */
function batteryOn(d: Chess, sq: Square, zone: Set<Square>): boolean {
  const p = d.get(sq);
  if (!p || !['q', 'r', 'b'].includes(p.type)) return false;
  const f = fileOf(sq), r = rankOf(sq);
  for (const [df, dr] of DIRS) {
    const diag = df !== 0 && dr !== 0;
    const slides = (t: string) => t === 'q' || (diag ? t === 'b' : t === 'r');
    if (!slides(p.type)) continue;
    let x = f + df, y = r + dr, partnerAhead = false, hits = false;
    while (onBoard(x, y)) {
      const s = toSquare(x, y); const q = d.get(s);
      if (zone.has(s)) hits = true;
      if (q) { if (q.color === p.color && slides(q.type) && !partnerAhead) partnerAhead = true; else break; }
      x += df; y += dr;
    }
    if (!hits) continue;
    if (partnerAhead) return true;
    x = f - df; y = r - dr;
    while (onBoard(x, y)) { const q = d.get(toSquare(x, y)); if (q) { if (q.color === p.color && slides(q.type)) return true; break; } x -= df; y -= dr; }
  }
  return false;
}

function reinforceKindOn(c: Chess, d: Chess, from: Square, to: Square, after: KingZone): ReinforceKind | null {
  const piece = c.get(from)!; const me = piece.color;
  if (piece.type === 'r' && relRank(to, me) >= 2 && relRank(to, me) <= 4 && (relRank(from, me) < relRank(to, me) || rankOf(from) === rankOf(to))) return 'lift';
  if (batteryOn(d, to, new Set(after.zone))) return 'battery';
  return after.attackers.length >= 3 ? 'join' : null;
}

/**
 * How a quiet move adds to the attack: a rook lift (the rook goes up to its third, fourth or fifth rank, or along
 * it), a battery (two line pieces on one line that runs into the king's zone), or simply one more piece joining
 * when at least three then bear on the zone. Null when the move is not a reinforcing move by the tests above.
 */
export function reinforceKind(fen: string, uci: string): ReinforceKind | null {
  if (attackTheme(fen, uci) !== 'reinforce') return null;
  const c = tryChess(fen)!; const d = tryChess(fen)!;
  const from = uci.slice(0, 2) as Square, to = uci.slice(2, 4) as Square;
  d.move({ from, to, promotion: uci[4] });
  return reinforceKindOn(c, d, from, to, kingZone(d, other(c.turn()))!);
}

const ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'];
/**
 * A sentence or two on what kind of attacking move this is and how the count near the king stands after it, read
 * off the board for the feedback of the attack drills. Null when the move is not an attacking move by these tests.
 */
export function describeAttackMove(fen: string, uci: string): string | null {
  const theme = attackTheme(fen, uci);
  const c = tryChess(fen); const d = tryChess(fen);
  if (!theme || !c || !d) return null;
  const me = c.turn(), them = other(me);
  const from = uci.slice(0, 2) as Square, to = uci.slice(2, 4) as Square;
  const target = c.get(to);
  d.move({ from, to, promotion: uci[4] });
  const before = kingZone(c, them)!, after = kingZone(d, them)!;
  const side = me === 'w' ? 'White' : 'Black';
  const kind = theme === 'reinforce' ? reinforceKindOn(c, d, from, to, after) : null;
  const what =
    theme === 'shield-sacrifice' ? `A sacrifice on the shelter: a piece is given up for the ${target?.type === 'p' ? 'pawn' : 'piece'} on ${to}, next to the king, on a square where it can be taken.`
    : theme === 'king-centre' ? 'The enemy king is still in the middle, and this move is aimed at it before it can get away.'
    : theme === 'pawn-storm' ? 'A pawn storm: the kings are on opposite wings, and this pawn is advancing on the wing where the enemy king lives.'
    : theme === 'line-opening' ? 'A pawn lever: the pawn attacks or takes one of the pawns in front of the king, so that a line will open.'
    : kind === 'lift' ? `A rook lift: the rook uses its ${ORD[relRank(to, me)]} rank, in front of its own pawns, to reach the king’s side.`
    : kind === 'battery' ? `A battery: two of ${side}’s pieces now stand on one line that runs into the squares round the king.`
    : 'One more piece joins the attack with a quiet move.';
  const n = (k: number) => `${k} piece${k === 1 ? '' : 's'}`;
  return `${what} Before it, ${n(before.attackers.length)} of ${side}’s bore on the squares round the king; after it, ${after.attackers.length}, against ${n(after.defenders.length)} defending besides the king. The count ignores pieces lined up behind others.`;
}

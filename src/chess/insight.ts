/**
 * Position insight: deterministic, rules-based facts about a position
 * (control, loose pieces, exchanges, king escape squares, pawn structure, what changed).
 * Everything here is computed from the board — nothing is guessed — so it is safe to show
 * to students and to hand to the AI tutor as ground truth.
 */
import {
  ALL_SQUARES, Chess, FILES, PIECE_NAME, PIECE_VALUE, fileOf, findKing, onBoard, other, pieces, rankOf, toSquare, tryChess,
  type Color, type Move, type PieceSymbol, type Placed, type Square,
} from './core';

const KNIGHT_D = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
const KING_D = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const ORTH = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** Squares the piece on `square` attacks/controls (includes squares holding its own pieces, i.e. what it defends). */
export function pieceAttacks(c: Chess, square: Square): Square[] {
  const p = c.get(square);
  if (!p) return [];
  const f = fileOf(square), r = rankOf(square);
  const out: Square[] = [];
  const step = (dirs: number[][], slide: boolean) => {
    for (const [df, dr] of dirs) {
      let nf = f + df, nr = r + dr;
      while (onBoard(nf, nr)) {
        const s = toSquare(nf, nr);
        out.push(s);
        if (!slide || c.get(s)) break;
        nf += df; nr += dr;
      }
    }
  };
  switch (p.type) {
    case 'p': { const dr = p.color === 'w' ? 1 : -1; for (const df of [-1, 1]) if (onBoard(f + df, r + dr)) out.push(toSquare(f + df, r + dr)); break; }
    case 'n': step(KNIGHT_D, false); break;
    case 'k': step(KING_D, false); break;
    case 'b': step(DIAG, true); break;
    case 'r': step(ORTH, true); break;
    case 'q': step([...DIAG, ...ORTH], true); break;
  }
  return out;
}

export const attackersOf = (c: Chess, sq: Square, by: Color): Square[] => c.attackers(sq, by);

/** Map of every square to the number of white / black attackers. */
export function controlMap(c: Chess): Record<string, { w: number; b: number }> {
  const map: Record<string, { w: number; b: number }> = {};
  for (const s of ALL_SQUARES) map[s] = { w: 0, b: 0 };
  for (const p of pieces(c)) for (const s of pieceAttacks(c, p.square)) map[s][p.color]++;
  return map;
}

/**
 * Static exchange evaluation on a square: material (in pawns) the side `by` wins by starting captures there.
 * Uses a scratch board so x-ray attackers are discovered naturally. Pins are ignored (standard SEE).
 */
export function exchangeOn(c: Chess, target: Square, by: Color): number {
  const victim = c.get(target);
  if (!victim || victim.color === by) return 0;
  return seeResolve(c, target, by);
}

/** Straightforward recursive SEE (clear and correct; boards are tiny so cost is irrelevant). */
function seeResolve(c: Chess, target: Square, by: Color): number {
  const scratch = new Chess(c.fen(), { skipValidation: true });
  const rec = (side: Color): number => {
    const victim = scratch.get(target);
    if (!victim) return 0;
    const atk = scratch.attackers(target, side).sort((x, y) => PIECE_VALUE[scratch.get(x)!.type] - PIECE_VALUE[scratch.get(y)!.type]);
    for (const a of atk) {
      const mover = scratch.get(a)!;
      if (mover.type === 'k' && scratch.attackers(target, other(side)).length) continue;
      const promo = mover.type === 'p' && (rankOf(target) === 0 || rankOf(target) === 7);
      scratch.remove(a); scratch.remove(target);
      scratch.put({ type: promo ? 'q' : mover.type, color: mover.color }, target);
      const gain = PIECE_VALUE[victim.type] + (promo ? 8 : 0) - rec(other(side));
      scratch.remove(target);
      scratch.put(mover, a);
      scratch.put(victim, target);
      return Math.max(0, gain); // the capturing side may always decline
    }
    return 0;
  };
  return rec(by);
}

export interface LoosePiece extends Placed {
  attackers: Square[];
  defenders: Square[];
  /** material the opponent wins by capturing here right now (0 = merely undefended, not yet attacked profitably) */
  loss: number;
  status: 'hanging' | 'underdefended' | 'undefended';
}

/**
 * Pieces of `color` that are in danger or loose.
 *  - hanging: attacked and not defended at all
 *  - underdefended: defended, but the exchange still loses material (too many attackers / cheaper attacker)
 *  - undefended: nobody attacks it yet, but nothing defends it either ("loose pieces drop off")
 */
export function loosePieces(c: Chess, color: Color, includeUnattacked = true): LoosePiece[] {
  const out: LoosePiece[] = [];
  for (const p of pieces(c, color)) {
    if (p.type === 'k') continue;
    const attackers = c.attackers(p.square, other(color));
    const defenders = c.attackers(p.square, color);
    const loss = attackers.length ? seeResolve(c, p.square, other(color)) : 0;
    if (attackers.length && loss > 0) out.push({ ...p, attackers, defenders, loss, status: defenders.length ? 'underdefended' : 'hanging' });
    else if (includeUnattacked && !defenders.length && p.type !== 'p') out.push({ ...p, attackers, defenders, loss: 0, status: 'undefended' });
  }
  return out;
}

export const enPrise = (c: Chess, color: Color) => loosePieces(c, color, false);

export function material(c: Chess): { w: number; b: number; diff: number; counts: Record<Color, Record<PieceSymbol, number>> } {
  const counts = { w: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 }, b: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 } } as Record<Color, Record<PieceSymbol, number>>;
  let w = 0, b = 0;
  for (const p of pieces(c)) {
    counts[p.color][p.type]++;
    if (p.type !== 'k') { if (p.color === 'w') w += PIECE_VALUE[p.type]; else b += PIECE_VALUE[p.type]; }
  }
  return { w, b, diff: w - b, counts };
}

/** Position with the move handed to the other side ("what would they do if I passed?"). Null when illegal (side to move is in check). */
export function nullMove(c: Chess): Chess | null {
  if (c.inCheck()) return null;
  const parts = c.fen().split(' ');
  parts[1] = parts[1] === 'w' ? 'b' : 'w';
  parts[3] = '-';
  return tryChess(parts.join(' '));
}

export interface ForcingMoves { checks: Move[]; captures: Move[]; mates: Move[] }
export function forcingMoves(c: Chess): ForcingMoves {
  const moves = c.moves({ verbose: true });
  return {
    mates: moves.filter((m) => m.san.endsWith('#')),
    checks: moves.filter((m) => m.san.endsWith('+')),
    captures: moves.filter((m) => m.captured),
  };
}

export interface Threat { move: Move; kind: 'mate' | 'win-material' | 'check'; gain: number; text: string }

/**
 * Immediate (one-move) threats that `color` has in this position: mates in one and captures that win material.
 * If it is not `color`'s turn we analyse the null-move position.
 */
export function immediateThreats(c: Chess, color: Color): Threat[] {
  const pos = c.turn() === color ? c : nullMove(c);
  if (!pos) return [];
  const out: Threat[] = [];
  for (const m of pos.moves({ verbose: true })) {
    if (m.san.endsWith('#')) { out.push({ move: m, kind: 'mate', gain: 100, text: `${m.san} is checkmate` }); continue; }
    if (m.captured) {
      const gain = captureGain(pos, m);
      if (gain > 0) out.push({ move: m, kind: 'win-material', gain, text: `${m.san} wins ${gain >= 9 ? 'the queen' : gain === 1 ? 'a pawn' : `material (about ${gain} points)`}` });
    }
  }
  return out.sort((a, b) => b.gain - a.gain);
}

/** Net material won by a capture after the best recapture sequence on that square. */
export function captureGain(c: Chess, m: Move): number {
  if (!m.captured) return 0;
  const after = new Chess(c.fen());
  after.move({ from: m.from, to: m.to, promotion: m.promotion });
  const back = seeResolve(after, m.to, after.turn());
  return PIECE_VALUE[m.captured] + (m.promotion ? PIECE_VALUE[m.promotion] - 1 : 0) - back;
}

export interface KingSquare { square: Square; state: 'free' | 'attacked' | 'own-piece' | 'capture' }
/** The king's neighbouring squares and whether it could step there. */
export function kingEscape(c: Chess, color: Color): KingSquare[] {
  const k = findKing(c, color);
  if (!k) return [];
  const out: KingSquare[] = [];
  const scratch = new Chess(c.fen(), { skipValidation: true });
  scratch.remove(k); // so sliders "see through" the king's current square
  for (const [df, dr] of KING_D) {
    const f = fileOf(k) + df, r = rankOf(k) + dr;
    if (!onBoard(f, r)) continue;
    const s = toSquare(f, r);
    const occ = c.get(s);
    if (occ && occ.color === color) { out.push({ square: s, state: 'own-piece' }); continue; }
    if (scratch.isAttacked(s, other(color))) { out.push({ square: s, state: 'attacked' }); continue; }
    out.push({ square: s, state: occ ? 'capture' : 'free' });
  }
  return out;
}

export interface PawnFacts {
  isolated: Square[]; doubled: Square[]; passed: Square[]; backward: Square[];
  islands: number; openFiles: string[]; halfOpenFiles: string[];
}
export function pawnStructure(c: Chess, color: Color): PawnFacts {
  const mine = pieces(c, color).filter((p) => p.type === 'p').map((p) => p.square);
  const theirs = pieces(c, other(color)).filter((p) => p.type === 'p').map((p) => p.square);
  const dir = color === 'w' ? 1 : -1;
  const onFile = (list: Square[], f: number) => list.filter((s) => fileOf(s) === f);
  const isolated: Square[] = [], doubled: Square[] = [], passed: Square[] = [], backward: Square[] = [];
  for (const s of mine) {
    const f = fileOf(s), r = rankOf(s);
    const neighbours = [...onFile(mine, f - 1), ...onFile(mine, f + 1)];
    if (!neighbours.length) isolated.push(s);
    if (onFile(mine, f).length > 1) doubled.push(s);
    const ahead = (t: Square) => (color === 'w' ? rankOf(t) > r : rankOf(t) < r);
    if (![f - 1, f, f + 1].some((ff) => onFile(theirs, ff).some(ahead))) passed.push(s);
    // backward: no friendly pawn beside or behind on adjacent files, and the stop square is controlled by an enemy pawn
    const supportable = neighbours.some((n) => (color === 'w' ? rankOf(n) <= r : rankOf(n) >= r));
    if (neighbours.length && !supportable && onBoard(f, r + dir)) {
      const stop = toSquare(f, r + dir);
      const enemyPawnHits = theirs.some((t) => Math.abs(fileOf(t) - f) === 1 && rankOf(t) === rankOf(stop) + dir);
      if (enemyPawnHits && !c.get(stop)) backward.push(s);
    }
  }
  const files = new Set(mine.map(fileOf));
  let islands = 0;
  for (let f = 0; f < 8; f++) if (files.has(f) && !files.has(f - 1)) islands++;
  const openFiles: string[] = [], halfOpenFiles: string[] = [];
  for (let f = 0; f < 8; f++) {
    const m = onFile(mine, f).length, t = onFile(theirs, f).length;
    if (!m && !t) openFiles.push(FILES[f]);
    else if (!m && t) halfOpenFiles.push(FILES[f]);
  }
  return { isolated, doubled, passed, backward, islands, openFiles, halfOpenFiles };
}

/** Pseudo-mobility: squares a piece attacks that are not occupied by its own men (and, optionally, not covered by enemy pawns). */
export function mobility(c: Chess, square: Square, safeFromPawns = true): Square[] {
  const p = c.get(square);
  if (!p) return [];
  if (p.type === 'p') {
    const dir = p.color === 'w' ? 1 : -1;
    const out: Square[] = [];
    const f = fileOf(square), r = rankOf(square);
    if (onBoard(f, r + dir) && !c.get(toSquare(f, r + dir))) out.push(toSquare(f, r + dir));
    for (const s of pieceAttacks(c, square)) { const o = c.get(s); if (o && o.color !== p.color) out.push(s); }
    return out;
  }
  const enemyPawnAttacks = new Set<Square>();
  if (safeFromPawns) for (const e of pieces(c, other(p.color))) if (e.type === 'p') pieceAttacks(c, e.square).forEach((s) => enemyPawnAttacks.add(s));
  return pieceAttacks(c, square).filter((s) => {
    const o = c.get(s);
    if (o && o.color === p.color) return false;
    if (safeFromPawns && p.type !== 'k' && enemyPawnAttacks.has(s) && !(o && PIECE_VALUE[o.type] >= PIECE_VALUE[p.type])) return false;
    return true;
  });
}

export interface ActivityRow extends Placed { mobility: number; attacks: number; central: boolean; onStart: boolean }
/** Activity table for one side's pieces (excluding pawns and king) — used by the "best / worst piece" trainers. */
export function activity(c: Chess, color: Color): ActivityRow[] {
  const start: Record<string, string[]> = { n: color === 'w' ? ['b1', 'g1'] : ['b8', 'g8'], b: color === 'w' ? ['c1', 'f1'] : ['c8', 'f8'], r: color === 'w' ? ['a1', 'h1'] : ['a8', 'h8'], q: color === 'w' ? ['d1'] : ['d8'] };
  return pieces(c, color).filter((p) => p.type !== 'p' && p.type !== 'k').map((p) => {
    const mob = mobility(c, p.square);
    const f = fileOf(p.square), r = rankOf(p.square);
    return { ...p, mobility: mob.length, attacks: pieceAttacks(c, p.square).filter((s) => { const o = c.get(s); return !!o && o.color !== color; }).length, central: f >= 2 && f <= 5 && r >= 2 && r <= 5, onStart: (start[p.type] ?? []).includes(p.square) };
  });
}

/** Pins against the king: pieces of `color` that cannot (fully) move because they shield their king. */
export function absolutePins(c: Chess, color: Color): { pinned: Square; by: Square }[] {
  const k = findKing(c, color);
  if (!k) return [];
  const out: { pinned: Square; by: Square }[] = [];
  for (const [df, dr] of [...DIAG, ...ORTH]) {
    let f = fileOf(k) + df, r = rankOf(k) + dr;
    let shield: Square | null = null;
    while (onBoard(f, r)) {
      const s = toSquare(f, r);
      const o = c.get(s);
      if (o) {
        if (!shield) { if (o.color !== color) break; shield = s; }
        else {
          const diag = df !== 0 && dr !== 0;
          if (o.color !== color && (o.type === 'q' || (diag ? o.type === 'b' : o.type === 'r'))) out.push({ pinned: shield, by: s });
          break;
        }
      }
      f += df; r += dr;
    }
  }
  return out;
}

export interface ChangeReport {
  move: Move;
  newlyAttacked: LoosePiece[];      // mover's opponent pieces that became en prise because of the move
  abandoned: { piece: Placed; wasDefendedBy: Square }[]; // mover's own pieces that lost a defender (the moved piece)
  moverNowLoose: LoosePiece[];      // mover's pieces that are now en prise
  opened: { slider: Placed; newSquares: Square[] }[]; // lines opened for sliders of either colour
  newThreats: Threat[];             // what the mover now threatens (null-move threats) that did not exist before
  givesCheck: boolean;
}

/** What changed on the board when `san` was played from `fenBefore`. The backbone of the "What changed?" routine. */
export function whatChanged(fenBefore: string, moveInput: string | { from: string; to: string; promotion?: string }): ChangeReport | null {
  const before = tryChess(fenBefore);
  if (!before) return null;
  const after = new Chess(fenBefore);
  let move: Move;
  try { move = after.move(moveInput as string); } catch { return null; }
  const mover = move.color, opp = other(mover);

  const key = (l: { square: Square }) => l.square;
  const oppLooseBefore = new Set(enPrise(before, opp).map(key));
  const newlyAttacked = enPrise(after, opp).filter((l) => !oppLooseBefore.has(l.square));

  const moverLooseBefore = new Set(enPrise(before, mover).map(key));
  const moverNowLoose = enPrise(after, mover).filter((l) => !moverLooseBefore.has(l.square) || l.square === move.to);

  const abandoned: ChangeReport['abandoned'] = [];
  for (const s of pieceAttacks(before, move.from)) {
    const o = before.get(s);
    if (o && o.color === mover && o.type !== 'k' && s !== move.to) {
      const stillDefended = after.get(s) && after.attackers(s, mover).length > 0;
      const attacked = after.attackers(s, opp).length > 0;
      if (!stillDefended && attacked) abandoned.push({ piece: { square: s, type: o.type, color: o.color }, wasDefendedBy: move.from });
    }
  }

  const opened: ChangeReport['opened'] = [];
  for (const p of pieces(after)) {
    if (!['b', 'r', 'q'].includes(p.type) || p.square === move.to) continue;
    const prev = before.get(p.square);
    if (!prev || prev.type !== p.type || prev.color !== p.color) continue;
    const was = new Set(pieceAttacks(before, p.square));
    const now = pieceAttacks(after, p.square).filter((s) => !was.has(s));
    if (now.length) opened.push({ slider: p, newSquares: now });
  }

  const threatsBefore = new Set(immediateThreats(before, mover).map((t) => t.move.san));
  const newThreats = immediateThreats(after, mover).filter((t) => !threatsBefore.has(t.move.san));

  return { move, newlyAttacked, abandoned, moverNowLoose, opened, newThreats, givesCheck: after.inCheck() };
}

/** Sentences summarising a change report, in plain language. */
export function describeChange(r: ChangeReport): string[] {
  const out: string[] = [];
  const pn = (p: { type: PieceSymbol; square: Square }) => `${PIECE_NAME[p.type]} on ${p.square}`;
  if (r.givesCheck) out.push(`${r.move.san} gives check.`);
  for (const t of r.newThreats.slice(0, 3)) out.push(`New threat: ${t.text}.`);
  for (const l of r.newlyAttacked) out.push(`The ${pn(l)} is now ${l.status === 'hanging' ? 'attacked and undefended' : 'attacked more times than it is defended'}.`);
  for (const a of r.abandoned) out.push(`The ${PIECE_NAME[r.move.piece]} stopped defending the ${pn(a.piece)}.`);
  for (const l of r.moverNowLoose) out.push(`The mover's ${pn(l)} can now be captured with gain.`);
  for (const o of r.opened.slice(0, 3)) out.push(`A line opened for the ${o.slider.color === 'w' ? 'white' : 'black'} ${pn(o.slider)} (new squares: ${o.newSquares.slice(0, 5).join(', ')}).`);
  if (!out.length) out.push('No new attacks or loose pieces: the move is a quiet one. Ask what it prepares.');
  return out;
}

export interface PositionFacts {
  turn: Color; material: ReturnType<typeof material>; inCheck: boolean;
  loose: Record<Color, LoosePiece[]>; threats: Record<Color, Threat[]>;
  pawns: Record<Color, PawnFacts>; activity: Record<Color, ActivityRow[]>;
  kingEscape: Record<Color, KingSquare[]>; pins: Record<Color, { pinned: Square; by: Square }[]>;
  castled: Record<Color, boolean | null>; developed: Record<Color, number>;
}

/** One-stop summary used by the evaluation worksheet, coach context and game-review heuristics. */
export function positionFacts(fen: string): PositionFacts | null {
  const c = tryChess(fen);
  if (!c) return null;
  const both = <T>(fn: (col: Color) => T) => ({ w: fn('w'), b: fn('b') });
  const act = both((col) => activity(c, col));
  return {
    turn: c.turn(), material: material(c), inCheck: c.inCheck(),
    loose: both((col) => loosePieces(c, col)), threats: both((col) => immediateThreats(c, col)),
    pawns: both((col) => pawnStructure(c, col)), activity: act,
    kingEscape: both((col) => kingEscape(c, col)), pins: both((col) => absolutePins(c, col)),
    castled: both((col) => { const k = findKing(c, col); if (!k) return null; const home = col === 'w' ? 'e1' : 'e8'; if (k === home) return false; return ['g1', 'c1', 'g8', 'c8', 'h1', 'b1', 'h8', 'b8'].includes(k) ? true : null; }),
    developed: both((col) => act[col].filter((a) => (a.type === 'n' || a.type === 'b') && !a.onStart).length),
  };
}

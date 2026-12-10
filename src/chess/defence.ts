/**
 * Defending moves, read off the board: what kind of defence a given move is.
 *
 * A practice position of the defensive module stores the saving move, the engine's line after it, and the move the
 * opponent threatened (the engine's first choice if the defender passed). The tests here sort the saving move by
 * method from those three things. None of them says that the move holds: that is the engine's verdict.
 *
 * A counterattack is read off the engine's line: the opponent's best reply to the saving move is the very capture or
 * check he threatened, so the threat is carried out and the defender is still all right. A perpetual check is the
 * engine's finding when the position is mined (the saving line is level and the defender's next three moves are checks).
 */
import { kingZone } from './attack';
import { PIECE_NAME, PIECE_VALUE, other, pieces, tryChess, type Chess, type Color, type PieceSymbol, type Square } from './core';

export type DefenceMethod = 'counter' | 'trade' | 'return' | 'run' | 'perpetual' | 'active' | 'parry';
export const DEFENCE_METHODS: DefenceMethod[] = ['active', 'counter', 'trade', 'return', 'run', 'perpetual', 'parry'];

const VAL = (t: PieceSymbol) => (t === 'k' ? 0 : PIECE_VALUE[t]);
/** material in points for one side, kings left out */
export const points = (c: Chess, col: Color) => pieces(c, col).reduce((s, p) => s + VAL(p.type), 0);
const play = (c: Chess, u: string) => { try { return c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { return null; } };

/**
 * Points the defender gives up in the first three half-moves of the line (his move, the reply, his next move):
 * the balance before, less the balance after. Two or more means material was returned or sacrificed.
 */
export function givenUp(fen: string, line: string[]): number {
  const c = tryChess(fen); if (!c) return 0;
  const me = c.turn(), them = other(me);
  const before = points(c, me) - points(c, them);
  let low = before;
  for (let i = 0; i < Math.min(3, line.length); i++) {
    if (!play(c, line[i])) break;
    // the balance counts after the opponent has replied or the defender has moved again, not in the middle of an exchange
    if (i >= 1) low = points(c, me) - points(c, them);
  }
  return before - low;
}

export interface Trade { piece: PieceSymbol; /** where the opponent's piece stood in the starting position */ from: Square; /** it bore on the squares round the defender's king, or it was the queen */ attacker: boolean }
/**
 * An exchange of equal pieces (not pawns) in the first three half-moves of the line: the defender takes and is taken
 * back on the same square, or offers a piece that is taken and takes back. Returns the opponent's piece that left
 * the board.
 */
export function tradeIn(fen: string, line: string[]): Trade | null {
  const c = tryChess(fen); if (!c || line.length < 2) return null;
  const me = c.turn();
  const zone = kingZone(c, me);
  const wasAttacker = (sq: Square, t: PieceSymbol) => t === 'q' || !!zone?.attackers.some((a) => a.square === sq);
  // where each opposing piece started, so that a piece that moves before it is exchanged is still recognised
  const origin = new Map<Square, Square>();
  const moves: { m: NonNullable<ReturnType<typeof play>>; /** where the opponent's piece involved in this move started: the one taken, or the one that moves */ theirs: Square }[] = [];
  for (let i = 0; i < Math.min(3, line.length); i++) {
    const before = (sq: Square) => origin.get(sq) ?? sq;
    const u = line[i]; const fromSq = u.slice(0, 2) as Square, toSq = u.slice(2, 4) as Square;
    const mine = c.turn() === me;
    const theirs = mine ? before(toSq) : before(fromSq);
    const m = play(c, u); if (!m) break;
    if (!mine) { origin.delete(fromSq); origin.set(toSq, theirs); }
    moves.push({ m, theirs });
  }
  for (let i = 0; i + 1 < moves.length; i++) {
    const a = moves[i].m, b = moves[i + 1].m;
    if (!a.captured || !b.captured || a.to !== b.to || a.captured === 'p' || VAL(a.captured) !== VAL(b.captured)) continue;
    // a took a piece and was taken back on the same square: the opponent's piece that left the board is the one a took (when a is the defender's move) or the one that took (when it is the opponent's)
    const type = a.color === me ? a.captured : a.piece;
    const from = moves[i].theirs;
    return { piece: type, from, attacker: wasAttacker(from, type) };
  }
  return null;
}

/** the move parries and makes a threat of its own: a check, or the piece that moved now attacks something worth more than itself or something unguarded */
export function makesThreat(fen: string, uci: string): { check: boolean; target?: { type: PieceSymbol; square: Square } } | null {
  const c = tryChess(fen); if (!c) return null;
  const me = c.turn(), them = other(me);
  const m = play(c, uci); if (!m) return null;
  const check = c.inCheck();
  let target: { type: PieceSymbol; square: Square } | undefined;
  for (const p of pieces(c, them)) {
    if (p.type === 'k' || p.type === 'p') continue;
    if (!c.attackers(p.square, me).includes(m.to as Square)) continue;
    const guarded = c.attackers(p.square, them).length > 0;
    if (VAL(p.type) > VAL(m.piece) || !guarded) { if (!target || VAL(p.type) > VAL(target.type)) target = { type: p.type, square: p.square }; }
  }
  return check || target ? { check, target } : null;
}

/** the defender offers a piece that is taken where it lands, and is at least two points down on the deal after his next move */
export function offersPiece(fen: string, line: string[]): boolean {
  const c = tryChess(fen); if (!c || line.length < 2) return false;
  const m = play(c, line[0]); if (!m) return false;
  const r = play(c, line[1]);
  return !!r && !!r.captured && r.to === m.to && givenUp(fen, line) >= 2;
}

/**
 * The threat is carried out all the same: the move the opponent threatened was a capture or a check, and after the
 * saving move it is still legal and still a capture or a check.
 */
export function threatStands(fen: string, move: string, threat: string | undefined): boolean {
  if (!threat) return false;
  const p = fen.split(' '); p[1] = p[1] === 'w' ? 'b' : 'w'; p[3] = '-';
  const before = tryChess(p.join(' ')); const after = tryChess(fen);
  if (!before || !after || !play(after, move)) return false;
  const t0 = play(before, threat); const t1 = play(after, threat);
  if (!t0 || !t1) return false;
  const forcing = (m: NonNullable<typeof t0>) => !!m.captured || /[+#]/.test(m.san);
  return forcing(t0) && forcing(t1) && (!t0.captured || t1.captured === t0.captured);
}

/**
 * The method of the saving move, or null when the position is not a clean example of any (the defender simply loses
 * material in every line, or the "defence" wins material and is really a combination). `perpetual` is the engine's
 * finding from the miner; `threat` is the move the opponent would play if the defender passed.
 */
export function defenceMethod(fen: string, line: string[], engine: { perpetual?: boolean; threat?: string } = {}): DefenceMethod | null {
  const c = tryChess(fen); if (!c || !line.length) return null;
  if (engine.perpetual) return 'perpetual';
  const lost = givenUp(fen, line);
  // a counterattack: the opponent's best reply to the saving move is the very move he threatened, a capture or a check, and the defender is still all right
  // and the saving move itself hits something: a capture, a check, or an attack on a piece
  const first = (() => { const d = tryChess(fen)!; return play(d, line[0]); })();
  const hits = !!first && (!!first.captured || /[+#]/.test(first.san) || !!makesThreat(fen, line[0]));
  const counter = hits && !!engine.threat && line[1] === engine.threat && threatStands(fen, line[0], engine.threat);
  if (offersPiece(fen, line)) return 'return';
  if (counter) return 'counter';
  // from here on material must stay roughly where it was: a line that loses two points is a lost position, one that wins two is a combination
  if (lost >= 2 || lost <= -2) return null;
  // an exchange that removes an attacker is its own method; any other exchange is a plain way of saving the piece
  const trade = tradeIn(fen, line);
  if (trade) return trade.attacker ? 'trade' : 'parry';
  const d = tryChess(fen)!; const m = play(d, line[0]);
  if (!m) return null;
  if (m.piece === 'k') return m.captured ? null : 'run';
  if (makesThreat(fen, line[0])) return 'active';
  return 'parry';
}

/**
 * The defender is under pressure and not simply winning: after the saving move he is no more than two and a half
 * pawns up, or up to three and a half while two points ahead in material (he is defending what he has won).
 */
export function underPressure(fen: string, score: number): boolean {
  const c = tryChess(fen); if (!c) return false;
  const me = c.turn();
  return score <= 250 || (score <= 350 && points(c, me) - points(c, other(me)) >= 2);
}

export const METHOD_NAME: Record<DefenceMethod, string> = {
  active: 'Active defence', counter: 'Counterattack', trade: 'Trading an attacker', return: 'Giving material back', run: 'The king walks away', perpetual: 'Perpetual check', parry: 'A plain parry',
};

/** one sentence on how the saving move defends, for the feedback after a solved position */
export function describeDefence(fen: string, line: string[], method: DefenceMethod, threat?: string): string {
  const c = tryChess(fen); if (!c || !line.length) return '';
  const side = c.turn() === 'w' ? 'White' : 'Black';
  const piece = c.get(line[0].slice(0, 2) as Square);
  switch (method) {
    case 'perpetual': return `${side} cannot hold the position by defending, so the king is chased instead: the checks do not run out, and the game is drawn by repetition.`;
    case 'return': { const n = givenUp(fen, line); return `${side} gives material back: ${n} point${n === 1 ? '' : 's'} within two moves. What is bought with it is time, or the end of the attack.`; }
    case 'trade': { const t = tradeIn(fen, line); return t ? `An attacker is exchanged: the ${PIECE_NAME[t.piece]} that stood on ${t.from} leaves the board for a piece of the same value. An attack with one piece fewer is often no attack.` : 'An attacker is exchanged for a piece of the same value.'; }
    case 'counter': return `The threat is not parried at all. The opponent can carry it out, and ${side}’s own threat is the bigger one.`;
    case 'run': return piece?.type === 'k' ? 'The king steps out of the line of fire by itself. No piece is tied down to defend it.' : 'The king is taken out of the line of fire.';
    case 'active': { const t = makesThreat(fen, line[0]); return `The move meets the threat and makes one of its own${t?.check ? ', a check' : t?.target ? `, against the ${PIECE_NAME[t.target.type]} on ${t.target.square}` : ''}. The opponent has to answer it before going on.`; }
    default: {
      // the plainest parry of all: the piece that was going to carry out the threat is taken
      const d = tryChess(fen)!; const m = play(d, line[0]);
      const taken = m?.captured ? (m.flags.includes('e') ? `${m.to[0]}${m.from[1]}` : m.to) : null;
      if (m?.captured && threat && taken === threat.slice(0, 2)) return `The move takes the ${PIECE_NAME[m.captured]} that was about to carry out the threat. Nothing more was needed, and nothing else did it.`;
      return 'The move guards the threatened point, blocks the line or steps out of the way, and nothing more. It was the only move that did.';
    }
  }
}

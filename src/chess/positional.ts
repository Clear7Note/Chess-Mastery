/**
 * What a quiet move achieves, in the vocabulary of the positional-foundations module.
 *
 * Everything here is geometry read off the board: "this file has no pawns", "no enemy pawn can ever attack
 * this square". It says what a move does, never how good it is. The practice bank is built with it
 * (scripts/authoring/minepos.ts) and the practice screen uses the same facts to tell the learner, after the
 * answer, why a position was filed under its theme.
 */
import { Chess, FILES, PIECE_NAME, fileOf, rankOf, type Color, type Move, type Square } from './core';
import { pawnStructure } from './insight';

export type PositionalClass =
  | 'rook-open' | 'rook-half-open' | 'rook-double' | 'rook-seventh'
  | 'knight-outpost' | 'bishop-outpost' | 'knight-hole' | 'bishop-activity'
  | 'passed-push' | 'pawn-lever' | 'space-gain' | 'hit-weak-pawn' | 'king-activity' | 'worst-piece-improved';

export interface PositionalFact { cls: PositionalClass; text: string }

const list = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/** `c` is the position before the move, `m` the move (as chess.js reports it). */
export function positionalFacts(c: Chess, m: Move): PositionalFact[] {
  const us: Color = m.color, them: Color = us === 'w' ? 'b' : 'w';
  const out: PositionalFact[] = [];
  const has = (cls: PositionalClass) => out.some((x) => x.cls === cls);
  const rel = (s: Square) => (us === 'w' ? rankOf(s) : 7 - rankOf(s)); // 0 = own back rank
  const board = c.board().flat();
  const pawns = (col: Color) => board.filter((x) => x && x.type === 'p' && x.color === col).map((x) => x!.square);
  const mine = pawns(us), theirs = pawns(them);
  const onFile = (sq: Square[], f: number) => sq.filter((s) => fileOf(s) === f);
  const f = fileOf(m.to);
  const fileName = FILES[f];
  const played = (): Chess => { const a = new Chess(c.fen()); a.move({ from: m.from, to: m.to, promotion: m.promotion }); return a; };

  if (m.piece === 'r') {
    const newFile = fileOf(m.from) !== f && !onFile(mine, f).length;
    if (newFile) {
      const targets = onFile(theirs, f);
      if (targets.length) out.push({ cls: 'rook-half-open', text: `The rook takes the half-open ${fileName}-file: none of your pawns stands on it, and it leads to the pawn on ${targets[0]}.` });
      else out.push({ cls: 'rook-open', text: `The rook takes the open ${fileName}-file: no pawn of either colour stands on it.` });
    }
    if (rel(m.to) === 6 && rel(m.from) !== 6) {
      const rowPawns = theirs.filter((p) => rankOf(p) === rankOf(m.to));
      const king = board.find((x) => x && x.type === 'k' && x.color === them)?.square;
      const confined = king ? rel(king) === 7 : false;
      out.push({ cls: 'rook-seventh', text: `The rook reaches the seventh rank${rowPawns.length ? `, where the pawn${rowPawns.length > 1 ? 's' : ''} on ${list(rowPawns)} stand${rowPawns.length > 1 ? '' : 's'}` : ''}${confined ? `${rowPawns.length ? ', and' : ' and'} keeps the enemy king on its back rank` : ''}.` });
    }
    const partner = board.find((x) => x && x.type === 'r' && x.color === us && x.square !== m.from && fileOf(x.square) === f);
    if (newFile && partner) out.push({ cls: 'rook-double', text: `It lines up with the rook on ${partner.square}: two rooks on one file.` });
  }

  if (m.piece === 'n' || m.piece === 'b') {
    // outpost: in the enemy half, cannot be attacked by an enemy pawn now or later, and guarded by one of our pawns
    const attackable = theirs.some((p) => Math.abs(fileOf(p) - f) === 1 && (us === 'w' ? rankOf(p) > rankOf(m.to) : rankOf(p) < rankOf(m.to)));
    const guard = mine.find((p) => Math.abs(fileOf(p) - f) === 1 && rankOf(p) === rankOf(m.to) + (us === 'w' ? -1 : 1));
    if (rel(m.to) >= 4 && rel(m.to) <= 5 && !attackable && guard) {
      out.push({ cls: m.piece === 'n' ? 'knight-outpost' : 'bishop-outpost', text: `The ${PIECE_NAME[m.piece]} lands on ${m.to}, an outpost: no enemy pawn can attack it there, and your pawn on ${guard} guards it.` });
    } else if (m.piece === 'n' && rel(m.to) >= 3 && !attackable) {
      out.push({ cls: 'knight-hole', text: `The knight lands on ${m.to}, a square that no enemy pawn can attack.` });
    }
  }

  if (m.piece === 'b') {
    // a bishop that gains a lot of scope: from a blocked square to an open diagonal
    const before = c.moves({ square: m.from, verbose: true }).length;
    const parts = played().fen().split(' '); parts[1] = us; parts[3] = '-';
    let scope = 0;
    try { scope = new Chess(parts.join(' ')).moves({ square: m.to, verbose: true }).length; } catch { scope = 0; }
    if (scope >= 7 && scope - before >= 3) out.push({ cls: 'bishop-activity', text: `The bishop comes to life: from ${m.from} it had ${before} move${before === 1 ? '' : 's'}, from ${m.to} it has ${scope}.` });
  }

  if (m.piece === 'p') {
    const st = pawnStructure(c, us);
    const passed = st.passed.includes(m.from);
    if (passed) {
      const left = 7 - rel(m.to);
      out.push({ cls: 'passed-push', text: `The pawn is passed: no enemy pawn can block it or capture it on its way. It is now ${left === 0 ? 'on the last rank' : `${left} step${left === 1 ? '' : 's'} from promotion`}.` });
    }
    const after = played();
    const hits = [-1, 1].map((d) => f + d).filter((x) => x >= 0 && x < 8).map((x) => `${FILES[x]}${rankOf(m.to) + (us === 'w' ? 2 : 0)}` as Square);
    const levered = hits.filter((s) => after.get(s)?.type === 'p' && after.get(s)?.color === them);
    if (levered.length) out.push({ cls: 'pawn-lever', text: `The pawn now attacks the pawn on ${list(levered)}: a lever, which offers an exchange that would open lines.` });
    if (rel(m.to) >= 4 && !passed && !has('pawn-lever')) out.push({ cls: 'space-gain', text: `The pawn steps into the enemy half and takes ${list(hits)} away from the enemy pieces.` });
  }

  // a new attack on a weak pawn (isolated or backward)
  const weak = pawnStructure(c, them);
  const weakSq = [...weak.isolated, ...weak.backward];
  if (weakSq.length && m.piece !== 'p' && m.piece !== 'k') {
    const after = played();
    const hit = weakSq.find((s) => after.attackers(s, us).includes(m.to) && !c.attackers(s, us).includes(m.from));
    if (hit) out.push({ cls: 'hit-weak-pawn', text: `The ${PIECE_NAME[m.piece]} now attacks the ${weak.isolated.includes(hit) ? 'isolated' : 'backward'} pawn on ${hit}, which no other pawn can defend.` });
  }

  // the least mobile piece gets a much better square
  if (m.piece !== 'p' && m.piece !== 'k') {
    const scopeAt = (pos: Chess, sq: Square) => pos.moves({ square: sq, verbose: true }).length;
    const others = board.filter((x) => x && x.color === us && x.type !== 'p' && x.type !== 'k' && x.square !== m.from).map((x) => scopeAt(c, x!.square));
    const before = scopeAt(c, m.from);
    const parts = played().fen().split(' '); parts[1] = us; parts[3] = '-';
    let now = 0;
    try { now = scopeAt(new Chess(parts.join(' ')), m.to); } catch { now = 0; }
    if (others.length && others.every((o) => o >= before) && now - before >= 2) {
      out.push({ cls: 'worst-piece-improved', text: `The ${PIECE_NAME[m.piece]} was your least mobile piece: on ${m.from} it had ${before === 0 ? 'no moves' : `${before} move${before === 1 ? '' : 's'}`}, on ${m.to} it has ${now}.` });
    }
  }

  if (m.piece === 'k' && board.filter((x) => x && x.type !== 'p' && x.type !== 'k').length <= 6) out.push({ cls: 'king-activity', text: 'With few pieces left, the king steps up as a fighting piece.' });
  return out;
}

/** the labels only, as the position miner stores them */
export const classifyQuiet = (c: Chess, m: Move): PositionalClass[] => positionalFacts(c, m).map((x) => x.cls);

/** the same facts for a position and a move in from-to notation; empty when the move is illegal */
export function positionalFactsFor(fen: string, uci: string): PositionalFact[] {
  try {
    const c = new Chess(fen);
    const m = c.moves({ verbose: true }).find((x) => x.from === uci.slice(0, 2) && x.to === uci.slice(2, 4) && (!uci[4] || x.promotion === uci[4]));
    return m ? positionalFacts(c, m) : [];
  } catch { return []; }
}

/** miner class → practice theme (a king walk in the endgame has no positional practice theme) */
export const CLASS_THEME: Partial<Record<PositionalClass, string>> = {
  'rook-open': 'open-file', 'rook-half-open': 'open-file', 'rook-double': 'open-file',
  'knight-outpost': 'outpost', 'bishop-outpost': 'outpost', 'knight-hole': 'outpost',
  'hit-weak-pawn': 'weak-pawn', 'passed-push': 'passed-pawn', 'pawn-lever': 'pawn-lever',
  'bishop-activity': 'bishop-activity', 'rook-seventh': 'seventh-rank', 'space-gain': 'space',
  'worst-piece-improved': 'worst-piece',
};
/** the practice themes a quiet move belongs to, in a stable order */
export function positionalThemesFor(fen: string, uci: string): string[] {
  return [...new Set(positionalFactsFor(fen, uci).map((x) => CLASS_THEME[x.cls]).filter((t): t is string => !!t))];
}

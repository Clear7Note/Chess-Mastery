/**
 * Facts about an equal exchange that can be read off the board, with no engine: how much each of the two pieces
 * can do where it stands, who takes back and what that does to the pawns, and the material balance. They are
 * shown after a "trade or keep?" answer so that the learner has something concrete to connect the engine's
 * preference with. They describe the position; they do not claim to be the engine's reason.
 */
import { Chess, PIECE_NAME, tryMove, type Square } from './core';
import { material, nullMove } from './insight';

const count = (n: number, what: string) => `${n === 0 ? 'no' : n} ${what}${n === 1 ? '' : 's'}`;

export function tradeFacts(fen: string, tradeUci: string, lineTrade: string[] = []): string[] {
  const out: string[] = [];
  let c: Chess;
  try { c = new Chess(fen); } catch { return out; }
  const from = tradeUci.slice(0, 2) as Square, to = tradeUci.slice(2, 4) as Square;
  const own = c.get(from), theirs = c.get(to);
  if (!own || !theirs) return out;
  const mover = c.turn() === 'w' ? 'White' : 'Black', other = c.turn() === 'w' ? 'Black' : 'White';

  // 1. what each piece can do where it stands
  const ownMoves = c.moves({ square: from, verbose: true }).length;
  const flipped = nullMove(c);
  const theirMoves = flipped ? flipped.moves({ square: to, verbose: true }).length : null;
  out.push(`${mover}’s ${PIECE_NAME[own.type]} on ${from} has ${count(ownMoves, 'legal move')}${theirMoves === null ? '' : `; ${other}’s ${PIECE_NAME[theirs.type]} on ${to} would have ${theirMoves === 0 ? 'none' : theirMoves} if it were ${other}’s turn`}.`);

  // 2. the recapture in the engine's line
  const after = new Chess(fen);
  const t = tryMove(after, tradeUci);
  const r = t && lineTrade[1] ? tryMove(after, lineTrade[1]) : null;
  if (r && r.to === to && r.captured) {
    if (r.piece === 'p') {
      const file = r.to[0], col = r.color;
      const onFile = after.board().flat().filter((p) => p && p.type === 'p' && p.color === col && p.square[0] === file).length;
      const left = after.board().flat().filter((p) => p && p.type === 'p' && p.color === col && p.square[0] === r.from[0]).length;
      out.push(`${other} takes back with a pawn (${r.san}), so the exchange changes the pawn structure: ${onFile >= 2 ? `${other} gets doubled pawns on the ${file}-file` : `the pawn moves from the ${r.from[0]}-file to the ${file}-file`}${left === 0 ? `, and the ${r.from[0]}-file loses its ${other.toLowerCase()} pawn` : ''}.`);
    } else out.push(`${other} takes back with the ${PIECE_NAME[r.piece]} (${r.san}), which then stands on ${r.to}.`);
  } else if (r) out.push(`In the engine’s line ${other} does not take back at once but plays ${r.san} first.`);

  // 3. material
  const m = material(c); const diff = c.turn() === 'w' ? m.diff : -m.diff;
  out.push(diff === 0 ? 'Material is level, so being ahead is not a reason either way.' : `${mover} is ${count(Math.abs(diff), 'point')} ${diff > 0 ? 'ahead' : 'behind'} in material.${Math.abs(diff) >= 2 ? ' Exchanges of pieces usually suit the side that is ahead.' : ''}`);
  return out;
}

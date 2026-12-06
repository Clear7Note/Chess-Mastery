/** Authoring aid: quiet positions whose engine-approved moves match a pattern. tsx scripts/authoring/minequiet.ts <pattern> [count] [skip] [minMove] [maxMove] */
import { Chess, uciLineToSan, type Square } from '../../src/chess/core';
import { activity, pawnStructure, loosePieces } from '../../src/chess/insight';
import data from '../../src/content/data/practice.generated.json';
const [pat = 'rook-open', countS = '4', skipS = '0', minS = '10', maxS = '40'] = process.argv.slice(2);
const board = (fen: string) => fen.split(' ')[0].split('/').map((r, i) => `${8 - i} ` + r.replace(/\d/g, (d) => '.'.repeat(+d)).split('').join(' ')).join('\n') + '\n  a b c d e f g h';
export const act = (fen: string, col: 'w' | 'b') => activity(new Chess(fen), col).map((r) => `${r.type.toUpperCase()}${r.square}:${r.mobility}`).join(' ');
let shown = 0, seen = 0;
for (const q of (data as any).quiet) {
  const fm = +q.fen.split(' ')[5]; if (fm < +minS || fm > +maxS) continue;
  const c = new Chess(q.fen); const turn = c.turn();
  const first = q.good[0]; const from = first.slice(0, 2) as Square, to = first.slice(2, 4) as Square; const pc = c.get(from)!;
  const file = to[0];
  const pawnsOn = (f: string, col: 'w' | 'b') => c.board().flat().filter((x) => x && x.type === 'p' && x.color === col && x.square[0] === f).length;
  const rows = activity(c, turn); const minMob = Math.min(...rows.map((r) => r.mobility));
  const me = rows.find((r) => r.square === from);
  let ok = false;
  if (pat === 'rook-open') ok = pc.type === 'r' && from[0] !== file && pawnsOn(file, turn) === 0 && !c.get(to);
  else if (pat === 'worst') ok = !!me && me.mobility <= minMob + 1 && pc.type !== 'k' && pc.type !== 'p' && !c.get(to) && rows.length >= 4;
  else if (pat === 'knight-center') ok = pc.type === 'n' && 'cdef'.includes(to[0]) && '3456'.includes(to[1]) && !('cdef'.includes(from[0]) && '3456'.includes(from[1])) && !c.get(to);
  else if (pat === 'castle') ok = pc.type === 'k' && Math.abs(from.charCodeAt(0) - to.charCodeAt(0)) === 2;
  else if (pat === 'develop') ok = (pc.type === 'n' || pc.type === 'b') && (turn === 'w' ? from[1] === '1' : from[1] === '8') && !c.get(to);
  else if (pat === 'bishop-long') ok = pc.type === 'b' && !c.get(to) && !!me && me.mobility <= 3;
  else if (pat === 'king-walk') ok = pc.type === 'k' && Math.abs(from.charCodeAt(0) - to.charCodeAt(0)) < 2 && rows.length <= 3;
  if (!ok) continue;
  if (seen++ < +skipS) continue;
  console.log(`\n== ${q.id} ${turn === 'w' ? 'WHITE' : 'BLACK'} to move\n   FEN ${q.fen}\n${board(q.fen)}\n   good: ${q.good.map((u: string) => uciLineToSan(q.fen, [u])[0]).join(' ')}\n   act ${turn}: ${act(q.fen, turn)}\n   act opp: ${act(q.fen, turn === 'w' ? 'b' : 'w')}\n   loose own: ${loosePieces(c, turn).filter((p) => p.type !== 'p').map((p) => p.type.toUpperCase() + p.square + '(' + p.status + ')').join(' ') || '-'}`);
  if (++shown >= +countS) break;
}

/** Authoring aid: "only move" defensive positions. From the positions just before a bank blunder, keep those in which
 *  exactly one move holds the balance and every other move loses clearly, and say what kind of move the defence is.
 *  tsx scripts/authoring/minedef.ts [count] [skip] [gap=200] */
import { Chess, uciLineToSan } from '../../src/chess/core';
import { createNodeEngine } from '../../src/engine/node';
import { scoreFor } from '../../src/engine/uci';
import data from '../../src/content/data/practice.generated.json';
const [countS = '20', skipS = '0', gapS = '200'] = process.argv.slice(2);
(async () => {
  const e = createNodeEngine(); await e.init();
  let shown = 0, seen = 0;
  for (const p of (data as any).puzzles) {
    if (!p.pre) continue;
    if (seen++ < +skipS) continue;
    const fen = p.pre.fen; const c = new Chess(fen); const me = c.turn();
    if (c.moves().length < 3) continue;
    const ls = (await e.analyze(fen, { depth: 13, multipv: 2 })).lines;
    if (ls.length < 2) continue;
    const s0 = scoreFor(ls[0], me), s1 = scoreFor(ls[1], me);
    if (s0 < -90 || s0 > 130 || s0 - s1 < +gapS) continue;
    const m = c.move({ from: ls[0].pv[0].slice(0, 2), to: ls[0].pv[0].slice(2, 4), promotion: ls[0].pv[0][4] });
    const kind = m.san.includes('+') ? 'check' : m.captured ? `takes ${m.captured}` : m.piece === 'k' ? 'king move' : 'quiet';
    console.log(`${p.id} ${p.rating} [${kind}] in-check=${new Chess(fen).inCheck()} | ${fen}\n    ${(s0 / 100).toFixed(1)} ${uciLineToSan(fen, ls[0].pv.slice(0, 5)).join(' ')}   ||  ${(s1 / 100).toFixed(1)} ${uciLineToSan(fen, ls[1].pv.slice(0, 5)).join(' ')}`);
    if (++shown >= +countS) break;
  }
  e.terminate();
})();

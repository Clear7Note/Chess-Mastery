/** Authoring aid: bank combinations that start with a check to which there are exactly two or three legal replies,
 *  every one of them losing, with a different winning move after at least two of them. A complete small tree.
 *  tsx scripts/authoring/minetree2.ts [count] [skip] [minPlies] [minRating] */
import { Chess, uciLineToSan } from '../../src/chess/core';
import { createNodeEngine } from '../../src/engine/node';
import { scoreFor } from '../../src/engine/uci';
import data from '../../src/content/data/practice.generated.json';
const [countS = '10', skipS = '0', minP = '3', minR = '1000'] = process.argv.slice(2);
(async () => {
  const e = createNodeEngine(); await e.init();
  let shown = 0, seen = 0;
  for (const p of (data as any).puzzles) {
    if (p.solution.length < +minP || p.rating < +minR) continue;
    const c = new Chess(p.fen); const me = c.turn();
    const first = c.move({ from: p.solution[0].slice(0, 2), to: p.solution[0].slice(2, 4), promotion: p.solution[0][4] });
    if (!first.san.includes('+')) continue;
    const n = c.moves().length; if (n < 2 || n > 3) continue;
    if (seen++ < +skipS) continue;
    const fen1 = c.fen();
    const replies = (await e.analyze(fen1, { depth: 14, multipv: 3 })).lines;
    if (replies.some((l) => scoreFor(l, me) < 250)) continue;
    if (new Set(replies.map((l) => l.pv[1])).size < 2) continue;
    console.log(`${p.id} [${p.themes.join(',')}] ${p.rating} len${p.solution.length} | ${p.fen}\n    1.${first.san}`);
    for (const l of replies) console.log(`      ${(scoreFor(l, me) / 100).toFixed(1)}  ${uciLineToSan(fen1, l.pv.slice(0, 7)).join(' ')}`);
    if (++shown >= +countS) break;
  }
  e.terminate();
})();

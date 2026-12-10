/** Authoring aid: bank combinations in which the defender has two or three real replies at the first branching point,
 *  each answered by a different move. Material for lessons on calculation trees.
 *  tsx scripts/authoring/minetree.ts [count] [skip] [minPlies] [minRating] */
import { Chess, uciLineToSan } from '../../src/chess/core';
import { createNodeEngine } from '../../src/engine/node';
import { scoreFor } from '../../src/engine/uci';
import data from '../../src/content/data/practice.generated.json';
const [countS = '10', skipS = '0', minP = '3', minR = '1100'] = process.argv.slice(2);
(async () => {
  const e = createNodeEngine(); await e.init();
  let shown = 0, seen = 0;
  for (const p of (data as any).puzzles) {
    if (p.solution.length < +minP || p.rating < +minR) continue;
    if (seen++ < +skipS) continue;
    const c = new Chess(p.fen); const me = c.turn();
    const first = c.move({ from: p.solution[0].slice(0, 2), to: p.solution[0].slice(2, 4), promotion: p.solution[0][4] });
    const fen1 = c.fen();
    const replies = (await e.analyze(fen1, { depth: 13, multipv: 4 })).lines;
    if (replies.length < 2) continue;
    const s0 = scoreFor(replies[0], me);
    if (s0 > 5000) continue; // forced mates have their own lessons
    const real = replies.filter((l) => scoreFor(l, me) - s0 < 180 && scoreFor(l, me) > 150);
    if (real.length < 2) continue;
    const answers = new Set(real.map((l) => l.pv[1]));
    if (answers.size < 2) continue;
    console.log(`${p.id} [${p.themes.join(',')}] ${p.rating} len${p.solution.length} | ${p.fen}\n    1.${first.san}`);
    for (const l of real) console.log(`      ${(scoreFor(l, me) / 100).toFixed(1)}  ${uciLineToSan(fen1, l.pv.slice(0, 6)).join(' ')}`);
    if (++shown >= +countS) break;
  }
  e.terminate();
})();

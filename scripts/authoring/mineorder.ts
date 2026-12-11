/** Authoring aid: "right idea, wrong order". Bank combinations in which the second move of the solution is also legal
 *  at once, and playing it first throws the win away: the same two moves, and only one order works.
 *  tsx scripts/authoring/mineorder.ts [count] [skip] [minRating] [set=puzzles|adv] */
import { Chess, uciLineToSan } from '../../src/chess/core';
import { createNodeEngine } from '../../src/engine/node';
import { scoreFor } from '../../src/engine/uci';
import data from '../../src/content/data/practice.generated.json';
const [countS = '10', skipS = '0', minR = '1400', set = 'puzzles'] = process.argv.slice(2);
(async () => {
  const e = createNodeEngine(); await e.init();
  let shown = 0, seen = 0;
  for (const p of (data as any)[set]) {
    const sol: string[] = p.solution.length >= 3 ? p.solution : (p.line ?? []);
    if (sol.length < 3 || p.rating < +minR) continue;
    const [m1, , m2] = sol;
    const c = new Chess(p.fen); const side = c.turn();
    const legal = c.moves({ verbose: true }).find((m) => m.from + m.to + (m.promotion ?? '') === m2);
    if (!legal || m1 === m2) continue;
    if (seen++ < +skipS) continue;
    const a = await e.analyze(p.fen, { depth: 14, multipv: 2 });
    if (a.lines[0]?.pv[0] !== m1) continue;
    const best = scoreFor(a.lines[0], side);
    const d = new Chess(p.fen); d.move({ from: m2.slice(0, 2), to: m2.slice(2, 4), promotion: m2[4] });
    const b = await e.analyze(d.fen(), { depth: 14, multipv: 1 });
    const other = -scoreFor(b.lines[0], side === 'w' ? 'b' : 'w');
    if (best < 250 || other > 80 || best - other < 250) continue;
    const second = a.lines[1] ? `${uciLineToSan(p.fen, [a.lines[1].pv[0]])[0]} ${scoreFor(a.lines[1], side)}` : '-';
    console.log(`${p.id} [${p.themes.join(',')}] ${p.rating} | ${p.fen}\n   right order (${best}): ${uciLineToSan(p.fen, a.lines[0].pv.slice(0, 7)).join(' ')}\n   wrong order (${other}): ${legal.san} ${uciLineToSan(d.fen(), b.lines[0].pv.slice(0, 6)).join(' ')}\n   second choice: ${second}`);
    if (++shown >= +countS) break;
  }
  console.log(`looked at ${seen}, shown ${shown}`);
  process.exit(0);
})();

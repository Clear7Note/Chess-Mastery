/** Authoring aid: a sacrifice that wins if it is accepted and loses if it is declined correctly.
 *  Looks at every check and capture in bank positions and keeps the moves for which taking the piece loses clearly,
 *  while the defender's best reply (not a capture of that piece) leaves the mover much worse than his best move would.
 *  tsx scripts/authoring/minetrap.ts [count] [skip] [set=puzzles|quiet|positional] */
import { Chess, uciLineToSan } from '../../src/chess/core';
import { createNodeEngine } from '../../src/engine/node';
import { scoreFor } from '../../src/engine/uci';
import data from '../../src/content/data/practice.generated.json';
const [countS = '10', skipS = '0', set = 'quiet'] = process.argv.slice(2);
(async () => {
  const e = createNodeEngine(); await e.init();
  let shown = 0, seen = 0;
  for (const p of (data as any)[set]) {
    if (seen++ < +skipS) continue;
    const c = new Chess(p.fen); const me = c.turn();
    const forcing = c.moves({ verbose: true }).filter((m) => m.san.includes('+') || m.captured);
    if (!forcing.length) continue;
    let best: number | null = null;
    for (const m of forcing) {
      const d = new Chess(p.fen); d.move(m.san);
      const takers = d.moves({ verbose: true }).filter((r) => r.to === m.to);
      if (!takers.length || d.moves().length < 2) continue;
      const fen1 = d.fen();
      const top = (await e.analyze(fen1, { depth: 12, multipv: 1 })).lines[0];
      if (top.pv[0].slice(2, 4) === m.to) continue;
      const s0 = scoreFor(top, me);
      if (s0 > -80) continue;
      best ??= scoreFor((await e.analyze(p.fen, { depth: 12, multipv: 1 })).lines[0], me);
      if (s0 > best - 200) continue;
      const rows: string[] = []; let wins = false;
      for (const r of takers) {
        const l = (await e.analyze(fen1, { depth: 13, multipv: 1, searchmoves: [r.from + r.to + (r.promotion ?? '')] })).lines[0];
        const s = scoreFor(l, me); if (s > 250) wins = true;
        rows.push(`      ${(s / 100).toFixed(1)}  ${uciLineToSan(fen1, l.pv.slice(0, 6)).join(' ')}`);
      }
      if (!wins) continue;
      console.log(`${p.id} | ${p.fen}\n    best here ${(best / 100).toFixed(1)}; trap ${m.san}\n      ${(s0 / 100).toFixed(1)}  ${uciLineToSan(fen1, top.pv.slice(0, 6)).join(' ')}   <- refutation\n${rows.join('\n')}`);
      if (++shown >= +countS) break;
    }
    if (shown >= +countS) break;
  }
  e.terminate();
})();

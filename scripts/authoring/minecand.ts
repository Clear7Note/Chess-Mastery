/** Authoring aid: quiet-best positions in which several checks or captures are available and all of them are clearly worse.
 *  tsx scripts/authoring/minecand.ts [count] [skip] [minForcing] */
import { Chess, uciLineToSan } from '../../src/chess/core';
import { forcingMoves } from '../../src/chess/insight';
import { createNodeEngine } from '../../src/engine/node';
import { scoreFor } from '../../src/engine/uci';
import data from '../../src/content/data/practice.generated.json';
const [countS = '12', skipS = '0', minF = '3'] = process.argv.slice(2);
(async () => {
  const e = createNodeEngine(); await e.init();
  let shown = 0, seen = 0;
  for (const p of (data as any).positional) {
    const c = new Chess(p.fen); const f = forcingMoves(c);
    const forcing = [...new Set([...f.checks, ...f.captures].map((x: any) => x.san ?? x))] as string[];
    if (forcing.length < +minF) continue;
    if (seen++ < +skipS) continue;
    const me = c.turn();
    const best = (await e.analyze(p.fen, { depth: 14, multipv: 1 })).lines[0];
    const rows: string[] = []; let worst = 1e9, bestForcing = -1e9;
    for (const san of forcing.slice(0, 8)) {
      const d = new Chess(p.fen); const m = d.move(san);
      const l = (await e.analyze(p.fen, { depth: 12, multipv: 1, searchmoves: [m.from + m.to + (m.promotion ?? '')] })).lines[0];
      const s = scoreFor(l, me); bestForcing = Math.max(bestForcing, s); worst = Math.min(worst, s);
      rows.push(`${san} ${(s / 100).toFixed(1)}`);
    }
    const b = scoreFor(best, me);
    if (b - bestForcing < 80) continue;
    console.log(`${p.id} [${p.themes.join(',')}] ${p.rating} | ${p.fen}\n    best ${uciLineToSan(p.fen, best.pv.slice(0, 5)).join(' ')} (${(b / 100).toFixed(1)}) | forcing: ${rows.join(', ')}`);
    if (++shown >= +countS) break;
  }
  e.terminate();
})();

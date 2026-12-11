/** Authoring aid: "which piece takes?". Bank positions in which one enemy piece or pawn can be taken by two different
 *  pieces, the engine's first choice is one of those captures, the other is clearly worse, and in neither line does
 *  material change again within three moves: the difference between the two captures is positional.
 *  tsx scripts/authoring/mineretake.ts [count] [skip] [minGap=80] [set=quiet] */
import { Chess, uciLineToSan } from '../../src/chess/core';
import { createNodeEngine } from '../../src/engine/node';
import { scoreFor } from '../../src/engine/uci';
import data from '../../src/content/data/practice.generated.json';
const [countS = '10', skipS = '0', gapS = '80', set = 'quiet'] = process.argv.slice(2);
const VAL: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const material = (fen: string) => { let w = 0, b = 0; for (const ch of fen.split(' ')[0]) { const l = ch.toLowerCase(); if (VAL[l]) { if (ch === l) b += VAL[l]; else w += VAL[l]; } } return w - b; };
const after = (fen: string, line: string[], n: number) => { const c = new Chess(fen); for (const u of line.slice(0, n)) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); return c.fen(); };
(async () => {
  const e = createNodeEngine(); await e.init();
  let shown = 0, seen = 0;
  const fens: { id: string; fen: string }[] = ((data as any)[set] as any[]).flatMap((p) => [{ id: p.id, fen: p.fen }, ...(p.pre ? [{ id: `${p.id}-pre`, fen: p.pre.fen }] : [])]);
  for (const p of fens) {
    const c = new Chess(p.fen); if (c.inCheck()) continue;
    const caps = c.moves({ verbose: true }).filter((m) => m.captured && !m.promotion);
    const bySq = new Map<string, typeof caps>(); for (const m of caps) bySq.set(m.to, [...(bySq.get(m.to) ?? []), m]);
    const sq = [...bySq.entries()].find(([, ms]) => ms.length >= 2);
    if (!sq) continue;
    if (seen++ < +skipS) continue;
    const side = c.turn();
    const a = await e.analyze(p.fen, { depth: 15, multipv: 4 });
    const lines = a.lines.map((l) => ({ move: l.pv[0], cp: scoreFor(l, side), pv: l.pv }));
    const mine = sq[1].map((m) => m.from + m.to);
    if (!mine.includes(lines[0].move) || Math.abs(lines[0].cp) > 400) continue;
    const other = lines.find((l) => l.move !== lines[0].move && mine.includes(l.move));
    // the other capture may be outside the four best moves: search it by itself
    let o = other;
    if (!o) { const u = mine.find((m) => m !== lines[0].move)!; const d = new Chess(p.fen); d.move({ from: u.slice(0, 2), to: u.slice(2, 4) }); const r = await e.analyze(d.fen(), { depth: 14, multipv: 1 }); if (!r.lines[0]) continue; o = { move: u, cp: -scoreFor(r.lines[0], side === 'w' ? 'b' : 'w'), pv: [u, ...r.lines[0].pv] }; }
    const gap = lines[0].cp - o.cp;
    if (gap < +gapS || gap > 350) continue;
    const m0 = material(after(p.fen, lines[0].pv, 1)); const m1 = material(after(p.fen, o.pv, 1));
    if (m0 !== m1) continue;
    const quiet = (pv: string[]) => pv.length >= 5 && material(after(p.fen, pv, 5)) === m0;
    if (!quiet(lines[0].pv) || !quiet(o.pv)) continue;
    console.log(`${p.id} | ${p.fen}\n   best  (${lines[0].cp}): ${uciLineToSan(p.fen, lines[0].pv.slice(0, 7)).join(' ')}\n   other (${o.cp}): ${uciLineToSan(p.fen, o.pv.slice(0, 7)).join(' ')}`);
    if (++shown >= +countS) break;
  }
  console.log(`looked at ${seen}, shown ${shown}`);
  process.exit(0);
})();

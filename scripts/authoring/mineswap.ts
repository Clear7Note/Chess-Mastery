/** Authoring aid: "a small advantage and an exchange on offer". Bank positions with level material in which the side
 *  to move is a little better (0.5 to 1.9 pawns) and can exchange a piece for one of the same value.
 *  SWAP: the engine's first choice is the exchange, and every move that avoids it is clearly worse.
 *  KEEP: the first choice is a quiet move, and every such exchange is clearly worse although it loses no material.
 *  tsx scripts/authoring/mineswap.ts [set=judge] [part=0] [parts=1] [minGap=70] */
import { Chess, uciLineToSan } from '../../src/chess/core';
import { createNodeEngine } from '../../src/engine/node';
import { scoreFor } from '../../src/engine/uci';
import data from '../../src/content/data/practice.generated.json';
const [set = 'judge', partS = '0', partsS = '1', gapS = '70'] = process.argv.slice(2);
const VAL: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const material = (fen: string) => { let w = 0, b = 0; for (const ch of fen.split(' ')[0]) { const l = ch.toLowerCase(); if (VAL[l]) { if (ch === l) b += VAL[l]; else w += VAL[l]; } } return w - b; };
const after = (fen: string, line: string[], n: number) => { const c = new Chess(fen); for (const u of line.slice(0, n)) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); return c.fen(); };
(async () => {
  const e = createNodeEngine(); await e.init();
  let shown = 0, seen = 0, i = 0;
  const fens: { id: string; fen: string }[] = ((data as any)[set] as any[]).map((p) => ({ id: p.id, fen: p.fen }));
  for (const p of fens) {
    if (i++ % +partsS !== +partS) continue;
    if (material(p.fen) !== 0) continue;
    const c = new Chess(p.fen); if (c.inCheck()) continue;
    const all = c.moves({ verbose: true });
    const swaps = all.filter((m) => m.captured && m.piece !== 'p' && VAL[m.piece] === VAL[m.captured]).map((m) => m.from + m.to);
    if (!swaps.length || swaps.length > 3) continue;
    seen++;
    const side = c.turn();
    const a = await e.analyze(p.fen, { depth: 15, multipv: 3 });
    const lines = a.lines.map((l) => ({ move: l.pv[0], cp: scoreFor(l, side), pv: l.pv }));
    if (!lines.length || lines[0].cp < 50 || lines[0].cp > 190) continue;
    const san = (pv: string[]) => uciLineToSan(p.fen, pv.slice(0, 7)).join(' ');
    const level = (pv: string[], n: number) => pv.length >= n && material(after(p.fen, pv, n)) === 0;
    const exchanged = (pv: string[]) => pv.length >= 5 && pv[1].slice(2, 4) === pv[0].slice(2, 4) && level(pv, 2) && level(pv, 5);
    const best = lines[0];
    if (swaps.includes(best.move)) {
      if (!exchanged(best.pv)) continue;
      const keep = lines.find((l) => !swaps.includes(l.move));
      const keepCp = keep ? keep.cp : lines[lines.length - 1].cp;
      if (best.cp - keepCp < +gapS) continue;
      console.log(`SWAP ${p.id} | ${p.fen}\n   best  (${best.cp}): ${san(best.pv)}\n   keep  (${keep ? keep.cp : '<' + keepCp}): ${keep ? san(keep.pv) : '-'}`);
      shown++;
    } else {
      const bm = all.find((m) => m.from + m.to === best.move.slice(0, 4))!;
      if (bm.captured || bm.san.includes('+') || !level(best.pv, 5)) continue;
      const rows: string[] = []; let ok = true;
      for (const u of swaps) {
        let o = lines.find((l) => l.move === u);
        if (!o) { const d = new Chess(p.fen); d.move({ from: u.slice(0, 2), to: u.slice(2, 4) }); const r = await e.analyze(d.fen(), { depth: 14, multipv: 1 }); if (!r.lines[0]) { ok = false; break; } o = { move: u, cp: -scoreFor(r.lines[0], side === 'w' ? 'b' : 'w'), pv: [u, ...r.lines[0].pv] }; }
        const gap = best.cp - o.cp;
        if (gap < +gapS || o.cp < -80 || !exchanged(o.pv)) { ok = false; break; }
        rows.push(`   swap  (${o.cp}): ${san(o.pv)}`);
      }
      if (!ok) continue;
      console.log(`KEEP ${p.id} | ${p.fen}\n   best  (${best.cp}): ${san(best.pv)}\n${rows.join('\n')}`);
      shown++;
    }
  }
  console.log(`looked at ${seen}, shown ${shown}`);
  process.exit(0);
})();

/** Authoring aid: "keep the tension or release it?". Bank positions in which a pawn of the side to move and an enemy
 *  pawn attack each other. KEEP: the engine's first choice is a quiet move, and exchanging the pawns is clearly worse
 *  although it loses no material. RELEASE: the first choice is the exchange of pawns (the opponent takes back), and
 *  every move that keeps the tension is clearly worse.
 *  tsx scripts/authoring/minetension.ts [set=judge] [part=0] [parts=1] [minGap=70] */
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
    const c = new Chess(p.fen); if (c.inCheck()) continue;
    const all = c.moves({ verbose: true });
    const pxp = all.filter((m) => m.piece === 'p' && m.captured === 'p' && !m.isEnPassant?.() && !m.promotion).map((m) => m.from + m.to);
    if (!pxp.length) continue;
    seen++;
    const side = c.turn();
    const m0 = material(p.fen);
    const a = await e.analyze(p.fen, { depth: 15, multipv: 4 });
    const lines = a.lines.map((l) => ({ move: l.pv[0], cp: scoreFor(l, side), pv: l.pv }));
    if (!lines.length || lines[0].cp < -100 || lines[0].cp > 250) continue;
    const san = (pv: string[]) => uciLineToSan(p.fen, pv.slice(0, 7)).join(' ');
    const level = (pv: string[], n: number) => pv.length >= n && material(after(p.fen, pv, n)) === m0;
    const best = lines[0];
    if (pxp.includes(best.move)) {
      // RELEASE: the opponent takes back, and nothing else comes close
      if (best.pv.length < 5 || best.pv[1].slice(2, 4) !== best.move.slice(2, 4) || !level(best.pv, 2) || !level(best.pv, 5)) continue;
      const keep = lines.find((l) => !pxp.includes(l.move));
      const keepCp = keep ? keep.cp : lines[lines.length - 1].cp;
      if (best.cp - keepCp < +gapS) continue;
      console.log(`RELEASE ${p.id} | ${p.fen}\n   best  (${best.cp}): ${san(best.pv)}\n   keep  (${keep ? keep.cp : '<' + keepCp}): ${keep ? san(keep.pv) : '-'}`);
      shown++;
    } else {
      // KEEP: a quiet first choice, and every exchange of pawns is clearly worse without losing material
      const bm = all.find((m) => m.from + m.to === best.move.slice(0, 4))!;
      if (bm.captured || bm.san.includes('+')) continue;
      if (!level(best.pv, 5)) continue;
      const rows: string[] = []; let ok = true;
      for (const u of pxp) {
        let o = lines.find((l) => l.move === u);
        if (!o) { const d = new Chess(p.fen); d.move({ from: u.slice(0, 2), to: u.slice(2, 4) }); const r = await e.analyze(d.fen(), { depth: 14, multipv: 1 }); if (!r.lines[0]) { ok = false; break; } o = { move: u, cp: -scoreFor(r.lines[0], side === 'w' ? 'b' : 'w'), pv: [u, ...r.lines[0].pv] }; }
        const gap = best.cp - o.cp;
        if (gap < +gapS || gap > 300 || !level(o.pv, 2) || !level(o.pv, 5)) { ok = false; break; }
        rows.push(`   take  (${o.cp}): ${san(o.pv)}`);
      }
      if (!ok) continue;
      console.log(`KEEP ${p.id} | ${p.fen}\n   best  (${best.cp}): ${san(best.pv)}\n${rows.join('\n')}`);
      shown++;
    }
  }
  console.log(`looked at ${seen}, shown ${shown}`);
  process.exit(0);
})();

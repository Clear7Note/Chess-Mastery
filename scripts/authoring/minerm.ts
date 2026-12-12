/** Authoring aid: rook against a minor piece, no pawns. Random positions in which exactly one move keeps the result
 *  (a win for the rook with White to move, a draw for the piece with Black to move).
 *  tsx scripts/authoring/minerm.ts [piece=b|n] [count=60] [seed=1] [depth=22] [stm=w|b] [edge=1] */
import { Chess } from '../../src/chess/core';
import { createNodeEngine } from '../../src/engine/node';
import { scoreFor } from '../../src/engine/uci';
const [piece = 'b', countS = '60', seedS = '1', depthS = '22', stm = 'w', edgeS = '1'] = process.argv.slice(2);
let s = (+seedS * 7919 + 17) >>> 0; const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
const sq = (f: number, r: number) => 'abcdefgh'[f] + (r + 1);
const clamp = (x: number) => Math.min(7, Math.max(0, x));
(async () => {
  const e = createNodeEngine(); await e.init();
  let n = 0, tries = 0;
  while (n < +countS && tries++ < 400000) {
    let bkf = ri(0, 7), bkr = ri(0, 7);
    if (+edgeS && rnd() < 0.7) { if (rnd() < 0.5) bkr = 7; else bkf = rnd() < 0.5 ? 0 : 7; }
    const pf = clamp(bkf + ri(-3, 3)), pr = clamp(bkr + ri(-3, 3));
    const wkf = clamp(bkf + ri(-3, 3)), wkr = clamp(bkr + ri(-3, 3)), rf = ri(0, 7), rr = ri(0, 7);
    const sqs = [sq(pf, pr), sq(bkf, bkr), sq(wkf, wkr), sq(rf, rr)];
    if (new Set(sqs).size < 4) continue;
    if (Math.abs(wkf - bkf) <= 1 && Math.abs(wkr - bkr) <= 1) continue;
    const c = new Chess(); c.clear();
    try { c.put({ type: piece as any, color: 'b' }, sqs[0] as any); c.put({ type: 'k', color: 'b' }, sqs[1] as any); c.put({ type: 'k', color: 'w' }, sqs[2] as any); c.put({ type: 'r', color: 'w' }, sqs[3] as any); } catch { continue; }
    const fen = `${c.fen().split(' ')[0]} ${stm} - - 0 1`;
    let d: Chess; try { d = new Chess(fen); } catch { continue; }
    if (d.isGameOver() || d.inCheck()) continue;
    const other = new Chess(`${fen.split(' ')[0]} ${stm === 'w' ? 'b' : 'w'} - - 0 1`); if (other.inCheck()) continue;
    const ms = d.moves({ verbose: true });
    if (ms.some((m) => m.captured)) continue;
    // nothing hanging for the side that has just moved either
    if (other.moves({ verbose: true }).some((m) => m.captured)) continue;
    const a = await e.analyze(fen, { depth: +depthS, multipv: 3 });
    if (a.lines.length < 2) continue;
    const cls = (cp: number) => (cp >= 450 ? 'W' : Math.abs(cp) <= 60 ? 'D' : '?');
    const L = a.lines.map((l) => ({ u: l.pv[0], cp: scoreFor(l, 'w'), pv: l.pv }));
    const c0 = cls(L[0].cp), c1 = cls(L[1].cp);
    if (c0 === '?' || c1 === '?' || c0 === c1) continue;
    if (stm === 'w' && c0 !== 'W') continue; if (stm === 'b' && c0 !== 'D') continue;
    const m = ms.find((x) => x.from + x.to + (x.promotion ?? '') === L[0].u)!;
    const line = (pv: string[]) => { const x = new Chess(fen); const out: string[] = []; for (const u of pv.slice(0, 9)) { try { out.push(x.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san); } catch { break; } } return out.join(' '); };
    console.log(`${m.piece.toUpperCase()} ${fen} | ${m.san} (${L[0].cp}) ${line(L[0].pv)} || 2nd ${line(L[1].pv.slice(0, 6))} (${L[1].cp})`);
    n++;
  }
  e.terminate();
})();

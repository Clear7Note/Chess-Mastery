/** Authoring aid: rook against pawn. Random positions with king and rook against king and pawn in which exactly one
 *  move keeps the result (a win for the rook, or a draw for the pawn), sorted by the kind of that move.
 *  tsx scripts/authoring/minerp.ts [count=400] [seed=1] [depth=20] [stm=w|b] */
import { Chess } from '../../src/chess/core';
import { createNodeEngine } from '../../src/engine/node';
import { scoreFor } from '../../src/engine/uci';
const [countS = '400', seedS = '1', depthS = '20', stm = 'w'] = process.argv.slice(2);
let s = (+seedS * 7919 + 17) >>> 0; const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const ri = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
const sq = (f: number, r: number) => 'abcdefgh'[f] + (r + 1);
(async () => {
  const e = createNodeEngine(); await e.init();
  let n = 0, tries = 0;
  while (n < +countS && tries++ < 200000) {
    const pf = ri(0, 7), pr = ri(1, 4);                 // black pawn on ranks 2..5
    const bkf = Math.min(7, Math.max(0, pf + ri(-2, 2))), bkr = Math.min(7, Math.max(0, pr + ri(-1, 3)));
    const wkf = ri(0, 7), wkr = ri(0, 7), rf = ri(0, 7), rr = ri(0, 7);
    const sqs = [sq(pf, pr), sq(bkf, bkr), sq(wkf, wkr), sq(rf, rr)];
    if (new Set(sqs).size < 4) continue;
    if (Math.abs(wkf - bkf) <= 1 && Math.abs(wkr - bkr) <= 1) continue;
    const c = new Chess(); c.clear();
    try { c.put({ type: 'p', color: 'b' }, sqs[0] as any); c.put({ type: 'k', color: 'b' }, sqs[1] as any); c.put({ type: 'k', color: 'w' }, sqs[2] as any); c.put({ type: 'r', color: 'w' }, sqs[3] as any); } catch { continue; }
    const fen = `${c.fen().split(' ')[0]} ${stm} - - 0 1`;
    let d: Chess; try { d = new Chess(fen); } catch { continue; }
    if (d.isGameOver() || d.inCheck()) continue;
    // the side not to move must not be in check
    const other = new Chess(`${fen.split(' ')[0]} ${stm === 'w' ? 'b' : 'w'} - - 0 1`.replace(/^/, '')); if (other.inCheck()) continue;
    // skip when the rook can simply be taken or the pawn simply taken
    const ms = d.moves({ verbose: true });
    if (ms.some((m) => m.captured)) continue;
    const a = await e.analyze(fen, { depth: +depthS, multipv: 3 });
    if (a.lines.length < 2) continue;
    const cls = (cp: number) => (cp >= 400 ? 'W' : cp <= -400 ? 'B' : Math.abs(cp) <= 30 ? 'D' : '?');
    const L = a.lines.map((l) => ({ u: l.pv[0], cp: scoreFor(l, 'w'), pv: l.pv }));
    const c0 = cls(L[0].cp), c1 = cls(L[1].cp);
    if (c0 === '?' || c1 === '?' || c0 === c1) continue;
    if (stm === 'w' && c0 !== 'W') continue; if (stm === 'b' && c0 !== 'D') continue;
    const m = ms.find((x) => x.from + x.to + (x.promotion ?? '') === L[0].u)!;
    const kind = m.promotion && m.promotion !== 'q' ? 'UNDER' : m.piece === 'k' ? 'KING' : m.piece === 'r' ? (m.san.includes('+') ? 'RCHECK' : 'ROOK') : 'PAWN';
    const line = (pv: string[]) => { const x = new Chess(fen); const out: string[] = []; for (const u of pv.slice(0, 9)) { try { out.push(x.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san); } catch { break; } } return out.join(' '); };
    console.log(`${kind} ${fen} | ${m.san} (${L[0].cp}) ${line(L[0].pv)} || 2nd ${line(L[1].pv.slice(0, 5))} (${L[1].cp})`);
    n++;
  }
  e.terminate();
})();

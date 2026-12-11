/** Authoring aid: defending positions of the bank in which the defender is clearly behind in material and exactly one
 *  move holds. Prints the saving line and what the best other move leads to.
 *  tsx scripts/authoring/minebehind.ts [minDeficit=3] [count=20] [skip=0] [set=defend|defence] */
import { Chess, uciLineToSan } from '../../src/chess/core';
import data from '../../src/content/data/practice.generated.json';
const [minS = '3', countS = '20', skipS = '0', set = 'defend'] = process.argv.slice(2);
const VAL: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 };
const balance = (fen: string) => { let w = 0, b = 0; for (const ch of fen.split(' ')[0]) { const l = ch.toLowerCase(); if (VAL[l]) { if (ch === l) b += VAL[l]; else w += VAL[l]; } } return fen.split(' ')[1] === 'w' ? w - b : b - w; };
let shown = 0, seen = 0;
const xs = ((data as any)[set] as any[]).filter((p) => balance(p.fen) <= -+minS && (p.score ?? 0) >= -60).sort((a, b) => (b.gap ?? 0) - (a.gap ?? 0));
for (const p of xs) {
  if (seen++ < +skipS) continue;
  const c = new Chess(p.fen);
  const line = p.line ?? p.solution;
  console.log(`${p.id} behind ${-balance(p.fen)} score ${p.score ?? '?'} gap ${p.gap} ${p.method ?? p.how ?? ''} moves ${c.moves().length}${c.inCheck() ? ' in check' : ''} | ${p.fen}\n   holds: ${uciLineToSan(p.fen, line).join(' ')}\n   else:  ${p.alt ? uciLineToSan(p.fen, [p.alt, ...(p.altLine ?? [])]).join(' ') : '-'}${p.threat ? `\n   threat: ${p.threat}` : ''}`);
  if (++shown >= +countS) break;
}
console.log(`${xs.length} positions in the set, shown ${shown}`);

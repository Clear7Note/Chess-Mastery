/** Authoring aid: practice-bank combinations that start with a sacrifice, classified by what the sacrifice achieves.
 *  tsx scripts/authoring/minesac.ts <decoy|deflect|clear|any> [count] [skip] [minLen] */
import { Chess, tryMove } from '../../src/chess/core';
import { PIECE_VALUE } from '../../src/chess/core';
import data from '../../src/content/data/practice.generated.json';
const [cls = 'any', countS = '6', skipS = '0', minLenS = '3'] = process.argv.slice(2);
const board = (fen: string) => fen.split(' ')[0].split('/').map((r, i) => `${8 - i} ` + r.replace(/\d/g, (d) => '.'.repeat(+d)).split('').join(' ')).join('\n') + '\n  a b c d e f g h';
let shown = 0, seen = 0;
for (const p of (data as any).puzzles) {
  if (p.solution.length < +minLenS) continue;
  const c = new Chess(p.fen);
  const m1 = tryMove(c, p.solution[0]); if (!m1) continue;
  const m2 = tryMove(c, p.solution[1]); if (!m2) continue;
  const m3 = tryMove(c, p.solution[2]); if (!m3) continue;
  const sac = m2.to === m1.to && PIECE_VALUE[m1.piece] - (m1.captured ? PIECE_VALUE[m1.captured] : 0) >= 2; // gave up at least two points on that square
  if (!sac) continue;
  const kinds: string[] = [];
  if (m2.piece === 'k' || m2.piece === 'q') kinds.push('decoy');        // king or queen drawn onto the square
  if (m3.to === m2.from || (m3.captured && m3.to !== m2.to)) kinds.push('deflect'); // the capturer left something behind
  if (m3.to === m1.from) kinds.push('clear');                             // the sacrificed piece vacated the square used next
  if (cls !== 'any' && !kinds.includes(cls)) continue;
  if (seen++ < +skipS) continue;
  const sans = [m1.san, m2.san, m3.san];
  for (const u of p.solution.slice(3)) { const m = tryMove(c, u); if (m) sans.push(m.san); }
  console.log(`\n== ${p.id} [${p.themes.join(',')}] ${p.rating} ${kinds.join('+') || '-'}\n   FEN ${p.fen}\n${board(p.fen)}\n   ${sans.join(' ')}${c.isCheckmate() ? '  (mate)' : ''}`);
  if (++shown >= +countS) break;
}

/** Authoring aid: list practice-bank puzzles by solution length and theme, one line each.
 *  tsx scripts/authoring/minelong.ts <minPlies> [theme|any] [count] [skip] [minRating] [maxRating] */
import { uciLineToSan } from '../../src/chess/core';
import data from '../../src/content/data/practice.generated.json';
const [minS = '5', theme = 'any', countS = '20', skipS = '0', minR = '0', maxR = '9999'] = process.argv.slice(2);
let shown = 0, seen = 0;
for (const p of (data as any).puzzles) {
  if (p.solution.length < +minS || p.rating < +minR || p.rating > +maxR) continue;
  if (theme !== 'any' && !p.themes.includes(theme)) continue;
  if (seen++ < +skipS) continue;
  console.log(`${p.id} [${p.themes.join(',')}] ${p.rating} | ${p.fen} | ${uciLineToSan(p.fen, p.solution).join(' ')}${p.pre ? ' | pre' : ''}`);
  if (++shown >= +countS) break;
}

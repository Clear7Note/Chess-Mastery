/** Authoring aid: classify the blunders in the practice bank by what the blunder changed. tsx scripts/authoring/minepre.ts <class> [count] [skip] */
import { Chess, uciLineToSan } from '../../src/chess/core';
import { whatChanged, describeChange } from '../../src/chess/insight';
import data from '../../src/content/data/practice.generated.json';
const [cls = 'abandoned', countS = '3', skipS = '0'] = process.argv.slice(2);
const board = (fen: string) => fen.split(' ')[0].split('/').map((r, i) => `${8 - i} ` + r.replace(/\d/g, (d) => '.'.repeat(+d)).split('').join(' ')).join('\n') + '\n  a b c d e f g h';
let shown = 0, seen = 0;
for (const p of (data as any).puzzles) {
  if (!p.pre || p.rating > 1300) continue;
  const r = whatChanged(p.pre.fen, p.pre.blunder); if (!r) continue;
  const sol = uciLineToSan(p.fen, p.solution);
  const first = p.solution[0]; const target = first.slice(2, 4);
  const before = new Chess(p.pre.fen);
  // was the punishing capture already available (for the opponent) before the blunder?
  let kind = 'other';
  if (r.move.to === target) kind = 'stepped-into';
  else if (r.abandoned.some((a) => a.piece.square === target)) kind = 'abandoned';
  else if (r.opened.some((o) => o.slider.color !== r.move.color && o.slider.square === first.slice(0, 2))) kind = 'opened';
  else if (before.get(target as any) && new Chess(p.fen).get(target as any)) kind = 'ignored';
  if (kind !== cls) continue;
  if (seen++ < +skipS) continue;
  console.log(`\n== ${p.id} [${p.themes.join(',')}] ${p.rating}\n   PRE ${p.pre.fen}\n${board(p.pre.fen)}\n   blunder ${r.move.san} · safe ${uciLineToSan(p.pre.fen, [p.pre.safe])[0]} · punished by ${sol.join(' ')}\n   ${describeChange(r).join(' | ')}`);
  if (++shown >= +countS) break;
}

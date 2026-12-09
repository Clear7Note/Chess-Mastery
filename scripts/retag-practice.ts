/**
 * Re-tag the practice bank with the second-stage ideas (decoy, interference, clearance, in-between move,
 * smothered mate, Greek gift, exchange sacrifice). Solutions are not changed: they were verified by the
 * engine when the bank was generated. Only the theme labels are recomputed, from the verified line.
 *
 *   tsx scripts/retag-practice.ts            (rewrites src/content/data/practice.generated.json)
 *   tsx scripts/retag-practice.ts --dry      (prints the counts only)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { ADVANCED_MOTIFS, detectAdvancedMotifs } from '../src/chess/motifs2';

const file = new URL('../src/content/data/practice.generated.json', import.meta.url);
const data = JSON.parse(readFileSync(file, 'utf8'));
const counts: Record<string, number> = {};
let changed = 0;
for (const p of data.puzzles as { fen: string; solution: string[]; themes: string[]; pre?: { fen: string; blunder: string } }[]) {
  const kept = p.themes.filter((t) => !(ADVANCED_MOTIFS as string[]).includes(t));
  const found = detectAdvancedMotifs(p.fen, p.solution, p.pre);
  for (const t of found) counts[t] = (counts[t] ?? 0) + 1;
  const next = [...kept, ...found];
  if (next.join() !== p.themes.join()) { p.themes = next; changed++; }
}
console.log(`${data.puzzles.length} positions, ${changed} re-tagged`, counts);
if (!process.argv.includes('--dry')) writeFileSync(file, JSON.stringify(data));

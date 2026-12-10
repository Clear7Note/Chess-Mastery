/**
 * Stores the "shape" of every tactical practice position in the bank (see src/content/calcshape.ts), so the
 * calculation drills can choose positions without replaying every solution in the browser.
 *
 *   npx tsx scripts/add-calc-tags.ts
 *
 * No engine is involved: the shape is read off the stored solution with the rules alone. Run it again after
 * the tactical set changes (gen-practice.ts, retag-practice.ts).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { computeShape, type PuzzleShape } from '../src/content/calcshape';

const BANK = new URL('../src/content/data/practice.generated.json', import.meta.url);
const bank = JSON.parse(readFileSync(BANK, 'utf8')) as { puzzles: { id: string; fen: string; solution: string[]; pre?: { fen: string; blunder: string }; shape?: PuzzleShape }[] };
const count: Record<string, number> = {};
for (const p of bank.puzzles) {
  p.shape = computeShape(p);
  for (const k of Object.keys(p.shape)) count[k] = (count[k] ?? 0) + 1;
}
writeFileSync(BANK, JSON.stringify(bank));
console.log(`shapes stored for ${bank.puzzles.length} positions`, count);

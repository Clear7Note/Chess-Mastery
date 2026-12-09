/**
 * Import puzzles from the Lichess puzzle database (CC0) into the practice bank.
 *
 *   1. Download lichess_db_puzzle.csv.zst from https://database.lichess.org/#puzzles and decompress it
 *      (zstd -d lichess_db_puzzle.csv.zst).
 *   2. npm run import:lichess -- path/to/lichess_db_puzzle.csv --min 700 --max 1500 --count 3000
 *
 * Options: --min / --max rating range, --count how many to keep, --themes fork,pin,... (app theme names),
 *          including the second-stage ones: decoy, interference, clearance, zwischenzug, smothered-mate,
 *          greek-gift, exchange-sacrifice. Example for the 1200-1400 tactical module:
 *            npm run import:lichess -- lichess_db_puzzle.csv --min 1100 --max 1900 --count 1400 \\
 *              --themes decoy,interference,clearance,zwischenzug,smothered-mate,greek-gift,exchange-sacrifice
 *          --popularity minimum popularity (default 85), --plays minimum number of plays (default 500),
 *          --clear to remove previously imported puzzles.
 *
 * Every row is replayed with the rules of chess; rows that do not replay are skipped. The result is written
 * to src/content/data/practice.imported.json and is merged into the practice arena at build time.
 */
import { createReadStream, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { join } from 'node:path';
import { convertLichessRow, passesFilter, type ImportedPuzzle } from '../src/content/lichessImport';

const args = process.argv.slice(2);
const flag = (name: string, def?: string) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : def; };
const out = join(import.meta.dirname, '..', 'src', 'content', 'data', 'practice.imported.json');
const empty = { schemaVersion: 1, source: 'Lichess puzzle database (CC0)', importedAt: null as string | null, puzzles: [] as ImportedPuzzle[] };

if (args.includes('--clear')) { writeFileSync(out, JSON.stringify(empty, null, 1) + '\n'); console.log('Imported puzzles removed.'); process.exit(0); }
const file = args.find((a) => !a.startsWith('--') && args[args.indexOf(a) - 1]?.startsWith('--') !== true) ?? args[0];
if (!file || file.startsWith('--') || !existsSync(file)) {
  console.error('Usage: npm run import:lichess -- path/to/lichess_db_puzzle.csv [--min 700] [--max 1500] [--count 3000] [--themes fork,pin]\nDownload the file from https://database.lichess.org/#puzzles and decompress it first.');
  process.exit(2);
}
const filter = { min: parseInt(flag('min', '600')!, 10), max: parseInt(flag('max', '1500')!, 10), minPopularity: parseInt(flag('popularity', '85')!, 10), minPlays: parseInt(flag('plays', '500')!, 10), themes: flag('themes')?.split(',').filter(Boolean) };
const count = parseInt(flag('count', '2000')!, 10);

const perTheme: Record<string, number> = {};
// no single theme may take more than a quarter of the import; when themes are asked for, the import is shared equally between them
const cap = filter.themes?.length ? Math.ceil(count / filter.themes.length) : Math.ceil(count / 4);
const kept: ImportedPuzzle[] = [];
let read = 0, skipped = 0;
const rl = createInterface({ input: createReadStream(file, 'utf8'), crlfDelay: Infinity });
for await (const line of rl) {
  read++;
  if (read % 500000 === 0) console.log(`  ${read} rows read, ${kept.length} kept so far…`);
  if (!passesFilter(line, filter)) continue;
  const r = convertLichessRow(line);
  if (!r.ok) { skipped++; continue; }
  if (filter.themes?.length && !filter.themes.some((t) => r.puzzle.themes.includes(t))) continue; // themes found only by our own detector are checked here
  const main = filter.themes?.find((t) => r.puzzle.themes.includes(t)) ?? r.puzzle.themes[0]; // when themes were asked for, balance the import across them
  if ((perTheme[main] ?? 0) >= cap) continue;
  perTheme[main] = (perTheme[main] ?? 0) + 1;
  kept.push(r.puzzle);
  if (kept.length >= count) break;
}
rl.close();

const previous = existsSync(out) ? (JSON.parse(readFileSync(out, 'utf8')) as typeof empty).puzzles : [];
const byId = new Map<string, ImportedPuzzle>([...previous, ...kept].map((p) => [p.id, p]));
writeFileSync(out, JSON.stringify({ ...empty, importedAt: new Date().toISOString(), puzzles: [...byId.values()] }, null, 1) + '\n');
console.log(`Read ${read} rows, kept ${kept.length} (skipped ${skipped} that failed the rules check). The bank now holds ${byId.size} imported puzzles.`);
console.log('By main theme:', perTheme);
console.log('Rebuild or restart the dev server to see them in the Practice Arena.');

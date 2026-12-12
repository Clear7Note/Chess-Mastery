/**
 * Practice positions for the second module of the 2200–2400+ stage (b7-m2, "Working with the engine"): theme
 * `short-search`, "What the short search missed". New games are played between two fallible engine players from the
 * openings of scripts/add-deep-practice.ts, scripts/sharp-starts.ts and the gambit list of scripts/add-margin-practice.ts.
 * Every position of a finished game is looked at, and a position is kept when all of this holds. Every search named
 * here starts with an empty memory (the engine is told a new game has begun), so that a depth means what it says.
 *
 *   1. the side to move is not in check, and the game is at move SHORT.fromMove (12) or later;
 *   2. a search to depth SHORT.short (8), one line, has a first choice: THE SHORT SEARCH'S MOVE;
 *   3. a search to depth SHORT.depth (18), two lines, has another first choice: THE SOLUTION. Its second choice is
 *      SHORT.minGap (1 pawn) or more worse, and after the solution the mover is between SHORT.minScore (1 pawn worse)
 *      and SHORT.maxScore (10 pawns better): there is one answer, and it is not the least bad move of a lost game;
 *   4. a search to depth SHORT.depth2 (20), two lines, says the same: the same first choice, the same two limits;
 *   5. the short search's move is played and the position after it is searched to depth SHORT.depth (18): the mover
 *      stands SHORT.minCost (1.5 pawns) or more worse than after the solution at depth 20;
 *   6. THE LADDER: the position is searched once more at each depth of SHORT.ladder (6 to 20 in steps of two), one line
 *      each time, and the first choice of each search is stored. The choice at depth 8 is the short search's move and
 *      the choices at depths 18 and 20 are the solution. `from` is the smallest depth of the ladder from which every
 *      search chose the solution.
 *
 * Stored with each position: the solution's line (up to SHORT.line half-moves), the short search's move, the reply to
 * it (up to SHORT.reply half-moves), both scores, the second choice and its score, and the ladder.
 *
 * At most SHORT.perGame (3) positions are stored from one game, at least SHORT.apart (8) half-moves apart.
 * Ratings are given by rule (2300 for every position) and were not measured on players.
 *
 *   npx tsx scripts/add-short-practice.ts --mine --seed 1 --games 60 --out /tmp/short/s1.json   (one process per seed)
 *   npx tsx scripts/add-short-practice.ts --merge /tmp/short/s*.json   (adds to what is stored; --fresh starts from nothing)
 *   npx tsx scripts/add-short-practice.ts --check                      (replays every stored position; rules only)
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { createNodeEngine } from '../src/engine/node';
import { scoreFor, type UciEngine } from '../src/engine/uci';
import { OPENINGS, rng } from './add-deep-practice';
import { GAMBIT_STARTS } from './add-margin-practice';
import { STARTS } from './sharp-starts';

export const SHORT = { fromMove: 12, short: 8, depth: 18, depth2: 20, minCost: 150, minGap: 100, minScore: -100, maxScore: 1000, ladder: [6, 8, 10, 12, 14, 16, 18, 20], perGame: 3, apart: 8, rating: 2300, line: 8, reply: 6 };
export const SHORT_THEME = 'short-search';
export interface ShortItem {
  id: string; fen: string; solution: string[]; themes: [typeof SHORT_THEME]; rating: number; plies: number; source: 'generated'; kind: 'short';
  /** the mover's score after the solution at depth 20, and the engine's line (the solution first) */
  score: number; line: string[];
  /** the first choice of a search to depth 8, the mover's score after it (the position after it searched to depth 18), the reply to it, and what it costs */
  short: string; shortScore: number; shortLine: string[]; cost: number;
  /** the second choice at depth 20, its score, and how far behind the solution it is */
  alt: string; altScore: number; gap: number;
  /** the first choice of a one-line search at each depth, and the smallest depth from which every search chose the solution */
  ladder: { depth: number; move: string }[]; from: number;
  game?: string;
}
type Found = Omit<ShortItem, 'id'>;

const OUT = new URL('../src/content/data/short.generated.json', import.meta.url).pathname;
const uci = (m: { from: string; to: string; promotion?: string }) => m.from + m.to + (m.promotion ?? '');
const play = (c: Chess, u: string) => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
const moveNo = (fen: string) => Number(fen.split(' ')[5]);
const cap = (cp: number) => Math.max(-1500, Math.min(1500, Math.round(cp)));

/** rule 1: late enough, not in check, not over */
export function playable(fen: string): boolean {
  const c = new Chess(fen);
  return moveNo(fen) >= SHORT.fromMove && !c.isGameOver() && !c.inCheck();
}
const inRange = (s1: number, s2: number) => s1 >= SHORT.minScore && s1 <= SHORT.maxScore && s1 - s2 >= SHORT.minGap;
/** the smallest depth of the ladder from which every search chose the move */
export function settledFrom(ladder: { depth: number; move: string }[], move: string): number {
  let from = Infinity;
  for (let i = ladder.length - 1; i >= 0 && ladder[i].move === move; i--) from = ladder[i].depth;
  return from;
}

async function fresh(e: UciEngine, fen: string, depth: number, multipv: number) { e.newGame(); return e.analyze(fen, { depth, multipv }); }

async function examine(e: UciEngine, fen: string, stats: Record<string, number>): Promise<Found | null> {
  const bump = (k: string) => { stats[k] = (stats[k] ?? 0) + 1; };
  const stm = new Chess(fen).turn();
  const s = await fresh(e, fen, SHORT.short, 1);
  if (!s.lines.length) return null;
  const short = s.lines[0].pv[0];
  const a = await fresh(e, fen, SHORT.depth, 2);
  if (a.lines.length < 2) return null;
  const best = a.lines[0].pv[0];
  if (best === short) { bump('xSame'); return null; }
  if (!inRange(cap(scoreFor(a.lines[0], stm)), cap(scoreFor(a.lines[1], stm)))) { bump('xNumbers'); return null; }
  const d = await fresh(e, fen, SHORT.depth2, 2);
  if (d.lines.length < 2 || d.lines[0].pv[0] !== best) { bump('xDeeper'); return null; }
  const score = cap(scoreFor(d.lines[0], stm)), altScore = cap(scoreFor(d.lines[1], stm));
  if (!inRange(score, altScore)) { bump('xDeeper'); return null; }
  const c = new Chess(fen); play(c, short);
  if (c.isGameOver()) { bump('xOver'); return null; }
  const r = await fresh(e, c.fen(), SHORT.depth, 1);
  if (!r.lines.length) return null;
  const shortScore = cap(-scoreFor(r.lines[0], c.turn()));
  if (score - shortScore < SHORT.minCost) { bump('xCheap'); return null; }
  const ladder: { depth: number; move: string }[] = [];
  for (const depth of SHORT.ladder) {
    const l = depth === SHORT.short ? s : await fresh(e, fen, depth, 1);
    if (!l.lines.length) return null;
    ladder.push({ depth, move: l.lines[0].pv[0] });
  }
  const from = settledFrom(ladder, best);
  if (from > SHORT.depth) { bump('xLadder'); return null; }
  bump('kept');
  return {
    fen, solution: [best], themes: [SHORT_THEME], rating: SHORT.rating, plies: 0, source: 'generated', kind: 'short', score, line: d.lines[0].pv.slice(0, SHORT.line),
    short, shortScore, shortLine: r.lines[0].pv.slice(0, SHORT.reply), cost: score - shortScore, alt: d.lines[1].pv[0], altScore, gap: score - altScore, ladder, from,
  };
}

async function mine(seed: number, games: number, out: string) {
  const rand = rng(seed * 6007 + 211);
  const e = createNodeEngine(); await e.init();
  const found: Found[] = []; const stats: Record<string, number> = {}; const t0 = Date.now();
  const pool = [...OPENINGS, ...STARTS, ...GAMBIT_STARTS];
  for (let g = 0; g < games; g++) {
    const c = new Chess();
    for (const san of pool[Math.floor(rand() * pool.length)].replace(/\d+\./g, ' ').trim().split(/\s+/)) c.move(san);
    const style = { w: { depth: [7, 9, 11][Math.floor(rand() * 3)], temp: [15, 30, 50][Math.floor(rand() * 3)] }, b: { depth: [7, 9, 11][Math.floor(rand() * 3)], temp: [15, 30, 50][Math.floor(rand() * 3)] } };
    // candidates are noted while the game is played, on a quick comparison of two depths; the full rules are applied afterwards
    const cands: { fen: string; ply: number }[] = [];
    while (!c.isGameOver() && c.history().length < 130) {
      const stm = c.turn(); const st = style[stm]; const fen = c.fen();
      e.newGame();
      const a = await e.analyze(fen, { depth: st.depth, multipv: 5 });
      if (!a.lines.length) break;
      const top = scoreFor(a.lines[0], stm);
      if (Math.abs(top) > 700 && moveNo(fen) > 20) break;
      if (playable(fen)) {
        stats.seen = (stats.seen ?? 0) + 1;
        const s = await fresh(e, fen, SHORT.short, 1);
        const q = await fresh(e, fen, 13, 2);
        if (s.lines.length && q.lines.length === 2 && q.lines[0].pv[0] !== s.lines[0].pv[0]) {
          const q1 = cap(scoreFor(q.lines[0], stm)), q2 = cap(scoreFor(q.lines[1], stm));
          if (q1 >= SHORT.minScore - 50 && q1 <= SHORT.maxScore + 100 && q1 - q2 >= SHORT.minGap - 30) cands.push({ fen, ply: c.history().length });
        }
      }
      const weights = a.lines.map((l) => Math.exp((scoreFor(l, stm) - top) / st.temp));
      let pick = a.lines[0]; let x = rand() * weights.reduce((sum, w) => sum + w, 0);
      for (let i = 0; i < weights.length; i++) { x -= weights[i]; if (x <= 0) { pick = a.lines[i]; break; } }
      play(c, pick.pv[0]);
    }
    stats.cand = (stats.cand ?? 0) + cands.length;
    let inGame = 0, last = -99, wrote = false;
    for (const cd of cands) {
      if (inGame >= SHORT.perGame) break;
      if (cd.ply - last < SHORT.apart) continue;
      const it = await examine(e, cd.fen, stats);
      if (it) { found.push({ ...it, plies: cd.ply, game: `${seed}-${g + 1}` }); inGame++; last = cd.ply; wrote = true; }
    }
    if (wrote) writeFileSync(out, JSON.stringify(found));
    if ((g + 1) % 2 === 0) console.log(`[seed ${seed}] game ${g + 1}/${games}: ${found.length} kept (${Object.entries(stats).map(([k, v]) => `${k} ${v}`).join(', ')}), ${Math.round((Date.now() - t0) / 1000)}s`);
  }
  writeFileSync(out, JSON.stringify(found));
  console.log(`seed ${seed}: ${found.length} positions from ${games} games`);
  process.exit(0);
}

const NOTE = 'Positions for the drill of “Working with the engine” (b7-m2), found by scripts/add-short-practice.ts in new games the engine played against itself. In each, the side to move is not in check. A search to depth 8 has one first choice. Searches to depths 18 and 20 have another, the solution: it is a pawn or more better than the second choice at both depths, and leaves the mover between a pawn worse and ten pawns better. The short search’s move, played and searched after it to depth 18, leaves the mover a pawn and a half or more worse than the solution does. Every search started with an empty memory. Stored with each position are the first choices of one-line searches at depths 6 to 20. Ratings are given by rule (2300), not measured on players.';
function merge(files: string[], fresh_: boolean) {
  const stored: Found[] = !fresh_ && existsSync(OUT) ? (JSON.parse(readFileSync(OUT, 'utf8')) as { items: ShortItem[] }).items.map(({ id: _id, ...rest }) => rest) : [];
  const all = [...stored, ...files.flatMap((f) => JSON.parse(readFileSync(f, 'utf8')) as Found[])];
  // a file may have been written under earlier rules: what the rules no longer allow is left out
  const every = all.filter((it) => !checkShort({ id: 'new', ...it }).length);
  console.log(`${stored.length} positions already stored, ${all.length - stored.length} in the files given, ${all.length - every.length} left out by the rules`);
  const keyOf = (it: Found) => it.fen.split(' ').slice(0, 4).join(' ');
  const seen = new Set<string>(); const items: ShortItem[] = [];
  for (const it of every.sort((x, y) => (keyOf(x) < keyOf(y) ? -1 : 1))) {
    const key = keyOf(it);
    if (seen.has(key)) continue; seen.add(key);
    items.push({ id: `ss-${items.length + 1}`, ...it });
  }
  writeFileSync(OUT, JSON.stringify({ note: NOTE, items }, null, 0) + '\n');
  console.log(`${items.length} positions stored`);
}

/** rules that can be checked without the engine */
export function checkShort(it: ShortItem): string[] {
  const errs: string[] = [];
  if (!playable(it.fen)) return [`${it.id}: too early, in check or over`];
  const legal = new Chess(it.fen).moves({ verbose: true }).map(uci);
  if (it.solution.length !== 1 || !legal.includes(it.solution[0])) errs.push(`${it.id}: the solution is not one legal move`);
  if (!legal.includes(it.short) || it.short === it.solution[0]) errs.push(`${it.id}: the short search’s move is illegal or is the solution`);
  if (!legal.includes(it.alt) || it.alt === it.solution[0]) errs.push(`${it.id}: the second choice is illegal or is the solution`);
  if (it.line[0] !== it.solution[0] || it.line.length > SHORT.line) errs.push(`${it.id}: the line does not start with the solution, or is too long`);
  try { const c = new Chess(it.fen); for (const u of it.line) play(c, u); } catch { errs.push(`${it.id}: an illegal move in the line`); }
  try { const c = new Chess(it.fen); for (const u of [it.short, ...it.shortLine]) play(c, u); } catch { errs.push(`${it.id}: an illegal move in the reply to the short search’s move`); }
  if (!it.shortLine.length || it.shortLine.length > SHORT.reply) errs.push(`${it.id}: the reply has the wrong length`);
  if (it.cost !== it.score - it.shortScore || it.cost < SHORT.minCost) errs.push(`${it.id}: the short search’s move does not cost a pawn and a half`);
  if (it.gap !== it.score - it.altScore || !inRange(it.score, it.altScore)) errs.push(`${it.id}: outside the thresholds`);
  if (it.ladder.map((l) => l.depth).join() !== SHORT.ladder.join()) errs.push(`${it.id}: the ladder has the wrong depths`);
  else {
    if (it.ladder.some((l) => !legal.includes(l.move))) errs.push(`${it.id}: an illegal move in the ladder`);
    if (it.ladder.find((l) => l.depth === SHORT.short)!.move !== it.short) errs.push(`${it.id}: the ladder’s choice at depth 8 is not the short search’s move`);
    if (it.ladder.filter((l) => l.depth >= SHORT.depth).some((l) => l.move !== it.solution[0])) errs.push(`${it.id}: a deep search of the ladder does not choose the solution`);
    if (it.from !== settledFrom(it.ladder, it.solution[0]) || it.from <= SHORT.short || it.from > SHORT.depth) errs.push(`${it.id}: the depth from which the solution is chosen is wrong`);
  }
  if (it.themes.length !== 1 || it.themes[0] !== SHORT_THEME || it.kind !== 'short' || it.rating !== SHORT.rating || it.source !== 'generated') errs.push(`${it.id}: wrong labels`);
  return errs;
}
function check() {
  const { items } = JSON.parse(readFileSync(OUT, 'utf8')) as { items: ShortItem[] };
  const errs = items.flatMap(checkShort);
  for (const e of errs) console.log('ERROR', e);
  console.log(`${items.length} positions checked, ${errs.length} errors`);
  process.exit(errs.length ? 1 : 0);
}

const args = process.argv.slice(2);
if (process.argv[1]?.endsWith('add-short-practice.ts')) {
  const opt = (k: string, d: string) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
  if (args[0] === '--mine') void mine(Number(opt('--seed', '1')), Number(opt('--games', '40')), opt('--out', '/tmp/short.json'));
  else if (args[0] === '--merge') merge(args.slice(1).filter((a) => a !== '--fresh'), args.includes('--fresh'));
  else if (args[0] === '--check') check();
  else console.log('usage: --mine --seed n --games g --out file | --merge [--fresh] files | --check');
}

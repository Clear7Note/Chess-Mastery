/**
 * Practice positions for the lesson on playing a worse position, in the third module of the 2000–2200 stage (b6-m3):
 * you stand worse, and one quiet move keeps you in the game. New games are played between two fallible engine players
 * (the same players and openings as scripts/add-deep-practice.ts), and every position of a finished game is looked at.
 *
 * THE MOVE THAT KEEPS YOU IN THE GAME (stored as kind `defence`, theme `worse-resist`). A position is kept when
 *
 *   1. it is move RES.fromMove (12) or later, the side to move is not in check, and the opponent's last move was not
 *      a capture: the question is not how to take back;
 *   2. THE MOVER IS WORSE AND STAYS WORSE: at depth RES.depth (16) the engine's first choice leaves the mover between
 *      RES.minWorse (0.7 of a pawn) and RES.maxWorse (3.0 pawns) down. Nothing is won: the best there is, is a worse
 *      position that can still be played;
 *   3. ONLY ONE MOVE: the second choice is RES.minGap (1.5 pawns) or more worse than the first, at depth 16 and again
 *      at depth RES.depth2 (18), with the same first choice at both depths;
 *   4. THE MOVE IS QUIET: it does not capture, check or promote, and the piece it moves could not simply have been
 *      taken where it stood.
 *
 * At most RES.perGame (2) positions of one game are stored, at least RES.apart (12) half-moves apart.
 *
 * Ratings are given by rule (2000 for every position) and were not measured on players.
 *
 *   npx tsx scripts/add-resist-practice.ts --mine --seed 1 --games 150 --out /tmp/res/s1.json   (one process per seed)
 *   npx tsx scripts/add-resist-practice.ts --merge /tmp/res/s*.json   (adds to what is stored; --fresh starts from nothing)
 *   npx tsx scripts/add-resist-practice.ts --check                    (replays every stored position; rules only)
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { enPrise } from '../src/chess/insight';
import { createNodeEngine } from '../src/engine/node';
import { scoreFor, type UciEngine } from '../src/engine/uci';
import { OPENINGS, rng } from './add-deep-practice';

export const RES = { fromMove: 12, depth: 16, depth2: 18, minWorse: -70, maxWorse: -300, minGap: 150, perGame: 2, apart: 12, rating: 2000 };
export const RES_THEME = 'worse-resist';
export interface ResistItem {
  id: string; fen: string; solution: string[]; themes: string[]; rating: number; plies: number; source: 'generated'; kind: 'defence';
  /** the mover's score after the solution at depth 18, the engine's line, the second choice with the line after it, and how far behind it is */
  score: number; line: string[]; alt: string; altLine: string[]; gap: number; game?: string;
}
type Found = Omit<ResistItem, 'id'>;

const OUT = new URL('../src/content/data/resist.generated.json', import.meta.url).pathname;
const uci = (m: { from: string; to: string; promotion?: string }) => m.from + m.to + (m.promotion ?? '');
const play = (c: Chess, u: string) => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
const moveNo = (fen: string) => Number(fen.split(' ')[5]);
const cap = (cp: number) => Math.max(-1500, Math.min(1500, Math.round(cp)));

/** rule 4: the move does not capture, check or promote, and its piece was not simply there to be taken */
export function quietResource(fen: string, u: string): boolean {
  const c = new Chess(fen); const m = c.moves({ verbose: true }).find((x) => uci(x) === u);
  if (!m || m.captured || m.promotion) return false;
  if (enPrise(c, c.turn()).some((x) => x.square === m.from)) return false;
  c.move({ from: m.from, to: m.to });
  return !c.inCheck();
}
/** rule 1 without the last move: late enough, not in check, not over */
export function playable(fen: string): boolean {
  const c = new Chess(fen);
  return moveNo(fen) >= RES.fromMove && !c.isGameOver() && !c.inCheck();
}

async function examine(e: UciEngine, fen: string, stats: Record<string, number>): Promise<Found | null> {
  const bump = (k: string) => { stats[k] = (stats[k] ?? 0) + 1; };
  const stm = new Chess(fen).turn();
  const a = await e.analyze(fen, { depth: RES.depth, multipv: 2 });
  if (a.lines.length < 2) return null;
  const s1 = cap(scoreFor(a.lines[0], stm)), s2 = cap(scoreFor(a.lines[1], stm));
  if (s1 > RES.minWorse || s1 < RES.maxWorse) { bump('xStanding'); return null; }
  if (s1 - s2 < RES.minGap) { bump('xGap'); return null; }
  const best = a.lines[0].pv[0];
  if (!quietResource(fen, best)) { bump('xLoud'); return null; }
  const d = await e.analyze(fen, { depth: RES.depth2, multipv: 2 });
  if (d.lines.length < 2 || d.lines[0].pv[0] !== best) { bump('xDeeper'); return null; }
  const t1 = cap(scoreFor(d.lines[0], stm)), t2 = cap(scoreFor(d.lines[1], stm));
  if (t1 > RES.minWorse || t1 < RES.maxWorse || t1 - t2 < RES.minGap) { bump('xDeeper'); return null; }
  bump('kept');
  return { fen, solution: [best], themes: [RES_THEME], rating: RES.rating, plies: 0, source: 'generated', kind: 'defence', score: t1, line: d.lines[0].pv.slice(0, 8), alt: d.lines[1].pv[0], altLine: d.lines[1].pv.slice(1, 6), gap: t1 - t2 };
}

async function mine(seed: number, games: number, out: string) {
  const rand = rng(seed * 5501 + 41);
  const e = createNodeEngine(); await e.init();
  const found: Found[] = []; const stats: Record<string, number> = {}; const t0 = Date.now();
  for (let g = 0; g < games; g++) {
    const c = new Chess();
    for (const san of OPENINGS[Math.floor(rand() * OPENINGS.length)].replace(/\d+\./g, ' ').trim().split(/\s+/)) c.move(san);
    const style = { w: { depth: [3, 5, 7][Math.floor(rand() * 3)], temp: [40, 80, 120][Math.floor(rand() * 3)] }, b: { depth: [3, 5, 7][Math.floor(rand() * 3)], temp: [40, 80, 120][Math.floor(rand() * 3)] } };
    // candidates are noted while the game is played: the mover's quick count is in the band and its second move is far behind
    const cands: { fen: string; ply: number }[] = []; let lastCapture = false;
    while (!c.isGameOver() && c.history().length < 110) {
      const stm = c.turn(); const st = style[stm]; const fen = c.fen();
      e.newGame();
      const a = await e.analyze(fen, { depth: st.depth, multipv: 5 });
      if (!a.lines.length) break;
      const top = scoreFor(a.lines[0], stm);
      if (Math.abs(top) > 700 && moveNo(fen) > 20) break;
      if (!lastCapture && playable(fen)) {
        const q = await e.analyze(fen, { depth: 10, multipv: 2 });
        if (q.lines.length === 2) {
          const q1 = cap(scoreFor(q.lines[0], stm)), q2 = cap(scoreFor(q.lines[1], stm));
          if (q1 <= RES.minWorse + 40 && q1 >= RES.maxWorse - 60 && q1 - q2 >= RES.minGap - 60 && quietResource(fen, q.lines[0].pv[0])) cands.push({ fen, ply: c.history().length });
        }
      }
      const weights = a.lines.map((l) => Math.exp((scoreFor(l, stm) - top) / st.temp));
      let pick = a.lines[0]; let x = rand() * weights.reduce((s, w) => s + w, 0);
      for (let i = 0; i < weights.length; i++) { x -= weights[i]; if (x <= 0) { pick = a.lines[i]; break; } }
      lastCapture = !!play(c, pick.pv[0]).captured;
    }
    stats.cand = (stats.cand ?? 0) + cands.length;
    let inGame = 0, last = -99;
    for (const cd of cands) {
      if (inGame >= RES.perGame) break;
      if (cd.ply - last < RES.apart) continue;
      const it = await examine(e, cd.fen, stats);
      if (it) { found.push({ ...it, plies: cd.ply, game: `${seed}-${g + 1}` }); inGame++; last = cd.ply; }
    }
    if (inGame) writeFileSync(out, JSON.stringify(found));
    if ((g + 1) % 5 === 0) console.log(`[seed ${seed}] game ${g + 1}/${games}: ${found.length} kept (${Object.entries(stats).map(([k, v]) => `${k} ${v}`).join(', ')}), ${Math.round((Date.now() - t0) / 1000)}s`);
  }
  writeFileSync(out, JSON.stringify(found));
  console.log(`seed ${seed}: ${found.length} positions from ${games} games`);
  process.exit(0);
}

const NOTE = 'Positions for the drill “The move that keeps you in the game” (b6-m3), found by scripts/add-resist-practice.ts in new games the engine played against itself. In each, the side to move is not in check and is not taking back; the engine’s first choice, a move that neither takes nor checks, leaves the mover between 0.7 and 3.0 pawns worse, and every other move is 1.5 pawns or more worse than it, at depths 16 and 18. Ratings are given by rule, not measured. Not hand-reviewed.';
function merge(files: string[], fresh: boolean) {
  const stored: Found[] = !fresh && existsSync(OUT) ? (JSON.parse(readFileSync(OUT, 'utf8')) as { items: ResistItem[] }).items.map(({ id: _id, ...rest }) => rest) : [];
  const every = [...stored, ...files.flatMap((f) => JSON.parse(readFileSync(f, 'utf8')) as Found[])];
  console.log(`${stored.length} positions already stored, ${every.length - stored.length} in the files given`);
  const keyOf = (fen: string) => fen.split(' ').slice(0, 4).join(' ');
  const seen = new Set<string>(); const items: ResistItem[] = [];
  for (const it of every.sort((a, b) => (a.fen < b.fen ? -1 : 1))) {
    const key = keyOf(it.fen);
    if (seen.has(key)) continue; seen.add(key);
    items.push({ id: `rs-${items.length + 1}`, ...it });
  }
  writeFileSync(OUT, JSON.stringify({ note: NOTE, items }, null, 0) + '\n');
  console.log(`${items.length} positions stored`);
}

/** rules that can be checked without the engine */
export function checkResist(it: ResistItem): string[] {
  const errs: string[] = [];
  if (!playable(it.fen)) return [`${it.id}: too early, in check or over`];
  if (it.solution.length !== 1 || !quietResource(it.fen, it.solution[0])) errs.push(`${it.id}: the solution takes, checks, promotes or saves a piece that could be taken`);
  const legal = new Chess(it.fen).moves({ verbose: true }).map(uci);
  if (!legal.includes(it.alt) || it.alt === it.solution[0]) errs.push(`${it.id}: the second choice is illegal or is the solution`);
  if (it.line[0] !== it.solution[0]) errs.push(`${it.id}: the line does not start with the solution`);
  try { const c = new Chess(it.fen); for (const u of it.line) play(c, u); } catch { errs.push(`${it.id}: an illegal move in the line`); }
  try { const c = new Chess(it.fen); for (const u of [it.alt, ...it.altLine]) play(c, u); } catch { errs.push(`${it.id}: an illegal move in the second line`); }
  if (it.score > RES.minWorse || it.score < RES.maxWorse || it.gap < RES.minGap) errs.push(`${it.id}: outside the thresholds`);
  if (it.themes[0] !== RES_THEME || it.kind !== 'defence' || it.rating !== RES.rating || it.source !== 'generated') errs.push(`${it.id}: wrong labels`);
  return errs;
}
function check() {
  const { items } = JSON.parse(readFileSync(OUT, 'utf8')) as { items: ResistItem[] };
  const errs = items.flatMap(checkResist);
  for (const e of errs) console.log('ERROR', e);
  console.log(`${items.length} positions checked, ${errs.length} errors`);
  process.exit(errs.length ? 1 : 0);
}

const args = process.argv.slice(2);
if (process.argv[1]?.endsWith('add-resist-practice.ts')) {
  const opt = (k: string, d: string) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
  if (args[0] === '--mine') void mine(Number(opt('--seed', '1')), Number(opt('--games', '40')), opt('--out', '/tmp/res.json'));
  else if (args[0] === '--merge') merge(args.slice(1).filter((a) => a !== '--fresh'), args.includes('--fresh'));
  else if (args[0] === '--check') check();
  else console.log('usage: --mine --seed n --games g --out file | --merge [--fresh] files | --check');
}

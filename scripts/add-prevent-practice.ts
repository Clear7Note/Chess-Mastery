/**
 * Practice positions for the third chapter of the second module of the 2000–2200 stage (b6-m2): preventing plans.
 * New games are played between two fallible engine players (the same players and openings as
 * scripts/add-deep-practice.ts), and every position from move 12 on is looked at.
 *
 * STOP HIS PLAN (kind `prevent`). A position is kept when
 *
 *   1. it is move 12 or later, the mover is not in check and has at least eight legal moves, and the game is open:
 *      the mover stands between PREVENT.minScore (a pawn worse) and PREVENT.maxScore (two pawns better);
 *   2. THE OPPONENT HAS A PLAN: with the move handed to the opponent (the same position, the other side to play),
 *      his best move T is neither a capture nor a check, it is worth PREVENT.minWant (one pawn) or more to him
 *      compared with the position as it stands, and in the engine's line after it he wins no material in his first
 *      three moves. So T is a plan and not a threat to take something;
 *   3. ONE MOVE STOPS IT: the mover's best move M (depth 16, confirmed at 18) is neither a capture nor a check, and
 *      it is PREVENT.minGap (half a pawn) or more ahead of the second choice;
 *   4. after M, T is either no longer legal, or playing it costs the opponent PREVENT.minDrop (0.7 of a pawn) or more
 *      against his best reply;
 *   5. after the mover's second choice, T is the opponent's best reply. So the other moves let him play it;
 *   6. T does not appear among the opponent's moves in the engine's line after M (eight half-moves): it is stopped,
 *      not put off by one move.
 *
 * At most COMMON.perGame (2) positions of one game are stored, at least COMMON.apart (8) half-moves apart.
 *
 * Nothing is said about WHY the move stops the plan: the app shows the opponent's free move, what it would be worth
 * to him, and the engine's lines after the right move and after the second choice. Ratings are given by rule (2050
 * for every position) and were not measured on players.
 *
 *   npx tsx scripts/add-prevent-practice.ts --mine --seed 1 --games 500 --out /tmp/prevent/s1.json   (one process per seed)
 *   npx tsx scripts/add-prevent-practice.ts --merge /tmp/prevent/s*.json   (adds to what is stored; --fresh starts from nothing)
 *   npx tsx scripts/add-prevent-practice.ts --check                          (replays every stored position; rules only)
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { createNodeEngine } from '../src/engine/node';
import { scoreFor, type UciEngine } from '../src/engine/uci';
import { OPENINGS, rng } from './add-deep-practice';

export const COMMON = { fromMove: 12, minLegal: 8, depth: 16, confirm: 18, perGame: 2, apart: 8 };
export const PREVENT = { minScore: -100, maxScore: 200, minWant: 100, minGap: 50, minDrop: 70 };
export const PREVENT_THEME = 'prevent-plan';
export interface PreventItem {
  id: string; fen: string; solution: string[]; themes: string[]; rating: number; plies: number; source: 'generated'; kind: 'prevent';
  /** the engine's line after the right move, and the mover's score */ line: string[]; score: number;
  /** the mover's second choice, the line after it (it begins with the opponent's plan), its score and the difference */ alt: string; altLine: string[]; altScore: number; gap: number;
  /** the opponent's best move if it were his turn, the engine's line after it, and what it is worth to him against the position as it stands */ want: string; wantLine: string[]; wantGain: number;
  /** after the right move: the plan is no longer legal (`gone`), or what playing it costs the opponent against his best reply */ gone: boolean; drop: number;
  /** the game it comes from (seed and number) */ game?: string;
}
type Found = Omit<PreventItem, 'id'>;

const OUT = new URL('../src/content/data/prevent.generated.json', import.meta.url).pathname;
const VAL: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const uci = (m: { from: string; to: string; promotion?: string }) => m.from + m.to + (m.promotion ?? '');
const play = (c: Chess, u: string) => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
const moveNo = (fen: string) => Number(fen.split(' ')[5]);
const cap = (cp: number) => Math.max(-1500, Math.min(1500, Math.round(cp)));
const other = (s: 'w' | 'b') => (s === 'w' ? 'b' : 'w');
const isQuiet = (fen: string, u: string) => { const m = new Chess(fen).moves({ verbose: true }).find((x) => uci(x) === u); return !!m && !m.captured && !m.san.includes('+') && !m.san.includes('#'); };
const isLegal = (fen: string, u: string) => new Chess(fen).moves({ verbose: true }).some((x) => uci(x) === u);
const material = (c: Chess) => c.board().flat().reduce((s, p) => s + (p ? (p.color === 'w' ? 1 : -1) * VAL[p.type] : 0), 0);
/** White's material minus Black's, in points */
export const lead = (fen: string, side: 'w' | 'b') => material(new Chess(fen)) * (side === 'w' ? 1 : -1);
/** the lead of `side` after each half-move of the line */
export function leads(fen: string, line: string[], side: 'w' | 'b'): number[] {
  const c = new Chess(fen); const out: number[] = [];
  for (const u of line) { play(c, u); out.push(material(c) * (side === 'w' ? 1 : -1)); }
  return out;
}
/** the same position with the other side to move; null when that is not a legal position */
export function handOver(fen: string): string | null {
  const p = fen.split(' '); p[1] = p[1] === 'w' ? 'b' : 'w'; p[3] = '-';
  try { const c = new Chess(p.join(' ')); return c.isGameOver() ? null : c.fen(); } catch { return null; }
}
/** rule 2, the part that needs no engine: in the line after the free move, the opponent's material does not grow in his first three moves */
export function winsNothing(nullFen: string, wantLine: string[]): boolean {
  const opp = new Chess(nullFen).turn(); const start = lead(nullFen, opp);
  return leads(nullFen, wantLine.slice(0, 5), opp).every((l) => l <= start);
}
async function examinePrevent(e: UciEngine, fen: string, quick: { lines: { pv: string[]; cp?: number; mate?: number }[] }, stats: Record<string, number>): Promise<Omit<PreventItem, 'id'> | null> {
  const c = new Chess(fen); const side = c.turn(); const opp = other(side);
  const q = quick.lines[0]; if (!q || quick.lines.length < 2) return null;
  const qs = scoreFor(q, side);
  if (qs < PREVENT.minScore - 50 || qs > PREVENT.maxScore + 50 || !isQuiet(fen, q.pv[0]) || qs - scoreFor(quick.lines[1], side) < PREVENT.minGap - 30) return null;
  const nullFen = handOver(fen); if (!nullFen) return null;
  stats.calm = (stats.calm ?? 0) + 1;
  // a quick look at the opponent's free move
  const nq = await e.analyze(nullFen, { depth: 12, multipv: 2 });
  if (nq.lines.length < 2 || !isQuiet(nullFen, nq.lines[0].pv[0]) || scoreFor(nq.lines[0], opp) + qs < PREVENT.minWant - 30) return null;
  stats.want = (stats.want ?? 0) + 1;
  const a = await e.analyze(fen, { depth: COMMON.depth, multipv: 2 });
  if (a.lines.length < 2) return null;
  const best = a.lines[0], second = a.lines[1]; const s0 = scoreFor(best, side), s1 = scoreFor(second, side);
  const M = best.pv[0], S = second.pv[0];
  if (s0 < PREVENT.minScore || s0 > PREVENT.maxScore || !isQuiet(fen, M) || s0 - s1 < PREVENT.minGap) return null;
  stats.one = (stats.one ?? 0) + 1;
  const n = await e.analyze(nullFen, { depth: COMMON.depth, multipv: 2 });
  if (n.lines.length < 2) return null;
  const T = n.lines[0].pv[0]; const gain = scoreFor(n.lines[0], opp) + s0;
  if (!isQuiet(nullFen, T)) { stats.xQuiet = (stats.xQuiet ?? 0) + 1; return null; }
  if (gain < PREVENT.minWant) { stats.xGain = (stats.xGain ?? 0) + 1; return null; }
  if (n.lines[0].pv.length < 3 || !winsNothing(nullFen, n.lines[0].pv)) { stats.xWins = (stats.xWins ?? 0) + 1; return null; }
  stats.plan = (stats.plan ?? 0) + 1;
  // rule 5: after the second choice, the plan is the opponent's best reply
  if (second.pv[1] !== T) { stats.xAllows = (stats.xAllows ?? 0) + 1; return null; }
  // rule 4: after the right move the plan is gone, or it costs him
  const afterM = new Chess(fen); play(afterM, M); const fm = afterM.fen();
  let gone = !isLegal(fm, T), drop = 0;
  if (!gone) {
    const b = await e.analyze(fm, { depth: COMMON.depth - 1, multipv: 1 }); if (!b.lines[0]) return null;
    if (b.lines[0].pv[0] === T) return null;
    const t = await e.analyze(fm, { depth: COMMON.depth - 1, multipv: 1, searchmoves: [T] }); if (!t.lines[0]) return null;
    drop = cap(scoreFor(b.lines[0], opp)) - cap(scoreFor(t.lines[0], opp));
    if (drop < PREVENT.minDrop) { stats.xDrop = (stats.xDrop ?? 0) + 1; return null; }
  }
  // rule 6: the plan does not come one move later either
  if (best.pv.slice(0, 8).some((u, i) => i % 2 === 1 && u === T)) { stats.xLater = (stats.xLater ?? 0) + 1; return null; }
  stats.stopped = (stats.stopped ?? 0) + 1;
  const conf = await e.analyze(fen, { depth: COMMON.confirm, multipv: 2 });
  if (conf.lines.length < 2 || conf.lines[0].pv[0] !== M || scoreFor(conf.lines[0], side) - scoreFor(conf.lines[1], side) < PREVENT.minGap) return null;
  stats.prevent = (stats.prevent ?? 0) + 1;
  return { fen, solution: [M], themes: [PREVENT_THEME], rating: 2050, plies: moveNo(fen) * 2, source: 'generated', kind: 'prevent', line: best.pv.slice(0, 8), score: cap(s0),
    alt: S, altLine: second.pv.slice(1, 7), altScore: cap(s1), gap: cap(s0) - cap(s1), want: T, wantLine: n.lines[0].pv.slice(0, 6), wantGain: cap(gain), gone, drop };
}

async function mine(seed: number, games: number, out: string) {
  const rand = rng(seed * 7919 + 13);
  const e = createNodeEngine(); await e.init();
  const found: Found[] = []; const seen = new Set<string>(); const stats: Record<string, number> = {};
  const t0 = Date.now(); let scanned = 0;
  for (let g = 0; g < games; g++) {
    const c = new Chess();
    for (const san of OPENINGS[Math.floor(rand() * OPENINGS.length)].replace(/\d+\./g, ' ').trim().split(/\s+/)) c.move(san);
    const style = { w: { depth: [3, 5, 7][Math.floor(rand() * 3)], temp: [40, 80, 120][Math.floor(rand() * 3)] }, b: { depth: [3, 5, 7][Math.floor(rand() * 3)], temp: [40, 80, 120][Math.floor(rand() * 3)] } };
    while (!c.isGameOver() && c.history().length < 120) {
      const stm = c.turn(); const st = style[stm]; const fen = c.fen();
      const key = fen.split(' ').slice(0, 4).join(' ');
      if (moveNo(fen) >= COMMON.fromMove && !seen.has(key) && !c.inCheck() && c.moves().length >= COMMON.minLegal) {
        seen.add(key); scanned++;
        const quick = await e.analyze(fen, { depth: 12, multipv: 2 });
        const it = await examinePrevent(e, fen, quick, stats);
        if (it) { found.push({ ...it, game: `${seed}-${g + 1}` }); writeFileSync(out, JSON.stringify(found)); }
      }
      e.newGame();
      const a = await e.analyze(fen, { depth: st.depth, multipv: 5 });
      if (!a.lines.length) break;
      const top = scoreFor(a.lines[0], stm);
      if (Math.abs(top) > 900 && moveNo(fen) > 20) break;
      const weights = a.lines.map((l) => Math.exp((scoreFor(l, stm) - top) / st.temp));
      let pick = a.lines[0]; let x = rand() * weights.reduce((s, w) => s + w, 0);
      for (let i = 0; i < weights.length; i++) { x -= weights[i]; if (x <= 0) { pick = a.lines[i]; break; } }
      let u = pick.pv[0];
      if (rand() < 0.01) { const legal = c.moves({ verbose: true }); u = uci(legal[Math.floor(rand() * legal.length)]); }
      play(c, u);
    }
    if ((g + 1) % 5 === 0) console.log(`[seed ${seed}] game ${g + 1}/${games}: ${found.length} kept of ${scanned} positions (${Object.entries(stats).map(([k, v]) => `${k} ${v}`).join(', ')}), ${Math.round((Date.now() - t0) / 1000)}s`);
  }
  writeFileSync(out, JSON.stringify(found));
  console.log(`seed ${seed}: ${found.length} positions from ${games} games`);
  process.exit(0);
}

function merge(files: string[], fresh: boolean) {
  // what is already stored stays in, unless --fresh is given: the part files of earlier runs are not kept in the repository
  const stored: Found[] = !fresh && existsSync(OUT) ? (JSON.parse(readFileSync(OUT, 'utf8')) as { items: PreventItem[] }).items.map(({ id: _id, ...rest }) => rest) : [];
  const every = [...stored, ...files.flatMap((f) => JSON.parse(readFileSync(f, 'utf8')) as Found[])].filter((x) => x.kind === 'prevent');
  console.log(`${stored.length} positions already stored, ${every.length - stored.length} in the files given`);
  const keyOf = (fen: string) => fen.split(' ').slice(0, 4).join(' ');
  const seen = new Set<string>(); const items: PreventItem[] = []; let later = 0;
  for (const it of every.sort((a, b) => (a.fen < b.fen ? -1 : 1))) {
    const key = keyOf(it.fen);
    if (seen.has(key)) continue; seen.add(key);
    // rule 6 was added after the first positions were found: apply it to all
    if (it.line.some((u, i) => i % 2 === 1 && u === it.want)) { later++; continue; }
    const same = items.filter((x) => x.game === it.game);
    if (it.game && (same.length >= COMMON.perGame || same.some((x) => Math.abs(x.plies - it.plies) < COMMON.apart))) continue;
    items.push({ id: `pv-${items.length + 1}`, ...it });
  }
  const note = 'Positions for the drill on preventing plans (b6-m2), found by scripts/add-prevent-practice.ts in new games the engine played against itself. In each, the opponent’s best move if it were his turn is a quiet move worth a pawn or more to him, the mover’s best move is a quiet move after which that plan is gone or costs him, and after the mover’s second choice the opponent plays it. See that file for the rules.';
  writeFileSync(OUT, JSON.stringify({ note, items }, null, 0) + '\n');
  console.log(`left out: ${later} in which the plan comes one move later`);
  console.log(`${items.length} positions stored`);
}

const after = (fen: string, moves: string[]) => { const c = new Chess(fen); for (const u of moves) play(c, u); return c; };
const common = (it: { id: string; fen: string; solution: string[]; line: string[]; alt: string; altLine: string[]; score: number; altScore: number; gap: number; source: string; rating: number }): string[] => {
  const errs: string[] = [];
  try { after(it.fen, it.line); after(it.fen, [it.alt, ...it.altLine]); } catch { return [`${it.id}: an illegal move in the stored lines`]; }
  const c = new Chess(it.fen);
  if (moveNo(it.fen) < COMMON.fromMove) errs.push(`${it.id}: before move ${COMMON.fromMove}`);
  if (c.inCheck()) errs.push(`${it.id}: the mover is in check`);
  if (c.moves().length < COMMON.minLegal) errs.push(`${it.id}: fewer than ${COMMON.minLegal} legal moves`);
  if (it.solution.length !== 1 || it.line[0] !== it.solution[0]) errs.push(`${it.id}: the solution is not the first move of the engine's line`);
  if (it.alt === it.solution[0]) errs.push(`${it.id}: the second choice is the solution`);
  if (it.gap !== it.score - it.altScore) errs.push(`${it.id}: the gap is not the difference of the two scores`);
  if (it.source !== 'generated' || it.rating !== 2050) errs.push(`${it.id}: wrong labels`);
  return errs;
};
/** rules that can be checked without the engine */
export function checkPrevent(it: PreventItem): string[] {
  const errs = common(it); if (errs.length && errs[0].includes('illegal')) return errs;
  const nullFen = handOver(it.fen);
  if (!nullFen) return [...errs, `${it.id}: the position cannot be handed to the opponent`];
  try { after(nullFen, it.wantLine); } catch { return [...errs, `${it.id}: an illegal move in the opponent's line`]; }
  if (it.wantLine[0] !== it.want) errs.push(`${it.id}: the opponent's line does not start with his plan`);
  if (!isQuiet(nullFen, it.want)) errs.push(`${it.id}: the opponent's plan is a capture or a check`);
  if (!winsNothing(nullFen, it.wantLine)) errs.push(`${it.id}: the opponent wins material in the first three moves of his plan`);
  if (!isQuiet(it.fen, it.solution[0])) errs.push(`${it.id}: the answer is a capture or a check`);
  if (it.score < PREVENT.minScore || it.score > PREVENT.maxScore || it.gap < PREVENT.minGap || it.wantGain < PREVENT.minWant) errs.push(`${it.id}: outside the thresholds`);
  if (it.altLine[0] !== it.want) errs.push(`${it.id}: after the second choice the opponent does not play his plan`);
  const fm = after(it.fen, it.solution).fen();
  if (it.gone !== !isLegal(fm, it.want)) errs.push(`${it.id}: the flag for a plan that is no longer legal does not match the board`);
  if (!it.gone && it.drop < PREVENT.minDrop) errs.push(`${it.id}: the plan still works after the answer`);
  if (it.line.some((u, i) => i % 2 === 1 && u === it.want)) errs.push(`${it.id}: the opponent plays his plan anyway in the engine's line`);
  if (it.themes[0] !== PREVENT_THEME || it.kind !== 'prevent') errs.push(`${it.id}: wrong labels`);
  return errs;
}
function check() {
  const { items } = JSON.parse(readFileSync(OUT, 'utf8')) as { items: PreventItem[] };
  const errs = items.flatMap(checkPrevent);
  for (const e of errs) console.log('ERROR', e);
  console.log(`${items.length} positions checked, ${errs.length} errors`);
  process.exit(errs.length ? 1 : 0);
}

const args = process.argv.slice(2);
if (process.argv[1]?.endsWith('add-prevent-practice.ts')) {
  const opt = (k: string, d: string) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
  if (args[0] === '--mine') void mine(Number(opt('--seed', '1')), Number(opt('--games', '40')), opt('--out', '/tmp/prevent.json'));
  else if (args[0] === '--merge') merge(args.slice(1).filter((a) => a !== '--fresh'), args.includes('--fresh'));
  else if (args[0] === '--check') check();
  else console.log('usage: --mine --seed n --games g --out file | --merge [--fresh] files | --check');
}

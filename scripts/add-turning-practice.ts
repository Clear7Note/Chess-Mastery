/**
 * Practice positions for the analysis lessons of the third module of the 2000–2200 stage (b6-m3): find the move that
 * changed the game. New games are played between two fallible engine players (the same players and openings as
 * scripts/add-deep-practice.ts). When a game is over, every position of it is given a quick count, and stretches of
 * five consecutive moves by one side are looked for in which one move, and only one, changed the count.
 *
 * FIND THE TURNING MOVE (kind `turn`). A stretch is kept when
 *
 *   1. it starts at move TURN.fromMove (12) or later, and before it the side whose moves are judged stands between
 *      TURN.minStart (a pawn worse) and TURN.maxStart (a pawn and a half better): the game is still open;
 *   2. ONE MOVE COSTS: at depth TURN.depth (16) exactly one of that side's five moves is TURN.minLoss (1.2 pawns) or
 *      more worse than the engine's first choice in the same position;
 *   3. THE OTHERS DO NOT: each of the other four is TURN.maxOther (0.5) or less worse than the first choice, and each
 *      of the opponent's five replies is TURN.maxReply (0.6) or less worse than his first choice, so nothing much
 *      is handed back;
 *   4. the opponent's reply to the costly move is not a capture: the move does not simply leave something to be taken;
 *   5. at the end of the stretch the side stands TURN.minFall (1.0) or more worse than at its start.
 *
 * Which of the five moves is the costly one is chosen by a seeded draw among the stretches that pass. The draw alone
 * does not make the places even: after a costly move the play of both sides is seldom quiet for long, so the stretches
 * that pass are mostly those in which it comes last. When the files are merged, no place is allowed more than
 * TURN.maxShare (30%) of the stored set: the surplus, in the order of the positions, is left out. The app also deals
 * each session evenly across the five places as far as the set allows. At most TURN.perGame (2) stretches of one game
 * are stored, and they do not overlap.
 *
 * Nothing is said about WHY the move was wrong: the app shows the engine's count before each of the five moves and
 * after the last reply, the move the engine preferred and its line. Ratings are given by rule (2050 for every
 * stretch) and were not measured on players.
 *
 *   npx tsx scripts/add-turning-practice.ts --mine --seed 1 --games 300 --out /tmp/turn/s1.json   (one process per seed)
 *   npx tsx scripts/add-turning-practice.ts --merge /tmp/turn/s*.json   (adds to what is stored; --fresh starts from nothing)
 *   npx tsx scripts/add-turning-practice.ts --check                      (replays every stored stretch; rules only)
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { createNodeEngine } from '../src/engine/node';
import { scoreFor, type UciEngine } from '../src/engine/uci';
import { OPENINGS, rng } from './add-deep-practice';

export const TURN = { fromMove: 12, minStart: -100, maxStart: 150, depth: 16, minLoss: 120, maxOther: 50, maxReply: 60, minFall: 100, perGame: 2, moves: 5, maxShare: 0.3 };
export const TURN_THEME = 'turning-point';
export interface TurnItem {
  id: string; /** the position before the first of the five moves */ fen: string;
  /** ten half-moves: the side's five moves, each followed by the opponent's reply */ moves: string[];
  /** which of the five moves is the costly one, from 0 */ turn: number;
  /** what each of the five moves costs against the engine's first choice, in centipawns */ losses: number[];
  /** the side's score before each of its five moves and after the last reply: six numbers */ counts: number[];
  /** the engine's first choice instead of the costly move, and its line */ best: string; bestLine: string[];
  themes: string[]; rating: number; plies: number; source: 'generated'; kind: 'turn'; game?: string;
}
type Found = Omit<TurnItem, 'id'>;

const OUT = new URL('../src/content/data/turning.generated.json', import.meta.url).pathname;
const uci = (m: { from: string; to: string; promotion?: string }) => m.from + m.to + (m.promotion ?? '');
const play = (c: Chess, u: string) => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
const moveNo = (fen: string) => Number(fen.split(' ')[5]);
const cap = (cp: number) => Math.max(-1500, Math.min(1500, Math.round(cp)));
/** is the move a capture in this position? */
export const isCapture = (fen: string, u: string) => !!new Chess(fen).moves({ verbose: true }).find((x) => uci(x) === u)?.captured;

/** what the move costs the mover against the engine's first choice, and that first choice with its line */
async function lossOf(e: UciEngine, fen: string, u: string, depth: number): Promise<{ loss: number; best: string; bestLine: string[]; bestScore: number } | null> {
  const side = new Chess(fen).turn();
  const a = await e.analyze(fen, { depth, multipv: 1 }); if (!a.lines[0]) return null;
  const bestScore = cap(scoreFor(a.lines[0], side));
  if (a.lines[0].pv[0] === u) return { loss: 0, best: u, bestLine: a.lines[0].pv.slice(0, 8), bestScore };
  const p = await e.analyze(fen, { depth, multipv: 1, searchmoves: [u] }); if (!p.lines[0]) return null;
  return { loss: Math.max(0, bestScore - cap(scoreFor(p.lines[0], side))), best: a.lines[0].pv[0], bestLine: a.lines[0].pv.slice(0, 8), bestScore };
}

/** look at one finished game: `fens[i]` is the position before `moves[i]` */
async function examineGame(e: UciEngine, fens: string[], moves: string[], rand: () => number, stats: Record<string, number>): Promise<Found[]> {
  const n = moves.length; const out: Found[] = [];
  // a quick count of every position, from White's side
  const quick: number[] = [];
  for (let i = 0; i <= n; i++) {
    if (i === n && new Chess(fens[i]).isGameOver()) { quick.push(quick[i - 1] ?? 0); break; }
    const a = await e.analyze(fens[i], { depth: 11, multipv: 1 });
    quick.push(a.lines[0] ? cap(scoreFor(a.lines[0], 'w')) : quick[i - 1] ?? 0);
  }
  const view = (i: number, side: 'w' | 'b') => (side === 'w' ? quick[i] : -quick[i]);
  // candidate turning moves by the quick count
  const cands: number[] = [];
  for (let m = 0; m < n - 1; m++) {
    const side = new Chess(fens[m]).turn();
    if (moveNo(fens[m]) < TURN.fromMove || quick[m + 1] === undefined) continue;
    if (view(m, side) - view(m + 1, side) >= TURN.minLoss - 30 && view(m, side) <= TURN.maxStart + 60 && view(m, side) >= TURN.minStart - 60) cands.push(m);
  }
  stats.cand = (stats.cand ?? 0) + cands.length;
  let lastEnd = -1;
  for (const m of cands) {
    if (out.length >= TURN.perGame) break;
    const side = new Chess(fens[m]).turn();
    // the stretches of five moves that contain m, quiet by the quick count everywhere else
    const starts: number[] = [];
    for (let k = 0; k < TURN.moves; k++) {
      const s = m - 2 * k; const end = s + 2 * TURN.moves; // the position after the last reply
      if (s <= lastEnd || s < 0 || end > n || quick[end] === undefined || moveNo(fens[s]) < TURN.fromMove) continue;
      if (view(s, side) < TURN.minStart - 40 || view(s, side) > TURN.maxStart + 40 || view(s, side) - view(end, side) < TURN.minFall - 30) continue;
      let flat = true;
      for (let i = s; i < end; i++) {
        if (i === m) continue;
        const mover = new Chess(fens[i]).turn(); const drop = view(i, mover) - view(i + 1, mover);
        if (drop > (mover === side ? TURN.maxOther : TURN.maxReply) + 40) { flat = false; break; }
      }
      if (flat) starts.push(s);
    }
    if (!starts.length) { stats.xFlat = (stats.xFlat ?? 0) + 1; continue; }
    if (isCapture(fens[m + 1], moves[m + 1])) { stats.xTaken = (stats.xTaken ?? 0) + 1; continue; }
    // confirm at the full depth, the costly move first
    const turn = await lossOf(e, fens[m], moves[m], TURN.depth);
    if (!turn || turn.loss < TURN.minLoss) { stats.xLoss = (stats.xLoss ?? 0) + 1; continue; }
    const s = starts[Math.floor(rand() * starts.length)]; const end = s + 2 * TURN.moves;
    const losses: number[] = []; const counts: number[] = []; let ok = true;
    for (let i = s; i < end && ok; i++) {
      const mover = new Chess(fens[i]).turn();
      const j = i === m ? turn : await lossOf(e, fens[i], moves[i], TURN.depth);
      if (!j) { ok = false; break; }
      if (mover === side) { losses.push(j.loss); counts.push(j.bestScore); if (i !== m && j.loss > TURN.maxOther) ok = false; }
      else if (j.loss > TURN.maxReply) ok = false;
    }
    if (!ok) { stats.xOthers = (stats.xOthers ?? 0) + 1; continue; }
    const last = await e.analyze(fens[end], { depth: TURN.depth, multipv: 1 });
    if (!last.lines[0]) continue;
    counts.push(cap(scoreFor(last.lines[0], side)));
    if (counts[0] < TURN.minStart || counts[0] > TURN.maxStart || counts[0] - counts[TURN.moves] < TURN.minFall) { stats.xFall = (stats.xFall ?? 0) + 1; continue; }
    stats.kept = (stats.kept ?? 0) + 1; lastEnd = end;
    out.push({ fen: fens[s], moves: moves.slice(s, end), turn: (m - s) / 2, losses, counts, best: turn.best, bestLine: turn.bestLine, themes: [TURN_THEME], rating: 2050, plies: s, source: 'generated', kind: 'turn' });
  }
  return out;
}

async function mine(seed: number, games: number, out: string) {
  const rand = rng(seed * 7919 + 17);
  const e = createNodeEngine(); await e.init();
  const found: Found[] = []; const stats: Record<string, number> = {}; const t0 = Date.now();
  for (let g = 0; g < games; g++) {
    const c = new Chess();
    for (const san of OPENINGS[Math.floor(rand() * OPENINGS.length)].replace(/\d+\./g, ' ').trim().split(/\s+/)) c.move(san);
    const style = { w: { depth: [3, 5, 7][Math.floor(rand() * 3)], temp: [40, 80, 120][Math.floor(rand() * 3)] }, b: { depth: [3, 5, 7][Math.floor(rand() * 3)], temp: [40, 80, 120][Math.floor(rand() * 3)] } };
    const first = c.history().length; const fens: string[] = [c.fen()]; const moves: string[] = [];
    while (!c.isGameOver() && c.history().length < 110) {
      const stm = c.turn(); const st = style[stm]; const fen = c.fen();
      e.newGame();
      const a = await e.analyze(fen, { depth: st.depth, multipv: 5 });
      if (!a.lines.length) break;
      const top = scoreFor(a.lines[0], stm);
      if (Math.abs(top) > 700 && moveNo(fen) > 20) break;
      const weights = a.lines.map((l) => Math.exp((scoreFor(l, stm) - top) / st.temp));
      let pick = a.lines[0]; let x = rand() * weights.reduce((s, w) => s + w, 0);
      for (let i = 0; i < weights.length; i++) { x -= weights[i]; if (x <= 0) { pick = a.lines[i]; break; } }
      const u = pick.pv[0];
      play(c, u); moves.push(u); fens.push(c.fen());
    }
    void first;
    const items = await examineGame(e, fens, moves, rand, stats);
    for (const it of items) found.push({ ...it, game: `${seed}-${g + 1}` });
    if (items.length) writeFileSync(out, JSON.stringify(found));
    if ((g + 1) % 5 === 0) console.log(`[seed ${seed}] game ${g + 1}/${games}: ${found.length} kept (${Object.entries(stats).map(([k, v]) => `${k} ${v}`).join(', ')}), ${Math.round((Date.now() - t0) / 1000)}s`);
  }
  writeFileSync(out, JSON.stringify(found));
  console.log(`seed ${seed}: ${found.length} stretches from ${games} games`);
  process.exit(0);
}

const NOTE = 'Stretches of five moves for the drill “Find the turning move” (b6-m3), found by scripts/add-turning-practice.ts in new games the engine played against itself. In each, exactly one of the side’s five moves costs 1.2 pawns or more against the engine’s first choice at depth 16, each of the other four costs 0.5 or less, each reply costs the opponent 0.6 or less, and the reply to the costly move is not a capture. No place of the costly move holds more than 30% of the set. Ratings are given by rule, not measured. Not hand-reviewed.';
function merge(files: string[], fresh: boolean) {
  const stored: Found[] = !fresh && existsSync(OUT) ? (JSON.parse(readFileSync(OUT, 'utf8')) as { items: TurnItem[] }).items.map(({ id: _id, ...rest }) => rest) : [];
  const every = [...stored, ...files.flatMap((f) => JSON.parse(readFileSync(f, 'utf8')) as Found[])];
  console.log(`${stored.length} stretches already stored, ${every.length - stored.length} in the files given`);
  const keyOf = (fen: string) => fen.split(' ').slice(0, 4).join(' ');
  const seen = new Set<string>(); const items: TurnItem[] = [];
  for (const it of every.sort((a, b) => (a.fen < b.fen ? -1 : 1))) {
    const key = keyOf(it.fen);
    if (seen.has(key)) continue; seen.add(key);
    const same = items.filter((x) => x.game === it.game);
    if (it.game && (same.length >= TURN.perGame || same.some((x) => Math.abs(x.plies - it.plies) < 2 * TURN.moves))) continue;
    items.push({ id: '', ...it });
  }
  // no place of the costly move may hold more than TURN.maxShare of the set
  for (;;) {
    const counts = [0, 1, 2, 3, 4].map((k) => items.filter((x) => x.turn === k).length);
    const k = counts.findIndex((c) => c > Math.floor(TURN.maxShare * items.length));
    if (k < 0) break;
    items.splice(items.map((x) => x.turn).lastIndexOf(k), 1);
  }
  items.forEach((it, i) => { it.id = `tp-${i + 1}`; });
  writeFileSync(OUT, JSON.stringify({ note: NOTE, items }, null, 0) + '\n');
  console.log(`${items.length} stretches stored; the costly move is number ${[0, 1, 2, 3, 4].map((k) => `${k + 1}: ${items.filter((x) => x.turn === k).length}`).join(', ')}`);
}

/** rules that can be checked without the engine */
export function checkTurn(it: TurnItem): string[] {
  const errs: string[] = [];
  const c = new Chess(it.fen); const side = c.turn(); const fens: string[] = [it.fen];
  try { for (const u of it.moves) { play(c, u); fens.push(c.fen()); } } catch { return [`${it.id}: an illegal move in the stretch`]; }
  try { const b = new Chess(fens[2 * it.turn]); for (const u of it.bestLine) play(b, u); } catch { errs.push(`${it.id}: an illegal move in the engine's line`); }
  if (new Chess(fens[2 * it.turn]).turn() !== side) errs.push(`${it.id}: the costly move is not the side's own`);
  if (it.moves.length !== 2 * TURN.moves || it.losses.length !== TURN.moves || it.counts.length !== TURN.moves + 1) errs.push(`${it.id}: wrong lengths`);
  if (moveNo(it.fen) < TURN.fromMove) errs.push(`${it.id}: before move ${TURN.fromMove}`);
  if (it.turn < 0 || it.turn >= TURN.moves || it.losses[it.turn] < TURN.minLoss) errs.push(`${it.id}: the costly move does not cost enough`);
  if (it.losses.some((l, i) => i !== it.turn && l > TURN.maxOther)) errs.push(`${it.id}: a second move costs too much`);
  if (it.counts[0] < TURN.minStart || it.counts[0] > TURN.maxStart || it.counts[0] - it.counts[TURN.moves] < TURN.minFall) errs.push(`${it.id}: outside the thresholds`);
  if (it.best !== it.bestLine[0] || it.best === it.moves[2 * it.turn]) errs.push(`${it.id}: the engine's first choice is the move played, or not the first move of its line`);
  if (isCapture(fens[2 * it.turn + 1], it.moves[2 * it.turn + 1])) errs.push(`${it.id}: the reply to the costly move is a capture`);
  if (it.themes[0] !== TURN_THEME || it.kind !== 'turn' || it.rating !== 2050 || it.source !== 'generated') errs.push(`${it.id}: wrong labels`);
  return errs;
}
function check() {
  const { items } = JSON.parse(readFileSync(OUT, 'utf8')) as { items: TurnItem[] };
  const errs = items.flatMap(checkTurn);
  for (const e of errs) console.log('ERROR', e);
  console.log(`${items.length} stretches checked, ${errs.length} errors`);
  process.exit(errs.length ? 1 : 0);
}

const args = process.argv.slice(2);
if (process.argv[1]?.endsWith('add-turning-practice.ts')) {
  const opt = (k: string, d: string) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
  if (args[0] === '--mine') void mine(Number(opt('--seed', '1')), Number(opt('--games', '40')), opt('--out', '/tmp/turn.json'));
  else if (args[0] === '--merge') merge(args.slice(1).filter((a) => a !== '--fresh'), args.includes('--fresh'));
  else if (args[0] === '--check') check();
  else console.log('usage: --mine --seed n --games g --out file | --merge [--fresh] files | --check');
}

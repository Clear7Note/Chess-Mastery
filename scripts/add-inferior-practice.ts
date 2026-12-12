/**
 * Practice positions for the lesson on playing a worse position, in the third module of the 2000–2200 stage (b6-m3):
 * you stand worse, and an equal exchange is on offer. Take it, or keep the pieces on? New games are played between two
 * fallible engine players (the openings of scripts/add-deep-practice.ts; the players search 6, 8 or 10 half-moves deep
 * and choose among their five best moves with a seeded draw), and every position of a finished game is looked at.
 * With --odds one side starts the game a pawn short: after the opening moves one of its pawns that has not yet moved
 * is taken off the board. Such games reach many more positions in which one side is a little worse for a long time,
 * and most of the stored positions come from them.
 *
 * WORSE: EXCHANGE OR KEEP? (kind `wtrade`). A position is kept when
 *
 *   1. THE PIECES ARE COMING OFF: no more than INF.maxPieces (8) pieces besides kings and pawns are left on the
 *      board, the side to move is not in check, and no piece of either side, pawns aside, can simply be taken;
 *   2. ONE EXCHANGE: exactly one equal exchange is on offer (queen for queen, rook for rook, minor piece for minor
 *      piece, with a recapture on the same square);
 *   3. THE MOVER IS WORSE: at depth INF.depth (16) the better of the two choices, the exchange or the best other move,
 *      leaves the mover between INF.minWorse (0.7 of a pawn) and INF.maxWorse (4.0 pawns) down on the engine's count;
 *   4. THE CHOICE MATTERS: the exchange is INF.minTrade (0.7) or more better than every other move, or the best other
 *      move is INF.minKeep (1.0) or more better than the exchange; the difference is at most INF.maxMargin (3.5);
 *   5. when keeping is right, the best other move is not a capture and does not give check: the question is about the
 *      exchange, not about a tactic.
 *
 * At most INF.perGame (3) positions of one game are stored, at least INF.apart (12) half-moves apart.
 *
 * Nothing is said about WHY: the app shows both lines with the engine's count, and what the exchange changes on the
 * board. Ratings are given by rule (2000 for every position) and were not measured on players.
 *
 *   npx tsx scripts/add-inferior-practice.ts --mine --odds --seed 3 --games 150 --out /tmp/inf/s3.json   (one process per seed)
 *   npx tsx scripts/add-inferior-practice.ts --merge /tmp/inf/s*.json   (adds to what is stored; --fresh starts from nothing)
 *   npx tsx scripts/add-inferior-practice.ts --check                    (replays every stored position; rules only)
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { Chess, type Move } from 'chess.js';
import { enPrise, material } from '../src/chess/insight';
import { createNodeEngine } from '../src/engine/node';
import { scoreFor, type UciEngine } from '../src/engine/uci';
import { OPENINGS, rng } from './add-deep-practice';

export const INF = { fromMove: 10, maxPieces: 8, depth: 16, minWorse: -70, maxWorse: -400, minTrade: 70, minKeep: 100, maxMargin: 350, perGame: 3, apart: 12, rating: 2000 };
export const INF_THEME = 'worse-trade';
export interface InferiorItem {
  id: string; fen: string; /** the exchange */ trade: string; /** the best move that is not the exchange */ keep: string; verdict: 'trade' | 'keep';
  /** the mover's score after each choice at depth 16, in centipawns */ scoreTrade: number; scoreKeep: number; lineTrade: string[]; lineKeep: string[];
  /** material balance from the mover's side, in points */ diff: number; piece: 'q' | 'r' | 'm';
  themes: string[]; rating: number; plies: number; source: 'generated'; kind: 'wtrade'; game?: string;
}
type Found = Omit<InferiorItem, 'id'>;

const OUT = new URL('../src/content/data/inferior.generated.json', import.meta.url).pathname;
const VAL: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const uci = (m: { from: string; to: string; promotion?: string }) => m.from + m.to + (m.promotion ?? '');
const play = (c: Chess, u: string) => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
const moveNo = (fen: string) => Number(fen.split(' ')[5]);
const cap = (cp: number) => Math.max(-1500, Math.min(1500, Math.round(cp)));

/** captures that exchange a piece for one of the same value, where the opponent can take back on the same square */
export function equalTrades(fen: string): Move[] {
  const c = new Chess(fen); const out: Move[] = [];
  for (const m of c.moves({ verbose: true })) {
    if (!m.captured || m.piece === 'p' || m.piece === 'k' || m.promotion || VAL[m.piece] !== VAL[m.captured]) continue;
    const after = new Chess(fen); after.move({ from: m.from, to: m.to });
    if (after.moves({ verbose: true }).some((r) => r.to === m.to && r.captured)) out.push(m);
  }
  return out;
}
/** rules 1 and 2, which need no engine: the one exchange on offer, or null */
export function theExchange(fen: string): Move | null {
  const c = new Chess(fen);
  if (moveNo(fen) < INF.fromMove || c.isGameOver() || c.inCheck()) return null;
  if (fen.split(' ')[0].replace(/[^nbrqNBRQ]/g, '').length > INF.maxPieces) return null;
  if (enPrise(c, 'w').some((x) => x.type !== 'p') || enPrise(c, 'b').some((x) => x.type !== 'p')) return null;
  const t = equalTrades(fen);
  return t.length === 1 ? t[0] : null;
}
/** a move that neither takes nor checks */
export function quiet(fen: string, u: string): boolean {
  const c = new Chess(fen); const m = c.moves({ verbose: true }).find((x) => uci(x) === u);
  if (!m || m.captured) return false;
  c.move({ from: m.from, to: m.to, promotion: m.promotion });
  return !c.inCheck();
}
const verdictOf = (T: number, K: number): 'trade' | 'keep' | null => (T - K >= INF.minTrade ? 'trade' : K - T >= INF.minKeep ? 'keep' : null);
const inBand = (T: number, K: number) => Math.max(T, K) <= INF.minWorse && Math.max(T, K) >= INF.maxWorse && Math.abs(T - K) <= INF.maxMargin;

async function examine(e: UciEngine, fen: string, stats: Record<string, number>): Promise<Found | null> {
  const bump = (k: string) => { stats[k] = (stats[k] ?? 0) + 1; };
  const tr = theExchange(fen); if (!tr) return null;
  bump('one-exchange');
  const c = new Chess(fen); const stm = c.turn(); const t = uci(tr);
  const others = c.moves({ verbose: true }).map(uci).filter((u) => u !== t);
  if (!others.length) return null;
  // a quick look first
  const q = await e.analyze(fen, { depth: 11, multipv: 2 });
  if (!q.lines[0]) return null;
  const top = cap(scoreFor(q.lines[0], stm));
  if (top > INF.minWorse + 50 || top < INF.maxWorse - 60) { bump('xStanding'); return null; }
  const qt = q.lines.find((l) => l.pv[0] === t) ?? (await e.analyze(fen, { depth: 11, multipv: 1, searchmoves: [t] })).lines[0];
  const qk = q.lines.find((l) => l.pv[0] !== t) ?? (await e.analyze(fen, { depth: 11, multipv: 1, searchmoves: others })).lines[0];
  if (!qt || !qk) return null;
  const T0 = cap(scoreFor(qt, stm)), K0 = cap(scoreFor(qk, stm));
  if (Math.abs(T0 - K0) < 45 || Math.abs(T0 - K0) > INF.maxMargin + 80) { bump('xClose'); return null; }
  // at the full depth
  const lt = (await e.analyze(fen, { depth: INF.depth, multipv: 1, searchmoves: [t] })).lines[0];
  const lk = (await e.analyze(fen, { depth: INF.depth, multipv: 1, searchmoves: others })).lines[0];
  if (!lt || !lk) return null;
  const T = cap(scoreFor(lt, stm)), K = cap(scoreFor(lk, stm));
  const verdict = verdictOf(T, K);
  if (!verdict) { bump('xMargin'); return null; }
  if (!inBand(T, K)) { bump('xBand'); return null; }
  if (verdict === 'keep' && !quiet(fen, lk.pv[0])) { bump('xTactic'); return null; }
  const mat = material(c); const diff = stm === 'w' ? mat.diff : -mat.diff;
  bump(`kept-${verdict}`);
  return { fen, trade: t, keep: lk.pv[0], verdict, scoreTrade: T, scoreKeep: K, lineTrade: lt.pv.slice(0, 7), lineKeep: lk.pv.slice(0, 7), diff, piece: tr.piece === 'q' ? 'q' : tr.piece === 'r' ? 'r' : 'm',
    themes: [INF_THEME], rating: INF.rating, plies: 0, source: 'generated', kind: 'wtrade' };
}

async function mine(seed: number, games: number, out: string, odds: boolean) {
  const rand = rng(seed * 6007 + 29);
  const e = createNodeEngine(); await e.init();
  const found: Found[] = []; const stats: Record<string, number> = {}; const t0 = Date.now();
  for (let g = 0; g < games; g++) {
    let c = new Chess();
    for (const san of OPENINGS[Math.floor(rand() * OPENINGS.length)].replace(/\d+\./g, ' ').trim().split(/\s+/)) c.move(san);
    if (odds) {
      // one side starts a pawn short: a pawn that has not moved is taken off the board after the opening moves
      const col = rand() < 0.5 ? 'w' : 'b';
      const home = c.board().flat().filter((x) => x && x.color === col && x.type === 'p' && x.square[1] === (col === 'w' ? '2' : '7')).map((x) => x!.square);
      const d = new Chess(c.fen()); d.remove(home[Math.floor(rand() * home.length)]);
      try { const t = new Chess(d.fen()); if (!t.inCheck() && !t.isGameOver()) c = t; } catch { /* keep the level game */ }
    }
    // steadier players than the other searches use, so that more games reach an ending
    const style = { w: { depth: [6, 8, 10][Math.floor(rand() * 3)], temp: [30, 60, 90][Math.floor(rand() * 3)] }, b: { depth: [6, 8, 10][Math.floor(rand() * 3)], temp: [30, 60, 90][Math.floor(rand() * 3)] } };
    const fens: string[] = [];
    while (!c.isGameOver() && c.history().length < 140) {
      const stm = c.turn(); const st = style[stm]; const fen = c.fen();
      fens.push(fen);
      e.newGame();
      const a = await e.analyze(fen, { depth: st.depth, multipv: 5 });
      if (!a.lines.length) break;
      const top = scoreFor(a.lines[0], stm);
      if (Math.abs(top) > 700 && moveNo(fen) > 20) break;
      const weights = a.lines.map((l) => Math.exp((scoreFor(l, stm) - top) / st.temp));
      let pick = a.lines[0]; let x = rand() * weights.reduce((s, w) => s + w, 0);
      for (let i = 0; i < weights.length; i++) { x -= weights[i]; if (x <= 0) { pick = a.lines[i]; break; } }
      play(c, pick.pv[0]);
    }
    let inGame = 0, last = -99;
    for (let i = 0; i < fens.length && inGame < INF.perGame; i++) {
      if (i - last < INF.apart) continue;
      const it = await examine(e, fens[i], stats);
      if (it) { found.push({ ...it, plies: i, game: `${seed}${odds ? 'p' : ''}-${g + 1}` }); inGame++; last = i; }
    }
    if (inGame) writeFileSync(out, JSON.stringify(found));
    if ((g + 1) % 5 === 0) console.log(`[seed ${seed}] game ${g + 1}/${games}: ${found.length} kept (${Object.entries(stats).map(([k, v]) => `${k} ${v}`).join(', ')}), ${Math.round((Date.now() - t0) / 1000)}s`);
  }
  writeFileSync(out, JSON.stringify(found));
  console.log(`seed ${seed}: ${found.length} positions from ${games} games`);
  process.exit(0);
}

const NOTE = 'Positions for the drill “Worse: exchange or keep?” (b6-m3), found by scripts/add-inferior-practice.ts in new games the engine played against itself; in most of those games one side started a pawn short. In each, no more than eight pieces besides kings and pawns are left, the side to move is between 0.7 and 4.0 pawns worse on the engine’s count at depth 16, exactly one equal exchange is on offer, nothing can simply be taken, and either the exchange is 0.7 of a pawn or more better than every other move or the best other move, a quiet one, is a pawn or more better than the exchange. Ratings are given by rule, not measured. Not hand-reviewed.';
function merge(files: string[], fresh: boolean) {
  const stored: Found[] = !fresh && existsSync(OUT) ? (JSON.parse(readFileSync(OUT, 'utf8')) as { items: InferiorItem[] }).items.map(({ id: _id, ...rest }) => rest) : [];
  const every = [...stored, ...files.flatMap((f) => JSON.parse(readFileSync(f, 'utf8')) as Found[])];
  console.log(`${stored.length} positions already stored, ${every.length - stored.length} in the files given`);
  const keyOf = (fen: string) => fen.split(' ').slice(0, 4).join(' ');
  const seen = new Set<string>(); const items: InferiorItem[] = [];
  for (const it of every.sort((a, b) => (a.fen < b.fen ? -1 : 1))) {
    const key = keyOf(it.fen);
    if (seen.has(key)) continue; seen.add(key);
    items.push({ id: `wt-${items.length + 1}`, ...it });
  }
  writeFileSync(OUT, JSON.stringify({ note: NOTE, items }, null, 0) + '\n');
  const n = (f: (x: InferiorItem) => boolean) => items.filter(f).length;
  console.log(`${items.length} positions stored: exchange ${n((x) => x.verdict === 'trade')}, keep ${n((x) => x.verdict === 'keep')}; behind in material ${n((x) => x.diff < 0)} (keep right in ${n((x) => x.diff < 0 && x.verdict === 'keep')}), level or ahead in material ${n((x) => x.diff >= 0)} (keep right in ${n((x) => x.diff >= 0 && x.verdict === 'keep')})`);
}

/** rules that can be checked without the engine */
export function checkInferior(it: InferiorItem): string[] {
  const errs: string[] = [];
  const tr = theExchange(it.fen);
  if (!tr) return [`${it.id}: no single equal exchange in a quiet position`];
  if (uci(tr) !== it.trade) errs.push(`${it.id}: the stored exchange is not the one on offer`);
  const legal = new Chess(it.fen).moves({ verbose: true }).map(uci);
  if (!legal.includes(it.keep) || it.keep === it.trade) errs.push(`${it.id}: the other move is illegal or is the exchange`);
  for (const [first, line] of [[it.trade, it.lineTrade], [it.keep, it.lineKeep]] as const) {
    if (line[0] !== first) errs.push(`${it.id}: a line does not start with its move`);
    try { const c = new Chess(it.fen); for (const u of line) play(c, u); } catch { errs.push(`${it.id}: an illegal move in a line`); }
  }
  if (verdictOf(it.scoreTrade, it.scoreKeep) !== it.verdict) errs.push(`${it.id}: the verdict does not follow from the scores`);
  if (!inBand(it.scoreTrade, it.scoreKeep)) errs.push(`${it.id}: outside the thresholds`);
  if (it.verdict === 'keep' && !quiet(it.fen, it.keep)) errs.push(`${it.id}: the other move takes or checks`);
  const c = new Chess(it.fen); const mat = material(c);
  if (it.diff !== (c.turn() === 'w' ? mat.diff : -mat.diff)) errs.push(`${it.id}: wrong material balance`);
  if ((tr.piece === 'q' ? 'q' : tr.piece === 'r' ? 'r' : 'm') !== it.piece) errs.push(`${it.id}: wrong piece`);
  if (it.themes[0] !== INF_THEME || it.kind !== 'wtrade' || it.rating !== INF.rating || it.source !== 'generated') errs.push(`${it.id}: wrong labels`);
  return errs;
}
function check() {
  const { items } = JSON.parse(readFileSync(OUT, 'utf8')) as { items: InferiorItem[] };
  const errs = items.flatMap(checkInferior);
  for (const e of errs) console.log('ERROR', e);
  console.log(`${items.length} positions checked, ${errs.length} errors`);
  process.exit(errs.length ? 1 : 0);
}

const args = process.argv.slice(2);
if (process.argv[1]?.endsWith('add-inferior-practice.ts')) {
  const opt = (k: string, d: string) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
  if (args[0] === '--mine') void mine(Number(opt('--seed', '1')), Number(opt('--games', '40')), opt('--out', '/tmp/inf.json'), args.includes('--odds'));
  else if (args[0] === '--merge') merge(args.slice(1).filter((a) => a !== '--fresh'), args.includes('--fresh'));
  else if (args[0] === '--check') check();
  else console.log('usage: --mine --seed n --games g --out file | --merge [--fresh] files | --check');
}

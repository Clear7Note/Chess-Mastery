/**
 * Practice positions for the first chapter of the 2000–2200 stage (b6-m1): deep calculation.
 *
 * New games are played between two fallible players (shallow Stockfish searches with a noisy choice of move, as in
 * scripts/gen-practice.ts, but stronger), and every position from move 12 on is looked at. A position is kept when
 *
 *   1. the mover is not in check and has at least DEEP.minLegal legal moves;
 *   2. ONE MOVE: at depth DEEP.depth (18) the first choice is worth at least DEEP.minBest (1.5 pawns) to the mover,
 *      the second choice is at least DEEP.minGap (1.5 pawns) behind it and worth no more than DEEP.maxSecond (1.2
 *      pawns); and at depth DEEP.confirm (20) the first choice is the same move, with the same gap;
 *   3. A LINE: after the engine's best reply each time, the mover again has only one good move (1.5 pawns ahead of
 *      the next at depth 16), for at least DEEP.minSolverMoves (3) moves of the mover in all. The stored solution is
 *      that line, up to DEEP.maxSolverMoves (5) moves of the mover;
 *   4. NOTHING WON EARLY: after the opponent's first reply and after his second, the mover has no more material
 *      than at the start. Whatever the line wins, it wins at the mover's third move or later. (Material is counted
 *      when the mover is to move. A pawn taken on the second move and answered by a capture elsewhere passes this
 *      rule, if the mover is not ahead when his third move comes);
 *   5. NOT A PLAIN FORCING LINE: the first move is neither a capture nor a check, or the line gives up material (the
 *      mover has less after his own second move than at the start), or the line has four or more moves of the mover.
 *      A line of three moves that begins with a check or an even capture is left to the earlier stages.
 *
 * When two kept positions come from the same line (one is reached by the first two moves of the other's solution),
 * only the earlier one is stored. So every position asks for at least five half-moves of calculation before anything shows on the board, with one
 * right move at each of the mover's turns. Also recorded, and not required: the depths among 8, 10 and 12 at which
 * the engine, stopped there with an empty memory, chooses another first move (`missed`). "Depth" is the engine's own
 * count of its search, which looks further along forcing lines, so this is not a count of half-moves.
 *
 * WHICH FIRST (the second drill of the module, kind `first`), from the same games. A position is kept when
 *
 *   a. the mover is not in check, has at least DEEP.minLegal legal moves, and the game is not decided: after the
 *      first choice the mover stands between FIRST.minBest (half a pawn worse) and FIRST.maxBest (three pawns better);
 *   b. at depth FIRST.depth (16) the first choice A is neither a capture nor a check, and in the engine's line after
 *      it the mover's next move B is neither a capture nor a check either, and B is legal in the position itself;
 *   c. B played at once is between FIRST.minGap (0.7) and FIRST.maxGap (3 pawns) worse than A, at depth 16 if it is
 *      among the four best moves and otherwise searched by itself at depth 15;
 *   d. at depth FIRST.confirm (18) A is still the first choice, and still at least 0.7 ahead of B searched by
 *      itself at depth 17;
 *   e. the opponent's best reply to B is not a capture. Where B simply leaves something to be taken, the order is
 *      not a subtlety, and such positions are left out.
 *
 * So both moves belong to what the engine wants to do, and only the order differs. The app names the two moves and
 * asks which comes first. At most FIRST.perGame (2) positions of one game are stored, at least FIRST.apart (8)
 * half-moves apart, and at most DEEP.perGame (3) deep positions of one game.
 *
 * The rating is given by rule and was not measured on players: 2000, plus 50 if the first move is neither a capture
 * nor a check, 50 if the line gives up material (rule 5), 50 if the line has four or more moves of the mover, and 25 if the engine
 * stopped at depth 10 chooses another move. Nothing is said about WHY the move works: the app shows the line, the
 * second choice and the two scores.
 *
 *   npx tsx scripts/add-deep-practice.ts --mine --seed 1 --games 60 --out /tmp/deep/s1.json   (one process per seed;
 *                                                    add --only deep or --only first to look for one kind)
 *   npx tsx scripts/add-deep-practice.ts --merge /tmp/deep/s*.json   (adds to what is stored; --fresh starts from nothing)
 *   npx tsx scripts/add-deep-practice.ts --check            (replays every stored position; rules only)
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { createNodeEngine } from '../src/engine/node';
import { scoreFor, type UciEngine } from '../src/engine/uci';

export const DEEP = { perGame: 3, fromMove: 12, minLegal: 8, depth: 18, confirm: 20, walk: 16, minBest: 150, minGap: 150, maxSecond: 120, minSolverMoves: 3, maxSolverMoves: 5, shallow: [8, 10, 12] };
export const DEEP_THEME = 'deep';
export interface DeepItem {
  id: string; fen: string; solution: string[]; themes: string[]; rating: number; plies: number; source: 'generated'; kind: 'deep';
  /** the engine's line at depth 18 and the mover's score after the first move, capped at 15 pawns */ line: string[]; score: number;
  /** the second choice at depth 18, the line after it, its score and the difference */ alt: string; altLine: string[]; altScore: number; gap: number;
  /** the depths of DEEP.shallow at which the engine, stopped there, chose another first move */ missed: number[];
  /** the game it comes from (seed and number) */ game?: string;
  /** the first move is neither a capture nor a check */ quiet: boolean; /** the mover has less material after his own second move than at the start */ sacrifice: boolean;
}

export const FIRST = { perGame: 2, apart: 8, depth: 16, confirm: 18, minBest: -50, maxBest: 300, minGap: 70, maxGap: 300 };
export const FIRST_THEME = 'first-move';
export interface FirstItem {
  id: string; fen: string; solution: string[]; themes: string[]; rating: number; plies: number; source: 'generated'; kind: 'first';
  /** the engine's line after the right first move, in which the other move follows, and the mover's score */ line: string[]; score: number;
  /** the other move, the line after it when it is played first, its score and the difference */ alt: string; altLine: string[]; altScore: number; gap: number;
  /** the game it comes from (seed and number) */ game?: string;
}

const OUT = new URL('../src/content/data/deep.generated.json', import.meta.url).pathname;
export const OPENINGS = [
  '1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5', '1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.Ba4 Nf6', '1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4', '1.e4 e5 2.Nf3 Nf6', '1.e4 e5 2.Nc3 Nf6',
  '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3', '1.e4 c5 2.Nf3 Nc6 3.d4 cxd4 4.Nxd4', '1.e4 c5 2.Nf3 e6 3.d4 cxd4 4.Nxd4', '1.e4 c5 2.c3 d5', '1.e4 c5 2.Nc3 Nc6',
  '1.e4 e6 2.d4 d5 3.Nc3', '1.e4 e6 2.d4 d5 3.e5 c5', '1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4', '1.e4 c6 2.d4 d5 3.e5', '1.e4 d6 2.d4 Nf6 3.Nc3 g6', '1.e4 Nf6 2.e5 Nd5',
  '1.d4 d5 2.c4 e6 3.Nc3 Nf6', '1.d4 d5 2.c4 c6 3.Nf3 Nf6', '1.d4 d5 2.c4 dxc4', '1.d4 Nf6 2.c4 g6 3.Nc3 Bg7 4.e4 d6', '1.d4 Nf6 2.c4 g6 3.Nc3 d5',
  '1.d4 Nf6 2.c4 e6 3.Nc3 Bb4', '1.d4 Nf6 2.c4 e6 3.Nf3 b6', '1.d4 Nf6 2.c4 c5 3.d5 e6', '1.d4 f5', '1.c4 e5 2.Nc3 Nf6', '1.c4 c5 2.Nf3 Nf6', '1.Nf3 d5 2.g3 Nf6',
];
const VAL: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const uci = (m: { from: string; to: string; promotion?: string }) => m.from + m.to + (m.promotion ?? '');
const play = (c: Chess, u: string) => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
const moveNo = (fen: string) => Number(fen.split(' ')[5]);
const cap = (cp: number) => Math.max(-1500, Math.min(1500, Math.round(cp)));
export function rng(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** the engine's first choice when stopped at each of the given depths, with an empty memory before each search */
async function firstChoices(e: UciEngine, fen: string, depths: number[]): Promise<Record<number, string>> {
  const out: Record<number, string> = {};
  for (const d of depths) { e.newGame(); const a = await e.analyze(fen, { depth: d, multipv: 1 }); out[d] = a.lines[0]?.pv[0] ?? ''; }
  return out;
}

const material = (c: Chess) => c.board().flat().reduce((s, p) => s + (p ? (p.color === 'w' ? 1 : -1) * VAL[p.type] : 0), 0);
/** the mover's material, relative to the start, after each reply of the opponent in the line (and at its end) */
export function balances(fen: string, line: string[]): number[] {
  const c = new Chess(fen); const sign = c.turn() === 'w' ? 1 : -1; const m0 = material(c) * sign; const out: number[] = [];
  for (let i = 0; i < line.length; i++) { play(c, line[i]); if (i % 2 === 1 || i === line.length - 1) out.push(material(c) * sign - m0); }
  return out;
}
/**
 * A sacrifice: the mover is behind in material after his own second move. Counting after the opponent's first reply
 * is not enough, because then every exchange that the opponent's capture begins ("rook to e4, rook takes rook, knight
 * takes rook") would count as material given up.
 */
export function gaveUp(fen: string, line: string[]): boolean {
  const c = new Chess(fen); const sign = c.turn() === 'w' ? 1 : -1; const m0 = material(c) * sign;
  for (const u of line.slice(0, 3)) play(c, u);
  return material(c) * sign - m0 < 0;
}
/** rule 5: the first move is quiet or a sacrifice, or the line is four moves long */
export const notPlain = (it: Pick<DeepItem, 'solution' | 'quiet' | 'sacrifice'>) => it.quiet || it.sacrifice || it.solution.length >= 7;
export function ratingOf(it: Pick<DeepItem, 'solution' | 'missed' | 'quiet' | 'sacrifice'>): number {
  return 2000 + (it.quiet ? 50 : 0) + (it.sacrifice ? 50 : 0) + (it.solution.length >= 7 ? 50 : 0) + (it.missed.includes(10) ? 25 : 0);
}

/** rules 1 to 4 and the solution line; null when the position does not qualify */
async function examine(e: UciEngine, fen: string, quick: { lines: { cp?: number; mate?: number }[] }, stats: Record<string, number>): Promise<Omit<DeepItem, 'id'> | null> {
  const c = new Chess(fen); const side = c.turn();
  if (c.inCheck() || c.moves().length < DEEP.minLegal) return null;
  const one = (a: { lines: { cp?: number; mate?: number }[] }) => { if (a.lines.length < 2) return false; const b = scoreFor(a.lines[0], side), s = scoreFor(a.lines[1], side); return b >= DEEP.minBest && b - s >= DEEP.minGap && s <= DEEP.maxSecond; };
  // a quick look first: most positions have no move that stands out
  if (quick.lines.length < 2 || scoreFor(quick.lines[0], side) < 100 || scoreFor(quick.lines[0], side) - scoreFor(quick.lines[1], side) < 100) return null;
  stats.quick = (stats.quick ?? 0) + 1;
  const mid = await e.analyze(fen, { depth: DEEP.walk, multipv: 2 });
  if (!one(mid)) return null;
  stats.one = (stats.one ?? 0) + 1;
  // the line: the first move, then every further move of the mover that is again the only good one
  const solution = [mid.lines[0].pv[0]]; const w = new Chess(fen); play(w, solution[0]);
  while (solution.length < DEEP.maxSolverMoves * 2 - 1 && !w.isGameOver()) {
    const r = await e.analyze(w.fen(), { depth: 14, multipv: 1 }); if (!r.lines[0]) break;
    const reply = r.lines[0].pv[0]; const x = new Chess(w.fen()); play(x, reply);
    if (x.isGameOver()) break;
    const n = await e.analyze(x.fen(), { depth: DEEP.walk, multipv: 2 }); if (!n.lines[0]) break;
    const nb = scoreFor(n.lines[0], side), ns = n.lines[1] ? scoreFor(n.lines[1], side) : -100000;
    if (nb - ns < (nb > 50000 ? 5000 : DEEP.minGap) && !(n.lines[0].mate !== undefined && n.lines[1]?.mate === undefined && ns < 600)) break;
    solution.push(reply, n.lines[0].pv[0]); play(w, reply); play(w, n.lines[0].pv[0]);
  }
  if (solution.length < DEEP.minSolverMoves * 2 - 1) return null;
  stats.line = (stats.line ?? 0) + 1;
  const bal = balances(fen, solution);
  if (bal[0] > 0 || bal[1] > 0) return null;
  const sacrifice = gaveUp(fen, solution);
  stats.late = (stats.late ?? 0) + 1;
  const deep = await e.analyze(fen, { depth: DEEP.depth, multipv: 2 });
  if (!one(deep) || deep.lines[0].pv[0] !== solution[0]) return null;
  const conf = await e.analyze(fen, { depth: DEEP.confirm, multipv: 2 });
  if (conf.lines[0]?.pv[0] !== solution[0] || conf.lines.length < 2 || scoreFor(conf.lines[0], side) < DEEP.minBest || scoreFor(conf.lines[0], side) - scoreFor(conf.lines[1], side) < DEEP.minGap) return null;
  stats.confirmed = (stats.confirmed ?? 0) + 1;
  const best = deep.lines[0], second = deep.lines[1];
  const first = await firstChoices(e, fen, DEEP.shallow);
  const missed = DEEP.shallow.filter((k) => first[k] !== solution[0]);
  const f = new Chess(fen).moves({ verbose: true }).find((m) => uci(m) === solution[0])!;
  const quiet = !f.captured && !f.san.includes('+') && !f.san.includes('#');
  if (!notPlain({ solution, quiet, sacrifice })) return null;
  const it = { fen, solution, themes: [DEEP_THEME], rating: 0, plies: moveNo(fen) * 2, source: 'generated' as const, kind: 'deep' as const, line: best.pv.slice(0, 10), score: cap(scoreFor(best, side)),
    alt: second.pv[0], altLine: second.pv.slice(1, 7), altScore: cap(scoreFor(second, side)), gap: cap(scoreFor(best, side)) - cap(scoreFor(second, side)), missed, quiet, sacrifice };
  return { ...it, rating: ratingOf(it) };
}

const isQuiet = (fen: string, u: string) => { const m = new Chess(fen).moves({ verbose: true }).find((x) => uci(x) === u); return !!m && !m.captured && !m.san.includes('+') && !m.san.includes('#'); };
/** the mover's score after one move, searched by itself */
async function alone(e: UciEngine, fen: string, u: string, depth: number): Promise<{ cp: number; pv: string[] } | null> {
  const d = new Chess(fen); const side = d.turn(); play(d, u);
  if (d.isGameOver()) return null;
  const r = await e.analyze(d.fen(), { depth, multipv: 1 }); if (!r.lines[0]) return null;
  return { cp: -scoreFor(r.lines[0], side === 'w' ? 'b' : 'w'), pv: r.lines[0].pv };
}

/** rules a to d of the "which first" drill; null when the position does not qualify */
async function examineFirst(e: UciEngine, fen: string, quick: { lines: { pv: string[]; cp?: number; mate?: number }[] }, stats: Record<string, number>): Promise<Omit<FirstItem, 'id'> | null> {
  const c = new Chess(fen); const side = c.turn();
  if (c.inCheck() || c.moves().length < DEEP.minLegal || !quick.lines[0]) return null;
  // a quick look first: the first choice and its follow-up must both be quiet, and the follow-up legal now
  const q = quick.lines[0]; const legal = new Set(c.moves({ verbose: true }).map(uci));
  if (q.pv.length < 3 || !isQuiet(fen, q.pv[0]) || q.pv[2] === q.pv[0] || !legal.has(q.pv[2]) || !isQuiet(fen, q.pv[2])) return null;
  if (quick.lines.slice(1).some((l) => l.pv[0] === q.pv[2] && scoreFor(q, side) - scoreFor(l, side) < 40)) return null;
  stats.pair = (stats.pair ?? 0) + 1;
  const a = await e.analyze(fen, { depth: FIRST.depth, multipv: 4 });
  const best = a.lines[0]; if (!best || best.pv.length < 3) return null;
  const A = best.pv[0], B = best.pv[2]; const sb = scoreFor(best, side);
  if (sb < FIRST.minBest || sb > FIRST.maxBest || !isQuiet(fen, A) || B === A || !legal.has(B) || !isQuiet(fen, B)) return null;
  // the follow-up must be quiet in the position where it is played, too
  const w = new Chess(fen); play(w, A); play(w, best.pv[1]);
  if (!isQuiet(w.fen(), B)) return null;
  const inTop = a.lines.find((l) => l.pv[0] === B);
  const other = inTop ? { cp: scoreFor(inTop, side), pv: inTop.pv.slice(1) } : await alone(e, fen, B, FIRST.depth - 1);
  if (!other || !other.pv[0] || sb - other.cp < FIRST.minGap || sb - other.cp > FIRST.maxGap) return null;
  // rule e: the wrong order is not punished by a capture
  { const d = new Chess(fen); play(d, B); if (d.moves({ verbose: true }).find((m) => uci(m) === other.pv[0])?.captured) return null; }
  stats.order = (stats.order ?? 0) + 1;
  const conf = await e.analyze(fen, { depth: FIRST.confirm, multipv: 1 });
  if (conf.lines[0]?.pv[0] !== A) return null;
  const again = await alone(e, fen, B, FIRST.confirm - 1);
  if (!again || scoreFor(conf.lines[0], side) - again.cp < FIRST.minGap) return null;
  stats.first = (stats.first ?? 0) + 1;
  return { fen, solution: [A], themes: [FIRST_THEME], rating: 2050, plies: moveNo(fen) * 2, source: 'generated', kind: 'first', line: best.pv.slice(0, 8), score: cap(sb),
    alt: B, altLine: other.pv.slice(0, 6), altScore: cap(other.cp), gap: cap(sb) - cap(other.cp) };
}

async function mine(seed: number, games: number, out: string, only: string) {
  const rand = rng(seed * 7919 + 13);
  const e = createNodeEngine(); await e.init();
  const found: (Omit<DeepItem, 'id'> | Omit<FirstItem, 'id'>)[] = []; const seen = new Set<string>(); const stats: Record<string, number> = {};
  const t0 = Date.now(); let scanned = 0;
  for (let g = 0; g < games; g++) {
    const c = new Chess();
    for (const san of OPENINGS[Math.floor(rand() * OPENINGS.length)].replace(/\d+\./g, ' ').trim().split(/\s+/)) c.move(san);
    const style = { w: { depth: [3, 5, 7][Math.floor(rand() * 3)], temp: [40, 80, 120][Math.floor(rand() * 3)] }, b: { depth: [3, 5, 7][Math.floor(rand() * 3)], temp: [40, 80, 120][Math.floor(rand() * 3)] } };
    while (!c.isGameOver() && c.history().length < 120) {
      const stm = c.turn(); const st = style[stm]; const fen = c.fen();
      const key = fen.split(' ').slice(0, 4).join(' ');
      if (moveNo(fen) >= DEEP.fromMove && !seen.has(key)) {
        seen.add(key); scanned++;
        const quick = await e.analyze(fen, { depth: 12, multipv: 3 });
        const it = only === 'first' ? null : await examine(e, fen, quick, stats);
        const fi = it || only === 'deep' ? null : await examineFirst(e, fen, quick, stats);
        if (it) found.push({ ...it, game: `${seed}-${g + 1}` });
        if (fi) found.push({ ...fi, game: `${seed}-${g + 1}` });
        if (it || fi) writeFileSync(out, JSON.stringify(found));
      }
      e.newGame();
      const a = await e.analyze(fen, { depth: st.depth, multipv: 5 });
      if (!a.lines.length) break;
      const top = scoreFor(a.lines[0], stm);
      // a game that is decided is not worth playing on
      if (Math.abs(top) > 900 && moveNo(fen) > 20) break;
      const weights = a.lines.map((l) => Math.exp((scoreFor(l, stm) - top) / st.temp));
      let pick = a.lines[0]; let x = rand() * weights.reduce((s, w) => s + w, 0);
      for (let i = 0; i < weights.length; i++) { x -= weights[i]; if (x <= 0) { pick = a.lines[i]; break; } }
      let u = pick.pv[0];
      if (rand() < 0.01) { const legal = c.moves({ verbose: true }); u = uci(legal[Math.floor(rand() * legal.length)]); }
      play(c, u);
    }
    if ((g + 1) % 5 === 0) console.log(`[seed ${seed}] game ${g + 1}/${games}: ${found.filter((x) => x.kind === 'deep').length} deep and ${found.filter((x) => x.kind === 'first').length} which-first kept of ${scanned} positions (deep: one move ${stats.one ?? 0}, line ${stats.line ?? 0}, late ${stats.late ?? 0}, confirmed ${stats.confirmed ?? 0}; first: pair ${stats.pair ?? 0}, order ${stats.order ?? 0}, confirmed ${stats.first ?? 0}), ${Math.round((Date.now() - t0) / 1000)}s`);
  }
  writeFileSync(out, JSON.stringify(found));
  console.log(`seed ${seed}: ${found.length} positions from ${games} games`);
  process.exit(0);
}

function merge(files: string[], fresh: boolean) {
  // what is already stored stays in, unless --fresh is given: the part files of earlier runs are not kept in the repository
  const stored = !fresh && existsSync(OUT) ? (() => { const d = JSON.parse(readFileSync(OUT, 'utf8')) as { items: DeepItem[]; first: FirstItem[] }; return [...d.items, ...d.first].map(({ id: _id, ...rest }) => rest); })() : [];
  const every = [...stored, ...files.flatMap((f) => JSON.parse(readFileSync(f, 'utf8')) as (Omit<DeepItem, 'id'> | Omit<FirstItem, 'id'>)[])];
  console.log(`${stored.length} positions already stored, ${every.length - stored.length} in the files given`);
  const all = every.filter((x): x is Omit<DeepItem, 'id'> => x.kind === 'deep');
  const keyOf = (fen: string) => fen.split(' ').slice(0, 4).join(' ');
  const seen = new Set<string>(); const items: DeepItem[] = [];
  // positions that lie on the solution of another kept position
  const later = new Set<string>();
  for (const it of all) { const c = new Chess(it.fen); for (let i = 0; i < it.solution.length - 1; i++) { play(c, it.solution[i]); if (i % 2 === 1) later.add(keyOf(c.fen())); } }
  let plain = 0, chained = 0;
  for (const it of all.sort((a, b) => (a.fen < b.fen ? -1 : 1))) {
    const key = keyOf(it.fen);
    if (seen.has(key)) continue; seen.add(key);
    // the flag is set again here, because its definition changed after the first positions were found
    it.sacrifice = gaveUp(it.fen, it.solution);
    if (!notPlain(it)) { plain++; continue; }
    if (later.has(key)) { chained++; continue; }
    if (it.game && items.filter((x) => x.game === it.game).length >= DEEP.perGame) continue;
    items.push({ id: `dp-${items.length + 1}`, ...it, rating: ratingOf(it) });
  }
  console.log(`left out: ${plain} plain forcing lines, ${chained} positions that lie on the line of another`);
  const note = `Positions for the deep calculation drill (b6-m1), found by scripts/add-deep-practice.ts in new games the engine played against itself. In each, one move stands out at depths ${DEEP.depth} and ${DEEP.confirm}, the mover has one good move at each turn for at least ${DEEP.minSolverMoves} moves, and the mover is not ahead in material before the third. See that file for the rules.`;
  // which first: one position for each, and none that is also a deep position
  const first: FirstItem[] = []; const seenFirst = new Set<string>(items.map((i) => keyOf(i.fen)));
  for (const it of every.filter((x): x is Omit<FirstItem, 'id'> => x.kind === 'first').sort((a, b) => (a.fen < b.fen ? -1 : 1))) {
    const key = keyOf(it.fen);
    if (seenFirst.has(key)) continue; seenFirst.add(key);
    // positions mined before the game was recorded cannot be told apart by game, and are left out
    if (!it.game) continue;
    const same = first.filter((x) => x.game === it.game);
    if (same.length >= FIRST.perGame || same.some((x) => Math.abs(x.plies - it.plies) < FIRST.apart)) continue;
    { const d = new Chess(it.fen); play(d, it.alt); if (d.moves({ verbose: true }).find((m) => uci(m) === it.altLine[0])?.captured) continue; }
    first.push({ id: `fm-${first.length + 1}`, ...it });
  }
  writeFileSync(OUT, JSON.stringify({ note, items, first }, null, 0) + '\n');
  console.log(`${first.length} which-first positions stored`);
  console.log(`${items.length} positions stored of ${all.length} found`);
}

const after = (fen: string, moves: string[]) => { const c = new Chess(fen); for (const u of moves) play(c, u); return c; };
/** rules that can be checked without the engine */
export function checkItem(it: DeepItem): string[] {
  const errs: string[] = [];
  try { after(it.fen, it.solution); after(it.fen, it.line); after(it.fen, [it.alt, ...it.altLine]); } catch { return [`${it.id}: an illegal move in the stored lines`]; }
  const c = new Chess(it.fen);
  if (moveNo(it.fen) < DEEP.fromMove) errs.push(`${it.id}: before move ${DEEP.fromMove}`);
  if (c.inCheck()) errs.push(`${it.id}: the mover is in check`);
  if (c.moves().length < DEEP.minLegal) errs.push(`${it.id}: fewer than ${DEEP.minLegal} legal moves`);
  if (it.solution.length % 2 !== 1 || it.solution.length < DEEP.minSolverMoves * 2 - 1 || it.solution.length > DEEP.maxSolverMoves * 2 - 1) errs.push(`${it.id}: the solution has the wrong length`);
  if (it.line[0] !== it.solution[0]) errs.push(`${it.id}: the engine's line does not start with the solution`);
  if (it.alt === it.solution[0]) errs.push(`${it.id}: the second choice is the solution`);
  if (it.score < DEEP.minBest || it.gap < DEEP.minGap || it.altScore > DEEP.maxSecond || it.gap !== it.score - it.altScore) errs.push(`${it.id}: outside the thresholds of the deep search`);
  const bal = balances(it.fen, it.solution);
  if (bal[0] > 0 || bal[1] > 0) errs.push(`${it.id}: the mover is ahead in material before the third move`);
  if (it.sacrifice !== gaveUp(it.fen, it.solution)) errs.push(`${it.id}: the sacrifice flag does not match the line`);
  const f = c.moves({ verbose: true }).find((m) => uci(m) === it.solution[0])!;
  if (it.quiet !== (!f.captured && !f.san.includes('+') && !f.san.includes('#'))) errs.push(`${it.id}: the quiet flag does not match the first move`);
  if (it.missed.some((d) => !DEEP.shallow.includes(d))) errs.push(`${it.id}: an unknown depth in the list of short searches`);
  if (it.themes[0] !== DEEP_THEME || it.kind !== 'deep' || it.source !== 'generated') errs.push(`${it.id}: wrong labels`);
  if (!notPlain(it)) errs.push(`${it.id}: a plain forcing line of three moves`);
  if (it.rating !== ratingOf(it)) errs.push(`${it.id}: the rating does not follow the rule`);
  return errs;
}

/** the rules of the "which first" drill that can be checked without the engine */
export function checkFirst(it: FirstItem): string[] {
  const errs: string[] = [];
  try { after(it.fen, it.solution); after(it.fen, it.line); after(it.fen, [it.alt, ...it.altLine]); } catch { return [`${it.id}: an illegal move in the stored lines`]; }
  const c = new Chess(it.fen);
  if (moveNo(it.fen) < DEEP.fromMove) errs.push(`${it.id}: before move ${DEEP.fromMove}`);
  if (c.inCheck()) errs.push(`${it.id}: the mover is in check`);
  if (c.moves().length < DEEP.minLegal) errs.push(`${it.id}: fewer than ${DEEP.minLegal} legal moves`);
  if (it.solution.length !== 1 || it.line[0] !== it.solution[0]) errs.push(`${it.id}: the solution is not the first move of the engine's line`);
  if (it.line[2] !== it.alt) errs.push(`${it.id}: the other move is not the mover's next move in the engine's line`);
  if (it.alt === it.solution[0]) errs.push(`${it.id}: the two moves are the same`);
  if (!isQuiet(it.fen, it.solution[0]) || !isQuiet(it.fen, it.alt)) errs.push(`${it.id}: one of the two moves is a capture or a check`);
  if (it.score < FIRST.minBest || it.score > FIRST.maxBest || it.gap < FIRST.minGap || it.gap > FIRST.maxGap || it.gap !== it.score - it.altScore) errs.push(`${it.id}: outside the thresholds`);
  { const d = new Chess(it.fen); play(d, it.alt); if (d.moves({ verbose: true }).find((m) => uci(m) === it.altLine[0])?.captured) errs.push(`${it.id}: the reply to the other move is a capture`); }
  if (it.themes[0] !== FIRST_THEME || it.kind !== 'first' || it.source !== 'generated' || it.rating !== 2050) errs.push(`${it.id}: wrong labels`);
  return errs;
}

function check() {
  const { items, first } = JSON.parse(readFileSync(OUT, 'utf8')) as { items: DeepItem[]; first: FirstItem[] };
  const errs = [...items.flatMap(checkItem), ...first.flatMap(checkFirst)];
  for (const e of errs) console.log('ERROR', e);
  console.log(`${items.length} deep and ${first.length} which-first positions checked, ${errs.length} errors`);
  process.exit(errs.length ? 1 : 0);
}

const args = process.argv.slice(2);
if (process.argv[1]?.endsWith('add-deep-practice.ts')) {
  const opt = (k: string, d: string) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
  if (args[0] === '--mine') void mine(Number(opt('--seed', '1')), Number(opt('--games', '40')), opt('--out', '/tmp/deep.json'), opt('--only', ''));
  else if (args[0] === '--merge') merge(args.slice(1).filter((a) => a !== '--fresh'), args.includes('--fresh'));
  else if (args[0] === '--check') check();
  else console.log('usage: --mine --seed n --games g --out file [--only deep|first] | --merge [--fresh] files | --check');
}

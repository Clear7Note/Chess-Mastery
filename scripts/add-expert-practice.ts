/**
 * Practice positions for the expert calculation and defence module of the 1800–2000 stage (b5-m2).
 *
 * Four of the module's five drills are built here, from positions already in the practice bank (games the engine
 * played against itself). The fifth, "lost anyway", is a filter over the bank's defending positions and needs no
 * search (see expertPool in src/content/practice.ts). Every search is Stockfish at depth 16 on its four best moves;
 * a move outside those four is searched by itself at depth 15.
 *
 *   order    "the same two moves, one order": a combination of the bank (tactics and advanced tactics, rating 1400 or
 *            more) whose second move could also be played at once. The right order is the engine's first choice and
 *            worth at least 2.5 pawns; the other order leaves at most 0.8 and is at least 2.5 pawns worse.
 *   retake   "which piece takes?": one enemy piece or pawn can be taken by two different pieces. The engine's first
 *            choice is one of those captures and the best other capture on that square is 0.8 to 3.5 pawns worse,
 *            although the material is the same after either and does not change in the four moves that follow.
 *   tension  "keep the tension or release it?": a pawn of the mover and an enemy pawn attack each other. KEEP: the
 *            first choice is neither a capture nor a check, and every exchange of pawns (three at most) is 0.7 to 3
 *            pawns worse without losing material. RELEASE: the first choice is the pawn capture, the opponent takes
 *            back, and the best move that leaves the pawns alone is at least 0.7 worse.
 *   swap     "an exchange with a small advantage": material is level, the mover is 0.5 to 1.9 pawns better, and a
 *            piece can be exchanged for one of the same value. KEEP: the first choice is neither a capture nor a
 *            check, and every such exchange (three at most) is at least 0.7 worse without losing material. SWAP: the
 *            first choice is the exchange, the opponent takes back, and the best other move is at least 0.7 worse.
 *
 * Positions before move 12 are left out, so that no drill shows an opening position. In the app the stored move
 * counts as right, and so does any other move that the engine in the browser rates within 0.4 of a pawn of its
 * best (the rule of every practice position). Nothing is said about WHY: the app shows the two lines and the two
 * scores, and the lesson gives the questions to ask.
 *
 *   npx tsx scripts/add-expert-practice.ts --mine --part 0/4 --out /tmp/expert/part-0.json   (one process per part)
 *   npx tsx scripts/add-expert-practice.ts --merge /tmp/expert/part-*.json
 *   npx tsx scripts/add-expert-practice.ts --check            (replays every stored position; rules only)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { createNodeEngine } from '../src/engine/node';
import { scoreFor } from '../src/engine/uci';

export type ExpertSub = 'order' | 'retake' | 'tension-keep' | 'tension-release' | 'swap-keep' | 'swap-make';
export interface ExpertItem {
  id: string; fen: string; solution: string[]; themes: string[]; rating: number; plies: number; source: 'generated'; kind: 'expert';
  sub: ExpertSub; /** the bank position it was found in */ origin: string;
  /** the engine's line starting with the solution and the mover's score after it; the move it is compared with, the line after that move, its score, and the difference */
  line: string[]; score: number; alt: string; altLine: string[]; altScore: number; gap: number;
}
const OUT = 'src/content/data/expert.generated.json';
const BANK = 'src/content/data/practice.generated.json';
export const DEPTH = 16;
export const FROM_MOVE = 12;
export const ORDER = { minRating: 1400, minBest: 250, maxOther: 80, minGap: 250 };
export const RETAKE = { minGap: 80, maxGap: 350, maxAbs: 400 };
export const TENSION = { minGap: 70, maxGap: 300, minBest: -100, maxBest: 250, maxCaptures: 3 };
export const SWAP = { minGap: 70, minBest: 50, maxBest: 190, minOther: -80, maxSwaps: 3 };
export const THEME: Record<ExpertSub, string> = { order: 'expert-order', retake: 'expert-retake', 'tension-keep': 'expert-tension', 'tension-release': 'expert-tension', 'swap-keep': 'expert-swap', 'swap-make': 'expert-swap' };

const VAL: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
export const material = (fen: string) => { let w = 0, b = 0; for (const ch of fen.split(' ')[0]) { const l = ch.toLowerCase(); if (VAL[l]) { if (ch === l) b += VAL[l]; else w += VAL[l]; } } return w - b; };
const play = (c: Chess, u: string) => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
export const after = (fen: string, line: string[], n: number) => { const c = new Chess(fen); for (const u of line.slice(0, n)) play(c, u); return c.fen(); };
const moveNo = (fen: string) => +fen.split(' ')[5];
type Line = { move: string; cp: number; pv: string[] };
type Verbose = ReturnType<Chess['moves']> extends (infer T)[] ? T : never;
const uci = (m: { from: string; to: string; promotion?: string }) => m.from + m.to + (m.promotion ?? '');

/** the captures of the position that the drills are about */
export function shape(fen: string) {
  const c = new Chess(fen);
  const all = c.moves({ verbose: true });
  const caps = all.filter((m) => m.captured && !m.promotion && !m.isEnPassant());
  const bySq = new Map<string, typeof caps>(); for (const m of caps) bySq.set(m.to, [...(bySq.get(m.to) ?? []), m]);
  const double = [...bySq.values()].filter((ms) => ms.length >= 2).map((ms) => ms.map(uci));
  const pxp = caps.filter((m) => m.piece === 'p' && m.captured === 'p').map(uci);
  const swaps = caps.filter((m) => m.piece !== 'p' && VAL[m.piece] === VAL[m.captured!]).map(uci);
  const quiet = (u: string) => { const m = all.find((x) => uci(x) === u || x.from + x.to === u.slice(0, 4)); return !!m && !m.captured && !m.san.includes('+') && !m.san.includes('#'); };
  return { inCheck: c.inCheck(), legal: all.length, double, pxp, swaps, quiet, side: c.turn() };
}

async function mine(part: number, parts: number, out: string) {
  const bank = JSON.parse(readFileSync(BANK, 'utf8'));
  const e = createNodeEngine(); await e.init();
  const found: Omit<ExpertItem, 'id'>[] = [];
  const item = (sub: ExpertSub, origin: string, fen: string, solution: string[], best: Line, alt: Line): Omit<ExpertItem, 'id'> => ({
    fen, solution, themes: [THEME[sub]], rating: 1850, plies: moveNo(fen) * 2, source: 'generated', kind: 'expert', sub, origin,
    line: best.pv.slice(0, 8), score: best.cp, alt: alt.move, altLine: alt.pv.slice(1, 7), altScore: alt.cp, gap: best.cp - alt.cp,
  });
  const alone = async (fen: string, u: string, side: 'w' | 'b'): Promise<Line | null> => {
    const d = new Chess(fen); play(d, u);
    if (d.isGameOver()) return null;
    const r = await e.analyze(d.fen(), { depth: DEPTH - 1, multipv: 1 }); if (!r.lines[0]) return null;
    return { move: u, cp: -scoreFor(r.lines[0], side === 'w' ? 'b' : 'w'), pv: [u, ...r.lines[0].pv] };
  };

  // ---- order: from the bank's combinations ----
  let i = 0;
  for (const set of ['puzzles', 'adv']) for (const p of bank[set] as { id: string; fen: string; solution: string[]; rating: number }[]) {
    if (p.solution.length < 3 || p.rating < ORDER.minRating || moveNo(p.fen) < FROM_MOVE) continue;
    const [m1, , m2] = p.solution;
    const c = new Chess(p.fen); const side = c.turn();
    if (m1 === m2 || !c.moves({ verbose: true }).some((m) => uci(m) === m2)) continue;
    if (i++ % parts !== part) continue;
    const a = await e.analyze(p.fen, { depth: DEPTH, multipv: 2 });
    if (a.lines[0]?.pv[0] !== m1) continue;
    const best: Line = { move: m1, cp: scoreFor(a.lines[0], side), pv: a.lines[0].pv };
    const other = await alone(p.fen, m2, side); if (!other) continue;
    if (best.cp < ORDER.minBest || other.cp > ORDER.maxOther || best.cp - other.cp < ORDER.minGap) continue;
    found.push(item('order', p.id, p.fen, p.solution.slice(0, 3), { ...best, cp: Math.min(best.cp, 1500) }, { ...other, cp: Math.max(other.cp, -1500) }));
  }

  // ---- retake, tension, swap: one search per position ----
  const seen = new Set<string>(); i = 0;
  for (const set of ['judge', 'quiet', 'plans', 'fbreaks', 'breaks', 'trades', 'attack', 'pawnMoves', 'positional']) for (const p of (bank[set] ?? []) as { id: string; fen: string }[]) {
    const key = p.fen.split(' ').slice(0, 4).join(' ');
    if (seen.has(key)) continue; seen.add(key);
    if (moveNo(p.fen) < FROM_MOVE) continue;
    const s = shape(p.fen);
    if (s.inCheck || s.legal < 8 || (!s.double.length && !s.pxp.length && !s.swaps.length)) continue;
    if (i++ % parts !== part) continue;
    const side = s.side; const m0 = material(p.fen);
    const a = await e.analyze(p.fen, { depth: DEPTH, multipv: 4 });
    const lines: Line[] = a.lines.map((l) => ({ move: l.pv[0], cp: scoreFor(l, side), pv: l.pv }));
    if (lines.length < 2) continue;
    const best = lines[0];
    const get = async (u: string) => lines.find((l) => l.move === u) ?? (await alone(p.fen, u, side));
    const mat = (pv: string[], n: number) => (pv.length >= n ? material(after(p.fen, pv, n)) : NaN);
    const takesBack = (pv: string[]) => pv.length >= 5 && pv[1].slice(2, 4) === pv[0].slice(2, 4) && mat(pv, 2) === m0 && mat(pv, 5) === m0;

    // retake
    const sq = s.double.find((ms) => ms.includes(best.move));
    if (sq && Math.abs(best.cp) <= RETAKE.maxAbs && best.pv.length >= 5) {
      const others: Line[] = [];
      for (const u of sq) if (u !== best.move) { const o = await get(u); if (o) others.push(o); }
      const o = others.sort((x, y) => y.cp - x.cp)[0];
      if (o && others.length === sq.length - 1 && o.pv.length >= 5) {
        const gap = best.cp - o.cp; const m1 = mat(best.pv, 1);
        if (gap >= RETAKE.minGap && gap <= RETAKE.maxGap && m1 === mat(o.pv, 1) && mat(best.pv, 5) === m1 && mat(o.pv, 5) === m1) found.push(item('retake', p.id, p.fen, [best.move], best, o));
      }
    }
    // tension
    if (s.pxp.length && s.pxp.length <= TENSION.maxCaptures && best.cp >= TENSION.minBest && best.cp <= TENSION.maxBest) {
      if (s.pxp.includes(best.move)) {
        const keep = lines.find((l) => !s.pxp.includes(l.move));
        if (keep && takesBack(best.pv) && best.cp - keep.cp >= TENSION.minGap) found.push(item('tension-release', p.id, p.fen, [best.move], best, keep));
      } else if (s.quiet(best.move) && mat(best.pv, 5) === m0) {
        const caps: Line[] = [];
        for (const u of s.pxp) { const o = await get(u); if (o) caps.push(o); }
        const ok = caps.length === s.pxp.length && caps.every((o) => { const gap = best.cp - o.cp; return gap >= TENSION.minGap && gap <= TENSION.maxGap && mat(o.pv, 2) === m0 && mat(o.pv, 5) === m0; });
        if (ok) found.push(item('tension-keep', p.id, p.fen, [best.move], best, caps.sort((x, y) => y.cp - x.cp)[0]));
      }
    }
    // swap
    if (m0 === 0 && s.swaps.length && s.swaps.length <= SWAP.maxSwaps && best.cp >= SWAP.minBest && best.cp <= SWAP.maxBest) {
      if (s.swaps.includes(best.move)) {
        const keep = lines.find((l) => !s.swaps.includes(l.move));
        if (keep && takesBack(best.pv) && best.cp - keep.cp >= SWAP.minGap) found.push(item('swap-make', p.id, p.fen, [best.move], best, keep));
      } else if (s.quiet(best.move) && mat(best.pv, 5) === m0) {
        const sw: Line[] = [];
        for (const u of s.swaps) { const o = await get(u); if (o) sw.push(o); }
        const ok = sw.length === s.swaps.length && sw.every((o) => best.cp - o.cp >= SWAP.minGap && o.cp >= SWAP.minOther && takesBack(o.pv));
        if (ok) found.push(item('swap-keep', p.id, p.fen, [best.move], best, sw.sort((x, y) => y.cp - x.cp)[0]));
      }
    }
    if (i % 200 === 0) writeFileSync(out, JSON.stringify(found));
  }
  writeFileSync(out, JSON.stringify(found));
  console.log(`part ${part}/${parts}: ${found.length} positions`);
  process.exit(0);
}

function merge(files: string[]) {
  const all = files.flatMap((f) => JSON.parse(readFileSync(f, 'utf8')) as Omit<ExpertItem, 'id'>[]);
  const seen = new Set<string>(); const count: Record<string, number> = {};
  const prefix: Record<ExpertSub, string> = { order: 'xo', retake: 'xr', 'tension-keep': 'xtk', 'tension-release': 'xtr', 'swap-keep': 'xsk', 'swap-make': 'xsm' };
  const items: ExpertItem[] = [];
  for (const it of all.sort((a, b) => (a.sub + a.origin + a.fen < b.sub + b.origin + b.fen ? -1 : 1))) {
    const key = `${it.sub.split('-')[0]}|${it.fen.split(' ').slice(0, 4).join(' ')}`;
    if (seen.has(key)) continue; seen.add(key);
    count[it.sub] = (count[it.sub] ?? 0) + 1;
    items.push({ id: `${prefix[it.sub]}-${count[it.sub]}`, ...it });
  }
  const note = `Positions for the expert calculation and defence drills (b5-m2), found by scripts/add-expert-practice.ts in the practice bank with Stockfish at depth ${DEPTH}. See that file for the rules of each drill.`;
  writeFileSync(OUT, JSON.stringify({ note, items }, null, 0) + '\n');
  console.log(Object.entries(count).map(([k, v]) => `${k}: ${v}`).join(', '), `· total ${items.length}`);
}

/** rules that can be checked without the engine: every move is legal and the stored moves have the shape the drill promises */
export function checkItem(it: ExpertItem): string[] {
  const errs: string[] = [];
  try {
    after(it.fen, it.solution, it.solution.length); after(it.fen, it.line, it.line.length); after(it.fen, [it.alt, ...it.altLine], 1 + it.altLine.length);
  } catch { return [`${it.id}: an illegal move in the stored lines`]; }
  if (moveNo(it.fen) < FROM_MOVE) errs.push(`${it.id}: before move ${FROM_MOVE}`);
  if (it.line[0] !== it.solution[0]) errs.push(`${it.id}: the engine's line does not start with the solution`);
  if (it.gap !== it.score - it.altScore) errs.push(`${it.id}: gap is not the difference of the two scores`);
  if (it.themes[0] !== THEME[it.sub]) errs.push(`${it.id}: theme does not match the kind of position`);
  const s = shape(it.fen); const m0 = material(it.fen);
  if (s.inCheck) errs.push(`${it.id}: the mover is in check`);
  if (it.sub === 'order') {
    if (it.solution.length !== 3 || it.alt !== it.solution[2]) errs.push(`${it.id}: the other order is not the third move of the solution`);
    if (it.score < ORDER.minBest || it.altScore > ORDER.maxOther || it.gap < ORDER.minGap) errs.push(`${it.id}: outside the order thresholds`);
  } else if (it.sub === 'retake') {
    const sq = s.double.find((ms) => ms.includes(it.solution[0]));
    if (!sq || !sq.includes(it.alt)) errs.push(`${it.id}: the two moves are not captures on one square`);
    if (it.gap < RETAKE.minGap || it.gap > RETAKE.maxGap) errs.push(`${it.id}: outside the retake thresholds`);
    if (material(after(it.fen, it.line, 1)) !== material(after(it.fen, [it.alt], 1))) errs.push(`${it.id}: the two captures do not leave the same material`);
  } else if (it.sub === 'tension-keep' || it.sub === 'tension-release') {
    const cap = it.sub === 'tension-keep' ? it.alt : it.solution[0]; const other = it.sub === 'tension-keep' ? it.solution[0] : it.alt;
    if (!s.pxp.includes(cap)) errs.push(`${it.id}: no pawn takes a pawn`);
    if (s.pxp.includes(other)) errs.push(`${it.id}: both moves are pawn captures`);
    if (it.sub === 'tension-keep' && !s.quiet(other)) errs.push(`${it.id}: the solution is a capture or a check`);
    if (it.gap < TENSION.minGap || it.score < TENSION.minBest || it.score > TENSION.maxBest) errs.push(`${it.id}: outside the tension thresholds`);
  } else {
    const cap = it.sub === 'swap-keep' ? it.alt : it.solution[0]; const other = it.sub === 'swap-keep' ? it.solution[0] : it.alt;
    if (m0 !== 0) errs.push(`${it.id}: material is not level`);
    if (!s.swaps.includes(cap)) errs.push(`${it.id}: no exchange of equal pieces`);
    if (s.swaps.includes(other)) errs.push(`${it.id}: both moves are exchanges`);
    if (it.sub === 'swap-keep' && !s.quiet(other)) errs.push(`${it.id}: the solution is a capture or a check`);
    if (it.gap < SWAP.minGap || it.score < SWAP.minBest || it.score > SWAP.maxBest) errs.push(`${it.id}: outside the swap thresholds`);
  }
  return errs;
}

function check() {
  const { items } = JSON.parse(readFileSync(OUT, 'utf8')) as { items: ExpertItem[] };
  const errs = items.flatMap(checkItem);
  for (const e of errs) console.log('ERROR', e);
  console.log(`${items.length} positions checked, ${errs.length} errors`);
  process.exit(errs.length ? 1 : 0);
}

const args = process.argv.slice(2);
if (process.argv[1]?.endsWith('add-expert-practice.ts')) {
  if (args[0] === '--mine') { const [p, n] = (args[args.indexOf('--part') + 1] ?? '0/1').split('/').map(Number); void mine(p, n, args[args.indexOf('--out') + 1]); }
  else if (args[0] === '--merge') merge(args.slice(1));
  else if (args[0] === '--check') check();
  else console.log('usage: --mine --part p/n --out file | --merge files | --check');
}

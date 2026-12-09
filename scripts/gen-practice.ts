/**
 * Engine-assisted practice generator.
 *
 * Simulates games between fallible "players" (shallow Stockfish searches with noisy move choice),
 * then keeps the moments where one side errs and the other has a single clearly winning reply.
 * Every kept position is re-verified at higher depth. The output is clearly labelled as
 * engine-generated practice — it is not hand-reviewed lesson content.
 *
 *   tsx scripts/gen-practice.ts --seed 1 --games 200 --out /tmp/shard1.json
 *   tsx scripts/gen-practice.ts --merge /tmp/shard*.json        (writes src/content/data/practice.generated.json)
 *   tsx scripts/gen-practice.ts --compose 20 --only decoy --seed 3 --out /tmp/decoy.json   (compose positions for one pattern)
 *   tsx scripts/gen-practice.ts --append /tmp/decoy.json        (add new positions to the existing bank)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { Chess, playLine, uciOf, type Move } from '../src/chess/core';
import { captureGain, enPrise, immediateThreats, material } from '../src/chess/insight';
import { detectMotifs } from '../src/chess/motifs';
import { ADVANCED_MOTIFS, detectAdvancedMotifs } from '../src/chess/motifs2';
import { createNodeEngine } from '../src/engine/node';
import { scoreFor, type Analysis, type UciEngine } from '../src/engine/uci';

const OPENINGS = [
  '1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5', '1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6', '1.e4 e5 2.Nf3 Nc6 3.Bb5 a6', '1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4',
  '1.e4 e5 2.Nf3 Nf6', '1.e4 e5 2.Nc3 Nf6', '1.e4 e5 2.Bc4 Nf6', '1.e4 e5 2.Nf3 d6 3.d4', '1.e4 e5 2.f4 exf4 3.Nf3',
  '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3', '1.e4 c5 2.Nc3 Nc6', '1.e4 c5 2.Nf3 Nc6 3.d4 cxd4 4.Nxd4', '1.e4 c5 2.c3 d5',
  '1.e4 e6 2.d4 d5 3.Nc3', '1.e4 e6 2.d4 d5 3.exd5 exd5', '1.e4 e6 2.d4 d5 3.e5 c5', '1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4', '1.e4 c6 2.d4 d5 3.exd5 cxd5',
  '1.e4 d5 2.exd5 Qxd5 3.Nc3', '1.e4 d6 2.d4 Nf6 3.Nc3 g6', '1.e4 Nf6 2.e5 Nd5',
  '1.d4 d5 2.c4 e6 3.Nc3 Nf6', '1.d4 d5 2.c4 c6 3.Nf3 Nf6', '1.d4 d5 2.c4 dxc4', '1.d4 d5 2.Bf4 Nf6 3.e3', '1.d4 d5 2.Nf3 Nf6 3.e3',
  '1.d4 Nf6 2.c4 g6 3.Nc3 Bg7 4.e4 d6', '1.d4 Nf6 2.c4 e6 3.Nc3 Bb4', '1.d4 Nf6 2.c4 e6 3.Nf3 b6', '1.d4 Nf6 2.Bf4 d5', '1.d4 f5',
  '1.c4 e5 2.Nc3 Nf6', '1.Nf3 d5 2.g3 Nf6', '1.e4 e5 2.Nf3 Nc6 3.Nc3 Nf6', '1.e4 e5 2.d4 exd4 3.Qxd4', '1.e4 g6 2.d4 Bg7',
];

function rng(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

export interface GenPuzzle {
  id: string; fen: string; solution: string[]; themes: string[]; rating: number; plies: number;
  pre?: { fen: string; blunder: string; safe: string; evalBefore: number };
  source: 'generated' | 'composed';
}
export interface GenQuiet { id: string; fen: string; good: string[]; source: 'generated' }

const arg = (name: string, def?: string) => { const i = process.argv.indexOf('--' + name); return i >= 0 ? process.argv[i + 1] : def; };

async function verifyPuzzle(e: UciEngine, fen: string, evalBeforeSolver: number, unpaid = false): Promise<{ solution: string[]; gain: number } | null> {
  const c = new Chess(fen);
  const solver = c.turn();
  const startMat = material(c).diff * (solver === 'w' ? 1 : -1);
  const solution: string[] = [];
  for (let step = 0; step < 4; step++) {
    if (c.isGameOver()) break;
    const a = await e.analyze(c.fen(), { depth: step === 0 ? 17 : 15, multipv: 2 });
    if (!a.lines.length) return null;
    const best = a.lines[0], second = a.lines[1];
    const sb = scoreFor(best, solver);
    if (step === 0 && (sb < 200 || sb - evalBeforeSolver < 200)) return null;
    const unique = !second || sb - scoreFor(second, solver) >= (sb > 50000 ? 5000 : 180) || (best.mate !== undefined && second.mate === undefined && scoreFor(second, solver) < 600);
    // in an attacking sacrifice the follow-up is often not the only winning move: keep the engine's main line for two more
    // moves so the solver sees the attack arrive (the puzzle player accepts other moves the engine rates as equally good)
    if (!unique && !(unpaid && step >= 1 && step <= 2)) break;
    const m = c.move({ from: best.pv[0].slice(0, 2), to: best.pv[0].slice(2, 4), promotion: best.pv[0][4] });
    solution.push(uciOf(m));
    if (c.isGameOver()) break;
    // has the win been cashed in? stop when material is up and nothing of ours hangs
    const mat = material(c).diff * (solver === 'w' ? 1 : -1);
    if (mat - startMat >= 2 && !enPrise(c, solver).some((l) => l.loss >= 2) && !c.inCheck()) {
      const threats = immediateThreats(c, c.turn());
      if (!threats.some((t) => t.gain >= mat - startMat)) break;
    }
    const r = await e.analyze(c.fen(), { depth: 13, multipv: 1 });
    if (!r.bestmove) break;
    const rm = c.move({ from: r.bestmove.slice(0, 2), to: r.bestmove.slice(2, 4), promotion: r.bestmove[4] });
    solution.push(uciOf(rm));
  }
  if (!solution.length) return null;
  if (solution.length % 2 === 0) solution.pop();
  const end = new Chess(fen);
  for (const u of solution) end.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  const gain = material(end).diff * (solver === 'w' ? 1 : -1) - startMat;
  if (!end.isCheckmate()) {
    // the opponent's best recapture must not undo the gain
    const back = Math.max(0, ...immediateThreats(end, end.turn()).map((t) => t.gain));
    if (gain - back < 2) {
      // an attacking sacrifice may not have been repaid in material yet: accept it only if a deeper search of the
      // final position still gives the solver a decisive advantage, and the line is long enough to show the idea
      if (!unpaid || solution.length < 3) return null;
      const deep = await e.analyze(end.fen(), { depth: 18, multipv: 1 });
      if (!deep.lines[0] || -scoreFor(deep.lines[0], end.turn()) < 300) return null;
    }
  }
  return { solution, gain };
}

function estimateRating(fen: string, solution: string[], themes: string[]): number {
  const c = new Chess(fen);
  const first = c.move({ from: solution[0].slice(0, 2), to: solution[0].slice(2, 4), promotion: solution[0][4] }) as Move;
  const solverMoves = Math.ceil(solution.length / 2);
  let r = [0, 800, 1150, 1400, 1600][Math.min(4, solverMoves)];
  if (themes.includes('mate-in-1')) r = 700;
  if (themes.includes('hanging-piece')) r = 750;
  if (!first.captured && !first.san.includes('+') && !first.san.includes('#')) r += 150; // quiet first move
  c.undo();
  if (first.captured && captureGain(c, first) < 0) r += 150; // starts with a sacrifice
  if (themes.includes('deflection') || themes.includes('discovered-attack') || themes.includes('trapped-piece')) r += 75;
  const legal = c.moves().length;
  if (legal > 38) r += 50;
  return Math.round(r / 25) * 25;
}

async function simulate(seed: number, games: number, outPath: string) {
  const rand = rng(seed);
  const e = createNodeEngine();
  await e.init();
  const puzzles: GenPuzzle[] = [];
  const quiet: GenQuiet[] = [];
  const seen = new Set<string>();
  const t0 = Date.now();
  for (let g = 0; g < games; g++) {
    const c = new Chess();
    const opening = OPENINGS[Math.floor(rand() * OPENINGS.length)];
    for (const m of playLine(c.fen(), opening).moves) c.move(m.san);
    const style = { w: { depth: [1, 2, 3, 5][Math.floor(rand() * 4)], temp: [40, 90, 150][Math.floor(rand() * 3)] }, b: { depth: [1, 2, 3, 5][Math.floor(rand() * 4)], temp: [40, 90, 150][Math.floor(rand() * 3)] } };
    e.newGame();
    while (!c.isGameOver() && c.history().length < 110) {
      const stm = c.turn();
      const st = style[stm];
      const fenBefore = c.fen();
      const a: Analysis = await e.analyze(fenBefore, { depth: st.depth, multipv: 5 });
      if (!a.lines.length) break;
      const bestScore = scoreFor(a.lines[0], stm);
      // noisy, human-ish choice: softmax over the candidate lines
      const weights = a.lines.map((l) => Math.exp((scoreFor(l, stm) - bestScore) / st.temp));
      let pick = a.lines[0];
      let x = rand() * weights.reduce((s, w) => s + w, 0);
      for (let i = 0; i < weights.length; i++) { x -= weights[i]; if (x <= 0) { pick = a.lines[i]; break; } }
      // occasionally a move outside the engine's shortlist (inattention)
      let uci = pick.pv[0];
      if (rand() < 0.02) { const legal = c.moves({ verbose: true }); const m = legal[Math.floor(rand() * legal.length)]; uci = uciOf(m); }
      const mv = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      const ply = c.history().length;
      const key = c.fen().split(' ').slice(0, 2).join(' ');
      if (ply >= 12 && !seen.has(key) && !c.isGameOver()) {
        // candidate tactic: verify from the opponent's side at depth
        const quick = await e.analyze(c.fen(), { depth: 9, multipv: 2 });
        const solver = c.turn();
        const sb = quick.lines[0] ? scoreFor(quick.lines[0], solver) : 0;
        const evalBeforeSolver = -bestScore; // solver's view of the position before the error (shallow)
        if (quick.lines[0] && sb >= 200 && sb - evalBeforeSolver >= 200 && evalBeforeSolver < 350 && evalBeforeSolver > -500) {
          const deepBefore = await e.analyze(fenBefore, { depth: 15, multipv: 1 });
          const evBefore = deepBefore.lines[0] ? -scoreFor(deepBefore.lines[0], stm) : evalBeforeSolver;
          const v = evBefore < 350 ? await verifyPuzzle(e, c.fen(), evBefore) : null;
          if (v) {
            seen.add(key);
            const themes: string[] = [...detectMotifs(c.fen(), v.solution), ...detectAdvancedMotifs(c.fen(), v.solution, { fen: fenBefore, blunder: uciOf(mv) })];
            const id = `g${seed}-${puzzles.length + 1}`;
            puzzles.push({ id, fen: c.fen(), solution: v.solution, themes, rating: estimateRating(c.fen(), v.solution, themes), plies: ply, pre: { fen: fenBefore, blunder: uciOf(mv), safe: deepBefore.bestmove ?? a.lines[0].pv[0], evalBefore: Math.round(evBefore) }, source: 'generated' });
          }
        } else if (ply >= 16 && ply <= 60 && rand() < 0.12 && Math.abs(sb) < 90 && quick.lines[1] && sb - scoreFor(quick.lines[1], solver) < 40) {
          // candidate quiet position: no tactic for either side
          if (!immediateThreats(c, 'w').length && !immediateThreats(c, 'b').length && !c.inCheck()) {
            const deep = await e.analyze(c.fen(), { depth: 15, multipv: 4 });
            const top = scoreFor(deep.lines[0], solver);
            const good = deep.lines.filter((l) => top - scoreFor(l, solver) <= 35).map((l) => l.pv[0]);
            const bestMove = new Chess(c.fen()).move({ from: good[0].slice(0, 2), to: good[0].slice(2, 4), promotion: good[0][4] });
            if (Math.abs(top) < 90 && good.length >= 2 && !bestMove.captured && !bestMove.san.includes('+')) { seen.add(key); quiet.push({ id: `q${seed}-${quiet.length + 1}`, fen: c.fen(), good, source: 'generated' }); }
          }
        }
      }
    }
    if ((g + 1) % 10 === 0) { writeFileSync(outPath, JSON.stringify({ puzzles, quiet })); console.log(`[seed ${seed}] game ${g + 1}/${games}: ${puzzles.length} puzzles, ${quiet.length} quiet, ${Math.round((Date.now() - t0) / 1000)}s`); }
  }
  writeFileSync(outPath, JSON.stringify({ puzzles, quiet }));
  e.terminate();
}


// ---------------------------------------------------------------------------------------------
// Composer: builds simplified positions around one tactical geometry, adds random material, and
// keeps only those the engine confirms (single clearly winning move) AND the motif detector labels
// with the intended pattern. These are labelled source: 'composed'.
// ---------------------------------------------------------------------------------------------
type PT = 'k' | 'q' | 'r' | 'b' | 'n' | 'p';
type XY = [number, number];
const KN: XY[] = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
const DIAG: XY[] = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const ORTH: XY[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const inb = (x: number, y: number) => x >= 0 && x < 8 && y >= 0 && y < 8;
class Bd {
  m = new Map<number, { t: PT; c: 'w' | 'b' }>();
  get(x: number, y: number) { return this.m.get(y * 8 + x); }
  put(x: number, y: number, t: PT, c: 'w' | 'b'): boolean {
    if (!inb(x, y) || this.m.has(y * 8 + x)) return false;
    if (t === 'p' && (y === 0 || y === 7)) return false;
    this.m.set(y * 8 + x, { t, c }); return true;
  }
  find(t: PT, c: 'w' | 'b'): XY | null { for (const [k, v] of this.m) if (v.t === t && v.c === c) return [k % 8, k >> 3]; return null; }
  fen(flip: boolean, mirror: boolean): string {
    const rows: string[] = [];
    for (let y = 7; y >= 0; y--) {
      let row = '', gap = 0;
      for (let x = 0; x < 8; x++) {
        const sx = mirror ? 7 - x : x, sy = flip ? 7 - y : y;
        const p = this.get(sx, sy);
        if (!p) { gap++; continue; }
        if (gap) { row += gap; gap = 0; }
        const col = flip ? (p.c === 'w' ? 'b' : 'w') : p.c;
        row += col === 'w' ? p.t.toUpperCase() : p.t;
      }
      if (gap) row += gap;
      rows.push(row);
    }
    return `${rows.join('/')} ${flip ? 'b' : 'w'} - - 0 1`;
  }
}
type Rnd = () => number;
const ri = (r: Rnd, a: number, b: number) => a + Math.floor(r() * (b - a + 1));
const pick = <T,>(r: Rnd, a: readonly T[]): T => a[Math.floor(r() * a.length)];
const shuffled = <T,>(r: Rnd, a: readonly T[]): T[] => { const o = [...a]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
const dirsFor = (t: PT) => (t === 'r' ? ORTH : t === 'b' ? DIAG : [...ORTH, ...DIAG]);
/** a square from which a line piece of type t reaches (x,y) along a direction other than `avoid` */
function originFor(r: Rnd, t: PT, x: number, y: number, avoid: XY): XY | null {
  for (const d of shuffled(r, dirsFor(t))) {
    if ((d[0] === avoid[0] && d[1] === avoid[1]) || (d[0] === -avoid[0] && d[1] === -avoid[1])) continue;
    const k = ri(r, 1, 5); const ox = x + d[0] * k, oy = y + d[1] * k;
    if (inb(ox, oy)) return [ox, oy];
  }
  return null;
}

/** Smothered mate in the corner. v1: the knight mates at once. v2: queen sacrifice on g8 first. v3: double check, then v2. */
function smothered(r: Rnd, v: number): Bd | null {
    const b = new Bd();
    b.put(6, 6, 'p', 'b'); b.put(7, 6, 'p', 'b');
    if (v === 1) {
      b.put(7, 7, 'k', 'b'); b.put(6, 7, pick(r, ['r', 'r', 'n', 'b'] as PT[]), 'b');
      const from = pick(r, [[4, 4], [6, 4], [3, 5], [7, 5], [3, 7]] as XY[]);
      b.put(from[0], from[1], 'n', 'w');
    } else {
      const q = pick(r, [[1, 2], [2, 3], [3, 4], [0, 1]] as XY[]);
      b.put(q[0], q[1], 'q', 'w'); b.put(5, 7, 'r', 'b');
      if (v === 2) { b.put(7, 7, 'k', 'b'); b.put(7, 5, 'n', 'w'); }
      else { b.put(6, 7, 'k', 'b'); b.put(5, 6, 'n', 'w'); }
    }
    if (r() < 0.5) b.put(ri(r, 0, 4), 7, pick(r, ['r', 'q'] as PT[]), 'b');
    return b;
}

const COMPOSERS: Record<string, { want: string[]; make: (r: Rnd) => Bd | null; noDress?: boolean; unpaid?: boolean; lightDress?: boolean }> = {
  'knight-fork': { want: ['knight-fork'], make: (r) => {
    const b = new Bd(); const sx = ri(r, 0, 7), sy = ri(r, 3, 6);
    const around = shuffled(r, KN).map(([dx, dy]) => [sx + dx, sy + dy] as XY).filter(([x, y]) => inb(x, y));
    if (around.length < 3) return null;
    const [t1, t2, o] = around;
    const first: PT = r() < 0.7 ? 'k' : 'q';
    if (!b.put(t1[0], t1[1], first, 'b')) return null;
    if (!b.put(t2[0], t2[1], first === 'k' ? pick(r, ['q', 'r', 'r'] as PT[]) : 'r', 'b')) return null;
    if (!b.put(o[0], o[1], 'n', 'w')) return null;
    return b;
  } },
  skewer: { want: ['skewer'], make: (r) => {
    const b = new Bd(); const t = pick(r, ['r', 'b', 'q', 'b', 'r'] as PT[]); const d = pick(r, dirsFor(t));
    const x = ri(r, 0, 7), y = ri(r, 0, 7); const k = ri(r, 2, 4), j = ri(r, 1, 3);
    const kx = x + d[0] * k, ky = y + d[1] * k, bx = kx + d[0] * j, by = ky + d[1] * j;
    if (!inb(bx, by)) return null;
    b.put(kx, ky, r() < 0.75 ? 'k' : 'q', 'b');
    if (!b.put(bx, by, b.get(kx, ky)!.t === 'k' ? pick(r, ['q', 'r'] as PT[]) : 'r', 'b')) return null;
    const o = originFor(r, t, x, y, d); if (!o || !b.put(o[0], o[1], t, 'w')) return null;
    return b;
  } },
  pin: { want: ['pin'], make: (r) => {
    const b = new Bd(); const t = pick(r, ['b', 'r', 'b'] as PT[]); const d = pick(r, dirsFor(t));
    const x = ri(r, 0, 7), y = ri(r, 1, 6); const k = ri(r, 1, 3), j = ri(r, 1, 2);
    const px = x + d[0] * k, py = y + d[1] * k, kx = px + d[0] * j, ky = py + d[1] * j;
    if (!inb(kx, ky)) return null;
    b.put(px, py, t === 'b' ? pick(r, ['q', 'r', 'q'] as PT[]) : 'q', 'b');
    if (!b.put(kx, ky, 'k', 'b')) return null;
    const o = originFor(r, t, x, y, d); if (!o || !b.put(o[0], o[1], t, 'w')) return null;
    if (r() < 0.8) b.put(x + pick(r, [-1, 1]), y - 1, 'p', 'w');
    return b;
  } },
  'back-rank-mate': { want: ['back-rank-mate'], make: (r) => {
    const b = new Bd(); const kx = pick(r, [6, 6, 7, 1, 0]);
    b.put(kx, 7, 'k', 'b');
    for (const dx of [-1, 0, 1]) if (inb(kx + dx, 6)) b.put(kx + dx, 6, 'p', 'b');
    const files = [1, 2, 3, 4, 5, 6].filter((f) => Math.abs(f - kx) >= 2); const f = pick(r, files);
    const ry = ri(r, 0, 4);
    b.put(f, ry, pick(r, ['r', 'r', 'q'] as PT[]), 'w');
    if (r() < 0.6) {
      // a defender on the back rank, outnumbered on the file
      const dxs = [0, 1, 2, 3, 4, 5, 6, 7].filter((q) => q !== f && q !== kx && (q < Math.min(f, kx) || q > Math.max(f, kx)));
      if (dxs.length) b.put(pick(r, dxs), 7, 'r', 'b');
      const ry2 = ri(r, 0, 5); b.put(f, ry2, 'r', 'w');
    }
    return b;
  } },
  'discovered-attack': { want: ['discovered-attack', 'discovered-check'], make: (r) => {
    const b = new Bd(); const lt = pick(r, ['r', 'b', 'r', 'b', 'q'] as PT[]); const d = pick(r, dirsFor(lt));
    const ox = ri(r, 1, 6), oy = ri(r, 1, 5); const k = ri(r, 1, 3), j = ri(r, 1, 4);
    const lx = ox - d[0] * k, ly = oy - d[1] * k, tx = ox + d[0] * j, ty = oy + d[1] * j;
    if (!inb(lx, ly) || !inb(tx, ty)) return null;
    const checkVariant = r() < 0.4;
    b.put(lx, ly, lt, 'w'); b.put(ox, oy, r() < 0.75 ? 'n' : 'b', 'w');
    const front = b.get(ox, oy)!.t;
    b.put(tx, ty, checkVariant ? 'k' : 'q', 'b');
    // where the front piece goes, and what it hits from there
    const steps = front === 'n' ? KN : DIAG.flatMap(([dx, dy]) => [1, 2, 3].map((n) => [dx * n, dy * n] as XY));
    for (const [dx, dy] of shuffled(r, steps)) {
      const cx = ox + dx, cy = oy + dy; if (!inb(cx, cy) || b.get(cx, cy)) continue;
      const hits = front === 'n' ? KN : DIAG;
      for (const [hx, hy] of shuffled(r, hits)) {
        const vx = cx + hx, vy = cy + hy; if (!inb(vx, vy) || b.get(vx, vy)) continue;
        if (b.put(vx, vy, checkVariant ? 'q' : 'k', 'b')) return b;
      }
    }
    return null;
  } },
  fork: { want: ['fork'], make: (r) => {
    const b = new Bd();
    if (r() < 0.45) {
      // pawn fork
      const x = ri(r, 1, 6), y = ri(r, 2, 4);
      b.put(x, y, 'p', 'w');
      const ts = shuffled(r, ['n', 'b', 'r', 'q', 'n', 'r'] as PT[]);
      b.put(x - 1, y + 2, ts[0], 'b'); b.put(x + 1, y + 2, ts[1], 'b');
      b.put(x + pick(r, [-1, 1]), y, 'p', 'w');
      return b;
    }
    const t = pick(r, ['q', 'q', 'r', 'b'] as PT[]); const ds = shuffled(r, dirsFor(t));
    const x = ri(r, 0, 7), y = ri(r, 1, 7);
    const k = ri(r, 2, 4), j = ri(r, 1, 4), m = ri(r, 1, 4);
    if (!b.put(x + ds[0][0] * k, y + ds[0][1] * k, 'k', 'b')) return null;
    if (!b.put(x + ds[1][0] * j, y + ds[1][1] * j, pick(r, (t === 'q' ? ['r', 'n', 'b', 'r'] : t === 'r' ? ['n', 'b'] : ['r', 'n']) as PT[]), 'b')) return null;
    if (!b.put(x + ds[2][0] * m, y + ds[2][1] * m, t, 'w')) return null;
    return b;
  } },
  'mate-in-1': { want: ['mate-in-1'], make: (r) => {
    const b = new Bd(); const kx = ri(r, 0, 7), ky = r() < 0.7 ? 7 : ri(r, 4, 7);
    b.put(kx, ky, 'k', 'b');
    for (const dx of shuffled(r, [-1, 0, 1]).slice(0, ri(r, 0, 3))) b.put(kx + dx, ky - 1, 'p', 'b');
    b.put(ri(r, 0, 7), ri(r, 0, 6), 'q', 'w');
    const h = pick(r, ['r', 'b', 'n', 'n', 'b'] as PT[]);
    b.put(Math.min(7, Math.max(0, kx + ri(r, -3, 3))), Math.max(0, ky - ri(r, 1, 4)), h, 'w');
    return b;
  } },
  'mate-in-2': { want: ['mate-in-2'], make: (r) => {
    const b = new Bd(); const kx = ri(r, 0, 7), ky = r() < 0.7 ? 7 : ri(r, 5, 7);
    b.put(kx, ky, 'k', 'b');
    for (const dx of shuffled(r, [-1, 0, 1]).slice(0, ri(r, 1, 3))) b.put(kx + dx, ky - 1, 'p', 'b');
    b.put(ri(r, 0, 7), ri(r, 0, 6), pick(r, ['q', 'q', 'r'] as PT[]), 'w');
    for (let i = 0; i < 2; i++) b.put(Math.min(7, Math.max(0, kx + ri(r, -3, 3))), Math.max(0, ky - ri(r, 1, 5)), pick(r, ['r', 'b', 'n', 'n', 'b'] as PT[]), 'w');
    return b;
  } },

  // ---- second-stage ideas ------------------------------------------------------------------
  // Smothered mate in the corner: in one move, with the queen sacrifice on g8, or with the double check first.
  'smothered-mate': { want: ['smothered-mate'], make: (r) => smothered(r, 1) },
  'smothered-sacrifice': { want: ['smothered-mate'], make: (r) => smothered(r, ri(r, 2, 3)) },
  // Interference: a pawn or a knight lands, with a threat, between a line piece and the piece it guards.
  interference: { want: ['interference'], make: (r) => {
    const b = new Bd(); const dt = pick(r, ['r', 'r', 'b', 'q'] as PT[]); const d = pick(r, dirsFor(dt));
    const dx = ri(r, 0, 7), dy = ri(r, 3, 7); const k = ri(r, 2, 5), j = ri(r, 1, k - 1);
    const tx = dx + d[0] * k, ty = dy + d[1] * k, sx = dx + d[0] * j, sy = dy + d[1] * j;
    if (!inb(tx, ty) || sy < 2 || sy > 6) return null;
    if (!b.put(dx, dy, dt, 'b') || !b.put(tx, ty, pick(r, ['n', 'b', 'r'] as PT[]), 'b')) return null;
    // the piece that will take the target once its guard is cut off
    const at = pick(r, ['r', 'b', 'n', 'q'] as PT[]);
    if (at === 'n') { const o = pick(r, KN); if (!b.put(tx + o[0], ty + o[1], 'n', 'w')) return null; }
    else { const o = originFor(r, at, tx, ty, d); if (!o || !b.put(o[0], o[1], at, 'w')) return null; }
    if (b.get(sx, sy)) return null;
    if (r() < 0.55) {
      // a pawn steps onto the line and attacks something bigger
      if (!b.put(sx, sy - 1, 'p', 'w')) return null;
      const side = pick(r, [-1, 1]);
      if (!b.put(sx + side, sy + 1, pick(r, ['q', 'r', 'q'] as PT[]), 'b')) return null;
      b.put(sx - side, sy - 1, 'p', 'w'); b.put(sx + side, sy - 1, 'p', 'w');
    } else {
      // a knight lands on the line with check
      const [o1, o2] = shuffled(r, KN);
      if (!b.put(sx + o1[0], sy + o1[1], 'n', 'w') || !b.put(sx + o2[0], sy + o2[1], 'k', 'b')) return null;
      b.put(sx + pick(r, [-1, 1]), sy - 1, 'p', 'w');
    }
    return b;
  } },
  // Exchange sacrifice: the rook takes the minor piece that guards a forking square.
  'exchange-sacrifice': { want: ['exchange-sacrifice'], make: (r) => {
    const b = new Bd(); const fx = ri(r, 1, 6), fy = ri(r, 3, 6);
    const around = shuffled(r, KN).map(([x, y]) => [fx + x, fy + y] as XY).filter(([x, y]) => inb(x, y));
    if (around.length < 4) return null;
    const [kq, qq, nq, mq] = around;
    if (!b.put(kq[0], kq[1], 'k', 'b') || !b.put(qq[0], qq[1], pick(r, ['q', 'q', 'r'] as PT[]), 'b') || !b.put(nq[0], nq[1], 'n', 'w')) return null;
    if (r() < 0.6) { if (!b.put(mq[0], mq[1], 'n', 'b')) return null; }
    else { const dd = pick(r, DIAG), n = ri(r, 1, 3); mq[0] = fx + dd[0] * n; mq[1] = fy + dd[1] * n; if (!b.put(mq[0], mq[1], 'b', 'b')) return null; }
    if (!b.put(mq[0] + pick(r, [-1, 1]), mq[1] + 1, 'p', 'b')) return null;            // the minor piece is defended, so taking it costs the exchange
    const o = originFor(r, 'r', mq[0], mq[1], [9, 9]); if (!o || !b.put(o[0], o[1], 'r', 'w')) return null;
    return b;
  } },
  // Decoy: a sacrifice next to the king that only the king can take, followed by a knight fork or a bishop skewer.
  decoy: { want: ['decoy'], make: (r) => {
    const b = new Bd(); const kx = ri(r, 1, 6), ky = ri(r, 4, 7); const od = pick(r, ORTH);
    const sx = kx + od[0], sy = ky + od[1]; if (!inb(sx, sy)) return null;
    b.put(kx, ky, 'k', 'b');
    const victim: PT = pick(r, ['q', 'q', 'r'] as PT[]);
    if (r() < 0.6) {
      // knight fork of the king on its new square and a second piece
      const f = pick(r, KN); const fx = sx + f[0], fy = sy + f[1]; if (!inb(fx, fy)) return null;
      const [v, n] = shuffled(r, KN);
      if (!b.put(fx + v[0], fy + v[1], victim, 'b') || !b.put(fx + n[0], fy + n[1], 'n', 'w')) return null;
    } else {
      // bishop check through the king's new square to a piece behind it
      const dd = pick(r, DIAG); const i = ri(r, 1, 3), j2 = ri(r, 1, 2);
      const bx = sx - dd[0] * i, by = sy - dd[1] * i, vx = sx + dd[0] * j2, vy = sy + dd[1] * j2;
      if (!inb(bx, by) || !b.put(vx, vy, victim, 'b')) return null;
      const o = originFor(r, 'b', bx, by, dd); if (!o || !b.put(o[0], o[1], 'b', 'w')) return null;
    }
    // the piece that is given up: a rook arriving next to the king with check, or taking a pawn there
    if (r() < 0.5) b.put(sx, sy, pick(r, ['p', 'n', 'b'] as PT[]), 'b');
    const far = ri(r, 2, 5); const rx = sx + od[0] * far, ry = sy + od[1] * far;
    const perp: XY = od[0] ? [0, pick(r, [-1, 1])] : [pick(r, [-1, 1]), 0];
    const alt: XY = [sx + perp[0] * far, sy + perp[1] * far];
    if (!(inb(rx, ry) && b.put(rx, ry, 'r', 'w')) && !(inb(alt[0], alt[1]) && b.put(alt[0], alt[1], 'r', 'w'))) return null;
    return b;
  } },
  // The Greek gift: French-type structures with the bishop aimed at h7. No random dressing: the engine decides
  // which of these set-ups really work, and only those where the sacrifice is the single winning move are kept.
  'greek-gift': { want: ['greek-gift'], noDress: true, unpaid: true, make: (r) => {
    const b = new Bd();
    const put = (sq: string, t: PT, c: 'w' | 'b') => b.put(sq.charCodeAt(0) - 97, +sq[1] - 1, t, c);
    put('g8', 'k', 'b'); put('f8', 'r', 'b'); put('f7', 'p', 'b'); put('g7', 'p', 'b'); put('h7', 'p', 'b'); put('e6', 'p', 'b'); put('d5', 'p', 'b');
    put(pick(r, ['d8', 'd8', 'c7', 'b6', 'e7']), 'q', 'b');
    for (const [sq, t, pr] of [['a8', 'r', 0.9], [r() < 0.75 ? 'c8' : 'd7', 'b', 0.75], ['d7', 'n', 0.55], ['c6', 'n', 0.5], [r() < 0.7 ? 'e7' : 'b4', 'b', 0.55], ['e7', 'n', 0.2], ['a7', 'p', 0.9], ['b7', 'p', 0.8], ['b6', 'p', 0.2], ['c5', 'p', 0.5], ['c7', 'p', 0.4], ['a6', 'p', 0.1]] as [string, PT, number][]) if (r() < pr) put(sq, t, 'b');
    put(pick(r, ['d3', 'd3', 'd3', 'c2', 'b1']), 'b', 'w'); put('f3', 'n', 'w'); put('e5', 'p', 'w'); put('d4', 'p', 'w');
    put(pick(r, ['d1', 'd1', 'e2', 'd2', 'c2']), 'q', 'w');
    const castled = r() < 0.6;
    if (castled) { put('g1', 'k', 'w'); put('f1', 'r', 'w'); put('h2', 'p', 'w'); if (r() < 0.7) put('a1', 'r', 'w'); }
    else { put('e1', 'k', 'w'); put('h1', 'r', 'w'); put(r() < 0.6 ? 'h4' : 'h2', 'p', 'w'); if (r() < 0.8) put('a1', 'r', 'w'); }
    for (const [sq, t, pr] of [[r() < 0.8 ? 'c1' : 'g5', 'b', 0.7], ['c3', 'n', 0.5], ['d2', 'n', 0.25], ['a2', 'p', 0.9], ['b2', 'p', 0.9], ['c3', 'p', 0.4], ['c2', 'p', 0.4], ['f2', 'p', 1], ['g2', 'p', 1], ['a3', 'p', 0.1], ['f4', 'p', 0.1]] as [string, PT, number][]) if (r() < pr) put(sq, t, 'w');
    return b;
  } },
};

const VAL: Record<PT, number> = { k: 0, q: 9, r: 5, b: 3, n: 3, p: 1 };
function dress(b: Bd, r: Rnd) {
  const adjacent = (x: number, y: number, k: XY | null) => !!k && Math.abs(k[0] - x) <= 1 && Math.abs(k[1] - y) <= 1;
  if (!b.find('k', 'b')) {
    for (const [x, y] of shuffled(r, [[6, 7], [7, 7], [1, 7], [2, 7], [6, 6]] as XY[])) if (b.put(x, y, 'k', 'b')) { for (const dx of [-1, 0, 1]) if (r() < 0.75) b.put(x + dx, y - 1 < 4 ? 4 : y - 1, 'p', 'b'); break; }
  }
  if (!b.find('k', 'w')) {
    const bk = b.find('k', 'b');
    for (const [x, y] of shuffled(r, [[6, 0], [7, 0], [1, 0], [2, 0], [6, 1], [7, 1]] as XY[])) {
      if (adjacent(x, y, bk)) continue;
      if (b.put(x, y, 'k', 'w')) { for (const dx of [-1, 0, 1]) if (r() < 0.75) b.put(x + dx, y + 1, 'p', 'w'); break; }
    }
  }
  const pawnFiles = (c: 'w' | 'b') => { const s = new Set<number>(); for (const [k, v] of b.m) if (v.t === 'p' && v.c === c) s.add(k % 8); return s; };
  for (const c of ['w', 'b'] as const) {
    const n = ri(r, 2, 5); const used = pawnFiles(c);
    for (let i = 0; i < n; i++) { const f = ri(r, 0, 7); if (used.has(f)) continue; if (b.put(f, c === 'w' ? ri(r, 1, 3) : ri(r, 4, 6), 'p', c)) used.add(f); }
  }
  const mat = () => { let d = 0; for (const v of b.m.values()) d += VAL[v.t] * (v.c === 'w' ? 1 : -1); return d; };
  const extra = ri(r, 1, 3);
  for (let i = 0; i < extra; i++) for (const c of ['w', 'b'] as const) b.put(ri(r, 0, 7), c === 'w' ? ri(r, 0, 3) : ri(r, 4, 7), pick(r, ['n', 'b', 'r'] as PT[]), c);
  // rough material balance so the tactic, not the starting material, decides the game
  for (let guard = 0; guard < 6 && Math.abs(mat()) > 2; guard++) {
    const c = mat() > 0 ? 'b' : 'w'; const gap = Math.abs(mat());
    const t: PT = gap >= 8 ? 'q' : gap >= 5 ? 'r' : gap >= 3 ? pick(r, ['n', 'b'] as PT[]) : 'p';
    b.put(ri(r, 0, 7), c === 'w' ? ri(r, t === 'p' ? 1 : 0, 3) : ri(r, 4, t === 'p' ? 6 : 7), t, c);
  }
}

async function compose(seed: number, perMotif: number, outPath: string, only?: string) {
  const r = rng(seed * 104729 + 7);
  const e = await createNodeEngine();
  await e.init();
  const puzzles: GenPuzzle[] = []; const seen = new Set<string>();
  const t0 = Date.now();
  for (const [name, def] of Object.entries(COMPOSERS)) {
    if (only && only !== name) continue;
    let got = 0, tries = 0, legalOk = 0, pre = 0;
    while (got < perMotif && tries < perMotif * 4000) {
      tries++;
      const b = def.make(r); if (!b) continue;
      if (!def.noDress) dress(b, r);
      if (!b.find('k', 'w') || !b.find('k', 'b')) continue;
      const cnt: Record<string, number> = {};
      for (const v of b.m.values()) cnt[v.c + v.t] = (cnt[v.c + v.t] ?? 0) + 1;
      if (Object.entries(cnt).some(([k, n]) => n > (k[1] === 'p' ? 8 : k[1] === 'q' || k[1] === 'k' ? 1 : 2))) continue;
      const fen = b.fen(r() < 0.5, def.noDress ? false : r() < 0.5); // fixed set-ups keep their kingside geometry
      let c: Chess;
      try { c = new Chess(fen); } catch { continue; }
      const solver = c.turn(), opp = solver === 'w' ? 'b' : 'w';
      if (c.inCheck() || c.isGameOver()) continue;
      // the side not to move must not be in check
      const flipTurn = fen.replace(` ${solver} `, ` ${opp} `);
      try { if (new Chess(flipTurn).inCheck()) continue; } catch { continue; }
      if (name !== 'mate-in-1' && name !== 'mate-in-2' && name !== 'back-rank-mate' && !name.startsWith('smothered') && enPrise(c, opp).some((l) => l.loss >= 2)) continue;
      const key = fen.split(' ')[0]; if (seen.has(key)) continue;
      legalOk++;
      const startMat = material(c).diff * (solver === 'w' ? 1 : -1);
      if (Math.abs(startMat) > 3) continue;
      if (process.env.DEBUG_FEN) console.log(fen);
      const quick = await e.analyze(fen, { depth: def.unpaid ? 13 : 8, multipv: 2 });
      if (quick.lines.length < 1) continue;
      const q1 = scoreFor(quick.lines[0], solver), q2 = quick.lines[1] ? scoreFor(quick.lines[1], solver) : -99999;
      if (q1 < 200 || q1 - q2 < 180) continue;
      pre++;
      const v = await verifyPuzzle(e, fen, Math.min(startMat * 100, 100), def.unpaid);
      if (!v) continue;
      const themes: string[] = [...detectMotifs(fen, v.solution), ...detectAdvancedMotifs(fen, v.solution)];
      if (!themes.some((t) => def.want.includes(t))) continue;
      seen.add(key); got++;
      puzzles.push({ id: `c${seed}-${name.startsWith('smothered') || name === 'interference' || name === 'exchange-sacrifice' || name === 'decoy' || name === 'greek-gift' ? name.slice(0, 2) : ''}${puzzles.length + 1}`, fen, solution: v.solution, themes, rating: estimateRating(fen, v.solution, themes), plies: 0, source: 'composed' });
    }
    console.log(`[compose ${seed}] ${name}: ${got}/${perMotif} after ${tries} tries (${legalOk} legal, ${pre} passed quick check), ${Math.round((Date.now() - t0) / 1000)}s`);
    writeFileSync(outPath, JSON.stringify({ puzzles, quiet: [] }));
  }
  e.terminate();
}

function merge(files: string[]) {
  const puzzles: GenPuzzle[] = [], quiet: GenQuiet[] = [];
  const seen = new Set<string>();
  for (const f of files) {
    const d = JSON.parse(readFileSync(f, 'utf8'));
    for (const p of d.puzzles as GenPuzzle[]) { const k = p.fen.split(' ')[0]; if (!seen.has(k)) { seen.add(k); puzzles.push(p); } }
    for (const q of d.quiet as GenQuiet[]) { const k = q.fen.split(' ')[0]; if (!seen.has(k)) { seen.add(k); quiet.push(q); } }
  }
  const out = { schemaVersion: 1, generatedAt: new Date().toISOString(), engine: 'Stockfish 19 Lite (WASM)', note: 'Practice positions produced by program: "generated" ones come from simulated games, "composed" ones are simplified positions built around one pattern. Every solution is verified by Stockfish search; none are hand-reviewed. Difficulty values are estimates.', puzzles, quiet };
  writeFileSync(new URL('../src/content/data/practice.generated.json', import.meta.url), JSON.stringify(out));
  const byTheme: Record<string, number> = {};
  for (const p of puzzles) for (const t of p.themes) byTheme[t] = (byTheme[t] ?? 0) + 1;
  console.log(`merged ${puzzles.length} puzzles, ${quiet.length} quiet`, byTheme);
}

/** Add newly composed or simulated positions to the existing bank without regenerating it. Positions already present are skipped. */
function append(files: string[]) {
  const target = new URL('../src/content/data/practice.generated.json', import.meta.url);
  const bank = JSON.parse(readFileSync(target, 'utf8')) as { puzzles: GenPuzzle[]; quiet: GenQuiet[]; generatedAt: string };
  const seen = new Set(bank.puzzles.map((p) => p.fen.split(' ')[0]));
  const ids = new Set(bank.puzzles.map((p) => p.id));
  const added: Record<string, number> = {};
  for (const f of files) {
    for (const p of JSON.parse(readFileSync(f, 'utf8')).puzzles as GenPuzzle[]) {
      const k = p.fen.split(' ')[0];
      if (seen.has(k) || ids.has(p.id)) continue;
      // re-run the detector, so a position composed for a second-stage idea is kept only if it still shows that idea
      const advanced = detectAdvancedMotifs(p.fen, p.solution, p.pre) as string[];
      p.themes = [...p.themes.filter((t) => !(ADVANCED_MOTIFS as string[]).includes(t)), ...advanced];
      if (/^c\d+-(sm|in|ex|de|gr)/.test(p.id) && !advanced.length) continue;
      seen.add(k); ids.add(p.id); bank.puzzles.push(p);
      for (const t of p.themes) added[t] = (added[t] ?? 0) + 1;
    }
  }
  bank.generatedAt = new Date().toISOString();
  writeFileSync(target, JSON.stringify(bank));
  console.log(`bank now holds ${bank.puzzles.length} puzzles; added by theme:`, added);
}

const mi = process.argv.indexOf('--merge');
const ai = process.argv.indexOf('--append');
if (ai >= 0) append(process.argv.slice(ai + 1));
else if (mi >= 0) merge(process.argv.slice(mi + 1));
else if (process.argv.includes('--compose')) compose(parseInt(arg('seed', '1')!, 10), parseInt(arg('compose', '40')!, 10), arg('out', '/tmp/composed.json')!, arg('only')).catch((err) => { console.error(err); process.exit(1); });
else simulate(parseInt(arg('seed', '1')!, 10), parseInt(arg('games', '50')!, 10), arg('out', '/tmp/practice-shard.json')!).catch((err) => { console.error(err); process.exit(1); });

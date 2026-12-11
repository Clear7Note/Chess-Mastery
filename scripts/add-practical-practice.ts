/**
 * Practice positions for the practical decision-making module of the 1600–1800 stage (b4-m5).
 *
 * The engine plays openings against itself at reduced strength: ordinary main lines and the sharp openings of the
 * tactics modules. Positions are taken only when they are quiet: nobody is in check and the last move was not a
 * capture, so the answer is never "take back". Each position goes into one set at most.
 *
 *   crit        one move, or several? "One": the engine's first choice at depths 12, 14 and 18 is the same quiet
 *               move, and at depth 18 it is at least 1.2 pawns better than the second choice. "Several": at depth 16
 *               at least four moves are within 0.3 of a pawn of the first choice. Neither side is more than three
 *               pawns ahead on the engine's count.
 *   hold        keep the advantage. The mover is one to five points of material ahead and the engine has him between
 *               1.2 and 7 pawns better; the first choice at depths 12, 14 and 18 is the same move, it is neither a
 *               capture nor a check, and the second choice is at least a pawn worse. Where a pass (if passing were
 *               allowed) would cost at least a pawn, the move the opponent would then play is stored as the threat.
 *   cash        take the pawn now, or keep building? Material is level, the mover is 0.7 to 3.5 pawns better, and a
 *               pawn can be taken that is not taken back at once. "Take": the capture is the first choice at depth
 *               16, it is at least half a pawn better than every other move, the mover is still exactly a pawn up
 *               four and six plies into the engine's line, and the second choice does not win material. "Build": the
 *               capture is at least 0.7 of a pawn worse than the first choice, which wins no material itself.
 *               In both kinds the mover is exactly the pawn ahead after the capture and the reply (so the capture is
 *               not a sacrifice), and the move it is weighed against is not a capture (`cashFair`).
 *   asks        which move asks more? Two moves that the engine rates within a quarter of a pawn of each other at
 *               depth 16. After one of them the opponent has exactly one reply that keeps his position (the next
 *               best costs him at least a pawn), and that reply is not a capture; after the other he has at least
 *               three replies within about a third of a pawn of his best. The first move leaves none of the
 *               opponent's pieces en prise, so the one reply is not simply the rescue of an attacked piece. The count
 *               of good replies is a count by the engine: it does not say how hard the one reply is for a person
 *               to find.
 *   unbal       unlike material. The two sides have different kinds of material (the exchange for a pawn, a piece
 *               for pawns, two pieces for a rook, a queen for rooks or pieces), within two points of each other, and
 *               the engine has the position within 1.5 pawns of level. Its first choice at depths 12, 14 and 18 is
 *               the same move, at least half a pawn better than the second at depth 18, and four plies into its line
 *               the material is what it was.
 *
 *   npx tsx scripts/add-practical-practice.ts --check
 *   npx tsx scripts/add-practical-practice.ts --mine --seed 1 --games 300 --out /tmp/prac/part-1.json   (one process per seed)
 *   npx tsx scripts/add-practical-practice.ts --mine --only unbal,hold,cash --seed 11 --games 1500 --out …   (these kinds alone; most positions go by without a search)
 *   npx tsx scripts/add-practical-practice.ts --mine --only problems --seed 21 --games 1500 --out …         ("asks" where the mover is worse, the scarcest kind)
 *   npx tsx scripts/add-practical-practice.ts --merge /tmp/prac/part-*.json
 *
 * The merge leaves out every position a lesson shows or reaches and every position of another practice set, keeps
 * the first of a run of positions a few moves apart in one game, and keeps the two answers of each decision equal in number.
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { Chess, playLine } from '../src/chess/core';
import { piecesEnPrise, withTurn } from '../src/chess/restricted';
import { LESSONS } from '../src/content/index';
import { createNodeEngine } from '../src/engine/node';
import { scoreFor, type UciEngine } from '../src/engine/uci';
import { STARTS } from './sharp-starts';
import { moveOrderPositions, stepStart } from './lesson-source-positions';

export interface CritOut {
  id: string; fen: string; /** true: one move is clearly best. false: several moves are about as good as each other */ one: boolean;
  /** the first choice, the engine's line starting with it, and its score for the mover */ best: string; line: string[]; score: number;
  /** one: the second choice, the line after it, and how far it is behind */ second?: string; secondLine?: string[]; gap?: number;
  /** several: the moves within 0.3 of a pawn of the first choice, with their scores for the mover */ good?: { move: string; score: number }[];
  plies: number; rating: number; source: 'generated';
}
export interface HoldOut {
  id: string; fen: string; solution: string[]; themes: ['hold']; rating: number; plies: number; source: 'generated'; kind: 'hold';
  score: number; gap: number; alt: string; altLine: string[]; line: string[]; /** points of material the mover is ahead */ ahead: number;
  /** what the opponent would play if the mover passed, and the line after it; absent when a pass would cost less than a pawn */ threat?: string; threatLine?: string[];
}
export interface CashOut {
  id: string; fen: string; /** the capture of the pawn */ move: string; /** true: taking is right, now. false: taking gives the advantage away */ cash: boolean;
  /** centipawns the capture is worse than the first choice (0 when it is the first choice) */ loss: number; /** the mover's score after the first choice */ score: number;
  /** cash: the best other move, and how far it is behind. build: the first choice */ best: string; bestLine: string[]; gap?: number;
  /** the capture and the engine's line after it */ line: string[]; plies: number; rating: number; source: 'generated';
}
export interface AsksOut {
  id: string; fen: string; /** the move after which only one reply holds, and the move after which several do */ ask: string; wide: string;
  /** the engine's scores for the mover after each, at depth 16 */ scoreAsk: number; scoreWide: number;
  /** after `ask`: the one reply and the line after it; the next best reply, what it costs the opponent, and the line after it */
  only: string; onlyLine: string[]; next: string; nextCost: number; nextLine: string[];
  /** after `wide`: the opponent's replies within about a third of a pawn of his best, with what each costs him */ replies: { move: string; cost: number }[];
  /** how the mover stands on the engine's count */ stand: 'worse' | 'level' | 'better'; plies: number; rating: number; source: 'generated';
}
export interface UnbalOut {
  id: string; fen: string; solution: string[]; themes: ['unbalanced']; rating: number; plies: number; source: 'generated'; kind: 'unbal';
  score: number; gap: number; alt: string; altLine: string[]; line: string[];
}
interface Part { crit: CritOut[]; hold: HoldOut[]; cash: CashOut[]; asks: AsksOut[]; unbal: UnbalOut[] }
const SETS = ['crit', 'hold', 'cash', 'asks', 'unbal'] as const;

/** ordinary main lines: the games of this module should look like the games a club player has */
export const LINES = [
  '1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.Ba4 Nf6 5.O-O Be7 6.Re1 b5 7.Bb3 d6 8.c3 O-O 9.h3', '1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d3 d6 6.O-O O-O',
  '1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nxc6 bxc6 6.e5 Qe7 7.Qe2 Nd5', '1.e4 e5 2.Nf3 Nf6 3.Nxe5 d6 4.Nf3 Nxe4 5.d4 d5 6.Bd3',
  '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6 6.Be2 e5 7.Nb3 Be7 8.O-O O-O', '1.e4 c5 2.Nf3 Nc6 3.d4 cxd4 4.Nxd4 g6 5.c4 Bg7 6.Be3 Nf6 7.Nc3',
  '1.e4 c5 2.Nf3 e6 3.d4 cxd4 4.Nxd4 a6 5.Bd3 Nf6 6.O-O Qc7', '1.e4 c5 2.c3 Nf6 3.e5 Nd5 4.d4 cxd4 5.Nf3 Nc6 6.cxd4 d6',
  '1.e4 e6 2.d4 d5 3.Nd2 c5 4.exd5 exd5 5.Ngf3 Nc6 6.Bb5 Bd6', '1.e4 e6 2.d4 d5 3.e5 c5 4.c3 Nc6 5.Nf3 Qb6 6.a3',
  '1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Bf5 5.Ng3 Bg6 6.h4 h6 7.Nf3 Nd7', '1.e4 c6 2.d4 d5 3.exd5 cxd5 4.Bd3 Nc6 5.c3 Nf6 6.Bf4',
  '1.e4 d6 2.d4 Nf6 3.Nc3 g6 4.Nf3 Bg7 5.Be2 O-O 6.O-O', '1.e4 d5 2.exd5 Qxd5 3.Nc3 Qa5 4.d4 Nf6 5.Nf3 c6 6.Bc4 Bf5',
  '1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.Bg5 Be7 5.e3 O-O 6.Nf3 h6 7.Bh4 b6', '1.d4 d5 2.c4 c6 3.Nf3 Nf6 4.Nc3 dxc4 5.a4 Bf5 6.e3 e6 7.Bxc4 Bb4',
  '1.d4 d5 2.c4 dxc4 3.Nf3 Nf6 4.e3 e6 5.Bxc4 c5 6.O-O a6', '1.d4 Nf6 2.c4 e6 3.Nc3 Bb4 4.Qc2 O-O 5.a3 Bxc3+ 6.Qxc3 b6',
  '1.d4 Nf6 2.c4 e6 3.Nf3 b6 4.g3 Bb7 5.Bg2 Be7 6.O-O O-O 7.Nc3 Ne4', '1.d4 Nf6 2.c4 g6 3.Nc3 Bg7 4.e4 d6 5.Nf3 O-O 6.Be2 e5 7.O-O Nc6 8.d5 Ne7',
  '1.d4 Nf6 2.c4 g6 3.Nc3 d5 4.Nf3 Bg7 5.Qb3 dxc4 6.Qxc4 O-O 7.e4', '1.d4 Nf6 2.c4 e6 3.g3 d5 4.Bg2 Be7 5.Nf3 O-O 6.O-O dxc4 7.Qc2 a6',
  '1.d4 d5 2.Nf3 Nf6 3.Bf4 e6 4.e3 c5 5.c3 Nc6 6.Nbd2 Bd6', '1.d4 Nf6 2.Nf3 e6 3.Bg5 h6 4.Bh4 c5 5.e3 b6',
  '1.c4 e5 2.Nc3 Nf6 3.Nf3 Nc6 4.g3 d5 5.cxd5 Nxd5 6.Bg2 Nb6 7.O-O Be7', '1.c4 c5 2.Nf3 Nf6 3.Nc3 Nc6 4.g3 g6 5.Bg2 Bg7 6.O-O O-O 7.d4',
  '1.Nf3 d5 2.g3 Nf6 3.Bg2 e6 4.O-O Be7 5.d3 O-O 6.Nbd2 c5 7.e4', '1.d4 f5 2.g3 Nf6 3.Bg2 e6 4.Nf3 Be7 5.O-O O-O 6.c4 d6',
  '1.e4 e5 2.Nf3 Nc6 3.Bb5 Nf6 4.O-O Nxe4 5.d4 Nd6 6.Bxc6 dxc6 7.dxe5 Nf5', '1.d4 Nf6 2.c4 c5 3.d5 e6 4.Nc3 exd5 5.cxd5 d6 6.Nf3 g6 7.g3 Bg7',
];
const ALL_STARTS = [...LINES, ...STARTS];

const args = process.argv.slice(2);
const flag = (n: string) => args.includes(`--${n}`);
const opt = (n: string) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };
const files = args.filter((a, i) => !a.startsWith('--') && !['--seed', '--games', '--out', '--only'].includes(args[i - 1] ?? ''));
const BANK = new URL('../src/content/data/practice.generated.json', import.meta.url);
const key = (fen: string) => fen.split(' ').slice(0, 4).join(' ');
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const uci = (c: Chess, u: string) => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
const tryUci = (c: Chess, u: string) => { try { return uci(c, u); } catch { return null; } };
const other = (s: 'w' | 'b') => (s === 'w' ? 'b' : 'w') as 'w' | 'b';

/** every position a lesson shows or reaches by its own moves */
function lessonPositions(): Set<string> {
  const dir = new URL('../src/content/lessons/', import.meta.url);
  const out = new Set<string>();
  for (const f of readdirSync(dir)) for (const m of readFileSync(new URL(f, dir), 'utf8').matchAll(/[1-8pnbrqkPNBRQK/]{15,} [wb] [KQkq-]+ [a-h1-8-]+/g)) out.add(m[0]);
  for (const k of moveOrderPositions(dir)) out.add(k);
  for (const l of LESSONS) {
    let c: Chess | null = null;
    for (const s of l.steps as { kind: string; fen?: string; moves?: { san: string }[]; accept?: { san: string }[]; reply?: { move: string } }[]) {
      if (s.fen) c = stepStart(s.fen);
      if (!c) continue;
      out.add(key(c.fen()));
      try {
        if (s.kind === 'sequence') for (const m of s.moves ?? []) { c.move(m.san); out.add(key(c.fen())); }
        if (s.kind === 'move' && s.accept?.[0]) { c.move(s.accept[0].san); out.add(key(c.fen())); if (s.reply) { c.move(s.reply.move); out.add(key(c.fen())); } }
      } catch { c = null; }
    }
  }
  return out;
}

interface Line { move: string; pv: string[]; s: number }
/** the best `n` moves for the side to move, scores from its point of view */
async function multi(e: UciEngine, fen: string, depth: number, n: number): Promise<Line[]> {
  const stm = new Chess(fen).turn();
  const a = await e.analyze(fen, { depth, multipv: n });
  return a.lines.filter((l) => l.pv.length).map((l) => ({ move: l.pv[0], pv: l.pv, s: scoreFor(l, stm) }));
}
/** the score for `color` after a move has been made, and the engine's line from there */
async function after(e: UciEngine, fen: string, move: string, depth: number, color: 'w' | 'b'): Promise<{ s: number; pv: string[] } | null> {
  const c = new Chess(fen); if (!tryUci(c, move)) return null;
  if (c.isGameOver()) return null;
  const a = await e.analyze(c.fen(), { depth, multipv: 1 });
  return a.lines.length ? { s: scoreFor(a.lines[0], color), pv: a.lines[0].pv } : null;
}
/** a line made at least `n` plies long with a shallow search; null when it cannot be played or the game ends first */
async function extend(e: UciEngine, fen: string, line: string[], n: number): Promise<string[] | null> {
  const c = new Chess(fen); const moves = line.slice(0, n);
  for (let i = 0; i < n; i++) {
    if (i >= moves.length) {
      if (c.isGameOver()) return null;
      const more = await multi(e, c.fen(), 10, 1); if (!more.length) return null;
      moves.push(...more[0].pv.slice(0, n - i));
    }
    if (!tryUci(c, moves[i])) return null;
  }
  return moves;
}

interface Counts { p: number; m: number; r: number; q: number }
/** men of the side minus men of the other side, by kind */
export function balance(fen: string, side: 'w' | 'b'): Counts {
  const b = fen.split(' ')[0]; const n = (ch: string) => b.split(ch).length - 1;
  const w = { p: n('P'), m: n('N') + n('B'), r: n('R'), q: n('Q') }, k = { p: n('p'), m: n('n') + n('b'), r: n('r'), q: n('q') };
  const me = side === 'w' ? w : k, op = side === 'w' ? k : w;
  return { p: me.p - op.p, m: me.m - op.m, r: me.r - op.r, q: me.q - op.q };
}
export const points = (k: Counts) => k.p + 3 * k.m + 5 * k.r + 9 * k.q;
const same = (a: Counts, b: Counts) => a.p === b.p && a.m === b.m && a.r === b.r && a.q === b.q;
/** different kinds of material on the two sides, within two points of each other */
export const unlike = (fen: string) => { const d = balance(fen, 'w'); return (d.m !== 0 || d.r !== 0 || d.q !== 0) && Math.abs(points(d)) <= 2; };
/** the balance for `side` after `n` plies of a line; null when the line is shorter or cannot be played */
function balanceAfter(fen: string, line: string[], n: number, side: 'w' | 'b'): Counts | null {
  const c = new Chess(fen); if (line.length < n) return null;
  for (const u of line.slice(0, n)) if (!tryUci(c, u)) return null;
  return balance(c.fen(), side);
}
/** a fair "take the pawn or build" position: after the capture and the reply the mover is exactly the pawn ahead
 *  (so the capture is neither a sacrifice nor taken back at once), and the move it is compared with is not a capture too */
export function cashFair(x: { fen: string; line: string[]; best: string }): boolean {
  const side = x.fen.split(' ')[1] as 'w' | 'b'; const d0 = balance(x.fen, side), b2 = balanceAfter(x.fen, x.line, 2, side);
  if (!b2 || !same(b2, { ...d0, p: d0.p + 1 })) return false;
  const m = tryUci(new Chess(x.fen), x.best);
  return !!m && !m.captured;
}
/** a middlegame: at least fourteen men, and each side has two pieces besides king and pawns */
export function middlegame(fen: string): boolean {
  const board = fen.split(' ')[0];
  return (board.match(/[a-zA-Z]/g) ?? []).length >= 14 && (board.match(/[NBRQ]/g) ?? []).length >= 2 && (board.match(/[nbrq]/g) ?? []).length >= 2;
}
/** true when the move leaves a knight, bishop, rook or queen of the other side en prise: the reply to it is then mostly a rescue */
export function attacksPiece(fen: string, u: string): boolean {
  const c = new Chess(fen); if (!tryUci(c, u)) return false;
  return piecesEnPrise(c.fen(), c.turn()).length > 0;
}
/** neither a capture nor a promotion nor a check */
export function quietMove(fen: string, u: string): boolean {
  const c = new Chess(fen); const m = tryUci(c, u);
  return !!m && !m.captured && !m.promotion && !c.inCheck();
}

async function mine() {
  const seed = +(opt('seed') ?? '1'), games = +(opt('games') ?? '40');
  // --only hold,cash,unbal: look for these kinds alone, which lets most positions go by without a search
  const only = opt('only')?.split(','); const on = (k: (typeof SETS)[number]) => !only || only.includes(k) || (k === 'asks' && only.includes('problems'));
  /** --only problems: "which move asks more" for the side that stands worse alone, the scarcest kind */ const worseOnly = !!only?.includes('problems');
  const rand = rng(seed * 104729 + 11);
  const taught = lessonPositions(); const seen = new Set<string>();
  const e = createNodeEngine(); await e.init();
  const out: Part = { crit: [], hold: [], cash: [], asks: [], unbal: [] };
  const count: Record<string, number> = {}; const t0 = Date.now();
  const bump = (k: string) => { count[k] = (count[k] ?? 0) + 1; };
  const file = opt('out') ?? `/tmp/prac/part-${seed}.json`;
  mkdirSync(dirname(file), { recursive: true });
  for (let g = 0; g < games; g++) {
    const start = playLine(new Chess().fen(), ALL_STARTS[(g + seed * 11) % ALL_STARTS.length]);
    if (!start.ok) throw new Error(start.error);
    const c = new Chess(start.fens[start.fens.length - 1]);
    const style = { w: { depth: [5, 7, 9][Math.floor(rand() * 3)], temp: [30, 60, 100][Math.floor(rand() * 3)] }, b: { depth: [5, 7, 9][Math.floor(rand() * 3)], temp: [30, 60, 100][Math.floor(rand() * 3)] } };
    e.newGame();
    let ply = 0, gone = 0;
    while (!c.isGameOver() && ply < 110 && gone < 4) {
      const stm = c.turn(); const st = style[stm];
      const a = await e.analyze(c.fen(), { depth: st.depth, multipv: 4 });
      if (!a.lines.length) break;
      const top0 = scoreFor(a.lines[0], stm);
      gone = Math.abs(top0) > 700 ? gone + 1 : 0;
      const weights = a.lines.map((l) => Math.exp((scoreFor(l, stm) - top0) / st.temp));
      let pick = a.lines[0]; let x = rand() * weights.reduce((s, w) => s + w, 0);
      for (let i = 0; i < weights.length; i++) { x -= weights[i]; if (x <= 0) { pick = a.lines[i]; break; } }
      const prev = uci(c, pick.pv[0]); ply++;
      /** roughly how the side now to move stands, from the shallow search that chose the last move */ const rough = -scoreFor(pick, stm);
      const fen = c.fen(); const plies = start.moves.length + ply;
      if (c.isGameOver() || c.inCheck() || prev.captured || ply < 4) continue;
      if (seen.has(key(fen)) || taught.has(key(fen)) || !middlegame(fen)) continue;
      const M = c.turn(); const legal = c.moves({ verbose: true }); if (legal.length < 6) continue;
      const toUci = (m: { from: string; to: string; promotion?: string }) => m.from + m.to + (m.promotion ?? '');
      const d0 = balance(fen, M); const pts = points(d0);
      if (only && !((on('unbal') && unlike(fen) && Math.abs(rough) <= 300) || (on('hold') && pts >= 1 && pts <= 5 && rough >= 50) || (on('cash') && pts === 0 && rough >= 20 && legal.some((m) => m.captured === 'p')) || on('crit') || (worseOnly ? rough <= -40 && rough >= -420 : on('asks')))) continue;
      const base = await multi(e, fen, 12, 5); if (base.length < 5) continue;
      const s1 = base[0].s, s2 = base[1].s;
      const id = (p: string, n: number) => `${p}${seed}-${n + 1}`;
      const take = () => { seen.add(key(fen)); };

      // ---- unlike material: one move is best and the material stays as it is ----
      if (on('unbal') && unlike(fen) && Math.abs(s1) <= 170 && s1 - s2 >= 40) {
        const a14 = await multi(e, fen, 14, 2), a18 = a14.length > 1 && a14[0].move === base[0].move && a14[0].s - a14[1].s >= 40 ? await multi(e, fen, 18, 2) : [];
        if (a18.length > 1 && a18[0].move === base[0].move && a18[0].s - a18[1].s >= 50 && Math.abs(a18[0].s) <= 150) {
          const line = await extend(e, fen, a18[0].pv, 6); const b4 = line && balanceAfter(fen, line, 4, M);
          if (line && b4 && same(b4, d0)) {
            out.unbal.push({ id: id('ub', out.unbal.length), fen, solution: [a18[0].move], themes: ['unbalanced'], rating: 1800, plies, source: 'generated', kind: 'unbal', score: a18[0].s, gap: a18[0].s - a18[1].s, alt: a18[1].move, altLine: a18[1].pv.slice(1, 7), line: line.slice(0, 8) });
            bump('unbal'); take(); continue;
          }
        }
      }

      // ---- keep the advantage: ahead in material, and one quiet move keeps what the rest let slip ----
      if (on('hold') && pts >= 1 && pts <= 5 && s1 >= 120 && s1 <= 700 && s1 - s2 >= 100 && quietMove(fen, base[0].move)) {
        const a14 = await multi(e, fen, 14, 2), a18 = a14.length > 1 && a14[0].move === base[0].move && a14[0].s - a14[1].s >= 80 ? await multi(e, fen, 18, 2) : [];
        if (a18.length > 1 && a18[0].move === base[0].move && a18[0].s - a18[1].s >= 100 && a18[0].s >= 120 && a18[0].s <= 700) {
          const item: HoldOut = { id: id('ho', out.hold.length), fen, solution: [a18[0].move], themes: ['hold'], rating: 1800, plies, source: 'generated', kind: 'hold', score: a18[0].s, gap: Math.min(1500, a18[0].s - a18[1].s), alt: a18[1].move, altLine: a18[1].pv.slice(1, 7), line: a18[0].pv.slice(0, 8), ahead: pts };
          const flip = withTurn(fen, other(M));
          if (flip) {
            const t = await multi(e, flip.fen(), 14, 1);
            // a pass would leave the mover with -t.s: store the threat when that is at least a pawn less than the move keeps
            if (t.length && a18[0].s - -t[0].s >= 100) { item.threat = t[0].move; item.threatLine = t[0].pv.slice(1, 6); }
          }
          out.hold.push(item); bump(item.threat ? 'hold-threat' : 'hold'); take(); continue;
        }
      }

      // ---- cash in or keep building: a pawn can be taken; is now the time? ----
      if (on('cash') && pts === 0 && s1 >= 70 && s1 <= 350) {
        let done = false; bump('~cash-tried');
        for (const x of legal.filter((m) => m.captured === 'p' && !m.promotion).slice(0, 3)) {
          const xu = toUci(x); const inBase = base.find((l) => l.move === xu);
          if (xu === base[0].move && s1 - s2 >= 50) {
            const a16 = await multi(e, fen, 16, 2);
            if (a16.length < 2 || a16[0].move !== xu || a16[0].s - a16[1].s < 50 || a16[0].s < 70 || a16[0].s > 350) continue;
            const line = await extend(e, fen, a16[0].pv, 6), alt = await extend(e, fen, a16[1].pv, 4);
            const b4 = line && balanceAfter(fen, line, 4, M), b6 = line && balanceAfter(fen, line, 6, M), o4 = alt && balanceAfter(fen, alt, 4, M);
            const up = (b: Counts | null | undefined) => !!b && b.p === d0.p + 1 && b.m === d0.m && b.r === d0.r && b.q === d0.q;
            if (!up(b4) || !up(b6) || !o4 || points(o4) > 0 || !cashFair({ fen, line: line!, best: a16[1].move })) continue;
            out.cash.push({ id: id('ca', out.cash.length), fen, move: xu, cash: true, loss: 0, score: a16[0].s, best: a16[1].move, bestLine: alt!.slice(0, 7), gap: a16[0].s - a16[1].s, line: line!.slice(0, 8), plies, rating: 1800, source: 'generated' });
            bump('cash-take'); done = true; break;
          }
          const sx = inBase ? inBase.s : (await after(e, fen, xu, 12, M))?.s;
          if (sx === undefined || s1 - sx < 70 || sx < -250 || base[0].move === xu) continue;
          const best16 = await multi(e, fen, 16, 1), x16 = await after(e, fen, xu, 16, M);
          if (!best16.length || !x16 || best16[0].move === xu || best16[0].s < 70 || best16[0].s > 350 || best16[0].s - x16.s < 70) continue;
          const line = await extend(e, fen, [xu, ...x16.pv], 6), bl = await extend(e, fen, best16[0].pv, 4);
          const x2 = line && balanceAfter(fen, line, 2, M), o4 = bl && balanceAfter(fen, bl, 4, M);
          // the pawn is not taken back at once, and the first choice is not itself a win of material
          if (!x2 || points(x2) !== 1 || !o4 || points(o4) > 0 || !cashFair({ fen, line: line!, best: best16[0].move })) continue;
          out.cash.push({ id: id('ca', out.cash.length), fen, move: xu, cash: false, loss: best16[0].s - x16.s, score: best16[0].s, best: best16[0].move, bestLine: bl!.slice(0, 7), line: line!.slice(0, 8), plies, rating: 1800, source: 'generated' });
          bump('cash-build'); done = true; break;
        }
        if (done) { take(); continue; }
      }

      // ---- which move asks more: two moves of the same value, one of which leaves a single good reply ----
      const close = base.filter((l) => s1 - l.s <= 25).slice(0, 4);
      if (on('asks') && close.length >= 2 && s1 >= -350 && s1 <= (worseOnly ? -70 : 250)) {
        let ask: { l: Line; R: Line[] } | null = null, wide: { l: Line; R: Line[] } | null = null;
        // first a cheap look for a move that leaves one reply; only then the wider look at the other moves
        for (const l of close) {
          const d = new Chess(fen); const m = tryUci(d, l.move); if (!m || d.isGameOver() || m.captured || d.inCheck() || attacksPiece(fen, l.move)) continue;
          const R = await multi(e, d.fen(), 12, 2);
          if (R.length >= 2 && R[0].s - R[1].s >= 100 && quietMove(d.fen(), R[0].move)) { ask = { l, R }; break; }
        }
        for (const l of ask ? close : []) {
          if (l === ask!.l) continue;
          const d = new Chess(fen); if (!tryUci(d, l.move) || d.isGameOver()) continue;
          const R = await multi(e, d.fen(), 12, 5);
          if (R.length >= 3 && R[0].s - R[2].s <= 30) { wide = { l, R }; break; }
        }
        bump(`~asks-tried`); if (ask) bump('~asks-narrow'); if (wide) bump('~asks-wide');
        if (ask && wide) {
          const sa = await after(e, fen, ask.l.move, 16, M), sb = await after(e, fen, wide.l.move, 16, M);
          const fa = new Chess(fen); uci(fa, ask.l.move); const fb = new Chess(fen); uci(fb, wide.l.move);
          const Ra = sa && sb && Math.abs(sa.s - sb.s) <= 25 ? await multi(e, fa.fen(), 15, 2) : [];
          const Rb = Ra.length > 1 && Ra[0].move === ask.R[0].move && Ra[0].s - Ra[1].s >= 100 ? await multi(e, fb.fen(), 15, 5) : [];
          if (!(sa && sb && Math.abs(sa.s - sb.s) <= 25)) bump('~asks-fail-equal'); else if (!Ra.length || Ra[0].move !== ask.R[0].move || Ra[0].s - Ra[1].s < 100) bump('~asks-fail-only'); else if (!(Rb.length >= 3 && Rb[0].s - Rb[2].s <= 35)) bump('~asks-fail-wide');
          if (sa && sb && Rb.length >= 3 && Rb[0].s - Rb[2].s <= 35) {
            const best = Math.max(sa.s, sb.s);
            out.asks.push({
              id: id('as', out.asks.length), fen, ask: ask.l.move, wide: wide.l.move, scoreAsk: sa.s, scoreWide: sb.s,
              only: Ra[0].move, onlyLine: Ra[0].pv.slice(1, 6), next: Ra[1].move, nextCost: Math.min(1500, Ra[0].s - Ra[1].s), nextLine: Ra[1].pv.slice(1, 6),
              replies: Rb.filter((r) => Rb[0].s - r.s <= 35).map((r) => ({ move: r.move, cost: Rb[0].s - r.s })),
              stand: best <= -80 ? 'worse' : best >= 80 ? 'better' : 'level', plies, rating: 1800, source: 'generated',
            });
            bump(`asks-${best <= -80 ? 'worse' : best >= 80 ? 'better' : 'level'}`); take(); continue;
          }
        }
      }

      // ---- one move, or several? ----
      if (on('crit') && s1 - s2 >= 110 && Math.abs(s1) <= 300 && quietMove(fen, base[0].move)) {
        const a14 = await multi(e, fen, 14, 2), a18 = a14.length > 1 && a14[0].move === base[0].move && a14[0].s - a14[1].s >= 100 ? await multi(e, fen, 18, 2) : [];
        if (a18.length > 1 && a18[0].move === base[0].move && a18[0].s - a18[1].s >= 120 && Math.abs(a18[0].s) <= 300) {
          out.crit.push({ id: id('cr', out.crit.length), fen, one: true, best: a18[0].move, line: a18[0].pv.slice(0, 8), score: a18[0].s, second: a18[1].move, secondLine: a18[1].pv.slice(1, 7), gap: Math.min(1500, a18[0].s - a18[1].s), plies, rating: 1800, source: 'generated' });
          bump('crit-one'); take(); continue;
        }
      } else if (on('crit') && base[0].s - base[3].s <= 25 && Math.abs(s1) <= 150 && rand() < 0.12) {
        const a16 = await multi(e, fen, 16, 5);
        if (a16.length >= 4 && a16[0].s - a16[3].s <= 30 && Math.abs(a16[0].s) <= 150) {
          out.crit.push({ id: id('cr', out.crit.length), fen, one: false, best: a16[0].move, line: a16[0].pv.slice(0, 8), score: a16[0].s, good: a16.filter((l) => a16[0].s - l.s <= 30).map((l) => ({ move: l.move, score: l.s })), plies, rating: 1800, source: 'generated' });
          bump('crit-several'); take(); continue;
        }
      }
    }
    if ((g + 1) % 5 === 0 || g === games - 1) {
      writeFileSync(file, JSON.stringify(out));
      console.log(`[prac ${seed}] game ${g + 1}/${games}: ${JSON.stringify(count)}, ${Math.round((Date.now() - t0) / 1000)}s`);
    }
  }
  writeFileSync(file, JSON.stringify(out));
  e.terminate(); // last: ending the WASM engine ends the process
}

const squares = (fen: string) => fen.split(' ')[0].replace(/\d/g, (d) => '.'.repeat(+d)).replace(/\//g, '');
const apart = (a: string, b: string) => { const x = squares(a), y = squares(b); let n = 0; for (let i = 0; i < 64; i++) if (x[i] !== y[i]) n++; return n; };
/** drops a position that is within a few moves of one of the four kept before it in the same search */
function thin<T extends { fen: string }>(xs: T[]): T[] {
  const kept: T[] = [];
  for (const x of xs) if (!kept.slice(-4).some((y) => apart(x.fen, y.fen) <= 12)) kept.push(x);
  return kept;
}
/** caps: each answer of a decision, and each set of positions to solve */
const MAX_EACH = 120, MAX_FIND = 240;
function merge() {
  const bank = JSON.parse(readFileSync(BANK, 'utf8')) as Record<string, unknown> & Partial<Part>;
  const parts = files.map((f) => JSON.parse(readFileSync(f, 'utf8')) as Part);
  const taught = lessonPositions();
  const order = (a: { id: string }, b: { id: string }) => a.id.localeCompare(b.id, 'en', { numeric: true });
  // positions of every other practice set are taken already
  const used = new Set<string>();
  const walk = (v: unknown): void => { if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { if (k === 'fen' && typeof x === 'string') used.add(key(x)); else walk(x); } };
  for (const [k, v] of Object.entries(bank)) if (!(SETS as readonly string[]).includes(k)) walk(v);
  const uniq = <T extends { id: string; fen: string }>(xs: T[]) => xs.sort(order).filter((x) => !taught.has(key(x.fen)) && !used.has(key(x.fen)) && (used.add(key(x.fen)), true));
  const even = <T extends { id: string }>(yes: T[], no: T[]) => { const n = Math.min(yes.length, no.length, MAX_EACH); return [...yes.slice(0, n), ...no.slice(0, n)].sort(order); };
  const hold = uniq(parts.flatMap((p) => thin(p.hold ?? []))), unbal = uniq(parts.flatMap((p) => thin(p.unbal ?? [])));
  const cash = uniq(parts.flatMap((p) => thin((p.cash ?? []).filter(cashFair)))), asks = uniq(parts.flatMap((p) => thin((p.asks ?? []).filter((x) => !attacksPiece(x.fen, x.ask))))), crit = uniq(parts.flatMap((p) => thin(p.crit ?? [])));
  bank.hold = hold.slice(0, MAX_FIND); bank.unbal = unbal.slice(0, MAX_FIND);
  bank.cash = even(cash.filter((x) => x.cash), cash.filter((x) => !x.cash));
  bank.crit = even(crit.filter((x) => x.one), crit.filter((x) => !x.one));
  bank.asks = asks.slice(0, MAX_FIND);
  writeFileSync(BANK, JSON.stringify(bank));
  const by = <T,>(xs: T[], f: (x: T) => string) => { const c: Record<string, number> = {}; for (const x of xs) c[f(x)] = (c[f(x)] ?? 0) + 1; return c; };
  console.log(`one move or several: ${bank.crit.length} of ${crit.length}`, by(crit, (x) => (x.one ? 'one' : 'several')));
  console.log(`keep the advantage: ${bank.hold.length} of ${hold.length}`, by(hold, (x) => (x.threat ? 'threat' : 'no threat')));
  console.log(`take the pawn or build: ${bank.cash.length} of ${cash.length}`, by(cash, (x) => (x.cash ? 'take' : 'build')));
  console.log(`which move asks more: ${bank.asks.length} of ${asks.length}`, by(asks, (x) => x.stand));
  console.log(`unlike material: ${bank.unbal.length} of ${unbal.length}`);
}

function check() {
  for (const l of ALL_STARTS) { const r = playLine(new Chess().fen(), l); if (!r.ok) throw new Error(`${l}: ${r.error}`); }
  console.log(`${ALL_STARTS.length} opening lines are legal (${LINES.length} main lines, ${STARTS.length} sharp openings)`);
}

if (flag('mine')) mine();
else if (flag('merge')) merge();
else if (flag('check')) check();
else console.log('use --check, --mine or --merge');

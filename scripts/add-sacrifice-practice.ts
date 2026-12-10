/**
 * Practice positions for the positional sacrifices module of the 1600–1800 stage (b4-m4).
 *
 * The engine plays openings against itself at reduced strength: main lines in which pawn and exchange sacrifices are
 * typical, the gambits of the evaluation module's kind, and the sharp openings of the tactics modules. Positions are
 * taken only when they are quiet: nobody is in check and the last move was not a capture.
 *
 * "Given" means given at once and not won back. A move gives a pawn (or the exchange: a rook for a bishop or knight,
 * with or without a pawn in return) when, in the engine's line after it, the mover is behind by about that much two
 * full moves later, and by exactly that and nothing else six, eight and ten plies in. So a pawn that comes
 * back within five moves is not a sacrifice here, and neither is a move that loses more.
 *
 *   psacs       find the sacrifice. The engine's first choice at depths 10, 14 and 18 gives a pawn or the exchange,
 *               leaves the mover between 0.3 worse and 3.0 better, and is at least 0.4 of a pawn better than the
 *               second choice, which keeps the material (six plies into its line the mover has lost nothing).
 *               The upper limit keeps out combinations that simply win.
 *   psacq       sound or not? A pawn or exchange sacrifice is proposed. Sound: within a quarter of a pawn of the
 *               engine's first choice at depth 16, and the mover is no more than 0.3 worse. Not sound: between 0.9
 *               and 3.5 pawns worse than the first choice, in a position that was not already bad: the material is
 *               gone and nothing came for it. Either way the best other move keeps the material, so the pawn or
 *               the exchange is given by this move and was not being lost anyway. The offers are of plain
 *               forms: a pawn advanced to where it can be taken; a rook taking a defended bishop or knight; a rook
 *               moved to a defended square where a bishop or knight can take it.
 *   shut        a piece with no safe move (the count is in src/chess/restricted.ts). Exactly one knight, bishop or
 *               rook on the board has none, material is level within a point, the engine has the other side at
 *               least 0.7 better at depth 14, and four moves into the engine's line the piece has not moved and
 *               still has no safe move.
 *
 *   npx tsx scripts/add-sacrifice-practice.ts --check
 *   npx tsx scripts/add-sacrifice-practice.ts --mine --seed 1 --games 300 --out /tmp/psac/part-1.json   (one process per seed)
 *   npx tsx scripts/add-sacrifice-practice.ts --refine /tmp/psac/part-1.json --out /tmp/psac/fine-1.json   (checks every find again, a minute or two)
 *   npx tsx scripts/add-sacrifice-practice.ts --merge /tmp/psac/fine-*.json
 *
 * The merge leaves out every position a lesson shows or reaches and every position of another practice set, keeps
 * the first of a run of positions a few moves apart in one game, and keeps the two answers of "sound or not?" equal
 * in number for pawns and for exchanges separately.
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { Chess, playLine, type Square } from '../src/chess/core';
import { material } from '../src/chess/insight';
import { shutIn } from '../src/chess/restricted';
import { LESSONS } from '../src/content/index';
import { createNodeEngine } from '../src/engine/node';
import { scoreFor, type UciEngine } from '../src/engine/uci';
import { STARTS } from './sharp-starts';
import { moveOrderPositions, stepStart } from './lesson-source-positions';

export type Given = 'pawn' | 'exchange';
export interface PsacOut {
  id: string; fen: string; solution: string[]; themes: ['pawn-sac' | 'exchange-sac']; rating: number; plies: number; source: 'generated'; kind: 'psac';
  /** the engine's score for the side to move after the sacrifice, and how far the second choice is behind */ score: number; gap: number;
  /** the second choice and the line after it */ alt: string; altLine: string[];
  /** the engine's line, starting with the sacrifice */ line: string[];
}
export interface PsacDecisionOut {
  id: string; fen: string; move: string; what: Given; sound: boolean; /** the engine's score for the mover after the move */ score: number;
  /** centipawns worse than the first choice (0 when it is the first choice) */ loss: number; /** the best move that keeps the material, and the line after it */ best: string; bestLine: string[]; /** the move and the engine's line after it */ line: string[]; plies: number; rating: number; source: 'generated';
}
export interface ShutOut {
  id: string; fen: string; square: string; piece: 'n' | 'b' | 'r'; side: 'w' | 'b'; /** the piece's legal moves, none of them safe */ legal: string[];
  /** the engine's score for the other side, and its line */ score: number; line: string[]; plies: number; source: 'generated';
}
interface Part { psacs: PsacOut[]; psacq: PsacDecisionOut[]; shut: ShutOut[] }

/** main lines in which a pawn or the exchange is often given for position */
export const LINES = [
  '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.O-O-O', '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.Bc4 Bd7 10.O-O-O Rc8 11.Bb3',
  '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6 6.Be3 e5 7.Nb3 Be6 8.f3 Be7 9.Qd2 O-O 10.O-O-O', '1.e4 c5 2.Nf3 e6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 d6 6.Be2 Be7 7.O-O O-O 8.f4 Nc6 9.Be3',
  '1.e4 c5 2.Nf3 Nc6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 e5 6.Ndb5 d6 7.Bg5 a6 8.Na3 b5', '1.e4 c5 2.Nf3 e6 3.d4 cxd4 4.Nxd4 Nc6 5.Nc3 Qc7 6.Be3 a6',
  '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6 6.Bg5 e6 7.f4 Qb6 8.Qd2 Qxb2 9.Rb1 Qa3',
  '1.d4 Nf6 2.c4 c5 3.d5 b5 4.cxb5 a6 5.bxa6 g6 6.Nc3 Bxa6 7.e4 Bxf1 8.Kxf1 d6 9.Nf3 Bg7 10.g3 O-O 11.Kg2 Nbd7', '1.d4 Nf6 2.c4 c5 3.d5 b5 4.cxb5 a6 5.bxa6 g6 6.Nc3 Bxa6 7.Nf3 d6 8.g3 Bg7 9.Bg2 Nbd7 10.O-O O-O',
  '1.d4 Nf6 2.c4 c5 3.d5 e6 4.Nc3 exd5 5.cxd5 d6 6.e4 g6 7.Nf3 Bg7 8.Be2 O-O 9.O-O Re8', '1.d4 Nf6 2.c4 e6 3.Nf3 c5 4.d5 b5',
  '1.d4 Nf6 2.c4 g6 3.Nc3 Bg7 4.e4 d6 5.Nf3 O-O 6.Be2 e5 7.O-O Nc6 8.d5 Ne7', '1.d4 Nf6 2.c4 g6 3.Nc3 Bg7 4.e4 d6 5.f3 O-O 6.Be3 e5 7.d5',
  '1.d4 Nf6 2.c4 g6 3.Nc3 d5 4.cxd5 Nxd5 5.e4 Nxc3 6.bxc3 Bg7 7.Bc4 c5 8.Ne2 Nc6 9.Be3 O-O 10.O-O',
  '1.d4 Nf6 2.c4 e6 3.g3 d5 4.Bg2 dxc4 5.Nf3 a6 6.O-O Nc6', '1.d4 Nf6 2.c4 e6 3.g3 d5 4.Bg2 Be7 5.Nf3 O-O 6.O-O dxc4 7.Qc2 a6',
  '1.d4 Nf6 2.c4 e6 3.Nc3 Bb4 4.e3 O-O 5.Bd3 d5 6.Nf3 c5 7.O-O Nc6', '1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.cxd5 exd5 5.Bg5 Be7 6.e3 O-O 7.Bd3 Nbd7 8.Qc2 Re8',
  '1.d4 d5 2.c4 c6 3.Nf3 Nf6 4.Nc3 e6 5.e3 Nbd7 6.Bd3 dxc4 7.Bxc4 b5 8.Bd3 Bb7', '1.d4 Nf6 2.c4 e6 3.Nf3 b6 4.g3 Ba6 5.b3 Bb4+ 6.Bd2 Be7 7.Bg2 c6',
  '1.e4 e6 2.d4 d5 3.Nc3 Bb4 4.e5 c5 5.a3 Bxc3+ 6.bxc3 Ne7 7.Qg4 Qc7 8.Qxg7 Rg8 9.Qxh7 cxd4', '1.e4 e6 2.d4 d5 3.Nc3 Nf6 4.e5 Nfd7 5.f4 c5 6.Nf3 Nc6 7.Be3',
  '1.e4 e6 2.d4 d5 3.e5 c5 4.c3 Nc6 5.Nf3 Qb6 6.Bd3 cxd4 7.cxd4 Bd7 8.O-O Nxd4 9.Nxd4 Qxd4 10.Nc3',
  '1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.Ba4 Nf6 5.O-O Be7 6.Re1 b5 7.Bb3 O-O 8.c3 d5 9.exd5 Nxd5 10.Nxe5 Nxe5 11.Rxe5 c6', '1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.Ba4 Nf6 5.O-O Be7 6.Re1 b5 7.Bb3 d6 8.c3 O-O 9.h3 Na5 10.Bc2 c5 11.d4',
  '1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d3 d6 6.O-O O-O 7.Re1 a6', '1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.b4 Bxb4 5.c3 Ba5 6.d4 exd4 7.O-O',
  '1.c4 e5 2.Nc3 Nf6 3.Nf3 Nc6 4.g3 d5 5.cxd5 Nxd5 6.Bg2 Nb6 7.O-O Be7', '1.e4 c6 2.d4 d5 3.e5 Bf5 4.Nf3 e6 5.Be2 c5 6.Be3',
  '1.d4 Nf6 2.c4 e6 3.g3 d5 4.Bg2 dxc4 5.Nf3 a6 6.O-O b5', '1.e4 c5 2.d4 cxd4 3.c3 dxc3 4.Nxc3 Nc6 5.Nf3 d6 6.Bc4 e6 7.O-O',
  '1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.Ng5 d5 5.exd5 Na5 6.Bb5+ c6 7.dxc6 bxc6 8.Be2 h6 9.Nf3 e4', '1.d4 d5 2.c4 e5 3.dxe5 d4 4.Nf3 Nc6 5.g3',
];
const ALL_STARTS = [...LINES, ...STARTS];

const args = process.argv.slice(2);
const flag = (n: string) => args.includes(`--${n}`);
const opt = (n: string) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };
const files = args.filter((a, i) => !a.startsWith('--') && !['--seed', '--games', '--out'].includes(args[i - 1] ?? ''));
const BANK = new URL('../src/content/data/practice.generated.json', import.meta.url);
const key = (fen: string) => fen.split(' ').slice(0, 4).join(' ');
const cap = (n: number, lim = 1500) => Math.max(-lim, Math.min(lim, Math.round(n)));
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

interface Counts { p: number; m: number; r: number; q: number }
/** men of the side minus men of the other side, by kind */
function balance(c: Chess, side: 'w' | 'b'): Counts {
  const b = c.fen().split(' ')[0]; const n = (ch: string) => b.split(ch).length - 1;
  const w = { p: n('P'), m: n('N') + n('B'), r: n('R'), q: n('Q') }, k = { p: n('p'), m: n('n') + n('b'), r: n('r'), q: n('q') };
  const me = side === 'w' ? w : k, op = side === 'w' ? k : w;
  return { p: me.p - op.p, m: me.m - op.m, r: me.r - op.r, q: me.q - op.q };
}
function givenBetween(a: Counts, b: Counts): Given | null {
  const d = { p: b.p - a.p, m: b.m - a.m, r: b.r - a.r, q: b.q - a.q };
  if (d.q) return null;
  if (!d.r && !d.m && d.p === -1) return 'pawn';
  if (d.r === -1 && d.m === 1 && (d.p === 0 || d.p === 1)) return 'exchange';
  return null;
}
const points = (k: Counts) => k.p + 3 * k.m + 5 * k.r + 9 * k.q;
/**
 * A sacrifice leaves the giver behind. Before it, the mover is level or a point behind in the usual count (pawn 1, bishop and
 * knight 3, rook 5, queen 9), or, for the exchange, at most one point ahead. Giving back material one is ahead by is another subject.
 */
export function startOk(fen: string, what: Given): boolean {
  const c = new Chess(fen); const pts = points(balance(c, c.turn()));
  return pts >= -1 && pts <= (what === 'exchange' ? 1 : 0);
}
/**
 * A middlegame, and a line that goes somewhere: each side has at least three pieces besides king and pawns, and no position
 * comes twice in the line (a sacrifice whose point is a draw by repetition is a different subject).
 */
export function fits(fen: string, line: string[]): boolean {
  const board = fen.split(' ')[0];
  if ((board.match(/[NBRQ]/g) ?? []).length < 3 || (board.match(/[nbrq]/g) ?? []).length < 3) return false;
  const c = new Chess(fen); const seen = new Set([key(fen)]);
  for (const u of line) { if (!tryUci(c, u)) return false; const k = key(c.fen()); if (seen.has(k)) return false; seen.add(k); }
  return true;
}
/** true when, six plies into the line, the side to move at the start has no less material than it started with (no engine: the line must hold six moves) */
export function keepsMaterial(fen: string, line: string[]): boolean {
  const c = new Chess(fen); const side = c.turn(); const start = points(balance(c, side));
  if (line.length < 6) return false;
  for (const u of line.slice(0, 6)) if (!tryUci(c, u)) return false;
  return points(balance(c, side)) >= start;
}
/**
 * What the mover has given, or null. The line is made longer with a shallow search when it is too short.
 * Given means: two full moves in, the mover is already behind by that much (the offer was taken at once), and six,
 * eight and ten plies in the mover is behind by exactly a pawn, or exactly the exchange, each time.
 */
const PLIES = +(process.env.PSAC_PLIES ?? '10');
async function givenLine(e: UciEngine, fen: string, line: string[]): Promise<{ what: Given; moves: string[] } | null> {
  const c = new Chess(fen); const side = c.turn(); const start = balance(c, side);
  const moves = line.slice(0, PLIES); let what: Given | null = null; let at4 = 0;
  for (let i = 0; i < PLIES; i++) {
    if (i >= moves.length) {
      if (c.isGameOver()) return null;
      const more = await multi(e, c.fen(), 12, 1); if (!more.length) return null;
      moves.push(...more[0].pv.slice(0, PLIES - i));
    }
    if (!tryUci(c, moves[i])) return null;
    if (i === 3) at4 = points(balance(c, side)) - points(start);
    if (i >= 5 && i % 2 === 1) {
      const g = givenBetween(start, balance(c, side));
      if (!g || (what && g !== what)) return null;
      what = g;
    }
  }
  if (c.inCheck() || !what) return null;
  const end = points(balance(c, side)) - points(start);
  return at4 <= -1 && at4 >= end - 1 && at4 <= end + 1 ? { what, moves } : null;
}
const givenIn = async (e: UciEngine, fen: string, line: string[]): Promise<Given | null> => (await givenLine(e, fen, line))?.what ?? null;

async function mine() {
  const seed = +(opt('seed') ?? '1'), games = +(opt('games') ?? '40'); const onlyExchange = opt('only') === 'exchange';
  const rand = rng(seed * 7919 + 3);
  // --starts <pattern>: only the opening lines that match, for a run aimed at one kind of position
  const starts = opt('starts') ? ALL_STARTS.filter((l) => new RegExp(opt('starts')!).test(l)) : ALL_STARTS;
  if (!starts.length) throw new Error('no opening line matches --starts');
  console.log(`[psac ${seed}] ${starts.length} opening lines`);
  const taught = lessonPositions(); const seen = new Set<string>();
  const e = createNodeEngine(); await e.init();
  const out: Part = { psacs: [], psacq: [], shut: [] };
  const count: Record<string, number> = {}; const t0 = Date.now();
  const bump = (k: string) => { count[k] = (count[k] ?? 0) + 1; };
  const file = opt('out') ?? `/tmp/psac/part-${seed}.json`;
  mkdirSync(dirname(file), { recursive: true });
  for (let g = 0; g < games; g++) {
    const start = playLine(new Chess().fen(), starts[(g + seed * 7) % starts.length]);
    if (!start.ok) throw new Error(start.error);
    const c = new Chess(start.fens[start.fens.length - 1]);
    const style = { w: { depth: [5, 7, 9][Math.floor(rand() * 3)], temp: [30, 60, 100][Math.floor(rand() * 3)] }, b: { depth: [5, 7, 9][Math.floor(rand() * 3)], temp: [30, 60, 100][Math.floor(rand() * 3)] } };
    e.newGame();
    let ply = 0, gone = 0;
    while (!c.isGameOver() && ply < 100 && gone < 4) {
      const stm = c.turn(); const st = style[stm];
      const a = await e.analyze(c.fen(), { depth: st.depth, multipv: 4 });
      if (!a.lines.length) break;
      const top0 = scoreFor(a.lines[0], stm);
      gone = Math.abs(top0) > 700 ? gone + 1 : 0;
      const weights = a.lines.map((l) => Math.exp((scoreFor(l, stm) - top0) / st.temp));
      let pick = a.lines[0]; let x = rand() * weights.reduce((s, w) => s + w, 0);
      for (let i = 0; i < weights.length; i++) { x -= weights[i]; if (x <= 0) { pick = a.lines[i]; break; } }
      const prev = uci(c, pick.pv[0]); ply++;
      const fen = c.fen(); const plies = start.moves.length + ply;
      if (c.isGameOver() || c.inCheck() || prev.captured) continue;
      if (seen.has(key(fen)) || taught.has(key(fen))) continue;
      // at least sixteen men, and each side has two pieces besides king and pawns
      const board = fen.split(' ')[0]; if ((board.match(/[a-zA-Z]/g) ?? []).length < 16 || (board.match(/[NBRQ]/g) ?? []).length < 2 || (board.match(/[nbrq]/g) ?? []).length < 2) continue;
      const M = c.turn(); const legal = c.moves({ verbose: true }); if (legal.length < 5) continue;
      const toUci = (m: { from: string; to: string; promotion?: string }) => m.from + m.to + (m.promotion ?? '');
      // the exchange is offered in one of two ways: a rook takes a defended bishop or knight, or a rook goes (without taking a piece)
      // to a square where a bishop or knight can take it and something takes back
      const exch = legal.filter((m) => m.piece === 'r' && (m.captured === 'n' || m.captured === 'b' || !m.captured || m.captured === 'p')).filter((m) => {
        const d = new Chess(fen); d.move(m);
        const takers = d.moves({ verbose: true }).filter((y) => y.to === m.to && y.captured);
        if (m.captured === 'n' || m.captured === 'b') return takers.length > 0;
        return takers.length > 0 && takers.every((y) => y.piece === 'n' || y.piece === 'b') && d.attackers(m.to as Square, M).some((sq) => sq !== m.to);
      });
      // --only exchange: a run that looks for nothing else, and so passes over positions where no rook can be offered
      if (onlyExchange && (!exch.length || !startOk(fen, 'exchange'))) continue;
      const base = await multi(e, fen, 10, 3); if (base.length < 2) continue;
      const top = base[0];

      // ---- find the sacrifice: the first choice gives a pawn or the exchange, and nothing else is close ----
      if (top.s >= -40 && top.s <= 320 && top.s - base[1].s >= 25) {
        const what = await givenIn(e, fen, top.pv);
        if (what && startOk(fen, what) && (!onlyExchange || what === 'exchange')) {
          const m14 = await multi(e, fen, 14, 3);
          if (m14.length >= 2 && m14[0].move === top.move && m14[0].s - m14[1].s >= 35 && m14[0].s >= -30 && m14[0].s <= 300) {
            const m18 = await multi(e, fen, 18, 3);
            const g18 = m18.length >= 2 ? await givenLine(e, fen, m18[0].pv) : null;
            if (g18 && m18[0].move === top.move && m18[0].s - m18[1].s >= 40 && m18[0].s >= -30 && m18[0].s <= 300 && g18.what === what && keepsMaterial(fen, m18[1].pv)) {
              seen.add(key(fen));
              out.psacs.push({ id: `p${what[0]}${seed}-${out.psacs.length + 1}`, fen, solution: [top.move], themes: [what === 'pawn' ? 'pawn-sac' : 'exchange-sac'], rating: what === 'pawn' ? 1750 : 1800, plies, source: 'generated', kind: 'psac',
                score: cap(m18[0].s), gap: cap(m18[0].s - m18[1].s), alt: m18[1].move, altLine: m18[1].pv.slice(1, 7), line: g18.moves });
              bump(`find-${what}`);
              continue;
            }
          }
        }
      }

      // ---- sound or not: a pawn or the exchange is offered ----
      if (top.s >= -60 && top.s <= 300) {
        const pawns = onlyExchange ? [] : legal.filter((m) => m.piece === 'p' && !m.captured && !m.promotion).filter((m) => {
          const d = new Chess(fen); d.move(m);
          if (!d.moves({ verbose: true }).some((y) => y.to === m.to && y.captured)) return false;
          return !d.attackers(m.to as Square, M).some((s) => d.get(s)?.type === 'p');
        });
        for (const [cand, expect] of [...exch.map((m) => [m, 'exchange'] as const), ...pawns.map((m) => [m, 'pawn'] as const)]) {
          if (!startOk(fen, expect)) continue;
          const mv = toUci(cand);
          const a10 = await after(e, fen, mv, 10, M); if (!a10) continue;
          const loss10 = top.s - a10.s;
          const maybeSound = loss10 <= 40 && a10.s >= -50 && a10.s <= 320, maybeNot = loss10 >= 80 && loss10 <= 380;
          if (!maybeSound && !maybeNot) continue;
          // sacrifices that fail are common and ones that work are rare: do not spend searches on a surplus
          if (maybeNot && (count[`unsound-${expect}`] ?? 0) >= (count[`sound-${expect}`] ?? 0) + 12) continue;
          if ((await givenIn(e, fen, [mv, ...a10.pv])) !== expect) continue;
          const b16 = await multi(e, fen, 16, 2); if (!b16.length) continue;
          const a16 = b16[0].move === mv ? { s: b16[0].s, pv: b16[0].pv.slice(1) } : await after(e, fen, mv, 16, M); if (!a16) continue;
          const loss = Math.max(0, b16[0].s - a16.s);
          const sound = loss <= 25 && a16.s >= -30 && a16.s <= 300, not = loss >= 90 && loss <= 350 && b16[0].s >= -50 && b16[0].s <= 300;
          if (!sound && !not) continue;
          const g16 = await givenLine(e, fen, [mv, ...a16.pv]); if (g16?.what !== expect) continue;
          // the material must be given by this move: the best other move keeps it
          const rival = b16[0].move === mv ? b16[1] : b16[0];
          if (!rival || !keepsMaterial(fen, rival.pv)) continue;
          seen.add(key(fen));
          out.psacq.push({ id: `q${expect[0]}${seed}-${out.psacq.length + 1}`, fen, move: mv, what: expect, sound, score: cap(a16.s), loss: cap(loss), best: rival.move, bestLine: rival.pv.slice(0, 7), line: g16.moves, plies, rating: 1800, source: 'generated' });
          bump(`${sound ? 'sound' : 'unsound'}-${expect}`);
          break;
        }
        if (seen.has(key(fen))) continue;
      }

      // ---- a piece with no safe move ----
      if (plies >= 30 && !onlyExchange) {
        const shut = shutIn(fen);
        if (shut.length === 1) {
          const s = shut[0]; const better = other(s.side);
          const forBetter = (v: number) => (M === better ? v : -v);
          const mat = material(c).diff * (better === 'w' ? 1 : -1);
          if (Math.abs(mat) <= 1 && forBetter(top.s) >= 60) {
            const d14 = await multi(e, fen, 14, 1);
            if (d14.length && forBetter(d14[0].s) >= 70 && forBetter(d14[0].s) <= 600) {
              const cc = new Chess(fen); let stays = true;
              for (const u of d14[0].pv.slice(0, 8)) { if (!tryUci(cc, u)) { stays = false; break; } const p = cc.get(s.square); if (!p || p.type !== s.piece || p.color !== s.side) { stays = false; break; } }
              if (stays && d14[0].pv.length >= 6 && shutIn(cc.fen()).some((y) => y.square === s.square)) {
                seen.add(key(fen));
                out.shut.push({ id: `s${seed}-${out.shut.length + 1}`, fen, square: s.square, piece: s.piece, side: s.side, legal: s.legal, score: cap(forBetter(d14[0].s)), line: d14[0].pv.slice(0, 8), plies, source: 'generated' });
                bump(`shut-${s.piece}`);
              }
            }
          }
        }
      }
    }
    if ((g + 1) % 5 === 0) console.log(`[psac ${seed}] game ${g + 1}/${games}: ${JSON.stringify(count)}, ${Math.round((Date.now() - t0) / 1000)}s`);
    // what has been found so far is written every twenty games, so that a long run can be read before it ends
    if ((g + 1) % 20 === 0) writeFileSync(file, JSON.stringify(out));
  }
  writeFileSync(file, JSON.stringify(out));
  console.log(`[psac ${seed}] done: ${JSON.stringify(count)} from ${games} games`);
  e.terminate(); // last: ending the WASM engine ends the process
}

const squares = (fen: string) => fen.split(' ')[0].replace(/\d/g, (d) => '.'.repeat(+d)).replace(/\//g, '');
const apart = (a: string, b: string) => { const x = squares(a), y = squares(b); let n = 0; for (let i = 0; i < 64; i++) if (x[i] !== y[i]) n++; return n; };
/** drops a position that is within a few moves of one of the four kept before it in the same search */
function thin<T extends { fen: string }>(xs: T[], same: (a: T, b: T) => boolean = () => true): T[] {
  const kept: T[] = [];
  for (const x of xs) if (!kept.slice(-4).some((y) => same(x, y) && apart(x.fen, y.fen) <= 12)) kept.push(x);
  return kept;
}
/** caps: puzzles of one kind, decisions with each answer for each kind of material, shut-in pieces */
const MAX_FIND = 160, MAX_EACH = 80, MAX_SHUT = 200;
function merge() {
  const bank = JSON.parse(readFileSync(BANK, 'utf8')) as Record<string, unknown> & Partial<Part>;
  const parts = files.map((f) => JSON.parse(readFileSync(f, 'utf8')) as Part);
  const taught = lessonPositions();
  const order = (a: { id: string }, b: { id: string }) => a.id.localeCompare(b.id, 'en', { numeric: true });
  // positions of every other practice set are taken already
  const used = new Set<string>();
  const walk = (v: unknown): void => { if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { if (k === 'fen' && typeof x === 'string') used.add(key(x)); else walk(x); } };
  for (const [k, v] of Object.entries(bank)) if (k !== 'psacs' && k !== 'psacq' && k !== 'shut') walk(v);
  const uniq = <T extends { id: string; fen: string }>(xs: T[]) => xs.sort(order).filter((x) => !taught.has(key(x.fen)) && !used.has(key(x.fen)) && (used.add(key(x.fen)), true));
  // the second choice has to keep the material, or the pawn or the exchange was being lost anyway
  const psacs = uniq(parts.flatMap((p) => thin(p.psacs.filter((x) => fits(x.fen, x.line) && startOk(x.fen, x.themes[0] === 'pawn-sac' ? 'pawn' : 'exchange') && keepsMaterial(x.fen, [x.alt, ...x.altLine])), (a, b) => a.themes[0] === b.themes[0])));
  bank.psacs = (['pawn-sac', 'exchange-sac'] as const).flatMap((t) => psacs.filter((p) => p.themes[0] === t).slice(0, MAX_FIND));
  const dec = uniq(parts.flatMap((p) => thin(p.psacq.filter((x) => fits(x.fen, x.line) && startOk(x.fen, x.what) && keepsMaterial(x.fen, x.bestLine)), (a, b) => a.what === b.what)));
  bank.psacq = (['pawn', 'exchange'] as const).flatMap((w) => {
    const yes = dec.filter((d) => d.what === w && d.sound), no = dec.filter((d) => d.what === w && !d.sound); const n = Math.min(yes.length, no.length, MAX_EACH);
    return [...yes.slice(0, n), ...no.slice(0, n)];
  }).sort(order);
  bank.shut = uniq(parts.flatMap((p) => thin(p.shut ?? []))).slice(0, MAX_SHUT);
  writeFileSync(BANK, JSON.stringify(bank));
  const by = <T,>(xs: T[], f: (x: T) => string) => { const c: Record<string, number> = {}; for (const x of xs) c[f(x)] = (c[f(x)] ?? 0) + 1; return c; };
  console.log(`find the sacrifice: ${bank.psacs.length} of ${psacs.length}`, by(psacs, (p) => p.themes[0]));
  console.log(`sound or not: ${bank.psacq.length} of ${dec.length}`, by(dec, (d) => `${d.what}-${d.sound ? 'sound' : 'unsound'}`));
  console.log(`shut-in pieces: ${bank.shut.length}`, by(bank.shut, (s) => s.piece));
}

/** Runs the "given and not won back" test again, at the full twelve plies, on every sacrifice of a part file. */
async function refine() {
  const e = createNodeEngine(); await e.init();
  const part = JSON.parse(readFileSync(files[0], 'utf8')) as Part;
  const out: Part = { psacs: [], psacq: [], shut: part.shut ?? [] };
  for (const p of part.psacs) {
    const what: Given = p.themes[0] === 'pawn-sac' ? 'pawn' : 'exchange';
    const g = startOk(p.fen, what) && keepsMaterial(p.fen, [p.alt, ...p.altLine]) ? await givenLine(e, p.fen, p.line) : null;
    if (g?.what === what && fits(p.fen, g.moves)) out.psacs.push({ ...p, line: g.moves });
  }
  for (const d of part.psacq) {
    const g = startOk(d.fen, d.what) && keepsMaterial(d.fen, d.bestLine) ? await givenLine(e, d.fen, d.line) : null;
    if (g?.what === d.what && fits(d.fen, g.moves)) out.psacq.push({ ...d, line: g.moves });
  }
  const file = opt('out') ?? files[0].replace(/part-/, 'fine-');
  writeFileSync(file, JSON.stringify(out));
  const n = (w: Given, sound: boolean) => out.psacq.filter((d) => d.what === w && d.sound === sound).length;
  console.log(`${files[0]}: kept ${out.psacs.length} of ${part.psacs.length} sacrifices to find; decisions ${out.psacq.length} of ${part.psacq.length}: pawn ${n('pawn', true)} sound and ${n('pawn', false)} not, exchange ${n('exchange', true)} sound and ${n('exchange', false)} not`);
  e.terminate();
}

function check() {
  for (const l of ALL_STARTS) { const r = playLine(new Chess().fen(), l); if (!r.ok) throw new Error(`${l}: ${r.error}`); }
  console.log(`${ALL_STARTS.length} opening lines are legal (${LINES.length} main lines and gambits, ${STARTS.length} sharp openings)`);
}

if (flag('mine')) mine();
else if (flag('refine')) refine();
else if (flag('merge')) merge();
else if (flag('check')) check();
else console.log('use --check, --mine, --refine or --merge');

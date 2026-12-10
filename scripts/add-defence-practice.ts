/**
 * "Find the only move" practice set (stage 3, defensive resources).
 *
 * Source: positions already in the bank (the position before each blunder of the simulated games, the calm
 * positions, the exchange and pawn-move positions) and every position one legal move after one of them. That
 * move is the "threat": the side now to move has to answer it. Positions used in a lesson are left out.
 *
 *   npx tsx scripts/add-defence-practice.ts --mine --shard 0/4 --out /tmp/defence/part-0.json   (four shards, about six minutes)
 *   npx tsx scripts/add-defence-practice.ts --merge /tmp/defence/part-*.json
 *
 * A position is kept when, at depth 12 and again at depth 16 (after a shallow first look with wide margins),
 *   - the best move holds the balance without winning: between -0.9 and +1.3 pawns for the side to move
 *   - the second-best move is at least 2 pawns worse
 *   - the side to move has at least four legal moves
 *   - the best move is not an obvious capture: if only one piece can take on that square, it must give itself up
 *     for a cheaper piece that is defended, and it must not simply take back what was just taken
 *   - no more than two positions come from the same bank position
 * So nothing is to be won: exactly one move saves the position. The set is written to the bank as "defence".
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { Chess } from '../src/chess/core';
import { createNodeEngine } from '../src/engine/node';
import { scoreFor } from '../src/engine/uci';
import { moveOrderPositions } from './lesson-source-positions';

export interface DefenceOut { id: string; fen: string; solution: string[]; themes: string[]; rating: number; plies: number; source: 'generated'; kind: 'defence'; /** how the best move defends */ how: 'check' | 'capture' | 'king' | 'block' | 'quiet'; /** centipawns between the best and the second-best move */ gap: number; /** the second-best move and the engine's line against it */ alt: string; altLine: string[]; /** the position before and the move that led here, when the position was reached by one move from a bank position */ last?: { fen: string; move: string } }

const args = process.argv.slice(2);
const flag = (n: string) => args.includes(`--${n}`);
const opt = (n: string) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };
const files = args.filter((a, i) => !a.startsWith('--') && !['--shard', '--out'].includes(args[i - 1] ?? ''));
const BANK = new URL('../src/content/data/practice.generated.json', import.meta.url);
const V: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

/** every position one move after a bank position: the move made is the "threat", and the side now to move has to answer it */
interface Candidate { fen: string; from: number; /** the position before, and the move that led here */ last?: { fen: string; move: string } }
/** positions that the lessons use: left out, so that practice stays unfamiliar */
function lessonPositions(): Set<string> {
  const dir = new URL('../src/content/lessons/', import.meta.url);
  const out = new Set<string>();
  for (const f of readdirSync(dir)) for (const m of readFileSync(new URL(f, dir), 'utf8').matchAll(/[1-8pnbrqkPNBRQK/]{15,} [wb] [KQkq-]+ [a-h1-8-]+/g)) out.add(m[0]);
  for (const k of moveOrderPositions(dir)) out.add(k);
  return out;
}
function candidates(): Candidate[] {
  const bank = JSON.parse(readFileSync(BANK, 'utf8')) as { puzzles: { pre?: { fen: string } }[]; quiet: { fen: string }[]; positional?: { fen: string }[]; trades?: { fen: string }[]; pawnMoves?: { fen: string }[] };
  const key = (fen: string) => fen.split(' ').slice(0, 4).join(' ');
  const seen = lessonPositions(); const sources: string[] = [];
  const taught = seen.size;
  for (const fen of [...bank.puzzles.filter((p) => p.pre).map((p) => p.pre!.fen), ...bank.quiet.map((q) => q.fen), ...(bank.positional ?? []).map((q) => q.fen), ...(bank.trades ?? []).map((q) => q.fen), ...(bank.pawnMoves ?? []).map((q) => q.fen)]) {
    if (!seen.has(key(fen))) { seen.add(key(fen)); sources.push(fen); }
  }
  if (!taught) throw new Error('no lesson positions found: the pattern in lessonPositions() no longer matches');
  const out: Candidate[] = sources.map((fen, from) => ({ fen, from }));
  sources.forEach((fen, from) => {
    const c = new Chess(fen);
    for (const m of c.moves({ verbose: true })) {
      c.move(m);
      if (!c.isGameOver() && c.moves().length >= 4 && !seen.has(key(c.fen()))) { seen.add(key(c.fen())); out.push({ fen: c.fen(), from, last: { fen, move: m.from + m.to + (m.promotion ?? '') } }); }
      c.undo();
    }
  });
  return out;
}

async function mine() {
  const [si, sn] = (opt('shard') ?? '0/1').split('/').map(Number);
  const todo = candidates().filter((x) => x.from % sn === si);
  const e = createNodeEngine(); await e.init();
  const out: DefenceOut[] = [];
  const perSource = new Map<number, number>();
  let n = 0; const t0 = Date.now();
  for (const { fen, from, last } of todo) {
    if (++n % 2000 === 0) console.log(`[shard ${si}] ${n}/${todo.length}, ${out.length} kept, ${Math.round((Date.now() - t0) / 1000)}s`);
    // at most two positions from one bank position, so that the set does not repeat itself
    if ((perSource.get(from) ?? 0) >= 2) continue;
    const c = new Chess(fen); const me = c.turn();
    if (c.moves().length < 4) continue;
    const ok = async (depth: number, lo: number, hi: number, gap: number) => {
      const ls = (await e.analyze(fen, { depth, multipv: 2 })).lines;
      if (ls.length < 2) return null;
      const s0 = scoreFor(ls[0], me), s1 = scoreFor(ls[1], me);
      return s0 >= lo && s0 <= hi && s0 - s1 >= gap ? { ls, s0, s1 } : null;
    };
    // a shallow look with wide margins first: almost every position fails here, cheaply
    if (!(await ok(7, -220, 260, 120))) continue;
    const a = await ok(12, -90, 130, 200); if (!a) continue;
    const d = await ok(16, -90, 130, 200); if (!d || d.ls[0].pv[0] !== a.ls[0].pv[0]) continue;
    const u = d.ls[0].pv[0];
    const inCheck = c.inCheck();
    const takers = c.moves({ verbose: true }).filter((x) => x.captured && x.to === u.slice(2, 4)).length;
    const m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    // A capture is kept when it is a real decision: either several pieces can take on that square and only one of them holds,
    // or one piece gives itself up for a cheaper one that is defended, and it is not simply taking back what was just taken.
    if (m.captured && takers < 2) {
      const takesBack = last?.move.slice(2, 4) === m.to;
      const defended = c.moves({ verbose: true }).some((x) => x.to === m.to && x.captured);
      if (takesBack || V[m.captured] >= V[m.piece] || !defended) continue;
    }
    const how: DefenceOut['how'] = m.san.includes('+') ? 'check' : m.captured ? 'capture' : m.piece === 'k' ? 'king' : inCheck ? 'block' : 'quiet';
    const rating = how === 'check' ? 1550 : how === 'quiet' ? 1450 : how === 'block' ? 1350 : 1300;
    perSource.set(from, (perSource.get(from) ?? 0) + 1);
    out.push({ id: `d${si}-${out.length + 1}`, fen, solution: [u], themes: ['defence'], rating, plies: 0, source: 'generated', kind: 'defence', how, gap: Math.min(1500, d.s0 - d.s1), alt: d.ls[1].pv[0], altLine: d.ls[1].pv.slice(1, 5), ...(last ? { last } : {}) });
  }
  const file = opt('out') ?? `/tmp/defence/part-${si}.json`;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(out));
  console.log(`[shard ${si}] done: ${out.length} only-move positions from ${todo.length}`);
  e.terminate(); // last: ending the WASM engine ends the process
}

function merge() {
  const bank = JSON.parse(readFileSync(BANK, 'utf8')) as { defence?: DefenceOut[] };
  const all = files.flatMap((f) => JSON.parse(readFileSync(f, 'utf8')) as DefenceOut[]);
  bank.defence = all.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
  writeFileSync(BANK, JSON.stringify(bank));
  const count: Record<string, number> = {};
  for (const p of bank.defence) count[p.how] = (count[p.how] ?? 0) + 1;
  console.log(`defence positions: ${bank.defence.length}`, count);
}

if (flag('mine')) mine().then(() => process.exit(0));
else if (flag('merge')) merge();
else console.log('use --mine or --merge');

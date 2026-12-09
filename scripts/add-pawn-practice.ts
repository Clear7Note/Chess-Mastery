/**
 * "Is this pawn move safe?" practice set.
 *
 * Source: the calm positions already in the bank (quiet, positional and trade positions). For every pawn move in
 * them that is neither a capture nor a promotion, the engine compares the move with its best move.
 *
 *   npx tsx scripts/add-pawn-practice.ts --mine --shard 0/4 --out /tmp/pawn/part-0.json
 *   npx tsx scripts/add-pawn-practice.ts --merge /tmp/pawn/part-*.json
 *
 * A move is kept as UNSAFE when, at depth 12 and again at depth 16,
 *   - it is at least 150 centipawns worse than the best move, and the position was not already decided (within
 *     three pawns of level on the best move)
 *   - the engine's line against it exploits something the pawn stopped doing, as read off the board by
 *     src/chess/pawnmove.ts: a piece it defended, a square it guarded, a line it closed, or the pawn itself
 * A move is kept as SAFE when it is within 30 centipawns of the best move at both depths. At most one move is kept
 * from each position. --merge balances the two kinds and writes them to the bank as "pawnMoves".
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { Chess } from '../src/chess/core';
import { enPrise } from '../src/chess/insight';
import { pawnMoveReason, pawnMoveView, type PawnCost } from '../src/chess/pawnmove';
import { createNodeEngine } from '../src/engine/node';
import { scoreFor } from '../src/engine/uci';

export interface PawnOut { id: string; fen: string; move: string; safe: boolean; loss: number; best: string; refutation: string[]; cost?: PawnCost; rating: number; source: 'generated' }

const args = process.argv.slice(2);
const flag = (n: string) => args.includes(`--${n}`);
const opt = (n: string) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };
const files = args.filter((a, i) => !a.startsWith('--') && !['--shard', '--out'].includes(args[i - 1] ?? ''));
const BANK = new URL('../src/content/data/practice.generated.json', import.meta.url);
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

async function mine() {
  const [si, sn] = (opt('shard') ?? '0/1').split('/').map(Number);
  const bank = JSON.parse(readFileSync(BANK, 'utf8')) as { quiet: { fen: string }[]; positional?: { fen: string }[]; trades?: { fen: string }[] };
  const seen = new Set<string>(); const fens: string[] = [];
  for (const p of [...bank.quiet, ...(bank.positional ?? []), ...(bank.trades ?? [])]) {
    const k = p.fen.split(' ').slice(0, 2).join(' ');
    if (!seen.has(k)) { seen.add(k); fens.push(p.fen); }
  }
  const todo = fens.filter((_, i) => i % sn === si);
  const rand = rng(977 + si);
  const e = createNodeEngine(); await e.init();
  const out: PawnOut[] = []; const t0 = Date.now(); let nSafe = 0, nBad = 0;
  for (let i = 0; i < todo.length; i++) {
    const fen = todo[i]; const c = new Chess(fen); const stm = c.turn();
    if ((i + 1) % 25 === 0) console.log(`[shard ${si}] ${i + 1}/${todo.length}: ${nBad} unsafe, ${nSafe} safe, ${Math.round((Date.now() - t0) / 1000)}s`);
    if (c.inCheck() || (parseInt(fen.split(' ')[5] ?? '1', 10) || 1) < 8) continue;
    if (enPrise(c, 'w').some((x) => x.type !== 'p') || enPrise(c, 'b').some((x) => x.type !== 'p')) continue;
    const pawnMoves = c.moves({ verbose: true }).filter((m) => m.piece === 'p' && !m.captured && !m.promotion);
    if (!pawnMoves.length) continue;
    const top = (await e.analyze(fen, { depth: 12, multipv: 1 })).lines[0];
    if (!top) continue;
    const best = scoreFor(top, stm);
    if (Math.abs(best) > 300) continue;
    const scored: { uci: string; loss: number; pv: string[] }[] = [];
    for (const m of pawnMoves) {
      const uci = m.from + m.to;
      const l = uci === top.pv[0] ? top : (await e.analyze(fen, { depth: 12, multipv: 1, searchmoves: [uci] })).lines[0];
      if (l) scored.push({ uci, loss: best - scoreFor(l, stm), pv: l.pv });
    }
    const bad = scored.filter((s) => s.loss >= 150 && pawnMoveReason(fen, s.uci, s.pv.slice(1)));
    const safe = scored.filter((s) => s.loss <= 30);
    // both kinds are taken from the same sort of position, so that the position itself does not give the answer away
    const pick = bad.length && rand() < 0.6 ? bad[Math.floor(rand() * bad.length)] : safe.length && rand() < 0.8 ? safe[Math.floor(rand() * safe.length)] : null;
    if (!pick) continue;
    const deepBest = (await e.analyze(fen, { depth: 16, multipv: 1 })).lines[0];
    const deep = (await e.analyze(fen, { depth: 16, multipv: 1, searchmoves: [pick.uci] })).lines[0];
    if (!deepBest || !deep) continue;
    const loss = scoreFor(deepBest, stm) - scoreFor(deep, stm);
    const isBad = pick.loss >= 150;
    if (Math.abs(scoreFor(deepBest, stm)) > 300) continue;
    if (isBad) {
      const reason = pawnMoveReason(fen, pick.uci, deep.pv.slice(1));
      if (loss < 150 || !reason || deepBest.pv[0] === pick.uci) continue;
      nBad++;
      out.push({ id: `w${si}-${out.length + 1}`, fen, move: pick.uci, safe: false, loss, best: deepBest.pv[0], refutation: deep.pv.slice(1, 6), cost: reason.cls, rating: loss >= 400 ? 1200 : loss >= 250 ? 1300 : 1400, source: 'generated' });
    } else {
      if (loss > 30 || !pawnMoveView(fen, pick.uci)) continue;
      nSafe++;
      out.push({ id: `w${si}-${out.length + 1}`, fen, move: pick.uci, safe: true, loss: Math.max(0, loss), best: deepBest.pv[0], refutation: [], rating: 1300, source: 'generated' });
    }
  }
  const file = opt('out') ?? `/tmp/pawn/part-${si}.json`;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(out));
  console.log(`[shard ${si}] done: ${nBad} unsafe, ${nSafe} safe from ${todo.length} positions`);
}

function merge() {
  const bank = JSON.parse(readFileSync(BANK, 'utf8')) as { pawnMoves?: PawnOut[] };
  const all = files.flatMap((f) => JSON.parse(readFileSync(f, 'utf8')) as PawnOut[]);
  const bad = all.filter((p) => !p.safe);
  // plain "the pawn is simply taken" cases are the least instructive: at most a quarter of the unsafe half
  const lost = bad.filter((p) => p.cost === 'pawn-lost'), other = bad.filter((p) => p.cost !== 'pawn-lost');
  const keepBad = [...other, ...lost.slice(0, Math.floor(other.length / 3))];
  const safe = all.filter((p) => p.safe).slice(0, keepBad.length);
  bank.pawnMoves = [...keepBad, ...safe].sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
  writeFileSync(BANK, JSON.stringify(bank));
  const count: Record<string, number> = {};
  for (const p of bank.pawnMoves) { const k = p.safe ? 'safe' : p.cost!; count[k] = (count[k] ?? 0) + 1; }
  console.log(`pawn moves: ${bank.pawnMoves.length}`, count);
}

if (flag('mine')) mine().then(() => process.exit(0));
else if (flag('merge')) merge();
else console.log('use --mine or --merge');

/**
 * "Trade or keep?" practice set: positions from engine-simulated games in which exactly one equal exchange is on
 * offer (queen for queen, rook for rook, minor piece for minor piece) and the engine clearly prefers either the
 * exchange or the best move that is not the exchange.
 *
 * Input: the .jsonl files written by scripts/authoring/minetrade.ts.
 *
 *   npx tsx scripts/add-trade-practice.ts --verify --shard 0/4 --out /tmp/tradev/part-0.json /tmp/trade/*.jsonl
 *   npx tsx scripts/add-trade-practice.ts --merge /tmp/tradev/part-*.json
 *
 * --verify searches each position again at depth 16, once restricted to the exchange and once restricted to every
 * other legal move, and keeps the position when
 *   - the verdict is the same as the miner's, by at least 70 centipawns for "trade" and 100 for "keep"
 *   - the margin is at most 350 centipawns (a larger one is a blunder or a won piece, not a decision about trading)
 *   - neither side is more than six pawns ahead on the better of the two moves
 *   - no piece of either side (pawns aside) is en prise before the move
 *   - the same exchange was not already kept from the same game within the last dozen moves
 * --merge writes them to the bank as "trades".
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { Chess } from '../src/chess/core';
import { enPrise, material } from '../src/chess/insight';
import { createNodeEngine } from '../src/engine/node';
import { scoreFor } from '../src/engine/uci';

interface Row { id: string; fen: string; trade: string; piece: string; verdict: 'trade' | 'keep'; T: number; K: number; diff: number; ply: number }
export interface TradeOut { id: string; fen: string; trade: string; keep: string; verdict: 'trade' | 'keep'; scoreTrade: number; scoreKeep: number; lineTrade: string[]; lineKeep: string[]; diff: number; piece: 'q' | 'r' | 'm'; rating: number; source: 'generated' }

const args = process.argv.slice(2);
const flag = (n: string) => args.includes(`--${n}`);
const opt = (n: string) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };
const files = args.filter((a, i) => !a.startsWith('--') && !['--shard', '--out', '--depth'].includes(args[i - 1] ?? ''));

async function verify() {
  const [si, sn] = (opt('shard') ?? '0/1').split('/').map(Number);
  const depth = +(opt('depth') ?? 16);
  const todo: Row[] = [];
  for (const f of files) {
    let last: Row | null = null;
    for (const r of readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l) as Row)) {
      // the same exchange stays on offer for several moves of a game: keep the first sighting only
      if (last && last.trade === r.trade && r.ply - last.ply <= 24 && r.ply > last.ply) { last = r; continue; }
      last = r;
      if (Math.abs(r.T - r.K) > 450) continue;
      todo.push(r);
    }
  }
  const mine = todo.filter((_, i) => i % sn === si);
  const e = createNodeEngine(); await e.init();
  const out: TradeOut[] = []; const t0 = Date.now();
  for (let i = 0; i < mine.length; i++) {
    const r = mine[i]; const c = new Chess(r.fen); const stm = c.turn();
    if (c.inCheck() || enPrise(c, 'w').some((x) => x.type !== 'p') || enPrise(c, 'b').some((x) => x.type !== 'p')) continue;
    const others = c.moves({ verbose: true }).filter((m) => m.from + m.to !== r.trade).map((m) => m.from + m.to + (m.promotion ?? ''));
    if (!others.length) continue;
    const t = (await e.analyze(r.fen, { depth, multipv: 1, searchmoves: [r.trade] })).lines[0];
    const k = (await e.analyze(r.fen, { depth, multipv: 1, searchmoves: others })).lines[0];
    if (!t || !k) continue;
    const T = scoreFor(t, stm), K = scoreFor(k, stm);
    const verdict = T - K >= 70 ? 'trade' : K - T >= 100 ? 'keep' : null;
    const margin = Math.abs(T - K);
    if (!verdict || verdict !== r.verdict || margin > 350 || Math.abs(Math.max(T, K)) > 600) continue;
    const mat = material(c); const diff = stm === 'w' ? mat.diff : -mat.diff;
    const piece = r.piece === 'q' ? 'q' : r.piece === 'r' ? 'r' : 'm';
    out.push({ id: `x${r.id.slice(1)}`, fen: r.fen, trade: r.trade, keep: k.pv[0], verdict, scoreTrade: T, scoreKeep: K, lineTrade: t.pv.slice(0, 6), lineKeep: k.pv.slice(0, 6), diff, piece, rating: margin >= 200 ? 1250 : margin >= 130 ? 1350 : 1450, source: 'generated' });
    if ((i + 1) % 25 === 0) console.log(`[shard ${si}] ${i + 1}/${mine.length}: ${out.length} kept, ${Math.round((Date.now() - t0) / 1000)}s`);
  }
  writeFileSync(opt('out') ?? `/tmp/tradev-${si}.json`, JSON.stringify(out));
  console.log(`[shard ${si}] done: ${out.length} of ${mine.length} kept`);
}

function merge() {
  const target = new URL('../src/content/data/practice.generated.json', import.meta.url);
  const bank = JSON.parse(readFileSync(target, 'utf8')) as { trades?: TradeOut[] };
  const seen = new Set<string>();
  bank.trades = files.flatMap((f) => JSON.parse(readFileSync(f, 'utf8')) as TradeOut[])
    .filter((p) => { const k = p.fen.split(' ').slice(0, 2).join(' '); if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
  writeFileSync(target, JSON.stringify(bank));
  const count: Record<string, number> = {};
  for (const p of bank.trades) { const k = `${p.verdict} ${p.diff >= 2 ? 'ahead' : p.diff <= -2 ? 'behind' : 'level'}`; count[k] = (count[k] ?? 0) + 1; }
  console.log(`trades: ${bank.trades.length}`, count);
}

if (flag('verify')) verify().then(() => process.exit(0));
else if (flag('merge')) merge();
else console.log('use --verify or --merge');

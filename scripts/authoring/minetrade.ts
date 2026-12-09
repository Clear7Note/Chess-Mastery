/**
 * Authoring aid: "trade or keep?" positions from engine-simulated games.
 *
 * At each position with exactly one equal exchange on offer (queen for queen, rook for rook, minor piece for
 * minor piece, with a recapture available) the engine scores the exchange and the best move that is not the
 * exchange. A position is kept when the two differ clearly, in either direction, and neither side is already
 * decided. Half of the games can be started with one side a piece down (--odds), so that the set also contains
 * decisions made while ahead and while behind.
 *
 *   tsx scripts/authoring/minetrade.ts --seed 1 --games 60 --out /tmp/trade-1.jsonl [--odds] [--depth 12]
 */
import { appendFileSync, writeFileSync } from 'node:fs';
import { Chess, playLine, uciLineToSan, type Move, type Square } from '../../src/chess/core';
import { material } from '../../src/chess/insight';
import { createNodeEngine } from '../../src/engine/node';
import { scoreFor } from '../../src/engine/uci';

const arg = (n: string, d?: string) => { const i = process.argv.indexOf('--' + n); return i >= 0 ? process.argv[i + 1] : d; };
const OPENINGS = ['1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5', '1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.Ba4 Nf6', '1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4', '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3',
  '1.e4 e6 2.d4 d5 3.Nc3 Nf6', '1.e4 e6 2.d4 d5 3.exd5 exd5', '1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4', '1.e4 c6 2.d4 d5 3.exd5 cxd5',
  '1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.Bg5 Be7', '1.d4 d5 2.c4 c6 3.Nf3 Nf6 4.Nc3', '1.d4 d5 2.c4 dxc4 3.Nf3', '1.d4 d5 2.Bf4 Nf6 3.e3 e6', '1.d4 Nf6 2.c4 g6 3.Nc3 Bg7 4.e4 d6', '1.d4 Nf6 2.c4 e6 3.Nc3 Bb4',
  '1.c4 e5 2.Nc3 Nf6 3.g3', '1.Nf3 d5 2.g3 Nf6 3.Bg2', '1.e4 d6 2.d4 Nf6 3.Nc3 g6', '1.e4 e5 2.Nc3 Nf6 3.Bc4', '1.d4 d5 2.Nf3 Nf6 3.e3 e6 4.Bd3'];
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const VAL: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

/** captures that exchange a piece for one of the same value, where the opponent can take back on the same square */
export function equalTrades(c: Chess): Move[] {
  const out: Move[] = [];
  for (const m of c.moves({ verbose: true })) {
    if (!m.captured || m.piece === 'p' || m.piece === 'k' || m.promotion || VAL[m.piece] !== VAL[m.captured]) continue;
    const after = new Chess(c.fen()); after.move({ from: m.from, to: m.to });
    if (after.moves({ verbose: true }).some((r) => r.to === m.to && r.captured)) out.push(m);
  }
  return out;
}

async function main() {
  const seed = +arg('seed', '1')!, games = +arg('games', '40')!, depth = +arg('depth', '12')!, out = arg('out', `/tmp/trade-${seed}.jsonl`)!;
  const odds = process.argv.includes('--odds');
  const rand = rng(seed * 104729 + 7);
  const e = createNodeEngine(); await e.init();
  writeFileSync(out, '');
  const seen = new Set<string>(); let kept = 0; const t0 = Date.now();
  for (let g = 0; g < games; g++) {
    let c = new Chess();
    for (const m of playLine(c.fen(), OPENINGS[Math.floor(rand() * OPENINGS.length)]).moves) c.move(m.san);
    if (odds) {
      // one side starts a minor piece down: take a knight or bishop off the board
      const col = rand() < 0.5 ? 'w' : 'b';
      const minors = c.board().flat().filter((x) => x && x.color === col && (x.type === 'n' || x.type === 'b')).map((x) => x!.square);
      const sq = minors[Math.floor(rand() * minors.length)] as Square;
      const d = new Chess(c.fen()); d.remove(sq);
      try { const t = new Chess(d.fen()); if (!t.inCheck() && !t.isGameOver()) c = t; } catch { /* keep the level game */ }
    }
    e.newGame();
    let lastCapture = false; let plies = c.history().length + 8;
    while (!c.isGameOver() && plies < 130) {
      plies++;
      const fen = c.fen(), stm = c.turn();
      const a = await e.analyze(fen, { depth, multipv: 3 });
      if (!a.lines.length) break;
      const s1 = scoreFor(a.lines[0], stm);
      const key = fen.split(' ').slice(0, 2).join(' ');
      const trades = plies >= 16 && !seen.has(key) && !lastCapture && !c.inCheck() && Math.abs(s1) <= 700 ? equalTrades(c) : [];
      if (trades.length === 1) {
        const tr = trades[0]; const uci = tr.from + tr.to;
        const inLines = a.lines.find((l) => l.pv[0] === uci);
        const tLine = inLines ?? (await e.analyze(fen, { depth, multipv: 1, searchmoves: [uci] })).lines[0];
        let kLine = a.lines.find((l) => l.pv[0] !== uci);
        if (!kLine) { const others = c.moves({ verbose: true }).filter((m) => m.from + m.to !== uci).map((m) => m.from + m.to + (m.promotion ?? '')); if (others.length) kLine = (await e.analyze(fen, { depth, multipv: 1, searchmoves: others })).lines[0]; }
        if (tLine && kLine) {
          const T = scoreFor(tLine, stm), K = scoreFor(kLine, stm);
          const verdict = T - K >= 60 ? 'trade' : K - T >= 100 ? 'keep' : null;
          const decided = Math.min(T, K) > 600 || Math.max(T, K) < -600;
          if (verdict && !decided) {
            seen.add(key); kept++;
            const mat = material(c); const diff = stm === 'w' ? mat.diff : -mat.diff;
            appendFileSync(out, JSON.stringify({ id: `t${seed}${odds ? 'o' : ''}-${kept}`, fen, trade: uci, tradeSan: tr.san, piece: tr.piece, keep: kLine.pv[0], keepSan: uciLineToSan(fen, [kLine.pv[0]])[0], verdict, T, K, diff, ply: plies, pvT: tLine.pv.slice(0, 6), pvK: kLine.pv.slice(0, 6) }) + '\n');
          }
        }
      }
      const close = a.lines.filter((l) => s1 - scoreFor(l, stm) <= 35);
      const pickLine = close[rand() < 0.7 ? 0 : Math.floor(rand() * close.length)];
      const mv = c.move({ from: pickLine.pv[0].slice(0, 2), to: pickLine.pv[0].slice(2, 4), promotion: pickLine.pv[0][4] });
      lastCapture = !!mv.captured;
    }
    if ((g + 1) % 5 === 0) console.log(`[seed ${seed}${odds ? ' odds' : ''}] game ${g + 1}/${games}: ${kept} kept, ${Math.round((Date.now() - t0) / 1000)}s`);
  }
  console.log(`[seed ${seed}] done: ${kept} positions`);
  e.terminate();
}

if (process.argv[1]?.endsWith('minetrade.ts')) main().then(() => process.exit(0));

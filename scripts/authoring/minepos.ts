/**
 * Authoring aid: positions from engine-simulated games in which a quiet, positional move is clearly the best one.
 *
 * Positional ideas are hard to check with an engine, because in most quiet positions several moves are about equal.
 * This miner keeps only the positions where one quiet move stands out by a real margin, and labels what that move
 * does (takes an open file, reaches the seventh rank, occupies an outpost, pushes a passed pawn, …), so a lesson can
 * teach the idea on positions where the engine agrees it matters.
 *
 *   tsx scripts/authoring/minepos.ts --seed 1 --games 40 --out /tmp/pos-1.jsonl [--gap 45] [--depth 12]
 *   tsx scripts/authoring/minepos.ts --show /tmp/pos-*.jsonl --theme rook-open [--count 8] [--skip 0]
 */
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { Chess, playLine, uciLineToSan, type Move } from '../../src/chess/core';
import { classifyQuiet } from '../../src/chess/positional';
import { createNodeEngine } from '../../src/engine/node';
import { scoreFor } from '../../src/engine/uci';

const arg = (n: string, d?: string) => { const i = process.argv.indexOf('--' + n); return i >= 0 ? process.argv[i + 1] : d; };
const OPENINGS = ['1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5', '1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.Ba4 Nf6', '1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4', '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3', '1.e4 c5 2.Nf3 Nc6 3.d4 cxd4 4.Nxd4', '1.e4 c5 2.c3 d5',
  '1.e4 e6 2.d4 d5 3.Nc3 Nf6', '1.e4 e6 2.d4 d5 3.e5 c5 4.c3', '1.e4 e6 2.d4 d5 3.exd5 exd5', '1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4', '1.e4 c6 2.d4 d5 3.e5 Bf5', '1.e4 c6 2.d4 d5 3.exd5 cxd5',
  '1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.Bg5 Be7', '1.d4 d5 2.c4 c6 3.Nf3 Nf6 4.Nc3', '1.d4 d5 2.c4 dxc4 3.Nf3', '1.d4 d5 2.Bf4 Nf6 3.e3 e6', '1.d4 Nf6 2.c4 g6 3.Nc3 Bg7 4.e4 d6', '1.d4 Nf6 2.c4 e6 3.Nc3 Bb4', '1.d4 Nf6 2.c4 e6 3.Nf3 b6',
  '1.d4 Nf6 2.c4 c5 3.d5 e6', '1.c4 e5 2.Nc3 Nf6 3.g3', '1.Nf3 d5 2.g3 Nf6 3.Bg2', '1.e4 d6 2.d4 Nf6 3.Nc3 g6', '1.e4 e5 2.Nc3 Nf6 3.Bc4', '1.d4 d5 2.Nf3 Nf6 3.e3 e6 4.Bd3', '1.d4 f5 2.g3 Nf6'];
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** what a quiet move achieves: the labels come from the same code the practice screen uses to explain a position */
export const classify = (c: Chess, m: Move): string[] => classifyQuiet(c, m);

async function run() {
  const seed = +arg('seed', '1')!, games = +arg('games', '20')!, out = arg('out', `/tmp/pos-${seed}.jsonl`)!, gapMin = +arg('gap', '45')!, depth = +arg('depth', '12')!;
  const rand = rng(seed * 7919 + 13);
  const e = createNodeEngine(); await e.init();
  writeFileSync(out, '');
  const seen = new Set<string>(); let kept = 0; const t0 = Date.now();
  for (let g = 0; g < games; g++) {
    const c = new Chess();
    for (const m of playLine(c.fen(), OPENINGS[Math.floor(rand() * OPENINGS.length)]).moves) c.move(m.san);
    e.newGame();
    let lastCapture = false;
    while (!c.isGameOver() && c.history().length < 120) {
      const fen = c.fen(), stm = c.turn();
      const a = await e.analyze(fen, { depth, multipv: 3 });
      if (!a.lines.length) break;
      const s1 = scoreFor(a.lines[0], stm), s2 = a.lines[1] ? scoreFor(a.lines[1], stm) : s1 - 999;
      const best = new Chess(fen).move({ from: a.lines[0].pv[0].slice(0, 2), to: a.lines[0].pv[0].slice(2, 4), promotion: a.lines[0].pv[0][4] });
      const ply = c.history().length, key = fen.split(' ').slice(0, 2).join(' ');
      if (ply >= 16 && !seen.has(key) && !lastCapture && !c.inCheck() && !best.captured && !best.san.includes('+') && !best.promotion && Math.abs(s1) <= 350 && s1 - s2 >= gapMin) {
        const themes = classify(c, best);
        if (themes.length) {
          seen.add(key); kept++;
          appendFileSync(out, JSON.stringify({ id: `p${seed}-${kept}`, fen, best: best.san, score: s1, gap: s1 - s2, second: a.lines[1] ? uciLineToSan(fen, [a.lines[1].pv[0]])[0] : null, themes, ply, pv: uciLineToSan(fen, a.lines[0].pv.slice(0, 6)) }) + '\n');
        }
      }
      // play: usually the best move, sometimes the second or third when it is close, so games differ
      const close = a.lines.filter((l) => s1 - scoreFor(l, stm) <= 35);
      const pickLine = close[rand() < 0.7 ? 0 : Math.floor(rand() * close.length)];
      const mv = c.move({ from: pickLine.pv[0].slice(0, 2), to: pickLine.pv[0].slice(2, 4), promotion: pickLine.pv[0][4] });
      lastCapture = !!mv.captured;
    }
    if ((g + 1) % 5 === 0) console.log(`[seed ${seed}] game ${g + 1}/${games}: ${kept} kept, ${Math.round((Date.now() - t0) / 1000)}s`);
  }
  console.log(`[seed ${seed}] done: ${kept} positions`);
  e.terminate();
}

function show() {
  const i = process.argv.indexOf('--show');
  const files = process.argv.slice(i + 1).filter((x) => x.endsWith('.jsonl'));
  const theme = arg('theme'), count = +arg('count', '8')!, skip = +arg('skip', '0')!, minGap = +arg('gap', '0')!;
  const maxGap = +arg('maxgap', '9999')!, maxPly = +arg('maxply', '999')!, compact = process.argv.includes('--compact');
  const rows = files.flatMap((f) => readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)));
  if (!theme) { const n: Record<string, number> = {}; for (const r of rows) for (const t of r.themes) n[t] = (n[t] ?? 0) + 1; console.log(rows.length, 'positions', n); return; }
  const board = (fen: string) => fen.split(' ')[0].split('/').map((r, k) => `${8 - k} ` + r.replace(/\d/g, (d) => '.'.repeat(+d)).split('').join(' ')).join('\n') + '\n  a b c d e f g h';
  for (const r of rows.filter((x) => x.themes.includes(theme) && x.gap >= minGap && x.gap <= maxGap && x.ply <= maxPly).sort((a, b) => b.gap - a.gap).slice(skip, skip + count)) {
    if (compact) { console.log(`${r.id} ply ${r.ply} [${r.themes.join(',')}] ${r.fen}\n     best ${r.best} (${(r.score / 100).toFixed(1)}), then ${r.second} −${(r.gap / 100).toFixed(1)} · pv ${r.pv.join(' ')}`); continue; }
    console.log(`\n== ${r.id} ${r.fen.split(' ')[1] === 'w' ? 'WHITE' : 'BLACK'} to move · ply ${r.ply} · [${r.themes.join(',')}]\n   FEN ${r.fen}\n${board(r.fen)}\n   best ${r.best} (${(r.score / 100).toFixed(1)}), next best ${r.second} is ${(r.gap / 100).toFixed(1)} worse\n   pv ${r.pv.join(' ')}`);
  }
}
if (process.argv.includes('--show')) show(); else run().catch((err) => { console.error(err); process.exit(1); });

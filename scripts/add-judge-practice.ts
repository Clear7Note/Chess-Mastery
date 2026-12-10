/**
 * "Who stands better?" practice set (stage 3, identifying imbalances).
 *
 * Source: games the engine plays against itself at reduced strength, as for the tactical set. From each game a few
 * positions between moves 10 and 40 are taken in which the material is level in points and nobody is in check.
 * Each is searched at depth 8, 12 and 16 and kept when all three searches give the same verdict:
 *   - "level": every score within 0.3 of a pawn of zero
 *   - "white" or "black": every score between 1.2 and 3.5 pawns for the same side, and material still level
 *     (within a pawn) six moves into the engine's line, so the advantage is not a tactic that wins material at once
 * Positions in between are left out as unclear. Positions used in a lesson are left out.
 *
 *   npx tsx scripts/add-judge-practice.ts --mine --seed 1 --games 150 --out /tmp/judge/part-1.json   (one process per seed)
 *   npx tsx scripts/add-judge-practice.ts --merge /tmp/judge/part-*.json
 *
 * The merge keeps the level positions down to the number of the others, so that "level" is not the safe guess.
 * It rewrites the whole judged set, so run the merge of scripts/add-structure-practice.ts again afterwards: that one
 * adds the positions from the structure games and tags every judged position with the pawn structures it shows.
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { Chess, playLine } from '../src/chess/core';
import { material } from '../src/chess/insight';
import { createNodeEngine } from '../src/engine/node';
import { scoreFor } from '../src/engine/uci';
import { moveOrderPositions } from './lesson-source-positions';

export interface JudgeOut { id: string; fen: string; /** centipawns from White's side at depth 16 */ score: number; verdict: 'white' | 'level' | 'black'; /** the engine's line from the position */ line: string[]; /** material balance in points, from White's side */ diff: number; source: 'generated' }

const args = process.argv.slice(2);
const flag = (n: string) => args.includes(`--${n}`);
const opt = (n: string) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };
const files = args.filter((a, i) => !a.startsWith('--') && !['--seed', '--games', '--out'].includes(args[i - 1] ?? ''));
const BANK = new URL('../src/content/data/practice.generated.json', import.meta.url);
const key = (fen: string) => fen.split(' ').slice(0, 4).join(' ');

function lessonPositions(): Set<string> {
  const dir = new URL('../src/content/lessons/', import.meta.url);
  const out = new Set<string>();
  for (const f of readdirSync(dir)) for (const m of readFileSync(new URL(f, dir), 'utf8').matchAll(/[1-8pnbrqkPNBRQK/]{15,} [wb] [KQkq-]+ [a-h1-8-]+/g)) out.add(m[0]);
  for (const k of moveOrderPositions(dir)) out.add(k);
  return out;
}

const OPENINGS = ['1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5', '1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.Ba4 Nf6', '1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.Bxc6 dxc6', '1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4', '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3', '1.e4 c5 2.Nf3 Nc6 3.d4 cxd4 4.Nxd4', '1.e4 c5 2.c3 d5 3.exd5 Qxd5 4.d4',
  '1.e4 e6 2.d4 d5 3.Nc3 Nf6', '1.e4 e6 2.d4 d5 3.e5 c5 4.c3', '1.e4 e6 2.d4 d5 3.exd5 exd5', '1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4', '1.e4 c6 2.d4 d5 3.e5 Bf5', '1.e4 c6 2.d4 d5 3.exd5 cxd5 4.c4 Nf6 5.Nc3 e6',
  '1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.Bg5 Be7', '1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.cxd5 exd5', '1.d4 d5 2.c4 c6 3.Nf3 Nf6 4.Nc3', '1.d4 d5 2.c4 dxc4 3.Nf3 Nf6 4.e3 e6 5.Bxc4 c5', '1.d4 d5 2.Bf4 Nf6 3.e3 e6', '1.d4 Nf6 2.c4 g6 3.Nc3 Bg7 4.e4 d6', '1.d4 Nf6 2.c4 e6 3.Nc3 Bb4', '1.d4 Nf6 2.c4 e6 3.Nf3 b6',
  '1.d4 Nf6 2.c4 c5 3.d5 e6', '1.c4 e5 2.Nc3 Nf6 3.g3', '1.Nf3 d5 2.g3 Nf6 3.Bg2', '1.e4 d6 2.d4 Nf6 3.Nc3 g6', '1.e4 e5 2.Nc3 Nf6 3.Bc4', '1.d4 d5 2.Nf3 Nf6 3.e3 e6 4.Bd3 c5', '1.d4 f5 2.g3 Nf6', '1.d4 d5 2.c4 e6 3.Nc3 c5 4.cxd5 exd5'];
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const bucket = (s: number): JudgeOut['verdict'] | null => (Math.abs(s) <= 30 ? 'level' : s >= 120 && s <= 350 ? 'white' : s <= -120 && s >= -350 ? 'black' : null);

async function mine() {
  const seed = +(opt('seed') ?? '1'), games = +(opt('games') ?? '40');
  const rand = rng(seed * 104729 + 7);
  const taught = lessonPositions(); const seen = new Set<string>();
  const e = createNodeEngine(); await e.init();
  const out: JudgeOut[] = [];
  const t0 = Date.now();
  for (let g = 0; g < games; g++) {
    const c = new Chess();
    for (const m of playLine(c.fen(), OPENINGS[Math.floor(rand() * OPENINGS.length)]).moves) c.move(m.san);
    const style = { w: { depth: [2, 3, 5, 7][Math.floor(rand() * 4)], temp: [30, 60, 110][Math.floor(rand() * 3)] }, b: { depth: [2, 3, 5, 7][Math.floor(rand() * 4)], temp: [30, 60, 110][Math.floor(rand() * 3)] } };
    e.newGame();
    let lastTaken = 0;
    while (!c.isGameOver() && c.history().length < 84) {
      const stm = c.turn(); const st = style[stm];
      const a = await e.analyze(c.fen(), { depth: st.depth, multipv: 4 });
      if (!a.lines.length) break;
      const best = scoreFor(a.lines[0], stm);
      const weights = a.lines.map((l) => Math.exp((scoreFor(l, stm) - best) / st.temp));
      let pick = a.lines[0]; let x = rand() * weights.reduce((s, w) => s + w, 0);
      for (let i = 0; i < weights.length; i++) { x -= weights[i]; if (x <= 0) { pick = a.lines[i]; break; } }
      const u = pick.pv[0];
      c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      const ply = c.history().length; const fen = c.fen();
      if (ply < 20 || ply - lastTaken < 6 || c.isGameOver() || c.inCheck() || seen.has(key(fen)) || taught.has(key(fen))) continue;
      const diff = material(c).diff;
      if (diff !== 0) continue;
      const shallow = (await e.analyze(fen, { depth: 8, multipv: 1 })).lines[0]; if (!shallow) continue;
      const v = bucket(scoreFor(shallow, 'w')); if (!v) continue;
      // level positions are common: look closely at three in five of them
      if (v === 'level' && rand() > 0.6) continue;
      const mid = (await e.analyze(fen, { depth: 12, multipv: 1 })).lines[0]; if (!mid || bucket(scoreFor(mid, 'w')) !== v) continue;
      const deep = (await e.analyze(fen, { depth: 16, multipv: 1 })).lines[0]; if (!deep || bucket(scoreFor(deep, 'w')) !== v) continue;
      if (v !== 'level') {
        // the advantage must not be a tactic that wins material within the engine's line
        const d = new Chess(fen); let okLine = true;
        for (const m of deep.pv.slice(0, 6)) { try { d.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] }); } catch { okLine = false; break; } }
        if (!okLine || Math.abs(material(d).diff) > 1) continue;
      }
      seen.add(key(fen)); lastTaken = ply;
      out.push({ id: `j${seed}-${out.length + 1}`, fen, score: Math.round(scoreFor(deep, 'w')), verdict: v, line: deep.pv.slice(0, 6), diff, source: 'generated' });
    }
    if ((g + 1) % 10 === 0) console.log(`[seed ${seed}] game ${g + 1}/${games}: ${out.length} kept (${out.filter((p) => p.verdict !== 'level').length} clear), ${Math.round((Date.now() - t0) / 1000)}s`);
  }
  const file = opt('out') ?? `/tmp/judge/part-${seed}.json`;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(out));
  console.log(`[seed ${seed}] done: ${out.length} judged positions from ${games} games`);
  e.terminate(); // last: ending the WASM engine ends the process
}

function merge() {
  const bank = JSON.parse(readFileSync(BANK, 'utf8')) as { judge?: JudgeOut[] };
  const all = files.flatMap((f) => JSON.parse(readFileSync(f, 'utf8')) as JudgeOut[]).sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
  const clear = all.filter((p) => p.verdict !== 'level');
  // the level positions closest to zero, as many as there are clear ones on the larger side times two at most
  const level = all.filter((p) => p.verdict === 'level').sort((a, b) => Math.abs(a.score) - Math.abs(b.score) || a.id.localeCompare(b.id)).slice(0, Math.max(clear.filter((p) => p.verdict === 'white').length, clear.filter((p) => p.verdict === 'black').length));
  bank.judge = [...clear, ...level].sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
  writeFileSync(BANK, JSON.stringify(bank));
  const count: Record<string, number> = {};
  for (const p of bank.judge) count[p.verdict] = (count[p.verdict] ?? 0) + 1;
  console.log(`judged positions: ${bank.judge.length}`, count);
}

if (flag('mine')) mine();
else if (flag('merge')) merge();
else console.log('use --mine or --merge');

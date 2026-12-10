/**
 * Practice sets of the strategic-evaluation module (stage 4): "is there enough for the material?" and
 * "the advantage that one move keeps".
 *
 * Source: games the engine plays against itself at reduced strength, most of them from gambits and other openings in
 * which one side gives up material early. Positions used in a lesson are left out.
 *
 *   npx tsx scripts/add-evaluation-practice.ts --mine --seed 1 --games 300 --out /tmp/evalp/part-1.json   (one process per seed)
 *   npx tsx scripts/add-evaluation-practice.ts --merge /tmp/evalp/part-*.json
 *
 * Compensation. One side is behind by one to three points of material, at least sixteen men are on the board and
 * nobody is in check. The position is searched at depth 10, 14 and 18 and kept when all three searches agree:
 *   - "enough": the side that is behind scores between -0.25 and +2.0 pawns, and is still behind in material six
 *     moves into the engine's line, so the answer is not that the material comes straight back
 *   - "short": the side that is behind scores about what the material is worth and no better (between 0.8 and 2.5
 *     pawns down for one point, 1.5 to 3.5 for two, 2.2 to 4.5 for three), and the gap in material has not grown
 *     by more than a point six moves into the line, so the answer is not that more is lost by force
 * In both cases the engine's first move is neither a capture nor a check, so the position is not in the middle of
 * an exchange, and the count six moves on is taken after any exchange in progress there has finished.
 * Positions in between are left out as unclear. At most four positions are kept from one game.
 *
 * Keep the initiative. The side that is one or two points behind is to move and has enough for it, but at depth 14
 * and 17 the second-best move is at least a pawn worse than the best. These go to the momentum set, not to the
 * compensation set.
 *
 * Momentum. Material is level in points. At depth 10, 14 and 17, with two lines shown, the best move keeps an
 * advantage of 0.9 to 3.5 pawns for the side to move, the second-best move is at least 0.8 of a pawn worse and no
 * better than +0.4, the side to move has at least six legal moves, the best move does not take back a piece that
 * was just taken, and six moves into the line the side to move has gained no material. So the advantage is one of
 * position or time, and exactly one move keeps it.
 *
 * The merge keeps as many "short" positions as "enough" ones, so that neither answer is the safe guess, leaves out any
 * position that a lesson explains, and caps the compensation set at 450 of each answer, evenly spread over the games.
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { Chess, playLine } from '../src/chess/core';
import { material } from '../src/chess/insight';
import { createNodeEngine } from '../src/engine/node';
import { scoreFor } from '../src/engine/uci';
import { STARTS } from './sharp-starts';
import { moveOrderPositions } from './lesson-source-positions';

export interface CompOut { id: string; fen: string; behind: 'w' | 'b'; /** points of material the side is behind */ deficit: number; /** centipawns for the side that is behind, at depth 18 */ score: number; verdict: 'enough' | 'short'; line: string[]; rating: number; source: 'generated' }
export interface MomentumOut { id: string; fen: string; solution: string[]; themes: string[]; rating: number; plies: number; source: 'generated'; kind: 'momentum'; /** centipawns for the side to move after the best move, and how far the second-best falls short */ score: number; gap: number; alt: string; altLine: string[]; /** the engine's line from the position */ line: string[]; /** points of material the side to move is behind (keep-initiative only) */ deficit?: number }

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

/** openings in which one side gives up material for something else */
export const GAMBITS = [
  '1.e4 e5 2.f4 exf4 3.Nf3 g5 4.h4 g4 5.Ne5', '1.e4 e5 2.f4 exf4 3.Bc4', '1.e4 e5 2.f4 exf4 3.Nf3 d6 4.d4 g5', '1.e4 e5 2.f4 exf4 3.Nf3 d5 4.exd5 Nf6',
  '1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.b4 Bxb4 5.c3 Ba5 6.d4 exd4 7.O-O', '1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.b4 Bxb4 5.c3 Be7 6.d4',
  '1.e4 e5 2.d4 exd4 3.c3 dxc3 4.Bc4 cxb2 5.Bxb2', '1.e4 e5 2.d4 exd4 3.c3 dxc3 4.Nxc3', '1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.c3 dxc3 5.Nxc3', '1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Bc4 Bc5 5.c3 dxc3 6.Nxc3',
  '1.e4 c5 2.d4 cxd4 3.c3 dxc3 4.Nxc3 Nc6 5.Nf3 d6 6.Bc4 e6 7.O-O', '1.e4 c5 2.d4 cxd4 3.c3 dxc3 4.Nxc3 Nc6 5.Nf3 e6 6.Bc4 a6', '1.e4 c5 2.b4 cxb4 3.a3 d5 4.exd5 Qxd5 5.Nf3',
  '1.d4 Nf6 2.c4 c5 3.d5 b5 4.cxb5 a6 5.bxa6 Bxa6 6.Nc3 d6', '1.d4 Nf6 2.c4 c5 3.d5 b5 4.cxb5 a6 5.bxa6 g6 6.Nc3 Bxa6',
  '1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.Ba4 Nf6 5.O-O Be7 6.Re1 b5 7.Bb3 O-O 8.c3 d5 9.exd5 Nxd5 10.Nxe5 Nxe5 11.Rxe5 c6',
  '1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.Ng5 d5 5.exd5 Na5 6.Bb5+ c6 7.dxc6 bxc6 8.Be2 h6 9.Nf3 e4', '1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.d4 exd4 5.O-O Nxe4 6.Re1 d5',
  '1.d4 Nf6 2.c4 e5 3.dxe5 Ng4 4.Bf4 Nc6 5.Nf3 Bb4+ 6.Nbd2 Qe7', '1.d4 d5 2.c4 e5 3.dxe5 d4 4.Nf3 Nc6 5.g3', '1.d4 d5 2.e4 dxe4 3.Nc3 Nf6 4.f3 exf3 5.Nxf3',
  '1.d4 Nf6 2.c4 e6 3.g3 d5 4.Bg2 dxc4 5.Nf3 a6 6.O-O b5', '1.d4 d5 2.c4 c6 3.Nc3 e6 4.e4 dxe4 5.Nxe4 Bb4+ 6.Bd2 Qxd4 7.Bxb4 Qxe4+ 8.Be2', '1.d4 d5 2.c4 dxc4 3.e4 b5 4.a4 c6',
  '1.e4 e6 2.d4 d5 3.e5 c5 4.c3 Nc6 5.Nf3 Qb6 6.Bd3 cxd4 7.cxd4 Bd7 8.O-O Nxd4 9.Nxd4 Qxd4 10.Nc3', '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6 6.Bg5 e6 7.f4 Qb6 8.Qd2 Qxb2 9.Rb1 Qa3',
  '1.e4 d5 2.exd5 Nf6 3.c4 e6 4.dxe6 Bxe6', '1.e4 d5 2.exd5 Nf6 3.d4 Bg4 4.f3 Bf5 5.c4 e6 6.dxe6 Nc6', '1.e4 e5 2.Nc3 Nf6 3.f4 d5 4.fxe5 Nxe4 5.Nf3 Bc5',
  '1.e4 c6 2.d4 d5 3.f3 dxe4 4.fxe4 e5 5.Nf3 exd4 6.Bc4', '1.e4 e5 2.Nf3 f5 3.Nxe5 Qf6 4.d4 d6 5.Nc4 fxe4', '1.e4 e5 2.Nf3 Nf6 3.Nxe5 d6 4.Nxf7 Kxf7 5.d4',
  '1.d4 f5 2.e4 fxe4 3.Nc3 Nf6 4.Bg5', '1.e4 Nf6 2.e5 Nd5 3.d4 d6 4.c4 Nb6 5.f4 dxe5 6.fxe5 Nc6 7.Be3 Bf5', '1.c4 e5 2.Nc3 Nf6 3.Nf3 Nc6 4.g3 Bb4 5.Bg2 O-O 6.O-O e4',
];
const OPENINGS = [...GAMBITS, ...GAMBITS, ...STARTS];
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** the verdict for a score of the side that is `d` points behind, or null when it is unclear */
export const compBucket = (s: number, d: number): CompOut['verdict'] | null => {
  if (s >= -25 && s <= 200) return 'enough';
  const hi = [0, -80, -150, -220][d], lo = [0, -250, -350, -450][d];
  return s <= hi && s >= lo ? 'short' : null;
};
const men = (fen: string) => fen.split(' ')[0].replace(/[^a-zA-Z]/g, '').length;
/** the position six moves into a line, or a little later if the sixth move is a capture: an exchange is counted when it is finished. Null when the line ends inside an exchange. */
const after = (fen: string, ucis: string[], n = 6): Chess | null => {
  const d = new Chess(fen); let quiet = true;
  for (let i = 0; i < ucis.length && (i < n || !quiet) && i < n + 3; i++) { const m = ucis[i]; try { quiet = !d.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] }).captured; } catch { return null; } }
  return quiet ? d : null;
};
/** is the first move of a line a capture or a check? Such a position is in the middle of something and cannot be judged by looking */
const forcing = (fen: string, u: string): boolean => { const d = new Chess(fen); try { const m = d.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); return !!m.captured || d.inCheck(); } catch { return true; } };

async function mine() {
  const seed = +(opt('seed') ?? '1'), games = +(opt('games') ?? '40');
  const rand = rng(seed * 7919 + 13);
  const taught = lessonPositions(); const seen = new Set<string>();
  const e = createNodeEngine(); await e.init();
  const comps: CompOut[] = []; const mom: MomentumOut[] = [];
  const t0 = Date.now(); const dbg: Record<string, number> = { pre: 0, recap: 0, gain: 0 };
  for (const o of GAMBITS) { const r = playLine(new Chess().fen(), o); if (!r.ok) console.log(`opening does not parse: ${o}: ${r.error}`); }
  for (let g = 0; g < games; g++) {
    const c = new Chess();
    for (const m of playLine(c.fen(), OPENINGS[Math.floor(rand() * OPENINGS.length)]).moves) c.move(m.san);
    const style = { w: { depth: [3, 5, 7, 9][Math.floor(rand() * 4)], temp: [25, 50, 90][Math.floor(rand() * 3)] }, b: { depth: [3, 5, 7, 9][Math.floor(rand() * 4)], temp: [25, 50, 90][Math.floor(rand() * 3)] } };
    e.newGame();
    let lastComp = -9, lastMom = -9, perGame = 0, lastCapture: string | null = null;
    while (!c.isGameOver() && c.history().length < 90) {
      const stm = c.turn(); const st = style[stm]; const fen = c.fen(); const ply = c.history().length;
      const a = await e.analyze(fen, { depth: st.depth, multipv: 4 });
      if (!a.lines.length) break;
      const best = scoreFor(a.lines[0], stm);
      const fresh = ply >= 14 && !c.inCheck() && !seen.has(key(fen)) && !taught.has(key(fen));
      const mat = material(c);
      // ---- compensation ----
      if (fresh && mat.diff !== 0 && Math.abs(mat.diff) <= 3 && men(fen) >= 16 && ply - lastComp >= 8 && perGame < 4) {
        const behind: 'w' | 'b' = mat.diff > 0 ? 'b' : 'w'; const d = Math.abs(mat.diff);
        const sFor = (cp: number) => (behind === stm ? cp : -cp);
        const v0 = compBucket(sFor(best), d);
        if (v0 && (v0 === 'enough' || rand() < 0.5)) {
          let v: CompOut['verdict'] | null = v0; let deep = a.lines[0];
          for (const depth of [10, 14, 18]) {
            const l = (await e.analyze(fen, { depth, multipv: 1 })).lines[0];
            if (!l || compBucket(sFor(scoreFor(l, stm)), d) !== v0) { v = null; break; }
            deep = l;
          }
          if (v) {
            const end = after(fen, deep.pv); const diff2 = end ? material(end).diff : null;
            const still = diff2 !== null && (behind === 'b' ? diff2 : -diff2); // points the same side is behind at the end of the line
            const ok = still !== false && (v === 'enough' ? still >= 1 : Math.abs(still - d) <= 1) && !forcing(fen, deep.pv[0]);
            // the side that is behind is to move and has enough: does only one move keep it?
            let only: MomentumOut | null = null;
            if (still !== false && still >= 1 && v === 'enough' && behind === stm && d <= 2 && c.moves().length >= 6) {
              let top = deep, second = deep, keep = true;
              for (const depth of [14, 17]) {
                const r = await e.analyze(fen, { depth, multipv: 2 });
                if (r.lines.length < 2) { keep = false; break; }
                const b1 = scoreFor(r.lines[0], stm), b2 = scoreFor(r.lines[1], stm);
                if (!(b1 >= -25 && b1 <= 250 && b1 - b2 >= 100) || (depth > 14 && r.lines[0].pv[0] !== top.pv[0])) { keep = false; break; }
                top = r.lines[0]; second = r.lines[1];
              }
              const u = top.pv[0];
              if (keep && !(lastCapture && u.slice(2, 4) === lastCapture) && top.pv.length >= 4) {
                const e2 = after(fen, top.pv); const d2 = e2 ? material(e2).diff : null;
                if (d2 !== null && (behind === 'b' ? d2 : -d2) >= 1) only = { id: `mi${seed}-${mom.length + 1}`, fen, solution: [u], themes: ['keep-initiative'], rating: 1750, plies: ply, source: 'generated', kind: 'momentum', score: Math.round(scoreFor(top, stm)), gap: Math.round(scoreFor(top, stm) - scoreFor(second, stm)), alt: second.pv[0], altLine: second.pv.slice(1, 5), line: top.pv.slice(0, 7), deficit: d };
              }
            }
            if (only) { seen.add(key(fen)); lastComp = ply; mom.push(only); }
            else if (ok) { seen.add(key(fen)); lastComp = ply; perGame++; comps.push({ id: `c${seed}-${comps.length + 1}`, fen, behind, deficit: d, score: Math.round(sFor(scoreFor(deep, stm))), verdict: v, line: deep.pv.slice(0, 8), rating: 1600 + 50 * (d - 1), source: 'generated' }); }
          }
        }
      }
      // ---- momentum ----
      const probe = fresh && mat.diff === 0 && men(fen) >= 14 && ply - lastMom >= 6 && c.moves().length >= 6 && best >= 40 && best <= 450 ? await e.analyze(fen, { depth: 8, multipv: 2 }) : null;
      if (probe && probe.lines.length >= 2 && scoreFor(probe.lines[0], stm) >= 80 && scoreFor(probe.lines[0], stm) - scoreFor(probe.lines[1], stm) >= 70) {
        let keep = true; let top = a.lines[0], second = a.lines[1]; dbg.pre++;
        for (const depth of [10, 14, 17]) {
          const r = await e.analyze(fen, { depth, multipv: 2 });
          if (r.lines.length < 2) { keep = false; break; }
          const b1 = scoreFor(r.lines[0], stm), b2 = scoreFor(r.lines[1], stm);
          if (!(b1 >= 90 && b1 <= 350 && b2 <= 50 && b1 - b2 >= 80) || (depth > 10 && r.lines[0].pv[0] !== top.pv[0])) { keep = false; dbg[`d${depth}`] = (dbg[`d${depth}`] ?? 0) + 1; break; }
          top = r.lines[0]; second = r.lines[1];
        }
        const u = top.pv[0];
        if (keep && lastCapture && u.slice(2, 4) === lastCapture) { keep = false; dbg.recap++; } // a recapture is not a discovery
        if (keep) {
          const end = after(fen, top.pv); const diff2 = end ? material(end).diff : null;
          const gain = diff2 === null ? 99 : stm === 'w' ? diff2 : -diff2;
          if (!(gain <= 0 && gain >= -3)) dbg.gain++;
          if (gain <= 0 && gain >= -3 && top.pv.length >= 4) {
            seen.add(key(fen)); lastMom = ply;
            mom.push({ id: `mo${seed}-${mom.length + 1}`, fen, solution: [u], themes: ['keep-advantage'], rating: 1700, plies: ply, source: 'generated', kind: 'momentum', score: Math.round(scoreFor(top, stm)), gap: Math.round(scoreFor(top, stm) - scoreFor(second, stm)), alt: second.pv[0], altLine: second.pv.slice(1, 5), line: top.pv.slice(0, 7) });
          }
        }
      }
      const weights = a.lines.map((l) => Math.exp((scoreFor(l, stm) - best) / st.temp));
      let pick = a.lines[0]; let x = rand() * weights.reduce((s, w) => s + w, 0);
      for (let i = 0; i < weights.length; i++) { x -= weights[i]; if (x <= 0) { pick = a.lines[i]; break; } }
      const mv = c.move({ from: pick.pv[0].slice(0, 2), to: pick.pv[0].slice(2, 4), promotion: pick.pv[0][4] });
      lastCapture = mv.captured ? mv.to : null;
    }
    if ((g + 1) % 10 === 0) console.log(`[seed ${seed}] game ${g + 1}/${games}: ${comps.length} compensation (${comps.filter((p) => p.verdict === 'enough').length} enough), ${mom.length} momentum, ${Math.round((Date.now() - t0) / 1000)}s`);
  }
  const file = opt('out') ?? `/tmp/evalp/part-${seed}.json`;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify({ comps, mom }));
  if (process.env.VDEBUG) console.log('momentum filter', dbg);
  console.log(`[seed ${seed}] done: ${comps.length} compensation positions, ${mom.length} momentum positions from ${games} games`);
  e.terminate(); // last: ending the WASM engine ends the process
}

/** the app ships the whole bank, so the compensation set is capped: this many "enough" positions and as many "short" ones */
const MAX_ENOUGH = 450;

function merge() {
  const bank = JSON.parse(readFileSync(BANK, 'utf8')) as { comps?: CompOut[]; momentum?: MomentumOut[] };
  const parts = files.map((f) => JSON.parse(readFileSync(f, 'utf8')) as { comps: CompOut[]; mom: MomentumOut[] });
  const byId = <T extends { id: string }>(xs: T[]) => xs.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
  const uniq = <T extends { fen: string }>(xs: T[]) => { const s = new Set<string>(); return xs.filter((x) => (s.has(key(x.fen)) ? false : (s.add(key(x.fen)), true))); };
  // a position that a lesson explains is not also a practice question
  const taught = new Set([...lessonPositions()].map(key));
  const fresh = <T extends { fen: string }>(xs: T[]) => xs.filter((x) => !taught.has(key(x.fen)));
  /** at most n of xs, evenly spaced, so that every run of games and every opening stays represented */
  const thin = <T>(xs: T[], n: number) => (xs.length <= n ? xs : Array.from({ length: n }, (_, i) => xs[Math.floor((i * xs.length) / n)]));
  const all = fresh(uniq(byId(parts.flatMap((p) => p.comps))));
  const enough = [1, 2, 3].flatMap((d) => { const xs = all.filter((p) => p.verdict === 'enough' && p.deficit === d); return thin(xs, Math.round((MAX_ENOUGH * xs.length) / Math.max(1, all.filter((p) => p.verdict === 'enough').length))); });
  // as many "short" as "enough", spread over the sizes of the deficit in the same proportion as far as possible
  const short: CompOut[] = [];
  for (const d of [1, 2, 3]) short.push(...thin(all.filter((p) => p.verdict === 'short' && p.deficit === d), Math.max(enough.filter((p) => p.deficit === d).length, Math.round(enough.length / 6))));
  bank.comps = byId([...enough, ...thin(short, enough.length)]);
  bank.momentum = fresh(uniq(byId(parts.flatMap((p) => p.mom))));
  writeFileSync(BANK, JSON.stringify(bank));
  const count: Record<string, number> = {};
  for (const p of bank.comps) count[`${p.verdict}-${p.deficit}`] = (count[`${p.verdict}-${p.deficit}`] ?? 0) + 1;
  console.log(`compensation positions: ${bank.comps.length}`, count, `momentum positions: ${bank.momentum.length}`);
}

if (flag('mine')) mine();
else if (flag('merge')) merge();
else console.log('use --mine or --merge');

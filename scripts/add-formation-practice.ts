/**
 * Practice positions for the advanced pawn-structures module (stage 4), sorted by formation.
 *
 * Source: games the engine plays against itself at reduced strength, each started from a well-known opening line
 * that reaches the formation (src/chess/formations.ts). While the formation is still on the board three kinds of
 * position are taken:
 *
 *   plan moves ("what does the structure ask for?"): material within a pawn of level, nobody in check. One move
 *     that is neither a capture, a check nor a promotion is the engine's first choice at depth 12 and at depth 16,
 *     each time at least half a pawn better than its second choice, with a score for the mover between -1.2 and
 *     +3.0. The first six moves of the engine's line win no material. And the position is not a defensive one:
 *     if the mover could pass, he would stand no more than 0.8 of a pawn worse than after the second choice.
 *
 *   break decisions ("break now, or prepare?"): the side to move can play one of the formation's thematic pawn
 *     advances. The advance is compared with the engine's best move at depth 16 and kept when it is the best move
 *     or within 0.2 of a pawn of it ("now"), or between 0.9 and 9 pawns worse ("not yet").
 *
 *   centre positions ("what kind of centre is this?"): at most one from a game, where the d- and e-pawns make the
 *     centre plainly closed, open or semi-open (centreType), material is within a pawn of level and the engine's
 *     score at depth 14 is within 1.5 pawns of zero. The engine's first choice and line are stored for the feedback.
 *
 *   npx tsx scripts/add-formation-practice.ts --check
 *   npx tsx scripts/add-formation-practice.ts --mine --formation maroczy --seed 1 --games 60 --out /tmp/form/maroczy-1.json
 *   npx tsx scripts/add-formation-practice.ts --merge /tmp/form/*.json
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { Chess, playLine, tryChess } from '../src/chess/core';
import { centreType, formationBreaks, formationsOf, FORMATIONS, type CentreType, type FormationId } from '../src/chess/formations';
import { material } from '../src/chess/insight';
import { createNodeEngine } from '../src/engine/node';
import { scoreFor } from '../src/engine/uci';
import { STARTS as OLD } from './add-structure-practice';
import { LESSONS } from '../src/content/index';
import { moveOrderPositions, stepStart } from './lesson-source-positions';

export interface PlanOut {
  id: string; fen: string; solution: string[]; themes: string[]; rating: number; plies: number; source: 'generated'; kind: 'plan';
  fm: FormationId; /** the mover is the side the formation is named for */ owner: boolean; /** the solution is one of the formation's thematic pawn breaks */ brk: boolean;
  score: number; gap: number; alt: string; altLine: string[]; line: string[];
  /** centipawns by which passing (if it were allowed) would be worse than the second choice */ need: number;
}
export interface FormBreakOut { id: string; fen: string; move: string; now: boolean; loss: number; best: string; line: string[]; bestLine: string[]; fm: FormationId; owner: boolean; rating: number; source: 'generated' }
export interface CentreOut { id: string; fen: string; type: CentreType; side?: 'w' | 'b'; best: string; line: string[]; score: number; source: 'generated' }

const args = process.argv.slice(2);
const flag = (n: string) => args.includes(`--${n}`);
const opt = (n: string) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };
const files = args.filter((a, i) => !a.startsWith('--') && !['--seed', '--games', '--out', '--formation'].includes(args[i - 1] ?? ''));
const BANK = new URL('../src/content/data/practice.generated.json', import.meta.url);
const key = (fen: string) => fen.split(' ').slice(0, 4).join(' ');

export const STARTS: Record<FormationId, string[]> = {
  carlsbad: OLD.carlsbad,
  iqp: OLD.iqp,
  hanging: OLD.hanging,
  maroczy: [
    '1.e4 c5 2.Nf3 Nc6 3.d4 cxd4 4.Nxd4 g6 5.c4 Bg7 6.Be3 Nf6 7.Nc3 O-O 8.Be2 d6 9.O-O Bd7',
    '1.e4 c5 2.Nf3 Nc6 3.d4 cxd4 4.Nxd4 g6 5.c4 Nf6 6.Nc3 d6 7.Be2 Nxd4 8.Qxd4 Bg7 9.Be3 O-O 10.Qd2',
    '1.c4 c5 2.Nf3 Nf6 3.Nc3 e6 4.g3 b6 5.Bg2 Bb7 6.O-O Be7 7.d4 cxd4 8.Qxd4 d6 9.e4 a6',
    '1.e4 c5 2.Nf3 e6 3.d4 cxd4 4.Nxd4 a6 5.c4 Nf6 6.Nc3 Qc7 7.Be2 b6 8.O-O Bb7 9.f3 d6',
    '1.Nf3 c5 2.c4 Nc6 3.d4 cxd4 4.Nxd4 g6 5.e4 Bg7 6.Be3 Nf6 7.Nc3 Ng4 8.Qxg4 Nxd4 9.Qd1 Ne6',
    '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Qxd4 Nc6 5.Bb5 Bd7 6.Bxc6 Bxc6 7.c4 Nf6 8.Nc3 g6 9.O-O Bg7',
  ],
  french: [
    '1.e4 e6 2.d4 d5 3.e5 c5 4.c3 Nc6 5.Nf3 Qb6 6.a3 Nh6 7.b4 cxd4 8.cxd4 Nf5 9.Bb2 Bd7',
    '1.e4 e6 2.d4 d5 3.e5 c5 4.c3 Nc6 5.Nf3 Bd7 6.Be2 Nge7 7.Na3 cxd4 8.cxd4 Nf5 9.Nc2 Qb6',
    '1.e4 e6 2.d4 d5 3.Nc3 Nf6 4.e5 Nfd7 5.f4 c5 6.Nf3 Nc6 7.Be3 Be7 8.Qd2 O-O 9.Be2 b6',
    '1.e4 e6 2.d4 d5 3.Nd2 Nf6 4.e5 Nfd7 5.Bd3 c5 6.c3 Nc6 7.Ne2 cxd4 8.cxd4 Qb6 9.Nf3',
    '1.e4 e6 2.d4 d5 3.Nc3 Bb4 4.e5 c5 5.a3 Bxc3+ 6.bxc3 Ne7 7.Nf3 Qa5 8.Bd2 Nbc6 9.Be2 Bd7',
    '1.e4 e6 2.d4 d5 3.Nc3 Nf6 4.Bg5 Be7 5.e5 Nfd7 6.Bxe7 Qxe7 7.f4 O-O 8.Nf3 c5 9.Qd2 Nc6',
    '1.e4 c6 2.d4 d5 3.e5 Bf5 4.Nf3 e6 5.Be2 Nd7 6.O-O Ne7 7.Nbd2 h6 8.Nb3 Bh7',
  ],
  sicilian: [
    '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6 6.Be2 e5 7.Nb3 Be7 8.O-O O-O 9.Be3 Be6',
    '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 e6 6.Be2 Be7 7.O-O O-O 8.f4 Nc6 9.Be3 a6',
    '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be2 Bg7 7.O-O O-O 8.Be3 Nc6 9.Nb3 Be6',
    '1.e4 c5 2.Nf3 Nc6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 d6 6.Be2 e5 7.Nb3 Be7 8.O-O O-O 9.Be3 Be6',
    '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6 6.Be3 e6 7.f3 b5 8.Qd2 Nbd7 9.g4 h6',
    '1.e4 c5 2.Nf3 e6 3.d4 cxd4 4.Nxd4 Nc6 5.Nc3 d6 6.Be3 Nf6 7.Be2 Be7 8.O-O O-O 9.f4 Bd7',
    '1.e4 c5 2.Nf3 Nc6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 d6 6.Bg5 e6 7.Qd2 Be7 8.O-O-O O-O 9.f4 Nxd4 10.Qxd4 Qa5',
  ],
  kid: [
    '1.d4 Nf6 2.c4 g6 3.Nc3 Bg7 4.e4 d6 5.Nf3 O-O 6.Be2 e5 7.O-O Nc6 8.d5 Ne7 9.Ne1 Nd7',
    '1.d4 Nf6 2.c4 g6 3.Nc3 Bg7 4.e4 d6 5.Nf3 O-O 6.Be2 e5 7.d5 a5 8.Bg5 h6 9.Bh4 Na6',
    '1.d4 Nf6 2.c4 g6 3.Nc3 Bg7 4.e4 d6 5.f3 O-O 6.Be3 e5 7.d5 Nh5 8.Qd2 f5 9.O-O-O Nd7',
    '1.d4 Nf6 2.c4 g6 3.Nc3 Bg7 4.e4 d6 5.Nf3 O-O 6.Be2 e5 7.O-O Nc6 8.d5 Ne7 9.b4 Nh5 10.Re1 f5',
    '1.d4 Nf6 2.c4 g6 3.Nc3 Bg7 4.e4 d6 5.h3 O-O 6.Nf3 e5 7.d5 a5 8.Bg5 Na6 9.Be2 Qe8',
    '1.d4 Nf6 2.c4 g6 3.Nc3 Bg7 4.e4 d6 5.Be2 O-O 6.Bg5 Na6 7.Qd2 e5 8.d5 c6 9.f3 cxd5 10.cxd5 Bd7',
  ],
  stonewall: [
    '1.d4 f5 2.g3 Nf6 3.Bg2 e6 4.Nf3 d5 5.O-O Bd6 6.c4 c6 7.b3 Qe7 8.Bb2 O-O 9.Nbd2 b6',
    '1.d4 f5 2.c4 Nf6 3.g3 e6 4.Bg2 d5 5.Nf3 c6 6.O-O Bd6 7.Nc3 O-O 8.Qc2 Ne4 9.Rb1 Nd7',
    '1.d4 f5 2.g3 Nf6 3.Bg2 e6 4.c4 d5 5.Nh3 c6 6.O-O Bd6 7.Qc2 O-O 8.Nd2 Nbd7 9.Nf3 Ne4',
    '1.d4 d5 2.e3 Nf6 3.Bd3 c5 4.c3 Nc6 5.f4 Bg4 6.Nf3 e6 7.O-O Bd6 8.Nbd2 O-O 9.Qe1',
    '1.d4 d5 2.e3 Nf6 3.Bd3 e6 4.Nd2 c5 5.c3 Nc6 6.f4 Bd6 7.Ngf3 O-O 8.O-O b6 9.Ne5 Bb7',
    '1.d4 d5 2.c4 e6 3.Nc3 c6 4.e3 f5 5.Nf3 Nf6 6.Bd3 Bd6 7.O-O O-O 8.b3 Qe7 9.Bb2 b6',
    '1.d4 e6 2.c4 f5 3.g3 Nf6 4.Bg2 d5 5.Nf3 Be7 6.O-O O-O 7.b3 c6 8.Ba3 Nbd7 9.Bxe7 Qxe7',
  ],
};

function lessonPositions(): Set<string> {
  const dir = new URL('../src/content/lessons/', import.meta.url);
  const out = new Set<string>();
  for (const f of readdirSync(dir)) for (const m of readFileSync(new URL(f, dir), 'utf8').matchAll(/[1-8pnbrqkPNBRQK/]{15,} [wb] [KQkq-]+ [a-h1-8-]+/g)) out.add(m[0]);
  for (const k of moveOrderPositions(dir)) out.add(k);
  // and the positions a lesson reaches by its own moves: after each move of a sequence, and after the answer to an exercise and the reply to it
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
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const uci = (c: Chess, u: string) => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
/** the position after a line, or null when the line does not play */
function after(fen: string, line: string[]): Chess | null { const d = new Chess(fen); for (const m of line) { try { uci(d, m); } catch { return null; } } return d; }
/** the same position with the other side to move */
function passed(fen: string): string | null { const p = fen.split(' '); p[1] = p[1] === 'w' ? 'b' : 'w'; p[3] = '-'; const f = p.join(' '); return tryChess(f) ? f : null; }
const TAG: Record<FormationId, string> = { carlsbad: 'c', maroczy: 'm', iqp: 'i', hanging: 'h', french: 'f', sicilian: 's', kid: 'k', stonewall: 'w' };

async function mine() {
  const id = (opt('formation') ?? 'maroczy') as FormationId;
  const starts = STARTS[id]; if (!starts) throw new Error(`unknown formation ${id}`);
  const seed = +(opt('seed') ?? '1'), games = +(opt('games') ?? '40');
  const rand = rng(seed * 7919 + FORMATIONS.indexOf(id) * 131 + 5);
  const taught = lessonPositions(); const seen = new Set<string>();
  const e = createNodeEngine(); await e.init();
  const plans: PlanOut[] = []; const breaks: FormBreakOut[] = []; const centres: CentreOut[] = [];
  const t0 = Date.now(); const dbg = { pre: 0, d12: 0, d16: 0, mat: 0, pass: 0 }; let nNow = 0, nWait = 0;
  for (let g = 0; g < games; g++) {
    const start = playLine(new Chess().fen(), starts[g % starts.length]);
    if (!start.ok) throw new Error(start.error);
    const c = new Chess(start.fens[start.fens.length - 1]);
    const style = { w: { depth: [3, 5, 7, 9][Math.floor(rand() * 4)], temp: [25, 50, 90][Math.floor(rand() * 3)] }, b: { depth: [3, 5, 7, 9][Math.floor(rand() * 4)], temp: [25, 50, 90][Math.floor(rand() * 3)] } };
    e.newGame();
    let lastPlan = -9, lastBreak = -9, ply = 0, gone = 0, centreDone = false; const centreFrom = 4 + Math.floor(rand() * 24);
    while (!c.isGameOver() && ply < 70 && gone < 6) {
      const stm = c.turn(); const st = style[stm];
      const a = await e.analyze(c.fen(), { depth: st.depth, multipv: 4 });
      if (!a.lines.length) break;
      const top0 = scoreFor(a.lines[0], stm);
      const weights = a.lines.map((l) => Math.exp((scoreFor(l, stm) - top0) / st.temp));
      let pick = a.lines[0]; let x = rand() * weights.reduce((s, w) => s + w, 0);
      for (let i = 0; i < weights.length; i++) { x -= weights[i]; if (x <= 0) { pick = a.lines[i]; break; } }
      uci(c, pick.pv[0]); ply++;
      const fen = c.fen();
      if (c.isGameOver()) break;
      if (c.inCheck() || seen.has(key(fen)) || taught.has(key(fen))) continue;
      const mover = c.turn(); const diff = material(c).diff; const mine = (d: number) => (mover === 'w' ? d : -d);
      // ---- a centre position (taken whatever has become of the formation) ----
      if (!centreDone && ply >= centreFrom && Math.abs(diff) <= 1) {
        const ct = centreType(fen);
        if (ct) {
          const l = (await e.analyze(fen, { depth: 14, multipv: 1 })).lines[0];
          if (l && Math.abs(scoreFor(l, 'w')) <= 150) { centreDone = true; centres.push({ id: `ct${TAG[id]}${seed}-${centres.length + 1}`, fen, type: ct.type, ...(ct.side ? { side: ct.side } : {}), best: l.pv[0], line: l.pv.slice(0, 6), score: Math.round(scoreFor(l, 'w')), source: 'generated' }); }
        }
      }
      const fact = formationsOf(fen).find((f) => f.id === id);
      if (!fact) { gone++; continue; }
      gone = 0;
      if (ply < 2) continue;
      const owner = fact.owner === mover;
      const thematic = formationBreaks(c, fact);
      // ---- a break decision ----
      if (thematic.length && ply - lastBreak >= 3 && Math.abs(diff) <= 2) {
        // a shallow look first: "not yet" is by far the commoner answer, so it is searched deeply only while it is not far ahead of "now"
        const pre = (await e.analyze(fen, { depth: 10, multipv: 1 })).lines[0];
        const cands: string[] = [];
        if (pre && Math.abs(scoreFor(pre, mover)) <= 400) for (const mv of thematic) {
          if (pre.pv[0] === mv) { cands.push(mv); continue; }
          const alt = (await e.analyze(fen, { depth: 10, multipv: 1, searchmoves: [mv] })).lines[0]; if (!alt || alt.pv[0] !== mv) continue;
          const loss = scoreFor(pre, mover) - scoreFor(alt, mover);
          if (loss <= 50 || (loss >= 90 && loss <= 900 && nWait < nNow + 3)) cands.push(mv);
        }
        const top = cands.length ? (await e.analyze(fen, { depth: 16, multipv: 1 })).lines[0] : null;
        if (top && Math.abs(scoreFor(top, mover)) <= 400) {
          const bestScore = scoreFor(top, mover);
          for (const mv of cands) {
            let loss = 0; let line = top.pv.slice(0, 7);
            if (top.pv[0] !== mv) {
              const alt = (await e.analyze(fen, { depth: 16, multipv: 1, searchmoves: [mv] })).lines[0]; if (!alt || alt.pv[0] !== mv) continue;
              loss = Math.round(bestScore - scoreFor(alt, mover)); line = alt.pv.slice(0, 7);
            }
            const now = loss <= 20 ? true : loss >= 90 && loss <= 900 ? false : null;
            if (now === null || (!now && nWait >= nNow + 3)) continue;
            lastBreak = ply; if (now) nNow++; else nWait++;
            breaks.push({ id: `fb${TAG[id]}${seed}-${breaks.length + 1}`, fen, move: mv, now, loss: Math.max(0, loss), best: top.pv[0], line, bestLine: top.pv.slice(0, 7), fm: id, owner, rating: 1700, source: 'generated' });
            break;
          }
        }
      }
      // ---- a plan move ----
      if (Math.abs(diff) <= 1 && ply - lastPlan >= 2 && c.moves().length >= 8) {
        const quiet = (u: string) => { const d = new Chess(fen); const m = uci(d, u); return !m.captured && !m.promotion && !d.inCheck(); };
        const two = async (depth: number) => { const r = await e.analyze(fen, { depth, multipv: 2 }); return r.lines.length >= 2 ? { top: r.lines[0], second: r.lines[1], s1: scoreFor(r.lines[0], mover), s2: scoreFor(r.lines[1], mover) } : null; };
        const p8 = await two(8);
        if (!p8 || p8.s1 - p8.s2 < 35 || !quiet(p8.top.pv[0])) continue;
        dbg.pre++;
        const p12 = await two(12);
        if (!p12 || p12.s1 - p12.s2 < 50 || p12.s1 < -120 || p12.s1 > 300 || !quiet(p12.top.pv[0])) continue;
        dbg.d12++;
        const p16 = await two(16);
        if (!p16 || p16.top.pv[0] !== p12.top.pv[0] || p16.s1 - p16.s2 < 50 || p16.s1 < -120 || p16.s1 > 300 || p16.top.pv.length < 4) continue;
        dbg.d16++;
        const end = after(fen, p16.top.pv.slice(0, 6)); if (!end) continue;
        const gain = mine(material(end).diff) - mine(diff);
        if (gain > 0 || gain < -1) continue;
        dbg.mat++;
        const pf = passed(fen); if (!pf) continue;
        const np = (await e.analyze(pf, { depth: 12, multipv: 1 })).lines[0]; if (!np) continue;
        // how much worse passing would be than the second choice: a large number means the first choice answers a threat (the merge decides)
        const need = Math.round(p16.s2 - scoreFor(np, mover));
        if (need <= 80) dbg.pass++;
        seen.add(key(fen)); lastPlan = ply;
        const u = p16.top.pv[0];
        plans.push({ id: `pl${TAG[id]}${seed}-${plans.length + 1}`, fen, solution: [u], themes: [`plan-${id}`], rating: 1700, plies: start.moves.length + ply, source: 'generated', kind: 'plan', fm: id, owner, brk: thematic.includes(u), score: Math.round(p16.s1), gap: Math.round(p16.s1 - p16.s2), alt: p16.second.pv[0], altLine: p16.second.pv.slice(1, 6), line: p16.top.pv.slice(0, 7), need });
      }
    }
    if ((g + 1) % 10 === 0) console.log(`[${id} ${seed}] game ${g + 1}/${games}: ${plans.length} plans (${plans.filter((p) => p.brk).length} breaks, ${plans.filter((p) => p.owner).length} owner), ${breaks.length} break decisions (${breaks.filter((b) => b.now).length} now), ${centres.length} centres, ${JSON.stringify(dbg)}, ${Math.round((Date.now() - t0) / 1000)}s`);
  }
  const file = opt('out') ?? `/tmp/form/${id}-${seed}.json`;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify({ plans, breaks, centres }));
  console.log(`[${id} ${seed}] done: ${plans.length} plans, ${breaks.length} break decisions, ${centres.length} centres from ${games} games`);
  e.terminate(); // last: ending the WASM engine ends the process
}

/** caps: plan moves for one formation, break decisions with each answer for one formation, centre positions of each kind */
const MAX_PLANS = 90, MAX_BREAKS = 50, MAX_CENTRES = 120;
/** a plan move must not be the answer to a threat: passing may cost at most this many centipawns more than the second-best move does */
const MAX_NEED = 80;
/** formations whose own-side break decisions the stage-3 set (scripts/add-structure-practice.ts) already holds */
const OLD_BREAKS: FormationId[] = ['carlsbad', 'iqp', 'hanging'];
function thin<T>(xs: T[], n: number): T[] { if (xs.length <= n) return xs; const out: T[] = []; for (let i = 0; i < n; i++) out.push(xs[Math.floor((i * xs.length) / n)]); return out; }
function merge() {
  const bank = JSON.parse(readFileSync(BANK, 'utf8')) as Record<string, unknown> & { plans?: PlanOut[]; fbreaks?: FormBreakOut[]; centres?: CentreOut[] };
  const parts = files.map((f) => JSON.parse(readFileSync(f, 'utf8')) as { plans: PlanOut[]; breaks: FormBreakOut[]; centres: CentreOut[] });
  const taught = lessonPositions();
  const order = (a: { id: string }, b: { id: string }) => a.id.localeCompare(b.id, 'en', { numeric: true });
  const uniq = <T extends { id: string; fen: string }>(xs: T[]) => { const s = new Set<string>(); return xs.sort(order).filter((x) => !taught.has(key(x.fen)) && !s.has(key(x.fen)) && (s.add(key(x.fen)), true)); };
  const plans = uniq(parts.flatMap((p) => p.plans.filter((x) => x.need <= MAX_NEED))), breaks = uniq(parts.flatMap((p) => p.breaks)), centres = uniq(parts.flatMap((p) => p.centres));
  bank.plans = FORMATIONS.flatMap((id) => thin(plans.filter((p) => p.fm === id), MAX_PLANS));
  bank.fbreaks = FORMATIONS.flatMap((id) => {
    const mine = breaks.filter((b) => b.fm === id && !(OLD_BREAKS.includes(id) && b.owner));
    const yes = mine.filter((b) => b.now).sort((a, b) => a.loss - b.loss || order(a, b)), no = mine.filter((b) => !b.now);
    const n = Math.min(yes.length, no.length, MAX_BREAKS);
    return [...yes.slice(0, n), ...[...no.filter((b) => b.loss <= 400), ...no.filter((b) => b.loss > 400)].slice(0, n)].sort(order);
  });
  const per = Math.min(MAX_CENTRES, ...(['closed', 'open', 'semi-open'] as CentreType[]).map((t) => centres.filter((x) => x.type === t).length));
  bank.centres = (['closed', 'open', 'semi-open'] as CentreType[]).flatMap((t) => thin(centres.filter((x) => x.type === t), per));
  writeFileSync(BANK, JSON.stringify(bank));
  const by = <T,>(xs: T[], f: (x: T) => string) => { const c: Record<string, number> = {}; for (const x of xs) c[f(x)] = (c[f(x)] ?? 0) + 1; return c; };
  console.log(`plan moves: ${bank.plans.length} of ${plans.length}`, by(bank.plans, (p) => p.fm), by(bank.plans, (p) => `${p.owner ? 'owner' : 'other'}${p.brk ? '-break' : ''}`));
  console.log(`break decisions: ${bank.fbreaks.length} of ${breaks.length}`, by(bank.fbreaks, (b) => `${b.fm}-${b.now ? 'now' : 'wait'}`));
  console.log(`centres: ${bank.centres.length} of ${centres.length}`, by(centres, (x) => x.type));
}

if (flag('mine')) mine();
else if (flag('merge')) merge();
else if (flag('check')) {
  for (const [id, lines] of Object.entries(STARTS)) for (const l of lines) {
    const r = playLine(new Chess().fen(), l); const fen = r.fens[r.fens.length - 1];
    const f = formationsOf(fen).find((x) => x.id === id);
    console.log(id.padEnd(10), r.ok ? (f ? `ok  owner ${f.owner}` : 'NOT ON BOARD') : `BAD ${r.error}`, '| also:', formationsOf(fen).filter((x) => x.id !== id).map((x) => `${x.id}/${x.owner}`).join(',') || '-', '| centre:', centreType(fen)?.type ?? '-', '|', fen);
  }
} else console.log('use --mine, --merge or --check');

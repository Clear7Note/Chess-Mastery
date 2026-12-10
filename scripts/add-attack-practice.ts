/**
 * Attacking positions for the practice bank (stage 3, attacking chess).
 *
 * Source: games the engine plays against itself at reduced and unequal strength, each started from a sharp opening
 * line (opposite-side castling, gambits, a king kept in the centre). Two kinds of position are taken:
 *
 *   attack positions ("find the attacking move"): the side to move has a queen, one move is clearly best (at least
 *     1.3 pawns up and at least 0.9 of a pawn better than the second choice, or two pawns better when the second
 *     choice is itself worth more than +4.5, at depth 8, 12 and 16), and that move is an attacking move by the tests of src/chess/attack.ts: a sacrifice on
 *     the king's shelter, a move against a king still in the centre, a pawn storm with the kings on opposite wings,
 *     a pawn move that touches the shelter, or a quiet move that adds a piece to the attack. The solution goes on
 *     while the attacker's next move is again clearly best, up to three moves.
 *
 *   sacrifice decisions ("does the sacrifice work?"): a piece can take a pawn of the king's shelter and be taken
 *     back, and at least two of the attacker's pieces already bear on the king's zone. The sacrifice is compared
 *     with the engine's best move at depth 16 and kept when it is the best move or within 0.25 of a pawn of it and
 *     good for the attacker ("sound"), or at least 1.5 pawns worse ("unsound").
 *
 *   npx tsx scripts/add-attack-practice.ts --check
 *   npx tsx scripts/add-attack-practice.ts --mine --seed 1 --games 150 --out /tmp/attack/part-1.json   (one process per seed)
 *   npx tsx scripts/add-attack-practice.ts --mine --build --seed 9 --games 150 --out /tmp/attack/part-9.json   (rook lifts, batteries and pawn levers only, with a margin of half a pawn; ids start gb)
 *   npx tsx scripts/add-attack-practice.ts --merge /tmp/attack/part-*.json
 *
 * The merge classifies every attack position again with the tests as they stand, drops lines in which the attacker's
 * queen leaves the board, cuts a line before a promotion, and leaves out every position that a lesson shows or passes through (so it must be run
 * again after a lesson that uses a mined position is written or changed). Of the sacrifice decisions it keeps only real offers (the piece can be taken where it lands,
 * and the move is not mate on the spot), with the two answers in equal numbers for each kind of piece given up.
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { Chess, pieces, playLine } from '../src/chess/core';
import { attackTheme, kingZone, reinforceKind, shieldSacrifices, type AttackTheme } from '../src/chess/attack';
import { material } from '../src/chess/insight';
import { compileLesson } from '../src/content/compile';
import { LESSONS } from '../src/content/index';
import { createNodeEngine } from '../src/engine/node';
import { scoreFor } from '../src/engine/uci';

interface AttackOut { id: string; fen: string; solution: string[]; themes: AttackTheme[]; rating: number; plies: number; source: 'generated'; kind: 'attack'; /** centipawns for the mover: the best move and the second choice at depth 16 */ score: number; second: number }
export interface SacOut { id: string; fen: string; move: string; sound: boolean; /** centipawns worse than the best move */ loss: number; /** the engine's score after the sacrifice, for the side that makes it */ score: number; best: string; line: string[]; bestLine: string[]; rating: number; source: 'generated' }

const args = process.argv.slice(2);
const flag = (n: string) => args.includes(`--${n}`);
const opt = (n: string) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };
const files = args.filter((a, i) => !a.startsWith('--') && !['--seed', '--games', '--out'].includes(args[i - 1] ?? ''));
const BANK = new URL('../src/content/data/practice.generated.json', import.meta.url);
const key = (fen: string) => fen.split(' ').slice(0, 4).join(' ');

export const STARTS = [
  '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.O-O-O',
  '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6 6.Be3 e6 7.f3 Be7 8.Qd2 O-O 9.O-O-O',
  '1.d4 Nf6 2.c4 g6 3.Nc3 Bg7 4.e4 d6 5.f3 O-O 6.Be3 e5 7.d5 c6 8.Qd2 cxd5 9.cxd5 a6 10.O-O-O',
  '1.e4 e5 2.f4 exf4 3.Nf3 g5 4.Bc4 Bg7 5.O-O',
  '1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.b4 Bxb4 5.c3 Ba5 6.d4',
  '1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d4 exd4 6.cxd4 Bb4+ 7.Nc3',
  '1.e4 e6 2.d4 d5 3.Nc3 Nf6 4.e5 Nfd7 5.f4 c5 6.Nf3 Nc6 7.Be3 Be7 8.Qd2 O-O 9.O-O-O',
  '1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.Ng5 d5 5.exd5 Na5 6.Bb5+ c6 7.dxc6 bxc6 8.Be2 h6 9.Nf3 e4',
  '1.e4 e5 2.Nc3 Nf6 3.f4 d5 4.fxe5 Nxe4 5.Nf3',
  '1.e4 d6 2.d4 Nf6 3.Nc3 g6 4.Be3 Bg7 5.Qd2 O-O 6.O-O-O c6 7.f3 b5',
  '1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.cxd5 exd5 5.Bg5 Be7 6.e3 O-O 7.Bd3 Nbd7 8.Qc2 Re8 9.Nge2 c6 10.O-O-O',
  '1.e4 c5 2.Nf3 Nc6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 d6 6.Bg5 e6 7.Qd2 Be7 8.O-O-O O-O',
  '1.e4 e5 2.d4 exd4 3.c3 dxc3 4.Bc4 cxb2 5.Bxb2',
  '1.e4 e5 2.Nf3 d6 3.d4 Bg4 4.dxe5 Bxf3 5.Qxf3 dxe5 6.Bc4',
  '1.d4 d5 2.Nf3 Nf6 3.e3 e6 4.Bd3 c5 5.c3 Nc6 6.Nbd2 Bd6 7.O-O O-O 8.dxc5 Bxc5 9.e4',
  '1.e4 c5 2.Nc3 Nc6 3.f4 g6 4.Nf3 Bg7 5.Bc4 e6 6.f5',
  '1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.Ba4 Nf6 5.O-O Be7 6.Re1 b5 7.Bb3 O-O 8.c3 d5 9.exd5 Nxd5 10.Nxe5 Nxe5 11.Rxe5 c6',
  '1.d4 Nf6 2.Bf4 g6 3.Nc3 Bg7 4.e4 d6 5.Qd2 O-O 6.O-O-O',
  '1.e4 c5 2.d4 cxd4 3.c3 dxc3 4.Nxc3 Nc6 5.Nf3 d6 6.Bc4 e6 7.O-O Nf6 8.Qe2 Be7 9.Rd1',
  '1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Bc4 Nf6 5.e5 d5 6.Bb5 Ne4 7.Nxd4 Bd7',
  '1.e4 e6 2.d4 d5 3.Nc3 Bb4 4.e5 c5 5.a3 Bxc3+ 6.bxc3 Ne7 7.Qg4 O-O 8.Bd3',
  '1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Nf6 5.Nxf6+ gxf6 6.c3 Bf5 7.Nf3 e6 8.g3 Nd7 9.Bg2 Qc7',
  '1.d4 f5 2.c4 Nf6 3.Nc3 e6 4.Nf3 d5 5.Bf4 c6 6.e3 Bd6 7.Bd3 O-O 8.O-O',
  '1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.d3 Nf6 5.Nc3 d6 6.Bg5 h6 7.Bh4 g5 8.Bg3',
];

function lessonPositions(): Set<string> {
  const dir = new URL('../src/content/lessons/', import.meta.url);
  const out = new Set<string>();
  for (const f of readdirSync(dir)) for (const m of readFileSync(new URL(f, dir), 'utf8').matchAll(/[1-8pnbrqkPNBRQK/]{15,} [wb] [KQkq-]+ [a-h1-8-]+/g)) out.add(m[0]);
  return out;
}
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const cap = (s: number) => Math.max(-1000, Math.min(1000, s));

async function mine() {
  const seed = +(opt('seed') ?? '1'), games = +(opt('games') ?? '40');
  const rand = rng(seed * 15485863 + 11);
  const taught = lessonPositions(); const seen = new Set<string>(); const seenSac = new Set<string>();
  const e = createNodeEngine(); await e.init();
  const attack: AttackOut[] = []; const sacs: SacOut[] = [];
  const t0 = Date.now();
  const uci = (c: Chess, u: string) => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  /** best and second choice for the side to move */
  const top2 = async (fen: string, depth: number) => {
    const me = new Chess(fen).turn();
    const a = await e.analyze(fen, { depth, multipv: 2 });
    if (!a.lines.length) return null;
    return { move: a.lines[0].pv[0], pv: a.lines[0].pv, best: cap(scoreFor(a.lines[0], me)), second: a.lines[1] ? cap(scoreFor(a.lines[1], me)) : -1000 };
  };
  // clearly best: well ahead of the second choice while the second choice is not winning too; or, when it is, ahead of it by two pawns
  // --build: only the slow kinds of attacking move (rook lifts, batteries, pawn levers at the shelter), which are
  // seldom the best move by a wide margin; the margin asked for is half a pawn, and no sacrifice decisions are taken
  const build = flag('build'); const tag = build ? 'gb' : 'ga';
  const isClear = (t: { best: number; second: number } | null): t is { best: number; second: number } => !!t && (build
    ? t.best >= 100 && t.best <= 700 && t.best - t.second >= 50
    : t.best >= 130 && (t.second <= 450 ? t.best - t.second >= 90 : t.best - t.second >= 200));
  for (let g = 0; g < games; g++) {
    const start = playLine(new Chess().fen(), STARTS[(g + seed) % STARTS.length]);
    if (!start.ok) throw new Error(start.error);
    const c = new Chess(start.fens[start.fens.length - 1]);
    // unequal strength: attacks succeed when one side defends badly
    const depths = rand() < 0.5 ? [9, [2, 3, 5][Math.floor(rand() * 3)]] : [[2, 3, 5][Math.floor(rand() * 3)], 9];
    const style = { w: { depth: depths[0], temp: [25, 50, 90][Math.floor(rand() * 3)] }, b: { depth: depths[1], temp: [25, 50, 90][Math.floor(rand() * 3)] } };
    e.newGame();
    let lastAttack = -9, lastSac = -9, ply = 0;
    while (!c.isGameOver() && ply < 70) {
      const stm = c.turn(); const st = style[stm];
      const a = await e.analyze(c.fen(), { depth: st.depth, multipv: 4 });
      if (!a.lines.length) break;
      const top = scoreFor(a.lines[0], stm);
      const weights = a.lines.map((l) => Math.exp((scoreFor(l, stm) - top) / st.temp));
      let pick = a.lines[0]; let x = rand() * weights.reduce((s, w) => s + w, 0);
      for (let i = 0; i < weights.length; i++) { x -= weights[i]; if (x <= 0) { pick = a.lines[i]; break; } }
      uci(c, pick.pv[0]); ply++;
      const fen = c.fen();
      if (c.isGameOver()) break;
      const me = c.turn(), them = me === 'w' ? 'b' : 'w';
      if (c.inCheck() || seen.has(key(fen)) || seenSac.has(key(fen)) || taught.has(key(fen))) continue;
      if (!pieces(c, me).some((p) => p.type === 'q')) continue;
      const zone = kingZone(c, them)!;

      const quick = await top2(fen, 8); if (!quick) continue;

      // ---- does the sacrifice work? ----
      // a sacrifice the shallow search likes is looked at closely; of the others, one in eight, because unsound ones are common
      const offers = shieldSacrifices(c);
      const liked = offers.includes(quick.move);
      if (!build && offers.length && zone.attackers.length >= 2 && ply - lastSac >= 2 && (liked || rand() < 0.125)) {
        const best = (await e.analyze(fen, { depth: 16, multipv: 1 })).lines[0];
        if (best) {
          const bestScore = scoreFor(best, me);
          const mv = liked ? quick.move : offers[Math.floor(rand() * offers.length)];
          let loss = 0; let line = best.pv.slice(0, 7); let score = bestScore; let okLine = true;
          if (best.pv[0] !== mv) {
            const alt = (await e.analyze(fen, { depth: 16, multipv: 1, searchmoves: [mv] })).lines[0];
            if (!alt || alt.pv[0] !== mv) okLine = false;
            else { score = scoreFor(alt, me); loss = Math.round(bestScore - score); line = alt.pv.slice(0, 7); }
          }
          const sound = !okLine ? null : loss <= 25 && score >= 100 ? true : loss >= 150 && bestScore >= -150 && bestScore <= 600 ? false : null;
          if (sound !== null) {
            seenSac.add(key(fen)); lastSac = ply;
            sacs.push({ id: `jx${seed}-${sacs.length + 1}`, fen, move: mv, sound, loss: Math.max(0, loss), score: Math.round(cap(score)), best: best.pv[0], line, bestLine: best.pv.slice(0, 7), rating: 1500, source: 'generated' });
          }
        }
      }

      // ---- find the attacking move ----
      if (ply - lastAttack < 2 || seen.has(key(fen)) || !isClear(quick)) continue;
      const theme = attackTheme(fen, quick.move); if (!theme) continue;
      if (build && !(theme === 'line-opening' || (theme === 'reinforce' && reinforceKind(fen, quick.move) !== 'join'))) continue;
      const mid = await top2(fen, 12); if (!isClear(mid) || mid.move !== quick.move) continue;
      const deep = await top2(fen, 16); if (!isClear(deep) || deep.move !== quick.move) continue;
      // the solution goes on while the attacker's move is again clearly best
      const solution = [deep.move]; const d = new Chess(fen); uci(d, deep.move);
      while (solution.length < 5 && !d.isGameOver()) {
        const reply = (await e.analyze(d.fen(), { depth: 14, multipv: 1 })).lines[0]; if (!reply) break;
        const f = new Chess(d.fen()); uci(f, reply.pv[0]); if (f.isGameOver()) break;
        const next = await top2(f.fen(), 14); if (!isClear(next)) break;
        solution.push(reply.pv[0], next.move); uci(d, reply.pv[0]); uci(d, next.move);
      }
      // an attack, not a win of material on the spot: after the first move the attacker is not ahead by more than he was
      const m0 = material(c).diff * (me === 'w' ? 1 : -1); const d1 = new Chess(fen); const san = uci(d1, deep.move).san; const m1 = material(d1).diff * (me === 'w' ? 1 : -1);
      if (m1 - m0 >= 3) continue;
      seen.add(key(fen)); lastAttack = ply;
      const quiet = !c.get(deep.move.slice(2, 4) as never) && !/[+#]/.test(san);
      attack.push({ id: `${tag}${seed}-${attack.length + 1}`, fen, solution, themes: [theme], rating: 1450 + 100 * ((solution.length - 1) / 2) + (quiet ? 100 : 0), plies: solution.length, source: 'generated', kind: 'attack', score: deep.best, second: deep.second });
    }
    if ((g + 1) % 10 === 0) { const by: Record<string, number> = {}; for (const p of attack) by[p.themes[0]] = (by[p.themes[0]] ?? 0) + 1; console.log(`[seed ${seed}] game ${g + 1}/${games}: ${attack.length} attack ${JSON.stringify(by)}, ${sacs.length} sacrifices (${sacs.filter((s) => s.sound).length} sound), ${Math.round((Date.now() - t0) / 1000)}s`); }
  }
  const file = opt('out') ?? `/tmp/attack/part-${seed}.json`;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify({ attack, sacs }));
  console.log(`[seed ${seed}] done: ${attack.length} attack positions, ${sacs.length} sacrifice decisions from ${games} games`);
  e.terminate(); // last: ending the WASM engine ends the process
}

/** the attacker still has a queen when the stored line ends: a line that trades queens is a tactic, not an attack */
function keepsQueen(fen: string, solution: string[]): boolean {
  const c = new Chess(fen); const me = c.turn();
  for (const u of solution) { try { c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { return false; } }
  return c.isCheckmate() || pieces(c, me).some((p) => p.type === 'q');
}

/** at most this many sacrifice decisions with each answer */
const SACS_PER_ANSWER = 150;
function merge() {
  const bank = JSON.parse(readFileSync(BANK, 'utf8')) as { attack?: AttackOut[]; sacs?: SacOut[] };
  const parts = files.map((f) => JSON.parse(readFileSync(f, 'utf8')) as { attack: AttackOut[]; sacs: SacOut[] });
  const order = (a: { id: string }, b: { id: string }) => a.id.localeCompare(b.id, 'en', { numeric: true });
  // every position a lesson shows or passes through, so that a lesson's own example is not asked again as a drill
  const taught = new Set<string>();
  for (const l of LESSONS) for (const st of compileLesson(l).steps) for (const f of [st.fen, st.fenEnd, st.fenAfterMain, ...(st.seq ?? []).map((x) => x.fen)]) if (f) taught.add(key(f));
  const fens = new Set<string>();
  // every position is classified again with the tests as they stand now, so a stricter test removes old positions too
  const reclass = parts.flatMap((p) => p.attack).sort(order).flatMap((p) => {
    const theme = attackTheme(p.fen, p.solution[0]);
    if (!theme || taught.has(key(p.fen)) || !keepsQueen(p.fen, p.solution)) return [];
    // a line is cut before a promotion: choosing the piece is not what these drills ask
    const i = p.solution.findIndex((u) => u.length > 4); const len = i < 0 ? p.solution.length : i % 2 === 0 ? i - 1 : i;
    if (len < 1) return [];
    return [{ ...p, themes: [theme], solution: p.solution.slice(0, len), plies: len }];
  });
  bank.attack = reclass.filter((p) => !fens.has(key(p.fen)) && (fens.add(key(p.fen)), true));
  const sf = new Set<string>();
  // a position that is in the attack set is not asked again as a sacrifice decision
  const all = parts.flatMap((p) => p.sacs).sort(order).filter((p) => !taught.has(key(p.fen)) && !fens.has(key(p.fen)) && !sf.has(key(p.fen)) && (sf.add(key(p.fen)), true));
  // a real offer: the piece can be taken where it lands, and the move is not simply mate
  const offer = (s: SacOut) => { const c = new Chess(s.fen); const m = c.move({ from: s.move.slice(0, 2), to: s.move.slice(2, 4), promotion: s.move[4] }); return !c.isCheckmate() && c.moves({ verbose: true }).some((x) => x.to === m.to); };
  const real = all.filter(offer);
  const yes = real.filter((s) => s.sound), no = real.filter((s) => !s.sound);
  // the two answers in equal numbers for each kind of piece given up, so that the piece itself is no clue;
  // among the unsound ones, those that cost under five pawns first
  const kind = (s: SacOut) => new Chess(s.fen).get(s.move.slice(0, 2) as never)!.type;
  const picked: SacOut[] = [];
  for (const t of ['b', 'n', 'r', 'q']) {
    const y = yes.filter((s) => kind(s) === t); const u = no.filter((s) => kind(s) === t);
    const n = Math.min(y.length, u.length, Math.round(SACS_PER_ANSWER * ({ b: 0.45, n: 0.2, r: 0.2, q: 0.15 } as Record<string, number>)[t]));
    picked.push(...y.slice(0, n), ...[...u.filter((s) => s.loss <= 500), ...u.filter((s) => s.loss > 500)].slice(0, n));
  }
  bank.sacs = picked.sort(order);
  writeFileSync(BANK, JSON.stringify(bank));
  const by: Record<string, number> = {}; for (const p of bank.attack) by[p.themes[0]] = (by[p.themes[0]] ?? 0) + 1;
  console.log(`attack positions: ${bank.attack.length}`, by, `\nsacrifice decisions: ${bank.sacs.length} (${yes.length} sound and ${no.length} unsound found)`);
}

if (flag('mine')) mine();
else if (flag('merge')) merge();
else if (flag('check')) { for (const l of STARTS) { const r = playLine(new Chess().fen(), l); console.log(r.ok ? 'ok ' : `BAD ${r.error}`, r.fens[r.fens.length - 1]); } }
else console.log('use --mine, --merge or --check');

/**
 * Practice positions sorted by pawn structure (stage 3, middlegame strategy).
 *
 * Source: games the engine plays against itself at reduced strength, each started from a well-known opening line
 * that reaches the structure (an isolated queen's pawn, hanging pawns, the Carlsbad structure, a wing majority,
 * a weakened colour complex round the king). From each game two kinds of position are taken while the
 * structure, as src/chess/structures.ts defines it, is still on the board:
 *
 *   judged positions ("who stands better?"): material level in points, nobody in check, searched at depth 8, 12
 *     and 16 and kept when all three searches agree that the game is level (within 0.3 of a pawn) or that the same
 *     side is better by between 1.0 and 3.5 pawns, with material still level six moves into the engine's line.
 *
 *   break decisions ("break now, or prepare?"): the side with the structure can play its thematic pawn advance
 *     (the d-pawn for the isolated pawn, the c- or d-pawn for hanging pawns, the b-pawn to the fifth rank in the
 *     Carlsbad structure, a pawn of the majority). The advance is compared with the engine's best move at depth 16
 *     and kept when it is the best move or within 0.2 of a pawn of it ("now"), or at least 0.9 of a pawn worse ("not yet").
 *
 *   npx tsx scripts/add-structure-practice.ts --mine --structure iqp --seed 1 --games 60 --out /tmp/struct/iqp-1.json
 *   npx tsx scripts/add-structure-practice.ts --merge /tmp/struct/*.json
 *
 * The merge tags every judged position in the bank (old and new) with the structures it shows, adds the new
 * ones (level positions only as many as the commoner of the other two verdicts; none from the majority games,
 * because the general set has enough of those), and stores the break decisions, with the two answers in equal
 * numbers for each structure and at most 100 of each.
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Chess, fileOf, playLine, rankOf, type Square } from '../src/chess/core';
import { material } from '../src/chess/insight';
import { structuresOf, type StructureFact, type StructureId } from '../src/chess/structures';
import { createNodeEngine } from '../src/engine/node';
import { scoreFor } from '../src/engine/uci';
import { moveOrderPositions } from './lesson-source-positions';

interface JudgeOut { id: string; fen: string; score: number; verdict: 'white' | 'level' | 'black'; line: string[]; diff: number; source: 'generated'; st?: StructureId[] }
export interface BreakOut { id: string; fen: string; /** the pawn advance in question */ move: string; now: boolean; /** centipawns worse than the best move */ loss: number; best: string; /** the engine's line after the advance, and after its own best move */ line: string[]; bestLine: string[]; st: StructureId; rating: number; source: 'generated' }

const args = process.argv.slice(2);
const flag = (n: string) => args.includes(`--${n}`);
const opt = (n: string) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };
const files = args.filter((a, i) => !a.startsWith('--') && !['--seed', '--games', '--out', '--structure'].includes(args[i - 1] ?? ''));
const BANK = new URL('../src/content/data/practice.generated.json', import.meta.url);
const key = (fen: string) => fen.split(' ').slice(0, 4).join(' ');

export const STARTS: Record<StructureId, string[]> = {
  iqp: [
    '1.e4 c6 2.d4 d5 3.exd5 cxd5 4.c4 Nf6 5.Nc3 e6 6.Nf3 Be7 7.cxd5 Nxd5 8.Bd3 Nc6 9.O-O O-O 10.Re1',
    '1.d4 d5 2.c4 dxc4 3.Nf3 Nf6 4.e3 e6 5.Bxc4 c5 6.O-O cxd4 7.exd4 Be7 8.Nc3 O-O 9.Re1 Nc6',
    '1.d4 d5 2.c4 e6 3.Nc3 c5 4.cxd5 exd5 5.Nf3 Nc6 6.g3 Nf6 7.Bg2 Be7 8.O-O O-O 9.dxc5 Bxc5',
    '1.d4 Nf6 2.c4 e6 3.Nc3 Bb4 4.e3 O-O 5.Bd3 d5 6.Nf3 c5 7.O-O dxc4 8.Bxc4 cxd4 9.exd4 b6',
    '1.e4 e6 2.d4 d5 3.Nd2 c5 4.exd5 exd5 5.Ngf3 Nc6 6.Bb5 Bd6 7.dxc5 Bxc5 8.O-O Ne7 9.Nb3 Bd6',
    '1.e4 c5 2.c3 d5 3.exd5 Qxd5 4.d4 Nf6 5.Nf3 e6 6.Be2 cxd4 7.cxd4 Nc6 8.Nc3 Qd6 9.O-O Be7',
  ],
  hanging: [
    '1.d4 Nf6 2.c4 e6 3.Nf3 b6 4.e3 Bb7 5.Bd3 d5 6.O-O Be7 7.b3 O-O 8.Bb2 c5 9.Nbd2 Nc6 10.Qe2 cxd4 11.exd4 dxc4 12.bxc4',
    '1.d4 d5 2.c4 e6 3.Nf3 Nf6 4.Nc3 Be7 5.Bg5 O-O 6.e3 b6 7.cxd5 exd5 8.Bd3 Bb7 9.O-O Nbd7 10.Rc1 c5 11.dxc5 bxc5',
    '1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.Bg5 Be7 5.e3 O-O 6.Nf3 h6 7.Bh4 b6 8.cxd5 Nxd5 9.Bxe7 Qxe7 10.Nxd5 exd5 11.Rc1 Be6 12.Qa4 c5 13.Qa3 Rc8 14.Be2 Nd7 15.dxc5 bxc5',
    '1.d4 Nf6 2.c4 e6 3.Nf3 b6 4.g3 Bb7 5.Bg2 Be7 6.O-O O-O 7.Nc3 d5 8.cxd5 exd5 9.b3 Nbd7 10.Bb2 c5 11.Rc1 Re8 12.dxc5 bxc5',
    '1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.Nf3 c5 5.cxd5 Nxd5 6.e3 Nc6 7.Bd3 Be7 8.O-O O-O 9.a3 cxd4 10.exd4 Nxc3 11.bxc3 b6 12.c4',
  ],
  carlsbad: [
    '1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.cxd5 exd5 5.Bg5 Be7 6.e3 O-O 7.Bd3 Nbd7 8.Qc2 Re8 9.Nf3 Nf8 10.O-O c6',
    '1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.cxd5 exd5 5.Bg5 c6 6.e3 Be7 7.Bd3 O-O 8.Nge2 Nbd7 9.O-O Re8 10.Qc2 Nf8',
    '1.e4 c6 2.d4 d5 3.exd5 cxd5 4.Bd3 Nc6 5.c3 Nf6 6.Bf4 Bg4 7.Qb3 Qd7 8.Nd2 e6 9.Ngf3 Bd6',
    '1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.cxd5 exd5 5.Bg5 c6 6.Qc2 Be7 7.e3 Nbd7 8.Bd3 O-O 9.Nf3 Re8 10.O-O Nf8 11.Rab1 a5 12.a3',
  ],
  majority: [
    '1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.Bxc6 dxc6 5.O-O f6 6.d4 exd4 7.Nxd4 c5 8.Nb3 Qxd1 9.Rxd1',
    '1.d4 Nf6 2.c4 e6 3.Nf3 d5 4.Nc3 c5 5.cxd5 Nxd5 6.e4 Nxc3 7.bxc3 cxd4 8.cxd4 Bb4+ 9.Bd2 Bxd2+ 10.Qxd2 O-O',
    '1.d4 Nf6 2.c4 g6 3.Nc3 d5 4.cxd5 Nxd5 5.e4 Nxc3 6.bxc3 Bg7 7.Nf3 c5 8.Be3 Qa5 9.Qd2 Nc6 10.Rc1 cxd4 11.cxd4 Qxd2+ 12.Kxd2 O-O',
    '1.e4 c5 2.Nf3 Nc6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 d6 6.Be2 e5 7.Nb3 Be7 8.O-O O-O 9.Be3 Be6 10.Nd5 Bxd5 11.exd5 Nb8',
    '1.e4 e5 2.Nf3 Nc6 3.Bb5 Nf6 4.O-O Nxe4 5.d4 Nd6 6.Bxc6 dxc6 7.dxe5 Nf5 8.Qxd8+ Kxd8',
    '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6 6.Be2 e5 7.Nb3 Be7 8.O-O O-O 9.Be3 Be6 10.Qd2 Nbd7',
  ],
  'colour-complex': [
    '1.e4 d6 2.d4 Nf6 3.Nc3 g6 4.Be3 Bg7 5.Qd2 O-O 6.Bh6 e5 7.Bxg7 Kxg7 8.O-O-O',
    '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Be3 Bg7 7.f3 O-O 8.Qd2 Nc6 9.O-O-O d5 10.exd5 Nxd5 11.Nxc6 bxc6 12.Bd4 Bxd4 13.Qxd4 Qb6',
    '1.e4 c5 2.Nc3 Nc6 3.g3 g6 4.Bg2 Bg7 5.d3 d6 6.Be3 e5 7.Qd2 Nge7 8.Bh6 O-O 9.Bxg7 Kxg7',
    '1.g3 d5 2.Bg2 Nf6 3.Nf3 Bh3 4.O-O Bxg2 5.Kxg2 e6 6.d3 Be7 7.Nbd2 O-O 8.e4 c5',
    '1.d4 Nf6 2.c4 g6 3.Nc3 Bg7 4.e4 d6 5.f3 O-O 6.Be3 c6 7.Qd2 e5 8.d5 cxd5 9.cxd5 a6 10.Bh6 Bxh6 11.Qxh6 b5',
  ],
};

function lessonPositions(): Set<string> {
  const dir = new URL('../src/content/lessons/', import.meta.url);
  const out = new Set<string>();
  for (const f of readdirSync(dir)) for (const m of readFileSync(new URL(f, dir), 'utf8').matchAll(/[1-8pnbrqkPNBRQK/]{15,} [wb] [KQkq-]+ [a-h1-8-]+/g)) out.add(m[0]);
  for (const k of moveOrderPositions(dir)) out.add(k);
  return out;
}
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const bucket = (s: number): JudgeOut['verdict'] | null => (Math.abs(s) <= 30 ? 'level' : s >= 100 && s <= 350 ? 'white' : s <= -100 && s >= -350 ? 'black' : null);
const sq = (f: number, r: number) => (`${'abcdefgh'[f]}${r + 1}`) as Square;

/** the thematic pawn advances open to the side to move, for a structure it owns */
export function breakMoves(c: Chess, f: StructureFact): string[] {
  if (f.side !== c.turn()) return [];
  const dir = f.side === 'w' ? 1 : -1;
  const push = (s: Square) => `${s}${sq(fileOf(s), rankOf(s) + dir)}`;
  const legal = new Set(c.moves({ verbose: true }).map((m) => `${m.from}${m.to}`));
  let wanted: string[] = [];
  if (f.id === 'iqp') wanted = f.squares.map(push);
  else if (f.id === 'hanging') wanted = f.squares.map(push);
  else if (f.id === 'carlsbad') wanted = f.squares.filter((s) => fileOf(s) === 1 && (f.side === 'w' ? rankOf(s) === 3 : rankOf(s) === 4)).map(push);
  else if (f.id === 'majority') wanted = f.squares.map(push);
  return wanted.filter((u) => legal.has(u));
}

async function mine() {
  const id = (opt('structure') ?? 'iqp') as StructureId;
  const starts = STARTS[id]; if (!starts) throw new Error(`unknown structure ${id}`);
  const seed = +(opt('seed') ?? '1'), games = +(opt('games') ?? '40');
  const rand = rng(seed * 7919 + id.length * 31 + 3);
  const taught = lessonPositions(); const seen = new Set<string>();
  const e = createNodeEngine(); await e.init();
  const judged: JudgeOut[] = []; const breaks: BreakOut[] = [];
  const tag = { iqp: 'i', hanging: 'h', carlsbad: 'c', majority: 'm', 'colour-complex': 'x' }[id];
  const t0 = Date.now();
  const uci = (c: Chess, u: string) => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  for (let g = 0; g < games; g++) {
    const start = playLine(new Chess().fen(), starts[g % starts.length]);
    if (!start.ok) throw new Error(start.error);
    const c = new Chess(start.fens[start.fens.length - 1]);
    const base = start.moves.length;
    const style = { w: { depth: [3, 5, 7, 9][Math.floor(rand() * 4)], temp: [25, 50, 90][Math.floor(rand() * 3)] }, b: { depth: [3, 5, 7, 9][Math.floor(rand() * 4)], temp: [25, 50, 90][Math.floor(rand() * 3)] } };
    e.newGame();
    let lastJudge = -9, lastBreak = -9, ply = 0, gone = 0;
    while (!c.isGameOver() && ply < 70 && gone < 6) {
      const stm = c.turn(); const st = style[stm];
      const a = await e.analyze(c.fen(), { depth: st.depth, multipv: 4 });
      if (!a.lines.length) break;
      const best = scoreFor(a.lines[0], stm);
      const weights = a.lines.map((l) => Math.exp((scoreFor(l, stm) - best) / st.temp));
      let pick = a.lines[0]; let x = rand() * weights.reduce((s, w) => s + w, 0);
      for (let i = 0; i < weights.length; i++) { x -= weights[i]; if (x <= 0) { pick = a.lines[i]; break; } }
      uci(c, pick.pv[0]); ply++;
      const fen = c.fen();
      if (c.isGameOver()) break;
      const facts = structuresOf(fen).filter((f) => f.id === id);
      if (!facts.length) { gone++; continue; }
      gone = 0;
      if (ply < 2 || c.inCheck() || seen.has(key(fen)) || taught.has(key(fen))) continue;
      const diff = material(c).diff;
      // ---- a break decision ----
      const moves = facts.flatMap((f) => breakMoves(c, f));
      if (moves.length && ply - lastBreak >= 3 && Math.abs(diff) <= 2) {
        const mover = c.turn();
        const top = (await e.analyze(fen, { depth: 16, multipv: 1 })).lines[0];
        if (top && Math.abs(scoreFor(top, mover)) <= 400) {
          const bestScore = scoreFor(top, mover);
          for (const mv of moves) {
            let loss = 0; let line = top.pv.slice(0, 7);
            if (top.pv[0] !== mv) {
              const alt = (await e.analyze(fen, { depth: 16, multipv: 1, searchmoves: [mv] })).lines[0]; if (!alt || alt.pv[0] !== mv) continue;
              loss = Math.round(bestScore - scoreFor(alt, mover)); line = alt.pv.slice(0, 7);
            }
            const now = loss <= 20 ? true : loss >= 90 ? false : null;
            if (now === null) continue;
            // a "not yet" that simply drops the pawn to a capture next move is still a real answer, but a break that walks into mate teaches nothing
            if (!now && loss > 900) continue;
            seen.add(key(fen)); lastBreak = ply;
            breaks.push({ id: `jk${tag}${seed}-${breaks.length + 1}`, fen, move: mv, now, loss: Math.max(0, loss), best: top.pv[0], line, bestLine: top.pv.slice(0, 7), st: id, rating: 1500, source: 'generated' });
            break;
          }
        }
      }
      // ---- a judged position ----
      if (diff === 0 && ply - lastJudge >= 4 && base + ply >= 20) {
        const shallow = (await e.analyze(fen, { depth: 8, multipv: 1 })).lines[0]; if (!shallow) continue;
        const v = bucket(scoreFor(shallow, 'w')); if (!v) continue;
        const mid = (await e.analyze(fen, { depth: 12, multipv: 1 })).lines[0]; if (!mid || bucket(scoreFor(mid, 'w')) !== v) continue;
        const deep = (await e.analyze(fen, { depth: 16, multipv: 1 })).lines[0]; if (!deep || bucket(scoreFor(deep, 'w')) !== v) continue;
        if (v !== 'level') {
          const d = new Chess(fen); let okLine = true;
          for (const m of deep.pv.slice(0, 6)) { try { uci(d, m); } catch { okLine = false; break; } }
          if (!okLine || Math.abs(material(d).diff) > 1) continue;
        }
        seen.add(key(fen)); lastJudge = ply;
        judged.push({ id: `js${tag}${seed}-${judged.length + 1}`, fen, score: Math.round(scoreFor(deep, 'w')), verdict: v, line: deep.pv.slice(0, 6), diff, source: 'generated' });
      }
    }
    if ((g + 1) % 10 === 0) console.log(`[${id} ${seed}] game ${g + 1}/${games}: ${judged.length} judged (${judged.filter((p) => p.verdict !== 'level').length} clear), ${breaks.length} breaks (${breaks.filter((b) => b.now).length} now), ${Math.round((Date.now() - t0) / 1000)}s`);
  }
  const file = opt('out') ?? `/tmp/struct/${id}-${seed}.json`;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify({ judged, breaks }));
  console.log(`[${id} ${seed}] done: ${judged.length} judged, ${breaks.length} breaks from ${games} games`);
  e.terminate(); // last: ending the WASM engine ends the process
}

/** at most this many break decisions with each answer are kept for one structure */
const BREAKS_PER_ANSWER = 100;
function merge() {
  const bank = JSON.parse(readFileSync(BANK, 'utf8')) as { judge?: JudgeOut[]; breaks?: BreakOut[] };
  const parts = files.map((f) => JSON.parse(readFileSync(f, 'utf8')) as { judged: JudgeOut[]; breaks: BreakOut[] });
  const byId = new Map<string, JudgeOut>(); const fens = new Set<string>();
  // positions from the general set first, then the structure games; one position is kept once
  // level positions are by far the commonest in the structure games: of each structure's games, the ones closest to zero are kept,
  // as many as the commoner of the other two verdicts, so that the bank does not fill up with one answer
  // the general set already holds several hundred positions with a wing majority, so the majority games add break decisions only
  const fresh = parts.flatMap((p) => {
    if (p.judged[0]?.id.startsWith('jsm')) return [];
    const clear = p.judged.filter((j) => j.verdict !== 'level');
    const cap = Math.max(clear.filter((j) => j.verdict === 'white').length, clear.filter((j) => j.verdict === 'black').length);
    return [...clear, ...p.judged.filter((j) => j.verdict === 'level').sort((a, b) => Math.abs(a.score) - Math.abs(b.score) || a.id.localeCompare(b.id)).slice(0, cap)];
  });
  for (const p of [...(bank.judge ?? []).filter((p) => !p.id.startsWith('js')), ...fresh]) { if (fens.has(key(p.fen))) continue; fens.add(key(p.fen)); byId.set(p.id, p); }
  bank.judge = [...byId.values()].map((p) => { const st = [...new Set(structuresOf(p.fen).map((f) => f.id))]; const { st: _old, ...rest } = p; return st.length ? { ...rest, st } : rest; }).sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
  const all = parts.flatMap((p) => p.breaks); const bf = new Set<string>(); const kept: BreakOut[] = [];
  for (const id of Object.keys(STARTS) as StructureId[]) {
    const mine = all.filter((b) => b.st === id && !bf.has(key(b.fen)) && (bf.add(key(b.fen)), true));
    const yes = mine.filter((b) => b.now), no = mine.filter((b) => !b.now); const n = Math.min(yes.length, no.length, BREAKS_PER_ANSWER);
    // "now": the advances closest to the engine's first choice. "not yet": those that cost under four pawns come first, because an advance
    // that loses a piece at once is too easy to refuse; within each group the order is that of the games
    const order = (a: BreakOut, b: BreakOut) => a.id.localeCompare(b.id, 'en', { numeric: true });
    kept.push(...yes.sort((a, b) => a.loss - b.loss || order(a, b)).slice(0, n), ...[...no.filter((b) => b.loss <= 400).sort(order), ...no.filter((b) => b.loss > 400).sort(order)].slice(0, n));
  }
  bank.breaks = kept.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
  writeFileSync(BANK, JSON.stringify(bank));
  const count = (xs: { st?: StructureId[] | StructureId }[]) => { const c: Record<string, number> = {}; for (const x of xs) for (const s of [x.st ?? []].flat()) c[s] = (c[s] ?? 0) + 1; return c; };
  console.log(`judged positions: ${bank.judge.length}`, count(bank.judge), '\nbreak decisions:', bank.breaks.length, count(bank.breaks));
}

// only when run as a program: scripts/add-formation-practice.ts imports the opening lines above
const MAIN = import.meta.url === pathToFileURL(process.argv[1] ?? '').href;
if (!MAIN) { /* imported */ }
else if (flag('mine')) mine();
else if (flag('merge')) merge();
else if (flag('check')) { for (const [id, lines] of Object.entries(STARTS)) for (const l of lines) { const r = playLine(new Chess().fen(), l); const fen = r.fens[r.fens.length - 1]; console.log(id.padEnd(15), r.ok ? 'ok ' : `BAD ${r.error}`, structuresOf(fen).map((f) => `${f.id}/${f.side}`).join(',') || '(none yet)', fen); } }
else console.log('use --mine, --merge or --check');

/**
 * Practice positions for the first module of the 2200–2400+ stage (b7-m1, "Evaluation at the margin"). New games are
 * played between two fallible engine players: a third from openings in which the queens come off early
 * (QUEENLESS_STARTS), a third from openings in which a pawn is given for a long time (GAMBIT_STARTS), and a third from
 * the openings of scripts/add-deep-practice.ts and scripts/sharp-starts.ts. Every position of a finished game is looked at.
 * Two kinds of position are kept, both stored as kind `margin`.
 *
 * In both kinds
 *
 *   1. the side to move is not in check, the opponent's last move was not a capture (the question is not how to take
 *      back), and the game is at move MARGIN.fromMove (12) or later;
 *   2. THE MOVE IS QUIET: it does not capture, check or promote, and the piece it moves could not simply have been
 *      taken where it stood;
 *   3. the engine's first choice is the same at depth MARGIN.depth (16) and at depth MARGIN.depth2 (18), and the
 *      numbers below hold at both depths;
 *   4. THE LINE IS CUT WHERE IT IS QUIET: the engine's line is stored for six half-moves, or further (up to ten) until
 *      no capture has just been made and none comes next. A position with no such point is not kept.
 *
 * A SMALL EDGE: THE ONE MOVE THAT KEEPS IT (theme `small-edge`)
 *
 *   5. there are no queens on the board, each side has pieces worth EDGE.minPieces (5) points or more besides pawns (a
 *      rook, or two minor pieces, at least), and material is level by the usual count (pawn 1, knight and bishop 3,
 *      rook 5), in the position and again at the end of the stored line: the edge is not a pawn;
 *   6. after the first choice the mover is between EDGE.min (0.3) and EDGE.max (1.5 pawns) better;
 *   7. every other move is EDGE.minGap (0.4 of a pawn) or more worse, and leaves EDGE.maxSecond (0.5) or less.
 *
 * MATERIAL DOWN AND LEVEL: KEEP THE COMPENSATION (theme `kept-comp`)
 *
 *   5. the mover is a pawn or more behind by the usual count and has been at every one of the last COMP.behindFor (6)
 *      half-moves: this is not the middle of an exchange. Each side still has pieces worth COMP.minPieces (10) points
 *      or more besides pawns (two rooks, or a queen and a minor piece, at least): an ending that is a known draw a
 *      pawn down is not compensation;
 *   6. after the first choice the engine has the mover between COMP.min (0.3 of a pawn worse) and COMP.max (1.5 better);
 *   7. every other move is COMP.minGap (0.6 of a pawn) or more worse;
 *   8. at the end of the stored line the mover is behind by at least as much as in the position: none of the material
 *      has come back. (A line that wins most of it back is a combination, not compensation.)
 *
 * At most MARGIN.perGame (3) positions of each kind are stored from one game, at least MARGIN.apart (10) half-moves apart.
 *
 * Ratings are given by rule (2300 for every position) and were not measured on players.
 *
 *   npx tsx scripts/add-margin-practice.ts --mine --seed 1 --games 150 --out /tmp/mar/s1.json   (one process per seed)
 *   npx tsx scripts/add-margin-practice.ts --merge /tmp/mar/s*.json   (adds to what is stored; --fresh starts from nothing)
 *   npx tsx scripts/add-margin-practice.ts --check                    (replays every stored position; rules only)
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { createNodeEngine } from '../src/engine/node';
import { scoreFor, type UciEngine } from '../src/engine/uci';
import { OPENINGS, rng } from './add-deep-practice';
import { quietResource } from './add-resist-practice';
import { STARTS } from './sharp-starts';

export const MARGIN = { fromMove: 12, depth: 16, depth2: 18, perGame: 3, apart: 10, rating: 2300, lineMin: 6, lineMax: 10 };
export const EDGE = { min: 30, max: 150, minGap: 40, maxSecond: 50, minPieces: 5 };
export const COMP = { min: -30, max: 150, minGap: 60, behind: 1, behindFor: 6, minPieces: 10 };
/** openings in which the queens come off early: a third of the games start from one of these */
export const QUEENLESS_STARTS = [
  '1.e4 e5 2.Nf3 Nc6 3.Bb5 Nf6 4.O-O Nxe4 5.d4 Nd6 6.Bxc6 dxc6 7.dxe5 Nf5 8.Qxd8+ Kxd8',
  '1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.Bxc6 dxc6 5.d4 exd4 6.Qxd4 Qxd4 7.Nxd4',
  '1.d4 d6 2.c4 e5 3.dxe5 dxe5 4.Qxd8+ Kxd8',
  '1.e4 d6 2.d4 Nf6 3.Nc3 e5 4.dxe5 dxe5 5.Qxd8+ Kxd8',
  '1.e4 e5 2.Nf3 Nf6 3.Nxe5 d6 4.Nf3 Nxe4 5.Qe2 Qe7 6.d3 Nf6 7.Bg5 Qxe2+ 8.Bxe2',
  '1.d4 Nf6 2.c4 g6 3.Nc3 d5 4.cxd5 Nxd5 5.e4 Nxc3 6.bxc3 Bg7 7.Nf3 c5 8.Be3 Qa5 9.Qd2 Nc6 10.Rc1 cxd4 11.cxd4 Qxd2+ 12.Kxd2',
  '1.d4 Nf6 2.c4 g6 3.Nc3 Bg7 4.e4 d6 5.Nf3 O-O 6.Be2 e5 7.dxe5 dxe5 8.Qxd8 Rxd8',
];
/** openings in which one side gives a pawn and does not expect it back soon: a third of the games start from one of these */
export const GAMBIT_STARTS = [
  '1.d4 Nf6 2.c4 c5 3.d5 b5 4.cxb5 a6 5.bxa6 Bxa6 6.Nc3 d6 7.e4 Bxf1 8.Kxf1 g6',
  '1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.Ba4 Nf6 5.O-O Be7 6.Re1 b5 7.Bb3 O-O 8.c3 d5 9.exd5 Nxd5 10.Nxe5 Nxe5 11.Rxe5 c6',
  '1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.b4 Bxb4 5.c3 Ba5 6.d4',
  '1.e4 c5 2.d4 cxd4 3.c3 dxc3 4.Nxc3 Nc6 5.Nf3 d6 6.Bc4 e6 7.O-O Nf6 8.Qe2 Be7 9.Rd1',
  '1.e4 e5 2.d4 exd4 3.c3 dxc3 4.Bc4 cxb2 5.Bxb2',
  '1.d4 d5 2.c4 c6 3.Nf3 Nf6 4.Nc3 dxc4 5.e4 b5 6.e5 Nd5 7.a4 e6',
  '1.d4 Nf6 2.c4 e6 3.Nf3 c5 4.d5 b5 5.dxe6 fxe6 6.cxb5 d5',
  '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6 6.Bg5 e6 7.f4 Qb6 8.Qd2 Qxb2 9.Rb1 Qa3',
  '1.d4 Nf6 2.c4 e6 3.g3 d5 4.Bg2 dxc4 5.Nf3 a6 6.O-O Nc6 7.e3 Bd7',
  '1.e4 e5 2.f4 exf4 3.Nf3 g5 4.Bc4 Bg7 5.O-O',
  '1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.Ng5 d5 5.exd5 Na5 6.Bb5+ c6 7.dxc6 bxc6 8.Be2 h6 9.Nf3 e4',
  '1.d4 d5 2.c4 e6 3.Nc3 c6 4.e4 dxe4 5.Nxe4 Bb4+ 6.Bd2 Qxd4 7.Bxb4 Qxe4+ 8.Be2',
];
export const EDGE_THEME = 'small-edge';
export const COMP_THEME = 'kept-comp';
export type MarginTheme = typeof EDGE_THEME | typeof COMP_THEME;
export interface MarginItem {
  id: string; fen: string; solution: string[]; themes: MarginTheme[]; rating: number; plies: number; source: 'generated'; kind: 'margin';
  /** the mover's score after the solution at depth 18, the engine's line (the solution first), the second choice, its score, the line after it, and how far behind it is */
  score: number; line: string[]; alt: string; altScore: number; altLine: string[]; gap: number;
  /** kept-comp only: points of material the mover is behind in the position, and at the end of the line */
  deficit?: number; deficitEnd?: number; game?: string;
}
type Found = Omit<MarginItem, 'id'>;

const OUT = new URL('../src/content/data/margin.generated.json', import.meta.url).pathname;
const VAL: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const uci = (m: { from: string; to: string; promotion?: string }) => m.from + m.to + (m.promotion ?? '');
const play = (c: Chess, u: string) => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
const moveNo = (fen: string) => Number(fen.split(' ')[5]);
const cap = (cp: number) => Math.max(-1500, Math.min(1500, Math.round(cp)));

/** material by the usual count, from the side of the player to move */
export function materialFor(fen: string): number {
  const c = new Chess(fen); const sign = c.turn() === 'w' ? 1 : -1;
  return sign * c.board().flat().reduce((s, p) => s + (p ? (p.color === 'w' ? 1 : -1) * VAL[p.type] : 0), 0) || 0;
}
export const queenless = (fen: string) => !/[qQ]/.test(fen.split(' ')[0]);
/** the smaller of the two sides' pieces besides pawns, by the usual count */
export function leastPieces(fen: string): number {
  let w = 0, b = 0;
  for (const ch of fen.split(' ')[0]) { const v = VAL[ch.toLowerCase()]; if (v && v > 1) { if (ch === ch.toUpperCase()) w += v; else b += v; } }
  return Math.min(w, b);
}
/** rule 1 without the last move: late enough, not in check, not over */
export function playable(fen: string): boolean {
  const c = new Chess(fen);
  return moveNo(fen) >= MARGIN.fromMove && !c.isGameOver() && !c.inCheck();
}
/** rule 4: the first point from six half-moves on at which no capture has just been made and none comes next; 0 when there is none */
export function quietCut(fen: string, pv: string[]): number {
  const c = new Chess(fen); const took: boolean[] = [];
  try { for (const u of pv.slice(0, MARGIN.lineMax + 1)) took.push(!!play(c, u).captured); } catch { return 0; }
  for (let k = MARGIN.lineMin; k <= Math.min(MARGIN.lineMax, took.length); k++) if (!took[k - 1] && !took[k]) return k;
  return 0;
}
/** the mover's material, from the mover's side, after the whole of the line */
export function materialAfter(fen: string, line: string[]): number {
  const c = new Chess(fen); const mover = c.turn();
  for (const u of line) play(c, u);
  const m = materialFor(c.fen());
  return (c.turn() === mover ? m : -m) || 0;
}

const inEdge = (s1: number, s2: number) => s1 >= EDGE.min && s1 <= EDGE.max && s1 - s2 >= EDGE.minGap && s2 <= EDGE.maxSecond;
const inComp = (s1: number, s2: number) => s1 >= COMP.min && s1 <= COMP.max && s1 - s2 >= COMP.minGap;

async function examine(e: UciEngine, fen: string, theme: MarginTheme, stats: Record<string, number>): Promise<Found | null> {
  const tag = theme === EDGE_THEME ? 'e' : 'c';
  const bump = (k: string) => { stats[tag + k] = (stats[tag + k] ?? 0) + 1; };
  const ok = theme === EDGE_THEME ? inEdge : inComp;
  const stm = new Chess(fen).turn();
  const a = await e.analyze(fen, { depth: MARGIN.depth, multipv: 2 });
  if (a.lines.length < 2) return null;
  if (!ok(cap(scoreFor(a.lines[0], stm)), cap(scoreFor(a.lines[1], stm)))) { bump('xNumbers'); return null; }
  const best = a.lines[0].pv[0];
  if (!quietResource(fen, best)) { bump('xLoud'); return null; }
  const d = await e.analyze(fen, { depth: MARGIN.depth2, multipv: 2 });
  if (d.lines.length < 2 || d.lines[0].pv[0] !== best) { bump('xDeeper'); return null; }
  const t1 = cap(scoreFor(d.lines[0], stm)), t2 = cap(scoreFor(d.lines[1], stm));
  if (!ok(t1, t2)) { bump('xDeeper'); return null; }
  const k = quietCut(fen, d.lines[0].pv);
  if (!k) { bump('xNoCut'); return null; }
  const line = d.lines[0].pv.slice(0, k); const m0 = materialFor(fen), mEnd = materialAfter(fen, line);
  if (theme === EDGE_THEME ? mEnd !== 0 : mEnd > m0) { bump('xMaterial'); return null; }
  bump('kept');
  return {
    fen, solution: [best], themes: [theme], rating: MARGIN.rating, plies: 0, source: 'generated', kind: 'margin', score: t1, line,
    alt: d.lines[1].pv[0], altScore: t2, altLine: d.lines[1].pv.slice(1, 6), gap: t1 - t2,
    ...(theme === COMP_THEME ? { deficit: -m0, deficitEnd: -mEnd } : {}),
  };
}

async function mine(seed: number, games: number, out: string) {
  const rand = rng(seed * 7919 + 73);
  const e = createNodeEngine(); await e.init();
  const found: Found[] = []; const stats: Record<string, number> = {}; const t0 = Date.now();
  for (let g = 0; g < games; g++) {
    const c = new Chess();
    const r = rand(); const pool = r < 1 / 3 ? QUEENLESS_STARTS : r < 2 / 3 ? GAMBIT_STARTS : [...OPENINGS, ...STARTS];
    for (const san of pool[Math.floor(rand() * pool.length)].replace(/\d+\./g, ' ').trim().split(/\s+/)) c.move(san);
    const style = { w: { depth: [7, 9, 11][Math.floor(rand() * 3)], temp: [15, 30, 50][Math.floor(rand() * 3)] }, b: { depth: [7, 9, 11][Math.floor(rand() * 3)], temp: [15, 30, 50][Math.floor(rand() * 3)] } };
    // candidates are noted while the game is played, on a quick count; the full rules are applied afterwards
    const cands: { fen: string; ply: number; theme: MarginTheme }[] = []; let lastCapture = false;
    const hist: number[] = []; // material from White's side after each half-move
    while (!c.isGameOver() && c.history().length < 130) {
      const stm = c.turn(); const st = style[stm]; const fen = c.fen();
      const mine_ = materialFor(fen); hist.push(stm === 'w' ? mine_ : -mine_);
      e.newGame();
      const a = await e.analyze(fen, { depth: st.depth, multipv: 5 });
      if (!a.lines.length) break;
      const top = scoreFor(a.lines[0], stm);
      if (Math.abs(top) > 600 && moveNo(fen) > 20) break;
      if (!lastCapture && playable(fen)) {
        const sign = stm === 'w' ? 1 : -1;
        const least = leastPieces(fen);
        const edge = queenless(fen) && mine_ === 0 && least >= EDGE.minPieces;
        const comp = least >= COMP.minPieces && mine_ <= -COMP.behind && hist.length > COMP.behindFor && hist.slice(-COMP.behindFor - 1).every((m) => m * sign <= -COMP.behind);
        if (edge || comp) {
          stats[edge ? 'eSeen' : 'cSeen'] = (stats[edge ? 'eSeen' : 'cSeen'] ?? 0) + 1;
          const q = await e.analyze(fen, { depth: 10, multipv: 2 });
          if (q.lines.length === 2 && quietResource(fen, q.lines[0].pv[0])) {
            const q1 = cap(scoreFor(q.lines[0], stm)), q2 = cap(scoreFor(q.lines[1], stm));
            if (edge && q1 >= EDGE.min - 25 && q1 <= EDGE.max + 40 && q1 - q2 >= EDGE.minGap - 15 && q2 <= EDGE.maxSecond + 25) cands.push({ fen, ply: c.history().length, theme: EDGE_THEME });
            if (comp && q1 >= COMP.min - 40 && q1 <= COMP.max + 40 && q1 - q2 >= COMP.minGap - 30) cands.push({ fen, ply: c.history().length, theme: COMP_THEME });
          }
        }
      }
      const weights = a.lines.map((l) => Math.exp((scoreFor(l, stm) - top) / st.temp));
      let pick = a.lines[0]; let x = rand() * weights.reduce((s, w) => s + w, 0);
      for (let i = 0; i < weights.length; i++) { x -= weights[i]; if (x <= 0) { pick = a.lines[i]; break; } }
      lastCapture = !!play(c, pick.pv[0]).captured;
    }
    stats.cand = (stats.cand ?? 0) + cands.length;
    stats.plies = (stats.plies ?? 0) + c.history().length;
    let wrote = false;
    for (const theme of [EDGE_THEME, COMP_THEME] as const) {
      let inGame = 0, last = -99;
      for (const cd of cands.filter((x) => x.theme === theme)) {
        if (inGame >= MARGIN.perGame) break;
        if (cd.ply - last < MARGIN.apart) continue;
        const it = await examine(e, cd.fen, theme, stats);
        if (it) { found.push({ ...it, plies: cd.ply, game: `${seed}-${g + 1}` }); inGame++; last = cd.ply; wrote = true; }
      }
    }
    if (wrote) writeFileSync(out, JSON.stringify(found));
    if ((g + 1) % 5 === 0) console.log(`[seed ${seed}] game ${g + 1}/${games}: ${found.filter((f) => f.themes[0] === EDGE_THEME).length} edge, ${found.filter((f) => f.themes[0] === COMP_THEME).length} comp (${Object.entries(stats).map(([k, v]) => `${k} ${v}`).join(', ')}), ${Math.round((Date.now() - t0) / 1000)}s`);
  }
  writeFileSync(out, JSON.stringify(found));
  console.log(`seed ${seed}: ${found.length} positions from ${games} games`);
  process.exit(0);
}

const NOTE = 'Positions for the two drills of “Evaluation at the margin” (b7-m1), found by scripts/add-margin-practice.ts in new games the engine played against itself. In each, the side to move is not in check and is not taking back, and the engine’s first choice, the same at depths 16 and 18, neither takes nor checks. Theme small-edge: no queens, each side with a rook or two minor pieces at least, material level in the position and at the end of the engine’s line, the mover between 0.3 and 1.5 pawns better after the move, and every other move 0.4 of a pawn or more worse and leaving 0.5 or less. Theme kept-comp: the mover a pawn or more behind for the last six half-moves and behind by at least as much at the end of the engine’s line, each side with pieces worth ten points or more besides pawns, between 0.3 worse and 1.5 better after the move, and every other move 0.6 of a pawn or more worse. Ratings are given by rule, not measured. Not hand-reviewed.';
function merge(files: string[], fresh: boolean) {
  const stored: Found[] = !fresh && existsSync(OUT) ? (JSON.parse(readFileSync(OUT, 'utf8')) as { items: MarginItem[] }).items.map(({ id: _id, ...rest }) => rest) : [];
  const all = [...stored, ...files.flatMap((f) => JSON.parse(readFileSync(f, 'utf8')) as Found[])];
  // a file may have been written under earlier rules: what the rules no longer allow is left out
  const every = all.filter((it) => !checkMargin({ id: 'new', ...it }).length);
  console.log(`${stored.length} positions already stored, ${all.length - stored.length} in the files given, ${all.length - every.length} left out by the rules`);
  const keyOf = (it: Found) => it.themes[0] + ' ' + it.fen.split(' ').slice(0, 4).join(' ');
  const seen = new Set<string>(); const items: MarginItem[] = []; const n: Record<string, number> = {};
  for (const it of every.sort((a, b) => (keyOf(a) < keyOf(b) ? -1 : 1))) {
    const key = keyOf(it);
    if (seen.has(key)) continue; seen.add(key);
    n[it.themes[0]] = (n[it.themes[0]] ?? 0) + 1;
    items.push({ id: `${it.themes[0] === EDGE_THEME ? 'se' : 'kc'}-${n[it.themes[0]]}`, ...it });
  }
  writeFileSync(OUT, JSON.stringify({ note: NOTE, items }, null, 0) + '\n');
  console.log(`${items.length} positions stored (${Object.entries(n).map(([k, v]) => `${k} ${v}`).join(', ')})`);
}

/** rules that can be checked without the engine */
export function checkMargin(it: MarginItem): string[] {
  const errs: string[] = [];
  if (!playable(it.fen)) return [`${it.id}: too early, in check or over`];
  if (it.solution.length !== 1 || !quietResource(it.fen, it.solution[0])) errs.push(`${it.id}: the solution takes, checks, promotes or saves a piece that could be taken`);
  const legal = new Chess(it.fen).moves({ verbose: true }).map(uci);
  if (!legal.includes(it.alt) || it.alt === it.solution[0]) errs.push(`${it.id}: the second choice is illegal or is the solution`);
  if (it.line[0] !== it.solution[0]) errs.push(`${it.id}: the line does not start with the solution`);
  let lineOk = true;
  try { const c = new Chess(it.fen); let took = false; for (const u of it.line) took = !!play(c, u).captured; if (took) errs.push(`${it.id}: the line ends on a capture`); } catch { lineOk = false; errs.push(`${it.id}: an illegal move in the line`); }
  try { const c = new Chess(it.fen); for (const u of [it.alt, ...it.altLine]) play(c, u); } catch { errs.push(`${it.id}: an illegal move in the second line`); }
  if (it.line.length < MARGIN.lineMin || it.line.length > MARGIN.lineMax) errs.push(`${it.id}: the line has the wrong length`);
  if (it.gap !== it.score - it.altScore) errs.push(`${it.id}: the gap is not the difference of the two scores`);
  const m0 = materialFor(it.fen), mEnd = lineOk ? materialAfter(it.fen, it.line) : NaN;
  if (it.themes[0] === EDGE_THEME) {
    if (!queenless(it.fen) || m0 !== 0 || mEnd !== 0) errs.push(`${it.id}: queens on the board, or material not level in the position or at the end of the line`);
    if (leastPieces(it.fen) < EDGE.minPieces) errs.push(`${it.id}: a side has less than a rook or two minor pieces`);
    if (!inEdge(it.score, it.altScore)) errs.push(`${it.id}: outside the thresholds`);
    if (it.deficit !== undefined) errs.push(`${it.id}: a deficit on a level position`);
  } else if (it.themes[0] === COMP_THEME) {
    if (m0 > -COMP.behind || mEnd > m0) errs.push(`${it.id}: the mover is not behind in the position, or some of the material has come back at the end of the line`);
    if (leastPieces(it.fen) < COMP.minPieces) errs.push(`${it.id}: a side has pieces worth less than ten points`);
    if (it.deficit !== -m0 || it.deficitEnd !== -mEnd) errs.push(`${it.id}: the stored deficit is not the one on the board`);
    if (!inComp(it.score, it.altScore)) errs.push(`${it.id}: outside the thresholds`);
  } else errs.push(`${it.id}: unknown theme`);
  if (it.themes.length !== 1 || it.kind !== 'margin' || it.rating !== MARGIN.rating || it.source !== 'generated') errs.push(`${it.id}: wrong labels`);
  return errs;
}
function check() {
  const { items } = JSON.parse(readFileSync(OUT, 'utf8')) as { items: MarginItem[] };
  const errs = items.flatMap(checkMargin);
  for (const e of errs) console.log('ERROR', e);
  console.log(`${items.length} positions checked (${items.filter((i) => i.themes[0] === EDGE_THEME).length} small-edge, ${items.filter((i) => i.themes[0] === COMP_THEME).length} kept-comp), ${errs.length} errors`);
  process.exit(errs.length ? 1 : 0);
}

const args = process.argv.slice(2);
if (process.argv[1]?.endsWith('add-margin-practice.ts')) {
  const opt = (k: string, d: string) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
  if (args[0] === '--mine') void mine(Number(opt('--seed', '1')), Number(opt('--games', '40')), opt('--out', '/tmp/mar.json'));
  else if (args[0] === '--merge') merge(args.slice(1).filter((a) => a !== '--fresh'), args.includes('--fresh'));
  else if (args[0] === '--check') check();
  else console.log('usage: --mine --seed n --games g --out file | --merge [--fresh] files | --check');
}

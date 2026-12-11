/**
 * Practice positions from published master games, for the expert strategy module of the 1800–2000 stage (b5-m1).
 *
 * Every position comes from a game whose published score is in tests/fixtures/games/published.json. A position is
 * taken when the move played in the game is also the engine's choice:
 *
 *   - the game is at move 9 or later, the side to move is not in check, and the game move is not a recapture on the
 *     square just captured on;
 *   - the piece that moves was not in danger where it stood: no smaller piece attacked it, and it was not attacked
 *     while undefended (so the answer is never "move the attacked piece");
 *   - at depth 18, searching its four best moves, Stockfish rates the move played as its first choice or within 0.15
 *     of a pawn of it (MAX_LOSS);
 *   - the position is selective: at most three moves are within 0.3 of a pawn of the best (WIDTH_CP), so that the
 *     answer is not "almost anything". Most positions of a master game fail this rule: in a quiet position four or
 *     more moves are usually that close, and the set is small for that reason (141 of 953 positions when written);
 *   - after the move the engine has the mover no worse than two pawns behind and no better than seven ahead, and
 *     none of the four moves is a forced mate either way (so the game is neither lost nor already over).
 *
 * In the app the move played counts as right, and so does any other move that the engine in the browser rates within
 * 0.4 of a pawn of its best (the rule of every practice position).
 *
 * Nothing is said about WHY the move is best. The program stores the engine's line after the move, the second choice
 * and the line after that, and the app shows them. Which games are grouped under which idea is the author's choice
 * and is stated in the app (see MASTER_GAMES in src/content/practice.ts).
 *
 *   npx tsx scripts/add-master-practice.ts --mine --part 0/4 --out /tmp/master/part-0.json   (one process per part)
 *   npx tsx scripts/add-master-practice.ts --merge /tmp/master/part-*.json
 *   npx tsx scripts/add-master-practice.ts --check            (replays every stored position against the fixture; rules only)
 *   npx tsx scripts/add-master-practice.ts --check --engine   (and searches each one again at depth 18)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { Chess, type Square } from 'chess.js';
import { createNodeEngine } from '../src/engine/node';

export interface MasterItem {
  id: string; fen: string; solution: string[]; themes: string[]; rating: number; plies: number; source: 'game'; kind: 'master';
  game: { id: string; ply: number };
  /**
   * the engine's line starting with the game move and the mover's score after it; the best other move, the line after
   * it, and how far behind the game move it is (negative, by at most MAX_LOSS, when the engine puts it first); and
   * how many moves are within WIDTH_CP of the best
   */
  line: string[]; score: number; alt: string; altLine: string[]; gap: number; width: number;
}
interface Game { id: string; white: string; black: string; event: string; source: string; moves: string }

const FIXTURE = 'tests/fixtures/games/published.json';
const OUT = 'src/content/data/master.generated.json';
export const MAX_LOSS = 15;
export const WIDTH_CP = 30;
export const MAX_WIDTH = 3;
interface Raw { game: string; ply: number; fen: string; move: string; lines: { move: string; cp: number | null; pv: string[] }[] }
/** the rules that need the engine's four lines; null when the position does not pass */
export function judge(r: Raw): Omit<MasterItem, 'id' | 'fen' | 'solution' | 'themes' | 'plies' | 'source' | 'kind' | 'game'> | null {
  if (r.lines.length < 2 || r.lines.some((l) => l.cp == null)) return null;
  const mine = r.lines.find((l) => l.move === r.move); if (!mine) return null;
  const best = r.lines[0].cp!; const score = mine.cp!;
  if (best - score > MAX_LOSS || score < -200 || score > 700) return null;
  const width = r.lines.filter((l) => best - l.cp! < WIDTH_CP).length;
  if (width > MAX_WIDTH) return null;
  const other = r.lines.find((l) => l.move !== r.move)!;
  return { line: mine.pv.slice(0, 7), score, alt: other.move, altLine: other.pv.slice(1, 7), gap: score - other.cp!, width, rating: width === 1 ? 1800 : width === 2 ? 1950 : 2050 };
}
export const FROM_MOVE = 9;
const VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 99 };
const games = JSON.parse(readFileSync(FIXTURE, 'utf8')) as Game[];
export const sansOf = (g: Game) => g.moves.replace(/\d+\.(\.\.)?/g, ' ').split(/\s+/).filter((t) => t && !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(t));
const uci = (m: { from: string; to: string; promotion?: string }) => m.from + m.to + (m.promotion ?? '');

/** the positions of a game that pass the rules that need no engine: [ply, fen, the game move as uci] */
export function candidates(g: Game): { ply: number; fen: string; move: string; san: string }[] {
  const c = new Chess(); const out: { ply: number; fen: string; move: string; san: string }[] = [];
  const sans = sansOf(g); let lastCapture: string | null = null;
  for (let i = 0; i < sans.length; i++) {
    const fen = c.fen(); const inCheck = c.isCheck();
    const pre = new Chess(fen);
    const m = c.move(sans[i]);
    const no = Math.floor(i / 2) + 1;
    const recapture = !!m.captured && lastCapture === m.to;
    // the piece that moves was not in danger where it stood: nothing smaller attacked it, and nothing attacked it undefended
    const them = m.color === 'w' ? 'b' : 'w';
    const attackers = pre.attackers(m.from as Square, them);
    const rescued = m.piece !== 'k' && attackers.length > 0 && (pre.attackers(m.from as Square, m.color).length === 0 || attackers.some((sq) => VALUE[pre.get(sq)!.type] < VALUE[m.piece]));
    if (no >= FROM_MOVE && !inCheck && !recapture && !rescued && !c.isGameOver()) out.push({ ply: i, fen, move: uci(m), san: m.san });
    lastCapture = m.captured ? m.to : null;
  }
  return out;
}

async function mine(part: number, of: number, out: string) {
  const e = createNodeEngine(); await e.init();
  const raw: Raw[] = []; let seen = 0;
  for (let gi = 0; gi < games.length; gi++) {
    if (gi % of !== part) continue;
    const g = games[gi];
    for (const cnd of candidates(g)) {
      seen++;
      const a = await e.analyze(cnd.fen, { depth: 18, multipv: 4 });
      const r: Raw = { game: g.id, ply: cnd.ply, fen: cnd.fen, move: cnd.move, lines: a.lines.map((l) => ({ move: l.pv[0], cp: l.mate != null ? null : l.cp ?? 0, pv: l.pv.slice(0, 7) })) };
      raw.push(r);
      const j = judge(r);
      console.log(`${g.id} ply ${cnd.ply} ${cnd.san} ${j ? `KEEP gap ${j.gap} score ${j.score} width ${j.width}` : 'no'}`);
    }
  }
  writeFileSync(out, JSON.stringify({ raw, seen }));
  console.log(`part ${part}/${of}: ${raw.filter((r) => judge(r)).length} positions from ${seen} candidates`);
  process.exit(0);
}

function merge(files: string[]) {
  const items: MasterItem[] = [];
  const ok = new Map(games.map((g) => [g.id, new Set(candidates(g).map((c) => c.ply))]));
  for (const f of files) for (const r of (JSON.parse(readFileSync(f, 'utf8')) as { raw: Raw[] }).raw) {
    const j = judge(r);
    if (!j || !ok.get(r.game)?.has(r.ply)) continue;
    items.push({ id: `mg-${r.game}-${r.ply}`, fen: r.fen, solution: [r.move], themes: ['master'], plies: 1, source: 'game', kind: 'master', game: { id: r.game, ply: r.ply }, ...j });
  }
  const order = new Map(games.map((g, i) => [g.id, i]));
  items.sort((a, b) => order.get(a.game.id)! - order.get(b.game.id)! || a.game.ply - b.game.ply);
  const used = new Set(items.map((i) => i.game.id));
  const data = {
    note: 'Positions from published master games in which Stockfish at depth 18 rates the move played as its first choice or within 0.15 of a pawn of it, and at most three moves are within 0.3 of a pawn of the best. Written by scripts/add-master-practice.ts from tests/fixtures/games/published.json. Not hand-explained.',
    games: games.filter((g) => used.has(g.id)).map(({ id, white, black, event, source }) => ({ id, white, black, event, source })),
    items,
  };
  writeFileSync(OUT, JSON.stringify(data, null, 1) + '\n');
  console.log(`${items.length} positions from ${used.size} games written to ${OUT}`);
  for (const g of games) console.log(`  ${g.id}: ${items.filter((i) => i.game.id === g.id).length}`);
}

async function check(withEngine: boolean) {
  const data = JSON.parse(readFileSync(OUT, 'utf8')) as { games: Omit<Game, 'moves'>[]; items: MasterItem[] };
  let bad = 0; const fail = (id: string, why: string) => { bad++; console.log(`[ERR] ${id}: ${why}`); };
  const e = withEngine ? createNodeEngine() : null; if (e) await e.init();
  for (const it of data.items) {
    const g = games.find((x) => x.id === it.game.id);
    if (!g) { fail(it.id, 'no such game in the fixture'); continue; }
    const cnd = candidates(g).find((x) => x.ply === it.game.ply);
    if (!cnd) { fail(it.id, 'the position does not pass the rules'); continue; }
    if (cnd.fen !== it.fen) fail(it.id, 'the position is not the one in the game');
    if (cnd.move !== it.solution[0]) fail(it.id, 'the move is not the one played in the game');
    if (it.gap < -MAX_LOSS) fail(it.id, 'the engine’s other move is too far ahead of the move played');
    if (it.width < 1 || it.width > MAX_WIDTH) fail(it.id, 'too many moves are close to the best');
    for (const [from, line] of [[it.fen, it.line], [it.fen, [it.alt, ...it.altLine]]] as const) {
      const c = new Chess(from);
      try { for (const u of line) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { fail(it.id, `the stored line ${line.join(' ')} is not legal`); }
    }
    if (e) {
      const a = await e.analyze(it.fen, { depth: 18, multipv: 4 });
      const r: Raw = { game: it.game.id, ply: it.game.ply, fen: it.fen, move: it.solution[0], lines: a.lines.map((l) => ({ move: l.pv[0], cp: l.mate != null ? null : l.cp ?? 0, pv: l.pv.slice(0, 7) })) };
      const mine = r.lines.find((l) => l.move === r.move);
      // a second search need not repeat the first to the centipawn: the move must still be within 0.3 of a pawn of the best
      if (!mine || mine.cp == null || r.lines[0].cp == null || r.lines[0].cp - mine.cp > MAX_LOSS + 15) fail(it.id, `a second search at depth 18 no longer rates the move played with the best (${r.lines.map((l) => `${l.move} ${l.cp}`).join(', ')})`);
    }
  }
  console.log(`${data.items.length} positions checked${withEngine ? ' with the engine' : ''}, ${bad} errors`);
  process.exit(bad ? 1 : 0);
}

const argv = process.argv.slice(2);
const arg = (k: string) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
if (argv.includes('--mine')) { const [p, n] = (arg('--part') ?? '0/1').split('/').map(Number); void mine(p, n, arg('--out') ?? '/tmp/master/part.json'); }
else if (argv.includes('--merge')) merge(argv.slice(argv.indexOf('--merge') + 1));
else if (argv.includes('--check')) void check(argv.includes('--engine'));

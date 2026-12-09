/**
 * Positional practice set: quiet positions from engine-simulated games in which one non-forcing move
 * (no capture, no check) is clearly the best, grouped by what that move does geometrically
 * (rook to an open file, knight to an outpost, pressure on a weak pawn, …).
 *
 * Input: the .jsonl files written by scripts/authoring/minepos.ts.
 * Every position is searched again here, deeper, and kept only if the same move is still best by a clear margin.
 *
 *   npx tsx scripts/add-positional-practice.ts --verify --shard 0/4 --out /tmp/posv/part-0.json /tmp/pos/*.jsonl
 *   npx tsx scripts/add-positional-practice.ts --merge /tmp/posv/part-*.json
 *
 * --verify keeps a position when, at depth 16, the same move is still best, it is neither a capture nor a check,
 * it is at least 60 centipawns ahead of the second move, and neither side is more than 2.5 pawns ahead.
 *
 * --merge then keeps only calm positions:
 *   - no piece (pawns aside) of either side is en prise, and the side to move is not in check
 *   - both sides have the same kind of army (a bishop may stand for a knight) and are at most a pawn apart
 *   - the best move is not an "only move" (a margin of 2.5 pawns or more usually means a concrete emergency)
 *   - a pawn move does not simply save a pawn that would otherwise be lost
 *   - "space" is kept as a theme only while at least six pieces are on the board
 * Themes are re-derived from the board with src/chess/positional.ts, the same code the practice screen uses to say
 * what the move does. --merge replaces the bank's "positional" list and adds the tag "seventh-rank" to tactical
 * positions whose solution starts with a rook arriving on the seventh rank.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { Chess } from '../src/chess/core';
import { enPrise, material } from '../src/chess/insight';
import { CLASS_THEME, positionalThemesFor } from '../src/chess/positional';
import { createNodeEngine } from '../src/engine/node';
import { scoreFor } from '../src/engine/uci';

interface Row { id: string; fen: string; best: string; score: number; gap: number; themes: string[]; ply: number }
interface Out { id: string; fen: string; solution: string[]; themes: string[]; rating: number; plies: number; source: 'generated'; kind: 'positional' }

const args = process.argv.slice(2);
const flag = (n: string) => args.includes(`--${n}`);
const opt = (n: string) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };
const files = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && ['--shard', '--out', '--depth', '--gap'].includes(args[i - 1])));

async function verify() {
  const [si, sn] = (opt('shard') ?? '0/1').split('/').map(Number);
  const depth = +(opt('depth') ?? 16), gapMin = +(opt('gap') ?? 60);
  const rows: Row[] = files.flatMap((f) => readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l) as Row));
  const seen = new Set<string>();
  const todo = rows.filter((r) => { const k = r.fen.split(' ').slice(0, 2).join(' '); if (seen.has(k)) return false; seen.add(k); return r.themes.some((t) => CLASS_THEME[t as keyof typeof CLASS_THEME]); }).filter((_, i) => i % sn === si);
  const e = createNodeEngine(); await e.init();
  const out: Out[] = []; const t0 = Date.now();
  for (let i = 0; i < todo.length; i++) {
    const r = todo[i]; const stm = r.fen.split(' ')[1] as 'w' | 'b';
    const a = await e.analyze(r.fen, { depth, multipv: 2 });
    if (a.lines.length < 2) continue;
    const s1 = scoreFor(a.lines[0], stm), s2 = scoreFor(a.lines[1], stm);
    const uci = a.lines[0].pv[0];
    const mv = new Chess(r.fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    if (mv.san !== r.best || mv.captured || mv.san.includes('+') || mv.san.includes('#')) continue;
    const gap = s1 - s2;
    if (gap < gapMin || Math.abs(s1) > 250) continue;
    const themes = positionalThemesFor(r.fen, uci);
    if (!themes.length) continue;
    const rating = gap >= 250 ? 1150 : gap >= 150 ? 1300 : gap >= 100 ? 1400 : 1500;
    out.push({ id: `s${r.id.slice(1)}`, fen: r.fen, solution: [uci], themes, rating, plies: r.ply, source: 'generated', kind: 'positional' });
    if ((i + 1) % 25 === 0) console.log(`[shard ${si}] ${i + 1}/${todo.length}: ${out.length} kept, ${Math.round((Date.now() - t0) / 1000)}s`);
  }
  writeFileSync(opt('out') ?? `/tmp/posv-${si}.json`, JSON.stringify(out));
  console.log(`[shard ${si}] done: ${out.length} of ${todo.length} kept`);
}

function merge() {
  const target = new URL('../src/content/data/practice.generated.json', import.meta.url);
  const bank = JSON.parse(readFileSync(target, 'utf8')) as { puzzles: { id: string; fen: string; solution: string[]; themes: string[] }[]; positional?: Out[] };
  const all: Out[] = files.flatMap((f) => JSON.parse(readFileSync(f, 'utf8')) as Out[]);
  const seen = new Set<string>();
  // keep the calm ones: no piece of either side can be won by a capture, material is about level,
  // and the best move is not an "only move" (a very large margin usually means a concrete emergency)
  const calm = (p: Out) => {
    const c = new Chess(p.fen);
    const pieceEnPrise = (col: 'w' | 'b') => enPrise(c, col).some((x) => x.type !== 'p');
    // the same kind of army on both sides (a bishop may stand for a knight), and at most a pawn between them:
    // a queen against two rooks is "level" by points but is not a position for learning what an outpost is
    const n = material(c).counts;
    const same = n.w.q === n.b.q && n.w.r === n.b.r && n.w.b + n.w.n === n.b.b + n.b.n && Math.abs(n.w.p - n.b.p) <= 1;
    return p.rating > 1150 && same && !c.inCheck() && !pieceEnPrise('w') && !pieceEnPrise('b');
  };
  // a pawn that steps away because it would otherwise be lost is saving itself, not making a positional decision; and "space" is a
  // middlegame idea, so a pawn advance with few pieces left is not filed under it
  const honest = (p: Out): Out | null => {
    const c = new Chess(p.fen);
    const from = p.solution[0].slice(0, 2) as never;
    const mover = c.get(from);
    if (!mover) return null;
    if (mover.type === 'p' && enPrise(c, mover.color).some((x) => x.square === from)) return null;
    const pieces = c.board().flat().filter((x) => x && x.type !== 'p' && x.type !== 'k').length;
    // themes are always re-derived from the board, so the bank and the explanation shown after the answer cannot disagree
    const themes = positionalThemesFor(p.fen, p.solution[0]).filter((t) => t !== 'space' || pieces >= 6);
    return themes.length ? { ...p, themes } : null;
  };
  bank.positional = all.filter(calm).map(honest).filter((p): p is Out => !!p).filter((p) => { const k = p.fen.split(' ').slice(0, 2).join(' '); if (seen.has(k)) return false; seen.add(k); return true; }).sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
  // tactical positions whose first move is a rook arriving on the seventh rank
  let tagged = 0;
  for (const p of bank.puzzles) {
    p.themes = p.themes.filter((t) => t !== 'seventh-rank');
    const c = new Chess(p.fen); const u = p.solution[0];
    const piece = c.get(u.slice(0, 2) as never);
    if (!piece || piece.type !== 'r') continue;
    const seventh = piece.color === 'w' ? '7' : '2';
    if (u[3] === seventh && u[1] !== seventh) { p.themes.push('seventh-rank'); tagged++; }
  }
  writeFileSync(target, JSON.stringify(bank));
  const count: Record<string, number> = {};
  for (const p of bank.positional) for (const t of p.themes) count[t] = (count[t] ?? 0) + 1;
  console.log(`positional: ${bank.positional.length}`, count, `· tactical positions tagged seventh-rank: ${tagged}`);
}

if (flag('verify')) verify().then(() => process.exit(0));
else if (flag('merge')) merge();
else console.log('use --verify or --merge');

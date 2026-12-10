/**
 * Practice positions for the advanced tactics and calculation module of the 1600–1800 stage (b4-m3).
 *
 * The engine plays sharp openings against itself at low depth, with some randomness, so that tactical chances arise and
 * are sometimes missed. Every position of every game is then searched properly, and five kinds of position are kept:
 *
 *   quiet-win     one move wins by force and it is neither a capture nor a check; every capture and check is clearly worse
 *   zwischenzug   the opponent has just captured, a recapture is possible, and a different move first is clearly better
 *   refute        the opponent has just played a capture or a check that looks strong and is not; one reply shows why,
 *                 and every other reply is at least two pawns worse. When that reply is simply taking the piece back,
 *                 the position is no puzzle: --takebacks turns it into a decision one move earlier instead
 *   multi-sac     a sacrifice that is not won back at once: the side to move is still behind after two full moves and
 *                 wins in the end, with each of its moves the only one
 *   defend-deep   nothing is to be won; one move holds, and after the best reply again only one move holds
 *
 * and one kind of decision:
 *
 *   tempts        "does this move work against the best defence?" A forcing move that wins against every reply (sound),
 *                 or one that one reply refutes while every other reply is at least two pawns worse (not sound). The
 *                 unsound ones are the positions before the opponent's move in "refute"; a position is used for one of
 *                 the two sets, never both. Sound ones are kept only when the move looks risky (it gives up material,
 *                 or the best reply is a check or a capture elsewhere); in-between moves beyond the cap of that drill
 *                 are used as sound decisions too.
 *
 * Positions a few moves apart in one game are near-duplicates; the merge keeps the first of each run.
 *
 *   npx tsx scripts/add-advanced-tactics-practice.ts --mine --seed 1 --games 300 --out /tmp/adv/part-1.json
 *   npx tsx scripts/add-advanced-tactics-practice.ts --takebacks /tmp/adv/part-*.json --out /tmp/adv/takebacks.json
 *   npx tsx scripts/add-advanced-tactics-practice.ts --merge /tmp/adv/part-*.json /tmp/adv/takebacks.json
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { Chess, playLine } from '../src/chess/core';
import { material } from '../src/chess/insight';
import { LESSONS } from '../src/content/index';
import { createNodeEngine } from '../src/engine/node';
import { scoreFor, type UciEngine } from '../src/engine/uci';
import { STARTS } from './sharp-starts';
import { moveOrderPositions, stepStart } from './lesson-source-positions';

export type AdvTheme = 'quiet-win' | 'zwischenzug' | 'refute' | 'multi-sac' | 'defend-deep';
export interface AdvOut {
  id: string; fen: string; solution: string[]; themes: [AdvTheme]; rating: number; plies: number; source: 'generated'; kind: 'adv';
  /** the engine's score for the side to move after the first move, and how far the second choice is behind (both capped) */ score: number; gap: number;
  /** the second choice and the line after it */ alt: string; altLine: string[];
  /** the position before, and the opponent's move that led here (zwischenzug and refute) */ last?: { fen: string; move: string };
  /** zwischenzug: the plain recapture and how much worse it is; multi-sac: points of material the mover is behind after two full moves */ recapture?: string; recaptureLoss?: number; deficit?: number;
}
export interface TemptOut {
  id: string; fen: string; move: string; sound: boolean; /** the engine's score for the mover after the move and the best reply */ score: number;
  /** centipawns worse than the best move (0 when it is the best move) */ loss: number; best: string; bestLine: string[];
  /** the move, the best reply and what follows */ line: string[];
  /** unsound only: the defender's second-best reply (at least two pawns worse for him than the refutation), and the engine's line after it */ natural?: string; naturalLine?: string[];
  rating: number; source: 'generated';
}

const args = process.argv.slice(2);
const flag = (n: string) => args.includes(`--${n}`);
const opt = (n: string) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };
const files = args.filter((a, i) => !a.startsWith('--') && !['--seed', '--games', '--out'].includes(args[i - 1] ?? ''));
const BANK = new URL('../src/content/data/practice.generated.json', import.meta.url);
const key = (fen: string) => fen.split(' ').slice(0, 4).join(' ');
const cap = (n: number, lim = 1500) => Math.max(-lim, Math.min(lim, Math.round(n)));
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const uci = (c: Chess, u: string) => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
const tryUci = (c: Chess, u: string) => { try { return uci(c, u); } catch { return null; } };

/** every position a lesson shows or reaches by its own moves */
function lessonPositions(): Set<string> {
  const dir = new URL('../src/content/lessons/', import.meta.url);
  const out = new Set<string>();
  for (const f of readdirSync(dir)) for (const m of readFileSync(new URL(f, dir), 'utf8').matchAll(/[1-8pnbrqkPNBRQK/]{15,} [wb] [KQkq-]+ [a-h1-8-]+/g)) out.add(m[0]);
  for (const k of moveOrderPositions(dir)) out.add(k);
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

interface Two { best: string; pv: string[]; s1: number; second: string; pv2: string[]; s2: number; n: number }
/** the two best moves for the side to move, with scores from its point of view; null when there is no legal move */
async function two(e: UciEngine, fen: string, depth: number): Promise<Two | null> {
  const stm = new Chess(fen).turn();
  const a = await e.analyze(fen, { depth, multipv: 2 });
  if (!a.lines.length) return null;
  const l1 = a.lines[0], l2 = a.lines[1];
  return { best: l1.pv[0], pv: l1.pv, s1: scoreFor(l1, stm), second: l2?.pv[0] ?? '', pv2: l2?.pv ?? [], s2: l2 ? scoreFor(l2, stm) : -3000, n: a.lines.length };
}
/** the score for `color` after a move has been made */
async function after(e: UciEngine, fen: string, move: string, depth: number, color: 'w' | 'b'): Promise<{ s: number; pv: string[] } | null> {
  const c = new Chess(fen); if (!tryUci(c, move)) return null;
  if (c.isCheckmate()) return { s: 3000, pv: [] };
  if (c.isGameOver()) return { s: 0, pv: [] };
  const a = await e.analyze(c.fen(), { depth, multipv: 1 });
  return a.lines.length ? { s: scoreFor(a.lines[0], color), pv: a.lines[0].pv } : null;
}

async function mine() {
  const seed = +(opt('seed') ?? '1'), games = +(opt('games') ?? '40');
  const rand = rng(seed * 104729 + 11);
  const taught = lessonPositions(); const seen = new Set<string>();
  const e = createNodeEngine(); await e.init();
  const adv: AdvOut[] = []; const tempts: TemptOut[] = [];
  const count: Record<string, number> = {}; const t0 = Date.now();
  const add = (theme: AdvTheme, rating: number, p: Omit<AdvOut, 'id' | 'themes' | 'rating' | 'source' | 'kind'>) => {
    adv.push({ id: `a${theme[0]}${seed}-${adv.length + 1}`, themes: [theme], rating, source: 'generated', kind: 'adv', ...p }); count[theme] = (count[theme] ?? 0) + 1;
  };
  for (let g = 0; g < games; g++) {
    const start = playLine(new Chess().fen(), STARTS[(g + seed * 5) % STARTS.length]);
    if (!start.ok) throw new Error(start.error);
    const c = new Chess(start.fens[start.fens.length - 1]);
    const style = { w: { depth: [3, 5, 7, 9][Math.floor(rand() * 4)], temp: [40, 80, 140][Math.floor(rand() * 3)] }, b: { depth: [3, 5, 7, 9][Math.floor(rand() * 4)], temp: [40, 80, 140][Math.floor(rand() * 3)] } };
    e.newGame();
    let ply = 0, gone = 0;
    while (!c.isGameOver() && ply < 90 && gone < 4) {
      const stm = c.turn(); const st = style[stm]; const prevFen = c.fen();
      const a = await e.analyze(prevFen, { depth: st.depth, multipv: 4 });
      if (!a.lines.length) break;
      const top0 = scoreFor(a.lines[0], stm);
      gone = Math.abs(top0) > 900 ? gone + 1 : 0;
      const weights = a.lines.map((l) => Math.exp((scoreFor(l, stm) - top0) / st.temp));
      let pick = a.lines[0]; let x = rand() * weights.reduce((s, w) => s + w, 0);
      for (let i = 0; i < weights.length; i++) { x -= weights[i]; if (x <= 0) { pick = a.lines[i]; break; } }
      const prev = uci(c, pick.pv[0]); ply++;
      const fen = c.fen();
      if (c.isGameOver()) break;
      if (seen.has(key(fen)) || taught.has(key(fen))) continue;
      const M = c.turn(); const mine = (d: number) => (M === 'w' ? d : -d); const mat0 = mine(material(c).diff);
      const legal = c.moves({ verbose: true }); if (legal.length < 3) continue;
      // middlegames only: at least four pieces besides kings and pawns, and at least twelve men
      const board = fen.split(' ')[0]; if ((board.match(/[nbrqNBRQ]/g) ?? []).length < 4 || (board.match(/[a-zA-Z]/g) ?? []).length < 12) continue;

      // ---- a quick look: is one move far better than the rest? ----
      const q = await two(e, fen, 8); if (!q || q.s1 - q.s2 < 120) continue;
      const m12 = await two(e, fen, 12); if (!m12 || m12.best !== q.best || m12.s1 - m12.s2 < 140) continue;
      const m = await two(e, fen, 16); if (!m || m.best !== q.best || m.s1 - m.s2 < 140) continue;
      seen.add(key(fen));
      const u = m.best; const first = legal.find((x) => x.from + x.to + (x.promotion ?? '') === u || x.from + x.to === u.slice(0, 4)); if (!first) continue;
      const d = new Chess(fen); uci(d, u); const isCheck = d.inCheck(), isCap = !!first.captured;
      const gap = cap(m.s1 - m.s2); const base = { fen, plies: start.moves.length + ply, score: cap(m.s1), gap, alt: m.second, altLine: m.pv2.slice(1, 6) };
      const last = { fen: prevFen, move: pick.pv[0] };

      /** follows the best line while each of the mover's moves is the only good one; the opponent plays the engine's reply */
      const forced = async (maxOwn: number, minGap: number, stop: (cc: Chess, own: number) => boolean): Promise<{ sol: string[]; mats: number[] }> => {
        const sol = [u]; const cc = new Chess(fen); uci(cc, u); const mats: number[] = [];
        for (let own = 1; own < maxOwn; own++) {
          if (cc.isGameOver() || stop(cc, own)) break;
          const r = await two(e, cc.fen(), 14); if (!r) break;
          const cr = new Chess(cc.fen()); uci(cr, r.best); mats.push(mine(material(cr).diff));
          if (cr.isGameOver()) break;
          const n = await two(e, cr.fen(), 14); if (!n || n.s1 - n.s2 < minGap) break;
          sol.push(r.best, n.best); uci(cc, r.best); uci(cc, n.best);
        }
        return { sol, mats };
      };
      const gainIn = (pv: string[], n: number) => { const cc = new Chess(fen); let best = mat0, mate = false; for (const x of pv.slice(0, n)) { if (!tryUci(cc, x)) break; if (cc.turn() === M || cc.isCheckmate()) best = Math.max(best, mine(material(cc).diff)); if (cc.isCheckmate()) mate = cc.turn() !== M; } return { gain: best - mat0, mate }; };

      // ---- the opponent has just captured: an in-between move instead of the recapture ----
      if (prev.captured && !c.inCheck()) {
        const recaps = legal.filter((x) => x.to === prev.to && x.captured);
        if (recaps.length && !(first.to === prev.to && isCap) && m.s1 >= -50) {
          let bestRe = -3000, reMove = '';
          for (const r of recaps) { const s = await after(e, fen, r.from + r.to + (r.promotion ?? ''), 14, M); if (s && s.s > bestRe) { bestRe = s.s; reMove = r.from + r.to + (r.promotion ?? ''); } }
          // the recapture has to be a move one would play: it must not lose by itself
          if (reMove && m.s1 - bestRe >= 120 && bestRe >= -250) {
            const f = await forced(2, 100, () => false);
            add('zwischenzug', 1750, { ...base, solution: f.sol, last, recapture: reMove, recaptureLoss: cap(m.s1 - bestRe) });
            continue;
          }
        }
      }

      // ---- the opponent's last move looked strong and was not: one reply refutes it ----
      const forcing = !!prev.captured || c.inCheck();
      if (forcing && m.s1 >= 150 && m.s2 <= 80 && m.s1 - m.s2 >= 200 && legal.length >= 3) {
        const before = await two(e, prevFen, 14);
        if (before && before.s1 >= -40 && before.best !== pick.pv[0]) {
          const f = await forced(3, 120, (cc) => mine(material(cc).diff) >= mat0 + 3);
          const O = M === 'w' ? 'b' : 'w';
          const useAsPuzzle = (adv.length + tempts.length) % 2 === 0;
          if (useAsPuzzle) add('refute', 1800, { ...base, solution: f.sol, last });
          else {
            tempts.push({ id: `t${seed}-${tempts.length + 1}`, fen: prevFen, move: pick.pv[0], sound: false, score: cap(-m.s1), loss: cap(before.s1 + m.s1), best: before.best, bestLine: before.pv.slice(0, 6), line: [pick.pv[0], ...m.pv.slice(0, 6)], natural: m.second, naturalLine: [pick.pv[0], ...m.pv2.slice(0, 6)], rating: 1800, source: 'generated' });
            count.unsound = (count.unsound ?? 0) + 1; void O;
          }
          continue;
        }
      }
      if (c.inCheck()) continue;

      // ---- nothing to win: one move holds, and after the best reply again one move holds ----
      if (m.s1 >= -100 && m.s1 <= 150 && m.s2 <= -200 && m.s1 - m.s2 >= 250) {
        const f = await forced(2, 200, () => false);
        if (f.sol.length >= 3) {
          const cc = new Chess(fen); for (const x of f.sol) uci(cc, x);
          const end = await after(e, fen, u, 14, M);
          if (end && end.s >= -120 && Math.abs(mine(material(cc).diff) - mat0) <= 1) { add('defend-deep', 1800, { ...base, solution: f.sol, last }); continue; }
        }
        continue;
      }

      // ---- winning moves ----
      if (m.s1 < 200 || m.s2 > 150) continue;
      if (!isCap && !isCheck) {
        const gi = gainIn(m.pv, 9);
        if (gi.gain >= 2 || gi.mate || m.s1 >= 2000) {
          const f = await forced(3, 100, (cc) => mine(material(cc).diff) >= mat0 + 2);
          add('quiet-win', 1750, { ...base, solution: f.sol });
          // a quiet winning move is also a "sound" idea for the decision set, one time in three
        }
        continue;
      }
      // a sacrifice that is not won back at once
      const f = await forced(5, 100, (cc, own) => own >= 3 && mine(material(cc).diff) >= mat0 + 1);
      if (f.sol.length >= 5 && f.mats[0] <= mat0 - 2 && f.mats[1] <= mat0 - 1) {
        const cc = new Chess(fen); for (const x of f.sol) uci(cc, x);
        const endMat = mine(material(cc).diff);
        if (cc.isCheckmate() || endMat >= mat0 + 1 || m.s1 >= 2000) { add('multi-sac', 1850, { ...base, solution: f.sol, deficit: mat0 - Math.max(f.mats[0], f.mats[1]) }); continue; }
      }
      // a forcing move that works against every reply: the "sound" half of the decision set
      // only when it looks risky: after the move the opponent can take a piece
      const risky = d.moves({ verbose: true }).some((x) => x.captured && x.captured !== 'p');
      if (risky && m.s1 >= 250 && m.s1 < 2500 && legal.length >= 8 && Math.abs(mat0) <= 2 && (count.sound ?? 0) < (count.unsound ?? 0) + 6) {
        const rep = await two(e, d.fen(), 14);
        if (rep && rep.n >= 2 && -rep.s1 >= 200) {
          tempts.push({ id: `t${seed}-${tempts.length + 1}`, fen, move: u, sound: true, score: cap(-rep.s1), loss: 0, best: u, bestLine: m.pv.slice(0, 6), line: m.pv.slice(0, 7), rating: 1800, source: 'generated' });
          count.sound = (count.sound ?? 0) + 1;
        }
      }
    }
    if ((g + 1) % 10 === 0) console.log(`[adv ${seed}] game ${g + 1}/${games}: ${JSON.stringify(count)}, ${Math.round((Date.now() - t0) / 1000)}s`);
  }
  const file = opt('out') ?? `/tmp/adv/part-${seed}.json`;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify({ adv, tempts }));
  console.log(`[adv ${seed}] done: ${adv.length} positions ${JSON.stringify(count)}, ${tempts.length} decisions from ${games} games`);
  e.terminate(); // last: ending the WASM engine ends the process
}

/** caps: positions of one kind, and decisions with each answer */
const MAX_EACH = 160, MAX_TEMPTS = 150;
const VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
/** a "refute" puzzle whose answer is to take the piece that has just moved */
function isTakeback(p: AdvOut): boolean {
  if (p.themes[0] !== 'refute' || !p.last) return false;
  const m = tryUci(new Chess(p.fen), p.solution[0]);
  return !!m && !!m.captured && m.to === p.last.move.slice(2, 4);
}
/** a winning move that does not look safe: it gives up material, or the best reply is a check or a capture elsewhere */
function looksRisky(t: TemptOut): boolean {
  const c = new Chess(t.fen); const m = tryUci(c, t.move); if (!m) return false;
  const retake = c.moves({ verbose: true }).some((x) => x.to === m.to && x.captured);
  if (retake && VALUE[m.piece] > VALUE[m.captured ?? ''] ) return true;
  const r = t.line[1] ? tryUci(c, t.line[1]) : null; if (!r) return false;
  return c.inCheck() || (!!r.captured && r.captured !== 'p' && r.to !== m.to);
}
const squares = (fen: string) => fen.split(' ')[0].replace(/\d/g, (d) => '.'.repeat(+d)).replace(/\//g, '');
const apart = (a: string, b: string) => { const x = squares(a), y = squares(b); let n = 0; for (let i = 0; i < 64; i++) if (x[i] !== y[i]) n++; return n; };
/** drops a position that is within a few moves of one of the four kept before it in the same search */
function thin<T extends { fen: string }>(xs: T[], same: (a: T, b: T) => boolean): T[] {
  const out: T[] = [];
  for (const x of xs) if (!out.slice(-4).some((y) => same(x, y) && apart(x.fen, y.fen) <= 12)) out.push(x);
  return out;
}
interface Part { adv: AdvOut[]; tempts: TemptOut[] }
const readParts = () => files.map((f) => JSON.parse(readFileSync(f, 'utf8')) as Part);

/** take-back "refute" puzzles become unsound decisions at the position one move earlier */
async function takebacks() {
  const e = createNodeEngine(); await e.init();
  const tempts: TemptOut[] = []; let dropped = 0;
  for (const p of readParts().flatMap((x) => x.adv).filter(isTakeback)) {
    const last = p.last!;
    const before = await two(e, last.fen, 14);
    const loss = before ? cap(before.s1 + p.score) : 0;
    if (!before || before.best === last.move || loss < 110 || p.score < 150) { dropped++; continue; }
    tempts.push({ id: `t${p.id.slice(1)}`, fen: last.fen, move: last.move, sound: false, score: cap(-p.score), loss, best: before.best, bestLine: before.pv.slice(0, 6),
      line: [last.move, ...p.solution], natural: p.alt, naturalLine: [last.move, p.alt, ...p.altLine], rating: 1800, source: 'generated' });
  }
  const file = opt('out') ?? '/tmp/adv/takebacks.json';
  writeFileSync(file, JSON.stringify({ adv: [], tempts }));
  console.log(`take-backs: ${tempts.length} decisions, ${dropped} dropped`);
  e.terminate();
}

function merge() {
  const bank = JSON.parse(readFileSync(BANK, 'utf8')) as Record<string, unknown> & { adv?: AdvOut[]; tempts?: TemptOut[] };
  const parts = readParts();
  const taught = lessonPositions();
  const order = (a: { id: string }, b: { id: string }) => a.id.localeCompare(b.id, 'en', { numeric: true });
  // positions of every other practice set are taken already
  const used = new Set<string>();
  const walk = (v: unknown): void => { if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { if (k === 'fen' && typeof x === 'string') used.add(key(x)); else walk(x); } };
  for (const [k, v] of Object.entries(bank)) if (k !== 'adv' && k !== 'tempts') walk(v);
  const uniq = <T extends { id: string; fen: string }>(xs: T[]) => xs.sort(order).filter((x) => !taught.has(key(x.fen)) && !used.has(key(x.fen)) && (used.add(key(x.fen)), true));
  const adv = uniq(parts.flatMap((p) => thin(p.adv.filter((x) => !isTakeback(x)), (a, b) => a.themes[0] === b.themes[0])));
  const themes: AdvTheme[] = ['quiet-win', 'zwischenzug', 'refute', 'multi-sac', 'defend-deep'];
  bank.adv = themes.flatMap((t) => adv.filter((p) => p.themes[0] === t).slice(0, MAX_EACH));
  // a decision must not show a position that a puzzle shows one move later
  for (const p of bank.adv) if (p.last) used.add(key(p.last.fen));
  const mined = uniq(parts.flatMap((p) => thin(p.tempts, () => true)));
  // in-between moves beyond the cap: the recapture is there to be played, and the check or capture played first wins
  const kept = new Set(bank.adv.map((p) => p.id));
  const between: TemptOut[] = adv.filter((p) => p.themes[0] === 'zwischenzug' && !kept.has(p.id) && p.score >= 250 && p.solution.length >= 3)
    .filter((p) => { const c = new Chess(p.fen); const m = tryUci(c, p.solution[0]); return !!m && (!!m.captured || c.inCheck()); })
    .map((p) => ({ id: `t${p.id.slice(1)}`, fen: p.fen, move: p.solution[0], sound: true, score: p.score, loss: 0, best: p.solution[0], bestLine: p.solution, line: p.solution, rating: 1800, source: 'generated' as const }));
  const risky = mined.filter((t) => t.sound && t.score >= 200 && looksRisky(t));
  const yes: TemptOut[] = []; for (let i = 0; i < Math.max(risky.length, between.length); i++) { if (risky[i]) yes.push(risky[i]); if (between[i]) yes.push(between[i]); }
  const no = mined.filter((t) => !t.sound); const n = Math.min(yes.length, no.length, MAX_TEMPTS);
  bank.tempts = [...yes.slice(0, n), ...no.slice(0, n)].sort(order);
  writeFileSync(BANK, JSON.stringify(bank));
  const by = <T,>(xs: T[], f: (x: T) => string) => { const c: Record<string, number> = {}; for (const x of xs) c[f(x)] = (c[f(x)] ?? 0) + 1; return c; };
  console.log(`positions: ${bank.adv.length} of ${adv.length}`, by(bank.adv, (p) => p.themes[0]), by(adv, (p) => p.themes[0]));
  console.log(`decisions: ${bank.tempts.length}; sound available ${yes.length} (risky ${risky.length} of ${mined.filter((t) => t.sound).length} mined, in-between ${between.length}), unsound available ${no.length}`);
}

if (flag('mine')) mine();
else if (flag('takebacks')) takebacks();
else if (flag('merge')) merge();
else console.log('use --mine, --takebacks or --merge');

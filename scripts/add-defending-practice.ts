/**
 * Defending positions for the practice bank (stage 3, defensive chess).
 *
 * Source: games the engine plays against itself at reduced and unequal strength, each started from a sharp opening
 * line (the same lines as scripts/add-attack-practice.ts, other seeds). Two kinds of position are taken.
 *
 *   defending positions ("find the move that holds"): the side to move is under a real threat and exactly one move
 *     meets it. Kept when, at depth 8, 12 and 16,
 *       - the best move holds without winning outright: between -0.9 and +3.5 pawns for the side to move
 *         (a draw by perpetual check: within 0.1 of level)
 *       - the second-best move is at least 1.5 pawns worse
 *       - the threat is real: the side to move is in check, or, if it passed, the opponent's best move would leave
 *         it at least 2 pawns worse than the saving move does (a search of depth 10 on the position with the move
 *         handed over)
 *       - the king is in it: the side to move is in check, or two enemy pieces bear on the squares round its king,
 *         or the threatened line gives check within three moves
 *       - the saving move is not a recapture of what was just taken, and not the capture of an unguarded piece
 *       - at least six pieces besides pawns and kings are on the board, and at least four moves are legal
 *     The method of defence is then read off the saving move and its line (src/chess/defence.ts). Two methods need
 *     the engine: a counterattack (after the saving move the threatened move is still within 0.6 of a pawn of the
 *     opponent's best, depth 12) and a perpetual check (the line is level and the defender's next three moves are
 *     all checks).
 *
 *   accept or decline ("take it, or leave it?"): the positions after the piece sacrifices that the attack miner
 *     found (/tmp/attack/part-*.json), with the defender to move. The best capture of the piece and the best move
 *     that leaves it are both searched at depth 16. "Take" when the capture is at least a pawn better, "decline"
 *     when leaving it is at least a pawn better. The merge keeps a position only when the better choice is within
 *     three and a half pawns of level and the best way to decline is a quiet move, a king move or the capture of a pawn.
 *
 *   npx tsx scripts/add-defending-practice.ts --mine --seed 21 --games 400 --out /tmp/defend/part-21.json   (one process per seed)
 *   npx tsx scripts/add-defending-practice.ts --takes --shard 0/4 --out /tmp/defend/takes-0.json /tmp/attack/part-*.json
 *   npx tsx scripts/add-defending-practice.ts --merge /tmp/defend/part-*.json /tmp/defend/takes-*.json
 *
 * The merge reads the method of every position again with the tests as they stand, leaves out every position that a
 * lesson shows or passes through (so it must be run again after a lesson that uses a mined position is written or
 * changed), and keeps the two answers of the accept-or-decline set in equal numbers.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { Chess, pieces, playLine } from '../src/chess/core';
import { kingZone } from '../src/chess/attack';
import { defenceMethod, underPressure, type DefenceMethod } from '../src/chess/defence';
import { compileLesson } from '../src/content/compile';
import { LESSONS } from '../src/content/index';
import { createNodeEngine } from '../src/engine/node';
import { scoreFor } from '../src/engine/uci';
import { STARTS } from './sharp-starts';

export interface DefendOut {
  id: string; fen: string; solution: string[]; themes: string[]; rating: number; plies: number; source: 'generated'; kind: 'defence';
  method: DefenceMethod | null;
  /** the engine's line after the saving move, the saving move first */
  line: string[];
  /** what the opponent would play if the defender passed, and the line after it (absent when the defender is in check) */
  threat?: string; threatLine?: string[];
  /** counterattack: the threat is still the opponent's best after the saving move, or close to it */
  allowsThreat?: boolean; perpetual?: boolean;
  /** centipawns for the defender after the saving move, and the margin over the second choice (capped at 1500) */
  score: number; gap: number; alt: string; altLine: string[];
  last?: { fen: string; move: string };
}
export interface TakeOut {
  id: string; fen: string; /** the square the sacrificed piece stands on */ square: string; verdict: 'take' | 'decline';
  take: string; takeLine: string[]; decline: string; declineLine: string[];
  /** centipawns for the defender after the best capture and after the best move that leaves the piece */
  scoreTake: number; scoreDecline: number; /** the sacrifice was sound by the attack miner's test */ sound: boolean;
  last: { fen: string; move: string }; rating: number; source: 'generated';
}

const args = process.argv.slice(2);
const flag = (n: string) => args.includes(`--${n}`);
const opt = (n: string) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };
const files = args.filter((a, i) => !a.startsWith('--') && !['--seed', '--games', '--out', '--shard'].includes(args[i - 1] ?? ''));
const BANK = new URL('../src/content/data/practice.generated.json', import.meta.url);
const key = (fen: string) => fen.split(' ').slice(0, 4).join(' ');
const V: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const cap = (s: number) => Math.max(-1500, Math.min(1500, s));
function rng(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const uci = (c: Chess, u: string) => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
const ratingOf = (method: DefenceMethod, san: string, capture: boolean) => 1450 + (method === 'parry' ? 0 : method === 'run' || method === 'trade' ? 50 : 100) + (san.includes('+') || capture ? 0 : 50);
/** the same position with the move handed to the other side */
const passed = (fen: string) => { const p = fen.split(' '); p[1] = p[1] === 'w' ? 'b' : 'w'; p[3] = '-'; return p.join(' '); };

async function mine() {
  const seed = +(opt('seed') ?? '21'), games = +(opt('games') ?? '40');
  const rand = rng(seed * 15485863 + 11);
  const seen = new Set<string>();
  const e = createNodeEngine(); await e.init();
  const out: DefendOut[] = [];
  const t0 = Date.now();
  const top2 = async (fen: string, depth: number) => {
    const me = new Chess(fen).turn();
    const ls = (await e.analyze(fen, { depth, multipv: 2 })).lines;
    if (ls.length < 2) return null;
    return { ls, best: cap(scoreFor(ls[0], me)), second: cap(scoreFor(ls[1], me)) };
  };
  // --late: longer games and positions with few pieces, where the perpetual checks and the king walks are
  const late = flag('late'); const maxPly = late ? 130 : 80, minPieces = late ? 2 : 6;
  const holds = (t: { best: number; second: number } | null, lo: number, hi: number, gap: number): t is NonNullable<typeof t> => !!t && t.best >= lo && t.best <= hi && t.best - t.second >= gap;
  for (let g = 0; g < games; g++) {
    const start = playLine(new Chess().fen(), STARTS[(g + seed) % STARTS.length]);
    if (!start.ok) throw new Error(start.error);
    const c = new Chess(start.fens[start.fens.length - 1]);
    const depths = rand() < 0.5 ? [9, [2, 3, 5][Math.floor(rand() * 3)]] : [[2, 3, 5][Math.floor(rand() * 3)], 9];
    const style = { w: { depth: depths[0], temp: [25, 50, 90][Math.floor(rand() * 3)] }, b: { depth: depths[1], temp: [25, 50, 90][Math.floor(rand() * 3)] } };
    e.newGame();
    let lastKept = -9, ply = 0;
    while (!c.isGameOver() && ply < maxPly) {
      const stm = c.turn(); const st = style[stm];
      const a = await e.analyze(c.fen(), { depth: st.depth, multipv: 4 });
      if (!a.lines.length) break;
      const top = scoreFor(a.lines[0], stm);
      const weights = a.lines.map((l) => Math.exp((scoreFor(l, stm) - top) / st.temp));
      let pick = a.lines[0]; let x = rand() * weights.reduce((s, w) => s + w, 0);
      for (let i = 0; i < weights.length; i++) { x -= weights[i]; if (x <= 0) { pick = a.lines[i]; break; } }
      const before = c.fen();
      const played = uci(c, pick.pv[0]); ply++;
      const fen = c.fen();
      if (c.isGameOver()) break;
      const me = c.turn(), them = me === 'w' ? 'b' : 'w';
      if (ply - lastKept < 2 || seen.has(key(fen)) || c.moves().length < 4) continue;
      if (pieces(c).filter((p) => p.type !== 'p' && p.type !== 'k').length < minPieces) continue;

      const quick = await top2(fen, 8); if (!holds(quick, -220, 500, 100)) continue;
      const mid = await top2(fen, 12); if (!holds(mid, -90, 350, 150) || mid.ls[0].pv[0] !== quick.ls[0].pv[0] || !underPressure(fen, mid.best + 40)) continue;
      const u = mid.ls[0].pv[0];
      const d0 = new Chess(fen); const mv = uci(d0, u);
      // not a recapture of what was just taken, and not the capture of an unguarded piece
      if (mv.captured) {
        if (played.captured && played.to === mv.to) continue;
        if (!d0.moves({ verbose: true }).some((y) => y.to === mv.to && y.captured)) continue;
      }
      // the threat: what the opponent would do with the move
      const inCheck = c.inCheck();
      let threat: string | undefined, threatLine: string[] | undefined, threatChecks = false;
      if (!inCheck) {
        const t = (await e.analyze(passed(fen), { depth: 10, multipv: 1 })).lines[0];
        if (!t) continue;
        if (cap(scoreFor(t, them)) + mid.best < 200) continue;
        threat = t.pv[0]; threatLine = t.pv.slice(0, 5);
        const tc = new Chess(passed(fen));
        for (let i = 0; i < Math.min(5, t.pv.length); i++) { try { const m = uci(tc, t.pv[i]); if (i % 2 === 0 && /[+#]/.test(m.san)) threatChecks = true; } catch { break; } }
      }
      const zone = kingZone(c, me);
      if (!inCheck && !threatChecks && (zone?.attackers.length ?? 0) < 2) continue;

      const deep = await top2(fen, 16); if (!holds(deep, -90, 350, 150) || deep.ls[0].pv[0] !== u) continue;
      const line = deep.ls[0].pv.slice(0, 8);
      // a perpetual: level, and the defender's next three moves are all checks
      let perpetual = false;
      if (Math.abs(deep.best) <= 10 && line.length >= 5) {
        const pc = new Chess(fen); let checks = 0;
        for (let i = 0; i < 5; i++) { try { const m = uci(pc, line[i]); if (i % 2 === 0 && m.san.includes('+')) checks++; } catch { break; } }
        perpetual = checks === 3;
      }
      // a counterattack: the threatened move is still playable after the saving move, and still the opponent's best or close to it
      let allowsThreat = false;
      if (threat && !perpetual && d0.moves({ verbose: true }).some((y) => y.from + y.to + (y.promotion ?? '') === threat)) {
        const after = d0.fen();
        const bestThem = (await e.analyze(after, { depth: 12, multipv: 1 })).lines[0];
        if (bestThem) {
          if (bestThem.pv[0] === threat) allowsThreat = true;
          else { const tl = (await e.analyze(after, { depth: 12, multipv: 1, searchmoves: [threat] })).lines[0]; allowsThreat = !!tl && scoreFor(bestThem, them) - scoreFor(tl, them) <= 60; }
        }
      }
      const method = defenceMethod(fen, line, { perpetual, threat });
      if (!method || !underPressure(fen, deep.best)) continue;
      seen.add(key(fen)); lastKept = ply;
      const rating = ratingOf(method, mv.san, !!mv.captured);
      out.push({ id: `${late ? 'ge' : 'gd'}${seed}-${out.length + 1}`, fen, solution: [u], themes: [`defend-${method}`], rating, plies: 1, source: 'generated', kind: 'defence', method, line, ...(threat ? { threat, threatLine } : {}),
        ...(allowsThreat ? { allowsThreat } : {}), ...(perpetual ? { perpetual } : {}), score: Math.round(deep.best), gap: Math.round(Math.min(1500, deep.best - deep.second)), alt: deep.ls[1].pv[0], altLine: deep.ls[1].pv.slice(1, 5), last: { fen: before, move: pick.pv[0] } });
    }
    if ((g + 1) % 10 === 0) { const by: Record<string, number> = {}; for (const p of out) by[p.method!] = (by[p.method!] ?? 0) + 1; console.log(`[seed ${seed}] game ${g + 1}/${games}: ${out.length} kept ${JSON.stringify(by)}, ${Math.round((Date.now() - t0) / 1000)}s`); }
  }
  const file = opt('out') ?? `/tmp/defend/part-${seed}.json`;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify({ defend: out }));
  console.log(`[seed ${seed}] done: ${out.length} defending positions from ${games} games`);
  e.terminate(); // last: ending the WASM engine ends the process
}

async function takes() {
  const [si, sn] = (opt('shard') ?? '0/1').split('/').map(Number);
  const seenFen = new Set<string>();
  const sacs = files.flatMap((f) => (JSON.parse(readFileSync(f, 'utf8')) as { sacs?: { id: string; fen: string; move: string; sound: boolean }[] }).sacs ?? [])
    .sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true })).filter((s) => !seenFen.has(key(s.fen)) && (seenFen.add(key(s.fen)), true)).filter((_, i) => i % sn === si);
  const e = createNodeEngine(); await e.init();
  const out: TakeOut[] = []; const t0 = Date.now(); let n = 0;
  for (const s of sacs) {
    if (++n % 100 === 0) console.log(`[shard ${si}] ${n}/${sacs.length}, ${out.length} kept (${out.filter((x) => x.verdict === 'decline').length} decline), ${Math.round((Date.now() - t0) / 1000)}s`);
    const c = new Chess(s.fen); const m = uci(c, s.move);
    if (c.isGameOver()) continue;
    const fen = c.fen(); const me = c.turn();
    const legal = c.moves({ verbose: true });
    const takers = legal.filter((x) => x.to === m.to).map((x) => x.from + x.to + (x.promotion ?? ''));
    const others = legal.filter((x) => x.to !== m.to).map((x) => x.from + x.to + (x.promotion ?? ''));
    if (!takers.length || others.length < 2) continue;
    const t = (await e.analyze(fen, { depth: 16, multipv: 1, searchmoves: takers })).lines[0];
    const d = (await e.analyze(fen, { depth: 16, multipv: 1, searchmoves: others })).lines[0];
    if (!t || !d) continue;
    const st = cap(scoreFor(t, me)), sd = cap(scoreFor(d, me));
    const verdict = st - sd >= 100 ? 'take' : sd - st >= 100 ? 'decline' : null;
    // the better choice must leave a game: not lost by more than three pawns
    if (!verdict || Math.max(st, sd) < -300) continue;
    out.push({ id: `jt${s.id.slice(2)}`, fen, square: m.to, verdict, take: t.pv[0], takeLine: t.pv.slice(0, 7), decline: d.pv[0], declineLine: d.pv.slice(0, 7), scoreTake: Math.round(st), scoreDecline: Math.round(sd), sound: s.sound, last: { fen: s.fen, move: s.move }, rating: 1500, source: 'generated' });
  }
  const file = opt('out') ?? `/tmp/defend/takes-${si}.json`;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify({ takes: out }));
  console.log(`[shard ${si}] done: ${out.length} accept-or-decline positions from ${sacs.length} sacrifices`);
  e.terminate();
}

/** at most this many accept-or-decline positions with each answer */
const TAKES_PER_ANSWER = 150;
function merge() {
  const bank = JSON.parse(readFileSync(BANK, 'utf8')) as { defend?: DefendOut[]; takes?: TakeOut[] };
  const parts = files.map((f) => JSON.parse(readFileSync(f, 'utf8')) as { defend?: DefendOut[]; takes?: TakeOut[] });
  const order = (a: { id: string }, b: { id: string }) => a.id.localeCompare(b.id, 'en', { numeric: true });
  const taught = new Set<string>();
  for (const l of LESSONS) for (const st of compileLesson(l).steps) for (const f of [st.fen, st.fenEnd, st.fenAfterMain, ...(st.seq ?? []).map((x) => x.fen)]) if (f) taught.add(key(f));
  const fens = new Set<string>(); const skeletons = new Set<string>();
  bank.defend = parts.flatMap((p) => p.defend ?? []).sort(order).flatMap((p) => {
    if (taught.has(key(p.fen)) || fens.has(key(p.fen)) || p.solution[0].length > 4) return [];
    const method = defenceMethod(p.fen, p.line, { perpetual: p.perpetual, threat: p.threat });
    if (!method || !underPressure(p.fen, p.score)) return [];
    // with few pieces left only the king walks and the perpetual checks are kept: the other methods are endgame technique there
    const c = new Chess(p.fen);
    if (pieces(c).filter((x) => x.type !== 'p' && x.type !== 'k').length < 6 && method !== 'perpetual' && method !== 'run') return [];
    const inCheck = c.inCheck(); const m = uci(c, p.solution[0]);
    const how = m.san.includes('+') ? 'check' : m.captured ? 'capture' : m.piece === 'k' ? 'king' : inCheck ? 'block' : 'quiet';
    // one position of a method from each pawn skeleton of a game: consecutive moves of one game would otherwise be asked twice
    const skeleton = `${p.id.split('-')[0]} ${method} ${p.fen.split(' ')[0].replace(/\d/g, (d) => '.'.repeat(+d)).replace(/[^pP/.]/g, '.')}`;
    if (skeletons.has(skeleton)) return [];
    skeletons.add(skeleton); fens.add(key(p.fen));
    return [{ ...p, method, how, themes: [`defend-${method}`], rating: ratingOf(method, m.san, !!m.captured) }];
  });
  const all = parts.flatMap((p) => p.takes ?? []).sort(order).filter((p) => !taught.has(key(p.fen)) && !taught.has(key(p.last.fen)) && !fens.has(key(p.fen)) && (fens.add(key(p.fen)), true));
  // a real decision: the better choice leaves the defender neither lost nor winning easily (within three and a half pawns of level),
  // and the best way to decline is a quiet move or a king move, not the capture of something bigger elsewhere
  const quietDecline = (t: TakeOut) => { const c = new Chess(t.fen); const m = uci(c, t.decline); return !m.captured || m.captured === 'p'; };
  const real = all.filter((t) => Math.max(t.scoreTake, t.scoreDecline) <= 350 && Math.max(t.scoreTake, t.scoreDecline) >= -300 && quietDecline(t));
  const yes = real.filter((t) => t.verdict === 'take'), no = real.filter((t) => t.verdict === 'decline');
  // the two answers in equal numbers; among the captures, those of a sound sacrifice first, so that "take" is not only the answer to a bad sacrifice
  const n = Math.min(yes.length, no.length, TAKES_PER_ANSWER);
  bank.takes = [...[...yes.filter((t) => t.sound), ...yes.filter((t) => !t.sound)].slice(0, n), ...no.slice(0, n)].sort(order);
  writeFileSync(BANK, JSON.stringify(bank));
  const by: Record<string, number> = {}; for (const p of bank.defend) by[p.method!] = (by[p.method!] ?? 0) + 1;
  console.log(`defending positions: ${bank.defend.length}`, by, `\naccept or decline: ${bank.takes.length} (${yes.length} take and ${no.length} decline found; ${yes.filter((t) => t.sound).length} captures of a sound sacrifice)`);
}

if (flag('mine')) mine();
else if (flag('takes')) takes();
else if (flag('merge')) merge();
else console.log('use --mine, --takes or --merge');

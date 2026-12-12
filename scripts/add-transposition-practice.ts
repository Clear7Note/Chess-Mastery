/**
 * Practice questions for the repertoire lesson of the third module of the 2000–2200 stage (b6-m3): the same position
 * by another move order. No engine is used. Everything comes from the Lichess openings list in tests/fixtures/openings
 * (public domain), read by scripts/openings-reference.ts, and from the rules of the game.
 *
 * WHICH OPENING IS THIS NOW? (kind `transpose`). A question is kept when
 *
 *   1. THE POSITION HAS A NAME: a line of the list, TRANS.minPlies (6) to TRANS.maxPlies (12) half-moves long, ends
 *      in a position that the list knows by that line's name, and the name's family (the part before the colon) is
 *      one of the well-known openings in ANSWERS;
 *   2. ANOTHER ORDER REACHES IT: the same moves, each side playing its own in a different order, are legal and end
 *      in the same position: the same board, side to move, castling rights and en passant square;
 *   3. THE OTHER ORDER IS A KNOWN ONE: after every move of it the position lies on some named line of the list;
 *   4. IT STARTED AS SOMETHING ELSE: before the last move, the other order passes through a position that the list
 *      names as an opening of a different family, itself one of the openings in EARLY, and that position is not one
 *      the list's own order passes through: "King's Knight Opening" on the way to the Ruy Lopez is the same road,
 *      not another opening. The deepest such position is the one the question names. Either that earlier family is itself one of the well-known openings in ANSWERS,
 *      or the game began with a different first move from the list's own order: a general name such as "King's Pawn
 *      Game" after the usual first move does not count;
 *   5. neither name contains the word "gambit" after the colon, which keeps rare sidelines out, and neither name
 *      contains the other's family: "Queen's Gambit Declined: Tarrasch Defense" becoming "Tarrasch Defense" is a
 *      change of label, not of opening.
 *
 * One question is kept for each final name: the one whose earlier name is a well-known opening if there is one, then
 * the one in which the earlier name comes latest. At most TRANS.perFamily (8) questions have the same answer: the
 * ones whose final position lies on the most lines of the list, which are the main roads of that opening. The four answers offered are families: the right one, the earlier one (the tempting answer: "it is still
 * that opening"), and the two other families in ANSWERS whose lines share most moves with the order played.
 *
 * What the question checks is a name on a list, not a judgement. Ratings are given by rule (2000 for every
 * question) and were not measured on players.
 *
 *   npx tsx scripts/add-transposition-practice.ts --write    (rebuilds src/content/data/transposition.generated.json)
 *   npx tsx scripts/add-transposition-practice.ts --check    (replays every stored question against the rules)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { Chess } from 'chess.js';
import { loadReference, posKey, sanList } from './openings-reference';

export const TRANS = { minPlies: 6, maxPlies: 12, perFamily: 8, rating: 2000 };
export const TRANS_THEME = 'transposition';
/** families that may be the answer */
export const ANSWERS = ['Sicilian Defense', 'French Defense', 'Caro-Kann Defense', 'Pirc Defense', 'Modern Defense', 'Scandinavian Defense', 'Alekhine Defense', 'Ruy Lopez', 'Italian Game', 'Four Knights Game', 'Scotch Game', 'Russian Game', 'Vienna Game', 'Philidor Defense', 'Bishop\'s Opening',
  'Queen\'s Gambit Declined', 'Queen\'s Gambit Accepted', 'Slav Defense', 'Semi-Slav Defense', 'Tarrasch Defense', 'Catalan Opening', 'Nimzo-Indian Defense', 'Queen\'s Indian Defense', 'Bogo-Indian Defense', 'King\'s Indian Defense', 'Grünfeld Defense', 'Neo-Grünfeld Defense',
  'Benoni Defense', 'Benko Gambit', 'Dutch Defense', 'Old Indian Defense', 'English Opening', 'Réti Opening', 'London System', 'King\'s Indian Attack'];
/** families that the other order may have started as: the answers, and the general names of first moves */
export const EARLY = [...ANSWERS, 'Queen\'s Pawn Game', 'Indian Defense', 'Zukertort Opening', 'King\'s Pawn Game', 'East Indian Defense', 'Horwitz Defense', 'Hungarian Opening', 'Van Geet Opening', 'Nimzo-Larsen Attack', 'Three Knights Opening', 'King\'s Knight Opening', 'Mieses Opening', 'Van\'t Kruijs Opening', 'Rat Defense', 'English Defense', 'Kangaroo Defense'];
export const family = (name: string) => name.split(':')[0].trim();
const sideline = (name: string) => /gambit/i.test(name.split(':').slice(1).join(':'));
/** the two names are labels for one opening */
const sameThing = (early: string, name: string) => early.includes(family(name)) || name.includes(family(early));
const full = (fen: string) => fen.split(' ').slice(0, 4).join(' ');

export interface TransItem {
  id: string; /** the order played, in SAN */ order: string[]; /** how many of its half-moves had been played when the position had the earlier name */ earlyPlies: number; early: string;
  /** the list's name for the final position, its ECO code, and the list's own order */ name: string; eco: string; list: string[];
  /** four families, in alphabetical order, and the right one */ options: string[]; answer: string;
  themes: string[]; rating: number; source: 'generated'; kind: 'transpose';
}
type Found = Omit<TransItem, 'id' | 'options'>;

const OUT = new URL('../src/content/data/transposition.generated.json', import.meta.url).pathname;
interface Row { eco: string; name: string; moves: string[] }
function rows(): Row[] {
  const out: Row[] = [];
  for (const f of ['a', 'b', 'c', 'd', 'e']) for (const row of readFileSync(new URL(`../tests/fixtures/openings/${f}.tsv`, import.meta.url), 'utf8').split('\n').slice(1).filter(Boolean)) {
    const [eco, name, pgn] = row.split('\t'); out.push({ eco, name, moves: sanList(pgn) });
  }
  return out;
}
const endOf = (moves: string[]) => { const c = new Chess(); for (const m of moves) c.move(m); return c.fen(); };

function build(): TransItem[] {
  const ref = loadReference(); const all = rows(); const found: Found[] = [];
  for (const { eco, name, moves } of all) {
    if (moves.length < TRANS.minPlies || moves.length > TRANS.maxPlies || !ANSWERS.includes(family(name)) || sideline(name)) continue;
    const end = endOf(moves);
    if (ref.named.get(posKey(end))?.name !== name) continue;
    const W = moves.filter((_, i) => i % 2 === 0), B = moves.filter((_, i) => i % 2 === 1);
    const road = new Set<string>(); { const r = new Chess(); for (const m of moves) { r.move(m); road.add(posKey(r.fen())); } }
    const dfs = (c: Chess, w: string[], b: string[], order: string[], early: { name: string; at: number } | null) => {
      if (order.length === moves.length) {
        if (full(c.fen()) !== full(end) || !early || order.join(' ') === moves.join(' ')) return;
        if (!ANSWERS.includes(family(early.name)) && order[0] === moves[0]) return;
        found.push({ order, earlyPlies: early.at, early: early.name, name, eco, list: moves, answer: family(name), themes: [TRANS_THEME], rating: TRANS.rating, source: 'generated', kind: 'transpose' });
        return;
      }
      const whiteToMove = order.length % 2 === 0; const mine = whiteToMove ? w : b;
      for (let i = 0; i < mine.length; i++) {
        if (mine.indexOf(mine[i]) !== i) continue;
        const fen = c.fen();
        try { c.move(mine[i]); } catch { continue; }
        const k = posKey(c.fen());
        if (ref.onLine.has(k)) {
          const nm = ref.named.get(k);
          const e2 = nm && !road.has(k) && order.length + 1 < moves.length && family(nm.name) !== family(name) && EARLY.includes(family(nm.name)) && !sideline(nm.name) && !sameThing(nm.name, name) ? { name: nm.name, at: order.length + 1 } : early;
          const rest = [...mine.slice(0, i), ...mine.slice(i + 1)];
          dfs(c, whiteToMove ? rest : w, whiteToMove ? b : rest, [...order, mine[i]], e2);
        }
        c.load(fen);
      }
    };
    dfs(new Chess(), W, B, [], null);
  }
  // one question for each final name: an earlier name that is a well-known opening first, then the latest earlier name, then by the moves
  // how many lines of the list pass through each position
  const through = new Map<string, number>();
  for (const r of all) { const c = new Chess(); for (const m of r.moves) { c.move(m); const k = posKey(c.fen()); through.set(k, (through.get(k) ?? 0) + 1); } }
  const roads = (moves: string[]) => through.get(posKey(endOf(moves))) ?? 0;
  const rank = (f: Found) => (ANSWERS.includes(family(f.early)) ? 100 : 0) + f.earlyPlies;
  const best = new Map<string, Found>();
  for (const f of found) {
    const old = best.get(f.name);
    if (!old || rank(f) > rank(old) || (rank(f) === rank(old) && f.order.join(' ') < old.order.join(' '))) best.set(f.name, f);
  }
  // at most TRANS.perFamily questions with the same answer: the ones on the most lines of the list
  const perFamily = new Map<string, Found[]>();
  for (const f of best.values()) (perFamily.get(f.answer) ?? perFamily.set(f.answer, []).get(f.answer)!).push(f);
  const chosen = [...perFamily.values()].flatMap((fs) => fs.sort((a, b) => roads(b.list) - roads(a.list) || a.order.length - b.order.length || (a.name < b.name ? -1 : 1)).slice(0, TRANS.perFamily));
  // the two other families whose lines share most moves with the order played
  const byFamily = new Map<string, Row[]>();
  for (const r of all) if (ANSWERS.includes(family(r.name))) (byFamily.get(family(r.name)) ?? byFamily.set(family(r.name), []).get(family(r.name))!).push(r);
  const share = (order: string[], r: Row) => { const w = new Set(order.filter((_, i) => i % 2 === 0)), b = new Set(order.filter((_, i) => i % 2 === 1)); return r.moves.filter((m, i) => (i % 2 === 0 ? w : b).has(m)).length - Math.max(0, r.moves.length - order.length) * 0.5; };
  const items: TransItem[] = [];
  for (const f of chosen.sort((a, b) => (a.name + a.order.join(' ') < b.name + b.order.join(' ') ? -1 : 1))) {
    const near = [...byFamily.entries()].filter(([fam]) => fam !== f.answer && fam !== family(f.early))
      .map(([fam, rs]) => ({ fam, s: Math.max(...rs.map((r) => share(f.order, r))) })).sort((a, b) => b.s - a.s || (a.fam < b.fam ? -1 : 1)).slice(0, family(f.early) === f.answer ? 3 : 2).map((x) => x.fam);
    const options = [...new Set([f.answer, family(f.early), ...near])].sort();
    if (options.length !== 4) continue;
    items.push({ id: `tr-${items.length + 1}`, ...f, options });
  }
  return items;
}

/** every rule again, from the stored question alone and the list */
export function checkTrans(it: TransItem): string[] {
  const ref = loadReference(); const errs: string[] = [];
  let end = '', mine = ''; const c = new Chess(); let earlyName: string | undefined;
  try {
    end = endOf(it.list);
    for (let i = 0; i < it.order.length; i++) {
      c.move(it.order[i]);
      if (!ref.onLine.has(posKey(c.fen()))) errs.push(`${it.id}: after move ${i + 1} the position is on no named line`);
      if (i + 1 === it.earlyPlies) earlyName = ref.named.get(posKey(c.fen()))?.name;
      if (i + 1 === it.earlyPlies) { const r = new Chess(); for (const m of it.list) { r.move(m); if (posKey(r.fen()) === posKey(c.fen())) errs.push(`${it.id}: the earlier name belongs to a position on the list's own road`); } }
    }
    mine = c.fen();
  } catch { return [`${it.id}: an illegal move`]; }
  if (full(end) !== full(mine)) errs.push(`${it.id}: the two orders do not reach the same position`);
  if (it.order.join(' ') === it.list.join(' ')) errs.push(`${it.id}: the order played is the list's own`);
  if ([...it.order.filter((_, i) => i % 2 === 0)].sort().join(' ') !== [...it.list.filter((_, i) => i % 2 === 0)].sort().join(' ') || [...it.order.filter((_, i) => i % 2 === 1)].sort().join(' ') !== [...it.list.filter((_, i) => i % 2 === 1)].sort().join(' ')) errs.push(`${it.id}: the two orders are not the same moves`);
  if (ref.named.get(posKey(end))?.name !== it.name) errs.push(`${it.id}: the list does not know the final position by this name`);
  if (earlyName !== it.early) errs.push(`${it.id}: the earlier name is not the list's name for that position`);
  if (it.earlyPlies < 1 || it.earlyPlies >= it.order.length) errs.push(`${it.id}: the earlier name does not come before the end`);
  if (family(it.name) !== it.answer || !ANSWERS.includes(it.answer) || !EARLY.includes(family(it.early)) || family(it.early) === it.answer) errs.push(`${it.id}: wrong families`);
  if (sideline(it.name) || sideline(it.early) || sameThing(it.early, it.name)) errs.push(`${it.id}: a sideline, or two labels for one opening`);
  if (!ANSWERS.includes(family(it.early)) && it.order[0] === it.list[0]) errs.push(`${it.id}: a general name after the usual first move`);
  if (it.order.length < TRANS.minPlies || it.order.length > TRANS.maxPlies) errs.push(`${it.id}: wrong length`);
  if (it.options.length !== 4 || new Set(it.options).size !== 4 || !it.options.includes(it.answer) || !it.options.includes(family(it.early)) || [...it.options].sort().join('|') !== it.options.join('|')) errs.push(`${it.id}: wrong options`);
  if (it.themes[0] !== TRANS_THEME || it.kind !== 'transpose' || it.rating !== TRANS.rating || it.source !== 'generated') errs.push(`${it.id}: wrong labels`);
  return errs;
}

const NOTE = 'Questions for the drill “Which opening is this now?” (b6-m3), built by scripts/add-transposition-practice.ts from the Lichess openings list (public domain) and the rules of the game. In each, a known move order that the list first names as one opening ends in a position that the list knows as another. No engine is used. See that file for the rules.';
const args = process.argv.slice(2);
if (process.argv[1]?.endsWith('add-transposition-practice.ts')) {
  if (args[0] === '--write') {
    const items = build();
    writeFileSync(OUT, JSON.stringify({ note: NOTE, items }, null, 0) + '\n');
    const fams = new Map<string, number>(); for (const it of items) fams.set(it.answer, (fams.get(it.answer) ?? 0) + 1);
    console.log(`${items.length} questions stored; answers: ${[...fams.entries()].sort((a, b) => b[1] - a[1]).map(([f, n]) => `${f} ${n}`).join(', ')}`);
  } else if (args[0] === '--check') {
    const { items } = JSON.parse(readFileSync(OUT, 'utf8')) as { items: TransItem[] };
    const errs = items.flatMap(checkTrans);
    for (const e of errs) console.log('ERROR', e);
    console.log(`${items.length} questions checked, ${errs.length} errors`);
    process.exit(errs.length ? 1 : 0);
  } else console.log('usage: --write | --check');
}

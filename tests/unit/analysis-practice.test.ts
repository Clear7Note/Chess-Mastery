import { describe, expect, it } from 'vitest';
import { INF, checkInferior, equalTrades, theExchange, type InferiorItem } from '../../scripts/add-inferior-practice';
import { RES, checkResist, quietResource, type ResistItem } from '../../scripts/add-resist-practice';
import { ANSWERS, TRANS, checkTrans, family, type TransItem } from '../../scripts/add-transposition-practice';
import { TURN, checkTurn, isCapture, type TurnItem } from '../../scripts/add-turning-practice';
import { Chess } from '../../src/chess/core';
import { BANDS } from '../../src/content/bands';
import { CONCEPT_BY_ID } from '../../src/content/concepts';
import { LESSONS, MODULES } from '../../src/content/index';
import {
  DEEP_SET, FIRST_SET, PREVENT_SET, PUZZLES, RESIST_SET, RESIST_THEME, TRANSPOSE_SET, TRANSPOSE_THEME, TRADES, TURN_SET, TURN_THEME, WORSE_TRADES,
  pickResist, pickTranspose, pickTurn, pickWorseTrades, puzzleById, themeLabel,
} from '../../src/content/practice';
import { CONCEPT_THEMES, bankCovers } from '../../src/learning/recommend';

/** the sizes the sets had when they were first stored, rounded down: a merge that loses positions fails here */
const MIN = { turn: 50, transpose: 200, resist: 50, worse: 24 };
const lessons = LESSONS.filter((l) => l.module === 'b6-m3').sort((a, b) => a.order - b.order);
const stream = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const key = (fen: string) => fen.split(' ').slice(0, 4).join(' ');
const lessonFens = (id: string) => LESSONS.find((l) => l.id === id)!.steps.flatMap((s) => ('fen' in s && s.fen ? [s.fen] : []));

describe('the "find the turning move" set (stage 6)', () => {
  it('every stored stretch passes the rules that need no engine', () => {
    expect(new Set(TURN_SET.map((p) => p.id)).size).toBe(TURN_SET.length);
    expect(TURN_SET.flatMap((p) => checkTurn(p as unknown as TurnItem))).toEqual([]);
    expect(TURN_SET.length).toBeGreaterThanOrEqual(MIN.turn);
  });
  it('one move of the five costs 1.2 pawns or more, the others half a pawn or less, and the count falls by a pawn or more', () => {
    for (const p of TURN_SET) {
      expect(p.moves, p.id).toHaveLength(10);
      expect(p.losses[p.turn], p.id).toBeGreaterThanOrEqual(TURN.minLoss);
      for (const [i, l] of p.losses.entries()) if (i !== p.turn) expect(l, `${p.id} move ${i + 1}`).toBeLessThanOrEqual(TURN.maxOther);
      expect(p.counts[0] - p.counts[5], p.id).toBeGreaterThanOrEqual(TURN.minFall);
      expect(p.counts[0], p.id).toBeGreaterThanOrEqual(TURN.minStart);
      expect(p.counts[0], p.id).toBeLessThanOrEqual(TURN.maxStart);
      // the reply to the costly move does not simply take something
      const c = new Chess(p.fen); for (const u of p.moves.slice(0, 2 * p.turn + 1)) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      expect(isCapture(c.fen(), p.moves[2 * p.turn + 1]), p.id).toBe(false);
    }
  });
  it('the place of the costly move does not give the answer away: no place has more than 30% of the set, and a session is dealt across the places', () => {
    const places = [0, 1, 2, 3, 4].map((k) => TURN_SET.filter((p) => p.turn === k).length);
    for (const n of places) { expect(n).toBeGreaterThanOrEqual(3); expect(n).toBeLessThanOrEqual(Math.floor(TURN.maxShare * TURN_SET.length)); }
    const round = pickTurn({ n: 10, rand: stream(7) });
    expect(round).toHaveLength(10);
    expect(new Set(round.map((p) => p.id)).size).toBe(10);
    for (const k of [0, 1, 2, 3, 4]) expect(round.filter((p) => p.turn === k), `place ${k + 1}`).toHaveLength(2);
    const seen = Object.fromEntries(round.map((p) => [p.id, { seen: 1, ok: 1, last: 0 }]));
    expect(pickTurn({ n: 5, seen, rand: stream(8) }).some((p) => seen[p.id])).toBe(false);
  });
  it('the stretches are new: none starts from a position used in another set of the stage', () => {
    const used = new Set([...PUZZLES, ...DEEP_SET, ...FIRST_SET, ...PREVENT_SET, ...RESIST_SET].map((p) => key(p.fen)));
    for (const p of TURN_SET) expect(used.has(key(p.fen)), p.id).toBe(false);
  });
});

describe('the "which opening is this now?" set (stage 6)', () => {
  it('every stored question passes its rules against the opening list', () => {
    expect(new Set(TRANSPOSE_SET.map((p) => p.id)).size).toBe(TRANSPOSE_SET.length);
    expect(TRANSPOSE_SET.flatMap((p) => checkTrans(p as unknown as TransItem))).toEqual([]);
    expect(TRANSPOSE_SET.length).toBeGreaterThanOrEqual(MIN.transpose);
  });
  it('each question offers four different openings, the answer among them, and its move order reaches the list’s position by another road', () => {
    for (const q of TRANSPOSE_SET) {
      expect(new Set(q.options).size, q.id).toBe(4);
      expect(q.options, q.id).toContain(q.answer);
      expect(q.answer, q.id).toBe(family(q.name));
      expect(ANSWERS, q.id).toContain(q.answer);
      expect(q.options, q.id).toContain(family(q.early));
      expect(q.order.join(' '), q.id).not.toBe(q.list.join(' '));
      const a = new Chess(); for (const m of q.order) a.move(m);
      const b = new Chess(); for (const m of q.list) b.move(m);
      expect(key(a.fen()), q.id).toBe(key(b.fen()));
      expect(q.earlyPlies, q.id).toBeLessThan(q.order.length);
      // the earlier name belongs to a position the list's own order never passes through: another opening, not an earlier point of the same road
      const e = new Chess(); for (const m of q.order.slice(0, q.earlyPlies)) e.move(m);
      const road = new Set<string>(); const r = new Chess(); for (const m of q.list) { r.move(m); road.add(key(r.fen())); }
      expect(road.has(key(e.fen())), q.id).toBe(false);
    }
    for (const f of new Set(TRANSPOSE_SET.map((q) => q.answer))) expect(TRANSPOSE_SET.filter((q) => q.answer === f).length, f).toBeLessThanOrEqual(TRANS.perFamily);
  });
  it('a session asks about different openings', () => {
    const round = pickTranspose({ n: 8, rand: stream(3) });
    expect(round).toHaveLength(8);
    expect(new Set(round.map((q) => q.answer)).size).toBe(8);
  });
});

describe('the worse-position sets (stage 6)', () => {
  it('every "move that keeps you in the game" position passes the rules that need no engine', () => {
    expect(new Set(RESIST_SET.map((p) => p.id)).size).toBe(RESIST_SET.length);
    expect(RESIST_SET.flatMap((p) => checkResist(p as unknown as ResistItem))).toEqual([]);
    expect(RESIST_SET.length).toBeGreaterThanOrEqual(MIN.resist);
    for (const p of RESIST_SET) {
      expect(p.kind, p.id).toBe('defence');
      expect(p.themes, p.id).toEqual([RESIST_THEME]);
      expect(quietResource(p.fen, p.solution[0]), p.id).toBe(true);
      expect(p.score!, p.id).toBeLessThanOrEqual(RES.minWorse);
      expect(p.score!, p.id).toBeGreaterThanOrEqual(RES.maxWorse);
      expect(p.gap!, p.id).toBeGreaterThanOrEqual(RES.minGap);
      expect(new Chess(p.fen).inCheck(), p.id).toBe(false);
      expect(puzzleById(p.id), p.id).toBe(p);
    }
  });
  it('every "exchange or keep?" decision offers exactly one equal exchange, with the mover worse and the two choices clearly apart', () => {
    expect(new Set(WORSE_TRADES.map((p) => p.id)).size).toBe(WORSE_TRADES.length);
    expect(WORSE_TRADES.flatMap((p) => checkInferior(p as unknown as InferiorItem))).toEqual([]);
    expect(WORSE_TRADES.length).toBeGreaterThanOrEqual(MIN.worse);
    for (const t of WORSE_TRADES) {
      expect(equalTrades(t.fen), t.id).toHaveLength(1);
      expect(theExchange(t.fen)!.from + theExchange(t.fen)!.to, t.id).toBe(t.trade);
      expect(Math.max(t.scoreTrade, t.scoreKeep), t.id).toBeLessThanOrEqual(INF.minWorse);
      expect(Math.max(t.scoreTrade, t.scoreKeep), t.id).toBeGreaterThanOrEqual(INF.maxWorse);
      expect(Math.abs(t.scoreTrade - t.scoreKeep), t.id).toBeGreaterThanOrEqual(INF.minTrade);
      expect(t.fen.split(' ')[0].replace(/[^nbrqNBRQ]/g, '').length, t.id).toBeLessThanOrEqual(INF.maxPieces);
    }
    // none of them is a position of the early "trade or keep?" drill
    const early = new Set(TRADES.map((t) => key(t.fen)));
    for (const t of WORSE_TRADES) expect(early.has(key(t.fen)), t.id).toBe(false);
  });
  it('what the lesson says about the exchange decisions is true of the set: keeping is right in most, most movers are behind in material, and both answers occur', () => {
    const keep = WORSE_TRADES.filter((t) => t.verdict === 'keep').length, behind = WORSE_TRADES.filter((t) => t.diff < 0).length;
    expect(keep).toBeGreaterThan(WORSE_TRADES.length / 2);
    expect(behind).toBeGreaterThan(WORSE_TRADES.length / 2);
    expect(WORSE_TRADES.length - keep).toBeGreaterThanOrEqual(4);
    const round = pickWorseTrades({ n: 4, rand: stream(5) });
    expect(round.filter((t) => t.verdict === 'trade')).toHaveLength(2);
    expect(pickResist({ n: 6, rand: stream(6) })).toHaveLength(6);
  });
  it('the four positions of the lesson are in the sets they are said to come from', () => {
    const fens = [...new Set(lessonFens('b6-m3-inferior'))];
    expect(fens).toHaveLength(4);
    const resist = new Set(RESIST_SET.map((p) => key(p.fen))), worse = new Set(WORSE_TRADES.map((p) => key(p.fen)));
    expect(fens.filter((f) => resist.has(key(f)))).toHaveLength(2);
    expect(fens.filter((f) => worse.has(key(f)))).toHaveLength(2);
    // and the stretch of the self-analysis lesson is one of the turning-move stretches, with the bishop's move as the costly one
    const stretch = TURN_SET.find((p) => key(p.fen) === key(lessonFens('b6-m3-self')[0]))!;
    expect(stretch).toBeTruthy();
    expect(stretch.turn).toBe(2);
    expect(stretch.moves[4]).toBe('g4d1');
  });
});

describe('the third module of the 2000–2200 stage: analysis and preparation', () => {
  it('has four chapters, each with its lesson, in order, and the stage is written in full', () => {
    const mod = MODULES.find((m) => m.id === 'b6-m3')!;
    expect(mod.chapters).toHaveLength(4);
    expect(lessons.map((l) => l.id)).toEqual(['b6-m3-model', 'b6-m3-repertoire', 'b6-m3-inferior', 'b6-m3-self']);
    expect(lessons.map((l) => l.id)).toEqual(mod.chapters.map((c) => c.lessonId));
    expect(lessons.map((l) => l.prerequisites)).toEqual([['b6-m2-prevent'], ['b6-m3-model'], ['b6-m3-repertoire'], ['b6-m3-inferior']]);
    for (const [i, c] of mod.chapters.entries()) expect(c.concepts, c.title).toEqual([lessons[i].concepts[0]]);
    expect(BANDS.find((b) => b.id === 6)!.status).toBe('available');
    expect(BANDS.find((b) => b.id === 7)!.status).toBe('available');
    expect(MODULES.filter((m) => m.band === 6).flatMap((m) => m.chapters).every((c) => !!c.lessonId)).toBe(true);
  });
  it('each lesson introduces an idea of the sixth stage and practises on a drill whose note says where its positions come from', () => {
    const want: [string, string, string, RegExp][] = [
      ['b6-m3-model', 'analysis.model-game', TURN_THEME, /game the engine played against itself.*does not tell you why/s],
      ['b6-m3-repertoire', 'opening.repertoire', TRANSPOSE_THEME, /public list of openings.*No engine is involved/s],
      ['b6-m3-inferior', 'practical.inferior', RESIST_THEME, /games the engine played against itself.*does not explain them/s],
      ['b6-m3-self', 'analysis.self', TURN_THEME, /same drill as the first lesson of this module/],
    ];
    for (const [id, concept, theme, note] of want) {
      const l = LESSONS.find((x) => x.id === id)!;
      expect(l.concepts[0]).toBe(concept);
      expect(CONCEPT_BY_ID[concept].band).toBe(6);
      expect(l.practice!.themes).toEqual([theme]);
      expect(CONCEPT_THEMES[concept]).toEqual([theme]);
      expect(bankCovers(concept, theme)).toBe(true);
      expect(bankCovers(concept, 'fork'), id).toBe(false);
      expect(l.practice!.note, id).toMatch(note);
    }
    expect(themeLabel(TURN_THEME)).toBe('Find the turning move');
    expect(themeLabel(TRANSPOSE_THEME)).toBe('Which opening is this now?');
    expect(themeLabel(RESIST_THEME)).toBe('Worse: the move that keeps you in the game');
  });
  it('the model-game lesson follows its published game from a move list, and the repertoire lesson shows book positions only as move lists', () => {
    for (const id of ['b6-m3-model', 'b6-m3-repertoire']) for (const f of lessonFens(id)) expect(f.includes('/'), `${id}: ${f.slice(0, 30)}`).toBe(false);
    expect(lessonFens('b6-m3-repertoire').length).toBeGreaterThanOrEqual(15);
  });
  it('the lessons say what they are: the preparation advice is called a rule of thumb, the stand-in game is named as one, and the engine is not called a tablebase', () => {
    const text = (id: string) => JSON.stringify(LESSONS.find((l) => l.id === id));
    expect(text('b6-m3-self')).toMatch(/rules of thumb.*were not measured/s);
    expect(text('b6-m3-self')).toMatch(/from a game the engine played against itself/);
    expect(text('b6-m3-model')).toMatch(/not a tablebase/);
    expect(text('b6-m3-inferior')).toMatch(/from a game the engine played against itself/);
    expect(text('b6-m3-repertoire')).toMatch(/contains no repertoire/);
  });
});

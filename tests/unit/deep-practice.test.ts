import { describe, expect, it } from 'vitest';
import { DEEP, FIRST, balances, checkFirst, gaveUp, checkItem, notPlain, ratingOf, type DeepItem, type FirstItem } from '../../scripts/add-deep-practice';
import { Chess } from '../../src/chess/core';
import { BANDS } from '../../src/content/bands';
import { CONCEPT_BY_ID } from '../../src/content/concepts';
import { LESSONS, MODULES } from '../../src/content/index';
import { DEEP_SET, DEEP_THEME, FIRST_SET, FIRST_THEME, PUZZLES, pickDeep, pickFirst, puzzleById, themeLabel } from '../../src/content/practice';
import { CONCEPT_THEMES, bankCovers } from '../../src/learning/recommend';

/** the sizes the two sets had when they were first stored, rounded down: a merge that loses positions fails here */
const MIN_DEEP = 55, MIN_FIRST = 60;
const lessons = LESSONS.filter((l) => l.module === 'b6-m1').sort((a, b) => a.order - b.order);
/** a repeatable stream of numbers, so that a failing pick can be reproduced */
const stream = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const key = (fen: string) => fen.split(' ').slice(0, 4).join(' ');

describe('the deep calculation set (stage 6)', () => {
  it('every stored position passes the rules that need no engine', () => {
    expect(new Set(DEEP_SET.map((p) => p.id)).size).toBe(DEEP_SET.length);
    expect(DEEP_SET.flatMap((p) => checkItem(p as unknown as DeepItem))).toEqual([]);
    expect(DEEP_SET.length).toBeGreaterThanOrEqual(MIN_DEEP);
  });
  it('every line has three moves of the mover or more, one move stands out by 1.5 pawns, and the mover is not ahead in material before the third move', () => {
    for (const p of DEEP_SET) {
      expect(p.solution.length % 2, p.id).toBe(1);
      expect(p.solution.length, p.id).toBeGreaterThanOrEqual(DEEP.minSolverMoves * 2 - 1);
      expect(p.score!, p.id).toBeGreaterThanOrEqual(DEEP.minBest);
      expect(p.gap!, p.id).toBeGreaterThanOrEqual(DEEP.minGap);
      const bal = balances(p.fen, p.solution);
      expect(bal[0], p.id).toBeLessThanOrEqual(0);
      expect(bal[1], p.id).toBeLessThanOrEqual(0);
      expect(p.sacrifice, p.id).toBe(gaveUp(p.fen, p.solution));
      expect(notPlain(p as unknown as DeepItem), p.id).toBe(true);
      expect(p.rating, p.id).toBe(ratingOf(p as unknown as DeepItem));
      expect(p.rating, p.id).toBeGreaterThanOrEqual(2050);
      expect(p.rating, p.id).toBeLessThanOrEqual(2175);
    }
  });
  it('material given up is counted after the mover’s second move, so an exchange the opponent’s capture begins is not a sacrifice', () => {
    // rook to e4, rook takes rook, knight takes rook: behind after the reply, level after the second move
    expect(gaveUp('2Q2bk1/4R1p1/2p5/p6p/Pq3r1P/1P3PNK/6P1/8 w - - 3 41', ['e7e4', 'f4e4', 'g3e4', 'b4b3', 'c8c6'])).toBe(false);
    // knight takes pawn, bishop takes bishop, queen checks: a bishop for a pawn after the second move
    expect(gaveUp('r1bqk2r/p3bppp/2p5/3p2B1/3N2n1/2N5/PPPQ1P1P/R3K2R w KQkq - 0 12', ['d4c6', 'e7g5', 'd2e2'])).toBe(true);
  });
  it('no position lies on the line of another, none is in the older bank, and no game gives more than three', () => {
    const later = new Set<string>();
    for (const p of DEEP_SET) { const c = new Chess(p.fen); for (let i = 0; i < p.solution.length - 1; i++) { const u = p.solution[i]; c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); if (i % 2 === 1) later.add(key(c.fen())); } }
    for (const p of DEEP_SET) expect(later.has(key(p.fen)), p.id).toBe(false);
    const old = new Set(PUZZLES.map((p) => key(p.fen)));
    for (const p of [...DEEP_SET, ...FIRST_SET]) expect(old.has(key(p.fen)), p.id).toBe(false);
    const perGame: Record<string, number> = {};
    for (const p of DEEP_SET as unknown as DeepItem[]) if (p.game) perGame[p.game] = (perGame[p.game] ?? 0) + 1;
    expect(Math.max(0, ...Object.values(perGame))).toBeLessThanOrEqual(DEEP.perGame);
  });
  it('a round does not repeat a position and respects what is excluded', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const picked = pickDeep({ n: 6, rand: stream(seed) });
      expect(picked).toHaveLength(6);
      expect(new Set(picked.map((p) => p.id)).size).toBe(6);
      const again = pickDeep({ n: 6, exclude: new Set(picked.map((p) => p.id)), rand: stream(seed) });
      for (const p of again) expect(picked.some((x) => x.id === p.id), p.id).toBe(false);
    }
  });
});

describe('the "which move first?" set (stage 6)', () => {
  it('every stored position passes the rules that need no engine', () => {
    expect(new Set(FIRST_SET.map((p) => p.id)).size).toBe(FIRST_SET.length);
    expect(FIRST_SET.flatMap((p) => checkFirst(p as unknown as FirstItem))).toEqual([]);
    expect(FIRST_SET.length).toBeGreaterThanOrEqual(MIN_FIRST);
  });
  it('both moves are quiet, the second is the mover’s next move in the engine’s line, and played at once it is 0.7 to 3 pawns worse', () => {
    for (const p of FIRST_SET) {
      const quiet = (u: string) => { const m = new Chess(p.fen).moves({ verbose: true }).find((x) => x.from + x.to + (x.promotion ?? '') === u); return !!m && !m.captured && !m.san.includes('+') && !m.san.includes('#'); };
      expect(p.solution, p.id).toHaveLength(1);
      expect(quiet(p.solution[0]), p.id).toBe(true);
      expect(quiet(p.alt!), p.id).toBe(true);
      expect(p.line![2], p.id).toBe(p.alt);
      expect(p.gap!, p.id).toBeGreaterThanOrEqual(FIRST.minGap);
      expect(p.gap!, p.id).toBeLessThanOrEqual(FIRST.maxGap);
      // the wrong order is not punished by a capture
      const c = new Chess(p.fen); const u = p.alt!; c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      const r = p.altLine![0]; expect(c.moves({ verbose: true }).find((x) => x.from + x.to + (x.promotion ?? '') === r)?.captured, p.id).toBeUndefined();
    }
  });
  it('no game gives more than two positions, and those are at least eight half-moves apart', () => {
    const byGame: Record<string, number[]> = {};
    for (const p of FIRST_SET as unknown as FirstItem[]) { expect(p.game, p.id).toBeTruthy(); (byGame[p.game!] ??= []).push(p.plies); }
    for (const [g, plies] of Object.entries(byGame)) {
      expect(plies.length, g).toBeLessThanOrEqual(FIRST.perGame);
      if (plies.length === 2) expect(Math.abs(plies[0] - plies[1]), g).toBeGreaterThanOrEqual(FIRST.apart);
    }
  });
  it('a round does not repeat a position', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const picked = pickFirst({ n: 8, rand: stream(seed) });
      expect(picked).toHaveLength(8);
      expect(new Set(picked.map((p) => p.id)).size).toBe(8);
    }
  });
});

describe('the first module of the 2000–2200 stage: calculation at depth', () => {
  it('has two chapters, each with its lesson, in order, and the stage is marked as partly written', () => {
    const mod = MODULES.find((m) => m.id === 'b6-m1')!;
    expect(mod.chapters).toHaveLength(2);
    expect(lessons.map((l) => l.id)).toEqual(['b6-m1-deep', 'b6-m1-first']);
    expect(lessons.map((l) => l.id)).toEqual(mod.chapters.map((c) => c.lessonId));
    expect(lessons[0].prerequisites).toEqual(['b5-m3-clock']);
    expect(lessons[1].prerequisites).toEqual(['b6-m1-deep']);
    for (const [i, c] of mod.chapters.entries()) expect(c.concepts, c.title).toEqual([lessons[i].concepts[0]]);
    expect(BANDS.find((b) => b.id === 6)!.status).toBe('partial');
    expect(BANDS.find((b) => b.id === 7)!.status).toBe('outlined');
    expect(MODULES.filter((m) => m.band === 6).map((m) => m.id)).toEqual(['b6-m1', 'b6-m2', 'b6-m3']);
    for (const m of MODULES.filter((x) => x.band === 6 && x.id !== 'b6-m1')) expect(m.chapters.every((c) => !c.lessonId), m.id).toBe(true);
    expect(MODULES.filter((m) => m.band === 6).flatMap((m) => m.chapters)).toHaveLength(9);
  });
  it('each lesson introduces an idea of the sixth stage and practises it on its own set', () => {
    const want: [string, string, string][] = [['b6-m1-deep', 'calc.deep', DEEP_THEME], ['b6-m1-first', 'planning.move-order', FIRST_THEME]];
    for (const [id, concept, theme] of want) {
      const l = LESSONS.find((x) => x.id === id)!;
      expect(l.concepts[0]).toBe(concept);
      expect(CONCEPT_BY_ID[concept].band).toBe(6);
      expect(l.practice!.themes).toEqual([theme]);
      expect(CONCEPT_THEMES[concept]).toEqual([theme]);
      expect(bankCovers(concept, theme)).toBe(true);
    }
    expect(themeLabel(DEEP_THEME)).toBe('See it to the end');
    expect(themeLabel(FIRST_THEME)).toBe('Which move first?');
  });
  it('the positions of the two lessons are in the sets they are said to come from, or the lesson says otherwise', () => {
    const fens = (id: string) => LESSONS.find((l) => l.id === id)!.steps.map((s) => ('fen' in s ? s.fen : undefined)).filter((f): f is string => !!f && f.includes('/'));
    const deep = new Set(DEEP_SET.map((p) => key(p.fen)));
    for (const f of new Set(fens('b6-m1-deep'))) expect(deep.has(key(f)), f).toBe(true);
    for (const p of DEEP_SET) expect(puzzleById(p.id)?.id).toBe(p.id);
    for (const p of FIRST_SET) expect(puzzleById(p.id)?.id).toBe(p.id);
  });
});

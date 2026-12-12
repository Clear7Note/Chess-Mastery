import { describe, expect, it } from 'vitest';
import { Chess } from '../../src/chess/core';
import { BANDS } from '../../src/content/bands';
import { resolveStart } from '../../src/content/compile';
import { CONCEPT_BY_ID } from '../../src/content/concepts';
import { ENDGAME_EXERCISES, endgameOfTheme } from '../../src/content/endgames';
import { LESSONS, MODULES } from '../../src/content/index';
import { CLOCK, CLOCK_BUDGET, CLOCK_THEME, CRIT, pickClock, puzzleById, themeLabel } from '../../src/content/practice';
import { CONCEPT_THEMES, bankCovers } from '../../src/learning/recommend';

const lessons = LESSONS.filter((l) => l.module === 'b5-m3').sort((a, b) => a.order - b.order);
/** a repeatable stream of numbers, so that a failing pick can be reproduced */
const stream = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const START = new Chess().fen();
/** the placement, side to move and castling rights of a position: what makes two positions the same on the board */
const board = (fen: string) => fen.split(' ').slice(0, 3).join(' ');

describe('the preparation and technique module (stage 5, module 3)', () => {
  it('has four chapters, each with its lesson, in order, and the fifth stage is now fully written', () => {
    const mod = MODULES.find((m) => m.id === 'b5-m3')!;
    expect(mod.chapters).toHaveLength(4);
    expect(lessons.map((l) => l.id)).toEqual(['b5-m3-preparation', 'b5-m3-rook-pawn', 'b5-m3-rook-minor', 'b5-m3-clock']);
    expect(lessons.map((l) => l.id)).toEqual(mod.chapters.map((c) => c.lessonId));
    expect(lessons.map((l) => l.order)).toEqual([1, 2, 3, 4]);
    expect(lessons[0].prerequisites).toEqual(['b5-m2-small-edge']);
    for (let i = 1; i < lessons.length; i++) expect(lessons[i].prerequisites, lessons[i].id).toEqual([lessons[i - 1].id]);
    for (const [i, c] of mod.chapters.entries()) expect(c.concepts, c.title).toEqual([lessons[i].concepts[0]]);
    for (const m of MODULES.filter((x) => x.band === 5)) expect(m.chapters.every((c) => !!c.lessonId), m.id).toBe(true);
    expect(BANDS.find((b) => b.id === 5)!.status).toBe('available');
    expect(BANDS.find((b) => b.id === 6)!.status).toBe('outlined');
    expect(LESSONS.filter((l) => l.band === 5)).toHaveLength(17);
  });
  it('every idea of the module is of the fifth stage and has practice that counts towards it', () => {
    for (const l of lessons) {
      const c = CONCEPT_BY_ID[l.concepts[0]];
      expect(c, l.id).toBeTruthy();
      expect(c.band, l.id).toBe(5);
      expect(l.practice, l.id).toBeTruthy();
      expect(bankCovers(l.concepts[0], l.practice!.themes), `${l.id}: ${l.practice!.themes}`).toBe(true);
      expect(l.steps[l.steps.length - 1].kind, l.id).toBe('review');
    }
    expect(CONCEPT_THEMES['practical.clock']).toEqual([CLOCK_THEME]);
    expect(CONCEPT_THEMES['opening.preparation']).toEqual(['plan-iqp']);
  });
  it('the two openings of the preparation lesson reach the same position, piece for piece', () => {
    const seqs = LESSONS.find((l) => l.id === 'b5-m3-preparation')!.steps.filter((s) => s.kind === 'sequence').slice(0, 2);
    expect(seqs).toHaveLength(2);
    const ends = seqs.map((s) => {
      if (s.kind !== 'sequence') throw new Error('not a sequence');
      const start = resolveStart(s.fen, START);
      expect(start.error).toBeUndefined();
      const c = new Chess(start.fen);
      for (const m of s.moves) expect(c.move(m.san), m.san).toBeTruthy();
      return c.fen();
    });
    expect(board(ends[0])).toBe(board(ends[1]));
    expect(board(ends[0])).toBe('r1bq1rk1/pp2bppp/2n1p3/3n4/3P4/2NB1N2/PP3PPP/R1BQ1RK1 w -');
    // one begins with the king's pawn and the other with the queen's pawn
    expect(seqs.map((s) => (s.fen ?? '') + ' ' + (s.kind === 'sequence' ? s.moves[0]?.san : '')).map((t) => /1\.e4|^ e4/.test(t))).toEqual([true, false]);
  });
  it('the two endings of the module are played out against the engine in the fifth stage of the Endgame Academy', () => {
    for (const id of ['rook-v-pawn', 'rook-v-minor']) {
      const e = ENDGAME_EXERCISES.find((x) => x.id === id)!;
      expect(e, id).toBeTruthy();
      expect(e.band, id).toBe(5);
      const starts = e.starts ?? [];
      expect(starts.length, id).toBe(6);
      expect(new Set(starts.map((s) => s.fen)).size, id).toBe(6);
      for (const s of starts) { expect(() => new Chess(s.fen), s.fen).not.toThrow(); expect(new Chess(s.fen).turn(), s.fen).toBe(s.you ?? e.you); }
      expect(endgameOfTheme(`endgame-drill:${id}`)?.id).toBe(id);
      expect(lessons.some((l) => l.practice!.themes.includes(`endgame-drill:${id}`)), id).toBe(true);
    }
    expect(ENDGAME_EXERCISES.filter((e) => e.band === 5).map((e) => e.id)).toEqual(['rook-v-pawn', 'rook-v-minor']);
    // both kinds of result are asked for in each set
    for (const id of ['rook-v-pawn', 'rook-v-minor']) expect(new Set((ENDGAME_EXERCISES.find((x) => x.id === id)!.starts ?? []).map((s) => s.goal)).size, id).toBe(2);
  });
});

describe('the clock drill', () => {
  it('is the set "one move, or several?" with a clock: half routine, half critical', () => {
    expect(CLOCK).toHaveLength(CRIT.length);
    expect(CLOCK).toHaveLength(108);
    expect(CLOCK.filter((p) => p.flat)).toHaveLength(54);
    expect(new Set(CLOCK.map((p) => p.id)).size).toBe(CLOCK.length);
    for (const p of CLOCK) {
      expect(p.kind, p.id).toBe('clock'); expect(p.source, p.id).toBe('generated'); expect(p.themes, p.id).toEqual([CLOCK_THEME]);
      expect(puzzleById(p.id)?.id, p.id).toBe(p.id);
      expect(CRIT.some((c) => `ck-${c.id}` === p.id && c.fen === p.fen), p.id).toBe(true);
    }
    expect(themeLabel(CLOCK_THEME)).toBe('Where the clock goes');
    expect(CLOCK_BUDGET.routine).toBeGreaterThan(CLOCK_BUDGET.critical);
  });
  it('in a routine position at least four moves count, all legal and within 0.3 of a pawn, and the engine’s first choice is one of them', () => {
    for (const p of CLOCK.filter((x) => x.flat)) {
      expect(p.okMoves!.length, p.id).toBeGreaterThanOrEqual(4);
      expect(p.okMoves, p.id).toContain(p.solution[0]);
      expect(p.spread!, p.id).toBeLessThanOrEqual(30);
      const legal = new Set(new Chess(p.fen).moves({ verbose: true }).map((m) => m.from + m.to + (m.promotion ?? '')));
      for (const m of p.okMoves!) expect(legal.has(m), `${p.id} ${m}`).toBe(true);
      expect(p.alt, p.id).toBeUndefined();
    }
  });
  it('in a critical position one move counts, and the next best is 1.2 pawns or more behind', () => {
    for (const p of CLOCK.filter((x) => !x.flat)) {
      expect(p.okMoves, p.id).toBeUndefined();
      expect(p.gap!, p.id).toBeGreaterThanOrEqual(120);
      const legal = new Set(new Chess(p.fen).moves({ verbose: true }).map((m) => m.from + m.to + (m.promotion ?? '')));
      expect(legal.has(p.solution[0]), p.id).toBe(true);
      expect(legal.has(p.alt!), `${p.id} ${p.alt}`).toBe(true);
      expect(p.alt, p.id).not.toBe(p.solution[0]);
    }
  });
  it('a session has as many routine positions as critical ones, never repeats, and respects what is excluded', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const picked = pickClock({ n: 8, rand: stream(seed) });
      expect(picked).toHaveLength(8);
      expect(picked.filter((p) => p.flat), `seed ${seed}`).toHaveLength(4);
      expect(new Set(picked.map((p) => p.id)).size, `seed ${seed}`).toBe(8);
      const again = pickClock({ n: 2, exclude: new Set(picked.map((p) => p.id)), rand: stream(seed) });
      expect(again.filter((p) => p.flat), `seed ${seed}`).toHaveLength(1);
      for (const p of again) expect(picked.some((x) => x.id === p.id), p.id).toBe(false);
    }
  });
});

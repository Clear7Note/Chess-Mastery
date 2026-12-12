import { describe, expect, it } from 'vitest';
import { COMMON, PREVENT, checkPrevent, handOver, winsNothing, type PreventItem } from '../../scripts/add-prevent-practice';
import { Chess } from '../../src/chess/core';
import { BANDS } from '../../src/content/bands';
import { CONCEPT_BY_ID } from '../../src/content/concepts';
import { LESSONS, MODULES } from '../../src/content/index';
import { DEEP_SET, FIRST_SET, PREVENT_SET, PREVENT_THEME, PUZZLES, pickPrevent, puzzleById, themeLabel } from '../../src/content/practice';
import { CONCEPT_THEMES, bankCovers } from '../../src/learning/recommend';

/** the size the set had when it was first stored, rounded down: a merge that loses positions fails here */
const MIN_PREVENT = 60;
const lessons = LESSONS.filter((l) => l.module === 'b6-m2').sort((a, b) => a.order - b.order);
const stream = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const key = (fen: string) => fen.split(' ').slice(0, 4).join(' ');
const quiet = (fen: string, u: string) => { const m = new Chess(fen).moves({ verbose: true }).find((x) => x.from + x.to + (x.promotion ?? '') === u); return !!m && !m.captured && !m.san.includes('+') && !m.san.includes('#'); };

describe('the "stop his plan" set (stage 6)', () => {
  it('every stored position passes the rules that need no engine', () => {
    expect(new Set(PREVENT_SET.map((p) => p.id)).size).toBe(PREVENT_SET.length);
    expect(PREVENT_SET.flatMap((p) => checkPrevent(p as unknown as PreventItem))).toEqual([]);
    expect(PREVENT_SET.length).toBeGreaterThanOrEqual(MIN_PREVENT);
  });
  it('the opponent’s move is quiet, worth a pawn or more and wins nothing; the answer is quiet and half a pawn ahead of the second choice', () => {
    for (const p of PREVENT_SET) {
      const passed = handOver(p.fen)!;
      expect(passed, p.id).toBeTruthy();
      expect(new Chess(passed).turn(), p.id).not.toBe(new Chess(p.fen).turn());
      expect(quiet(passed, p.want!), p.id).toBe(true);
      expect(p.wantLine![0], p.id).toBe(p.want);
      expect(p.wantGain!, p.id).toBeGreaterThanOrEqual(PREVENT.minWant);
      expect(winsNothing(passed, p.wantLine!), p.id).toBe(true);
      expect(p.solution, p.id).toHaveLength(1);
      expect(quiet(p.fen, p.solution[0]), p.id).toBe(true);
      expect(p.gap!, p.id).toBeGreaterThanOrEqual(PREVENT.minGap);
      expect(p.score!, p.id).toBeGreaterThanOrEqual(PREVENT.minScore);
      expect(p.score!, p.id).toBeLessThanOrEqual(PREVENT.maxScore);
      expect(p.rating, p.id).toBe(2050);
    }
  });
  it('after the answer the opponent’s move is impossible or costs him 0.7 of a pawn, he does not play it in the engine’s line, and after the second choice he does', () => {
    for (const p of PREVENT_SET) {
      const c = new Chess(p.fen); const u = p.solution[0]; c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      const legal = c.moves({ verbose: true }).some((x) => x.from + x.to + (x.promotion ?? '') === p.want);
      expect(p.gone, p.id).toBe(!legal);
      if (!p.gone) expect(p.drop!, p.id).toBeGreaterThanOrEqual(PREVENT.minDrop);
      expect(p.line!.filter((_, i) => i % 2 === 1), p.id).not.toContain(p.want);
      expect(p.altLine![0], p.id).toBe(p.want);
      expect(p.alt, p.id).not.toBe(p.solution[0]);
    }
  });
  it('a position handed to the opponent keeps every piece where it is', () => {
    const fen = 'r2q1rk1/1b3ppp/p2p1b2/2nNp3/1R2P3/2P5/1PN2PPP/3QKB1R w K - 3 17';
    const passed = handOver(fen)!;
    expect(passed.split(' ')[0]).toBe(fen.split(' ')[0]);
    expect(passed.split(' ')[1]).toBe('b');
    expect(passed.split(' ')[3]).toBe('-');
  });
  it('no position is in an older set, no game gives more than two, and those are at least eight half-moves apart', () => {
    const old = new Set([...PUZZLES, ...DEEP_SET, ...FIRST_SET].map((p) => key(p.fen)));
    for (const p of PREVENT_SET) expect(old.has(key(p.fen)), p.id).toBe(false);
    expect(new Set(PREVENT_SET.map((p) => key(p.fen))).size).toBe(PREVENT_SET.length);
    const byGame: Record<string, number[]> = {};
    for (const p of PREVENT_SET as unknown as PreventItem[]) { expect(p.game, p.id).toBeTruthy(); (byGame[p.game!] ??= []).push(p.plies); }
    for (const [g, plies] of Object.entries(byGame)) {
      expect(plies.length, g).toBeLessThanOrEqual(COMMON.perGame);
      if (plies.length === 2) expect(Math.abs(plies[0] - plies[1]), g).toBeGreaterThanOrEqual(COMMON.apart);
    }
  });
  it('a round does not repeat a position and respects what is excluded', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const picked = pickPrevent({ n: 8, rand: stream(seed) });
      expect(picked).toHaveLength(8);
      expect(new Set(picked.map((p) => p.id)).size).toBe(8);
      const again = pickPrevent({ n: 8, exclude: new Set(picked.map((p) => p.id)), rand: stream(seed) });
      for (const p of again) expect(picked.some((x) => x.id === p.id), p.id).toBe(false);
    }
    for (const p of PREVENT_SET) expect(puzzleById(p.id)?.id).toBe(p.id);
  });
});

describe('the second module of the 2000–2200 stage: imbalance and transformation', () => {
  it('has three chapters, each with its lesson, in order, and the stage is still marked as partly written', () => {
    const mod = MODULES.find((m) => m.id === 'b6-m2')!;
    expect(mod.chapters).toHaveLength(3);
    expect(lessons.map((l) => l.id)).toEqual(['b6-m2-imbalance', 'b6-m2-exchange', 'b6-m2-prevent']);
    expect(lessons.map((l) => l.id)).toEqual(mod.chapters.map((c) => c.lessonId));
    expect(lessons[0].prerequisites).toEqual(['b6-m1-first']);
    expect(lessons[1].prerequisites).toEqual(['b6-m2-imbalance']);
    expect(lessons[2].prerequisites).toEqual(['b6-m2-exchange']);
    for (const [i, c] of mod.chapters.entries()) expect(c.concepts, c.title).toEqual([lessons[i].concepts[0]]);
    expect(BANDS.find((b) => b.id === 6)!.status).toBe('partial');
    expect(MODULES.find((m) => m.id === 'b6-m3')!.chapters.every((c) => !c.lessonId)).toBe(true);
  });
  it('each lesson introduces an idea of the sixth stage; the third has its own set, and the first two practise on the sacrifice drills of the fourth stage and say so', () => {
    const want: [string, string, string][] = [['b6-m2-imbalance', 'imbalance.wings', 'psac-pawn'], ['b6-m2-exchange', 'sacrifice.strategic-exchange', 'psac-exchange'], ['b6-m2-prevent', 'planning.prevent-plan', PREVENT_THEME]];
    for (const [id, concept, theme] of want) {
      const l = LESSONS.find((x) => x.id === id)!;
      expect(l.concepts[0]).toBe(concept);
      expect(CONCEPT_BY_ID[concept].band).toBe(6);
      expect(l.practice!.themes).toEqual([theme]);
      expect(CONCEPT_THEMES[concept]).toEqual([theme]);
      expect(bankCovers(concept, theme)).toBe(true);
      expect(bankCovers(concept, 'fork'), id).toBe(false);
    }
    for (const id of ['b6-m2-imbalance', 'b6-m2-exchange']) expect(LESSONS.find((x) => x.id === id)!.practice!.note, id).toMatch(/fourth stage.*No new positions were found for this lesson/s);
    expect(LESSONS.find((x) => x.id === 'b6-m2-prevent')!.practice!.note).toMatch(/games the engine played against itself/);
    expect(themeLabel(PREVENT_THEME)).toBe('Stop his plan');
    // the older ideas keep their drills
    expect(CONCEPT_THEMES['sacrifice.pawn-activity']).toEqual(['psac-pawn']);
    expect(CONCEPT_THEMES['sacrifice.exchange']).toEqual(['psac-exchange']);
  });
  it('each lesson follows one published game from a move list, never from a diagram', () => {
    for (const l of lessons) for (const s of l.steps) if ('fen' in s && s.fen) expect(s.fen.includes('/'), `${l.id}: ${s.fen.slice(0, 30)}`).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import { FROM_MOVE, ORDER, RETAKE, SWAP, TENSION, THEME, checkItem, type ExpertItem } from '../../scripts/add-expert-practice';
import { Chess } from '../../src/chess/core';
import { BANDS } from '../../src/content/bands';
import { CONCEPT_BY_ID } from '../../src/content/concepts';
import { LESSONS, MODULES } from '../../src/content/index';
import { DEFEND, DEFENCE, EXPERT, EXPERT_BLURB, EXPERT_DRILLS, EXPERT_LABEL, RESOURCE_DEFICIT, RESOURCE_FLOOR, expertPool, expertPoolSize, expertSides, isExpertDrill, moverBalance, pickExpert, puzzleById, themeLabel, type ExpertDrill } from '../../src/content/practice';
import { CONCEPT_THEMES, bankCovers } from '../../src/learning/recommend';

const lessons = LESSONS.filter((l) => l.module === 'b5-m2').sort((a, b) => a.order - b.order);
/** a repeatable stream of numbers, so that a failing pick can be reproduced */
const stream = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };

describe('the expert calculation and defence practice set', () => {
  it('every stored position passes the rules of its drill', () => {
    expect(new Set(EXPERT.map((p) => p.id)).size).toBe(EXPERT.length);
    const errs = EXPERT.flatMap((p) => checkItem(p as unknown as ExpertItem));
    expect(errs).toEqual([]);
    for (const p of EXPERT) {
      expect(p.kind, p.id).toBe('expert'); expect(p.source, p.id).toBe('generated');
      expect(p.sub, p.id).toBeDefined();
      expect(p.themes, p.id).toEqual([THEME[p.sub!]]);
      expect(+p.fen.split(' ')[5], p.id).toBeGreaterThanOrEqual(FROM_MOVE);
      expect(p.solution.length, p.id).toBe(p.sub === 'order' ? 3 : 1);
      expect(puzzleById(p.id), p.id).toBe(p);
    }
  });
  it('the thresholds are the ones the app states', () => {
    expect(ORDER).toEqual({ minRating: 1400, minBest: 250, maxOther: 80, minGap: 250 });
    expect(RETAKE.minGap).toBe(80); expect(RETAKE.maxGap).toBe(350);
    expect(TENSION.minGap).toBe(70); expect(SWAP.minGap).toBe(70);
    expect([SWAP.minBest, SWAP.maxBest]).toEqual([50, 190]);
    for (const t of ['expert-retake', 'expert-tension', 'expert-swap'] as const) expect(EXPERT_BLURB[t], t).toMatch(/0\.[78] of a pawn|a little better/);
  });
  it('the two moves of an order position are the same two moves: the other order starts with the third move of the solution', () => {
    for (const p of expertPool('expert-order')) {
      expect(p.alt, p.id).toBe(p.solution[2]);
      const c = new Chess(p.fen);
      expect(c.moves({ verbose: true }).some((m) => m.from + m.to + (m.promotion ?? '') === p.alt), p.id).toBe(true);
      expect(p.score!, p.id).toBeGreaterThanOrEqual(ORDER.minBest); expect(p.altScore!, p.id).toBeLessThanOrEqual(ORDER.maxOther);
    }
  });
  it('"lost anyway" is the bank’s defending positions with the defender two points or more behind', () => {
    const pool = expertPool('expert-resource');
    expect(pool.length).toBeGreaterThanOrEqual(100);
    for (const p of pool) {
      expect(moverBalance(p.fen), p.id).toBeLessThanOrEqual(-RESOURCE_DEFICIT);
      expect(p.score ?? 0, p.id).toBeGreaterThanOrEqual(RESOURCE_FLOOR);
      expect(p.kind, p.id).toBe('defence');
      expect(DEFEND.includes(p) || DEFENCE.includes(p), p.id).toBe(true);
      expect(puzzleById(p.id), p.id).toBe(p);
    }
    expect(new Set(pool.map((p) => p.id)).size).toBe(pool.length);
  });
  it('each drill has a name, a description and enough positions; a session never repeats one', () => {
    for (const t of EXPERT_DRILLS) {
      expect(isExpertDrill(t)).toBe(true);
      expect(EXPERT_LABEL[t].length, t).toBeGreaterThan(10); expect(EXPERT_BLURB[t].length, t).toBeGreaterThan(60);
      expect(themeLabel(t)).toBe(EXPERT_LABEL[t]);
      expect(expertPoolSize(t), t).toBeGreaterThanOrEqual(12);
      for (const seed of [1, 2, 3]) {
        const picked = pickExpert(t, { n: 6, rand: stream(seed) });
        expect(picked, t).toHaveLength(6);
        expect(new Set(picked.map((p) => p.id)).size, t).toBe(6);
        for (const p of picked) expect(expertPool(t), p.id).toContain(p);
      }
    }
    expect(isExpertDrill('fork')).toBe(false);
  });
  it('a drill with two answers gives both in a session, so that leaving things alone is not a safe guess', () => {
    for (const t of ['expert-tension', 'expert-swap'] as const) {
      const sides = expertSides(t)!;
      expect(sides[0].length, t).toBeGreaterThanOrEqual(12); expect(sides[1].length, t).toBeGreaterThanOrEqual(6);
      expect(sides[0].length + sides[1].length, t).toBe(expertPoolSize(t));
      for (const seed of [1, 2, 3]) {
        const picked = pickExpert(t, { n: 6, rand: stream(seed) });
        expect(picked.filter((p) => sides[1].includes(p)), `${t} seed ${seed}`).toHaveLength(3);
      }
    }
    expect(expertSides('expert-retake')).toBeNull();
  });
});

describe('the expert calculation and defence module (stage 5, module 2)', () => {
  it('has five chapters, each with its lesson, in order', () => {
    const mod = MODULES.find((m) => m.id === 'b5-m2')!;
    expect(mod.chapters).toHaveLength(5);
    expect(lessons.map((l) => l.id)).toEqual(mod.chapters.map((c) => c.lessonId));
    expect(lessons.map((l) => l.order)).toEqual([1, 2, 3, 4, 5]);
    expect(BANDS.find((b) => b.id === 5)!.status).toBe('partial');
    expect(MODULES.find((m) => m.id === 'b5-m3')!.chapters.every((c) => !c.lessonId)).toBe(true);
    expect(lessons[0].prerequisites).toEqual(['b5-m1-long-attack']);
    for (let i = 1; i < lessons.length; i++) expect(lessons[i].prerequisites, lessons[i].id).toEqual([lessons[i - 1].id]);
    for (const [i, c] of mod.chapters.entries()) expect(c.concepts, c.title).toEqual([lessons[i].concepts[0]]);
  });
  it('every lesson introduces one idea of the stage and has its own drill', () => {
    const drills: string[] = [];
    for (const l of lessons) {
      expect(l.band, l.id).toBe(5);
      const concept = CONCEPT_BY_ID[l.concepts[0]];
      expect(concept, l.id).toBeDefined(); expect(concept.band, l.id).toBe(5);
      for (const c of l.concepts) expect(CONCEPT_BY_ID[c], `${l.id}: ${c}`).toBeDefined();
      expect(l.practice, l.id).toBeDefined();
      expect(l.practice!.themes, l.id).toHaveLength(1);
      const t = l.practice!.themes[0];
      expect(isExpertDrill(t), `${l.id}: ${t}`).toBe(true);
      drills.push(t);
      expect(l.practice!.count, l.id).toBeLessThanOrEqual(expertPoolSize(t as ExpertDrill));
      expect(l.practice!.count, l.id).toBeGreaterThanOrEqual(5);
      expect(CONCEPT_THEMES[l.concepts[0]], l.id).toEqual([t]);
      expect(bankCovers(l.concepts[0], t), l.id).toBe(true);
      expect(bankCovers(l.concepts[0], 'fork'), l.id).toBe(false);
    }
    expect(drills).toEqual([...EXPERT_DRILLS]);
  });
  it('the counts the lessons give for keeping against exchanging are the counts of the practice set', () => {
    const [tk, tr] = expertSides('expert-tension')!; const [sk, sm] = expertSides('expert-swap')!;
    expect(JSON.stringify(lessons[3])).toContain(`(${tk.length} against ${tr.length})`);
    expect(tk.length / tr.length).toBeGreaterThan(7);
    expect(JSON.stringify(lessons[4])).toContain(`of the ${sk.length + sm.length} positions of this kind in the practice set of this lesson, ${sk.length} favour avoiding the exchange and ${sm.length} favour making it`);
  });
  it('every lesson says where its positions come from', () => {
    for (const l of lessons) expect(JSON.stringify(l), l.id).toMatch(/From a game the engine played against itself/);
    expect(JSON.stringify(lessons[0])).toMatch(/constructed position/i);
  });
});

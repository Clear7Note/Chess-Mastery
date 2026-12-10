import { describe, expect, it } from 'vitest';
import { Chess } from '../../src/chess/core';
import { computeShape, materialLedger } from '../../src/content/calcshape';
import { CONCEPTS, CONCEPT_BY_ID } from '../../src/content/concepts';
import { LESSONS, MODULES } from '../../src/content/index';
import { CALC_LABEL, CALC_THEMES, DEFENCE, GAIN_BUCKETS, PUZZLES, calcPool, conceptOf, gainBucket, isCalcTheme, pickCalc, shapeOf, themeLabel, type Puzzle } from '../../src/content/practice';
import { CONCEPT_THEMES, bankCovers } from '../../src/learning/recommend';

const V: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 };
const sum = (ps: string[]) => ps.reduce((a, x) => a + V[x], 0);
/** a repeatable random source, so a failure can be reproduced */
const seeded = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const replay = (p: Puzzle) => { const c = new Chess(p.fen); const ms = p.solution.map((u) => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] })); return { c, ms }; };
const forcing = (san: string, captured?: string) => !!captured || /[+#]/.test(san);

describe('the shape stored with each tactical position', () => {
  it('is stored for every position of the generated bank and matches what the rules give', () => {
    const own = PUZZLES.filter((p) => p.source !== 'lichess');
    expect(own.length).toBeGreaterThan(1500);
    for (const p of own) {
      expect(p.shape, `${p.id} has no stored shape: run scripts/add-calc-tags.ts`).toBeDefined();
      expect(p.shape, p.id).toEqual(computeShape(p));
    }
  });
  it('says what it claims: quiet first moves, capturing first moves, all-forcing lines', () => {
    for (const p of PUZZLES) {
      const s = shapeOf(p); const { ms } = replay(p);
      expect(!!s.q, p.id).toBe(!forcing(ms[0].san, ms[0].captured));
      expect(!!s.c, p.id).toBe(!!ms[0].captured);
      expect(!!s.f, p.id).toBe(ms.filter((_, i) => i % 2 === 0).every((m) => forcing(m.san, m.captured)));
    }
  });
  it('counts the material won only where the line ends with nothing left to capture, and the count adds up', () => {
    let counted = 0;
    for (const p of PUZZLES) {
      const g = shapeOf(p).g; if (g === undefined) continue;
      counted++;
      const { c } = replay(p);
      if (g === 'mate') { expect(c.isCheckmate(), p.id).toBe(true); continue; }
      expect(g, p.id).toBeGreaterThan(0);
      expect(c.moves({ verbose: true }).some((m) => m.captured), `${p.id}: the other side can still capture`).toBe(false);
      const l = materialLedger(p.fen, p.solution);
      expect(sum(l.took) - sum(l.gave) + l.promoted.reduce((a, x) => a + V[x] - 1, 0), `${p.id}: took ${l.took}, gave ${l.gave}`).toBe(g);
    }
    expect(counted).toBeGreaterThan(300);
  });
  it('sorts every count into exactly one answer', () => {
    expect(gainBucket('mate')).toBe('mate');
    expect([1, 2, 3, 4, 5, 7, 8, 9, 17].map(gainBucket)).toEqual(['small', 'small', 'piece', 'piece', 'rook', 'rook', 'queen', 'queen', 'queen']);
    expect(GAIN_BUCKETS).toHaveLength(5);
  });
});

describe('calculation drills', () => {
  it('each has a name and enough positions for many different sets', () => {
    for (const t of CALC_THEMES) {
      expect(isCalcTheme(t)).toBe(true);
      expect(themeLabel(t)).toBe(CALC_LABEL[t]);
      expect(calcPool(t).length, t).toBeGreaterThanOrEqual(100);
    }
    expect(isCalcTheme('fork')).toBe(false);
  });
  it('candidate moves: half of a set is solved by a quiet first move', () => {
    for (const seed of [1, 2, 3]) {
      const set = pickCalc('candidates', { n: 8, rating: 1450, rand: seeded(seed) });
      expect(set).toHaveLength(8);
      expect(new Set(set.map((x) => x.puzzle.id)).size).toBe(8);
      expect(set.filter((x) => shapeOf(x.puzzle).q).length).toBe(4);
      expect(set.every((x) => x.ask === 'solve')).toBe(true);
    }
  });
  it('longer lines and five-move visualisation use solutions at least three of the solver’s moves long', () => {
    for (const x of pickCalc('calc-deep', { n: 8, rating: 1450, rand: seeded(4) })) { expect(x.puzzle.solution.length).toBeGreaterThanOrEqual(5); expect(x.ask).toBe('solve'); }
    for (const x of pickCalc('visualise', { n: 6, rating: 1450, rand: seeded(5) })) { expect(x.puzzle.solution.length).toBeGreaterThanOrEqual(5); expect(x.ask).toBe('visualise'); }
  });
  it('forcing lines: every move of the solver is a check or a capture, and there are at least two of them', () => {
    const set = pickCalc('forcing-line', { n: 8, rating: 1450, rand: seeded(6) });
    expect(set).toHaveLength(8);
    for (const x of set) {
      const { ms } = replay(x.puzzle);
      expect(ms.length).toBeGreaterThanOrEqual(3);
      expect(ms.filter((_, i) => i % 2 === 0).every((m) => forcing(m.san, m.captured)), x.puzzle.id).toBe(true);
    }
  });
  it('count the end of the line: lines of three moves or more with a count that cannot change on the next move', () => {
    const pool = calcPool('evaluate');
    for (const p of pool) { expect(p.solution.length, p.id).toBeGreaterThanOrEqual(3); expect(shapeOf(p).g, p.id).toBeDefined(); }
    // no answer is so common that it can be guessed
    const by: Record<string, number> = {};
    for (const p of pool) { const b = gainBucket(shapeOf(p).g!); by[b] = (by[b] ?? 0) + 1; }
    expect(Object.keys(by).sort()).toEqual(['mate', 'piece', 'queen', 'rook', 'small']);
    expect(Math.max(...Object.values(by)) / pool.length).toBeLessThan(0.4);
    expect(pickCalc('evaluate', { n: 8, rand: seeded(7) }).every((x) => x.ask === 'evaluate')).toBe(true);
  });
  it('is this capture safe: half sound and half losing, and each one really is a capture', () => {
    for (const seed of [8, 9, 10]) {
      const set = pickCalc('poisoned-capture', { n: 8, rating: 1450, rand: seeded(seed) });
      expect(set).toHaveLength(8);
      expect(new Set(set.map((x) => x.puzzle.id)).size).toBe(8);
      expect(set.filter((x) => x.safe).length).toBe(4);
      for (const x of set) {
        expect(x.ask).toBe('capture');
        const p = x.puzzle;
        const c = new Chess(x.safe ? p.fen : p.pre!.fen); const u = x.safe ? p.solution[0] : p.pre!.blunder;
        expect(c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).captured, p.id).toBeDefined();
        // the capture that loses leads to the position whose solution punishes it
        if (!x.safe) expect(c.fen().split(' ').slice(0, 2).join(' ')).toBe(p.fen.split(' ').slice(0, 2).join(' '));
      }
    }
  });
  it('is this move safe, looking deeper: the punishment is at least two moves long', () => {
    for (const x of pickCalc('blunder-deep', { n: 8, rating: 1450, rand: seeded(11) })) { expect(x.puzzle.pre).toBeDefined(); expect(x.puzzle.solution.length).toBeGreaterThanOrEqual(3); expect(x.ask).toBe('blunder'); }
  });
  it('leaves out positions that are excluded, and prefers ones that have not been seen', () => {
    const first = pickCalc('calc-deep', { n: 8, rating: 1450, rand: seeded(12) });
    const exclude = new Set(first.map((x) => x.puzzle.id));
    expect(pickCalc('calc-deep', { n: 8, rating: 1450, exclude, rand: seeded(12) }).some((x) => exclude.has(x.puzzle.id))).toBe(false);
    const seen = Object.fromEntries(first.map((x) => [x.puzzle.id, { seen: 1, ok: 1, last: Date.now() }]));
    expect(pickCalc('calc-deep', { n: 8, rating: 1450, seen, rand: seeded(12) }).some((x) => exclude.has(x.puzzle.id))).toBe(false);
  });
});

describe('the "find the only move" set', () => {
  it('holds positions in which one legal move is the answer and nothing is won by it', () => {
    expect(DEFENCE.length).toBeGreaterThanOrEqual(100);
    expect(new Set(DEFENCE.map((p) => p.id)).size).toBe(DEFENCE.length);
    const tactical = new Set(PUZZLES.map((p) => p.id));
    for (const p of DEFENCE) {
      expect(tactical.has(p.id), p.id).toBe(false);
      expect(p.kind).toBe('defence');
      expect(p.themes).toEqual(['defence']);
      expect(p.solution).toHaveLength(1);
      expect(p.gap, p.id).toBeGreaterThanOrEqual(200);
      const c = new Chess(p.fen);
      expect(c.moves().length, p.id).toBeGreaterThanOrEqual(4);
      const legal = c.moves({ verbose: true }).map((m) => m.from + m.to + (m.promotion ?? ''));
      expect(legal, p.id).toContain(p.solution[0]);
      expect(legal, p.id).toContain(p.alt);
      expect(p.alt).not.toBe(p.solution[0]);
      const m = c.move({ from: p.solution[0].slice(0, 2), to: p.solution[0].slice(2, 4), promotion: p.solution[0][4] });
      const how = m.san.includes('+') ? 'check' : m.captured ? 'capture' : m.piece === 'k' ? 'king' : new Chess(p.fen).inCheck() ? 'block' : 'quiet';
      expect(p.how, p.id).toBe(how);
      expect(c.isCheckmate(), p.id).toBe(false);
      expect(conceptOf(p)).toBe('calc.defence');
      // where the opponent's last move is stored, it leads to the position
      if (p.last) { const b = new Chess(p.last.fen); b.move({ from: p.last.move.slice(0, 2), to: p.last.move.slice(2, 4), promotion: p.last.move[4] }); expect(b.fen(), p.id).toBe(p.fen); }
    }
    expect(DEFENCE.filter((p) => p.last).length).toBeGreaterThan(DEFENCE.length / 2);
  });
  it('holds no capture that is simply taking back, and no more than two positions from one starting point', () => {
    const V: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
    const per: Record<string, number> = {};
    for (const p of DEFENCE) {
      const from = p.last?.fen ?? p.fen; per[from] = (per[from] ?? 0) + 1;
      const c = new Chess(p.fen); const to = p.solution[0].slice(2, 4);
      const takers = c.moves({ verbose: true }).filter((m) => m.captured && m.to === to);
      if (p.how !== 'capture' || takers.length >= 2) continue;
      expect(p.last?.move.slice(2, 4), `${p.id} takes back on ${to}`).not.toBe(to);
      expect(V[takers[0].captured!], p.id).toBeLessThan(V[takers[0].piece]);
    }
    expect(Math.max(...Object.values(per))).toBeLessThanOrEqual(2);
  });
  it('uses no position that a lesson uses', () => {
    const taught = new Set(LESSONS.flatMap((l) => l.steps.map((st) => (st as { fen?: string }).fen).filter(Boolean)).map((f) => f!.split(' ').slice(0, 4).join(' ')));
    expect(taught.size).toBeGreaterThan(300);
    for (const p of DEFENCE) expect(taught.has(p.fen.split(' ').slice(0, 4).join(' ')), `${p.id} is a lesson position`).toBe(false);
  });
  it('is the pool of its drill, and the drill asks for the move', () => {
    expect(calcPool('defence')).toEqual(DEFENCE);
    const set = pickCalc('defence', { n: 8, rating: 1450, rand: seeded(13) });
    expect(set).toHaveLength(8);
    expect(set.every((x) => x.ask === 'solve' && x.puzzle.kind === 'defence')).toBe(true);
  });
});

describe('stage 3, module 1: calculation', () => {
  const lessons = LESSONS.filter((l) => l.module === 'b3-m1');
  it('has nine lessons, in the order of the learning path, each with one new idea', () => {
    const mod = MODULES.find((m) => m.id === 'b3-m1')!;
    expect(lessons).toHaveLength(9);
    expect(mod.chapters.map((c) => c.lessonId)).toEqual(lessons.map((l) => l.id));
    expect(lessons.map((l) => l.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const ideas = lessons.map((l) => l.concepts[0]);
    expect(new Set(ideas).size).toBe(9);
    for (const id of ideas) { expect(CONCEPT_BY_ID[id]?.band, id).toBe(3); expect(id.startsWith('calc.')).toBe(true); }
    expect(CONCEPTS.filter((c) => c.band === 3 && c.id.startsWith('calc.')).map((c) => c.id).sort()).toEqual([...ideas].sort());
  });
  it('each lesson is practised with the drill of its own idea, and no two lessons share a drill', () => {
    const drills = lessons.map((l) => l.practice!.themes[0]);
    expect(new Set(drills).size).toBe(9);
    for (const l of lessons) {
      const own = CONCEPT_THEMES[l.concepts[0]];
      expect(own, l.id).toEqual([l.practice!.themes[0]]);
      expect(bankCovers(l.concepts[0], own[0])).toBe(true);
      expect(bankCovers(l.concepts[0], 'fork'), `${l.id} must not be credited for a fork`).toBe(false);
      expect(isCalcTheme(own[0]) || own[0] === 'tactic-or-not', `${l.id}: ${own[0]} is not a drill`).toBe(true);
    }
    expect(drills.filter(isCalcTheme).sort()).toEqual([...CALC_THEMES].sort());
  });
  it('starts after the tactical work of stage 2', () => {
    expect(lessons[0].prerequisites.every((p) => LESSONS.some((l) => l.id === p && l.band === 2))).toBe(true);
    for (const l of lessons.slice(1)) expect(l.prerequisites.length, l.id).toBeGreaterThan(0);
  });
});

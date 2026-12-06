import { describe, expect, it } from 'vitest';
import { conceptMastery, credit, schedule, skillUncertainty, updateSkill, type Evidence } from '../../src/learning/mastery';

const DAY = 86400000;
const NOW = Date.UTC(2026, 0, 31);
const ev = (over: Partial<Evidence>): Evidence => ({ t: NOW, concept: 'tactics.fork', source: 'practice', ok: true, firstTry: true, hints: 0, unfamiliar: false, ...over });

describe('credit for an answer', () => {
  it('gives full credit only to an unaided first-try success', () => {
    expect(credit(ev({}))).toBe(1);
    expect(credit(ev({ hints: 1 }))).toBeLessThan(1);
    expect(credit(ev({ firstTry: false }))).toBeLessThan(0.5);
    expect(credit(ev({ ok: false }))).toBe(0);
  });
  it('gives less credit for each stronger hint', () => {
    const c = [0, 1, 2, 3].map((hints) => credit(ev({ hints })));
    expect([...c].sort((a, b) => b - a)).toEqual(c);
    expect(new Set(c).size).toBe(4);
  });
});

describe('mastery is evidence, not completion', () => {
  it('has no level without evidence', () => expect(conceptMastery('tactics.fork', [], NOW).level).toBe('unseen'));
  it('finishing lesson steps alone never reads as mastered', () => {
    const lessonOnly = Array.from({ length: 12 }, (_, i) => ev({ t: NOW - i * 60000, source: 'lesson' }));
    const m = conceptMastery('tactics.fork', lessonOnly, NOW);
    expect(m.level).not.toBe('mastered');
    expect(m.retained).toBe(false);
  });
  it('many same-day successes on familiar positions are not mastery', () => {
    const sameDay = Array.from({ length: 10 }, (_, i) => ev({ t: NOW - i * 60000 }));
    expect(conceptMastery('tactics.fork', sameDay, NOW).level).not.toBe('mastered');
  });
  it('unaided success on unfamiliar positions across several days is mastery', () => {
    const spread = [
      ...[6, 6, 6].map((d, i) => ev({ t: NOW - d * DAY + i })),
      ...[3, 3].map((d, i) => ev({ t: NOW - d * DAY + i, unfamiliar: true })),
      ...[0, 0, 0].map((d, i) => ev({ t: NOW - d * DAY - i * 1000, unfamiliar: true })),
    ];
    const m = conceptMastery('tactics.fork', spread, NOW);
    expect(m.retained).toBe(true);
    expect(m.unfamiliarOk).toBeGreaterThanOrEqual(2);
    expect(m.level).toBe('mastered');
  });
  it('answers found with hints stay at developing or below', () => {
    const hinted = Array.from({ length: 8 }, (_, i) => ev({ t: NOW - i * DAY, hints: 2 }));
    const m = conceptMastery('tactics.fork', hinted, NOW);
    expect(['learning', 'developing']).toContain(m.level);
    expect(m.hintRate).toBe(1);
  });
  it('recent misses pull a concept back down', () => {
    const good = Array.from({ length: 8 }, (_, i) => ev({ t: NOW - (10 - i) * DAY, unfamiliar: true }));
    const bad = Array.from({ length: 4 }, (_, i) => ev({ t: NOW - i * 1000, ok: false, firstTry: false }));
    expect(conceptMastery('tactics.fork', [...good, ...bad], NOW).level).not.toBe('mastered');
  });
  it('explains its level in words', () => expect(conceptMastery('tactics.fork', [ev({})], NOW).why.length).toBeGreaterThan(5));
});

describe('spaced revision', () => {
  it('lengthens the interval only after unaided success', () => {
    const a = schedule(undefined, ev({}));
    expect(a.interval).toBe(1);
    const b = schedule(a, ev({ t: a.due }));
    expect(b.interval).toBeGreaterThan(a.interval);
    expect(b.due).toBe(a.due + b.interval * DAY);
  });
  it('brings a missed concept back quickly and counts the lapse', () => {
    const a = schedule(schedule(undefined, ev({})), ev({ t: NOW + DAY }));
    const miss = schedule(a, ev({ t: NOW + 4 * DAY, ok: false }));
    expect(miss.interval).toBeLessThan(1);
    expect(miss.lapses).toBe(1);
  });
  it('does not let early repetition inflate the interval', () => {
    const a = schedule(schedule(undefined, ev({})), ev({ t: NOW + DAY }));
    const early = schedule(a, ev({ t: NOW + DAY + 1000 }));
    expect(early.interval).toBeLessThanOrEqual(a.interval * 1.4 + 1e-9);
  });
});

describe('skill estimate', () => {
  it('rises after solving a harder item and falls after missing an easier one', () => {
    expect(updateSkill({ est: 1000, n: 5 }, 1200, ev({})).est).toBeGreaterThan(1000);
    expect(updateSkill({ est: 1000, n: 5 }, 800, ev({ ok: false })).est).toBeLessThan(1000);
  });
  it('states a wide range with little evidence and a narrower one with more', () => {
    expect(skillUncertainty(undefined)).toBe(400);
    expect(skillUncertainty({ est: 1000, n: 2 })).toBeGreaterThan(skillUncertainty({ est: 1000, n: 40 }));
  });
});

import { describe, expect, it } from 'vitest';
import { STORE_VERSION, migrate } from '../../src/learning/store';

describe('saved progress migration', () => {
  it('fills in defaults for fields missing from older data', () => {
    const out = migrate({ version: 0, profile: { name: 'A', rating: 1100 } }, 0) as any;
    expect(out.version).toBe(STORE_VERSION);
    expect(out.profile.name).toBe('A');
    expect(out.profile.rating).toBe(1100);
    expect(out.profile.studyMinutes).toBeGreaterThan(0);
    expect(out.settings.theme).toBeDefined();
    expect(out.evidence).toEqual([]);
    expect(out.notebook).toEqual([]);
  });
  it('keeps existing progress and unknown future fields', () => {
    const evidence = [{ t: 1, concept: 'tactics.fork', source: 'practice', ok: true, firstTry: true, hints: 0, unfamiliar: false }];
    const out = migrate({ version: 1, profile: { name: 'B' }, evidence, lessons: { 'b1-m3-forks': { step: 3, done: false } }, somethingNew: 42 }, 1) as any;
    expect(out.evidence).toEqual(evidence);
    expect(out.lessons['b1-m3-forks'].step).toBe(3);
    expect(out.somethingNew).toBe(42);
  });
});

import { describe, expect, it } from 'vitest';
import { LESSONS } from '../../src/content';
import { THEME_COUNTS } from '../../src/content/practice';
import { CONCEPT_THEMES, bankCovers, bandProgress, nextLesson } from '../../src/learning/recommend';

const done = (ids: string[]) => Object.fromEntries(ids.map((id) => [id, { done: true, step: 0 }])) as never;

describe('which practice positions count as evidence for an idea', () => {
  it('stage-1 ideas are credited through their lesson themes, as before', () => {
    expect(bankCovers('tactics.fork', 'fork')).toBe(true);
    expect(bankCovers('awareness.blunder-check', 'hanging-piece')).toBe(true);
  });
  it('a stage-2 idea is credited only for a bank theme that really matches it', () => {
    expect(bankCovers('tactics.deflection', 'deflection')).toBe(true);
    expect(bankCovers('tactics.deflection', 'fork')).toBe(false);
    expect(bankCovers('tactics.multi-move', 'mate-in-2')).toBe(true);
  });
  it('stage-2 ideas with no matching positions in the bank earn no credit from it', () => {
    for (const c of ['tactics.decoy', 'tactics.interference', 'tactics.clearance', 'tactics.zwischenzug', 'tactics.smothered', 'tactics.greek-gift', 'tactics.exchange-sac', 'tactics.anticipation']) {
      expect(bankCovers(c), c).toBe(false);
      expect(bankCovers(c, 'fork'), c).toBe(false);
    }
    expect(bankCovers('no.such.idea')).toBe(false);
  });
  it('every stage-2 theme mapping points at positions that exist', () => {
    for (const c of ['tactics.multi-move', 'tactics.deflection']) for (const t of CONCEPT_THEMES[c]) expect(THEME_COUNTS[t] ?? 0, `${c} → ${t}`).toBeGreaterThan(0);
  });
});

describe('the course continues into stage 2', () => {
  it('a new learner starts in stage 1', () => {
    expect(nextLesson({ lessons: {} as never })?.band).toBe(1);
  });
  it('after every stage-1 lesson the next lesson is the first of stage 2', () => {
    const b1 = LESSONS.filter((l) => l.band === 1).map((l) => l.id);
    expect(nextLesson({ lessons: done(b1) })?.id).toBe('b2-m1-multi-move');
  });
  it('stage-2 progress counts written lessons against all planned chapters', () => {
    const bp = bandProgress(2, { lessons: done(['b2-m1-multi-move']), evidence: [] });
    expect(bp.lessons).toBe(10);
    expect(bp.done).toBe(1);
    expect(bp.planned).toBeGreaterThan(bp.lessons);
  });
});

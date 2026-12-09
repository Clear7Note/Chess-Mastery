import { describe, expect, it } from 'vitest';
import { LESSONS } from '../../src/content';
import { CONCEPTS } from '../../src/content/concepts';
import { PAWN_MOVES, POSITIONAL, PUZZLES, QUIET, THEME_COUNTS, TRADES, UNEVEN_MATERIAL } from '../../src/content/practice';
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
  it('each stage-2 idea is credited for positions tagged with that idea, and for nothing else', () => {
    const own: Record<string, string> = { 'tactics.decoy': 'decoy', 'tactics.interference': 'interference', 'tactics.clearance': 'clearance', 'tactics.zwischenzug': 'zwischenzug', 'tactics.smothered': 'smothered-mate', 'tactics.greek-gift': 'greek-gift', 'tactics.exchange-sac': 'exchange-sacrifice' };
    for (const [c, t] of Object.entries(own)) {
      expect(bankCovers(c, t), c).toBe(true);
      expect(bankCovers(c, 'fork'), c).toBe(false);
      expect(bankCovers(c, ['fork', t]), `${c}: a position carrying several themes`).toBe(true);
      expect(bankCovers(c, ['fork', 'pin']), c).toBe(false);
    }
    expect(bankCovers('no.such.idea')).toBe(false);
  });
  it('anticipation is practised by judging the move that allowed a tactic', () => {
    expect(bankCovers('tactics.anticipation', 'blunder-check')).toBe(true);
    expect(bankCovers('tactics.anticipation', 'fork')).toBe(false);
    expect(PUZZLES.filter((p) => p.pre).length).toBeGreaterThan(100);
  });
  it('every idea of the stage-2 tactical module has a real practice set behind it', () => {
    const stage2 = CONCEPTS.filter((c) => c.band === 2 && c.id.startsWith('tactics.'));
    expect(stage2.length).toBe(10);
    for (const c of stage2) {
      const themes = CONCEPT_THEMES[c.id];
      expect(themes, `${c.id} has no practice themes`).toBeDefined();
      const n = themes.includes('blunder-check') ? PUZZLES.filter((p) => p.pre).length : PUZZLES.filter((p) => p.themes.some((t) => themes.includes(t))).length;
      expect(n, `${c.id}: only ${n} positions`).toBeGreaterThanOrEqual(12);
    }
  });
  it('every idea of the planning module has a real practice set behind it, and no other theme counts for it', () => {
    const size: Record<string, number> = {
      quiet: QUIET.length, 'worst-piece': POSITIONAL.filter((p) => p.themes.includes('worst-piece')).length, 'tactic-or-not': Math.min(PUZZLES.length, QUIET.length),
      'trade-decision': TRADES.length, 'trade-uneven': TRADES.filter((t) => Math.abs(t.diff) >= UNEVEN_MATERIAL).length, 'pawn-move-check': PAWN_MOVES.length,
    };
    const planning = CONCEPTS.filter((c) => c.id.startsWith('planning.'));
    expect(planning.length).toBe(6);
    for (const c of planning) {
      const themes = CONCEPT_THEMES[c.id];
      expect(themes, `${c.id} has no practice themes`).toHaveLength(1);
      expect(size[themes[0]], `${c.id}: ${themes[0]}`).toBeGreaterThanOrEqual(12);
      expect(bankCovers(c.id, themes[0])).toBe(true);
      expect(bankCovers(c.id, 'fork'), `${c.id} must not be credited for a fork`).toBe(false);
    }
  });
  it('each stage-2 lesson asks first for positions of its own idea', () => {
    for (const l of LESSONS.filter((x) => x.band === 2)) {
      const own = CONCEPT_THEMES[l.concepts[0]] ?? [];
      expect(l.practice, l.id).toBeDefined();
      expect(own.includes(l.practice!.themes[0]), `${l.id}: first practice theme ${l.practice!.themes[0]} is not one of ${own.join(', ')}`).toBe(true);
    }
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
    expect(bp.lessons).toBe(24);
    expect(bp.done).toBe(1);
    expect(bp.planned).toBeGreaterThan(bp.lessons);
  });
});

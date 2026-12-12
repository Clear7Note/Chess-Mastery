import { describe, expect, it } from 'vitest';
import { LESSONS } from '../../src/content';
import { CONCEPTS } from '../../src/content/concepts';
import { PAWN_MOVES, POSITIONAL, PUZZLES, QUIET, THEME_COUNTS, TRADES, UNEVEN_MATERIAL } from '../../src/content/practice';
import { CONCEPT_THEMES, bankCovers, bandProgress, currentStageId, stageCheckId, nextLesson, recommendations } from '../../src/learning/recommend';
import { conceptMastery, type Evidence } from '../../src/learning/mastery';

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
    // the planning ideas of the second stage; stage six has one of its own (the order of two moves), tested with its module
    const planning = CONCEPTS.filter((c) => c.id.startsWith('planning.') && c.band === 2);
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
    expect(bp.lessons).toBe(40);
    expect(bp.done).toBe(1);
    // every planned chapter of the stage is written
    expect(bp.planned).toBe(bp.lessons);
  });
});

describe('opening lessons are followed by playing the line from memory', () => {
  const NOW = Date.UTC(2026, 11, 9);
  const DAY = 86400000;
  const base = (over: object) => ({
    profile: { name: '', rating: null, platform: '', timeControl: '', experience: '', studyMinutes: 30, goals: [], style: '', onboarded: true, createdAt: NOW },
    settings: { theme: 'system', depth: 'full', overlays: true, coords: true, engineInLessons: true, coaching: 'full', sessionMinutes: 30 },
    evidence: [], concepts: {}, skill: {}, lessons: {}, games: [], time: {}, diagnostic: { t: NOW }, mistakes: [], ...over,
  }) as never;
  const run = (over: Partial<Evidence>): Evidence => ({ t: NOW, concept: 'opening.italian', source: 'practice', ok: true, firstTry: true, hints: 0, unfamiliar: false, itemId: 'open-italian-w', ...over });

  it('each of the nine openings has exactly one practice theme, the line of its study', () => {
    const ids = CONCEPTS.filter((c) => c.id.startsWith('opening.') && c.band === 2).map((c) => c.id);
    expect(ids).toHaveLength(9);
    for (const id of ids) {
      expect(CONCEPT_THEMES[id], id).toHaveLength(1);
      expect(CONCEPT_THEMES[id][0].startsWith('opening-line:'), id).toBe(true);
      expect(bankCovers(id, 'fork'), id).toBe(false);
    }
  });
  it('after an opening lesson the plan offers the line, and stops offering it once a run has been passed', () => {
    const lessons = done(['b2-m4-italian']);
    const before = recommendations(base({ lessons }), NOW).find((r) => r.id === 'transfer-b2-m4-italian');
    expect(before?.title).toContain('from memory');
    expect(before?.to).toContain('opening-line:italian');
    const failed = recommendations(base({ lessons, evidence: [run({ ok: false, firstTry: false })] }), NOW);
    expect(failed.some((r) => r.id === 'transfer-b2-m4-italian')).toBe(true);
    const passed = recommendations(base({ lessons, evidence: [run({})] }), NOW);
    expect(passed.some((r) => r.id === 'transfer-b2-m4-italian')).toBe(false);
  });
  it('line practice can make an opening proficient but never mastered, and says why', () => {
    const ev = [0, 0, 3, 3, 6, 6, 9, 9].map((d) => run({ t: NOW - d * DAY }));
    const m = conceptMastery('opening.italian', ev, NOW);
    expect(m.level).toBe('proficient');
    expect(m.unfamiliarOk).toBe(0);
    expect(m.why).toContain('own games');
  });
});

describe('endgame lessons of stage 2 are followed by playing their positions out', () => {
  const NOW = Date.UTC(2026, 11, 9);
  const base = (over: object) => ({
    profile: { name: '', rating: null, platform: '', timeControl: '', experience: '', studyMinutes: 30, goals: [], style: '', onboarded: true, createdAt: NOW },
    settings: { theme: 'system', depth: 'full', overlays: true, coords: true, engineInLessons: true, coaching: 'full', sessionMinutes: 30 },
    evidence: [], concepts: {}, skill: {}, lessons: {}, games: [], time: {}, diagnostic: { t: NOW }, mistakes: [], ...over,
  }) as never;
  const solved = (i: number, over: Partial<Evidence> = {}): Evidence => ({ t: NOW, concept: 'endgame.breakthrough', source: 'endgame', ok: true, firstTry: true, hints: 0, unfamiliar: true, itemId: `end-breakthrough#${i}`, ...over });

  it('each of the seven endgame ideas has exactly one practice theme, its own exercise', () => {
    const ids = CONCEPTS.filter((c) => c.id.startsWith('endgame.') && c.band === 2).map((c) => c.id);
    expect(ids).toHaveLength(7);
    for (const id of ids) {
      expect(CONCEPT_THEMES[id], id).toHaveLength(1);
      expect(CONCEPT_THEMES[id][0].startsWith('endgame-drill:'), id).toBe(true);
      expect(bankCovers(id, 'promotion'), id).toBe(false);
    }
  });
  it('each of the eight endgame ideas of stage 3 has exactly one practice theme, its own exercise', () => {
    const ids = CONCEPTS.filter((c) => c.id.startsWith('endgame.') && c.band === 3).map((c) => c.id);
    expect(ids).toHaveLength(8);
    for (const id of ids) {
      expect(CONCEPT_THEMES[id], id).toHaveLength(1);
      expect(CONCEPT_THEMES[id][0].startsWith('endgame-drill:'), id).toBe(true);
    }
  });
  it('a stage-3 endgame lesson is followed by its exercise in the Endgame Academy', () => {
    const r = recommendations(base({ lessons: done(['b3-m5-lucena']) }), NOW).find((x) => x.id === 'transfer-b3-m5-lucena');
    expect(r?.to).toBe('/endgames/train/lucena');
    expect(r?.title).toContain('against the engine');
  });
  it('after the lesson the plan offers the exercise, and keeps offering it until every position has been solved', () => {
    const lessons = done(['b2-m5-breakthrough']);
    const before = recommendations(base({ lessons }), NOW).find((r) => r.id === 'transfer-b2-m5-breakthrough');
    expect(before?.title).toContain('against the engine');
    expect(before?.to).toBe('/endgames/train/breakthrough');
    const some = recommendations(base({ lessons, evidence: [solved(0), solved(1), solved(2, { ok: false })] }), NOW).find((r) => r.id === 'transfer-b2-m5-breakthrough');
    expect(some?.why).toContain('2 of the 3');
    const all = recommendations(base({ lessons, evidence: [solved(0), solved(1), solved(2)] }), NOW);
    expect(all.some((r) => r.id === 'transfer-b2-m5-breakthrough')).toBe(false);
  });
  it('the stage a learner is working in follows the next lesson', () => {
    expect(currentStageId(base({}))).toBe(1);
    expect(currentStageId(base({ lessons: done(LESSONS.filter((l) => l.band === 1).map((l) => l.id)) }))).toBe(2);
    expect(currentStageId(base({ lessons: done(LESSONS.filter((l) => l.band <= 2).map((l) => l.id)) }))).toBe(3);
    expect(currentStageId(base({ lessons: done(LESSONS.filter((l) => l.band <= 3).map((l) => l.id)) }))).toBe(4);
    expect(currentStageId(base({ lessons: done(LESSONS.filter((l) => l.band <= 4).map((l) => l.id)) }))).toBe(5);
    expect(currentStageId(base({ lessons: done(LESSONS.filter((l) => l.band <= 5).map((l) => l.id)) }))).toBe(6);
    expect(currentStageId(base({ lessons: done(LESSONS.filter((l) => l.band <= 6).map((l) => l.id)) }))).toBe(7);
    // with every written lesson finished, the learner stays in the last stage that has lessons
    expect(currentStageId(base({ lessons: done(LESSONS.map((l) => l.id)) }))).toBe(7);
    // every stage is written in full and has its own check, so the check offered is that of the stage the learner is in
    expect(stageCheckId(base({ lessons: done(LESSONS.map((l) => l.id)) }))).toBe(7);
    expect(stageCheckId(base({ lessons: done(LESSONS.filter((l) => l.band <= 6).map((l) => l.id)) }))).toBe(7);
    expect(stageCheckId(base({ lessons: done(LESSONS.filter((l) => l.band <= 5).map((l) => l.id)) }))).toBe(6);
    expect(stageCheckId(base({}))).toBe(1);
    expect(stageCheckId(base({ lessons: done(LESSONS.filter((l) => l.band <= 2).map((l) => l.id)) }))).toBe(3);
  });
});

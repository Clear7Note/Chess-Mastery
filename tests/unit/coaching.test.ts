import { describe, expect, it } from 'vitest';
import { Chess } from '../../src/chess/core';
import { BANDS } from '../../src/content/bands';
import { CONCEPT_BY_ID } from '../../src/content/concepts';
import { LESSONS, MODULES } from '../../src/content/index';
import { BREAKS, CASH, COMPS, CRIT, FBREAKS, HOLD, LEAN_LABEL, LEAN_THEME, PAWN_MOVES, PREVENT_SET, PSACQ, SACS, TAKES, TEMPTS, THEME_LABEL, TRADES, TURN_SET, WORSE_TRADES, themeLabel } from '../../src/content/practice';
import type { MistakeTag } from '../../src/content/schema';
import { LEAN_AXES, LEAN_MARGIN, LEAN_MIN_EACH, LEAN_TRUTH, leanVerdict, leanings, namedLeans } from '../../src/learning/leanings';
import type { Evidence } from '../../src/learning/mastery';
import { CONCEPT_THEMES, MISTAKE_DRILL, bankCovers, mistakeDrillLink } from '../../src/learning/recommend';

const lessons = LESSONS.filter((l) => l.module === 'b7-m3').sort((a, b) => a.order - b.order);
const text = (id: string) => JSON.stringify(LESSONS.find((l) => l.id === id));
const ev = (itemId: string, ok: boolean, t = 0): Evidence => ({ t, concept: 'self.biases', source: 'practice', ok, firstTry: true, hints: 0, unfamiliar: true, itemId });
const key = (fen: string) => fen.split(' ').slice(0, 4).join(' ');

describe('the third module of the 2200–2400+ stage: coaching yourself', () => {
  it('has five chapters, each with its lesson, in order', () => {
    const mod = MODULES.find((m) => m.id === 'b7-m3')!;
    expect(mod.chapters).toHaveLength(5);
    expect(lessons.map((l) => l.id)).toEqual(['b7-m3-prepare', 'b7-m3-opponent', 'b7-m3-biases', 'b7-m3-psychology', 'b7-m3-routine']);
    expect(lessons.map((l) => l.id)).toEqual(mod.chapters.map((c) => c.lessonId));
    expect(lessons.map((l) => l.prerequisites)).toEqual([['b7-m2-rare-endings'], ['b7-m3-prepare'], ['b7-m3-opponent'], ['b7-m3-biases'], ['b7-m3-psychology']]);
    for (const [i, c] of mod.chapters.entries()) expect(c.concepts, c.title).toEqual([lessons[i].concepts[0]]);
  });
  it('completes the course: every stage is available and no module is an outline', () => {
    for (const b of BANDS) expect(b.status, `band ${b.id}`).toBe('available');
    for (const m of MODULES) expect(m.chapters.every((c) => !!c.lessonId), m.id).toBe(true);
    // what the seventh stage says about its own assessment names things the app has
    expect(BANDS.find((b) => b.id === 7)!.assessment.join(' ')).toMatch(/stage check/i);
    expect(BANDS.find((b) => b.id === 7)!.assessment.join(' ')).not.toMatch(/essay|research project/i);
  });
  it('each lesson introduces an idea of the seventh stage and practises on a drill that exists', () => {
    for (const l of lessons) {
      const c = CONCEPT_BY_ID[l.concepts[0]];
      expect(c, l.id).toBeDefined();
      expect(c.band, l.id).toBe(7);
      expect(l.practice, l.id).toBeDefined();
      for (const t of l.practice!.themes) {
        expect(THEME_LABEL[t], `${l.id}: ${t}`).toBeDefined();
        expect(CONCEPT_THEMES[l.concepts[0]], l.id).toContain(t);
        expect(bankCovers(l.concepts[0], t), l.id).toBe(true);
      }
    }
    // none of the five has a set of positions of its own, and each practice note says so or says what the drill is
    for (const id of ['b7-m3-prepare', 'b7-m3-opponent', 'b7-m3-psychology', 'b7-m3-routine']) expect(LESSONS.find((l) => l.id === id)!.practice!.note, id).toMatch(/no drill of its own/);
    expect(LESSONS.find((l) => l.id === 'b7-m3-biases')!.practice!.note).toMatch(/eight earlier drills/);
  });
  it('says what is rule of thumb, what is invented and what did not happen', () => {
    // advice an engine cannot check is labelled in every lesson that gives any
    for (const l of lessons) expect(text(l.id), l.id).toMatch(/rule of thumb/i);
    // the opponent's record and the counts are made up for the exercise, and the lessons say so at the place they appear
    for (const id of ['b7-m3-opponent', 'b7-m3-biases', 'b7-m3-routine']) expect(text(id), id).toMatch(/An invented (record|count)/);
    expect((text('b7-m3-routine').match(/invented/gi) ?? []).length).toBeGreaterThanOrEqual(3);
    // the two side lines of the Marshall lesson are not from the game
    expect((text('b7-m3-prepare').match(/did not happen in the game/g) ?? []).length).toBe(2);
    // the judgement about the 2000 match is given as the writer's, and our own reading is marked as ours
    expect(text('b7-m3-opponent')).toMatch(/That is the writer’s judgement/);
    expect(text('b7-m3-opponent')).toMatch(/Our reading of this, which goes beyond the account/);
    // the game import is described as built and not yet tested live
    expect(text('b7-m3-opponent')).toMatch(/has not yet been tested against the live sites/);
    // no lesson claims to measure nerves or character
    expect(text('b7-m3-psychology')).toMatch(/cannot measure nerves/);
    expect(text('b7-m3-biases')).toMatch(/no guesses about character/);
    // the last lesson repeats that a rating range is a milestone
    expect(text('b7-m3-routine')).toMatch(/a milestone and never a promise/);
  });
  it('takes its positions from where it says', () => {
    const start = (id: string) => { const s = (LESSONS.find((l) => l.id === id)!.steps as { fen?: string }[]).map((x) => x.fen).filter((f): f is string => !!f && f.includes('/')); return new Set(s.map(key)); };
    // biases: two positions of "Does the sacrifice work?" and two of "Take it, or leave it?", with the answers the bank stores
    const bias = start('b7-m3-biases');
    const own = SACS.filter((p) => bias.has(key(p.fen))), offered = TAKES.filter((p) => bias.has(key(p.fen)));
    expect(own.map((p) => p.sound).sort()).toEqual([false, true]);
    expect(offered.map((p) => p.verdict).sort()).toEqual(['decline', 'take']);
    expect(bias.size).toBe(4);
    // psychology: both stretches are in "Find the turning move", and the lesson's mistakes are the costly moves stored there
    const psy = start('b7-m3-psychology');
    const stretches = TURN_SET.filter((t) => psy.has(key(t.fen)) || (() => { const c = new Chess(t.fen); for (const u of t.moves) { if (psy.has(key(c.fen()))) return true; c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } return false; })());
    expect(stretches).toHaveLength(2);
    for (const t of stretches) expect(t.losses[t.turn]).toBeGreaterThanOrEqual(120);
    // routine: one position of "Ahead in material: the careful move" and one of "Stop his plan"
    const rou = start('b7-m3-routine');
    expect(HOLD.filter((p) => rou.has(key(p.fen)))).toHaveLength(1);
    expect(PREVENT_SET.filter((p) => rou.has(key(p.fen)))).toHaveLength(1);
    expect(rou.size).toBe(2);
  });
});

describe('which way your wrong answers fall', () => {
  it('knows the stored answer of every position of the eight yes-or-no questions', () => {
    const sets = [SACS, TEMPTS, PSACQ, TAKES, TRADES, WORSE_TRADES, PAWN_MOVES, BREAKS, FBREAKS, COMPS, CASH, CRIT];
    // no id is shared between two sets, so an answer can be traced to one question
    expect(Object.keys(LEAN_TRUTH)).toHaveLength(sets.reduce((n, s) => n + s.length, 0));
    expect(LEAN_AXES.map((a) => a.id)).toEqual(['sacrifice', 'accept', 'exchange', 'pawn', 'break', 'compensation', 'cash', 'critical']);
    for (const a of LEAN_AXES) {
      const of = Object.values(LEAN_TRUTH).filter((t) => t.axis === a.id);
      // both answers occur often enough for a lean to be measurable
      expect(of.filter((t) => t.yes).length, a.id).toBeGreaterThanOrEqual(20);
      expect(of.filter((t) => !t.yes).length, a.id).toBeGreaterThanOrEqual(20);
      expect(THEME_LABEL[a.drill], a.id).toBeDefined();
    }
    expect(LEAN_TRUTH[SACS.find((p) => p.sound)!.id]).toEqual({ axis: 'sacrifice', yes: true });
    expect(LEAN_TRUTH[TAKES.find((p) => p.verdict === 'decline')!.id]).toEqual({ axis: 'accept', yes: false });
    expect(LEAN_TRUTH[TRADES.find((p) => p.verdict === 'trade')!.id]).toEqual({ axis: 'exchange', yes: true });
    expect(LEAN_TRUTH[CRIT.find((p) => !p.one)!.id]).toEqual({ axis: 'critical', yes: false });
  });
  it('says nothing until there are enough answers of each kind', () => {
    const rows = leanings([]);
    expect(rows).toHaveLength(8);
    for (const r of rows) expect(r.verdict).toBe('too-few');
    expect(namedLeans(rows)).toEqual([]);
    const sound = SACS.filter((p) => p.sound), unsound = SACS.filter((p) => !p.sound);
    // five of each: one short of the minimum, however lopsided
    const few = leanings([...sound.slice(0, LEAN_MIN_EACH - 1).map((p) => ev(p.id, false)), ...unsound.slice(0, LEAN_MIN_EACH - 1).map((p) => ev(p.id, true))]);
    expect(few.find((r) => r.axis.id === 'sacrifice')).toMatchObject({ yesSeen: 5, missedYes: 5, noSeen: 5, falseYes: 0, verdict: 'too-few' });
    // enough of one kind only is still too few
    const oneSided = leanings(sound.slice(0, 12).map((p) => ev(p.id, false)));
    expect(oneSided.find((r) => r.axis.id === 'sacrifice')!.verdict).toBe('too-few');
  });
  it('names a lean by the direction of the wrong answers', () => {
    const sound = SACS.filter((p) => p.sound), unsound = SACS.filter((p) => !p.sound);
    // the count of the lesson: 7 of 12 sound sacrifices turned down, 1 of 12 unsound ones played
    const cautious = leanings([...sound.slice(0, 12).map((p, i) => ev(p.id, i >= 7)), ...unsound.slice(0, 12).map((p, i) => ev(p.id, i >= 1))]);
    const row = cautious.find((r) => r.axis.id === 'sacrifice')!;
    expect(row).toMatchObject({ yesSeen: 12, missedYes: 7, noSeen: 12, falseYes: 1, verdict: 'no' });
    expect(row.axis.tooNo).toMatch(/turn down sacrifices that work/);
    // the other way round
    const bold = leanings([...sound.slice(0, 10).map((p) => ev(p.id, true)), ...unsound.slice(0, 10).map((p, i) => ev(p.id, i >= 6))]);
    expect(bold.find((r) => r.axis.id === 'sacrifice')).toMatchObject({ missedYes: 0, falseYes: 6, verdict: 'yes' });
    // both kinds of error equally often: an accuracy, not a lean
    const even = leanings([...sound.slice(0, 10).map((p, i) => ev(p.id, i >= 4)), ...unsound.slice(0, 10).map((p, i) => ev(p.id, i >= 4))]);
    expect(even.find((r) => r.axis.id === 'sacrifice')!.verdict).toBe('even');
    // the other seven questions are untouched
    for (const r of cautious) if (r.axis.id !== 'sacrifice') expect(r.yesSeen + r.noSeen, r.axis.id).toBe(0);
  });
  it('applies the stated threshold exactly', () => {
    expect(LEAN_MIN_EACH).toBe(6);
    expect(LEAN_MARGIN).toBe(0.2);
    expect(leanVerdict({ yesSeen: 10, missedYes: 3, noSeen: 10, falseYes: 5 })).toBe('yes');
    expect(leanVerdict({ yesSeen: 10, missedYes: 4, noSeen: 10, falseYes: 5 })).toBe('even');
    expect(leanVerdict({ yesSeen: 10, missedYes: 5, noSeen: 10, falseYes: 3 })).toBe('no');
    expect(leanVerdict({ yesSeen: 5, missedYes: 5, noSeen: 50, falseYes: 0 })).toBe('too-few');
    // rates, not raw counts: 3 of 6 against 6 of 30
    expect(leanVerdict({ yesSeen: 6, missedYes: 3, noSeen: 30, falseYes: 6 })).toBe('no');
  });
  it('counts the first answer to a position and ignores later ones and other items', () => {
    const p = TAKES.filter((t) => t.verdict === 'take');
    const rows = leanings([ev(p[0].id, false, 1), ev(p[0].id, true, 2), ev(p[0].id, true, 3), ev('not-a-decision', false), { ...ev(p[1].id, true), itemId: undefined }]);
    expect(rows.find((r) => r.axis.id === 'accept')).toMatchObject({ yesSeen: 1, missedYes: 1, noSeen: 0, falseYes: 0 });
  });
  it('lists the named leans with the largest difference first', () => {
    const answers = (yes: { id: string }[], no: { id: string }[], missed: number, falseYes: number) => [...yes.slice(0, 10).map((p, i) => ev(p.id, i >= missed)), ...no.slice(0, 10).map((p, i) => ev(p.id, i >= falseYes))];
    const rows = leanings([
      ...answers(SACS.filter((p) => p.sound), SACS.filter((p) => !p.sound), 5, 2),
      ...answers(TAKES.filter((p) => p.verdict === 'take'), TAKES.filter((p) => p.verdict === 'decline'), 1, 9),
      ...answers(CRIT.filter((p) => p.one), CRIT.filter((p) => !p.one), 3, 3),
    ]);
    expect(namedLeans(rows).map((r) => [r.axis.id, r.verdict])).toEqual([['accept', 'yes'], ['sacrifice', 'no']]);
  });
  it('the mixed drill is a labelled practice theme', () => {
    expect(THEME_LABEL[LEAN_THEME]).toBe(LEAN_LABEL);
    expect(CONCEPT_THEMES['self.biases']).toEqual([LEAN_THEME]);
  });
});

describe('a drill for each kind of mistake', () => {
  const TAGS: MistakeTag[] = ['tactical-oversight', 'hanging-piece', 'missed-threat', 'calculation', 'candidate-generation', 'opening-principle', 'positional-evaluation', 'premature-attack', 'passive-play', 'wrong-exchange',
    'pawn-structure', 'pawn-break', 'coordination', 'king-safety', 'missed-plan', 'endgame-technique', 'time-management', 'conversion', 'counterplay'];
  it('every mistake type the app can record leads to a drill that exists', () => {
    expect(Object.keys(MISTAKE_DRILL).sort()).toEqual([...TAGS].sort());
    for (const t of TAGS) {
      const d = MISTAKE_DRILL[t];
      if ('to' in d) { expect(d.to, t).toBe('/endgames'); expect(mistakeDrillLink(t)).toBe('/endgames'); continue; }
      expect(THEME_LABEL[d.themes], `${t}: ${d.themes}`).toBeDefined();
      expect(themeLabel(d.themes)).not.toBe(d.themes.replace(/-/g, ' '));
      expect(mistakeDrillLink(t)).toBe(`/practice/drill?themes=${d.themes}&n=8`);
    }
  });
  it('pairs the mistakes of the last lesson with the drills the lesson names', () => {
    expect(MISTAKE_DRILL.conversion).toEqual({ themes: 'prac-hold' });
    expect(themeLabel('prac-hold')).toBe('Ahead in material: the careful move');
    expect(MISTAKE_DRILL['missed-threat']).toEqual({ themes: 'prevent-plan' });
    expect(themeLabel('prevent-plan')).toBe('Stop his plan');
    expect(text('b7-m3-routine')).toContain('Ahead in material: the careful move');
    expect(text('b7-m3-routine')).toContain('Stop his plan');
  });
});

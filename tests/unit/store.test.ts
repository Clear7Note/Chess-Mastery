import { beforeEach, describe, expect, it } from 'vitest';
import { BACKUP_REMIND_DAYS, backupAdvice, describeSummary, readBackup, summarise } from '../../src/learning/backup';
import { STORE_VERSION, exportState, migrate, useLearner } from '../../src/learning/store';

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

const DAY = 86400000;
const answer = (t: number) => ({ t, concept: 'tactics.fork', source: 'practice', ok: true, firstTry: true, hints: 0, unfamiliar: false });

describe('reading a backup before it replaces anything', () => {
  it('refuses what is not a backup, and says why', () => {
    expect(readBackup('not json')).toMatchObject({ ok: false });
    expect(readBackup('[1,2]')).toMatchObject({ ok: false });
    expect(readBackup('{"profile":{}}')).toMatchObject({ ok: false });
    expect(readBackup('{"version":1}')).toMatchObject({ ok: false });
    const damaged = readBackup(JSON.stringify({ version: 1, profile: {}, evidence: 'oops' }));
    expect(damaged.ok).toBe(false);
    if (!damaged.ok) expect(damaged.reason).toMatch(/evidence/);
    expect(readBackup(JSON.stringify({ version: 1, profile: {}, lessons: [] })).ok).toBe(false);
  });
  it('summarises a good file without changing anything', () => {
    const r = readBackup(JSON.stringify({ version: 1, profile: { name: 'A' }, evidence: [answer(5), answer(9)], lessons: { x: { done: true }, y: { done: false } }, notebook: [{ t: 20 }], games: [], exportedAt: 77 }));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.summary).toEqual({ name: 'A', lessonsDone: 1, lessonsStarted: 2, answers: 2, notes: 1, games: 0, lastActivity: 20, exportedAt: 77 });
      expect(describeSummary(r.summary)).toBe('1 lesson finished, 2 answers recorded, 1 note, 0 saved games');
    }
    expect(summarise({})).toMatchObject({ lessonsDone: 0, answers: 0, lastActivity: null, exportedAt: null });
  });
});

describe('the backup reminder', () => {
  const now = 1000 * DAY;
  const some = { evidence: Array.from({ length: 25 }, (_, i) => answer(now - DAY + i)) };
  it('stays quiet while there is nothing worth losing', () => {
    expect(backupAdvice({}, now)).toEqual({ worth: false, days: null, remind: false });
    expect(backupAdvice({ evidence: [answer(now)] }, now).remind).toBe(false);
  });
  it('speaks when there is progress and no backup, or an old backup with newer work', () => {
    expect(backupAdvice(some, now)).toEqual({ worth: true, days: null, remind: true });
    expect(backupAdvice({ lessons: { a: { done: true } } }, now).remind).toBe(true);
    expect(backupAdvice({ ...some, backupAt: now - (BACKUP_REMIND_DAYS + 1) * DAY }, now)).toMatchObject({ days: BACKUP_REMIND_DAYS + 1, remind: true });
  });
  it('stays quiet after a recent backup, when nothing changed since the backup, and while snoozed', () => {
    expect(backupAdvice({ ...some, backupAt: now - 3 * DAY }, now).remind).toBe(false);
    expect(backupAdvice({ evidence: [...Array(25)].map(() => answer(now - 40 * DAY)), backupAt: now - 30 * DAY }, now).remind).toBe(false);
    expect(backupAdvice({ ...some, backupSnooze: now + DAY }, now).remind).toBe(false);
    expect(backupAdvice({ ...some, backupSnooze: now - DAY }, now).remind).toBe(true);
  });
});

describe('export and import of progress', () => {
  beforeEach(() => { useLearner.getState().reset(); });
  it('round-trips: what was exported comes back, and the import counts as a backup', () => {
    const s = useLearner.getState();
    s.setProfile({ name: 'Tester', rating: 1500, onboarded: true });
    s.record({ concept: 'tactics.fork', source: 'practice', ok: true, firstTry: true, hints: 0, unfamiliar: true });
    s.lessonUpdate('b1-m3-forks', (p) => ({ ...p, done: true }));
    const id = s.addNote({ title: 'A note', text: 'words', kind: 'observation', tags: [] } as never);
    const file = exportState();
    expect(JSON.parse(file).exportedAt).toBeGreaterThan(0);
    s.reset();
    expect(useLearner.getState().evidence).toHaveLength(0);
    expect(useLearner.getState().backupAt).toBeNull();
    expect(useLearner.getState().importState(file)).toBe(true);
    const after = useLearner.getState();
    expect(after.profile).toMatchObject({ name: 'Tester', rating: 1500, onboarded: true });
    expect(after.evidence).toHaveLength(1);
    expect(after.lessons['b1-m3-forks'].done).toBe(true);
    expect(after.notebook[0].id).toBe(id);
    expect(after.backupAt).toBeGreaterThan(0);
    expect((after as unknown as Record<string, unknown>).exportedAt).toBeUndefined();
  });
  it('leaves everything as it was when the file is refused', () => {
    const s = useLearner.getState();
    s.setProfile({ name: 'Keep me' });
    expect(s.importState('{"version":1,"profile":{},"evidence":"oops"}')).toBe(false);
    expect(s.importState('garbage')).toBe(false);
    expect(useLearner.getState().profile.name).toBe('Keep me');
  });
  it('marks and snoozes', () => {
    const s = useLearner.getState();
    s.snoozeBackup(7);
    expect(useLearner.getState().backupSnooze).toBeGreaterThan(Date.now() + 6 * DAY);
    s.markBackup();
    expect(useLearner.getState().backupAt).toBeGreaterThan(0);
    expect(useLearner.getState().backupSnooze).toBe(0);
  });
});

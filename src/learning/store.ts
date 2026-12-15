/**
 * Persistent learner state (local-first, versioned).
 * Everything the academy knows about the student lives here and is saved to localStorage,
 * so progress survives reloads and works offline. Export / import gives a manual backup path.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CategoryId, MistakeTag } from '../content/schema';
import { schedule, updateSkill, type ConceptState, type Evidence, type SkillEstimate } from './mastery';
import { readBackup } from './backup';

export const STORE_VERSION = 1;

export interface Profile {
  name: string;
  rating: number | null;
  platform: string;
  timeControl: string;
  experience: string;
  studyMinutes: number;
  goals: string[];
  style: string;
  onboarded: boolean;
  createdAt: number;
  /** usernames last used to import games, so that the next import is one press */
  accounts?: { lichess?: string; chesscom?: string };
}

export interface LessonProgress { step: number; done: boolean; doneAt?: number; visits: number; correct: number; answered: number; results: Record<number, { ok: boolean; firstTry: boolean; hints: number }> }

export interface NotebookEntry {
  id: string; t: number;
  section: 'positions' | 'observations' | 'mistakes' | 'openings' | 'endgames' | 'tactics' | 'questions' | 'coach' | 'framework';
  title: string; note: string; fen?: string; ann?: string[]; line?: string; tags: string[]; source?: string;
}

export interface SavedGame {
  id: string; t: number; pgn: string; white: string; black: string; result: string; you: 'w' | 'b' | null; source: 'played' | 'imported'; review?: GameReviewSummary;
  /** for a game fetched by username: its address on the site (also how a second import recognises it), the site, and the day it was played */
  url?: string; site?: 'lichess' | 'chesscom'; date?: string;
}
export interface GameReviewSummary { analysedAt: number; depth: number; moments: { ply: number; fen: string; played: string; best: string; loss: number; tags: MistakeTag[]; note?: string }[]; counts: Partial<Record<MistakeTag, number>> }

export interface DiagnosticResult { t: number; items: number; byCategory: Partial<Record<CategoryId, { est: number; n: number; correct: number }>>; strengths: CategoryId[]; weaknesses: CategoryId[] }

export interface Settings {
  theme: 'light' | 'dark' | 'system';
  depth: 'quick' | 'full' | 'deep';
  overlays: boolean;
  coords: boolean;
  engineInLessons: boolean;
  coaching: 'full' | 'minimal' | 'independent';
  sessionMinutes: number;
}

export interface LearnerState {
  version: number;
  profile: Profile;
  settings: Settings;
  evidence: Evidence[];
  concepts: Record<string, ConceptState>;
  skill: Partial<Record<CategoryId, SkillEstimate>>;
  lessons: Record<string, LessonProgress>;
  items: Record<string, { seen: number; ok: number; last: number }>;
  notebook: NotebookEntry[];
  games: SavedGame[];
  ratings: { t: number; rating: number; platform: string }[];
  time: Record<string, Partial<Record<string, number>>>; // day -> category -> ms
  diagnostic: DiagnosticResult | null;
  mistakes: { t: number; tag: MistakeTag; fen: string; played?: string; best?: string; source: string }[];
  coachLog: { t: number; fen: string; q: string; a: string }[];
  /** when a backup file was last exported from, or imported into, this browser; null: never */
  backupAt: number | null;
  /** the backup reminder stays quiet until this time */
  backupSnooze: number;

  setProfile(p: Partial<Profile>): void;
  setSettings(s: Partial<Settings>): void;
  record(e: Omit<Evidence, 't'> & { t?: number; category?: CategoryId }): void;
  lessonUpdate(id: string, fn: (p: LessonProgress) => LessonProgress): void;
  seeItem(id: string, ok: boolean): void;
  addNote(n: Omit<NotebookEntry, 'id' | 't'>): string;
  updateNote(id: string, patch: Partial<NotebookEntry>): void;
  removeNote(id: string): void;
  saveGame(g: Omit<SavedGame, 'id' | 't'> & { id?: string }): string;
  updateGame(id: string, patch: Partial<SavedGame>): void;
  removeGame(id: string): void;
  addRating(rating: number, platform: string): void;
  logTime(category: string, ms: number): void;
  logMistake(m: { tag: MistakeTag; fen: string; played?: string; best?: string; source: string }): void;
  logCoach(fen: string, q: string, a: string): void;
  setDiagnostic(d: DiagnosticResult, skills: Partial<Record<CategoryId, SkillEstimate>>): void;
  importState(json: string): boolean;
  markBackup(): void;
  snoozeBackup(days: number): void;
  reset(): void;
}

const defaultProfile = (): Profile => ({ name: '', rating: null, platform: '', timeControl: '', experience: '', studyMinutes: 30, goals: [], style: '', onboarded: false, createdAt: Date.now() });
const defaultSettings = (): Settings => ({ theme: 'system', depth: 'full', overlays: true, coords: true, engineInLessons: true, coaching: 'full', sessionMinutes: 30 });
const initial = () => ({
  version: STORE_VERSION, profile: defaultProfile(), settings: defaultSettings(), evidence: [] as Evidence[], concepts: {}, skill: {}, lessons: {}, items: {},
  notebook: [] as NotebookEntry[], games: [] as SavedGame[], ratings: [], time: {}, diagnostic: null, mistakes: [], coachLog: [], backupAt: null as number | null, backupSnooze: 0,
});
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
export const dayKey = (t = Date.now()) => new Date(t).toISOString().slice(0, 10);

export const useLearner = create<LearnerState>()(
  persist(
    (set, get) => ({
      ...(initial() as unknown as LearnerState),
      setProfile: (p) => set((s) => ({ profile: { ...s.profile, ...p } })),
      setSettings: (p) => set((s) => ({ settings: { ...s.settings, ...p } })),
      record: (input) => {
        const { category, ...rest } = input;
        const e: Evidence = { ...rest, t: input.t ?? Date.now() };
        set((s) => {
          const concepts = { ...s.concepts, [e.concept]: schedule(s.concepts[e.concept], e) };
          const skill = { ...s.skill };
          if (category && e.difficulty) skill[category] = updateSkill(skill[category], e.difficulty, e, s.profile.rating ?? 1000);
          const mistakes = e.mistake && !e.ok ? [...s.mistakes, { t: e.t, tag: e.mistake, fen: '', source: e.source }].slice(-400) : s.mistakes;
          return { evidence: [...s.evidence, e].slice(-6000), concepts, skill, mistakes };
        });
      },
      lessonUpdate: (id, fn) => set((s) => ({ lessons: { ...s.lessons, [id]: fn(s.lessons[id] ?? { step: 0, done: false, visits: 0, correct: 0, answered: 0, results: {} }) } })),
      seeItem: (id, ok) => set((s) => { const p = s.items[id] ?? { seen: 0, ok: 0, last: 0 }; return { items: { ...s.items, [id]: { seen: p.seen + 1, ok: p.ok + (ok ? 1 : 0), last: Date.now() } } }; }),
      addNote: (n) => { const id = uid(); set((s) => ({ notebook: [{ ...n, id, t: Date.now() }, ...s.notebook] })); return id; },
      updateNote: (id, patch) => set((s) => ({ notebook: s.notebook.map((n) => (n.id === id ? { ...n, ...patch } : n)) })),
      removeNote: (id) => set((s) => ({ notebook: s.notebook.filter((n) => n.id !== id) })),
      saveGame: (g) => { const id = g.id ?? uid(); set((s) => ({ games: [{ ...g, id, t: Date.now() }, ...s.games.filter((x) => x.id !== id)].slice(0, 200) })); return id; },
      updateGame: (id, patch) => set((s) => ({ games: s.games.map((g) => (g.id === id ? { ...g, ...patch } : g)) })),
      removeGame: (id) => set((s) => ({ games: s.games.filter((g) => g.id !== id) })),
      addRating: (rating, platform) => set((s) => ({ ratings: [...s.ratings, { t: Date.now(), rating, platform }], profile: { ...s.profile, rating, platform: platform || s.profile.platform } })),
      logTime: (category, ms) => set((s) => { const d = dayKey(); const day = { ...(s.time[d] ?? {}) }; day[category] = (day[category] ?? 0) + ms; return { time: { ...s.time, [d]: day } }; }),
      logMistake: (m) => set((s) => ({ mistakes: [...s.mistakes, { ...m, t: Date.now() }].slice(-400) })),
      logCoach: (fen, q, a) => set((s) => ({ coachLog: [...s.coachLog, { t: Date.now(), fen, q, a }].slice(-100) })),
      setDiagnostic: (d, skills) => set((s) => ({ diagnostic: d, skill: { ...s.skill, ...skills } })),
      importState: (json) => {
        const r = readBackup(json);
        if (!r.ok) return false;
        const { exportedAt: _when, ...data } = r.data;
        // the file just read is itself a backup of what is now here
        set({ ...(initial() as unknown as LearnerState), ...migrate(data, data.version as number), backupAt: Date.now(), backupSnooze: 0 });
        return true;
      },
      markBackup: () => set({ backupAt: Date.now(), backupSnooze: 0 }),
      snoozeBackup: (days) => set({ backupSnooze: Date.now() + days * 86400000 }),
      reset: () => set(initial() as unknown as LearnerState),
    }),
    {
      name: 'chess-mastery-learner',
      version: STORE_VERSION,
      migrate: (state, version) => migrate(state as Record<string, unknown>, version) as unknown as LearnerState,
      partialize: (s) => Object.fromEntries(Object.entries(s).filter(([, v]) => typeof v !== 'function')) as unknown as LearnerState,
    },
  ),
);

/** Forward-migrate persisted data. Unknown future fields are kept; missing fields get defaults. */
export function migrate(state: Record<string, unknown>, _from: number): Record<string, unknown> {
  const base = initial() as unknown as Record<string, unknown>;
  const out: Record<string, unknown> = { ...base, ...state, version: STORE_VERSION };
  out.profile = { ...(base.profile as object), ...((state.profile as object) ?? {}) };
  out.settings = { ...(base.settings as object), ...((state.settings as object) ?? {}) };
  return out;
}

export function exportState(): string {
  const s = useLearner.getState();
  return JSON.stringify({ ...Object.fromEntries(Object.entries(s).filter(([, v]) => typeof v !== 'function')), exportedAt: Date.now() }, null, 2);
}

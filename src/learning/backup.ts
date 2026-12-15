/**
 * Reading a progress backup before it replaces anything, and deciding when to remind the learner to make one.
 * Progress lives in one browser's local storage and nowhere else, so a backup file is the only protection against
 * cleared browser data, and an import is the one action in the app that overwrites everything at once.
 */
export interface BackupSummary {
  name: string;
  lessonsDone: number;
  lessonsStarted: number;
  answers: number;
  notes: number;
  games: number;
  /** time of the newest recorded answer, note or game; null when there is none */
  lastActivity: number | null;
  /** when the file was written, for files that say so */
  exportedAt: number | null;
}

const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const time = (v: unknown): number => { const t = obj(v).t; return typeof t === 'number' && Number.isFinite(t) ? t : 0; };

export function summarise(state: Record<string, unknown>): BackupSummary {
  const lessons = Object.values(obj(state.lessons)).map(obj);
  const evidence = arr(state.evidence), notes = arr(state.notebook), games = arr(state.games);
  const last = Math.max(0, ...evidence.slice(-50).map(time), ...notes.slice(0, 50).map(time), ...games.slice(0, 50).map(time));
  return {
    name: typeof obj(state.profile).name === 'string' ? (obj(state.profile).name as string) : '',
    lessonsDone: lessons.filter((l) => l.done === true).length,
    lessonsStarted: lessons.length,
    answers: evidence.length,
    notes: notes.length,
    games: games.length,
    lastActivity: last || null,
    exportedAt: typeof state.exportedAt === 'number' ? state.exportedAt : null,
  };
}

const ARRAYS = ['evidence', 'notebook', 'games', 'ratings', 'mistakes', 'coachLog'];
const OBJECTS = ['profile', 'settings', 'concepts', 'skill', 'lessons', 'items', 'time'];

export type BackupRead = { ok: true; data: Record<string, unknown>; summary: BackupSummary } | { ok: false; reason: string };

/** Parse a backup file and check its shape. Nothing is changed; the caller decides whether to import it. */
export function readBackup(json: string): BackupRead {
  let data: unknown;
  try { data = JSON.parse(json); } catch { return { ok: false, reason: 'That file is not JSON, so it cannot be a Chess Mastery backup.' }; }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { ok: false, reason: 'That file is not a Chess Mastery backup.' };
  const d = data as Record<string, unknown>;
  if (typeof d.version !== 'number' || !d.profile || typeof d.profile !== 'object') return { ok: false, reason: 'That file is not a Chess Mastery backup: it has no version or no profile.' };
  for (const k of ARRAYS) if (d[k] !== undefined && !Array.isArray(d[k])) return { ok: false, reason: `That file is damaged: its “${k}” part is not a list. Nothing was changed.` };
  for (const k of OBJECTS) if (d[k] !== undefined && (d[k] === null || typeof d[k] !== 'object' || Array.isArray(d[k]))) return { ok: false, reason: `That file is damaged: its “${k}” part has the wrong shape. Nothing was changed.` };
  return { ok: true, data: d, summary: summarise(d) };
}

export const BACKUP_REMIND_DAYS = 14;
export const BACKUP_SNOOZE_DAYS = 7;
const DAY = 86400000;

export interface BackupAdvice {
  /** is there enough here that losing it would hurt */
  worth: boolean;
  /** whole days since the last backup; null when there has never been one */
  days: number | null;
  /** show the reminder now */
  remind: boolean;
}

/** Remind when there is something to lose, it has changed since the last backup, the backup is old or missing, and the learner has not just said "not now". */
export function backupAdvice(state: Record<string, unknown>, now: number): BackupAdvice {
  const s = summarise(state);
  const worth = s.lessonsDone >= 1 || s.answers >= 20 || s.notes >= 1 || s.games >= 1;
  const at = typeof state.backupAt === 'number' ? state.backupAt : null;
  const snooze = typeof state.backupSnooze === 'number' ? state.backupSnooze : 0;
  const days = at === null ? null : Math.max(0, Math.floor((now - at) / DAY));
  const stale = at === null || (days! >= BACKUP_REMIND_DAYS && (s.lastActivity ?? 0) > at);
  return { worth, days, remind: worth && stale && now >= snooze };
}

export function describeSummary(s: BackupSummary): string {
  const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;
  return [n(s.lessonsDone, 'lesson finished', 'lessons finished'), n(s.answers, 'answer recorded', 'answers recorded'), n(s.notes, 'note', 'notes'), n(s.games, 'saved game', 'saved games')].join(', ');
}

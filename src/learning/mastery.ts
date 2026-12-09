/**
 * Mastery model. Pure functions — no storage, no UI.
 *
 * Principles:
 *  - Completion is not mastery. Scores come from evidence of independent, correct answers.
 *  - Evidence on unfamiliar positions and after a delay counts more than repetition on the day of the lesson.
 *  - Hints and repeated guesses reduce the credit an answer earns.
 *  - Internal skill estimates are NOT competitive ratings and are always reported with their uncertainty.
 */
import type { CategoryId, MistakeTag } from '../content/schema';

export type EvidenceSource = 'lesson' | 'practice' | 'assessment' | 'diagnostic' | 'game' | 'endgame' | 'calc' | 'review';

export interface Evidence {
  t: number;
  /** for a stage check: which stage's check the answer belongs to (absent = stage 1) */
  stage?: number;
  concept: string;
  source: EvidenceSource;
  ok: boolean;
  /** solved on the first attempt (guessing until something works earns little) */
  firstTry: boolean;
  hints: number;
  unfamiliar: boolean;
  ms?: number;
  /** learner's confidence before seeing the result (1 unsure – 3 certain), for calibration */
  confidence?: 1 | 2 | 3;
  itemId?: string;
  difficulty?: number;
  mistake?: MistakeTag;
}

export interface ConceptState {
  concept: string;
  /** spaced-revision interval in days and next due time (ms epoch) */
  interval: number;
  due: number;
  lapses: number;
  lastSeen: number;
}

export type MasteryLevel = 'unseen' | 'learning' | 'developing' | 'proficient' | 'mastered';
export const LEVEL_LABEL: Record<MasteryLevel, string> = { unseen: 'Not started', learning: 'Learning', developing: 'Developing', proficient: 'Proficient', mastered: 'Mastered' };

export interface ConceptMastery {
  concept: string;
  score: number;             // 0..1 evidence-weighted
  level: MasteryLevel;
  attempts: number;
  independent: number;       // correct, first try, no hints
  unfamiliarOk: number;
  hintRate: number;
  retained: boolean;         // independent successes on two days at least 2 days apart
  lastSeen: number | null;
  recentMisses: number;      // misses among the last 5 attempts
  why: string;               // human-readable justification of the level
}

const DAY = 86400000;
const SOURCE_WEIGHT: Record<EvidenceSource, number> = { lesson: 0.6, practice: 1, assessment: 1.4, diagnostic: 1, game: 1.6, endgame: 1.1, calc: 1, review: 1.2 };
const hintCredit = (h: number) => (h <= 0 ? 1 : h === 1 ? 0.65 : h === 2 ? 0.4 : 0.15);

/** Credit an answer earns, 0..1. */
export function credit(e: Evidence): number {
  if (!e.ok) return 0;
  return (e.firstTry ? 1 : 0.35) * hintCredit(e.hints);
}

export function conceptMastery(concept: string, all: Evidence[], now = Date.now()): ConceptMastery {
  const ev = all.filter((e) => e.concept === concept).sort((a, b) => a.t - b.t);
  if (!ev.length) return { concept, score: 0, level: 'unseen', attempts: 0, independent: 0, unfamiliarOk: 0, hintRate: 0, retained: false, lastSeen: null, recentMisses: 0, why: 'No evidence yet.' };
  let num = 0, den = 1.5; // prior: a little evidence should not look like mastery
  for (const e of ev) {
    const age = (now - e.t) / DAY;
    const recency = 0.5 + 0.5 * Math.exp(-age / 45);
    const w = SOURCE_WEIGHT[e.source] * (e.unfamiliar ? 1.5 : 1) * recency;
    num += w * credit(e); den += w;
  }
  const score = num / den;
  const indep = ev.filter((e) => e.ok && e.firstTry && e.hints === 0);
  const unfamiliarOk = indep.filter((e) => e.unfamiliar).length;
  const days = [...new Set(indep.map((e) => Math.floor(e.t / DAY)))].sort((a, b) => a - b);
  const retained = days.length >= 2 && days[days.length - 1] - days[0] >= 2;
  const recent = ev.slice(-5);
  const recentMisses = recent.filter((e) => !e.ok).length;
  const hintRate = ev.filter((e) => e.hints > 0).length / ev.length;

  // an opening studied by playing its line from memory (Opening Academy): that practice is never 'unfamiliar'
  const lineOnly = ev.some((e) => e.itemId?.startsWith('open-'));
  let level: MasteryLevel = 'learning';
  let why = '';
  if (score >= 0.8 && indep.length >= 6 && unfamiliarOk >= 2 && retained && recentMisses <= 1) { level = 'mastered'; why = 'Consistent unaided answers on unfamiliar positions, repeated after a delay.'; }
  else if (score >= 0.68 && indep.length >= 4) {
    level = 'proficient';
    why = !retained ? 'Strong so far — needs unaided success after a few days to confirm retention.' : unfamiliarOk < 2 ? (lineOnly ? 'You can play the line and give its reasons. Recalling a line is not the same as handling a new position, so this is as far as line practice goes; the rest comes from using the opening in your own games.' : 'Needs more unaided success on unfamiliar positions.') : 'Close to mastery; keep it consistent.';
  } else if (score >= 0.45) { level = 'developing'; why = hintRate > 0.4 ? 'Often solved with hints — aim for unaided answers.' : 'Some unaided success; not yet consistent.'; }
  else { why = ev.length < 3 ? 'Too little evidence yet.' : 'Frequent misses — revisit the idea with simpler positions.'; }
  return { concept, score, level, attempts: ev.length, independent: indep.length, unfamiliarOk, hintRate, retained, lastSeen: ev[ev.length - 1].t, recentMisses, why };
}

/** Update the spaced-revision state after an attempt. Intervals grow only on unaided first-try success. */
export function schedule(prev: ConceptState | undefined, e: Evidence): ConceptState {
  const s: ConceptState = prev ? { ...prev } : { concept: e.concept, interval: 0, due: e.t, lapses: 0, lastSeen: e.t };
  const c = credit(e);
  if (c >= 0.99) s.interval = s.interval < 1 ? 1 : Math.min(120, s.interval * 2.3);
  else if (c >= 0.35) s.interval = Math.max(1, s.interval * 1.15);
  else { s.interval = 0.4; s.lapses += 1; }
  // answers given early (before the item was due) should not inflate the interval much
  if (prev && e.t < prev.due - 0.5 * DAY && c >= 0.99) s.interval = Math.max(1, Math.min(s.interval, prev.interval * 1.4));
  s.due = e.t + s.interval * DAY;
  s.lastSeen = e.t;
  return s;
}

export interface SkillEstimate { est: number; n: number }
/** Elo-style update of an internal skill estimate against an item of known (estimated) difficulty. */
export function updateSkill(prev: SkillEstimate | undefined, difficulty: number, e: Evidence, start = 1000): SkillEstimate {
  const s = prev ?? { est: start, n: 0 };
  const expected = 1 / (1 + Math.pow(10, (difficulty - s.est) / 400));
  const k = Math.max(14, 90 / Math.sqrt(s.n + 1));
  return { est: Math.round(s.est + k * (credit(e) - expected)), n: s.n + 1 };
}
/** ± range that honestly reflects how little or much evidence there is. */
export const skillUncertainty = (s: SkillEstimate | undefined) => (s ? Math.round(Math.max(60, 320 / Math.sqrt(s.n + 1))) : 400);

export function categoryScore(cat: CategoryId, conceptCats: Record<string, CategoryId>, all: Evidence[], now = Date.now()): { score: number; n: number } {
  const ids = [...new Set(all.map((e) => e.concept))].filter((c) => conceptCats[c] === cat);
  if (!ids.length) return { score: 0, n: 0 };
  const ms = ids.map((c) => conceptMastery(c, all, now));
  const n = ms.reduce((s, m) => s + m.attempts, 0);
  return { score: ms.reduce((s, m) => s + m.score * m.attempts, 0) / Math.max(1, n), n };
}

/** Confidence calibration: how often "certain" answers were right, etc. */
export function calibration(all: Evidence[]) {
  const out = [1, 2, 3].map((c) => { const ev = all.filter((e) => e.confidence === c); return { confidence: c, n: ev.length, accuracy: ev.length ? ev.filter((e) => e.ok && e.firstTry).length / ev.length : null }; });
  return out;
}

/** Client for the server-side AI coach. The API key never reaches the browser; this module only talks to /api. */
import { create } from 'zustand';

export interface CoachHealth { ok: boolean; tutor: { configured: boolean; model: string | null; reason?: string }; engine: boolean }
export interface CoachVariation { label: string; moves: string[]; valid: boolean; error?: string; evalText?: string }
export interface CoachReply {
  reply: string;
  variations: CoachVariation[];
  question: string | null;
  focusSquares: string[];
  /** move-like tokens in the reply that could not be verified against the board (shown as a caution) */
  unverified: string[];
  model: string;
  engineDepth: number | null;
}
export interface CoachRequest {
  fen: string;
  question: string;
  history?: string[];
  lessonTitle?: string;
  lessonContext?: string;
  rating?: number | null;
  /** 0 = answer freely; 1-4 = progressive hint level (never reveal more than the level allows) */
  hintLevel?: 0 | 1 | 2 | 3 | 4;
  solving?: boolean;
  depth?: 'quick' | 'full' | 'deep';
  conversation?: { role: 'user' | 'assistant'; text: string }[];
}

export const useCoachHealth = create<{ health: CoachHealth | null; checked: boolean; offline: boolean }>(() => ({ health: null, checked: false, offline: false }));
let checking: Promise<void> | null = null;
export function checkCoach(force = false): Promise<void> {
  if (checking && !force) return checking;
  checking = fetch('/api/health').then(async (r) => {
    if (!r.ok || !(r.headers.get('content-type') ?? '').includes('json')) throw new Error('no api');
    useCoachHealth.setState({ health: (await r.json()) as CoachHealth, checked: true, offline: false });
  }).catch(() => { useCoachHealth.setState({ health: null, checked: true, offline: true }); });
  return checking;
}

async function post<T>(url: string, body: unknown): Promise<T> {
  let r: Response;
  try { r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); }
  catch { throw new Error('The coach service could not be reached. Check that the server is running and you are online.'); }
  const data = await r.json().catch(() => null);
  if (!r.ok) throw new Error(data?.error ?? `The coach service returned an error (${r.status}).`);
  return data as T;
}

export const askCoach = (req: CoachRequest) => post<CoachReply>('/api/tutor', req);

export interface GradeReply { covered: string[]; missing: string[]; misconceptions: string[]; feedback: string; score: number; model: string }
export const gradeExplanation = (req: { fen?: string; prompt: string; reference: string; answer: string; rating?: number | null }) => post<GradeReply>('/api/tutor/grade', req);

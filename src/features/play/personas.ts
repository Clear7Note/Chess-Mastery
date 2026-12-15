/**
 * The opponents of Play and Learn. Each is Stockfish held back in three ways: its own "Skill Level" setting, a shallow
 * search, and (for the weaker ones) a chance of deliberately choosing a worse move. The rating ranges are targets set by
 * rule; they have not been measured against players. `npm run check:opponents` plays the opponents against each other and
 * confirms only the order of strength.
 */
import { scoreFor, type Analysis, type AnalyzeOptions } from '../../engine/uci';

export interface Persona {
  id: string; name: string; about: string; band: string;
  /** Stockfish "Skill Level", 0 to 20 */
  skill: number;
  /** search depth in plies */
  depth: number;
  /** chance of choosing among the weaker of the top moves */
  slip: number;
  /** lines searched side by side; the slip needs several, a full-strength search needs one */
  multipv?: number;
  /** a cap on thinking time, so that a deep search never keeps the learner waiting */
  movetime?: number;
  /** the learner's own rating from which this opponent is the default choice */
  from: number;
}

export const PERSONAS: Persona[] = [
  { id: 'casual', name: 'The casual player', band: 'roughly 800–1000', about: 'Develops loosely, often misses simple threats, and will take material you leave hanging.', skill: 0, depth: 2, slip: 0.28, from: 0 },
  { id: 'beginner', name: 'The club beginner', band: 'roughly 1000–1200', about: 'Knows the opening principles, punishes one-move blunders, but overlooks two-move tactics.', skill: 1, depth: 4, slip: 0.14, from: 1000 },
  { id: 'improver', name: 'The improver', band: 'roughly 1200–1400', about: 'Solid development and basic tactics. You have to play with a purpose to beat this one.', skill: 4, depth: 6, slip: 0.06, from: 1200 },
  { id: 'solid', name: 'The solid club player', band: 'roughly 1400–1600', about: 'Rarely gives anything away. A real test for the end of the first three stages.', skill: 8, depth: 9, slip: 0, from: 1400 },
  { id: 'strong', name: 'The strong club player', band: 'roughly 1600–1800', about: 'Sees short combinations for both sides and takes what a loose move offers. Small mistakes are punished more often than not.', skill: 12, depth: 11, slip: 0, from: 1600 },
  { id: 'expert', name: 'The expert', band: 'roughly 1800–2000', about: 'Calculates several moves deep and defends stubbornly. Winning takes a plan as well as tactics.', skill: 16, depth: 13, slip: 0, from: 1800 },
  { id: 'master', name: 'The master', band: 'roughly 2000–2200', about: 'Searches deeper again and is held back very little. It leaves almost nothing to take, so a win has to be built move by move.', skill: 19, depth: 15, slip: 0, movetime: 6000, from: 2000 },
  { id: 'engine', name: 'The engine, unrestrained', band: 'no human rating', about: 'Stockfish with nothing held back except its thinking time. Far stronger than any stage of this course: use it to practise defending or to test a position, not to keep score.', skill: 20, depth: 18, slip: 0, multipv: 1, movetime: 4000, from: Infinity },
];

/** The opponent a learner of this rating starts on: the one whose range their rating falls in. */
export function defaultPersona(rating: number | null | undefined): Persona {
  if (rating == null || !Number.isFinite(rating)) return PERSONAS[1];
  let pick = PERSONAS[0];
  for (const p of PERSONAS) if (rating >= p.from) pick = p;
  return pick;
}

interface Analyzer { analyze(fen: string, opts?: AnalyzeOptions): Promise<Analysis> }

/** One move for an opponent. `rnd` is injectable so that the slip can be tested. */
export async function personaMove(e: Analyzer, p: Persona, fen: string, rnd: () => number = Math.random): Promise<string | null> {
  const a = await e.analyze(fen, { depth: p.depth, multipv: p.multipv ?? 5, skill: p.skill, ...(p.movetime ? { movetime: p.movetime } : {}) });
  if (!a.lines.length) return a.bestmove;
  const stm = fen.split(' ')[1] as 'w' | 'b';
  const top = scoreFor(a.lines[0], stm);
  // never "slip" past a mate in one or into one: weak players still take a free mate
  if (a.lines[0].mate !== undefined && Math.abs(a.lines[0].mate) <= 1) return a.lines[0].pv[0];
  if (p.slip > 0 && rnd() < p.slip) {
    const pool = a.lines.filter((l) => top - scoreFor(l, stm) <= 350 && scoreFor(l, stm) > -90000);
    return (pool[Math.floor(rnd() * pool.length)] ?? a.lines[0]).pv[0];
  }
  return a.bestmove ?? a.lines[0].pv[0];
}

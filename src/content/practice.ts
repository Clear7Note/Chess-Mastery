/**
 * Practice bank. Positions here are produced by program (see scripts/gen-practice.ts) and verified by
 * Stockfish search. They are NOT hand-reviewed lesson content, and the UI says so wherever they appear.
 */
import data from './data/practice.generated.json';
import imported from './data/practice.imported.json';
import { MOTIF_LABEL } from '../chess/motifs';
import { ADVANCED_MOTIFS, ADVANCED_MOTIF_LABEL } from '../chess/motifs2';
import { THEME_CONCEPT } from './concepts';

export interface Puzzle {
  id: string; fen: string; solution: string[]; themes: string[]; rating: number; plies: number;
  pre?: { fen: string; blunder: string; safe: string; evalBefore: number };
  /** generated: from an engine-simulated game. composed: built around one pattern. lichess: imported from the Lichess puzzle database. */
  source: 'generated' | 'composed' | 'lichess';
  /** positional: a quiet position in which one move that is neither a capture nor a check is clearly best */
  kind?: 'positional';
}
export interface QuietPosition { id: string; fen: string; good: string[]; source: string }

const raw = data as unknown as { generatedAt: string; engine: string; note: string; puzzles: Puzzle[]; quiet: QuietPosition[]; positional?: Puzzle[] };
export const PUZZLES: Puzzle[] = [...raw.puzzles, ...((imported as unknown as { puzzles: Puzzle[] }).puzzles ?? [])];
export const QUIET: QuietPosition[] = raw.quiet;
/** quiet positions with one clearly best positional move; kept apart from the tactical pool so that mixed tactics stay tactical */
export const POSITIONAL: Puzzle[] = raw.positional ?? [];
/** themes of the positional set, in the order of the positional-foundations module */
export const POSITIONAL_THEMES = ['open-file', 'outpost', 'weak-pawn', 'passed-pawn', 'pawn-lever', 'bishop-activity', 'seventh-rank', 'space'];
export const POSITIONAL_LABEL: Record<string, string> = {
  'open-file': 'Rooks and open files', outpost: 'Outposts', 'weak-pawn': 'Pressure on a weak pawn', 'passed-pawn': 'Passed pawns',
  'pawn-lever': 'Pawn levers', 'bishop-activity': 'Activating a bishop', 'seventh-rank': 'Rook to the seventh rank', space: 'Gaining space',
};
export const PRACTICE_META = { generatedAt: raw.generatedAt, engine: raw.engine, note: raw.note };

const fullmove = (fen: string) => parseInt(fen.split(' ')[5] ?? '1', 10) || 1;
/** quiet positions from the first dozen moves: used for opening-principle practice (engine-judged) */
export const OPENING_QUIET = QUIET.filter((q) => fullmove(q.fen) <= 12);

/** not a tag on positions: a drill built from the move that allowed each tactic ("is this move safe?") */
export const BLUNDER_CHECK_THEME = 'blunder-check';
export const THEME_LABEL: Record<string, string> = { ...MOTIF_LABEL, ...ADVANCED_MOTIF_LABEL, ...POSITIONAL_LABEL, 'opening-principles': 'Opening principles', quiet: 'No tactic: find a sound move', [BLUNDER_CHECK_THEME]: 'Is this move safe?' };
export const themeLabel = (t: string) => THEME_LABEL[t] ?? t.replace(/-/g, ' ');

/** the theme a puzzle is "about": the most specific label the detector found */
const SPECIFICITY = ['smothered-mate', 'greek-gift', 'interference', 'zwischenzug', 'decoy', 'clearance', 'exchange-sacrifice', 'back-rank-mate', 'double-check', 'discovered-check', 'discovered-attack', 'knight-fork', 'fork', 'skewer', 'pin', 'remove-defender', 'deflection', 'trapped-piece', 'promotion', 'mate-in-2', 'mate-in-1', 'mate', 'hanging-piece', 'material', ...POSITIONAL_THEMES];
export function mainTheme(p: Puzzle): string { return SPECIFICITY.find((t) => p.themes.includes(t)) ?? p.themes[0] ?? 'material'; }
export const conceptOf = (p: Puzzle): string => THEME_CONCEPT[mainTheme(p)] ?? 'awareness.hanging';

export const THEME_COUNTS: Record<string, number> = (() => { const c: Record<string, number> = {}; for (const p of [...PUZZLES, ...POSITIONAL]) for (const t of p.themes) c[t] = (c[t] ?? 0) + 1; return c; })();
export const DRILL_THEMES = ['hanging-piece', 'fork', 'knight-fork', 'pin', 'skewer', 'discovered-attack', 'back-rank-mate', 'remove-defender', 'deflection', 'mate-in-1', 'mate-in-2'].filter((t) => (THEME_COUNTS[t] ?? 0) >= 4);
/** second-stage themes, shown in the practice arena once the bank has enough positions for a real set */
export const ADVANCED_DRILL_THEMES: string[] = ADVANCED_MOTIFS.filter((t) => (THEME_COUNTS[t] ?? 0) >= 8);
/** positional themes with enough positions for a real set */
export const POSITIONAL_DRILL_THEMES: string[] = POSITIONAL_THEMES.filter((t) => (THEME_COUNTS[t] ?? 0) >= 8);

export interface PickOptions { themes?: string[]; n: number; rating?: number; seen?: Record<string, { seen: number; ok: number; last: number }>; exclude?: Set<string>; needPre?: boolean; minMoves?: number; rand?: () => number }
/** Choose puzzles: matching themes, near the target rating, unseen first, then least recently seen. */
export function pickPuzzles(o: PickOptions): Puzzle[] {
  const rand = o.rand ?? Math.random;
  // positional positions join the pool only when one of their themes is asked for by name
  const positional = !!o.themes?.some((t) => POSITIONAL_THEMES.includes(t));
  let pool = (positional ? [...POSITIONAL, ...PUZZLES] : PUZZLES).filter((p) => !o.exclude?.has(p.id));
  if (o.themes?.length) pool = pool.filter((p) => p.themes.some((t) => o.themes!.includes(t)));
  if (o.needPre) pool = pool.filter((p) => !!p.pre);
  if (o.minMoves) pool = pool.filter((p) => p.solution.length >= o.minMoves!);
  const target = o.rating ?? 1100;
  const scored = pool.map((p) => {
    const s = o.seen?.[p.id];
    const seenPenalty = s ? 1000 + Math.max(0, 30 - (Date.now() - s.last) / 86400000) * 30 + (s.ok ? 300 : 0) : 0;
    return { p, k: Math.abs(p.rating - target) * 0.6 + seenPenalty + rand() * 260 };
  }).sort((a, b) => a.k - b.k);
  return scored.slice(0, o.n).map((x) => x.p);
}
export function pickQuiet(n: number, opening = false, exclude?: Set<string>, rand: () => number = Math.random): QuietPosition[] {
  const pool = (opening ? OPENING_QUIET : QUIET).filter((q) => !exclude?.has(q.id));
  return [...pool].map((q) => ({ q, k: rand() })).sort((a, b) => a.k - b.k).slice(0, n).map((x) => x.q);
}
export const puzzleById = (id: string) => PUZZLES.find((p) => p.id === id) ?? POSITIONAL.find((p) => p.id === id);

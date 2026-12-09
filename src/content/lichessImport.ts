/**
 * Convert rows of the Lichess puzzle database (https://database.lichess.org/#puzzles, CC0) into
 * the practice-bank format. Pure functions: every row is replayed with the rules before it is accepted.
 *
 * CSV columns: PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,GameUrl,OpeningTags
 * FEN is the position BEFORE the opponent's last move; Moves[0] is that move and the rest is the solution.
 */
import { playLine, validatePosition } from '../chess/core';
import { detectAdvancedMotifs } from '../chess/motifs2';

export const LICHESS_THEME_MAP: Record<string, string> = {
  fork: 'fork', pin: 'pin', skewer: 'skewer', discoveredAttack: 'discovered-attack', doubleCheck: 'double-check',
  backRankMate: 'back-rank-mate', mateIn1: 'mate-in-1', mateIn2: 'mate-in-2', hangingPiece: 'hanging-piece',
  deflection: 'deflection', capturingDefender: 'remove-defender', trappedPiece: 'trapped-piece', promotion: 'promotion', mate: 'mate',
  // second-stage ideas that Lichess tags itself
  attraction: 'decoy', interference: 'interference', clearance: 'clearance', intermezzo: 'zwischenzug', smotheredMate: 'smothered-mate',
};
/** second-stage ideas Lichess has no tag for: found by our own detector on the solution line */
const DETECTED_ONLY = ['greek-gift', 'exchange-sacrifice'];

export interface ImportedPuzzle { id: string; fen: string; solution: string[]; themes: string[]; rating: number; plies: number; source: 'lichess'; lastMove: string }
export type RowResult = { ok: true; puzzle: ImportedPuzzle } | { ok: false; reason: string };

export function convertLichessRow(line: string): RowResult {
  const cols = line.split(',');
  if (cols.length < 8) return { ok: false, reason: 'too few columns' };
  const [id, fen, movesText, ratingText, , popularityText, playsText, themesText] = cols;
  if (id === 'PuzzleId') return { ok: false, reason: 'header' };
  const moves = movesText.trim().split(/\s+/).filter(Boolean);
  if (moves.length < 2) return { ok: false, reason: 'no solution' };
  if (!validatePosition(fen).ok) return { ok: false, reason: 'illegal position' };
  const played = playLine(fen, moves);
  if (!played.ok) return { ok: false, reason: 'illegal move in line' };
  const rating = parseInt(ratingText, 10);
  if (!Number.isFinite(rating)) return { ok: false, reason: 'no rating' };
  const themes = [...new Set(themesText.trim().split(/\s+/).map((t) => LICHESS_THEME_MAP[t]).filter(Boolean))];
  for (const t of detectAdvancedMotifs(played.fens[1], moves.slice(1), { fen, blunder: moves[0] })) if (DETECTED_ONLY.includes(t) && !themes.includes(t)) themes.push(t);
  if (!themes.length) return { ok: false, reason: 'no supported theme' };
  if (themes.includes('fork') && played.moves[1]?.piece === 'n') themes.push('knight-fork');
  void popularityText; void playsText;
  return { ok: true, puzzle: { id: `li-${id}`, fen: played.fens[1], solution: moves.slice(1), themes, rating, plies: parseInt(fen.split(' ')[5] ?? '1', 10) * 2, source: 'lichess', lastMove: moves[0] } };
}

export interface ImportFilter { min: number; max: number; minPopularity: number; minPlays: number; themes?: string[] }
/** Quality filter on the raw CSV columns, applied before the (slower) rules check. */
export function passesFilter(line: string, f: ImportFilter): boolean {
  const cols = line.split(',');
  if (cols.length < 8) return false;
  const rating = parseInt(cols[3], 10), popularity = parseInt(cols[5], 10), plays = parseInt(cols[6], 10);
  if (!(rating >= f.min && rating <= f.max)) return false;
  if (!(popularity >= f.minPopularity && plays >= f.minPlays)) return false;
  // detected-only themes cannot be read from the CSV columns, so rows are let through for the slower check to decide
  if (f.themes?.length && !f.themes.some((t) => DETECTED_ONLY.includes(t))) { const mapped = cols[7].split(/\s+/).map((t) => LICHESS_THEME_MAP[t]); if (!f.themes.some((t) => mapped.includes(t))) return false; }
  return true;
}

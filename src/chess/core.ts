/**
 * Chess rules layer. All legality, FEN/PGN/SAN handling goes through chess.js;
 * this module adds geometry helpers and safe wrappers used everywhere else.
 */
import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js';

export { Chess };
export type { Color, Move, PieceSymbol, Square };

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
export const RANKS = ['1', '2', '3', '4', '5', '6', '7', '8'] as const;
export const ALL_SQUARES: Square[] = RANKS.flatMap((r) => FILES.map((f) => (f + r) as Square));

export const PIECE_NAME: Record<PieceSymbol, string> = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
export const PIECE_VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };

export const fileOf = (s: Square) => s.charCodeAt(0) - 97;
export const rankOf = (s: Square) => s.charCodeAt(1) - 49;
export const toSquare = (file: number, rank: number) => (FILES[file] + RANKS[rank]) as Square;
export const onBoard = (file: number, rank: number) => file >= 0 && file < 8 && rank >= 0 && rank < 8;
export const other = (c: Color): Color => (c === 'w' ? 'b' : 'w');
export const isLightSquare = (s: Square) => (fileOf(s) + rankOf(s)) % 2 === 1;
export const sideName = (c: Color) => (c === 'w' ? 'White' : 'Black');

/** Returns a Chess instance or null when the FEN is not a legal, playable position. */
export function tryChess(fen: string): Chess | null {
  try {
    return new Chess(fen);
  } catch {
    return null;
  }
}

export interface FenProblem {
  ok: boolean;
  error?: string;
}

/** Stricter than chess.js: also rejects positions where the side NOT to move is in check. */
export function validatePosition(fen: string): FenProblem {
  let c: Chess;
  try {
    c = new Chess(fen);
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
  const turn = c.turn();
  const enemyKing = findKing(c, other(turn));
  if (!enemyKing) return { ok: false, error: 'Missing king' };
  if (c.isAttacked(enemyKing, turn)) return { ok: false, error: 'Side not to move is in check' };
  for (const s of ALL_SQUARES) {
    const p = c.get(s);
    if (p && p.type === 'p' && (rankOf(s) === 0 || rankOf(s) === 7)) return { ok: false, error: `Pawn on back rank (${s})` };
  }
  return { ok: true };
}

export function findKing(c: Chess, color: Color): Square | null {
  for (const s of ALL_SQUARES) {
    const p = c.get(s);
    if (p && p.type === 'k' && p.color === color) return s;
  }
  return null;
}

export interface Placed {
  square: Square;
  type: PieceSymbol;
  color: Color;
}

export function pieces(c: Chess, color?: Color): Placed[] {
  const out: Placed[] = [];
  for (const s of ALL_SQUARES) {
    const p = c.get(s);
    if (p && (!color || p.color === color)) out.push({ square: s, type: p.type, color: p.color });
  }
  return out;
}

/** Play a SAN (or UCI) move leniently; returns null when illegal instead of throwing. */
export function tryMove(c: Chess, move: string | { from: string; to: string; promotion?: string }): Move | null {
  try {
    if (typeof move === 'string' && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(move)) {
      return c.move({ from: move.slice(0, 2), to: move.slice(2, 4), promotion: move[4] });
    }
    return c.move(move as string);
  } catch {
    return null;
  }
}

export const uciOf = (m: Pick<Move, 'from' | 'to' | 'promotion'>) => m.from + m.to + (m.promotion ?? '');

/** Strip check/mate/annotation suffixes so "Nf3+!" and "Nf3" compare equal. */
export const normSan = (san: string) => san.replace(/[+#?!]/g, '').replace(/^0-0-0$/, 'O-O-O').replace(/^0-0$/, 'O-O').trim();

/** Parse a move-text string such as "1.e4 e5 2.Nf3" or "1...Nf6 2.Bg5" into SAN tokens. */
export function sanTokens(text: string): string[] {
  return text
    .replace(/\{[^}]*\}/g, ' ')
    .replace(/\d+\.(\.\.)?/g, ' ')
    .replace(/\.\.\./g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t && !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(t));
}

export interface LineResult {
  ok: boolean;
  moves: Move[];
  fens: string[]; // fens[0] = start, fens[i] = after move i
  error?: string;
}

/** Validate a whole line (SAN or UCI tokens) from a position. Never throws. */
export function playLine(fen: string, line: string | string[]): LineResult {
  const c = tryChess(fen);
  if (!c) return { ok: false, moves: [], fens: [], error: `Illegal FEN: ${fen}` };
  const tokens = Array.isArray(line) ? line : sanTokens(line);
  const moves: Move[] = [];
  const fens = [c.fen()];
  for (const t of tokens) {
    const m = tryMove(c, t);
    if (!m) return { ok: false, moves, fens, error: `Illegal move "${t}" after ${moves.map((x) => x.san).join(' ') || 'start'} (position ${c.fen()})` };
    moves.push(m);
    fens.push(c.fen());
  }
  return { ok: true, moves, fens };
}

/** FEN reached after playing a line from the initial position (authoring helper). */
export function fenAfter(line: string, from: string = START_FEN): string {
  const r = playLine(from, line);
  if (!r.ok) throw new Error(r.error);
  return r.fens[r.fens.length - 1];
}

/** Human description: "Move the knight from g1 to f3." */
export function describeMove(m: Move): string {
  const name = PIECE_NAME[m.piece];
  if (m.isKingsideCastle()) return 'Castle kingside: the king goes to g-file safety and the rook comes to the f-file.';
  if (m.isQueensideCastle()) return 'Castle queenside: the king goes to the c-file and the rook comes to the d-file.';
  let s = `Move the ${name} from ${m.from} to ${m.to}`;
  if (m.isEnPassant()) s += ', capturing the pawn en passant';
  else if (m.captured) s += `, capturing the ${PIECE_NAME[m.captured]}`;
  if (m.promotion) s += ` and promoting to a ${PIECE_NAME[m.promotion]}`;
  if (m.san.endsWith('#')) s += ' — checkmate';
  else if (m.san.endsWith('+')) s += ', giving check';
  return s + '.';
}

export type MoveNature = 'capture' | 'check' | 'checkmate' | 'castle' | 'promotion' | 'quiet';
export function moveNature(m: Move): MoveNature[] {
  const out: MoveNature[] = [];
  if (m.san.endsWith('#')) out.push('checkmate');
  else if (m.san.endsWith('+')) out.push('check');
  if (m.captured) out.push('capture');
  if (m.promotion) out.push('promotion');
  if (m.isKingsideCastle() || m.isQueensideCastle()) out.push('castle');
  if (!out.length) out.push('quiet');
  return out;
}

/** Format a line with move numbers starting from the given FEN. */
export function formatLine(fen: string, sans: string[]): string {
  const parts = fen.split(' ');
  let num = parseInt(parts[5] ?? '1', 10) || 1;
  let white = parts[1] === 'w';
  const out: string[] = [];
  sans.forEach((san, i) => {
    if (white) out.push(`${num}.${san}`);
    else {
      out.push(i === 0 ? `${num}...${san}` : san);
      num++;
    }
    white = !white;
  });
  return out.join(' ');
}

/** Convert UCI moves to SAN from a position; stops at the first illegal move. */
export function uciLineToSan(fen: string, ucis: string[]): string[] {
  const c = tryChess(fen);
  if (!c) return [];
  const out: string[] = [];
  for (const u of ucis) {
    const m = tryMove(c, u);
    if (!m) break;
    out.push(m.san);
  }
  return out;
}

export function gameStatus(c: Chess): { over: boolean; result?: '1-0' | '0-1' | '1/2-1/2'; reason?: string } {
  if (c.isCheckmate()) return { over: true, result: c.turn() === 'w' ? '0-1' : '1-0', reason: 'checkmate' };
  if (c.isStalemate()) return { over: true, result: '1/2-1/2', reason: 'stalemate' };
  if (c.isInsufficientMaterial()) return { over: true, result: '1/2-1/2', reason: 'insufficient material' };
  if (c.isThreefoldRepetition()) return { over: true, result: '1/2-1/2', reason: 'threefold repetition' };
  if (c.isDrawByFiftyMoves()) return { over: true, result: '1/2-1/2', reason: 'fifty-move rule' };
  return { over: false };
}

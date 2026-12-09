/**
 * Moving pieces without a pointer: a cursor that walks the squares, and moves typed as text.
 * Pure functions, so that the rules for what a typed move means can be tested on their own.
 */
import { PIECE_NAME, fileOf, normSan, rankOf, toSquare, type Chess, type Color, type Move, type Square } from '../chess/core';

export type TypedMove =
  | { kind: 'move'; move: Move }
  /** a pawn reaches the last rank and no piece was named: ask which */
  | { kind: 'promotion'; from: Square; to: Square }
  | { kind: 'ambiguous'; options: string[] }
  | { kind: 'none' };

const CASTLE_LONG = /^(0-0-0|o-o-o|ooo|000)$/i, CASTLE_SHORT = /^(0-0|o-o|oo|00)$/i;
/** drop what people leave out or add: check marks, the capture sign, the promotion sign, spaces and hyphens */
const loose = (s: string) => s.replace(/[+#!?\s]/g, '').replace(/[xX=:\-]/g, '');

/** every way a move may reasonably be written, without capture or promotion signs: Nf3 (even when a second knight could go there, so that the question can be asked), Ngf3, N1f3, Ng1f3, g1f3; exd5, ed5, e4d5; e8Q, e7e8q */
function spellings(m: Move): string[] {
  const san = loose(normSan(m.san));
  const promo = m.promotion ? m.promotion.toUpperCase() : '';
  const out = [san, m.from + m.to + promo];
  if (m.piece === 'p') { if (m.from[0] !== m.to[0]) out.push(m.from[0] + m.to + promo); }
  else if (m.piece !== 'k' || !/^O/.test(m.san)) { const p = m.piece.toUpperCase(); out.push(p + m.to, p + m.from[0] + m.to, p + m.from[1] + m.to, p + m.from + m.to); }
  return out;
}

/**
 * What a typed text means in this position. Accepts standard notation (Nf3, exd5, O-O, e8=Q), coordinates (g1f3, e7e8q)
 * and the usual shortcuts (ed5, nf3, 0-0). A capital B is a bishop and a small b is the b-pawn whenever both would fit.
 */
export function matchTypedMove(text: string, legal: Move[]): TypedMove {
  const raw = text.trim();
  if (!raw) return { kind: 'none' };
  const castle = CASTLE_LONG.test(raw) ? 'O-O-O' : CASTLE_SHORT.test(raw) ? 'O-O' : null;
  if (castle) { const m = legal.find((x) => normSan(x.san) === castle); return m ? { kind: 'move', move: m } : { kind: 'none' }; }
  const t = loose(raw);
  if (!t) return { kind: 'none' };
  const pick = (ms: Move[]): TypedMove | null => {
    if (!ms.length) return null;
    const distinct = [...new Map(ms.map((m) => [m.from + m.to + (m.promotion ?? ''), m])).values()];
    if (distinct.length === 1) return { kind: 'move', move: distinct[0] };
    // the same pawn move with four different promotions: the piece was not named
    if (distinct.every((m) => m.promotion && m.from === distinct[0].from && m.to === distinct[0].to)) return { kind: 'promotion', from: distinct[0].from, to: distinct[0].to };
    return { kind: 'ambiguous', options: distinct.map((m) => normSan(m.san)) };
  };
  // as written first (so that Bc3 and bc3 stay apart), then without regard to capitals
  const exact = pick(legal.filter((m) => spellings(m).includes(t)));
  if (exact) return exact;
  const lower = t.toLowerCase();
  const anyCase = pick(legal.filter((m) => spellings(m).some((s) => s.toLowerCase() === lower)));
  if (anyCase) return anyCase;
  // a promotion typed without its piece: e8, exd8, e7e8
  const bare = pick(legal.filter((m) => m.promotion && spellings(m).some((s) => s.slice(0, -1).toLowerCase() === lower)));
  return bare ?? { kind: 'none' };
}

/** the square one step away in the direction of an arrow key, as the board is shown; null at the edge */
export function stepSquare(sq: Square, key: string, orientation: Color): Square | null {
  const d = key === 'ArrowUp' ? [0, 1] : key === 'ArrowDown' ? [0, -1] : key === 'ArrowLeft' ? [-1, 0] : key === 'ArrowRight' ? [1, 0] : null;
  if (!d) return null;
  const k = orientation === 'w' ? 1 : -1;
  const f = fileOf(sq) + d[0] * k, r = rankOf(sq) + d[1] * k;
  return f < 0 || f > 7 || r < 0 || r > 7 ? null : toSquare(f, r);
}

/** "e4, white pawn" or "e5, empty": what a screen reader says when the cursor arrives */
export function describeSquare(chess: Chess | null, sq: Square): string {
  const p = chess?.get(sq);
  return p ? `${sq}, ${p.color === 'w' ? 'white' : 'black'} ${PIECE_NAME[p.type]}` : `${sq}, empty`;
}

/** characters that can be part of a typed move */
export const isMoveChar = (key: string) => key.length === 1 && /[a-hA-H1-8nbrqkNBRQKoO0xX=\-+#]/.test(key);

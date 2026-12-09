/**
 * What a pawn gives up when it moves. Everything here is read off the board, with no engine: the squares the pawn
 * guarded before and after, and, given the line an engine found against the move, which of the pawn's old jobs
 * that line exploits. Used by the "is this pawn move safe?" practice set and by the script that builds it.
 */
import { Chess, FILES, PIECE_NAME, findKing, uciLineToSan, type Color, type Move, type Square } from './core';

const sq = (f: number, r: number): Square | null => (f >= 0 && f < 8 && r >= 1 && r <= 8 ? ((FILES[f] + r) as Square) : null);
/** the squares a pawn of this colour on this square attacks */
export function pawnGuards(square: string, color: Color): Square[] {
  const f = FILES.indexOf(square[0] as (typeof FILES)[number]), r = +square[1] + (color === 'w' ? 1 : -1);
  return [sq(f - 1, r), sq(f + 1, r)].filter((s): s is Square => !!s);
}
/** squares strictly between two squares on a rank, file or diagonal (empty when they are not on one line) */
export function between(a: string, b: string): Square[] {
  const fa = FILES.indexOf(a[0] as (typeof FILES)[number]), ra = +a[1], fb = FILES.indexOf(b[0] as (typeof FILES)[number]), rb = +b[1];
  if (!(fa === fb || ra === rb || Math.abs(fa - fb) === Math.abs(ra - rb)) || a === b) return [];
  const df = Math.sign(fb - fa), dr = Math.sign(rb - ra); const out: Square[] = [];
  for (let f = fa + df, r = ra + dr; f !== fb || r !== rb; f += df, r += dr) out.push((FILES[f] + r) as Square);
  return out;
}

export interface PawnMoveView {
  san: string; from: Square; to: Square; color: Color;
  /** what the pawn guarded from its old square: each square, and the piece of its own side standing there, if any */
  before: { square: Square; piece?: string }[];
  after: { square: Square; piece?: string }[];
}
export function pawnMoveView(fen: string, uci: string): PawnMoveView | null {
  let c: Chess, m: Move;
  try { c = new Chess(fen); m = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }); } catch { return null; }
  if (m.piece !== 'p') return null;
  const b0 = new Chess(fen);
  const look = (board: Chess, squares: Square[]) => squares.map((s) => { const p = board.get(s); return { square: s, piece: p && p.color === m.color && p.type !== 'k' ? PIECE_NAME[p.type] : undefined }; });
  return { san: m.san, from: m.from, to: m.to, color: m.color, before: look(b0, pawnGuards(m.from, m.color)), after: look(c, pawnGuards(m.to, m.color)) };
}

export type PawnCost = 'unguarded-piece' | 'unguarded-square' | 'opened-line' | 'pawn-lost';
export interface PawnMoveReason { cls: PawnCost; text: string }

/**
 * Given a pawn move and the line an engine plays against it (the opponent's reply first), say which of the pawn's
 * old jobs the line exploits. Returns null when the line has no such connection with the pawn that can be read off
 * the board: the move may still be bad, but not for a reason this function can state honestly.
 */
export function pawnMoveReason(fen: string, uci: string, refutation: string[]): PawnMoveReason | null {
  const v = pawnMoveView(fen, uci);
  if (!v || !refutation.length) return null;
  const c = new Chess(fen); c.move({ from: v.from, to: v.to, promotion: uci[4] });
  const sans = uciLineToSan(c.fen(), refutation);
  if (!sans.length) return null;
  const guarded = v.before.map((g) => g.square);
  const mover = v.color;
  let found: PawnMoveReason | null = null;
  for (let i = 0; i < Math.min(refutation.length, 3) && !found; i++) {
    const u = refutation[i]; let r: Move;
    try { r = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { break; }
    if (i % 2 === 1) continue; // the pawn-mover's own replies
    const first = i === 0; const lead = first ? `The reply ${r.san}` : `In the line that follows, ${r.san}`;
    if (guarded.includes(r.to)) {
      if (r.captured && r.captured !== 'p') found = { cls: 'unguarded-piece', text: `${lead} takes the ${PIECE_NAME[r.captured]} on ${r.to}, which the pawn was defending from ${v.from}.` };
      else if (!r.captured) found = { cls: 'unguarded-square', text: `${lead} puts a ${PIECE_NAME[r.piece]} on ${r.to}, a square the pawn guarded from ${v.from}.` };
    }
    if (!found && r.piece !== 'n' && r.piece !== 'k' && r.piece !== 'p' && between(r.from, r.to).includes(v.from)) {
      found = { cls: 'opened-line', text: `${lead} runs through ${v.from}, the square the pawn has just left.` };
    }
    if (!found && c.inCheck() && c.turn() === mover) {
      // a check along a line that used to be closed by the pawn
      const k = findKing(c, mover);
      const through = k ? c.board().flat().some((p) => p && p.color !== mover && (p.type === 'b' || p.type === 'r' || p.type === 'q') && sliderSees(c, p.square, p.type, k) && between(p.square, k).includes(v.from)) : false;
      if (through) found = { cls: 'opened-line', text: `${lead} gives check along a line that ran through ${v.from}, the square the pawn has just left.` };
    }
    if (!found && first && r.captured === 'p' && r.to === v.to) found = { cls: 'pawn-lost', text: `${lead} takes the pawn itself. On ${v.to} it had walked away from its defenders.` };
  }
  return found;
}

function sliderSees(c: Chess, from: Square, type: 'b' | 'r' | 'q', to: Square): boolean {
  const path = between(from, to);
  const fa = from.charCodeAt(0), fb = to.charCodeAt(0), ra = from.charCodeAt(1), rb = to.charCodeAt(1);
  const straight = fa === fb || ra === rb, diagonal = Math.abs(fa - fb) === Math.abs(ra - rb);
  if (!(straight || diagonal) || from === to) return false;
  if ((type === 'b' && !diagonal) || (type === 'r' && !straight)) return false;
  return path.every((s) => !c.get(s));
}

const list = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
/** one sentence on what the pawn guarded before and guards now */
export function describeGuards(v: PawnMoveView): string {
  const name = (g: { square: Square; piece?: string }) => (g.piece ? `the ${g.piece} on ${g.square}` : g.square);
  return `From ${v.from} the pawn guarded ${list(v.before.map(name))}. From ${v.to} it guards ${list(v.after.map(name))}, and it cannot go back.`;
}

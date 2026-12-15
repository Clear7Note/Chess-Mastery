/**
 * Step back and forward through the moves that were made on a board.
 *
 * A board that accepts a move and then shows the result leaves the learner with the position after the
 * move and no way to see the one before it. Every such board gives its moves to a ReplayBar: the position
 * it started from, then one entry per move. The bar only chooses which entry is shown; the board that owns
 * it decides what that means (which position, which last-move highlight).
 */
import { useMemo, useState, type ReactNode } from 'react';
import { Chess, tryChess, type Move, type Square } from '../chess/core';
import { Icon } from './kit';

export interface ReplayPly {
  /** the position shown for this entry */
  fen: string;
  /** what the entry is called in the list: "Position" for the start, "15.Qe2" or "15…Nf6" for a move */
  label: string;
  /** the move that led here, for the last-move highlight; absent for the starting position */
  from?: Square;
  to?: Square;
  /** who made the move, where it matters to say so ("You", "Lesson") */
  who?: string;
}

/** "15.Qe2" for a White move and "15…Nf6" for a Black move played from `fenBefore` */
export function plyLabel(fenBefore: string, san: string): string {
  const parts = fenBefore.split(' ');
  const n = parseInt(parts[5] ?? '1', 10) || 1;
  return parts[1] === 'b' ? `${n}…${san}` : `${n}.${san}`;
}

/** one entry for a move that has already been made with chess.js */
export function plyOf(move: Pick<Move, 'before' | 'after' | 'san' | 'from' | 'to'>, who?: string): ReplayPly {
  return { fen: move.after, label: plyLabel(move.before, move.san), from: move.from, to: move.to, who };
}

/** the entries for a line played from one position: the position itself, then one per move. Stops at the first illegal move. */
export function linePlies(fen: string, sans: string[], startLabel = 'Position'): ReplayPly[] {
  const out: ReplayPly[] = [{ fen, label: startLabel }];
  const c = tryChess(fen);
  if (!c) return out;
  for (const san of sans) {
    let m: Move | null = null;
    try { m = c.move(san); } catch { m = null; }
    if (!m) break;
    out.push(plyOf(m));
  }
  return out;
}

/** the same for moves in from-to form (e2e4, e7e8q) */
export function uciPlies(fen: string, ucis: string[], startLabel = 'Position'): ReplayPly[] {
  const out: ReplayPly[] = [{ fen, label: startLabel }];
  let c: Chess;
  try { c = new Chess(fen); } catch { return out; }
  for (const u of ucis) {
    let m: Move | null = null;
    try { m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { m = null; }
    if (!m) break;
    out.push(plyOf(m));
  }
  return out;
}

/** the last-move highlight of an entry, in the form the boards take */
export const plyLast = (p: ReplayPly | undefined): { from: Square; to: Square } | null => (p?.from && p.to ? { from: p.from, to: p.to } : null);

export function ReplayBar({ plies, index, onIndex, title = 'Replay', hint }: {
  plies: ReplayPly[];
  /** the entry shown now */
  index: number;
  onIndex: (i: number) => void;
  title?: string;
  /** one short line under the moves, for example what a move on the board does while an earlier position is shown */
  hint?: string;
}) {
  if (plies.length < 2) return null;
  const last = plies.length - 1;
  const i = Math.max(0, Math.min(last, index));
  const go = (n: number) => onIndex(Math.max(0, Math.min(last, n)));
  return (
    <div className="replay" data-testid="replay" data-index={i} data-count={plies.length} role="group" aria-label="Replay the moves"
      onKeyDown={(e) => {
        // arrow keys step through the moves while the bar has the focus, and do not reach a page that uses them for something else
        if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); go(i - 1); }
        if (e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); go(i + 1); }
      }}>
      <div className="replay-row">
        <span className="replay-title">{title}</span>
        <button className="btn sm icon-only" onClick={() => go(0)} disabled={i === 0} aria-label="Back to the starting position" title="Starting position" data-testid="replay-first"><Icon name="first" size={14} /></button>
        <button className="btn sm icon-only" onClick={() => go(i - 1)} disabled={i === 0} aria-label="Back one move" title="Back one move" data-testid="replay-prev"><Icon name="left" size={14} /></button>
        <button className="btn sm icon-only" onClick={() => go(i + 1)} disabled={i === last} aria-label="Forward one move" title="Forward one move" data-testid="replay-next"><Icon name="right" size={14} /></button>
        <button className="btn sm icon-only" onClick={() => go(last)} disabled={i === last} aria-label="Forward to the last move" title="Last move" data-testid="replay-last"><span style={{ display: 'inline-flex', transform: 'scaleX(-1)' }}><Icon name="first" size={14} /></span></button>
      </div>
      <div className="movelist replay-moves">
        {plies.map((p, k) => (
          <button key={k} type="button" className={`mv${k === i ? ' cur' : ''}`} onClick={() => go(k)} aria-current={k === i ? 'step' : undefined} data-testid={`replay-move-${k}`}>
            {p.who ? <span className="replay-who">{p.who}: </span> : null}{p.label}
          </button>
        ))}
      </div>
      {hint && <p className="tiny muted" style={{ margin: 0 }}>{hint}</p>}
    </div>
  );
}

/**
 * For a board that shows where a line ends: the same position by default, and a bar to step through the line move by move.
 * `ucis` is the line in from-to form, or null when no line is shown (then `view` is null and the caller shows its own position).
 */
export function useLineReplay(fen: string, ucis: string[] | null | undefined, hint?: string): { view: { fen: string; last: { from: Square; to: Square } | null } | null; bar: ReactNode } {
  const key = ucis ? ucis.join(' ') : null;
  const plies = useMemo(() => (key === null ? null : uciPlies(fen, key ? key.split(' ') : [])), [fen, key]);
  // the entry chosen, remembered together with the line it belongs to, so that showing another line starts at that line's end
  const [at, setAt] = useState<{ key: string; i: number } | null>(null);
  if (!plies || key === null) return { view: null, bar: null };
  const last = plies.length - 1;
  const i = at && at.key === key ? Math.min(at.i, last) : last;
  return {
    view: { fen: plies[i].fen, last: plyLast(plies[i]) },
    bar: plies.length > 1 ? <ReplayBar plies={plies} index={i} onIndex={(n) => setAt({ key, i: n })} title="The line, move by move" hint={hint} /> : null,
  };
}

import { useCallback, useEffect, useRef, useState } from 'react';
import type { BoardMove } from '../../board/Board';
import { describeMove, moveNature, type Move, type Square } from '../../chess/core';
import type { CompiledStep } from '../../content/compile';
import type { Beat, Lesson, MoveExplanation, Verdict } from '../../content/schema';
import { Rich } from '../../ui/kit';
import type { ReplayPly } from '../../ui/Replay';

export interface BoardView {
  fen: string;
  ann?: string[];
  lastMove?: { from: Square; to: Square } | null;
  locked?: boolean;
  hidePieces?: boolean;
  select?: { chosen: Square[]; onToggle: (s: Square) => void } | null;
  /** the moves made on the board in this step, so that they can be stepped through under the board; `index` is the entry shown now */
  replay?: { plies: ReplayPly[]; index: number; go: (i: number | null) => void; hint?: string } | null;
}
export interface StepResult { ok: boolean; firstTry: boolean; hints: number }
export interface Advance { label: string; fn: () => void }

export interface StepProps {
  cs: CompiledStep;
  lesson: Lesson;
  depth: 'quick' | 'full' | 'deep';
  overlays: boolean;
  engineOn: boolean;
  done: boolean;
  setView(v: BoardView): void;
  setMoveHandler(fn: ((m: BoardMove) => void) | null): void;
  setAdvance(a: Advance | null): void;
  complete(result?: StepResult): void;
  exploreLine(fen: string, moves: string[]): void;
}

export const VERDICT: Record<Verdict, { label: string; tone: string }> = {
  best: { label: 'Best', tone: 'good' }, good: { label: 'Also strong', tone: 'good' }, playable: { label: 'Playable', tone: 'control' },
  inferior: { label: 'Natural but inferior', tone: 'key' }, mistake: { label: 'Mistake', tone: 'danger' }, 'wrong-plan': { label: 'Wrong plan', tone: 'plan' },
};

/** Progressive, synchronized narration. Returns which beat is active so its annotations can be shown. */
export function useBeats(beats: Beat[] | undefined, startAll = false) {
  const list = beats ?? [];
  const [shown, setShown] = useState(startAll ? list.length : Math.min(1, list.length));
  const [active, setActive] = useState(startAll ? Math.max(0, list.length - 1) : 0);
  const allShown = shown >= list.length;
  const next = useCallback(() => { setShown((s) => { const n = Math.min(list.length, s + 1); setActive(n - 1); return n; }); }, [list.length]);
  return { list, shown, active, setActive, allShown, next, ann: list[active]?.ann };
}

export function Beats({ b }: { b: ReturnType<typeof useBeats> }) {
  const endRef = useRef<HTMLDivElement>(null);
  useEffect(() => { endRef.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }); }, [b.shown]);
  if (!b.list.length) return null;
  return (
    <div className="stack" style={{ gap: 2 }}>
      {b.list.slice(0, b.shown).map((beat, i) => (
        <div key={i} className={`beat${i === b.active ? ' active' : i < b.active ? ' past' : ''} fade-in`} onClick={() => b.setActive(i)} role="button" tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'Enter') b.setActive(i); }} aria-current={i === b.active}>
          <Rich text={beat.text} />
        </div>
      ))}
      <div ref={endRef} />
    </div>
  );
}

const FIELDS: { key: keyof MoveExplanation; label: string }[] = [
  { key: 'purpose', label: 'Immediate purpose' }, { key: 'strategic', label: 'Strategic purpose' }, { key: 'changes', label: 'What it changes' },
  { key: 'tactics', label: 'Tactics' }, { key: 'opponent', label: "The opponent's view" }, { key: 'pattern', label: 'Pattern to remember' },
  { key: 'exceptions', label: 'When it fails' }, { key: 'thinking', label: 'How to find it yourself' },
];

/** The move explanation engine: one explanation, three depths. */
export function MoveExplain({ move, fen, ex, depth, onTry }: { move: Move; fen: string; ex?: MoveExplanation; depth: 'quick' | 'full' | 'deep'; onTry: (fen: string, moves: string[]) => void }) {
  const nature = moveNature(move);
  return (
    <div className="card flat fade-in" data-testid="move-explain">
      <div className="row" style={{ marginBottom: 6 }}>
        <span className="san" style={{ fontSize: '1.15rem' }}>{move.san}</span>
        {nature.map((n) => <span key={n} className={`chip ${n === 'capture' || n === 'check' || n === 'checkmate' ? 'danger' : ''}`}>{n}</span>)}
      </div>
      <p className="muted small" style={{ marginBottom: 8 }}>{describeMove(move)}</p>
      {ex && (
        <div className="ex-grid">
          <p><Rich text={ex.quick} /></p>
          {depth !== 'quick' && FIELDS.map((f) => (ex[f.key] ? <div key={f.key}><h4>{f.label}</h4><p><Rich text={ex[f.key] as string} /></p></div> : null))}
          {depth !== 'quick' && !!ex.alternatives?.length && (
            <div>
              <h4>Alternatives</h4>
              {ex.alternatives.map((a) => (
                <div className="alt-row" key={a.san}>
                  <button className="btn sm" onClick={() => onTry(fen, a.line ? lineTokens(a.line) : [a.san])} title="Play this move on the board">{a.san}</button>
                  <div><span className={`chip ${VERDICT[a.verdict].tone}`}>{VERDICT[a.verdict].label}</span> <Rich text={a.text} /></div>
                </div>
              ))}
            </div>
          )}
          {depth === 'deep' && ex.deep && (
            <div>
              <h4>Deep analysis</h4>
              {ex.deep.text && <p><Rich text={ex.deep.text} /></p>}
              {ex.deep.lines?.map((l) => (
                <div className="alt-row" key={l.name}>
                  <button className="btn sm" onClick={() => onTry(fen, lineTokens(l.moves))}>Play</button>
                  <div><b>{l.name}:</b> <span className="san">{l.moves}</span> — <Rich text={l.verdict} /></div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export const lineTokens = (line: string) => line.replace(/\d+\.(\.\.)?/g, ' ').replace(/\.\.\./g, ' ').split(/\s+/).filter(Boolean);

export function HintBar({ hints, shown, onHint, onReveal, canReveal }: { hints: string[]; shown: number; onHint: () => void; onReveal?: () => void; canReveal?: boolean }) {
  const LEVELS = ['Where to look', 'The idea', 'Candidate moves', 'Narrow it down'];
  return (
    <div className="stack" style={{ gap: 6 }}>
      {hints.slice(0, shown).map((h, i) => <div key={i} className="note fade-in"><b className="tiny" style={{ display: 'block', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Hint {i + 1} · {LEVELS[Math.min(i, 3)]}</b><Rich text={h} /></div>)}
      <div className="row between">
        <div className="row">
          {shown < hints.length && <button className="btn sm" onClick={onHint} data-testid="hint-btn">Hint ({shown}/{hints.length} used)</button>}
          {onReveal && (shown >= hints.length || canReveal) && <button className="btn sm ghost" onClick={onReveal}>Show me the answer</button>}
        </div>
        <div className="hint-steps" aria-hidden="true">{hints.map((_, i) => <i key={i} className={i < shown ? 'on' : ''} />)}</div>
      </div>
    </div>
  );
}

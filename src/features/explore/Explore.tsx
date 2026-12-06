/**
 * Variation exploration: play any move on any teaching board and get an honest, engine- and rules-backed
 * account of what it does — without leaving the page and without losing your place.
 */
import { useCallback, useMemo, useState } from 'react';
import { formatLine, tryChess, uciLineToSan, type Move } from '../../chess/core';
import { describeChange, whatChanged } from '../../chess/insight';
import { addLine, addMove, mainline, newTree, pathTo, type Tree } from '../../chess/tree';
import { useEngineStatus, restartEngine } from '../../engine/browser';
import { useJudgement } from '../../engine/hooks';
import type { MoveQuality } from '../../engine/judge';
import { describeScore, formatScore } from '../../engine/uci';
import { Icon } from '../../ui/kit';

export interface Explorer {
  active: boolean;
  tree: Tree | null;
  at: number;
  fen: string | null;
  lastMove: { from: string; to: string } | null;
  start(fen: string, move: { from: string; to: string; promotion?: string } | string): boolean;
  play(move: { from: string; to: string; promotion?: string } | string): boolean;
  /** load a whole line and stand on its first move, so it can be stepped through */
  startLine(fen: string, moves: string[]): boolean;
  goto(id: number): void;
  back(): void;
  exit(): void;
}

export function useExplorer(): Explorer {
  const [state, setState] = useState<{ tree: Tree; at: number } | null>(null);
  const start = useCallback((fen: string, move: Parameters<Explorer['start']>[1]) => {
    const r = addMove(newTree(fen), 0, move);
    if (!r) return false;
    setState({ tree: r.tree, at: r.id });
    return true;
  }, []);
  const play = useCallback((move: Parameters<Explorer['play']>[0]) => {
    let ok = false;
    setState((s) => { if (!s) return s; const r = addMove(s.tree, s.at, move); if (!r) return s; ok = true; return { tree: r.tree, at: r.id }; });
    return ok;
  }, []);
  const startLine = useCallback((fen: string, moves: string[]) => {
    const first = addMove(newTree(fen), 0, moves[0]);
    if (!first) return false;
    const rest = addLine(first.tree, first.id, moves.slice(1));
    setState({ tree: rest.tree, at: first.id });
    return true;
  }, []);
  const node = state ? state.tree.nodes[state.at] : null;
  return {
    active: !!state, tree: state?.tree ?? null, at: state?.at ?? 0, fen: node?.fen ?? null,
    lastMove: node?.from && node?.to ? { from: node.from, to: node.to } : null,
    start, play, startLine,
    goto: (id) => setState((s) => (s && s.tree.nodes[id] ? { ...s, at: id } : s)),
    back: () => setState((s) => { if (!s) return s; const p = s.tree.nodes[s.at].parent; return p === null ? s : { ...s, at: p }; }),
    exit: () => setState(null),
  };
}

export const QUALITY_TEXT: Record<MoveQuality, { label: string; tone: string; text: string }> = {
  best: { label: 'Sound', tone: 'good', text: 'As good as anything in the position.' },
  good: { label: 'Good', tone: 'good', text: 'A good move. The engine sees a slightly more precise option, but the difference is small.' },
  inaccuracy: { label: 'Playable', tone: 'key', text: 'Playable, but it gives a little away.' },
  mistake: { label: 'Mistake', tone: 'danger', text: 'This hands the opponent a clear advantage.' },
  blunder: { label: 'Serious error', tone: 'danger', text: 'With correct play this loses material or the game.' },
};

export function EngineBadge() {
  const { status, error } = useEngineStatus();
  if (status === 'failed') return <span className="chip danger" title={error}>Engine unavailable <button className="linklike" onClick={() => restartEngine().catch(() => {})}>retry</button></span>;
  return <span className="chip"><span className={`status-dot ${status}`} /> {status === 'ready' ? 'Stockfish ready' : status === 'loading' ? 'Engine loading…' : 'Engine idle'}</span>;
}

/** Explains the move that led to the current exploration node. */
export function ExplorePanel({ ex, engine = true, reference, onExit, onSave, onAsk, exitLabel = 'Return to lesson' }: {
  ex: Explorer; engine?: boolean; reference?: { san: string; label: string } | null; onExit: () => void; onSave?: (fen: string, line: string) => void; onAsk?: (fen: string, question: string) => void; exitLabel?: string;
}) {
  const path = useMemo(() => (ex.tree ? pathTo(ex.tree, ex.at) : []), [ex.tree, ex.at]);
  const node = path[path.length - 1];
  const parent = path.length > 1 ? path[path.length - 2] : null;
  const uci = node?.from && node?.to ? node.from + node.to + (node.san?.includes('=') ? node.san.split('=')[1][0].toLowerCase() : '') : null;
  const { result, failed } = useJudgement(parent?.fen ?? null, uci, engine);
  const change = useMemo(() => (parent && node?.san ? whatChanged(parent.fen, node.san) : null), [parent, node]);
  const facts = change ? describeChange(change) : [];
  if (!ex.tree || !node) return null;
  const rootFen = ex.tree.nodes[ex.tree.root].fen;
  const sans = path.slice(1).map((n) => n.san!);
  const status = tryChess(node.fen);
  const over = status?.isCheckmate() ? 'Checkmate.' : status?.isStalemate() ? 'Stalemate — a draw.' : status?.isDraw() ? 'Drawn position.' : null;
  const replySan = result ? uciLineToSan(node.fen, result.played.pv.slice(1, 2))[0] : null;
  const bestLine = result && parent ? uciLineToSan(parent.fen, result.best.pv.slice(0, 5)) : [];
  const playedLine = result && parent ? uciLineToSan(parent.fen, result.played.pv.slice(0, 6)) : [];
  const q = result ? QUALITY_TEXT[result.quality] : null;
  const siblings = parent ? parent.children.map((id) => ex.tree!.nodes[id]) : [];
  const ahead = mainline(ex.tree, ex.at);

  return (
    <div className="card fade-in" data-testid="explore-panel" style={{ borderColor: 'var(--tone-plan)' }}>
      <div className="step-kind">
        <span className="chip plan"><Icon name="branch" size={14} /> Exploring your idea</span>
        <button className="btn sm" onClick={onExit}>{exitLabel}</button>
      </div>
      <div className="movelist" aria-label="Explored line">
        {path.slice(1).map((n, i) => <span key={n.id} className={`mv${n.id === ex.at ? ' cur' : ''}`} onClick={() => ex.goto(n.id)}>{formatLine(path[i].fen, [n.san!])}</span>)}
        {ahead.map((n, i) => <span key={n.id} className="mv faint" onClick={() => ex.goto(n.id)}>{formatLine(i === 0 ? node.fen : ahead[i - 1].fen, [n.san!])}</span>)}
        {ahead.length > 0 && <button className="btn sm" style={{ marginLeft: 6 }} onClick={() => ex.goto(ahead[0].id)} data-testid="explore-next">Next move <Icon name="right" size={14} /></button>}
      </div>
      {siblings.length > 1 && <div className="tiny muted">Other tries here: {siblings.filter((s) => s.id !== node.id).map((s) => <button key={s.id} className="linklike" style={{ marginRight: 8 }} onClick={() => ex.goto(s.id)}>{s.san}</button>)}</div>}
      <hr className="divider" />
      {over && <div className="note">{over}</div>}
      <div className="ex-grid">
        <div>
          <h4>What changed on the board</h4>
          <ul className="bullets small">{facts.map((f, i) => <li key={i}>{f}</li>)}</ul>
        </div>
        {engine && !failed && (
          <div>
            <h4>Engine check {result && <span className="faint">· depth {result.depth}</span>}</h4>
            {!result && <p className="muted small">Checking this move…</p>}
            {result && q && (
              <>
                <p><span className={`chip ${q.tone}`}>{q.label}</span> {q.text}</p>
                <p className="small">{describeScore(result.played)} <span className="eval-pill">{formatScore(result.played)}</span></p>
                {replySan && <p className="small">Strongest reply: <span className="san">{replySan}</span> <button className="btn sm" onClick={() => ex.play(result.played.pv[1])}>Play it</button></p>}
                {playedLine.length > 2 && <p className="small muted">A likely continuation: {formatLine(parent!.fen, playedLine)}</p>}
                {result.quality !== 'best' && bestLine.length > 0 && <p className="small">The engine prefers <span className="san">{bestLine[0]}</span> here ({formatScore(result.best)}): {formatLine(parent!.fen, bestLine)}</p>}
                {reference && path.length === 2 && <p className="small"><b>{reference.label}:</b> <span className="san">{reference.san}</span>{normEq(reference.san, node.san!) ? ' — that is the move you just played.' : ''}</p>}
              </>
            )}
          </div>
        )}
        {engine && failed && <p className="small muted">The engine could not be reached, so only rule-based facts are shown. The lesson itself does not depend on it.</p>}
        {!engine && <p className="small muted">Engine checks are switched off in settings; rule-based facts are shown.</p>}
      </div>
      <div className="row" style={{ marginTop: 10 }}>
        <button className="btn sm" onClick={ex.back} disabled={path.length <= 2}><Icon name="left" size={14} /> Back a move</button>
        {onSave && <button className="btn sm" onClick={() => onSave(node.fen, formatLine(rootFen, sans))}><Icon name="save" size={14} /> Save to notebook</button>}
        {onAsk && <button className="btn sm" onClick={() => onAsk(node.fen, `In this position I played ${sans.join(' ')}. What should I understand about it?`)}><Icon name="chat" size={14} /> Ask the coach</button>}
      </div>
      <p className="tiny faint" style={{ marginTop: 8, marginBottom: 0 }}>Keep moving pieces to go deeper. Your place in the lesson is saved.</p>
    </div>
  );
}

const normEq = (a: string, b: string) => a.replace(/[+#?!]/g, '') === b.replace(/[+#?!]/g, '');
export type { Move };

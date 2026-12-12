/** Practice items of the analysis-and-preparation module of the 2000–2200 stage: "find the turning move" and "which opening is this now?". */
import { useMemo, useRef, useState } from 'react';
import { AnnBoard } from '../../board/AnnBoard';
import { Chess, formatLine, tryMove, uciLineToSan, type Square } from '../../chess/core';
import type { TransposeQuestion, TurnStretch } from '../../content/practice';
import { Icon } from '../../ui/kit';
import type { ItemResult } from './PuzzlePlayer';

interface Common { onResult: (r: ItemResult) => void; onNext: () => void }
const NextBtn = ({ onNext }: { onNext: () => void }) => <button className="btn primary" onClick={onNext} data-testid="next-item">Next <Icon name="right" size={16} /></button>;
const NAME = { w: 'White', b: 'Black' } as const;
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const signed = (cp: number) => `${cp > 0 ? '+' : cp < 0 ? '−' : ''}${(Math.abs(cp) / 100).toFixed(1)}`;
const cost = (cp: number) => (cp < 10 ? 'nothing' : (cp / 100).toFixed(1));
/** every position along a line of UCI moves, with the move that led to it */
const walkUci = (fen: string, ucis: string[]) => { const c = new Chess(fen); const out: { fen: string; last: { from: Square; to: Square } | null }[] = [{ fen, last: null }]; for (const u of ucis) { const m = tryMove(c, u); if (!m) break; out.push({ fen: c.fen(), last: { from: m.from, to: m.to } }); } return out; };
/** the same for a line of SAN moves from the starting position */
const walkSan = (sans: string[]) => { const c = new Chess(); const out: { fen: string; last: { from: Square; to: Square } | null }[] = [{ fen: c.fen(), last: null }]; for (const s of sans) { try { const m = c.move(s); out.push({ fen: c.fen(), last: { from: m.from, to: m.to } }); } catch { break; } } return out; };

/**
 * Find the turning move. Five consecutive moves by one side, with the replies. One of the five cost 1.2 pawns or
 * more on the engine's count and each of the others 0.5 or less. The learner steps through and says which.
 */
export function TurnItem({ pos, onResult, onNext }: Common & { pos: TurnStretch }) {
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<null | number>(null);
  const [showBest, setShowBest] = useState(false);
  const t0 = useRef(Date.now());
  const col = (pos.fen.split(' ')[1] === 'b' ? 'b' : 'w') as 'w' | 'b';
  const who = NAME[col], other = NAME[col === 'w' ? 'b' : 'w'];
  const frames = useMemo(() => walkUci(pos.fen, pos.moves), [pos]);
  const sans = useMemo(() => uciLineToSan(pos.fen, pos.moves), [pos]);
  const num = parseInt(pos.fen.split(' ')[5] ?? '1', 10) || 1;
  const label = (k: number) => `${num + k}${col === 'w' ? '.' : '…'}${sans[2 * k]}`;
  const replyLabel = (k: number) => (col === 'w' ? `${num + k}…${sans[2 * k + 1]}` : `${num + k + 1}.${sans[2 * k + 1]}`);
  const turnFen = frames[2 * pos.turn]?.fen ?? pos.fen;
  const bestLine = useMemo(() => uciLineToSan(turnFen, pos.bestLine), [turnFen, pos]);
  const bestEnd = useMemo(() => walkUci(turnFen, pos.bestLine).slice(-1)[0], [turnFen, pos]);
  const choose = (k: number) => {
    if (picked !== null) return;
    setPicked(k); setAt(2 * pos.turn);
    onResult({ ok: k === pos.turn, firstTry: true, hints: 0, ms: Date.now() - t0.current });
  };
  const ok = picked === pos.turn;
  const view = showBest && bestEnd ? bestEnd : frames[Math.min(at, frames.length - 1)];
  const last = frames.length - 1;
  return (
    <div className="trainer" data-testid="turn-item" data-turn={pos.turn}>
      <div className="trainer-board"><div className="board-box"><AnnBoard fen={view.fen} orientation={col} lastMove={view.last} ariaLabel="Practice board" allowDraw /></div></div>
      <div className="trainer-side">
        <div className="card">
          <div className="step-kind"><span className="chip accent">{who}’s moves</span><span className="chip">Find the turning move</span></div>
          <div className="prompt">
            Five moves by {who}, with {other}’s replies. Before them the engine’s count was {signed(pos.counts[0])} from {who}’s side; after them it was {signed(pos.counts[5])}. One of the five moves did that. Step through the moves, then say which.
          </div>
          <div className="row" style={{ alignItems: 'center' }}>
            <button className="btn sm" disabled={showBest || at === 0} onClick={() => setAt(Math.max(0, at - 1))} data-testid="turn-prev" aria-label="One move back"><Icon name="left" size={16} /></button>
            <span className="small muted" data-testid="turn-at">{at === 0 ? 'The position before the five moves' : `After ${at % 2 === 1 ? label((at - 1) / 2) : replyLabel(at / 2 - 1)}`}</span>
            <button className="btn sm" disabled={showBest || at === last} onClick={() => setAt(Math.min(last, at + 1))} data-testid="turn-next" aria-label="One move forward"><Icon name="right" size={16} /></button>
          </div>
          <div className="stack" style={{ gap: 6, marginTop: 8 }}>
            {[0, 1, 2, 3, 4].map((k) => (
              <button key={k} className="btn" disabled={picked !== null} onClick={() => choose(k)} data-testid={`turn-opt-${k}`} style={{ justifyContent: 'space-between' }}>
                <span><span className="san">{label(k)}</span> <span className="muted small">{replyLabel(k)}</span></span>
                {picked !== null && <span className={`chip ${k === pos.turn ? 'bad' : ''}`} data-testid={`turn-cost-${k}`}>{`cost ${cost(pos.losses[k])}`}</span>}
              </button>
            ))}
          </div>
          {picked !== null && (
            <div className="stack fade-in" style={{ marginTop: 10 }} data-testid="turn-feedback">
              <div className={`feedback ${ok ? 'ok' : 'no'}`}>
                <b className="tag">{ok ? 'That is the one' : `It was ${label(pos.turn)}`}</b>
                <span className="san">{label(pos.turn)}</span> cost {who} about {cost(pos.losses[pos.turn])} pawns on the engine’s count, measured against its first choice, <span className="san">{bestLine[0]}</span>. The engine’s line instead: {formatLine(turnFen, bestLine)}.
              </div>
              <div className="small" data-testid="turn-counts">
                <b>The count before each move, from {who}’s side.</b>
                <table className="table" style={{ marginTop: 6 }}>
                  <thead><tr><th>Move</th><th>Count before it</th><th>What it cost</th></tr></thead>
                  <tbody>
                    {[0, 1, 2, 3, 4].map((k) => <tr key={k}><td><span className="san">{label(k)}</span></td><td>{signed(pos.counts[k])}</td><td>{k === pos.turn ? <b>{cost(pos.losses[k])}</b> : cost(pos.losses[k])}</td></tr>)}
                    <tr><td>After the last reply</td><td>{signed(pos.counts[5])}</td><td></td></tr>
                  </tbody>
                </table>
                <p className="muted" style={{ margin: '6px 0 0' }}>The drill says which move and what the engine preferred. It does not say why. Put the two lines side by side and write the reason in one sentence: that sentence is the point of the exercise.</p>
              </div>
              <div className="row">
                <button className="btn sm" onClick={() => setShowBest(!showBest)} data-testid="turn-show-best">{showBest ? 'Back to the game' : 'Show where the engine’s line leads'}</button>
              </div>
              <NextBtn onNext={onNext} />
            </div>
          )}
        </div>
        <p className="tiny faint" style={{ margin: 0 }}>From a game the engine played against itself. Every move of the stretch was compared with Stockfish’s first choice at depth 16: one costs 1.2 pawns or more, each of the other four 0.5 or less, and each reply costs the opponent 0.6 or less. Not explained and not reviewed by hand.</p>
      </div>
    </div>
  );
}

/**
 * Which opening is this now? A move order that began as one opening and reached, by transposition, a position the
 * opening list files under another. Four families to choose from.
 */
export function TransposeItem({ pos, onResult, onNext }: Common & { pos: TransposeQuestion }) {
  const [picked, setPicked] = useState<null | string>(null);
  const [own, setOwn] = useState(false);
  const frames = useMemo(() => walkSan(pos.order), [pos]);
  const ownFrames = useMemo(() => walkSan(pos.list), [pos]);
  const [at, setAt] = useState(frames.length - 1);
  const t0 = useRef(Date.now());
  const choose = (o: string) => {
    if (picked) return;
    setPicked(o);
    onResult({ ok: o === pos.answer, firstTry: true, hints: 0, ms: Date.now() - t0.current });
  };
  const ok = picked === pos.answer;
  const shown = own ? ownFrames : frames;
  const view = shown[Math.min(at, shown.length - 1)];
  const last = shown.length - 1;
  const mover = pos.order.length % 2 === 0 ? 'White' : 'Black';
  return (
    <div className="trainer" data-testid="transpose-item" data-answer={pos.answer}>
      <div className="trainer-board"><div className="board-box"><AnnBoard fen={view.fen} orientation="w" lastMove={view.last} ariaLabel="Practice board" allowDraw /></div></div>
      <div className="trainer-side">
        <div className="card">
          <div className="step-kind"><span className="chip accent">{mover} to move</span><span className="chip">Which opening is this now?</span></div>
          <div className="prompt">
            The game began <span className="san" style={{ whiteSpace: 'normal' }} data-testid="transpose-order">{formatLine(START, own ? pos.list : pos.order)}</span>. {own ? 'This is the order the opening list gives for the same position.' : 'Under which opening does the opening list file the position on the board?'}
          </div>
          <div className="row" style={{ alignItems: 'center' }}>
            <button className="btn sm" disabled={at === 0} onClick={() => setAt(Math.max(0, Math.min(at, last) - 1))} data-testid="transpose-prev" aria-label="One move back"><Icon name="left" size={16} /></button>
            <span className="small muted">{Math.min(at, last) === 0 ? 'The starting position' : `After ${Math.min(at, last)} of ${last} half-moves`}</span>
            <button className="btn sm" disabled={Math.min(at, last) === last} onClick={() => setAt(Math.min(last, at + 1))} data-testid="transpose-next" aria-label="One move forward"><Icon name="right" size={16} /></button>
          </div>
          <div className="stack" style={{ gap: 6, marginTop: 8 }}>
            {pos.options.map((o, i) => (
              <button key={o} className="btn" disabled={!!picked} onClick={() => choose(o)} data-testid={`transpose-opt-${i}`} data-right={o === pos.answer ? 'yes' : 'no'} style={{ justifyContent: 'space-between' }}>
                <span>{o}</span>{picked && o === pos.answer && <span className="chip good">the list’s name</span>}
              </button>
            ))}
          </div>
          {picked && (
            <div className="stack fade-in" style={{ marginTop: 10 }} data-testid="transpose-feedback">
              <div className={`feedback ${ok ? 'ok' : 'no'}`}>
                <b className="tag">{ok ? 'Right' : `The list says: ${pos.answer}`}</b>
                The opening list names this position <b>{pos.name}</b> ({pos.eco}) and reaches it by {formatLine(START, pos.list)}. In this game, after {pos.earlyPlies} half-move{pos.earlyPlies === 1 ? '' : 's'}, the position on the board was one the list names <b>{pos.early}</b>.
              </div>
              <p className="small muted" style={{ margin: 0 }}>Same position, so the same theory, plans and traps apply from here, whatever the first moves were called. Ask of your own repertoire: if the game reaches this position, do I have a line ready?</p>
              <div className="row">
                <button className="btn sm" onClick={() => { setOwn(!own); setAt(99); }} data-testid="transpose-show-own">{own ? 'Back to this game’s order' : 'Show the list’s own order'}</button>
              </div>
              <NextBtn onNext={onNext} />
            </div>
          )}
        </div>
        <p className="tiny faint" style={{ margin: 0 }}>Names and move orders are those of the Lichess openings list (public domain). A name on a list is a label, not a judgement: nothing here says the position is good for either side, and no engine was used. The position is the same as the list’s down to castling rights and the side to move.</p>
      </div>
    </div>
  );
}

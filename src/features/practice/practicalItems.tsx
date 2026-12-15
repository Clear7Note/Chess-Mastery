/** Practice items of the practical decision-making module: "one move, or several?", "take the pawn now, or keep building?" and "which move asks more?". */
import { useMemo, useRef, useState } from 'react';
import { AnnBoard } from '../../board/AnnBoard';
import { Chess, formatLine, tryMove, uciLineToSan, type Square } from '../../chess/core';
import type { AsksPosition, CashPosition, CritPosition } from '../../content/practice';
import { Icon } from '../../ui/kit';
import type { ItemResult } from './PuzzlePlayer';
import { standing } from './sacrificeItems';
import { useLineReplay } from '../../ui/Replay';

interface Common { onResult: (r: ItemResult) => void; onNext: () => void }
const NextBtn = ({ onNext }: { onNext: () => void }) => <button className="btn primary" onClick={onNext} data-testid="next-item">Next <Icon name="right" size={16} /></button>;
const NAME = { w: 'White', b: 'Black' } as const;
const fenAfterUci = (fen: string, ucis: string[]) => { const c = new Chess(fen); let last: { from: Square; to: Square } | null = null; for (const u of ucis) { const m = tryMove(c, u); if (!m) break; last = { from: m.from, to: m.to }; } return { fen: c.fen(), last }; };
const pawns = (cp: number) => `${(Math.abs(cp) / 100).toFixed(1)}`;
const signed = (cp: number) => `${cp > 0 ? '+' : cp < 0 ? '−' : ''}${pawns(cp)}`;
const arrow = (u: string, colour = 'B') => `${colour}:${u.slice(0, 2)}>${u.slice(2, 4)}`;

/**
 * One move, or several? The learner looks at the position and says whether it asks for a long think.
 * "One": a quiet move is at least 1.2 pawns better than every other. "Several": at least four moves are within 0.3 of each other.
 */
export function CritItem({ pos, onResult, onNext }: Common & { pos: CritPosition }) {
  const [picked, setPicked] = useState<null | boolean>(null);
  const [show, setShow] = useState<null | 'best' | 'second'>(null);
  const t0 = useRef(Date.now());
  const col = (pos.fen.split(' ')[1] === 'b' ? 'b' : 'w') as 'w' | 'b';
  const who = NAME[col];
  const line = useMemo(() => uciLineToSan(pos.fen, pos.line), [pos]);
  const second = useMemo(() => (pos.second ? uciLineToSan(pos.fen, [pos.second, ...(pos.secondLine ?? [])]) : []), [pos]);
  const good = useMemo(() => (pos.good ?? []).map((g) => ({ san: uciLineToSan(pos.fen, [g.move])[0], score: g.score })), [pos]);
  const choose = (one: boolean) => {
    if (picked !== null) return;
    setPicked(one);
    onResult({ ok: one === pos.one, firstTry: true, hints: 0, ms: Date.now() - t0.current });
  };
  const ok = picked === pos.one;
  const lr = useLineReplay(pos.fen, show ? (show === 'best' ? pos.line : [pos.second!, ...(pos.secondLine ?? [])]) : null);
  const view = lr.view ?? { fen: pos.fen, last: null };
  const ann = picked === null || show ? undefined : pos.one ? [arrow(pos.best, 'G'), ...(pos.second ? [arrow(pos.second, 'R')] : [])] : (pos.good ?? []).map((g) => arrow(g.move, 'G'));
  return (
    <div className="trainer" data-testid="crit-item" data-one={pos.one ? 'yes' : 'no'}>
      <div className="trainer-board"><div className="board-box"><AnnBoard fen={view.fen} orientation={col} lastMove={view.last} ann={ann} ariaLabel="Practice board" allowDraw /></div>{lr.bar}</div>
      <div className="trainer-side">
        <div className="card">
          <div className="step-kind"><span className="chip accent">{who} to move</span><span className="chip">Critical or not?</span></div>
          <div className="prompt">
            You do not have to find the move. Decide what kind of position this is for {who}: is one move clearly better than every other, by more than a pawn, or are there several moves of about the same value?
            Look at the checks, the captures and the threats on both sides, and ask what {NAME[col === 'w' ? 'b' : 'w']} would do with a free move.
          </div>
          <div className="row">
            <button className="btn" disabled={picked !== null} onClick={() => choose(true)} data-testid="crit-opt-one">One move stands out{picked !== null && pos.one && <span className="chip good">engine agrees</span>}</button>
            <button className="btn" disabled={picked !== null} onClick={() => choose(false)} data-testid="crit-opt-several">Several moves are fine{picked !== null && !pos.one && <span className="chip good">engine agrees</span>}</button>
          </div>
          {picked !== null && (
            <div className="stack fade-in" style={{ marginTop: 10 }} data-testid="crit-feedback">
              <div className={`feedback ${ok ? 'ok' : 'no'}`}>
                <b className="tag">{pos.one ? (ok ? 'Right: one move' : 'One move stands out') : ok ? 'Right: several moves' : 'Several moves are fine'}</b>
                {pos.one
                  ? <>The engine’s first choice is <span className="san">{line[0]}</span>, after which {who} is {standing(pos.score)}: {formatLine(pos.fen, line)}. Its second choice, <span className="san">{second[0]}</span>, is {(pos.gap ?? 0) >= 1400 ? 'far worse' : `about ${pawns(pos.gap ?? 120)} pawns worse`}{second.length > 1 ? <>: {formatLine(pos.fen, second)}</> : null}. A position like this is worth your time.</>
                  : <>The engine rates {good.length} moves within a third of a pawn of each other: {good.map((g, i) => <span key={g.san}>{i ? ', ' : ''}<span className="san">{g.san}</span> ({signed(g.score)})</span>)}. Any of them will do, and nothing here repays a long think. Choose one that fits your plan and keep the time for later.</>}
              </div>
              <div className="row">
                <button className="btn sm" onClick={() => setShow(show === 'best' ? null : 'best')} data-testid="crit-show-best">{show === 'best' ? 'Back to the position' : 'Show the engine’s line'}</button>
                {pos.one && second.length > 0 && <button className="btn sm" onClick={() => setShow(show === 'second' ? null : 'second')}>{show === 'second' ? 'Back to the position' : 'Show the line after the second choice'}</button>}
              </div>
              <NextBtn onNext={onNext} />
            </div>
          )}
        </div>
        <p className="tiny faint" style={{ margin: 0 }}>From a game the engine played against itself. Nobody is in check and the last move was not a capture, so the answer is never “take back”. One move: searches at depths 12, 14 and 18 agree on a move that is neither a capture nor a check, and at depth 18 it is at least 1.2 pawns better than the second choice. Several: at depth 16 at least four moves are within 0.3 of a pawn of the first choice. In both kinds neither side is more than three pawns ahead on the engine’s count. The engine’s count says how much the choice matters. It does not say how hard the move is to find. Not hand-reviewed.</p>
      </div>
    </div>
  );
}

/**
 * Take the pawn now, or keep building? Material is level, the mover is better, and a pawn can be taken that is not taken back at once.
 */
export function CashItem({ pos, onResult, onNext }: Common & { pos: CashPosition }) {
  const [picked, setPicked] = useState<null | boolean>(null);
  const [show, setShow] = useState<null | 'move' | 'best'>(null);
  const t0 = useRef(Date.now());
  const col = (pos.fen.split(' ')[1] === 'b' ? 'b' : 'w') as 'w' | 'b';
  const who = NAME[col], other = NAME[col === 'w' ? 'b' : 'w'];
  const san = useMemo(() => uciLineToSan(pos.fen, [pos.move])[0], [pos]);
  const lines = useMemo(() => ({ move: uciLineToSan(pos.fen, pos.line), best: uciLineToSan(pos.fen, pos.bestLine) }), [pos]);
  const choose = (cash: boolean) => {
    if (picked !== null) return;
    setPicked(cash);
    onResult({ ok: cash === pos.cash, firstTry: true, hints: 0, ms: Date.now() - t0.current });
  };
  const ok = picked === pos.cash;
  const lr = useLineReplay(pos.fen, show ? (show === 'move' ? pos.line : pos.bestLine) : null);
  const view = lr.view ?? { fen: pos.fen, last: null };
  return (
    <div className="trainer" data-testid="cash-item" data-cash={pos.cash ? 'yes' : 'no'}>
      <div className="trainer-board"><div className="board-box"><AnnBoard fen={view.fen} orientation={col} lastMove={view.last} ann={show ? undefined : [arrow(pos.move)]} ariaLabel="Practice board" allowDraw /></div>{lr.bar}</div>
      <div className="trainer-side">
        <div className="card">
          <div className="step-kind"><span className="chip accent">{who} to move</span><span className="chip">Convert now?</span></div>
          <div className="prompt">
            Material is level and {who} has the better position. The pawn on {pos.move.slice(2, 4)} can be taken with <span className="san">{san}</span>, and {other} cannot take straight back.
            Ask what {other} does next if you take, and whether the pawn will still be there if you do not. Take it now, or keep building?
          </div>
          <div className="row">
            <button className="btn" disabled={picked !== null} onClick={() => choose(true)} data-testid="cash-opt-take">Take it now{picked !== null && pos.cash && <span className="chip good">engine agrees</span>}</button>
            <button className="btn" disabled={picked !== null} onClick={() => choose(false)} data-testid="cash-opt-build">Keep building{picked !== null && !pos.cash && <span className="chip good">engine agrees</span>}</button>
          </div>
          {picked !== null && (
            <div className="stack fade-in" style={{ marginTop: 10 }} data-testid="cash-feedback">
              <div className={`feedback ${ok ? 'ok' : 'no'}`}>
                <b className="tag">{pos.cash ? (ok ? 'Right: take it now' : 'This was the moment') : ok ? 'Right: keep building' : 'Taking lets the advantage go'}</b>
                {pos.cash
                  ? <>The capture is the engine’s first choice. After it {who} is {standing(pos.score)} and still a pawn ahead three moves later: {formatLine(pos.fen, lines.move)}. The best other move, <span className="san">{lines.best[0]}</span>, is about {pawns(pos.gap ?? 50)} of a pawn worse and wins nothing: {formatLine(pos.fen, lines.best)}.</>
                  : <>After <span className="san">{san}</span> {who} is {standing(pos.score - pos.loss)}: {formatLine(pos.fen, lines.move)}. The engine’s first choice is <span className="san">{lines.best[0]}</span>, which leaves {who} {standing(pos.score)}, about {pawns(pos.loss)} pawns more than the capture: {formatLine(pos.fen, lines.best)}.</>}
              </div>
              <div className="row">
                <button className="btn sm" onClick={() => setShow(show === 'move' ? null : 'move')} data-testid="cash-show-move">{show === 'move' ? 'Back to the position' : 'Show the line after the capture'}</button>
                <button className="btn sm" onClick={() => setShow(show === 'best' ? null : 'best')}>{show === 'best' ? 'Back to the position' : pos.cash ? 'Show the line after the other move' : 'Show the engine’s line'}</button>
              </div>
              <NextBtn onNext={onNext} />
            </div>
          )}
        </div>
        <p className="tiny faint" style={{ margin: 0 }}>From a game the engine played against itself. Material is level, and at depth 16 the mover is between 0.7 and 3.5 pawns better. Take: the capture is the first choice, at least half a pawn better than every other move; four and six plies into the engine’s line the mover is exactly a pawn ahead; and the second choice wins no material. Build: the capture is at least 0.7 of a pawn worse than the first choice, the pawn is not taken back on the next move, and the first choice wins no material itself. In both kinds the capture does not give up a piece for the pawn, and the move it is compared with is not a capture. Why the capture is right or wrong is in the lines, and the program does not put it into words. Not hand-reviewed.</p>
      </div>
    </div>
  );
}

/**
 * Which move asks more? Two moves the engine rates the same; after one the opponent has a single reply that holds, after the other several.
 */
export function AsksItem({ pos, onResult, onNext }: Common & { pos: AsksPosition }) {
  const [picked, setPicked] = useState<null | string>(null);
  const [show, setShow] = useState<null | 'only' | 'next'>(null);
  const t0 = useRef(Date.now());
  const col = (pos.fen.split(' ')[1] === 'b' ? 'b' : 'w') as 'w' | 'b';
  const who = NAME[col], other = NAME[col === 'w' ? 'b' : 'w'];
  // the order of the two buttons is fixed for a position and does not depend on which move is the answer
  const order = useMemo(() => ([pos.ask, pos.wide].sort()), [pos]);
  const san = useMemo(() => Object.fromEntries([pos.ask, pos.wide].map((u) => [u, uciLineToSan(pos.fen, [u])[0]])), [pos]);
  const onlyLine = useMemo(() => uciLineToSan(pos.fen, [pos.ask, pos.only, ...pos.onlyLine]), [pos]);
  const nextLine = useMemo(() => uciLineToSan(pos.fen, [pos.ask, pos.next, ...pos.nextLine]), [pos]);
  const replies = useMemo(() => { const f = fenAfterUci(pos.fen, [pos.wide]).fen; return pos.replies.map((r) => uciLineToSan(f, [r.move])[0]); }, [pos]);
  const choose = (u: string) => {
    if (picked !== null) return;
    setPicked(u);
    onResult({ ok: u === pos.ask, firstTry: true, hints: 0, ms: Date.now() - t0.current });
  };
  const ok = picked === pos.ask;
  const lr = useLineReplay(pos.fen, show ? (show === 'only' ? [pos.ask, pos.only, ...pos.onlyLine] : [pos.ask, pos.next, ...pos.nextLine]) : null);
  const view = lr.view ?? { fen: pos.fen, last: null };
  const mean = Math.round((pos.scoreAsk + pos.scoreWide) / 2);
  return (
    <div className="trainer" data-testid="asks-item" data-ask={pos.ask} data-stand={pos.stand}>
      <div className="trainer-board"><div className="board-box"><AnnBoard fen={view.fen} orientation={col} lastMove={view.last} ann={show ? undefined : [arrow(order[0]), arrow(order[1], 'Y')]} ariaLabel="Practice board" allowDraw /></div>{lr.bar}</div>
      <div className="trainer-side">
        <div className="card">
          <div className="step-kind"><span className="chip accent">{who} to move</span><span className="chip">{pos.stand === 'worse' ? 'Set a problem' : 'Which asks more?'}</span></div>
          <div className="prompt">
            {pos.stand === 'worse' ? <>{who} is {standing(mean)} on the engine’s count. </> : null}
            The engine rates <span className="san">{san[order[0]]}</span> and <span className="san">{san[order[1]]}</span> the same, within a quarter of a pawn.
            After one of them {other} has at least three good replies. After the other he has exactly one, and anything else costs him a pawn or more. Which move makes him find it?
          </div>
          <div className="row">
            {order.map((u) => (
              <button key={u} className="btn" disabled={picked !== null} onClick={() => choose(u)} data-testid={`asks-opt-${u}`}><span className="san">{san[u]}</span>{picked !== null && u === pos.ask && <span className="chip good">one reply</span>}</button>
            ))}
          </div>
          {picked !== null && (
            <div className="stack fade-in" style={{ marginTop: 10 }} data-testid="asks-feedback">
              <div className={`feedback ${ok ? 'ok' : 'no'}`}>
                <b className="tag">{ok ? `Right: ${san[pos.ask]}` : `It is ${san[pos.ask]}`}</b>
                After <span className="san">{san[pos.ask]}</span> {other} has to find <span className="san">{onlyLine[1]}</span>: {formatLine(pos.fen, onlyLine)}. His next best reply, <span className="san">{nextLine[1]}</span>, costs him {pos.nextCost >= 1400 ? 'the game' : `about ${pawns(pos.nextCost)} pawns`}: {formatLine(pos.fen, nextLine)}.
                {' '}After <span className="san">{san[pos.wide]}</span> he has {replies.length} replies within about a third of a pawn of his best: {replies.join(', ')}.
              </div>
              <p className="small" style={{ margin: 0 }}>Against the best reply the two moves are worth the same{pos.stand === 'worse' ? `, and ${who} is still worse` : ''}. The difference is what happens against every other reply.</p>
              <div className="row">
                <button className="btn sm" onClick={() => setShow(show === 'only' ? null : 'only')} data-testid="asks-show-only">{show === 'only' ? 'Back to the position' : 'Show the line with the one reply'}</button>
                <button className="btn sm" onClick={() => setShow(show === 'next' ? null : 'next')}>{show === 'next' ? 'Back to the position' : 'Show the line with the next best reply'}</button>
              </div>
              <NextBtn onNext={onNext} />
            </div>
          )}
        </div>
        <p className="tiny faint" style={{ margin: 0 }}>From a game the engine played against itself. The two moves are within a quarter of a pawn of each other at depth 16. After the first, searches at depths 12 and 15 agree on one reply, which is neither a capture nor a check, and rate the next best reply at least a pawn worse for the opponent. After the second, at least three replies are within about a third of a pawn of his best. This is a count of good replies by the engine. It does not say how hard the one reply is for a person to find, and a strong opponent may find it at once. Not hand-reviewed.</p>
      </div>
    </div>
  );
}

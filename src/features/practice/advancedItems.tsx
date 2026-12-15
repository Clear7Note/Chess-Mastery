/** Practice item of the advanced tactics module: "does this move work against the best defence?". */
import { useMemo, useRef, useState } from 'react';
import { AnnBoard } from '../../board/AnnBoard';
import { Chess, formatLine, tryMove, uciLineToSan, type Square } from '../../chess/core';
import type { TemptPosition } from '../../content/practice';
import { Icon } from '../../ui/kit';
import type { ItemResult } from './PuzzlePlayer';
import { useLineReplay } from '../../ui/Replay';

interface Common { onResult: (r: ItemResult) => void; onNext: () => void }
const NextBtn = ({ onNext }: { onNext: () => void }) => <button className="btn primary" onClick={onNext} data-testid="next-item">Next <Icon name="right" size={16} /></button>;
const fenAfterUci = (fen: string, ucis: string[]) => { const c = new Chess(fen); let last: { from: Square; to: Square } | null = null; for (const u of ucis) { const m = tryMove(c, u); if (!m) break; last = { from: m.from, to: m.to }; } return { fen: c.fen(), last }; };
const pawnsText = (cp: number) => (Math.abs(cp) >= 1000 ? 'a decisive amount' : `about ${(Math.abs(cp) / 100).toFixed(1)} pawns`);
/** the engine's score in words, for the side that made the move */
const standing = (cp: number) => (cp >= 1000 ? 'winning' : cp <= -1000 ? 'lost' : Math.abs(cp) < 40 ? 'about level' : `${cp > 0 ? 'better' : 'worse'} by ${pawnsText(cp)}`);

/** Does it work? A forcing move is shown; the question is whether it wins against the best reply. */
export function TemptItem({ pos, onResult, onNext }: Common & { pos: TemptPosition }) {
  const [picked, setPicked] = useState<null | boolean>(null);
  const [show, setShow] = useState<null | 'move' | 'natural' | 'best'>(null);
  const t0 = useRef(Date.now());
  const col = (pos.fen.split(' ')[1] === 'b' ? 'b' : 'w') as 'w' | 'b';
  const who = col === 'w' ? 'White' : 'Black', other = col === 'w' ? 'Black' : 'White';
  const san = useMemo(() => uciLineToSan(pos.fen, [pos.move])[0], [pos]);
  const bestSan = useMemo(() => uciLineToSan(pos.fen, [pos.best])[0], [pos]);
  const lines = useMemo(() => ({ move: uciLineToSan(pos.fen, pos.line), best: uciLineToSan(pos.fen, pos.bestLine), natural: pos.naturalLine ? uciLineToSan(pos.fen, pos.naturalLine) : null }), [pos]);
  const kind = /x/.test(san) ? 'capture' : /[+#]/.test(san) ? 'check' : 'move';
  const choose = (works: boolean) => {
    if (picked !== null) return;
    setPicked(works);
    onResult({ ok: works === pos.sound, firstTry: true, hints: 0, ms: Date.now() - t0.current });
  };
  const ok = picked === pos.sound;
  const same = pos.best === pos.move;
  const lr = useLineReplay(pos.fen, show ? (show === 'move' ? pos.line : show === 'natural' ? pos.naturalLine ?? pos.line : pos.bestLine) : null);
  const view = lr.view ?? { fen: pos.fen, last: null };
  return (
    <div className="trainer" data-testid="tempt-item" data-sound={pos.sound ? 'yes' : 'no'}>
      <div className="trainer-board"><div className="board-box"><AnnBoard fen={view.fen} orientation={col} lastMove={view.last} ann={show ? undefined : [`B:${pos.move.slice(0, 2)}>${pos.move.slice(2, 4)}`]} ariaLabel="Practice board" allowDraw /></div>{lr.bar}</div>
      <div className="trainer-side">
        <div className="card">
          <div className="step-kind"><span className="chip accent">{who} to move</span><span className="chip">Does it work?</span></div>
          <div className="prompt">{who} is looking at the {kind} <span className="san">{san}</span>. Do not ask what {other} will probably play. List every reply {other} has, find the one you would least like to see, and decide whether the move still works against it.</div>
          <div className="row">
            <button className="btn" disabled={picked !== null} onClick={() => choose(true)} data-testid="tempt-opt-works">It works{picked !== null && pos.sound && <span className="chip good">engine agrees</span>}</button>
            <button className="btn" disabled={picked !== null} onClick={() => choose(false)} data-testid="tempt-opt-fails">It fails{picked !== null && !pos.sound && <span className="chip good">engine agrees</span>}</button>
          </div>
          {picked !== null && (
            <div className="stack fade-in" style={{ marginTop: 10 }} data-testid="tempt-feedback">
              <div className={`feedback ${ok ? 'ok' : 'no'}`}>
                <b className="tag">{pos.sound ? (ok ? 'Right: it works' : 'It works') : ok ? 'Right: it fails' : 'It fails'}</b>
                {pos.sound
                  ? <>{same ? <>The move is the engine’s first choice</> : <>The engine rates the move {pos.loss < 10 ? 'level with' : `within ${(Math.max(pos.loss, 10) / 100).toFixed(1)} of a pawn of`} its first choice, <span className="san">{bestSan}</span></>}. Against the best defence {who} is {standing(pos.score)}: {formatLine(pos.fen, lines.move)}.</>
                  : <>One reply refutes it: {formatLine(pos.fen, lines.move.slice(0, 2))}, and {who} is {standing(pos.score)}. The whole line: {formatLine(pos.fen, lines.move)}.{lines.natural && lines.natural.length > 1 ? <> Every other reply is at least two pawns worse for {other}; after the next best, <span className="san">{lines.natural[1]}</span>, play might go: {formatLine(pos.fen, lines.natural)}.</> : null} The engine prefers {formatLine(pos.fen, lines.best)}.</>}
              </div>
              <div className="row">
                <button className="btn sm" onClick={() => setShow(show === 'move' ? null : 'move')} data-testid="tempt-show-move">{show === 'move' ? 'Back to the position' : 'Show the best defence'}</button>
                {lines.natural && <button className="btn sm" onClick={() => setShow(show === 'natural' ? null : 'natural')}>{show === 'natural' ? 'Back to the position' : 'Show the next best reply'}</button>}
                {!same && <button className="btn sm" onClick={() => setShow(show === 'best' ? null : 'best')}>{show === 'best' ? 'Back to the position' : 'Show the engine’s choice'}</button>}
              </div>
              <NextBtn onNext={onNext} />
            </div>
          )}
        </div>
        <p className="tiny faint" style={{ margin: 0 }}>From a game the engine played against itself, started from a sharp opening. The move and every reply to it were searched by Stockfish, the deepest search at depth 16. A move called sound is the engine’s first choice and leaves the mover at least two pawns ahead against the best reply. One called unsound leaves the mover at least a pawn and a half behind after one particular reply, and at least two pawns better off than that after any other. That is a judgement and not a proof. Not hand-reviewed.</p>
      </div>
    </div>
  );
}

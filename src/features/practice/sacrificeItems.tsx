/** Practice items of the positional sacrifices module: "sound sacrifice, or not?" and "the piece with no safe move". */
import { useMemo, useRef, useState } from 'react';
import { AnnBoard } from '../../board/AnnBoard';
import { Chess, formatLine, tryMove, uciLineToSan, type Square } from '../../chess/core';
import { PIECE_WORD, safeMoves } from '../../chess/restricted';
import type { PsacDecision, ShutPosition } from '../../content/practice';
import { Icon } from '../../ui/kit';
import type { ItemResult } from './PuzzlePlayer';
import { useLineReplay } from '../../ui/Replay';

interface Common { onResult: (r: ItemResult) => void; onNext: () => void }
const NextBtn = ({ onNext }: { onNext: () => void }) => <button className="btn primary" onClick={onNext} data-testid="next-item">Next <Icon name="right" size={16} /></button>;
const NAME = { w: 'White', b: 'Black' } as const;
const fenAfterUci = (fen: string, ucis: string[]) => { const c = new Chess(fen); let last: { from: Square; to: Square } | null = null; for (const u of ucis) { const m = tryMove(c, u); if (!m) break; last = { from: m.from, to: m.to }; } return { fen: c.fen(), last }; };
const pawns = (cp: number) => `${(Math.abs(cp) / 100).toFixed(1)}`;
/** the engine's score in words, for the side named */
export const standing = (cp: number) => (Math.abs(cp) < 30 ? 'level' : `${cp > 0 ? 'better' : 'worse'} by about ${pawns(cp)}`);

/**
 * Sound sacrifice, or not? A pawn is advanced to where it can be taken, or a rook takes a defended bishop or knight.
 * In the engine's line the material does not come back; the question is whether what comes instead is enough.
 */
export function PsacItem({ pos, onResult, onNext }: Common & { pos: PsacDecision }) {
  const [picked, setPicked] = useState<null | boolean>(null);
  const [show, setShow] = useState<null | 'move' | 'best'>(null);
  const t0 = useRef(Date.now());
  const col = (pos.fen.split(' ')[1] === 'b' ? 'b' : 'w') as 'w' | 'b';
  const who = NAME[col], other = NAME[col === 'w' ? 'b' : 'w'];
  const san = useMemo(() => uciLineToSan(pos.fen, [pos.move])[0], [pos]);
  const bestSan = useMemo(() => uciLineToSan(pos.fen, [pos.best])[0], [pos]);
  const lines = useMemo(() => ({ move: uciLineToSan(pos.fen, pos.line), best: uciLineToSan(pos.fen, pos.bestLine) }), [pos]);
  const thing = pos.what === 'pawn' ? 'a pawn' : 'the exchange';
  const taken = useMemo(() => PIECE_WORD[new Chess(pos.fen).get(pos.move.slice(2, 4) as Square)?.type ?? 'n'], [pos]);
  const choose = (sound: boolean) => {
    if (picked !== null) return;
    setPicked(sound);
    onResult({ ok: sound === pos.sound, firstTry: true, hints: 0, ms: Date.now() - t0.current });
  };
  const ok = picked === pos.sound;
  const lr = useLineReplay(pos.fen, show ? (show === 'move' ? pos.line : pos.bestLine) : null);
  const view = lr.view ?? { fen: pos.fen, last: null };
  return (
    <div className="trainer" data-testid="psac-item" data-sound={pos.sound ? 'yes' : 'no'} data-what={pos.what}>
      <div className="trainer-board"><div className="board-box"><AnnBoard fen={view.fen} orientation={col} lastMove={view.last} ann={show ? undefined : [`B:${pos.move.slice(0, 2)}>${pos.move.slice(2, 4)}`]} ariaLabel="Practice board" allowDraw /></div>{lr.bar}</div>
      <div className="trainer-side">
        <div className="card">
          <div className="step-kind"><span className="chip accent">{who} to move</span><span className="chip">{pos.what === 'pawn' ? 'Pawn sacrifice' : 'Exchange sacrifice'}</span></div>
          <div className="prompt">
            {pos.what === 'pawn'
              ? <>{who} is thinking of <span className="san">{san}</span>, which puts a pawn where {other} can take it. The pawn will not come back.</>
              : <>{who} is thinking of <span className="san">{san}</span>, a rook for a {taken}. The exchange will not come back.</>}
            {' '}Ask what {thing} buys, how long it lasts, and what {other} does with the extra material. Is the sacrifice sound?
          </div>
          <div className="row">
            <button className="btn" disabled={picked !== null} onClick={() => choose(true)} data-testid="psac-opt-sound">Sound{picked !== null && pos.sound && <span className="chip good">engine agrees</span>}</button>
            <button className="btn" disabled={picked !== null} onClick={() => choose(false)} data-testid="psac-opt-unsound">Not sound{picked !== null && !pos.sound && <span className="chip good">engine agrees</span>}</button>
          </div>
          {picked !== null && (
            <div className="stack fade-in" style={{ marginTop: 10 }} data-testid="psac-feedback">
              <div className={`feedback ${ok ? 'ok' : 'no'}`}>
                <b className="tag">{pos.sound ? (ok ? 'Right: it is sound' : 'It is sound') : ok ? 'Right: it is not sound' : 'It is not sound'}</b>
                {pos.sound
                  ? <>{pos.loss < 10 ? <>The engine rates the sacrifice as good as any other move</> : <>The engine rates the sacrifice within {pawns(Math.max(pos.loss, 10))} of a pawn of its first choice</>}. After it {who} is {standing(pos.score)}, still {thing} behind at the end of this line: {formatLine(pos.fen, lines.move)}. The best move that keeps the material is <span className="san">{bestSan}</span>.</>
                  : <>The sacrifice is about {pawns(pos.loss)} pawns worse than <span className="san">{bestSan}</span>. After <span className="san">{san}</span> {who} is {standing(pos.score)}, and {thing} is gone: {formatLine(pos.fen, lines.move)}. The engine prefers {formatLine(pos.fen, lines.best)}.</>}
              </div>
              <div className="row">
                <button className="btn sm" onClick={() => setShow(show === 'move' ? null : 'move')} data-testid="psac-show-move">{show === 'move' ? 'Back to the position' : 'Show the line after the sacrifice'}</button>
                <button className="btn sm" onClick={() => setShow(show === 'best' ? null : 'best')}>{show === 'best' ? 'Back to the position' : 'Show the line that keeps the material'}</button>
              </div>
              <NextBtn onNext={onNext} />
            </div>
          )}
        </div>
        <p className="tiny faint" style={{ margin: 0 }}>From a game the engine played against itself. “Not coming back” means that two moves into the engine’s line the material is gone, and three, four and five moves in the side is behind by exactly {thing}{pos.what === 'exchange' ? ', or by the exchange for one pawn' : ''}. Before the sacrifice material was level within a point. Sound: within a quarter of a pawn of the engine’s first choice at depth 16, and no more than 0.3 worse. Not sound: 0.9 to 3.5 pawns worse than the first choice, in a position that was not already bad. In both cases the best other move keeps the material. A judgement, not a proof. Not hand-reviewed.</p>
      </div>
    </div>
  );
}

/**
 * The piece with no safe move. Exactly one knight, bishop or rook on the board has none; the learner clicks it.
 * What "safe" means is a count on the board (src/chess/restricted.ts), shown after the answer with the engine's line.
 */
export function ShutItem({ pos, onResult, onNext }: Common & { pos: ShutPosition }) {
  const [picked, setPicked] = useState<Square | null>(null);
  const [tries, setTries] = useState(0);
  const [done, setDone] = useState<null | boolean>(null);
  const [showLine, setShowLine] = useState(false);
  const t0 = useRef(Date.now());
  const col = (pos.fen.split(' ')[1] === 'b' ? 'b' : 'w') as 'w' | 'b';
  const owner = NAME[pos.side], other = NAME[pos.side === 'w' ? 'b' : 'w'];
  const line = useMemo(() => uciLineToSan(pos.fen, pos.line), [pos]);
  const end = useMemo(() => fenAfterUci(pos.fen, pos.line), [pos]);
  const wrongNote = useMemo(() => {
    if (!picked || picked === pos.square) return null;
    const p = new Chess(pos.fen).get(picked);
    if (!p) return 'That square is empty. Click a piece.';
    if (p.type === 'p' || p.type === 'k' || p.type === 'q') return 'Look at the knights, bishops and rooks only.';
    const m = safeMoves(pos.fen, picked);
    return m && m.safe.length ? `The ${PIECE_WORD[p.type]} on ${picked} has a safe move: ${m.safe.slice(0, 3).join(', ')}${m.safe.length > 3 ? ' and others' : ''}.` : `The ${PIECE_WORD[p.type]} on ${picked} is pinned or about to be taken, which is a different problem. Look for a piece that stands safely and still cannot move.`;
  }, [picked, pos]);
  const finish = (ok: boolean, n: number) => { setDone(ok); onResult({ ok, firstTry: ok && n === 0, hints: 0, ms: Date.now() - t0.current }); };
  const toggle = (s: Square) => {
    if (done !== null) return;
    setPicked(s);
    if (s === pos.square) { finish(true, tries); return; }
    const n = tries + 1; setTries(n);
    if (n >= 2) finish(false, n);
  };
  const lr = useLineReplay(pos.fen, showLine ? pos.line : null);
  const view = lr.view ?? { fen: pos.fen, last: null };
  return (
    <div className="trainer" data-testid="shut-item" data-square={pos.square}>
      <div className="trainer-board"><div className="board-box">
        <AnnBoard fen={view.fen} orientation={col} lastMove={view.last} select={done === null ? { chosen: picked ? [picked] : [], onToggle: toggle } : null} ann={done !== null && !showLine ? [`G:${pos.square}`] : undefined} ariaLabel="Practice board" allowDraw />
      </div>{lr.bar}</div>
      <div className="trainer-side">
        <div className="card">
          <div className="step-kind"><span className="chip accent">{NAME[col]} to move</span><span className="chip">No safe move</span></div>
          <div className="prompt">One knight, bishop or rook on this board has no safe move: wherever it goes it is lost, or it cannot move at all. It is not pinned and it is not about to be taken. Click it. You have two tries.</div>
          {done === null && wrongNote && <div className="feedback no" data-testid="shut-wrong"><b className="tag">Not that one</b>{wrongNote}</div>}
          {done !== null && (
            <div className="stack fade-in" style={{ marginTop: 10 }} data-testid="shut-feedback">
              <div className={`feedback ${done ? 'ok' : 'no'}`}>
                <b className="tag">{done ? (tries ? 'Found on the second try' : 'Right') : `It is the ${PIECE_WORD[pos.piece]} on ${pos.square}`}</b>
                {owner}’s {PIECE_WORD[pos.piece]} on {pos.square} {pos.legal.length ? <>has {pos.legal.length === 1 ? 'one legal move' : `${pos.legal.length} legal moves`} ({pos.legal.join(', ')}), and {pos.legal.length === 1 ? 'it loses' : 'each of them loses'} material</> : <>has no legal move at all</>}. Material is level within a point, and the engine has {other} {standing(pos.score)}. In its line the piece is still there, with no safe move, four moves later: {formatLine(pos.fen, line)}.
              </div>
              <p className="small" style={{ margin: 0 }}>A piece that cannot move does not count for what it is worth. {other} is playing with an extra piece wherever that one cannot reach, for as long as it stays shut in.</p>
              <div className="row">
                <button className="btn sm" onClick={() => setShowLine(!showLine)} data-testid="shut-show-line">{showLine ? 'Back to the position' : 'Show the end of the engine’s line'}</button>
              </div>
              <NextBtn onNext={onNext} />
            </div>
          )}
        </div>
        <p className="tiny faint" style={{ margin: 0 }}>From a game the engine played against itself. “Safe” is a count on the board: a move is safe when the piece cannot then be taken by something cheaper, or by anything while nothing defends it, unless it has just captured at least its own value. The engine’s part is the score (depth 14) and the line. Whether the shut-in piece is the reason for the score is not something the program can say. Not hand-reviewed.</p>
      </div>
    </div>
  );
}

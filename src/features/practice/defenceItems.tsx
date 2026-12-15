/** Practice item of the defensive-chess module: "take it, or leave it?". */
import { useMemo, useRef, useState } from 'react';
import { AnnBoard } from '../../board/AnnBoard';
import { kingZone } from '../../chess/attack';
import { Chess, PIECE_NAME, formatLine, tryMove, uciLineToSan, type Placed, type Square } from '../../chess/core';
import type { TakePosition } from '../../content/practice';
import { Icon } from '../../ui/kit';
import type { ItemResult } from './PuzzlePlayer';
import { useLineReplay } from '../../ui/Replay';

interface Common { onResult: (r: ItemResult) => void; onNext: () => void }
const NextBtn = ({ onNext }: { onNext: () => void }) => <button className="btn primary" onClick={onNext} data-testid="next-item">Next <Icon name="right" size={16} /></button>;
const fenAfterUci = (fen: string, ucis: string[]) => { const c = new Chess(fen); let last: { from: Square; to: Square } | null = null; for (const u of ucis) { const m = tryMove(c, u); if (!m) break; last = { from: m.from, to: m.to }; } return { fen: c.fen(), last }; };
/** the engine's score in words, from the defender's side */
const standing = (cp: number) => (cp >= 1000 ? 'winning' : cp <= -1000 ? 'lost' : Math.abs(cp) < 30 ? 'about level' : `${cp > 0 ? 'better' : 'worse'} by about ${(Math.abs(cp) / 100).toFixed(1)} pawns`);
const list = (ps: Placed[]) => (ps.length ? ps.map((p) => `${PIECE_NAME[p.type]} on ${p.square}`).join(', ') : 'none');
const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/** Take it, or leave it? A piece has just been sacrificed in front of the king. */
export function TakeItem({ pos, onResult, onNext }: Common & { pos: TakePosition }) {
  const [picked, setPicked] = useState<null | 'take' | 'decline'>(null);
  const [show, setShow] = useState<null | 'take' | 'decline'>(null);
  const t0 = useRef(Date.now());
  const col = (pos.fen.split(' ')[1] === 'b' ? 'b' : 'w') as 'w' | 'b';
  const who = col === 'w' ? 'White' : 'Black', other = col === 'w' ? 'Black' : 'White';
  const sacSan = useMemo(() => uciLineToSan(pos.last.fen, [pos.last.move])[0], [pos]);
  const piece = useMemo(() => new Chess(pos.fen).get(pos.square as Square)?.type ?? 'b', [pos]);
  const lines = useMemo(() => ({ take: uciLineToSan(pos.fen, pos.takeLine), decline: uciLineToSan(pos.fen, pos.declineLine) }), [pos]);
  const zone = useMemo(() => kingZone(new Chess(pos.fen), col), [pos, col]);
  const choose = (v: 'take' | 'decline') => {
    if (picked !== null) return;
    setPicked(v);
    onResult({ ok: v === pos.verdict, firstTry: true, hints: 0, ms: Date.now() - t0.current });
  };
  const ok = picked === pos.verdict;
  const lr = useLineReplay(pos.fen, show ? (show === 'take' ? pos.takeLine : pos.declineLine) : null);
  const view = lr.view ?? { fen: pos.fen, last: { from: pos.last.move.slice(0, 2) as Square, to: pos.last.move.slice(2, 4) as Square } };
  return (
    <div className="trainer" data-testid="take-item" data-verdict={pos.verdict}>
      <div className="trainer-board"><div className="board-box"><AnnBoard fen={view.fen} orientation={col} lastMove={view.last} ann={show ? undefined : [`R@${pos.square}`]} ariaLabel="Practice board" allowDraw /></div>{lr.bar}</div>
      <div className="trainer-side">
        <div className="card">
          <div className="step-kind"><span className="chip accent">{who} to move</span><span className="chip">Take it, or leave it?</span></div>
          <div className="prompt">{other} has just played <span className="san">{sacSan}</span> and the {PIECE_NAME[piece]} on {pos.square} can be taken. Look for what {other} has after the capture: the next check, and the one after it. Then decide.</div>
          <div className="row">
            <button className="btn" disabled={picked !== null} onClick={() => choose('take')} data-testid="take-opt-take">Take it{picked !== null && pos.verdict === 'take' && <span className="chip good">engine agrees</span>}</button>
            <button className="btn" disabled={picked !== null} onClick={() => choose('decline')} data-testid="take-opt-decline">Leave it{picked !== null && pos.verdict === 'decline' && <span className="chip good">engine agrees</span>}</button>
          </div>
          {picked !== null && (
            <div className="stack fade-in" style={{ marginTop: 10 }} data-testid="take-feedback">
              <div className={`feedback ${ok ? 'ok' : 'no'}`}>
                <b className="tag">{pos.verdict === 'take' ? (ok ? 'Right: take it' : 'It should be taken') : ok ? 'Right: leave it' : 'It should be left alone'}</b>
                {pos.verdict === 'take'
                  ? <>After <span className="san">{lines.take[0]}</span> {who} is {standing(pos.scoreTake)}: {formatLine(pos.fen, lines.take)}. The best way to decline, <span className="san">{lines.decline[0]}</span>, leaves {who} {standing(pos.scoreDecline)}.</>
                  : <>After <span className="san">{lines.decline[0]}</span> {who} is {standing(pos.scoreDecline)}: {formatLine(pos.fen, lines.decline)}. Taking loses more: after <span className="san">{lines.take[0]}</span> {who} is {standing(pos.scoreTake)}, {formatLine(pos.fen, lines.take)}.</>}
              </div>
              {zone && (
                <div className="small" data-testid="take-count">
                  <b>The count near the king on {zone.king}.</b> {other} has {count(zone.attackers.length, 'piece')} bearing on the squares round it ({list(zone.attackers)}). {who} has {count(zone.defenders.length, 'piece')} guarding them besides the king ({list(zone.defenders)}).
                  {' '}<span className="muted">Pieces lined up behind others are not counted. The count tells you how careful to be; only the line tells you whether to take.</span>
                </div>
              )}
              <div className="row">
                <button className="btn sm" onClick={() => setShow(show === 'take' ? null : 'take')} data-testid="take-show-take">{show === 'take' ? 'Back to the position' : 'Show the line after taking'}</button>
                <button className="btn sm" onClick={() => setShow(show === 'decline' ? null : 'decline')} data-testid="take-show-decline">{show === 'decline' ? 'Back to the position' : 'Show the line after declining'}</button>
              </div>
              <NextBtn onNext={onNext} />
            </div>
          )}
        </div>
        <p className="tiny faint" style={{ margin: 0 }}>From a game the engine played against itself, started from a sharp opening. The best capture and the best move that leaves the piece were both searched by Stockfish at depth 16, and they differ by at least a pawn; that is a judgement and not a proof. Not hand-reviewed.</p>
      </div>
    </div>
  );
}

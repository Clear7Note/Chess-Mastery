/** Practice item of the attacking-chess module: "does the sacrifice work?". */
import { useMemo, useRef, useState } from 'react';
import { AnnBoard } from '../../board/AnnBoard';
import { kingZone } from '../../chess/attack';
import { Chess, PIECE_NAME, formatLine, tryMove, uciLineToSan, type Placed, type Square } from '../../chess/core';
import type { SacPosition } from '../../content/practice';
import { Icon } from '../../ui/kit';
import type { ItemResult } from './PuzzlePlayer';
import { useLineReplay } from '../../ui/Replay';

interface Common { onResult: (r: ItemResult) => void; onNext: () => void }
const NextBtn = ({ onNext }: { onNext: () => void }) => <button className="btn primary" onClick={onNext} data-testid="next-item">Next <Icon name="right" size={16} /></button>;
const side = (fen: string) => (fen.split(' ')[1] === 'b' ? 'Black' : 'White');
const turn = (fen: string) => (fen.split(' ')[1] === 'b' ? 'b' : 'w') as 'w' | 'b';
const fenAfterUci = (fen: string, ucis: string[]) => { const c = new Chess(fen); let last: { from: Square; to: Square } | null = null; for (const u of ucis) { const m = tryMove(c, u); if (!m) break; last = { from: m.from, to: m.to }; } return { fen: c.fen(), last }; };
const pawnsText = (cp: number) => (Math.abs(cp) >= 1000 ? 'a decisive amount' : `about ${(Math.abs(cp) / 100).toFixed(1)} pawns`);
const list = (ps: Placed[]) => (ps.length ? ps.map((p) => `${PIECE_NAME[p.type]} on ${p.square}`).join(', ') : 'none');
const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/** Does the sacrifice work? A piece can take a pawn in front of the king and be taken back. */
export function SacItem({ pos, onResult, onNext }: Common & { pos: SacPosition }) {
  const [picked, setPicked] = useState<null | boolean>(null);
  const [show, setShow] = useState<null | 'move' | 'best'>(null);
  const t0 = useRef(Date.now());
  const who = side(pos.fen), col = turn(pos.fen), them = col === 'w' ? 'b' : 'w';
  const other = col === 'w' ? 'Black' : 'White';
  const san = useMemo(() => uciLineToSan(pos.fen, [pos.move])[0], [pos]);
  const bestSan = useMemo(() => uciLineToSan(pos.fen, [pos.best])[0], [pos]);
  const lines = useMemo(() => ({ move: uciLineToSan(pos.fen, pos.line), best: uciLineToSan(pos.fen, pos.bestLine) }), [pos]);
  const zone = useMemo(() => kingZone(new Chess(pos.fen), them), [pos, them]);
  const piece = useMemo(() => new Chess(pos.fen).get(pos.move.slice(0, 2) as Square)?.type ?? 'n', [pos]);
  const choose = (works: boolean) => {
    if (picked !== null) return;
    setPicked(works);
    onResult({ ok: works === pos.sound, firstTry: true, hints: 0, ms: Date.now() - t0.current });
  };
  const ok = picked === pos.sound;
  const same = pos.best === pos.move;
  const lr = useLineReplay(pos.fen, show ? (show === 'move' ? pos.line : pos.bestLine) : null);
  const view = lr.view ?? { fen: pos.fen, last: null };
  return (
    <div className="trainer" data-testid="sac-item" data-sound={pos.sound ? 'yes' : 'no'}>
      <div className="trainer-board"><div className="board-box"><AnnBoard fen={view.fen} orientation={col} lastMove={view.last} ann={show ? undefined : [`B:${pos.move.slice(0, 2)}>${pos.move.slice(2, 4)}`]} ariaLabel="Practice board" allowDraw /></div>{lr.bar}</div>
      <div className="trainer-side">
        <div className="card">
          <div className="step-kind"><span className="chip accent">{who} to move</span><span className="chip">Does the sacrifice work?</span></div>
          <div className="prompt">{who} can give up a {PIECE_NAME[piece]} for a pawn in front of the king with <span className="san">{san}</span>. Count the pieces {who} has near the king and the pieces {other} has to defend it, look at what happens after the recapture, and decide.</div>
          <div className="row">
            <button className="btn" disabled={picked !== null} onClick={() => choose(true)} data-testid="sac-opt-works">It works{picked !== null && pos.sound && <span className="chip good">engine agrees</span>}</button>
            <button className="btn" disabled={picked !== null} onClick={() => choose(false)} data-testid="sac-opt-fails">It fails{picked !== null && !pos.sound && <span className="chip good">engine agrees</span>}</button>
          </div>
          {picked !== null && (
            <div className="stack fade-in" style={{ marginTop: 10 }} data-testid="sac-feedback">
              <div className={`feedback ${ok ? 'ok' : 'no'}`}>
                <b className="tag">{pos.sound ? (ok ? 'Right: it works' : 'It works') : ok ? 'Right: it fails' : 'It fails'}</b>
                {pos.sound
                  ? <>{same ? <>The sacrifice is the engine’s first choice</> : <>The engine rates the sacrifice {pos.loss < 10 ? 'level with' : `within ${(Math.max(pos.loss, 10) / 100).toFixed(1)} of a pawn of`} its first choice, <span className="san">{bestSan}</span></>}, and it leaves {who} better by {pawnsText(pos.score)}. Its line: {formatLine(pos.fen, lines.move)}.</>
                  : <>The sacrifice is {pawnsText(pos.loss)} worse than <span className="san">{bestSan}</span>. After <span className="san">{san}</span> the engine’s line is {formatLine(pos.fen, lines.move)}. It prefers {formatLine(pos.fen, lines.best)}.</>}
              </div>
              {zone && (
                <div className="small" data-testid="sac-count">
                  <b>The count near the king on {zone.king}.</b> {who} has {count(zone.attackers.length, 'piece')} bearing on the squares round it ({list(zone.attackers)}){zone.attackingPawns.length ? ` and ${count(zone.attackingPawns.length, 'pawn')}` : ''}. {other} has {count(zone.defenders.length, 'piece')} guarding them besides the king ({list(zone.defenders)}) and {count(zone.shield.length, 'pawn')} in front of it.
                  {' '}<span className="muted">Pieces lined up behind others are not counted. The count says whether an attack is worth looking at; the line says whether it works.</span>
                </div>
              )}
              <div className="row">
                <button className="btn sm" onClick={() => setShow(show === 'move' ? null : 'move')} data-testid="sac-show-move">{show === 'move' ? 'Back to the position' : 'Show the line after the sacrifice'}</button>
                {!same && <button className="btn sm" onClick={() => setShow(show === 'best' ? null : 'best')}>{show === 'best' ? 'Back to the position' : 'Show the engine’s choice'}</button>}
              </div>
              <NextBtn onNext={onNext} />
            </div>
          )}
        </div>
        <p className="tiny faint" style={{ margin: 0 }}>From a game the engine played against itself, started from a sharp opening. The sacrifice and the engine’s first choice were both searched by Stockfish at depth 16; a sacrifice called sound is one the engine would play, which is a judgement and not a proof. Not hand-reviewed.</p>
      </div>
    </div>
  );
}

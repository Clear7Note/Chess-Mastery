/** Practice items of the advanced pawn-structures module: "what kind of centre is this?" and break timing for the formations. */
import { useMemo, useRef, useState } from 'react';
import { AnnBoard } from '../../board/AnnBoard';
import { Chess, fileOf, formatLine, pieces, tryMove, uciLineToSan, type Square } from '../../chess/core';
import { CENTRE_ASKS, CENTRE_NAME, formationLead, type CentreType } from '../../chess/formations';
import type { CentrePosition, FormBreakPosition } from '../../content/practice';
import { Icon } from '../../ui/kit';
import type { ItemResult } from './PuzzlePlayer';
import { BreakItem } from './strategyItems';
import { useLineReplay } from '../../ui/Replay';

interface Common { onResult: (r: ItemResult) => void; onNext: () => void }
const NextBtn = ({ onNext }: { onNext: () => void }) => <button className="btn primary" onClick={onNext} data-testid="next-item">Next <Icon name="right" size={16} /></button>;
const NAME = { w: 'White', b: 'Black' } as const;
const turn = (fen: string) => (fen.split(' ')[1] === 'b' ? 'b' : 'w') as 'w' | 'b';
const fenAfterUci = (fen: string, ucis: string[]) => { const c = new Chess(fen); let last: { from: Square; to: Square } | null = null; for (const u of ucis) { const m = tryMove(c, u); if (!m) break; last = { from: m.from, to: m.to }; } return { fen: c.fen(), last }; };

/** Break now, or prepare? for the formations of stage 4: the stage-3 item with the structure named for either side. */
export function FormBreakItem({ pos, onResult, onNext }: Common & { pos: FormBreakPosition }) {
  return <BreakItem pos={pos} lead={formationLead(pos.fen, pos.fm)} onResult={onResult} onNext={onNext} />;
}

const TYPES: CentreType[] = ['closed', 'semi-open', 'open'];
/**
 * What kind of centre is this? The answer is read off the d- and e-pawns by the same rule that chose the position.
 * After the answer: what that kind of centre asks for, as a generality, and the engine's first choice here.
 */
export function CentreItem({ pos, onResult, onNext }: Common & { pos: CentrePosition }) {
  const [picked, setPicked] = useState<null | CentreType>(null);
  const [showLine, setShowLine] = useState(false);
  const t0 = useRef(Date.now());
  const col = turn(pos.fen);
  const line = useMemo(() => uciLineToSan(pos.fen, pos.line), [pos]);
  const end = useMemo(() => fenAfterUci(pos.fen, pos.line), [pos]);
  const centrePawns = useMemo(() => pieces(new Chess(pos.fen)).filter((p) => p.type === 'p' && (fileOf(p.square) === 3 || fileOf(p.square) === 4)).map((p) => p.square), [pos]);
  const choose = (t: CentreType) => {
    if (picked) return;
    setPicked(t);
    onResult({ ok: t === pos.type, firstTry: true, hints: 0, ms: Date.now() - t0.current });
  };
  const ok = picked === pos.type;
  const lr = useLineReplay(pos.fen, showLine ? pos.line : null);
  const view = lr.view ?? { fen: pos.fen, last: null };
  const why = pos.type === 'open' ? 'Neither side has a pawn on the d-file or the e-file.'
    : pos.type === 'closed' ? 'On the d-file and on the e-file a white pawn stands directly in front of a black one, so none of the four can move.'
      : `${NAME[pos.side ?? 'w']} has one centre pawn, on the fourth rank, and ${NAME[pos.side === 'b' ? 'w' : 'b']} has none beyond the third; no pawn is blocked by another.`;
  const score = Math.abs(pos.score) <= 30 ? 'about level' : `better for ${pos.score > 0 ? 'White' : 'Black'} by about ${(Math.abs(pos.score) / 100).toFixed(1)}`;
  return (
    <div className="trainer" data-testid="centre-item" data-type={pos.type}>
      <div className="trainer-board"><div className="board-box"><AnnBoard fen={view.fen} orientation={col} lastMove={view.last} ann={picked && !showLine ? centrePawns.map((s) => `Y:${s}`) : undefined} ariaLabel="Practice board" allowDraw /></div>{lr.bar}</div>
      <div className="trainer-side">
        <div className="card">
          <div className="step-kind"><span className="chip accent">{NAME[col]} to move</span><span className="chip">What kind of centre?</span></div>
          <div className="prompt">Look at the pawns on the d- and e-files and nothing else. Which kind of centre is this? Before you answer, say to yourself what that kind of centre asks of both players.</div>
          <div className="row">
            {TYPES.map((t) => (
              <button key={t} className="btn" disabled={!!picked} onClick={() => choose(t)} data-testid={`centre-opt-${t}`}>{CENTRE_NAME[t]}{picked && pos.type === t && <span className="chip good">this one</span>}</button>
            ))}
          </div>
          {picked && (
            <div className="stack fade-in" style={{ marginTop: 10 }} data-testid="centre-feedback">
              <div className={`feedback ${ok ? 'ok' : 'no'}`}>
                <b className="tag">{ok ? `Right: ${CENTRE_NAME[pos.type].toLowerCase()}` : `It is ${pos.type === 'open' ? 'an open' : pos.type === 'closed' ? 'a closed' : 'a semi-open'} centre`}</b>
                {why} The centre pawns are marked.
              </div>
              <p className="small" style={{ margin: 0 }} data-testid="centre-asks"><b>What it asks for.</b> {CENTRE_ASKS[pos.type]}</p>
              <p className="small" style={{ margin: 0 }}><b>Here.</b> The engine calls the position {score}, and its first choice for {NAME[col]} is {formatLine(pos.fen, line)}. <span className="muted">Compare that move with the generality: it may follow it, or it may answer something concrete.</span></p>
              <div className="row">
                <button className="btn sm" onClick={() => setShowLine(!showLine)} data-testid="centre-show-line">{showLine ? 'Back to the position' : 'Show the engine’s line'}</button>
              </div>
              <NextBtn onNext={onNext} />
            </div>
          )}
        </div>
        <p className="tiny faint" style={{ margin: 0 }}>From a game the engine played against itself. The kind of centre is read off the pawns by a fixed rule; positions the rule cannot classify are left out. The engine’s move was searched by Stockfish at depth 14. Not hand-reviewed.</p>
      </div>
    </div>
  );
}

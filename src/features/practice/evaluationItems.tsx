/** Practice item of the strategic-evaluation module: "is there enough for the material?". */
import { useMemo, useRef, useState } from 'react';
import { AnnBoard } from '../../board/AnnBoard';
import { Chess, formatLine, tryMove, uciLineToSan, type Square } from '../../chess/core';
import { imbalanceSheet } from '../../chess/imbalances';
import { deficitText } from '../../chess/materialText';
import type { CompPosition } from '../../content/practice';
import { Icon } from '../../ui/kit';
import type { ItemResult } from './PuzzlePlayer';
import { useLineReplay } from '../../ui/Replay';

interface Common { onResult: (r: ItemResult) => void; onNext: () => void }
const NextBtn = ({ onNext }: { onNext: () => void }) => <button className="btn primary" onClick={onNext} data-testid="next-item">Next <Icon name="right" size={16} /></button>;
const NAME = { w: 'White', b: 'Black' } as const;
const turn = (fen: string) => (fen.split(' ')[1] === 'b' ? 'b' : 'w') as 'w' | 'b';
const fenAfterUci = (fen: string, ucis: string[]) => { const c = new Chess(fen); let last: { from: Square; to: Square } | null = null; for (const u of ucis) { const m = tryMove(c, u); if (!m) break; last = { from: m.from, to: m.to }; } return { fen: c.fen(), last }; };
/** how the engine's score compares with the bare value of the missing material, for a position where there is not enough */
export const shortNote = (pos: Pick<CompPosition, 'score' | 'deficit'>) => {
  const rel = Math.abs(pos.score) / 100 - pos.deficit;
  return rel > 0.8 ? 'which is more than the missing material alone would account for.' : rel < -0.5 ? 'which is less than the full value of the material: there is something in return.' : 'which is roughly what the material is worth.';
};
const pawnsText = (cp: number) => `${(Math.abs(cp) / 100).toFixed(1)} pawn${Math.abs(cp) >= 95 && Math.abs(cp) < 105 ? '' : 's'}`;

/**
 * Is there enough for the material? One side is behind in points. After the answer the engine's verdict is shown
 * with its line, next to a count of the other differences on the board: those are what the material bought.
 */
export function CompItem({ pos, onResult, onNext }: Common & { pos: CompPosition }) {
  const [picked, setPicked] = useState<null | CompPosition['verdict']>(null);
  const [showLine, setShowLine] = useState(false);
  const t0 = useRef(Date.now());
  const behind = NAME[pos.behind], ahead = NAME[pos.behind === 'w' ? 'b' : 'w'];
  const material = useMemo(() => deficitText(pos.fen).text, [pos]);
  const sheet = useMemo(() => imbalanceSheet(pos.fen).filter((r) => r.key !== 'material'), [pos]);
  const line = useMemo(() => uciLineToSan(pos.fen, pos.line), [pos]);
  const end = useMemo(() => fenAfterUci(pos.fen, pos.line), [pos]);
  const choose = (v: CompPosition['verdict']) => {
    if (picked) return;
    setPicked(v);
    onResult({ ok: v === pos.verdict, firstTry: true, hints: 0, ms: Date.now() - t0.current });
  };
  const ok = picked === pos.verdict;
  const mine = sheet.filter((r) => r.edge === pos.behind).map((r) => r.label);
  const lr = useLineReplay(pos.fen, showLine ? pos.line : null);
  const view = lr.view ?? { fen: pos.fen, last: null };
  return (
    <div className="trainer" data-testid="comp-item" data-verdict={pos.verdict}>
      <div className="trainer-board"><div className="board-box"><AnnBoard fen={view.fen} orientation={turn(pos.fen)} lastMove={view.last} ariaLabel="Practice board" allowDraw /></div>{lr.bar}</div>
      <div className="trainer-side">
        <div className="card">
          <div className="step-kind"><span className="chip accent">{NAME[turn(pos.fen)]} to move</span><span className="chip">Is there enough for the material?</span></div>
          <div className="prompt" data-testid="comp-prompt">
            {material}. Look at what {behind} has in return: a lead in development, open lines, the safer king, the better pieces, weaknesses to aim at. Is it enough to hold the balance?
          </div>
          <div className="row">
            <button className="btn" disabled={!!picked} onClick={() => choose('enough')} data-testid="comp-opt-enough">Enough: {behind} is not worse{picked && pos.verdict === 'enough' && <span className="chip good">engine’s verdict</span>}</button>
            <button className="btn" disabled={!!picked} onClick={() => choose('short')} data-testid="comp-opt-short">Not enough: {ahead} is better{picked && pos.verdict === 'short' && <span className="chip good">engine’s verdict</span>}</button>
          </div>
          {picked && (
            <div className="stack fade-in" style={{ marginTop: 10 }} data-testid="comp-feedback">
              <div className={`feedback ${ok ? 'ok' : 'no'}`}>
                <b className="tag">{ok ? 'The engine agrees' : pos.verdict === 'enough' ? 'The engine finds enough' : 'The engine finds too little'}</b>
                {pos.verdict === 'enough'
                  ? <>{behind} is {pos.score >= 30 ? <>better by about {pawnsText(pos.score)}</> : <>level with {ahead} by its score</>} at three different depths, and is still behind in material several moves into the engine’s line. So what {behind} has is worth the material: look for it in the table.</>
                  : <>{ahead} is better by about {pawnsText(pos.score)}, {shortNote(pos)} Whatever {behind} has in return, the engine does not find it enough.</>}
                {' '}The engine’s line: {formatLine(pos.fen, line)}.
              </div>
              <div className="small" data-testid="comp-sheet">
                <b>The other differences, counted off the board.</b> <span className="muted">A count is not a verdict. Compensation is what these rows are worth in this position, and the engine’s line is the best clue to that.</span>
                <table className="table" style={{ marginTop: 6 }}>
                  <thead><tr><th></th><th>White</th><th>Black</th></tr></thead>
                  <tbody>
                    {sheet.map((r) => (
                      <tr key={r.key}><td><b>{r.label}</b></td><td>{r.w}{r.edge === 'w' && <> <span className="chip good">edge</span></>}</td><td>{r.b}{r.edge === 'b' && <> <span className="chip good">edge</span></>}</td></tr>
                    ))}
                  </tbody>
                </table>
                <p className="muted" style={{ margin: '6px 0 0' }}>
                  {mine.length ? <>The count favours {behind} under: {mine.join(', ').toLowerCase()}.</> : <>No row of the count favours {behind}. {pos.verdict === 'enough' ? 'What the engine values here is something a count cannot see, such as the initiative or a king that cannot find safety.' : ''}</>}
                </p>
              </div>
              <div className="row">
                <button className="btn sm" onClick={() => setShowLine(!showLine)} data-testid="comp-show-line">{showLine ? 'Back to the position' : 'Show where the engine’s line leads'}</button>
              </div>
              <NextBtn onNext={onNext} />
            </div>
          )}
        </div>
        <p className="tiny faint" style={{ margin: 0 }}>From a simulated game. Stockfish searched the position at depths 10, 14 and 18, and it is here only because all three searches gave the same verdict. “Enough” means the side that is behind scores no worse than a quarter of a pawn below level. The table is counted by program, and the position is not hand-reviewed.</p>
      </div>
    </div>
  );
}

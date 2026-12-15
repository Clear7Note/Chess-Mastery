/** Practice items of the middlegame-strategy module: "who stands better?" and "break now, or prepare?". */
import { useMemo, useRef, useState } from 'react';
import { AnnBoard } from '../../board/AnnBoard';
import { Chess, formatLine, tryMove, uciLineToSan, type Square } from '../../chess/core';
import { imbalanceSheet } from '../../chess/imbalances';
import { structuresOf, type StructureFact, type StructureId } from '../../chess/structures';
import { STRUCTURE_NAME, type BreakPosition, type JudgePosition } from '../../content/practice';
import { Icon } from '../../ui/kit';
import type { ItemResult } from './PuzzlePlayer';
import { useLineReplay } from '../../ui/Replay';

interface Common { onResult: (r: ItemResult) => void; onNext: () => void }
const NextBtn = ({ onNext }: { onNext: () => void }) => <button className="btn primary" onClick={onNext} data-testid="next-item">Next <Icon name="right" size={16} /></button>;
const side = (fen: string) => (fen.split(' ')[1] === 'b' ? 'Black' : 'White');
const turn = (fen: string) => (fen.split(' ')[1] === 'b' ? 'b' : 'w') as 'w' | 'b';
const NAME = { w: 'White', b: 'Black' } as const;
const fenAfterUci = (fen: string, ucis: string[]) => { const c = new Chess(fen); let last: { from: Square; to: Square } | null = null; for (const u of ucis) { const m = tryMove(c, u); if (!m) break; last = { from: m.from, to: m.to }; } return { fen: c.fen(), last }; };
const pawnsText = (cp: number) => `${(Math.abs(cp) / 100).toFixed(1)} pawn${Math.abs(cp) >= 95 && Math.abs(cp) < 105 ? '' : 's'}`;

/** what a structure is, said of the side that has it */
const describeFact = (f: StructureFact): string => {
  const who = NAME[f.side];
  if (f.id === 'iqp') return `${who} has an ${STRUCTURE_NAME.iqp}`;
  if (f.id === 'hanging') return `${who} has ${STRUCTURE_NAME.hanging}`;
  if (f.id === 'majority') return `${who} has a ${STRUCTURE_NAME.majority} on the ${f.wing}`;
  if (f.id === 'carlsbad') return `the ${STRUCTURE_NAME.carlsbad}, with ${who}’s two pawns facing three on the queenside`;
  return `the squares round ${who}’s king have lost their bishop`;
};
const sentence = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

type Verdict = JudgePosition['verdict'];
const VERDICT_TEXT: Record<Verdict, string> = { white: 'White is better', level: 'About level', black: 'Black is better' };

/**
 * Who stands better? Material is level in points. After the answer the board's differences are laid out one
 * heading at a time, next to the engine's verdict and its line.
 */
export function JudgeItem({ pos, structures, lead, onResult, onNext }: Common & { pos: JudgePosition; /** the structures this drill is about: their pawns or squares are marked on the board */ structures?: StructureId[]; /** a sentence put before the question */ lead?: string }) {
  const [picked, setPicked] = useState<null | Verdict>(null);
  const [showLine, setShowLine] = useState(false);
  const t0 = useRef(Date.now());
  const who = side(pos.fen);
  const sheet = useMemo(() => imbalanceSheet(pos.fen), [pos]);
  const facts = useMemo(() => (structures?.length ? structuresOf(pos.fen).filter((f) => structures.includes(f.id)) : []), [pos, structures]);
  const line = useMemo(() => uciLineToSan(pos.fen, pos.line), [pos]);
  const end = useMemo(() => fenAfterUci(pos.fen, pos.line), [pos]);
  const choose = (v: Verdict) => {
    if (picked) return;
    setPicked(v);
    onResult({ ok: v === pos.verdict, firstTry: true, hints: 0, ms: Date.now() - t0.current });
  };
  const ok = picked === pos.verdict;
  const favours = (c: 'w' | 'b') => sheet.filter((r) => r.edge === c).map((r) => r.label);
  const fw = favours('w'), fb = favours('b');
  const lr = useLineReplay(pos.fen, showLine ? pos.line : null);
  const view = lr.view ?? { fen: pos.fen, last: null };
  return (
    <div className="trainer" data-testid="judge-item" data-verdict={pos.verdict}>
      <div className="trainer-board"><div className="board-box"><AnnBoard fen={view.fen} orientation={turn(pos.fen)} lastMove={view.last} ann={showLine ? undefined : facts.flatMap((f) => f.squares.map((s) => `Y:${s}`))} ariaLabel="Practice board" allowDraw /></div>{lr.bar}</div>
      <div className="trainer-side">
        <div className="card">
          <div className="step-kind"><span className="chip accent">{who} to move</span><span className="chip">Who stands better?</span><span className="chip">Material is level</span></div>
          <div className="prompt">
            {facts.length > 0 && <>{sentence(facts.map(describeFact).join('; '))} (marked). </>}
            {lead ? <span data-testid="judge-lead">{lead} The points are level. Ask what each of the unlike pieces can do in this position, then go through the other differences: pawn structure, space, piece activity, king safety. Then decide who stands better.</span> : <>Neither side is ahead in material. Go through the differences one at a time: minor pieces, pawn structure, space, piece activity, king safety. Then decide who stands better.</>}
          </div>
          <div className="row">
            {(['white', 'level', 'black'] as const).map((v) => (
              <button key={v} className="btn" disabled={!!picked} onClick={() => choose(v)} data-testid={`judge-opt-${v}`}>{VERDICT_TEXT[v]}{picked && pos.verdict === v && <span className="chip good">engine’s verdict</span>}</button>
            ))}
          </div>
          {picked && (
            <div className="stack fade-in" style={{ marginTop: 10 }} data-testid="judge-feedback">
              <div className={`feedback ${ok ? 'ok' : 'no'}`}>
                <b className="tag">{ok ? 'The engine agrees' : pos.verdict === 'level' ? 'The engine calls it level' : `The engine prefers ${pos.verdict === 'white' ? 'White' : 'Black'}`}</b>
                {pos.verdict === 'level'
                  ? <>Its score is within 0.3 of a pawn of zero at three different depths.</>
                  : <>{pos.verdict === 'white' ? 'White' : 'Black'} is better by about {pawnsText(pos.score)}, with material still level several moves into the engine’s line. So the advantage is positional: look for it in the table.</>}
                {' '}The engine’s line: {formatLine(pos.fen, line)}.
              </div>
              <div className="small" data-testid="imbalance-sheet">
                <b>The differences, counted off the board.</b> <span className="muted">A count is not a verdict. Which row decides is the question, and the engine’s line is the best clue.</span>
                <table className="table" style={{ marginTop: 6 }}>
                  <thead><tr><th></th><th>White</th><th>Black</th></tr></thead>
                  <tbody>
                    {sheet.map((r) => (
                      <tr key={r.key}><td><b>{r.label}</b></td><td>{r.w}{r.edge === 'w' && <> <span className="chip good">edge</span></>}</td><td>{r.b}{r.edge === 'b' && <> <span className="chip good">edge</span></>}</td></tr>
                    ))}
                  </tbody>
                </table>
                <p className="muted" style={{ margin: '6px 0 0' }}>
                  {fw.length ? <>The count favours White under: {fw.join(', ').toLowerCase()}. </> : null}
                  {fb.length ? <>It favours Black under: {fb.join(', ').toLowerCase()}. </> : null}
                  {!fw.length && !fb.length ? <>No row shows a gap worth mentioning. </> : null}
                </p>
              </div>
              <div className="row">
                <button className="btn sm" onClick={() => setShowLine(!showLine)} data-testid="judge-show-line">{showLine ? 'Back to the position' : 'Show where the engine’s line leads'}</button>
              </div>
              <NextBtn onNext={onNext} />
            </div>
          )}
        </div>
        <p className="tiny faint" style={{ margin: 0 }}>From a simulated game. Stockfish searched the position at depths 8, 12 and 16, and it is here only because all three searches gave the same verdict. The table is counted by program, and the position is not hand-reviewed.</p>
      </div>
    </div>
  );
}

const OWNS: Record<StructureId, (wing?: string) => string> = {
  iqp: () => 'an isolated d-pawn', hanging: () => 'hanging pawns on the c- and d-files', carlsbad: () => 'the minority attack under way on the queenside',
  majority: (wing) => `an extra pawn on the ${wing ?? 'wing'}`, 'colour-complex': () => 'a weak colour complex',
};

/** Break now, or prepare? The side with a pawn structure can play its thematic advance at once. */
export function BreakItem({ pos, lead, onResult, onNext }: Common & { pos: Omit<BreakPosition, 'st' | 'id' | 'rating' | 'source'> & { st?: StructureId }; /** names the structure in place of the stage-3 wording, for the formations of stage 4 */ lead?: string }) {
  const [picked, setPicked] = useState<null | boolean>(null);
  const [show, setShow] = useState<null | 'move' | 'best'>(null);
  const t0 = useRef(Date.now());
  const who = side(pos.fen), col = turn(pos.fen);
  const other = col === 'w' ? 'Black' : 'White';
  const san = useMemo(() => uciLineToSan(pos.fen, [pos.move])[0], [pos]);
  const bestSan = useMemo(() => uciLineToSan(pos.fen, [pos.best])[0], [pos]);
  const lines = useMemo(() => ({ move: uciLineToSan(pos.fen, pos.line), best: uciLineToSan(pos.fen, pos.bestLine) }), [pos]);
  const fact = useMemo(() => (pos.st ? structuresOf(pos.fen).find((f) => f.id === pos.st && f.side === col) : undefined), [pos, col]);
  const to = pos.move.slice(2, 4) as Square;
  const count = useMemo(() => { const c = new Chess(pos.fen); return { own: c.attackers(to, col).filter((s) => s !== pos.move.slice(0, 2)).length, opp: c.attackers(to, col === 'w' ? 'b' : 'w').length }; }, [pos, to, col]);
  const choose = (now: boolean) => {
    if (picked !== null) return;
    setPicked(now);
    onResult({ ok: now === pos.now, firstTry: true, hints: 0, ms: Date.now() - t0.current });
  };
  const ok = picked === pos.now;
  const same = pos.best === pos.move;
  const lr = useLineReplay(pos.fen, show ? (show === 'move' ? pos.line : pos.bestLine) : null);
  const view = lr.view ?? { fen: pos.fen, last: null };
  const plural = (n: number) => `${n} piece${n === 1 ? '' : 's'} or pawn${n === 1 ? '' : 's'}`;
  return (
    <div className="trainer" data-testid="break-item" data-now={pos.now ? 'yes' : 'no'}>
      <div className="trainer-board"><div className="board-box"><AnnBoard fen={view.fen} orientation={col} lastMove={view.last} ann={show ? undefined : [`B:${pos.move.slice(0, 2)}>${to}`]} ariaLabel="Practice board" allowDraw /></div>{lr.bar}</div>
      <div className="trainer-side">
        <div className="card">
          <div className="step-kind"><span className="chip accent">{who} to move</span><span className="chip">Break now, or prepare?</span></div>
          <div className="prompt">{lead ? <><span data-testid="break-lead">{lead}</span> {who} can play <span className="san">{san}</span> at once.</> : <>{who} has {OWNS[pos.st ?? 'iqp'](fact?.wing)} and can play <span className="san">{san}</span> at once.</>} Count who controls the square the pawn is going to, and look at what the advance opens and what it leaves behind. Is this the moment?</div>
          <div className="row">
            <button className="btn" disabled={picked !== null} onClick={() => choose(true)} data-testid="break-opt-now">Play it now{picked !== null && pos.now && <span className="chip good">engine agrees</span>}</button>
            <button className="btn" disabled={picked !== null} onClick={() => choose(false)} data-testid="break-opt-wait">Not yet{picked !== null && !pos.now && <span className="chip good">engine agrees</span>}</button>
          </div>
          {picked !== null && (
            <div className="stack fade-in" style={{ marginTop: 10 }} data-testid="break-feedback">
              <div className={`feedback ${ok ? 'ok' : 'no'}`}>
                <b className="tag">{pos.now ? (ok ? 'Right: now' : 'It was time') : ok ? 'Right: not yet' : 'It was too early'}</b>
                {pos.now
                  ? <>{same ? <>The advance is the engine’s first choice.</> : <>The engine rates the advance {pos.loss < 10 ? 'level with' : `within ${(Math.max(pos.loss, 10) / 100).toFixed(1)} of a pawn of`} its first choice, <span className="san">{bestSan}</span>.</>} Its line: {formatLine(pos.fen, lines.move)}.</>
                  : <>The advance is about {pawnsText(pos.loss)} worse than <span className="san">{bestSan}</span>. After <span className="san">{san}</span> the engine’s line is {formatLine(pos.fen, lines.move)}. It prefers {formatLine(pos.fen, lines.best)}.</>}
              </div>
              <div className="small" data-testid="break-count">
                <b>The count on {to}.</b> {who} has {plural(count.own)} bearing on the square, not counting the pawn itself; {other} has {plural(count.opp)}. <span className="muted">Pieces lined up behind others are not counted, and the count is only the first question: the advance can also be right or wrong because of what it opens.</span>
              </div>
              <div className="row">
                <button className="btn sm" onClick={() => setShow(show === 'move' ? null : 'move')} data-testid="break-show-move">{show === 'move' ? 'Back to the position' : 'Show the line after the advance'}</button>
                {!same && <button className="btn sm" onClick={() => setShow(show === 'best' ? null : 'best')}>{show === 'best' ? 'Back to the position' : 'Show the engine’s choice'}</button>}
              </div>
              <NextBtn onNext={onNext} />
            </div>
          )}
        </div>
        <p className="tiny faint" style={{ margin: 0 }}>From a game the engine played against itself, started from an opening that reaches this structure. The advance and the engine’s first choice were both searched by Stockfish at depth 16. Not hand-reviewed.</p>
      </div>
    </div>
  );
}

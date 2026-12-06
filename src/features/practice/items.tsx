/** Practice item types other than "solve the position": detection, blunder check, visualisation, opening play, recall. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnnBoard } from '../../board/AnnBoard';
import type { BoardMove } from '../../board/Board';
import { Chess, formatLine, tryChess, tryMove, uciLineToSan, uciOf, PIECE_NAME, type Square } from '../../chess/core';
import { describeChange, whatChanged } from '../../chess/insight';
import type { Puzzle, QuietPosition } from '../../content/practice';
import { getEngine } from '../../engine/browser';
import { judgeMove } from '../../engine/judge';
import { describeScore, formatScore } from '../../engine/uci';
import { useLearner } from '../../learning/store';
import { Icon, Rich } from '../../ui/kit';
import { PuzzlePlayer, type ItemResult } from './PuzzlePlayer';

const side = (fen: string) => (fen.split(' ')[1] === 'b' ? 'Black' : 'White');
const turn = (fen: string) => (fen.split(' ')[1] === 'b' ? 'b' : 'w') as 'w' | 'b';
interface Common { onResult: (r: ItemResult) => void; onNext: () => void }
const NextBtn = ({ onNext }: { onNext: () => void }) => <button className="btn primary" onClick={onNext} data-testid="next-item">Next <Icon name="right" size={16} /></button>;

/** "Is there a tactic here?" Half of the positions are quiet: seeing ghosts is a real and costly habit. */
export function DetectItem({ puzzle, quiet, onResult, onNext }: Common & { puzzle?: Puzzle; quiet?: QuietPosition }) {
  const [answer, setAnswer] = useState<null | 'yes' | 'no'>(null);
  const t0 = useRef(Date.now());
  const fen = puzzle ? puzzle.fen : quiet!.fen;
  const hasTactic = !!puzzle;
  const good = useMemo(() => (quiet ? uciLineToSan(quiet.fen, []).concat(quiet.good.map((u) => uciLineToSan(quiet.fen, [u])[0]).filter(Boolean)) : []), [quiet]);

  if (puzzle && answer === 'yes') {
    return <PuzzlePlayer puzzle={{ ...puzzle, pre: undefined }} showTheme={false} prompt="Correct, there is something here. Now find it." onResult={onResult} onNext={onNext} />;
  }
  const choose = (a: 'yes' | 'no') => {
    setAnswer(a);
    if (puzzle && a === 'yes') return; // judged by the solve that follows
    onResult({ ok: (a === 'yes') === hasTactic, firstTry: true, hints: 0, ms: Date.now() - t0.current });
  };
  return (
    <div className="trainer">
      <div className="trainer-board"><div className="board-box"><AnnBoard fen={fen} orientation={turn(fen)} ariaLabel="Practice board" allowDraw /></div></div>
      <div className="trainer-side">
        <div className="card">
          <div className="step-kind"><span className="chip accent">{side(fen)} to move</span><span className="chip">Tactic or no tactic?</span></div>
          <div className="prompt">Is there a move for {side(fen)} that wins material or mates by force?</div>
          {answer === null && (
            <div className="row">
              <button className="btn" onClick={() => choose('yes')} data-testid="detect-yes">Yes, there is a tactic</button>
              <button className="btn" onClick={() => choose('no')} data-testid="detect-no">No, play a normal move</button>
            </div>
          )}
          {answer === 'no' && puzzle && (
            <div className="stack fade-in">
              <div className="feedback no"><b className="tag">There was one</b>The winning line is {formatLine(puzzle.fen, uciLineToSan(puzzle.fen, puzzle.solution))}. Before deciding a position is quiet, run through every check and capture once.</div>
              <NextBtn onNext={onNext} />
            </div>
          )}
          {answer !== null && quiet && (
            <div className="stack fade-in">
              <div className={`feedback ${answer === 'no' ? 'ok' : 'no'}`}>
                <b className="tag">{answer === 'no' ? 'Right: nothing forced here' : 'No tactic here'}</b>
                {answer === 'no' ? 'Recognising a quiet position is a skill. It tells you to improve a piece instead of hunting for a combination that does not exist.' : 'The engine finds no move that wins material by force. Looking for a tactic that is not there costs time and often leads to an unsound sacrifice.'}
                {good.length > 0 && <> Sound moves the engine likes: {good.slice(0, 4).map((g) => <span key={g} className="san" style={{ marginRight: 6 }}>{g}</span>)}</>}
              </div>
              <NextBtn onNext={onNext} />
            </div>
          )}
        </div>
        <p className="tiny faint" style={{ margin: 0 }}>Positions from simulated games, classified by Stockfish search. Not hand-reviewed.</p>
      </div>
    </div>
  );
}

/** Blunder check: two candidate moves, one of which loses material. Which is safe? */
export function BlunderItem({ puzzle, onResult, onNext }: Common & { puzzle: Puzzle }) {
  const pre = puzzle.pre!;
  const [picked, setPicked] = useState<string | null>(null);
  const [view, setView] = useState<{ fen: string; last: { from: Square; to: Square } | null }>({ fen: pre.fen, last: null });
  const t0 = useRef(Date.now());
  const opts = useMemo(() => {
    const o = [{ uci: pre.blunder, safe: false }, { uci: pre.safe, safe: true }].map((x) => ({ ...x, san: uciLineToSan(pre.fen, [x.uci])[0] }));
    return puzzle.id.charCodeAt(puzzle.id.length - 1) % 2 ? o : o.reverse();
  }, [puzzle, pre]);
  const punish = useMemo(() => uciLineToSan(puzzle.fen, puzzle.solution), [puzzle]);
  const choose = (uci: string, safe: boolean) => {
    if (picked) return;
    setPicked(uci);
    onResult({ ok: safe, firstTry: true, hints: 0, ms: Date.now() - t0.current });
    // show the blunder and its punishment on the board
    const c = new Chess(pre.fen); const m = c.move({ from: pre.blunder.slice(0, 2), to: pre.blunder.slice(2, 4), promotion: pre.blunder[4] });
    setView({ fen: c.fen(), last: { from: m.from, to: m.to } });
    setTimeout(() => { const d = new Chess(puzzle.fen); const r = d.move({ from: puzzle.solution[0].slice(0, 2), to: puzzle.solution[0].slice(2, 4), promotion: puzzle.solution[0][4] }); setView({ fen: d.fen(), last: { from: r.from, to: r.to } }); }, 1100);
  };
  const ann = picked ? undefined : opts.map((o) => `B:${o.uci.slice(0, 2)}>${o.uci.slice(2, 4)}`);
  const blunderSan = opts.find((o) => !o.safe)!.san;
  return (
    <div className="trainer">
      <div className="trainer-board"><div className="board-box"><AnnBoard fen={view.fen} orientation={turn(pre.fen)} lastMove={view.last} ann={ann} ariaLabel="Practice board" allowDraw /></div></div>
      <div className="trainer-side">
        <div className="card">
          <div className="step-kind"><span className="chip accent">{side(pre.fen)} to move</span><span className="chip">Blunder check</span></div>
          <div className="prompt">You are choosing between these two moves. One of them loses material at once. Which one is safe?</div>
          <div className="row">{opts.map((o) => <button key={o.uci} className="btn" disabled={!!picked} onClick={() => choose(o.uci, o.safe)} data-testid={`blunder-opt-${o.safe ? 'safe' : 'bad'}`}><span className="san">{o.san}</span>{picked && (o.safe ? <span className="chip good">safe</span> : <span className="chip danger">loses</span>)}</button>)}</div>
          {picked && (
            <div className="stack fade-in" style={{ marginTop: 10 }}>
              <div className={`feedback ${picked === pre.safe ? 'ok' : 'no'}`}>
                <b className="tag">{picked === pre.safe ? 'Safe choice' : 'That one loses'}</b>
                After <span className="san">{blunderSan}</span> the reply {formatLine(puzzle.fen, punish)} wins material. Before you play a move, ask what it stops defending and what your opponent's checks and captures are afterwards.
              </div>
              <NextBtn onNext={onNext} />
            </div>
          )}
        </div>
        <p className="tiny faint" style={{ margin: 0 }}>From a simulated game. Both moves classified by Stockfish search; not hand-reviewed.</p>
      </div>
    </div>
  );
}

/** Visualisation: read a short line, keep the board still, and say where a piece ends up. */
export function VisualiseItem({ puzzle, onResult, onNext }: Common & { puzzle: Puzzle }) {
  const t0 = useRef(Date.now());
  const q = useMemo(() => {
    const c = new Chess(puzzle.fen);
    const moves = puzzle.solution.slice(0, 5).map((u) => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }));
    // follow the piece that makes the last move of the line back to its starting square
    const lastM = moves[moves.length - 1];
    let start = lastM.from as string;
    for (let i = moves.length - 2; i >= 0; i--) if (moves[i].to === start && moves[i].color === lastM.color) start = moves[i].from;
    const pieceAtStart = new Chess(puzzle.fen).get(start as Square);
    return { sans: moves.map((m) => m.san), finalFen: c.fen(), start, answer: lastM.to as string, piece: pieceAtStart ? PIECE_NAME[pieceAtStart.type] : 'piece', promoted: !!lastM.promotion };
  }, [puzzle]);
  const [chosen, setChosen] = useState<Square[]>([]);
  const [done, setDone] = useState<null | boolean>(null);
  const submit = (sq: Square) => {
    if (done !== null) return;
    setChosen([sq]);
    const ok = sq === q.answer;
    setDone(ok);
    onResult({ ok, firstTry: true, hints: 0, ms: Date.now() - t0.current });
  };
  return (
    <div className="trainer">
      <div className="trainer-board"><div className="board-box">
        <AnnBoard fen={done === null ? puzzle.fen : q.finalFen} orientation={turn(puzzle.fen)} ann={done === null ? [`Y@${q.start}`] : [`${done ? 'G' : 'R'}:${chosen[0]}`, `G@${q.answer}`]}
          select={done === null ? { chosen, onToggle: submit } : null} ariaLabel="Visualisation board" />
      </div></div>
      <div className="trainer-side">
        <div className="card">
          <div className="step-kind"><span className="chip accent">Visualise</span><span className="chip">{q.sans.length} moves deep</span></div>
          <p className="small muted" style={{ margin: '0 0 6px' }}>Do not move the pieces. Play this line in your head:</p>
          <div className="prompt" style={{ fontFamily: 'var(--font-sans)' }}>{formatLine(puzzle.fen, q.sans)}</div>
          <div className="prompt">Where does the {q.piece} that starts on {q.start} (marked) stand at the end? Click the square.</div>
          {done !== null && (
            <div className="stack fade-in">
              <div className={`feedback ${done ? 'ok' : 'no'}`}><b className="tag">{done ? 'Correct' : `It ends on ${q.answer}`}</b>The board now shows the final position. {done ? 'Seeing the end of a line before playing it is exactly what calculation is.' : 'Replay the line slowly in your head, naming the square each piece lands on.'}</div>
              <NextBtn onNext={onNext} />
            </div>
          )}
        </div>
        <p className="tiny faint" style={{ margin: 0 }}>Line taken from an engine-verified practice position.</p>
      </div>
    </div>
  );
}

/** Opening play: choose a sound developing move in a quiet opening position. Judged by the engine, explained by rule-based facts. */
export function OpeningItem({ quiet, onResult, onNext }: Common & { quiet: QuietPosition }) {
  const engineOn = useLearner((s) => s.settings.engineInLessons);
  const [fen, setFen] = useState(quiet.fen);
  const [last, setLast] = useState<{ from: Square; to: Square } | null>(null);
  const [fb, setFb] = useState<{ ok: boolean; title: string; text: string; facts: string[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const t0 = useRef(Date.now());
  useEffect(() => { setFen(quiet.fen); setLast(null); setFb(null); t0.current = Date.now(); }, [quiet]);
  const goodSan = useMemo(() => quiet.good.map((u) => uciLineToSan(quiet.fen, [u])[0]).filter(Boolean), [quiet]);
  const isOpening = (parseInt(quiet.fen.split(' ')[5] ?? '1', 10) || 1) <= 12;
  const onMove = (bm: BoardMove) => {
    if (fb || busy) return;
    const c = tryChess(quiet.fen)!; const m = tryMove(c, bm); if (!m) return;
    const uci = uciOf(m);
    setFen(c.fen()); setLast({ from: m.from, to: m.to });
    const rep = whatChanged(quiet.fen, m.san); const facts = rep ? describeChange(rep).slice(0, 4) : [];
    const finish = (ok: boolean, title: string, text: string) => { setFb({ ok, title, text, facts }); onResult({ ok, firstTry: true, hints: 0, ms: Date.now() - t0.current }); };
    if (quiet.good.includes(uci)) { finish(true, `${m.san}: a sound move`, 'The engine counts this among the best moves in the position.'); return; }
    if (!engineOn) { finish(false, `${m.san}: not among the engine's top moves`, `Its preferred moves were ${goodSan.slice(0, 3).join(', ')}. Engine checks are off, so your move was not examined further.`); return; }
    setBusy(true);
    getEngine().then((e) => judgeMove(e, quiet.fen, uci, 13)).then((j) => {
      setBusy(false);
      if (j.loss <= 50) finish(true, `${m.san}: fine`, `About as good as the engine's first choice (${formatScore(j.played)} against ${formatScore(j.best)}).`);
      else finish(false, `${m.san}: there was better`, `${describeScore(j.played)} after your move (${formatScore(j.played)}); the engine preferred ${goodSan[0] ?? uciLineToSan(quiet.fen, [j.best.pv[0]])[0]} (${formatScore(j.best)}). A likely reply: ${formatLine(quiet.fen, uciLineToSan(quiet.fen, j.played.pv.slice(0, 3)))}.`);
    }).catch(() => { setBusy(false); finish(false, `${m.san}: could not be checked`, 'The engine was unavailable.'); });
  };
  return (
    <div className="trainer">
      <div className="trainer-board"><div className="board-box"><AnnBoard fen={fen} orientation={turn(quiet.fen)} interactive={!fb && !busy} onMove={onMove} lastMove={last} ariaLabel="Quiet position practice board" allowDraw /></div></div>
      <div className="trainer-side">
        <div className="card">
          <div className="step-kind"><span className="chip accent">{side(quiet.fen)} to move</span><span className="chip">{isOpening ? 'Opening principles' : 'Quiet position'}</span></div>
          <div className="prompt">{isOpening ? 'Nothing is hanging and there is no tactic. Play a sound move: develop, fight for the centre, or make your king safe.' : 'Nothing is hanging and there is no tactic. Play a sound improving move: find the piece that is doing least and give it a better square, or take an open line.'}</div>
          {busy && <p className="muted small">Checking your move…</p>}
          {fb && (
            <div className="stack fade-in">
              <div className={`feedback ${fb.ok ? 'ok' : 'no'}`}><b className="tag">{fb.title}</b><Rich text={fb.text} /></div>
              {fb.facts.length > 0 && <ul className="bullets small">{fb.facts.map((f, i) => <li key={i}>{f}</li>)}</ul>}
              <NextBtn onNext={onNext} />
            </div>
          )}
        </div>
        <p className="tiny faint" style={{ margin: 0 }}>Position from a game simulated by the engine. Moves are judged by Stockfish, so several answers can be right. The ideas behind them are explained in the lessons on {isOpening ? 'opening play' : 'piece activity'}.</p>
      </div>
    </div>
  );
}

/** Self-graded recall for ideas that have no auto-checkable drill. Clearly labelled as self-assessment. */
export function RecallItem({ title, question, answer, points, lessonId, onResult, onNext }: Common & { title: string; question: string; answer: string; points: string[]; lessonId?: string }) {
  const [shown, setShown] = useState(false);
  const [graded, setGraded] = useState(false);
  const t0 = useRef(Date.now());
  const grade = (g: 'knew' | 'partly' | 'forgot') => { setGraded(true); onResult({ ok: g !== 'forgot', firstTry: g === 'knew', hints: g === 'partly' ? 1 : 0, ms: Date.now() - t0.current }); };
  return (
    <div className="card" style={{ maxWidth: 720, margin: '0 auto' }}>
      <div className="step-kind"><span className="chip accent">Recall</span><span className="chip">{title}</span></div>
      <div className="prompt">{question}</div>
      <p className="small muted">Say the answer to yourself, or write it down, before you reveal it. Recalling is what strengthens memory; re-reading does not.</p>
      {!shown && <button className="btn primary" onClick={() => setShown(true)} data-testid="recall-show">Show the answer</button>}
      {shown && (
        <div className="stack fade-in">
          <div className="note"><Rich text={answer} /></div>
          {points.length > 0 && <ul className="bullets small">{points.map((p, i) => <li key={i}><Rich text={p} /></li>)}</ul>}
          {!graded ? (
            <div className="row"><span className="small muted">How did you do? (your own judgement)</span>
              <button className="btn sm" onClick={() => grade('knew')} data-testid="recall-knew">I had it</button>
              <button className="btn sm" onClick={() => grade('partly')}>Partly</button>
              <button className="btn sm" onClick={() => grade('forgot')}>I had forgotten</button>
            </div>
          ) : (
            <div className="row"><NextBtn onNext={onNext} />{lessonId && <a className="btn sm" href={`#/lesson/${lessonId}`}>Reopen the lesson</a>}</div>
          )}
        </div>
      )}
    </div>
  );
}

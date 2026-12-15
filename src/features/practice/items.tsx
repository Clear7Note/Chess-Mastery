/** Practice item types other than "solve the position": detection, blunder check, visualisation, opening play, recall. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnnBoard } from '../../board/AnnBoard';
import type { BoardMove } from '../../board/Board';
import { Chess, formatLine, tryChess, tryMove, uciLineToSan, uciOf, PIECE_NAME, type Square } from '../../chess/core';
import { describeChange, whatChanged } from '../../chess/insight';
import { material } from '../../chess/insight';
import { describeGuards, pawnMoveReason, pawnMoveView } from '../../chess/pawnmove';
import { tradeFacts } from '../../chess/tradefacts';
import { materialLedger } from '../../content/calcshape';
import { GAIN_BUCKETS, gainBucket, shapeOf, type PawnMovePosition, type Puzzle, type QuietPosition, type TradePosition } from '../../content/practice';
import { getEngine } from '../../engine/browser';
import { judgeMove } from '../../engine/judge';
import { describeScore, formatScore } from '../../engine/uci';
import { useLearner } from '../../learning/store';
import { Icon, Rich } from '../../ui/kit';
import { PuzzlePlayer, type ItemResult } from './PuzzlePlayer';
import { ReplayBar, plyLast, uciPlies, useLineReplay } from '../../ui/Replay';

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
export function BlunderItem({ puzzle, deep, onResult, onNext }: Common & { puzzle: Puzzle; /** the punishment is at least two moves long */ deep?: boolean }) {
  const pre = puzzle.pre!;
  const [picked, setPicked] = useState<string | null>(null);
  // after the answer the board shows the blunder and then its punishment; `at` is the entry of that line being shown
  const plies = useMemo(() => uciPlies(pre.fen, [pre.blunder, ...puzzle.solution]), [puzzle, pre]);
  const [at, setAt] = useState(0);
  const view = { fen: plies[at]?.fen ?? pre.fen, last: plyLast(plies[at]) };
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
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
    setAt(Math.min(1, plies.length - 1));
    timer.current = setTimeout(() => setAt((i) => (i === 1 ? Math.min(2, plies.length - 1) : i)), 1100);
  };
  const ann = picked ? undefined : opts.map((o) => `B:${o.uci.slice(0, 2)}>${o.uci.slice(2, 4)}`);
  const blunderSan = opts.find((o) => !o.safe)!.san;
  return (
    <div className="trainer">
      <div className="trainer-board"><div className="board-box"><AnnBoard fen={view.fen} orientation={turn(pre.fen)} lastMove={view.last} ann={ann} ariaLabel="Practice board" allowDraw /></div>
        {picked && <ReplayBar plies={plies} index={at} onIndex={(i) => { if (timer.current) clearTimeout(timer.current); setAt(i); }} title="The line, move by move" />}</div>
      <div className="trainer-side">
        <div className="card">
          <div className="step-kind"><span className="chip accent">{side(pre.fen)} to move</span><span className="chip">Blunder check</span></div>
          <div className="prompt">{deep ? 'You are choosing between these two moves. One of them loses material, and the punishment takes at least two moves to see. Rule one out: which one is safe?' : 'You are choosing between these two moves. One of them loses material at once. Which one is safe?'}</div>
          <div className="row">{opts.map((o) => <button key={o.uci} className="btn" disabled={!!picked} onClick={() => choose(o.uci, o.safe)} data-testid={`blunder-opt-${o.safe ? 'safe' : 'bad'}`}><span className="san">{o.san}</span>{picked && (o.safe ? <span className="chip good">safe</span> : <span className="chip danger">loses</span>)}</button>)}</div>
          {picked && (
            <div className="stack fade-in" style={{ marginTop: 10 }}>
              <div className={`feedback ${picked === pre.safe ? 'ok' : 'no'}`}>
                <b className="tag">{picked === pre.safe ? 'Safe choice' : 'That one loses'}</b>
                After <span className="san">{blunderSan}</span> the reply {formatLine(puzzle.fen, punish)} wins material. {deep ? 'A candidate is ruled out by one line that refutes it. Follow the forcing replies to your move until they stop, not only the first one.' : "Before you play a move, ask what it stops defending and what your opponent's checks and captures are afterwards."}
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

const pawns = (cp: number) => (Math.abs(cp) >= 9000 ? (cp > 0 ? 'winning by force' : 'losing by force') : `${cp > 0 ? '+' : cp < 0 ? '−' : ''}${(Math.abs(cp) / 100).toFixed(1)}`);
const fenAfterUci = (fen: string, ucis: string[]) => { const c = new Chess(fen); let last: { from: Square; to: Square } | null = null; for (const u of ucis) { const m = tryMove(c, u); if (!m) break; last = { from: m.from, to: m.to }; } return { fen: c.fen(), last }; };
const TRADED: Record<TradePosition['piece'], string> = { q: 'queens', r: 'rooks', m: 'minor pieces' };

/** Trade or keep? One equal exchange is on offer; the engine clearly prefers making it or declining it. */
export function TradeItem({ trade, worse, onResult, onNext }: Common & { trade: TradePosition; /** the drill of the 2000–2200 stage: the mover stands worse, and the footer names that drill's rules */ worse?: boolean }) {
  const [picked, setPicked] = useState<null | 'trade' | 'keep'>(null);
  const [show, setShow] = useState<null | 'trade' | 'keep'>(null);
  const t0 = useRef(Date.now());
  const who = side(trade.fen);
  const tradeSan = useMemo(() => uciLineToSan(trade.fen, [trade.trade])[0], [trade]);
  const lines = useMemo(() => ({ trade: uciLineToSan(trade.fen, trade.lineTrade), keep: uciLineToSan(trade.fen, trade.lineKeep) }), [trade]);
  const mat = useMemo(() => { const m = material(new Chess(trade.fen)); return turn(trade.fen) === 'w' ? { own: m.w, opp: m.b } : { own: m.b, opp: m.w }; }, [trade]);
  const facts = useMemo(() => tradeFacts(trade.fen, trade.trade, trade.lineTrade), [trade]);
  const lr = useLineReplay(trade.fen, show ? (show === 'trade' ? trade.lineTrade : trade.lineKeep) : null);
  const view = lr.view ?? { fen: trade.fen, last: null };
  const choose = (a: 'trade' | 'keep') => {
    if (picked) return;
    setPicked(a);
    onResult({ ok: a === trade.verdict, firstTry: true, hints: 0, ms: Date.now() - t0.current });
  };
  const balance = mat.own === mat.opp ? 'Material is level' : `${who} is ${Math.abs(mat.own - mat.opp)} point${Math.abs(mat.own - mat.opp) === 1 ? '' : 's'} ${mat.own > mat.opp ? 'ahead' : 'behind'}`;
  const ok = picked === trade.verdict;
  return (
    <div className="trainer" data-testid="trade-item" data-verdict={trade.verdict}>
      <div className="trainer-board"><div className="board-box"><AnnBoard fen={view.fen} orientation={turn(trade.fen)} lastMove={view.last} ann={show ? undefined : [`B:${trade.trade.slice(0, 2)}>${trade.trade.slice(2, 4)}`]} ariaLabel="Practice board" allowDraw /></div>{lr.bar}</div>
      <div className="trainer-side">
        <div className="card">
          <div className="step-kind"><span className="chip accent">{who} to move</span><span className="chip">{worse ? 'Worse: exchange or keep?' : 'Trade or keep?'}</span><span className="chip">{balance}</span></div>
          <div className="prompt">{worse && <span data-testid="trade-worse">{who} stands worse: about {(Math.abs(Math.max(trade.scoreTrade, trade.scoreKeep)) / 100).toFixed(1)} pawns down on the engine’s count with the better of the two choices. </span>}{who} can exchange {TRADED[trade.piece]} with <span className="san">{tradeSan}</span>. Should {who} make the exchange now, or keep the pieces on and play something else?</div>
          <div className="row">
            <button className="btn" disabled={!!picked} onClick={() => choose('trade')} data-testid="trade-opt-trade">Exchange{picked && trade.verdict === 'trade' && <span className="chip good">engine prefers</span>}</button>
            <button className="btn" disabled={!!picked} onClick={() => choose('keep')} data-testid="trade-opt-keep">Keep the pieces on{picked && trade.verdict === 'keep' && <span className="chip good">engine prefers</span>}</button>
          </div>
          {picked && (
            <div className="stack fade-in" style={{ marginTop: 10 }} data-testid="trade-feedback">
              <div className={`feedback ${ok ? 'ok' : 'no'}`}>
                <b className="tag">{ok ? 'The engine agrees' : trade.verdict === 'trade' ? 'The exchange was better' : 'Keeping the pieces on was better'}</b>
                Scores are in pawns from {who}’s point of view.
                <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                  <li><b>Exchange ({pawns(trade.scoreTrade)}):</b> {formatLine(trade.fen, lines.trade)}</li>
                  <li><b>Keep ({pawns(trade.scoreKeep)}):</b> {formatLine(trade.fen, lines.keep)}</li>
                </ul>
              </div>
              <div className="small" data-testid="trade-facts">
                <b>Now ask why.</b> <span className="muted">Whose piece was the better one, what does the recapture change, and who is ahead? What the board shows:</span>
                <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>{facts.map((f) => <li key={f}>{f}</li>)}</ul>
              </div>
              <div className="row">
                <button className="btn sm" onClick={() => setShow(show === 'trade' ? null : 'trade')} data-testid="trade-show-trade">{show === 'trade' ? 'Back to the position' : 'Show the exchange line'}</button>
                <button className="btn sm" onClick={() => setShow(show === 'keep' ? null : 'keep')}>{show === 'keep' ? 'Back to the position' : 'Show the other line'}</button>
              </div>
              <NextBtn onNext={onNext} />
            </div>
          )}
        </div>
        <p className="tiny faint" style={{ margin: 0 }}>{worse ? 'From a game the engine played against itself; in most of these games one side started a pawn short. No more than eight pieces besides kings and pawns are left, the side to move is between 0.7 and 4.0 pawns worse, and the two choices differ by 0.7 of a pawn or more at depth 16. Not hand-reviewed. The engine’s preference is a judgement about best play, not a proof.' : 'From a simulated game. Both choices were searched by Stockfish to depth 16, and the position is not hand-reviewed. The engine’s preference is a judgement about best play, not a proof.'}</p>
      </div>
    </div>
  );
}

/** Is this pawn move safe? Half of the moves lose something the pawn was guarding or a line it was closing. */
export function PawnMoveItem({ pos, onResult, onNext }: Common & { pos: PawnMovePosition }) {
  const [picked, setPicked] = useState<null | boolean>(null);
  // after the answer the board shows the pawn move and, when it was unsafe, what follows; `at` is the entry of that line being shown
  const plies = useMemo(() => uciPlies(pos.fen, [pos.move, ...(pos.safe ? [] : pos.refutation)]), [pos]);
  const [at, setAt] = useState(0);
  const view = { fen: plies[at]?.fen ?? pos.fen, last: plyLast(plies[at]) };
  const t0 = useRef(Date.now());
  const who = side(pos.fen);
  const pv = useMemo(() => pawnMoveView(pos.fen, pos.move), [pos]);
  const afterFen = useMemo(() => fenAfterUci(pos.fen, [pos.move]), [pos]);
  const reason = useMemo(() => (pos.safe ? null : pawnMoveReason(pos.fen, pos.move, pos.refutation)), [pos]);
  const line = useMemo(() => uciLineToSan(afterFen.fen, pos.refutation), [pos, afterFen]);
  const bestSan = useMemo(() => uciLineToSan(pos.fen, [pos.best])[0], [pos]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const choose = (saysSafe: boolean) => {
    if (picked !== null) return;
    setPicked(saysSafe);
    onResult({ ok: saysSafe === pos.safe, firstTry: true, hints: 0, ms: Date.now() - t0.current });
    setAt(Math.min(1, plies.length - 1));
    if (!pos.safe && pos.refutation.length) timer.current = setTimeout(() => setAt((i) => (i === 1 ? Math.min(2, plies.length - 1) : i)), 1100);
  };
  const ok = picked === pos.safe;
  return (
    <div className="trainer" data-testid="pawn-item" data-safe={pos.safe ? 'yes' : 'no'}>
      <div className="trainer-board"><div className="board-box"><AnnBoard fen={view.fen} orientation={turn(pos.fen)} lastMove={view.last} ann={picked === null ? [`B:${pos.move.slice(0, 2)}>${pos.move.slice(2, 4)}`] : undefined} ariaLabel="Practice board" allowDraw /></div>
        {picked !== null && <ReplayBar plies={plies} index={at} onIndex={(i) => { if (timer.current) clearTimeout(timer.current); setAt(i); }} title="The line, move by move" />}</div>
      <div className="trainer-side">
        <div className="card">
          <div className="step-kind"><span className="chip accent">{who} to move</span><span className="chip">Is this pawn move safe?</span></div>
          <div className="prompt">{who} is thinking about the pawn move <span className="san">{pv?.san}</span>. Before you answer, ask what the pawn is guarding where it stands and which lines run through its square.</div>
          <div className="row">
            <button className="btn" disabled={picked !== null} onClick={() => choose(true)} data-testid="pawn-opt-safe">It is safe{picked !== null && pos.safe && <span className="chip good">right answer</span>}</button>
            <button className="btn" disabled={picked !== null} onClick={() => choose(false)} data-testid="pawn-opt-bad">It loses something{picked !== null && !pos.safe && <span className="chip good">right answer</span>}</button>
          </div>
          {picked !== null && (
            <div className="stack fade-in" style={{ marginTop: 10 }} data-testid="pawn-feedback">
              <div className={`feedback ${ok ? 'ok' : 'no'}`}>
                <b className="tag">{pos.safe ? (ok ? 'Right: it is safe' : 'It was safe') : ok ? 'Right: it loses' : 'It loses'}</b>
                {pv && <>{describeGuards(pv)} </>}
                {pos.safe
                  ? <>The engine finds nothing against the move: it rates it {pos.loss < 10 ? 'level with' : `within ${(Math.max(pos.loss, 10) / 100).toFixed(1)} of a pawn of`} its best move{bestSan && pos.best !== pos.move ? <>, <span className="san">{bestSan}</span></> : null}.</>
                  : <>{reason?.text} The engine’s line is {formatLine(afterFen.fen, line)}, about {(pos.loss / 100).toFixed(1)} pawns worse than <span className="san">{bestSan}</span>.</>}
              </div>
              <NextBtn onNext={onNext} />
            </div>
          )}
        </div>
        <p className="tiny faint" style={{ margin: 0 }}>From a simulated game. The move was compared with the engine’s best move by Stockfish at depth 16; what the pawn guarded is read off the board. Not hand-reviewed.</p>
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

const POINTS: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 };
const ARTICLE: Record<string, string> = { p: 'a pawn', n: 'a knight', b: 'a bishop', r: 'a rook', q: 'a queen' };
const listPieces = (ps: string[]) => (ps.length ? `${ps.map((x) => ARTICLE[x] ?? x).join(', ')} (${ps.reduce((a, x) => a + (POINTS[x] ?? 0), 0)})` : 'nothing');

/** Count the end of the line: read a line, keep the board still, and say what has been won when it stops. */
export function EvaluateItem({ puzzle, onResult, onNext }: Common & { puzzle: Puzzle }) {
  const t0 = useRef(Date.now());
  const who = side(puzzle.fen), other = who === 'White' ? 'Black' : 'White';
  const q = useMemo(() => {
    const sans = uciLineToSan(puzzle.fen, puzzle.solution);
    const gain = shapeOf(puzzle).g ?? 0;
    return { sans, end: fenAfterUci(puzzle.fen, puzzle.solution), gain, bucket: gainBucket(gain), ledger: materialLedger(puzzle.fen, puzzle.solution) };
  }, [puzzle]);
  const [picked, setPicked] = useState<string | null>(null);
  const [atEnd, setAtEnd] = useState(true);
  const choose = (id: string) => {
    if (picked) return;
    setPicked(id);
    onResult({ ok: id === q.bucket, firstTry: true, hints: 0, ms: Date.now() - t0.current });
  };
  const ok = picked === q.bucket;
  const lr = useLineReplay(puzzle.fen, picked && atEnd ? puzzle.solution : null);
  const view = lr.view ?? { fen: puzzle.fen, last: null };
  const promo = q.ledger.promoted.reduce((a, x) => a + (POINTS[x] ?? 0) - 1, 0);
  return (
    <div className="trainer" data-testid="evaluate-item" data-answer={q.bucket}>
      <div className="trainer-board"><div className="board-box"><AnnBoard fen={view.fen} orientation={turn(puzzle.fen)} lastMove={view.last} ariaLabel="Calculation board" allowDraw={!!picked} /></div>{lr.bar}</div>
      <div className="trainer-side">
        <div className="card">
          <div className="step-kind"><span className="chip accent">{who} to move</span><span className="chip">Count the end of the line</span><span className="chip">{q.sans.length} moves deep</span></div>
          <p className="small muted" style={{ margin: '0 0 6px' }}>Do not move the pieces. Play this line in your head:</p>
          <div className="prompt" style={{ fontFamily: 'var(--font-sans)' }}>{formatLine(puzzle.fen, q.sans)}</div>
          <div className="prompt">When the line stops, what has {who} won? Count what each side has taken.</div>
          <div className="stack" style={{ gap: 6 }}>
            {GAIN_BUCKETS.map((b) => (
              <button key={b.id} className="btn" style={{ justifyContent: 'flex-start', textAlign: 'left' }} disabled={!!picked} onClick={() => choose(b.id)} data-testid={`evaluate-opt-${b.id}`}>
                {b.label}{picked && b.id === q.bucket && <span className="chip good">right answer</span>}{picked === b.id && b.id !== q.bucket && <span className="chip danger">your answer</span>}
              </button>
            ))}
          </div>
          {picked && (
            <div className="stack fade-in" style={{ marginTop: 10 }} data-testid="evaluate-feedback">
              <div className={`feedback ${ok ? 'ok' : 'no'}`}>
                <b className="tag">{ok ? 'Counted correctly' : q.gain === 'mate' ? 'The line ends in checkmate' : `${who} wins ${q.gain} point${q.gain === 1 ? '' : 's'}`}</b>
                {q.gain === 'mate'
                  ? <>The last move is checkmate, so the material no longer matters. On the way {who} took {listPieces(q.ledger.took)} and gave up {listPieces(q.ledger.gave)}.</>
                  : <>{who} took {listPieces(q.ledger.took)}; {other} took {listPieces(q.ledger.gave)}.{promo > 0 ? ` A pawn was promoted, which is worth ${promo} more.` : ''} That leaves {who} {q.gain} point{q.gain === 1 ? '' : 's'} better off than before the line. {other} has nothing to capture in the final position, so the count cannot change on the next move.</>}
                {' '}{ok ? 'A line is only worth playing when you know what it leaves you with.' : 'Go through the line again and keep two lists as you go: what you take, and what you give.'}
              </div>
              <div className="row">
                <button className="btn sm" onClick={() => setAtEnd(!atEnd)}>{atEnd ? 'Show the starting position' : 'Show the final position'}</button>
                <NextBtn onNext={onNext} />
              </div>
            </div>
          )}
        </div>
        <p className="tiny faint" style={{ margin: 0 }}>{puzzle.source === 'composed' ? 'A constructed training position.' : puzzle.source === 'lichess' ? 'Position from a real game, imported from the Lichess puzzle database.' : 'Position from a game simulated by the engine.'} The line is the engine-verified solution of the position; the count is read off the moves. Not hand-reviewed.</p>
      </div>
    </div>
  );
}

/** Is this capture safe? Half of the captures are sound; the other half lose to a reply that the capture allows. */
export function CaptureItem({ puzzle, safe, onResult, onNext }: Common & { puzzle: Puzzle; safe: boolean }) {
  const fen = safe ? puzzle.fen : puzzle.pre!.fen;
  const move = safe ? puzzle.solution[0] : puzzle.pre!.blunder;
  const [picked, setPicked] = useState<null | boolean>(null);
  // after the answer the board shows the capture and what follows it; `at` is the entry of that line being shown
  const plies = useMemo(() => uciPlies(fen, safe ? puzzle.solution : [move, ...puzzle.solution]), [fen, move, puzzle, safe]);
  const [at, setAt] = useState(0);
  const view = { fen: plies[at]?.fen ?? fen, last: plyLast(plies[at]) };
  const t0 = useRef(Date.now());
  const who = side(fen), other = who === 'White' ? 'Black' : 'White';
  const san = useMemo(() => uciLineToSan(fen, [move])[0], [fen, move]);
  // sound: the solution, which starts with the capture. unsound: the solution of the position the capture leads to, which is the other side's.
  const line = useMemo(() => uciLineToSan(puzzle.fen, puzzle.solution), [puzzle]);
  const better = useMemo(() => (safe ? null : uciLineToSan(puzzle.pre!.fen, [puzzle.pre!.safe])[0]), [puzzle, safe]);
  const mates = useMemo(() => { const c = new Chess(puzzle.fen); for (const u of puzzle.solution) if (!tryMove(c, u)) break; return c.isCheckmate(); }, [puzzle]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const choose = (saysSafe: boolean) => {
    if (picked !== null) return;
    setPicked(saysSafe);
    onResult({ ok: saysSafe === safe, firstTry: true, hints: 0, ms: Date.now() - t0.current });
    setAt(Math.min(1, plies.length - 1));
    if (!safe) timer.current = setTimeout(() => setAt((i) => (i === 1 ? Math.min(2, plies.length - 1) : i)), 1100);
  };
  const ok = picked === safe;
  return (
    <div className="trainer" data-testid="capture-item" data-safe={safe ? 'yes' : 'no'}>
      <div className="trainer-board"><div className="board-box"><AnnBoard fen={view.fen} orientation={turn(fen)} lastMove={view.last} ann={picked === null ? [`B:${move.slice(0, 2)}>${move.slice(2, 4)}`] : undefined} ariaLabel="Practice board" allowDraw /></div>
        {picked !== null && <ReplayBar plies={plies} index={at} onIndex={(i) => { if (timer.current) clearTimeout(timer.current); setAt(i); }} title="The line, move by move" />}</div>
      <div className="trainer-side">
        <div className="card">
          <div className="step-kind"><span className="chip accent">{who} to move</span><span className="chip">Is this capture safe?</span></div>
          <div className="prompt">{who} is thinking about the capture <span className="san">{san}</span>. Look at every reply to it, and then one move further. Does the capture hold up?</div>
          <div className="row">
            <button className="btn" disabled={picked !== null} onClick={() => choose(true)} data-testid="capture-opt-safe">Yes, it is sound{picked !== null && safe && <span className="chip good">right answer</span>}</button>
            <button className="btn" disabled={picked !== null} onClick={() => choose(false)} data-testid="capture-opt-bad">No, it loses{picked !== null && !safe && <span className="chip good">right answer</span>}</button>
          </div>
          {picked !== null && (
            <div className="stack fade-in" style={{ marginTop: 10 }} data-testid="capture-feedback">
              <div className={`feedback ${ok ? 'ok' : 'no'}`}>
                <b className="tag">{safe ? (ok ? 'Right: it is sound' : 'It was sound') : ok ? 'Right: it loses' : 'It loses'}</b>
                {safe
                  ? <>The capture is the engine’s best move here{line.length > 1 ? <>, and the line runs {formatLine(puzzle.fen, line)}</> : null}. {mates ? `It ends in checkmate.` : `${who} comes out ahead.`} Turning down a sound capture because it looks risky costs as much as making an unsound one, and only calculation tells the two apart.</>
                  : <>After <span className="san">{san}</span> {other} answers {formatLine(puzzle.fen, line)} and {mates ? 'it is checkmate' : 'wins material'}. The engine preferred <span className="san">{better}</span>, which it rates at least two pawns higher. The first recapture is rarely the whole story: ask what the capture stops defending and which checks it allows.</>}
              </div>
              <NextBtn onNext={onNext} />
            </div>
          )}
        </div>
        <p className="tiny faint" style={{ margin: 0 }}>{puzzle.source === 'composed' ? 'A constructed training position.' : puzzle.source === 'lichess' ? 'Position from a real game, imported from the Lichess puzzle database.' : 'Position from a game simulated by the engine.'} The capture and the line after it were classified by Stockfish search. Not hand-reviewed.</p>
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

import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AnnBoard } from '../../board/AnnBoard';
import type { BoardMove } from '../../board/Board';
import { Chess, tryMove, type Square } from '../../chess/core';
import { ENDGAME_EXERCISES as EXERCISES, ENDGAME_RULES as RULES, endgameItemId, endgameSolved, isEndgameItem, materialLead, pawnOnRank, startsOf, type EndgameExercise as Exercise, type EndgameGoal, type ResolvedStart } from '../../content/endgames';
import { LESSONS, conceptName } from '../../content/index';
import { getEngine, getOpponentEngine } from '../../engine/browser';
import { scoreFor } from '../../engine/uci';
import { LEVEL_LABEL, conceptMastery } from '../../learning/mastery';
import { conceptCategory } from '../../learning/selectors';
import { useLearner } from '../../learning/store';
import { useTimeLog } from '../../learning/useTimeLog';
import { Icon, PageHead, Rich } from '../../ui/kit';
import { ReplayBar, plyLast, plyOf, type ReplayPly } from '../../ui/Replay';

function randomStart(kind: 'kqk' | 'krk'): string {
  for (let i = 0; i < 400; i++) {
    const sq = () => `${'abcdefgh'[Math.floor(Math.random() * 8)]}${1 + Math.floor(Math.random() * 8)}`;
    const bk = `${'cdef'[Math.floor(Math.random() * 4)]}${3 + Math.floor(Math.random() * 4)}`, wk = sq(), p = sq();
    if (new Set([bk, wk, p]).size < 3) continue;
    if (Math.abs(bk.charCodeAt(0) - wk.charCodeAt(0)) <= 1 && Math.abs(+bk[1] - +wk[1]) <= 1) continue;
    const c = new Chess('8/8/8/8/8/8/8/8 w - - 0 1', { skipValidation: true });
    c.put({ type: 'k', color: 'b' }, bk as Square); c.put({ type: 'k', color: 'w' }, wk as Square); c.put({ type: kind === 'kqk' ? 'q' : 'r', color: 'w' }, p as Square);
    const fen = c.fen();
    try {
      const t = new Chess(fen); if (t.isGameOver() || t.inCheck()) continue;
      if (new Chess(fen.replace(' w ', ' b ')).inCheck()) continue; // black must not already be in check
      if (new Chess(fen.replace(' w ', ' b ')).moves().some((m) => m.includes('x'))) continue; // the piece must not hang at once
      return fen;
    } catch { continue; }
  }
  return kind === 'kqk' ? '8/8/8/3k4/8/8/8/KQ6 w - - 0 1' : '8/8/8/3k4/8/8/8/KR6 w - - 0 1';
}

const GOAL_TEXT: Record<EndgameGoal, (max: number) => string> = {
  mate: (max) => `Checkmate the king in at most ${max} moves.`,
  promote: () => 'Promote the pawn safely.',
  draw: () => 'Hold the draw against best play.',
  win: () => 'Win it. The exercise ends when you give mate or are decisively ahead.',
};
const RANK_NAME: Record<number, string> = { 5: 'fifth', 6: 'sixth', 7: 'seventh' };
type Start = ResolvedStart & { index: number };

function Trainer({ ex }: { ex: Exercise }) {
  useTimeLog('endgames');
  const record = useLearner((s) => s.record);
  const evidence = useLearner((s) => s.evidence);
  const nav = useNavigate();
  const [q] = useSearchParams();
  const fixed = useMemo(() => startsOf(ex), [ex]);
  const solvedAt = (i: number) => evidence.some((x) => x.ok && x.itemId === endgameItemId(ex, i));
  const make = (i: number): Start => (ex.random ? { fen: randomStart(ex.random), you: ex.you, goal: ex.goal, maxMoves: ex.maxMoves, gain: 3, index: 0 } : { ...fixed[i], index: i });
  // an exercise with several distinct positions opens on the first one not yet solved; the others start at random
  const first = () => {
    const asked = parseInt(q.get('start') ?? '', 10);
    if (asked >= 1 && asked <= fixed.length) return asked - 1;
    if (!ex.starts) return Math.floor(Math.random() * Math.max(1, fixed.length));
    const i = fixed.findIndex((_, k) => !solvedAt(k));
    return i < 0 ? 0 : i;
  };
  const next = (cur: number) => (ex.starts ? (cur + 1) % fixed.length : Math.floor(Math.random() * Math.max(1, fixed.length)));
  const [start, setStart] = useState<Start>(() => make(first()));
  const { you, goal, maxMoves } = start;
  const [fen, setFen] = useState(start.fen);
  const [last, setLast] = useState<{ from: Square; to: Square } | null>(null);
  const [state, setState] = useState<'playing' | 'thinking' | 'won' | 'failed' | 'noengine'>('playing');
  const [msg, setMsg] = useState('');
  const [moves, setMoves] = useState(0);
  const [hints, setHints] = useState(0);
  const [hintAnn, setHintAnn] = useState<string[] | undefined>();
  const [par, setPar] = useState<number | null>(null);
  const [attempt, setAttempt] = useState(1);
  /** set when a move threw the result away: the position before it, so that the move can be taken back */
  const [undo, setUndo] = useState<{ fen: string; moves: number } | null>(null);
  const [tookBack, setTookBack] = useState(false);
  // every move of this attempt, so that a finished attempt can be stepped through; `at` is the entry looked at (null: the last)
  const [hist, setHist] = useState<ReplayPly[]>([]);
  const [at, setAt] = useState<number | null>(null);
  const reported = useRef(false);
  const t0 = useRef(Date.now());
  const run = useRef(0); // an engine answer that arrives after a restart is ignored

  const finish = (ok: boolean, text: string, back?: { fen: string; moves: number }) => {
    setState(ok ? 'won' : 'failed'); setMsg(text); setUndo(back ?? null);
    if (reported.current) return; reported.current = true;
    const seen = !!ex.starts && solvedAt(start.index);
    record({ concept: ex.concept, source: 'endgame', ok, firstTry: attempt === 1, hints, unfamiliar: !!ex.random || (attempt === 1 && !seen), ms: Date.now() - t0.current, itemId: endgameItemId(ex, start.index), difficulty: ex.difficulty, category: conceptCategory(ex.concept) });
  };
  /** the opponent answers. `mine` is the learner's move that led here: it is judged before the answer is played. */
  const engineMove = async (from: string, mine?: { san: string; before: string; n: number }) => {
    const id = run.current;
    setState('thinking');
    try {
      const e = await getOpponentEngine();
      const a = await e.analyze(from, { depth: 13 });
      if (id !== run.current) return;
      // Has that move thrown the result away? The opponent's own search says so; a deeper search must agree before it counts.
      const limit = goal === 'draw' ? RULES.DRAW_SLIP : goal === 'mate' ? null : RULES.WIN_SLIP;
      if (mine && limit !== null && a.lines[0] && scoreFor(a.lines[0], you) < limit) {
        const deep = await (await getEngine()).analyze(from, { depth: 20 }).catch(() => null);
        if (id !== run.current) return;
        if (deep?.lines[0] && scoreFor(deep.lines[0], you) < limit) {
          return finish(false, goal === 'draw'
            ? `After ${mine.san} the position can no longer be held: the engine now finds a win for your opponent. Take the move back and look for the one that keeps the draw.`
            : `${mine.san} lets the win slip: the engine now sees no more than a draw. Take the move back and compare it with the tips.`, { fen: mine.before, moves: mine.n - 1 });
        }
      }
      const c = new Chess(from); const m = tryMove(c, a.bestmove ?? a.lines[0]?.pv[0] ?? '');
      if (!m) throw new Error('no move');
      setFen(c.fen()); setLast({ from: m.from, to: m.to }); setHist((h) => [...h, plyOf(m)]);
      if (c.isCheckmate()) return finish(false, 'You have been checkmated.');
      if (c.isStalemate() || c.isDraw()) return finish(goal === 'draw', goal === 'draw' ? 'Drawn. The half point is saved.' : 'The game is drawn.');
      const lead = materialLead(c.fen(), you);
      if (goal === 'draw' && lead >= 0 && !c.board().flat().some((p) => p && p.type === 'p')) return finish(true, 'No pawns are left and material is level. Draw secured.');
      if (goal !== 'draw' && !c.board().flat().some((p) => p && p.color === you && p.type !== 'k')) return finish(false, 'Your last piece has been captured. Before each move, check that it cannot be taken for nothing.');
      if (goal === 'win' && lead - materialLead(start.fen, you) >= start.gain) {
        const sure = await (await getEngine()).analyze(c.fen(), { depth: 14 }).catch(() => null);
        if (id !== run.current) return;
        if (sure?.lines[0] && scoreFor(sure.lines[0], you) >= RULES.WIN_SURE) return finish(true, `Won in ${mine?.n ?? moves} moves: you are far enough ahead that the engine counts the game as decided.`);
      }
      if (goal === 'win' && start.pawnTo && pawnOnRank(c.fen(), you, start.pawnTo)) {
        const sure = await (await getEngine()).analyze(c.fen(), { depth: 14 }).catch(() => null);
        if (id !== run.current) return;
        if (sure?.lines[0] && scoreFor(sure.lines[0], you) >= RULES.START_WIN) return finish(true, `Done in ${mine?.n ?? moves} moves: the pawn stands on the ${RANK_NAME[start.pawnTo] ?? `${start.pawnTo}th`} rank and the engine still counts the position as won.${start.after ? ` ${start.after}` : ''}`);
      }
      if (mine && mine.n >= maxMoves) {
        if (goal === 'draw') return finish(true, `You have held the position for ${mine.n} moves and the engine sees no way through.`);
        return finish(false, `That took more than ${maxMoves} moves. The method can be much faster; read the tips and try again.`);
      }
      setState('playing');
    } catch { if (id === run.current) { setState('noengine'); setMsg('The engine opponent could not start, so this exercise cannot be played right now.'); } }
  };
  // start of an attempt: the engine's own estimate of the fastest win, and the first move if the engine starts
  useEffect(() => {
    let live = true;
    setPar(null);
    if (goal === 'mate') getEngine().then((e) => e.analyze(start.fen, { depth: 18 })).then((a) => { const l = a.lines[0]; if (live && l?.mate !== undefined) setPar(Math.abs(l.mate)); }).catch(() => {});
    if (start.fen.split(' ')[1] !== you) void engineMove(start.fen);
    return () => { live = false; };
  }, [start]); // eslint-disable-line react-hooks/exhaustive-deps

  const begin = (s: Start, fresh: boolean) => {
    run.current++; reported.current = false; t0.current = Date.now();
    setAttempt((a) => (fresh ? 1 : a + 1)); setHints(0); setHintAnn(undefined); setMoves(0); setLast(null); setMsg(''); setUndo(null); setTookBack(false); setHist([]); setAt(null); setState('playing'); setFen(s.fen);
    setStart({ ...s }); // a new object, so the effect above runs even for the same position
  };
  const takeBack = () => { if (!undo) return; run.current++; setAt(null); setHist((h) => { const k = h.map((x) => x.fen).lastIndexOf(undo.fen); return k >= 0 ? h.slice(0, k + 1) : []; }); setFen(undo.fen); setMoves(undo.moves); setLast(null); setHintAnn(undefined); setMsg(''); setUndo(null); setTookBack(true); setState('playing'); };

  const onMove = (bm: BoardMove) => {
    if (state !== 'playing') return;
    const c = new Chess(fen); const m = tryMove(c, bm); if (!m) return;
    setHintAnn(undefined);
    const after = c.fen(); const n = moves + 1;
    setFen(after); setLast({ from: m.from, to: m.to }); setMoves(n); setHist((h) => [...h, plyOf(m)]);
    if (c.isCheckmate()) return finish(true, goal === 'mate' ? `Checkmate in ${n} moves.` : 'Checkmate.');
    if (c.isStalemate()) return finish(goal === 'draw', goal === 'draw' ? 'Stalemate: a draw, which is what you needed.' : 'Stalemate. The king has no legal move and is not in check, so the game is a draw. Always leave it one square, or give check.', goal === 'draw' ? undefined : { fen, moves });
    if (c.isDraw()) return finish(goal === 'draw', goal === 'draw' ? 'Drawn. The half point is saved.' : 'The game is drawn.');
    if (goal === 'promote' && m.promotion) { const safe = !new Chess(after).moves({ verbose: true }).some((x) => x.to === m.to); if (safe) return finish(true, `The pawn promoted safely on move ${n}.`); }
    if (goal === 'mate' && n >= maxMoves) return finish(false, `That took more than ${maxMoves} moves. The method can be much faster; read the tips and try again.`);
    void engineMove(after, { san: m.san, before: fen, n });
  };
  const hint = async () => {
    try { const e = await getEngine(); const a = await e.analyze(fen, { depth: 16 }); const u = a.bestmove ?? a.lines[0]?.pv[0]; if (u) { setHintAnn([`G:${u.slice(0, 2)}>${u.slice(2, 4)}`]); setHints((h) => h + 1); } } catch { /* engine unavailable */ }
  };
  const m = useMemo(() => conceptMastery(ex.concept, evidence), [ex.concept, evidence]);
  const progress = ex.starts ? endgameSolved(ex, evidence) : null;
  const several = !!ex.random || fixed.length > 1;
  const over = state === 'won' || state === 'failed';
  const plies: ReplayPly[] = [{ fen: start.fen, label: 'Position' }, ...hist];
  const looking = over && at !== null && at < plies.length - 1 ? plies[at] : null;
  return (
    <div className="page page-wide" data-testid="endgame-trainer">
      <div className="row" style={{ marginBottom: 12 }}><button className="btn sm ghost" onClick={() => nav('/endgames')}><Icon name="left" size={14} /> Endgame Academy</button><b>{ex.title}</b><span className="chip">{conceptName(ex.concept)}: {LEVEL_LABEL[m.level]}</span></div>
      <div className="trainer">
        <div className="trainer-board"><div className="board-box"><AnnBoard fen={looking ? looking.fen : fen} orientation={you} interactive={state === 'playing'} onMove={onMove} lastMove={looking ? plyLast(looking) : last} ann={looking ? undefined : hintAnn} allowDraw ariaLabel="Endgame board" /></div>
          {over && <ReplayBar plies={plies} index={at ?? plies.length - 1} onIndex={setAt} title="The game, move by move" />}</div>
        <div className="trainer-side">
          <div className="card">
            <div className="step-kind"><span className="chip accent" data-testid="endgame-side">You play {you === 'w' ? 'White' : 'Black'}</span>{ex.starts && <span className="chip" data-testid="endgame-position">Position {start.index + 1} of {fixed.length}{solvedAt(start.index) ? ' · solved before' : ''}</span>}<span className="chip">{state === 'thinking' ? 'Engine is thinking…' : state === 'playing' ? 'Your move' : state === 'won' ? 'Done' : 'Stopped'}</span></div>
            <div className="prompt" data-testid="endgame-goal">{goal === 'win' && start.pawnTo ? `Bring your pawn to the ${RANK_NAME[start.pawnTo] ?? `${start.pawnTo}th`} rank with the win intact. The exercise ends there.` : GOAL_TEXT[goal](maxMoves)}</div>
            {start.note && <p style={{ marginTop: 0 }} data-testid="endgame-note"><Rich text={start.note} /></p>}
            <p className="small muted" style={{ marginTop: 0 }}>Move {moves + (state === 'playing' ? 1 : 0)} of at most {maxMoves}{par ? ` · the engine's fastest mate from the start: ${par}` : ''} · attempt {attempt}{hints ? ` · ${hints} hint${hints > 1 ? 's' : ''}` : ''}</p>
            {state !== 'won' && <ul className="bullets small">{ex.tips.map((t, i) => <li key={i}><Rich text={t} /></li>)}</ul>}
            {state === 'won' && <div className="feedback ok fade-in" role="status" data-testid="feedback"><b className="tag">Done</b>{msg} {ex.debrief}{par && goal === 'mate' ? ` You needed ${moves} moves; the engine needs ${par}.` : ''}{tookBack ? ' You took a move back on the way, so this attempt stays recorded as a miss. Play the position once more from the start to have it counted.' : ''}{progress && !tookBack ? ` ${progress.solved} of ${progress.of} positions of this exercise solved.` : ''}</div>}
            {state === 'failed' && <div className="feedback no fade-in" role="status" data-testid="feedback"><b className="tag">Not this time</b>{msg}</div>}
            {state === 'noengine' && <div className="feedback info">{msg}</div>}
            <div className="row" style={{ marginTop: 10 }}>
              {state === 'playing' && <button className="btn sm" onClick={hint} data-testid="hint-btn"><Icon name="bulb" size={14} /> Show the engine's move</button>}
              {state === 'failed' && undo && <button className="btn sm primary" onClick={takeBack} data-testid="endgame-takeback">Take the move back</button>}
              <button className="btn sm" onClick={() => begin(start, false)} data-testid="endgame-again"><Icon name="reset" size={14} /> {ex.random ? 'Start again' : 'Same position again'}</button>
              {several && <button className={`btn sm${state === 'won' && !tookBack ? ' primary' : ''}`} onClick={() => begin(make(next(start.index)), true)} data-testid="endgame-next">{ex.starts ? 'Next position' : 'New position'}</button>}
            </div>
          </div>
          <p className="tiny faint" style={{ margin: 0 }}>The opponent is Stockfish playing its best move. Results are engine-backed, not looked up in an endgame tablebase.{ex.random ? ' Starting positions are generated at random, so each attempt is new.' : ''}{goal === 'win' || goal === 'draw' ? ' A move is called a mistake only when two engine searches, the second one deeper, agree that it changes the result.' : ''}</p>
          {(state === 'won' || state === 'failed') && <p className="small" style={{ margin: 0 }}><Link to={`/analysis?fen=${encodeURIComponent(fen)}`}>Open the final position in analysis</Link></p>}
        </div>
      </div>
    </div>
  );
}

function TrainerRoute() { const { id } = useParams(); const ex = EXERCISES.find((e) => e.id === id); return ex ? <Trainer key={ex.id} ex={ex} /> : <Hub />; }

const sidesOf = (e: Exercise) => { const sides = new Set(startsOf(e).map((x) => x.you)); if (!sides.size) sides.add(e.you); return sides.size > 1 ? 'Both sides' : `You play ${sides.has('w') ? 'White' : 'Black'}`; };
const STAGES: { band: 1 | 2 | 3 | 4 | 5; module: string; title: string; text: string }[] = [
  { band: 1, module: 'b1-m5', title: 'First stage: the basic mates and king-and-pawn endings', text: 'The mates you must never miss, the square of the pawn, the opposition and the key squares.' },
  { band: 2, module: 'b2-m5', title: 'Second stage: pawn endings, rook endings, bishop against knight', text: 'Each exercise has several positions. Some you win, some you hold, and each one stops at the move where the result changes.' },
  { band: 3, module: 'b3-m5', title: 'Third stage: the classical positions', text: 'Lucena and Philidor, active rooks, knight against bishop, opposite-coloured bishops, pawn races, and the fine points of king play. The positions are the ones the textbooks are built on; play each from both sides until the method is yours.' },
  { band: 4, module: 'b4-m6', title: 'Fourth stage: technique and drawing resources', text: 'More defences for the rook, the two bishops, the knight against a pawn, majorities, fortresses and perpetual check, and the choice of which ending to play. Two of the sets start from positions of famous games, and the rest are constructed.' },
  { band: 5, module: 'b5-m3', title: 'Fifth stage: the endings behind the rook ending', text: 'What is left when a rook has been given for a pawn, or a piece for the last pawns: rook against pawn, and rook against bishop and against knight. Every position was found by a computer search or set up from the textbooks, and each is decided by one move.' },
];

function Hub() {
  const s = useLearner();
  const best = useMemo(() => Object.fromEntries(EXERCISES.map((e) => { const ev = s.evidence.filter((x) => isEndgameItem(x.itemId, e.id)); return [e.id, { n: ev.length, ok: ev.filter((x) => x.ok).length }]; })), [s.evidence]);
  return (
    <div className="page" data-testid="endgames">
      <PageHead eyebrow="Endgame Academy" title="Technique you can rely on">
        Endgames reward method over memory. Learn the idea in a lesson, then play the position out against the engine until the method is automatic.
      </PageHead>
      {STAGES.map((st) => { const lessons = LESSONS.filter((l) => l.module === st.module && (st.band < 5 || l.concepts[0].startsWith('endgame.'))); const exs = EXERCISES.filter((e) => (e.band ?? 1) === st.band); return (
        <section key={st.band} data-testid={`endgame-stage-${st.band}`} style={{ marginBottom: 28 }}>
          <h2>{st.title}</h2>
          <p className="muted" style={{ marginTop: 0 }}>{st.text}</p>
          <h3>Play it out</h3>
          <div className="grid cols-3" style={{ marginBottom: 18 }}>
            {exs.map((e) => { const m = conceptMastery(e.concept, s.evidence); const p = e.starts ? endgameSolved(e, s.evidence) : null; return (
              <Link key={e.id} to={`/endgames/train/${e.id}`} className="tile" data-testid={`endgame-${e.id}`}>
                <div className="row between"><span className="chip accent">{sidesOf(e)}</span><span className={`chip ${m.level === 'mastered' || m.level === 'proficient' ? 'good' : ''}`}>{LEVEL_LABEL[m.level]}</span></div>
                <h3>{e.title}</h3><p>{e.summary}</p>
                <span className="tiny muted">{p ? `${p.solved} of ${p.of} positions solved` : best[e.id].n ? `${best[e.id].ok} of ${best[e.id].n} attempts succeeded` : 'Not tried yet'}{p && best[e.id].n ? ` · ${best[e.id].n} attempt${best[e.id].n > 1 ? 's' : ''}` : ''}{e.random ? ' · random start' : ''}</span>
              </Link>); })}
          </div>
          <h3>Lessons</h3>
          <div className="grid cols-2">
            {lessons.map((l) => <Link key={l.id} to={`/lesson/${l.id}`} className="tile" data-testid={`endgame-lesson-${l.id}`}><div className="row between"><span className="tiny muted">{l.minutes} min</span>{s.lessons[l.id]?.done ? <span className="chip good">Finished</span> : <span className="chip">Not started</span>}</div><h3>{l.title}</h3><p>{l.summary}</p></Link>)}
            {lessons.length === 0 && <div className="empty">The lessons of this stage are being written.</div>}
          </div>
        </section>); })}
      <div className="note" style={{ marginTop: 20 }}>
        <b>Scope today.</b> Five stages are covered: the basic mates and king-and-pawn endings; pawn-ending technique, the first rules of rook endings, and bishop against knight; the classical positions, from Lucena and Philidor to converting an extra pawn; the technique and drawing resources of the fourth stage, from Vancura’s position to fortresses; and the endings a rook ending turns into, rook against pawn and rook against a bishop or a knight. Every result here is judged by the Stockfish engine as you play. Nothing is looked up in a tablebase, and queen endings and rook endings with several pawns on both wings belong to later stages and are not built yet.
      </div>
    </div>
  );
}

export function EndgamesPage() {
  return <Routes><Route path="train/:id" element={<TrainerRoute />} /><Route path="*" element={<Hub />} /></Routes>;
}

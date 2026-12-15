import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AnnBoard } from '../../board/AnnBoard';
import type { BoardMove } from '../../board/Board';
import { Chess, START_FEN, formatLine, normSan, playLine, sanTokens, tryMove, uciOf, type Square } from '../../chess/core';
import { LESSONS, conceptName } from '../../content/index';
import { OPENINGS, type OpeningStudy } from '../../content/openings';
import { openingSourceNote } from '../../content/openingSources';
import { getEngine } from '../../engine/browser';
import { judgeMove } from '../../engine/judge';
import { conceptCategory } from '../../learning/selectors';
import { useLearner } from '../../learning/store';
import { useTimeLog } from '../../learning/useTimeLog';
import { Icon, Legend, PageHead, Rich } from '../../ui/kit';
import { CoachDock } from '../coach/CoachDock';
import { ExplorePanel, useExplorer } from '../explore/Explore';
import { ReplayBar, plyLast, plyOf, type ReplayPly } from '../../ui/Replay';

type Mode = { kind: 'study' } | { kind: 'mistake'; i: number; ply: number } | { kind: 'quiz'; side: 'w' | 'b' };
const side = (c: 'w' | 'b') => (c === 'w' ? 'White' : 'Black');
const moveLabel = (ply: number, san: string) => `${Math.floor(ply / 2) + 1}.${ply % 2 ? '..' : ''}${san}`;

/** Practise the moves: the learner plays one side from memory of the ideas; other sound moves are recognised by the engine. */
function Quiz({ study, you, onExit }: { study: OpeningStudy; you: 'w' | 'b'; onExit: () => void }) {
  const record = useLearner((s) => s.record);
  const line = useMemo(() => playLine(START_FEN, study.moves.map((m) => m.san)), [study]);
  const firstMine = you === 'w' ? 0 : 1;
  const [ply, setPly] = useState(firstMine); // the ply the learner must play next
  const [state, setState] = useState<'ask' | 'checking' | 'right' | 'alt' | 'wrong' | 'done'>('ask');
  const [msg, setMsg] = useState('');
  const [tries, setTries] = useState(0);
  const [score, setScore] = useState({ first: 0, total: 0, shown: 0 });
  const [shownFen, setShownFen] = useState<string | null>(null);
  const t0 = useRef(Date.now());
  const mine = study.moves.filter((_, i) => i % 2 === firstMine).length;
  const target = study.moves[ply];
  // once a move has been found, the line so far can be stepped through; `at` is the entry looked at (null: the last)
  const [at, setAt] = useState<number | null>(null);
  const settled = state === 'right' || state === 'done';
  const plies = useMemo<ReplayPly[]>(() => [{ fen: START_FEN, label: 'Start' }, ...line.moves.slice(0, Math.min(ply + 1, line.moves.length)).map((m) => plyOf(m))], [line, ply]);
  const looking = settled && !shownFen && at !== null && at < plies.length - 1 ? plies[at] : null;
  useEffect(() => { setAt(null); }, [ply, state]);
  const fen = shownFen ?? (looking ? looking.fen : settled ? line.fens[Math.min(ply + 1, line.fens.length - 1)] : line.fens[ply]);
  const lastIdx = settled ? ply : ply - 1;
  const last = looking ? plyLast(looking) : !shownFen && lastIdx >= 0 && line.moves[lastIdx] ? { from: line.moves[lastIdx].from, to: line.moves[lastIdx].to } : null;

  const onMove = async (bm: BoardMove) => {
    if (state !== 'ask' && state !== 'alt' && state !== 'wrong') return;
    const c = new Chess(line.fens[ply]); const m = tryMove(c, bm); if (!m) return;
    setShownFen(null);
    if (normSan(m.san) === normSan(target.san)) {
      setScore((s) => ({ ...s, total: s.total + 1, first: s.first + (tries === 0 ? 1 : 0) }));
      setState('right'); setMsg(''); return;
    }
    setTries((t) => t + 1); setState('checking'); setShownFen(c.fen());
    try {
      const j = await judgeMove(await getEngine(), line.fens[ply], uciOf(m), 12);
      if (j.loss <= 30) { setState('alt'); setMsg(`**${m.san}** is a sound move too (the engine sees no real difference). The line studied here continues differently, though. Take it back and find the move of this opening.`); }
      else if (j.loss <= 80) { setState('alt'); setMsg(`**${m.san}** is playable, though the engine rates it a little lower than the main move. It leads to a different kind of game. Take it back and find the move of this opening.`); }
      else { setState('wrong'); setMsg(`**${m.san}** gives something away here (about ${(j.loss / 100).toFixed(1)} pawns by the engine's count). Think about what this position needs: a piece to develop, the centre, the king, or a threat to answer.`); }
    } catch { setState('wrong'); setMsg(`**${m.san}** is not the move of this line. The engine is unavailable, so its quality could not be checked.`); }
  };
  const show = () => { setShownFen(null); setTries((t) => t + 2); setScore((s) => ({ ...s, total: s.total + 1, shown: s.shown + 1 })); setState('right'); setMsg('shown'); };
  const next = () => {
    const n = ply + 2;
    setTries(0); setMsg('');
    if (n >= study.moves.length) {
      setState('done');
      const ok = score.first >= Math.ceil(mine * 0.8) && score.shown === 0;
      record({ concept: study.concepts[0], source: 'practice', ok, firstTry: score.first === mine, hints: score.shown, unfamiliar: false, ms: Date.now() - t0.current, itemId: `open-${study.id}-${you}`, difficulty: 1000, category: conceptCategory(study.concepts[0]) });
      return;
    }
    setPly(n); setState('ask');
  };
  const reply = study.moves[ply + 1];
  return (
    <div className="trainer" data-testid="opening-quiz">
      <div className="trainer-board"><div className="board-box"><AnnBoard fen={fen} orientation={you} interactive={state === 'ask' || state === 'alt' || state === 'wrong'} onMove={onMove} lastMove={last} ann={state === 'right' && !looking ? target.ann : undefined} ariaLabel="Opening practice board" /></div>
        {settled && <ReplayBar plies={plies} index={at ?? plies.length - 1} onIndex={setAt} title="The line so far" />}</div>
      <div className="trainer-side">
        <div className="card">
          <div className="step-kind"><span className="chip accent">You play {side(you)}</span><span className="chip">Move {Math.min(score.total + (state === 'ask' || state === 'alt' || state === 'wrong' || state === 'checking' ? 1 : 0), mine)} of {mine}</span></div>
          {state !== 'done' && <div className="prompt" data-testid="prompt">{ply > 0 ? <>{side(you === 'w' ? 'b' : 'w')} played <span className="san">{moveLabel(ply - 1, study.moves[ply - 1].san)}</span>. </> : null}What does {side(you)} play in this opening, and why?</div>}
          {ply > 0 && state !== 'done' && <p className="small muted" style={{ marginTop: 0 }}><Rich text={study.moves[ply - 1].why} /></p>}
          {state === 'checking' && <p className="small muted">Checking your move with the engine…</p>}
          {state === 'right' && <div className="feedback ok fade-in" role="status" data-testid="feedback"><b className="tag">{msg === 'shown' ? 'The move' : tries === 0 ? 'Yes' : 'That is it'}</b><span className="san">{moveLabel(ply, target.san)}</span>. <Rich text={target.why} /></div>}
          {state === 'alt' && <div className="feedback alt fade-in" role="status" data-testid="feedback"><b className="tag">Also playable</b><Rich text={msg} /></div>}
          {state === 'wrong' && <div className="feedback no fade-in" role="status" data-testid="feedback"><b className="tag">Not this one</b><Rich text={msg} /></div>}
          {state === 'done' && (
            <div className="feedback ok fade-in" role="status" data-testid="quiz-done"><b className="tag">Line complete</b>
              You found {score.first} of {mine} moves at the first attempt{score.shown ? ` and asked to see ${score.shown}` : ''}. {score.first === mine ? 'The ideas are in place. Come back in a few days and check that they still are.' : 'Read the reasons for the moves you missed once more, then try again tomorrow: recalling after a gap is what makes it stick.'}
            </div>
          )}
          <div className="row" style={{ marginTop: 10 }}>
            {state === 'right' && <button className="btn primary" onClick={next} data-testid="quiz-next">{ply + 2 >= study.moves.length ? 'Finish' : reply ? `Continue: ${side(you === 'w' ? 'b' : 'w')} replies` : 'Continue'} <Icon name="right" size={14} /></button>}
            {(state === 'alt' || state === 'wrong') && <button className="btn sm" onClick={() => { setShownFen(null); setState('ask'); }}><Icon name="reset" size={14} /> Take it back</button>}
            {(state === 'ask' || state === 'alt' || state === 'wrong') && tries >= 1 && <button className="btn sm" onClick={show} data-testid="quiz-show">Show the move</button>}
            {state === 'done' && <button className="btn primary" onClick={onExit}>Back to the study</button>}
            {state !== 'done' && <button className="btn sm ghost" onClick={onExit}>Stop practising</button>}
          </div>
        </div>
        <p className="tiny faint" style={{ margin: 0 }}>Moves other than the study line are judged by Stockfish, so a sound alternative is never marked as an error. The aim is to recall the reason for each move, not the move order.</p>
      </div>
    </div>
  );
}

function Study({ study }: { study: OpeningStudy }) {
  useTimeLog('openings');
  const nav = useNavigate();
  const addNote = useLearner((s) => s.addNote);
  const engineOn = useLearner((s) => s.settings.engineInLessons);
  const evidence = useLearner((s) => s.evidence);
  const line = useMemo(() => playLine(START_FEN, study.moves.map((m) => m.san)), [study]);
  const mistakes = useMemo(() => (study.mistakes ?? []).map((m) => ({ ...m, played: playLine(START_FEN, sanTokens(m.line)) })), [study]);
  const [ply, setPly] = useState(0); // number of study moves shown
  const [sp] = useSearchParams();
  // ?quiz=w or ?quiz=b opens straight in practice: lessons and the review list link here
  const [mode, setMode] = useState<Mode>(() => { const qz = sp.get('quiz'); return qz === 'w' || qz === 'b' ? { kind: 'quiz', side: study.learnSide ?? qz } : { kind: 'study' }; });
  const [flip, setFlip] = useState<'w' | 'b'>(study.learnSide ?? study.mainSide ?? 'w');
  const [saved, setSaved] = useState(false);
  const ex = useExplorer();

  const mk = mode.kind === 'mistake' ? mistakes[mode.i] : null;
  const fen = ex.active ? ex.fen! : mk ? mk.played.fens[(mode as { ply: number }).ply] : line.fens[ply];
  const lastMv = ex.active ? ex.lastMove : mk ? mk.played.moves[(mode as { ply: number }).ply - 1] : line.moves[ply - 1];
  const last = lastMv ? { from: lastMv.from as Square, to: lastMv.to as Square } : null;
  const cur = ply > 0 ? study.moves[ply - 1] : null;
  const next = study.moves[ply];
  const go = (n: number) => { ex.exit(); setMode({ kind: 'study' }); setPly(Math.max(0, Math.min(study.moves.length, n))); };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'TEXTAREA' || (e.target as HTMLElement)?.tagName === 'INPUT' || mode.kind === 'quiz') return;
      if (e.key === 'ArrowRight') { if (mk) setMode((m) => (m.kind === 'mistake' ? { ...m, ply: Math.min(mk.played.moves.length, m.ply + 1) } : m)); else go(ply + 1); }
      if (e.key === 'ArrowLeft') { if (mk) setMode((m) => (m.kind === 'mistake' ? { ...m, ply: Math.max(0, m.ply - 1) } : m)); else go(ply - 1); }
    };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  });

  const onMove = (bm: BoardMove) => {
    if (ex.active) { ex.play(bm); return; }
    const c = new Chess(fen); const m = tryMove(c, bm); if (!m) return;
    if (mode.kind === 'study' && next && normSan(m.san) === normSan(next.san)) { setPly(ply + 1); return; }
    ex.start(fen, bm);
  };
  const ideaLesson = LESSONS.find((l) => l.practice?.themes[0] === `opening-line:${study.id}`);
  const quizEvidence = evidence.filter((e) => e.itemId?.startsWith(`open-${study.id}-`));
  const sides: ('w' | 'b')[] = study.learnSide ? [study.learnSide] : ['w', 'b'];

  if (mode.kind === 'quiz') return (
    <div className="page page-wide" data-testid="opening-study">
      <div className="row" style={{ marginBottom: 12 }}><button className="btn sm ghost" onClick={() => setMode({ kind: 'study' })}><Icon name="left" size={14} /> {study.name}</button><b>Practise the moves</b></div>
      <Quiz key={mode.side} study={study} you={mode.side} onExit={() => setMode({ kind: 'study' })} />
    </div>
  );

  return (
    <div className="page page-wide" data-testid="opening-study">
      <div className="row" style={{ marginBottom: 12 }}><button className="btn sm ghost" onClick={() => nav('/openings')}><Icon name="left" size={14} /> Opening Academy</button><b>{study.name}</b><span className="chip">{study.firstMoves}</span></div>
      <div className="trainer">
        <div className="trainer-board">
          <div className="board-box"><AnnBoard fen={fen} orientation={flip} interactive onMove={onMove} lastMove={last} ann={!ex.active && !mk ? cur?.ann : undefined} ariaLabel={`${study.name} board`} /></div>
          <div className="row" style={{ justifyContent: 'center', marginTop: 8 }}>
            <button className="btn sm icon-only" onClick={() => go(0)} aria-label="Start"><Icon name="first" size={14} /></button>
            <button className="btn sm" onClick={() => (mk ? setMode({ kind: 'mistake', i: (mode as { i: number }).i, ply: Math.max(0, (mode as { ply: number }).ply - 1) }) : go(ply - 1))} data-testid="op-prev"><Icon name="left" size={14} /> Back</button>
            <button className="btn sm primary" onClick={() => (mk ? setMode({ kind: 'mistake', i: (mode as { i: number }).i, ply: Math.min(mk.played.moves.length, (mode as { ply: number }).ply + 1) }) : go(ply + 1))} disabled={mk ? (mode as { ply: number }).ply >= mk.played.moves.length : ply >= study.moves.length} data-testid="op-next">Next <Icon name="right" size={14} /></button>
            <button className="btn sm icon-only" onClick={() => setFlip(flip === 'w' ? 'b' : 'w')} aria-label="Flip the board"><Icon name="flip" size={14} /></button>
          </div>
          <p className="tiny faint" style={{ textAlign: 'center', margin: '6px 0 0' }}>Arrow keys step through the moves. Play any other move on the board to see what the engine makes of it.</p>
        </div>
        <div className="trainer-side">
          {ex.active ? (
            <ExplorePanel ex={ex} engine={engineOn} reference={next && mode.kind === 'study' ? { san: next.san, label: 'The study line plays' } : null} onExit={ex.exit} exitLabel="Back to the opening"
              onSave={(f, l) => { addNote({ section: 'openings', title: `${study.name}: my own try`, note: 'A move I explored outside the study line.', fen: f, line: l, tags: ['opening', study.id], source: `/openings/${study.id}` }); setSaved(true); }} />
          ) : mk ? (
            <div className="card fade-in" style={{ borderColor: 'var(--tone-danger)' }} data-testid="mistake-line">
              <div className="step-kind"><span className="chip danger">A typical mistake</span><button className="btn sm" onClick={() => go(ply)}>Back to the main line</button></div>
              <h3 style={{ marginTop: 0 }}>{mk.title}</h3>
              <div className="movelist">{mk.played.moves.map((m, i) => <span key={i} className={`mv${i + 1 === (mode as { ply: number }).ply ? ' cur' : ''}`} onClick={() => setMode({ kind: 'mistake', i: (mode as { i: number }).i, ply: i + 1 })}>{moveLabel(i, m.san)}</span>)}</div>
              <p style={{ marginBottom: 0 }}><Rich text={mk.point} /></p>
              <p className="tiny faint" style={{ marginBottom: 0 }}>Checked with Stockfish: at the end of this line {side(mk.better)} is clearly better.</p>
            </div>
          ) : (
            <div className="card">
              <div className="step-kind"><span className="chip accent">{study.kind === 'trap' ? 'Trap' : 'Opening'}: move by move</span><span className="chip">{ply} of {study.moves.length}</span></div>
              <div className="movelist" aria-label="Study line">{study.moves.map((m, i) => <span key={i} className={`mv${i + 1 === ply ? ' cur' : ''}`} onClick={() => go(i + 1)}>{moveLabel(i, m.san)}</span>)}</div>
              <hr className="divider" />
              {cur ? <div data-testid="op-why"><b className="san">{moveLabel(ply - 1, cur.san)}</b><p style={{ margin: '4px 0 0' }}><Rich text={cur.why} /></p></div>
                : <p style={{ margin: 0 }}>{study.summary} Step through the moves; each one comes with its reason.</p>}
              {ply === study.moves.length && study.moral && <div className="note" style={{ marginTop: 10 }}><b>What to take from it.</b> {study.moral}</div>}
              {cur?.ann && <div style={{ marginTop: 10 }}><Legend /></div>}
            </div>
          )}
          {saved && <div className="feedback info small" role="status">Saved to your notebook. <Link to="/notebook">Open it</Link></div>}
          {ideaLesson && <Link className="tile" to={`/lesson/${ideaLesson.id}`} data-testid="study-lesson-link"><div className="row between"><span className="chip accent">Lesson</span><span className="tiny muted">{ideaLesson.minutes} min</span></div><h3 style={{ margin: '6px 0 2px' }}>{ideaLesson.title}</h3><p className="small" style={{ margin: 0 }}>The ideas behind these moves, with exercises.</p></Link>}
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Practise the moves</h3>
            <p className="small muted" style={{ marginTop: 0 }}>Play the line yourself, one side at a time. You are asked for the move and shown the reason.</p>
            <div className="row">{sides.map((c) => <button key={c} className="btn" onClick={() => { ex.exit(); setMode({ kind: 'quiz', side: c }); }} data-testid={`quiz-${c}`}>As {side(c)}</button>)}
              <span className="tiny muted">{quizEvidence.length ? `${quizEvidence.filter((e) => e.ok).length} of ${quizEvidence.length} practice runs passed` : 'Not practised yet'}</span></div>
          </div>
          {mistakes.length > 0 && (
            <div className="card">
              <h3 style={{ marginTop: 0 }}>{study.kind === 'trap' ? 'How it goes wrong' : 'A typical mistake'}</h3>
              {mistakes.map((m, i) => <div key={i} className="row between" style={{ gap: 12 }}><span className="small"><b>{m.title}.</b> <span className="muted">… {m.played.moves.slice(-2).map((x, k) => moveLabel(m.played.moves.length - 2 + k, x.san)).join(' ')}</span></span><button className="btn sm" onClick={() => { ex.exit(); setMode({ kind: 'mistake', i, ply: Math.max(0, m.played.moves.length - 2) }); if (window.innerWidth <= 900) window.scrollTo({ top: 0, behavior: 'smooth' }); }} data-testid={`mistake-${i}`}>Show me</button></div>)}
            </div>
          )}
          {study.ideas && (
            <div className="card">
              <h3 style={{ marginTop: 0 }}>Ideas for both sides</h3>
              <div className="grid cols-2">
                <div><h4 style={{ marginTop: 0 }}>White</h4><ul className="bullets small">{study.ideas.white.map((t, i) => <li key={i}>{t}</li>)}</ul></div>
                <div><h4 style={{ marginTop: 0 }}>Black</h4><ul className="bullets small">{study.ideas.black.map((t, i) => <li key={i}>{t}</li>)}</ul></div>
              </div>
              {study.structure && <p className="small"><b>The pawn structure.</b> {study.structure}</p>}
              {study.whenTheyDeviate && <p className="small" style={{ marginBottom: 0 }}><b>When they leave the line.</b> {study.whenTheyDeviate}</p>}
            </div>
          )}
          <div className="row">
            <button className="btn sm" onClick={() => { addNote({ section: 'openings', title: study.name, note: cur ? `${moveLabel(ply - 1, cur.san)}: ${cur.why}` : study.summary, fen, line: formatLine(START_FEN, study.moves.slice(0, ply).map((m) => m.san)), tags: ['opening', study.id], source: `/openings/${study.id}` }); setSaved(true); }}><Icon name="save" size={14} /> Save this position to the notebook</button>
            <Link className="btn sm" to={`/analysis?fen=${encodeURIComponent(fen)}`}><Icon name="search" size={14} /> Open in analysis</Link>
          </div>
          <CoachDock fen={fen} lessonTitle={study.name} lessonContext={`Opening study: ${study.name}. ${study.summary}`} history={ex.active || mk ? undefined : study.moves.slice(0, ply).map((m) => m.san)} />
          <p className="tiny faint" style={{ margin: 0 }}>Concepts: {study.concepts.map(conceptName).join(', ')}. Written by AI and checked for legality and with Stockfish; not yet reviewed by a human coach.</p>
          <p className="tiny faint" style={{ margin: 0 }} data-testid="opening-source">{openingSourceNote(study.id)}</p>
        </div>
      </div>
    </div>
  );
}

function StudyRoute() { const { id } = useParams(); const s = OPENINGS.find((o) => o.id === id); return s ? <Study key={s.id} study={s} /> : <Hub />; }

function Hub() {
  const evidence = useLearner((s) => s.evidence);
  const lessonState = useLearner((s) => s.lessons);
  const lessons = LESSONS.filter((l) => l.module === 'b1-m4');
  const ideaLessons = LESSONS.filter((l) => l.module === 'b2-m4');
  const studies = OPENINGS.filter((o) => o.kind === 'opening');
  const runs = (id: string) => { const ev = evidence.filter((e) => e.itemId?.startsWith(`open-${id}-`)); return ev.length ? `${ev.filter((e) => e.ok).length} of ${ev.length} practice runs passed` : 'Not practised yet'; };
  const tile = (o: OpeningStudy) => (
    <Link key={o.id} to={`/openings/${o.id}`} className="tile" data-testid={`opening-${o.id}`}>
      <div className="row between"><span className={`chip ${o.kind === 'trap' ? 'danger' : 'accent'}`}>{o.kind === 'trap' ? 'Trap' : 'Opening'}</span><span className="tiny muted">{o.firstMoves}</span></div>
      <h3>{o.name}</h3><p>{o.summary}</p><span className="tiny muted">{o.moves.length} moves explained · {runs(o.id)}</span>
    </Link>
  );
  return (
    <div className="page" data-testid="openings">
      <PageHead eyebrow="Opening Academy" title="Understand the first ten moves">
        At this stage you do not need a repertoire. You need to know what each opening move is for, so that you can find a good one when the opponent leaves the book on move three.
      </PageHead>
      <h2>The principles</h2>
      <div className="grid cols-2" style={{ marginBottom: 24 }}>
        {lessons.map((l) => <Link key={l.id} to={`/lesson/${l.id}`} className="tile"><div className="row between"><span className="tiny muted">{l.minutes} min lesson</span>{lessonState[l.id]?.done ? <span className="chip good">Finished</span> : <span className="chip">Not started</span>}</div><h3>{l.title}</h3><p>{l.summary}</p></Link>)}
        <Link to="/practice/drill?mode=opening" className="tile"><div className="row between"><span className="tiny muted">Practice</span><span className="chip accent">Drill</span></div><h3>Which move develops best?</h3><p>Positions from the first twelve moves of real games. Choose a move; the engine checks it.</p></Link>
      </div>
      <h2>{studies.length} openings, move by move</h2>
      <p className="muted">Each line is short on purpose. Every move comes with its reason, and you can then play the line from memory from either side.</p>
      <div className="grid cols-3" style={{ marginBottom: 24 }}>{studies.map(tile)}</div>
      {ideaLessons.length > 0 && (<>
        <h2>The ideas behind each opening</h2>
        <p className="muted">The lessons of the opening module in the 1200–1400 stage: what each side is playing for, the typical pawn structure, and the mistakes that are punished most often.</p>
        <div className="grid cols-3" style={{ marginBottom: 24 }} data-testid="opening-idea-lessons">
          {ideaLessons.map((l) => <Link key={l.id} to={`/lesson/${l.id}`} className="tile"><div className="row between"><span className="tiny muted">{l.minutes} min lesson</span>{lessonState[l.id]?.done ? <span className="chip good">Finished</span> : null}</div><h3>{l.title}</h3><p>{l.summary}</p></Link>)}
        </div>
      </>)}
      <h2>Traps worth knowing</h2>
      <div className="grid cols-3">{OPENINGS.filter((o) => o.kind === 'trap').map(tile)}</div>
      <div className="note" style={{ marginTop: 20 }}>
        <b>Scope today.</b> {studies.length} openings and {OPENINGS.length - studies.length} traps, each explained move by move and checked with Stockfish. One short line is given for each opening, not a repertoire: the other variations are named in the lessons but not taught. A repertoire builder and an opening explorer backed by a games database are not built.
      </div>
    </div>
  );
}

export function OpeningsPage() {
  return <Routes><Route path=":id" element={<StudyRoute />} /><Route path="*" element={<Hub />} /></Routes>;
}

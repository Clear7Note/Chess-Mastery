import { useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Board, type BoardMove } from '../../board/Board';
import { resolveAnnotations } from '../../board/annotations';
import { compileLesson } from '../../content/compile';
import { conceptName, getLesson, lessonsInModule, moduleById, nextLesson } from '../../content';
import { INTERACTIVE_KINDS, STEP_LABEL, type Lesson } from '../../content/schema';
import { useAnalysis } from '../../engine/hooks';
import { describeScore, formatScore } from '../../engine/uci';
import { uciLineToSan, formatLine } from '../../chess/core';
import { useLearner } from '../../learning/store';
import { conceptCategory } from '../../learning/selectors';
import { Icon, Legend, Progress, Rich, Seg } from '../../ui/kit';
import { ReplayBar } from '../../ui/Replay';
import { EngineBadge, ExplorePanel, useExplorer } from '../explore/Explore';
import { useTimeLog } from '../../learning/useTimeLog';
import { CoachDock } from '../coach/CoachDock';
import type { Advance, BoardView, StepProps, StepResult } from './common';
import { CalcStepView, CandidatesStepView, ChoiceStepView, DemoStepView, MoveStepView, NarrativeStep, PlayStepView, ReasonStepView, ReviewStepView, SequenceStepView, SquaresStepView } from './StepViews';

const VIEWS = { explain: NarrativeStep, observe: NarrativeStep, demo: DemoStepView, sequence: SequenceStepView, move: MoveStepView, squares: SquaresStepView, choice: ChoiceStepView, reason: ReasonStepView, candidates: CandidatesStepView, calc: CalcStepView, play: PlayStepView, review: ReviewStepView } as const;

export function LessonPage() {
  const { id } = useParams();
  const lesson = id ? getLesson(id) : undefined;
  if (!lesson) return <div className="page"><div className="empty">This lesson does not exist. <Link to="/lessons">Back to lessons</Link></div></div>;
  return <LessonPlayer key={lesson.id} lesson={lesson} />;
}

export function LessonPlayer({ lesson, preview = false }: { lesson: Lesson; preview?: boolean }) {
  const nav = useNavigate();
  const compiled = useMemo(() => compileLesson(lesson), [lesson]);
  const progress = useLearner((s) => s.lessons[lesson.id]);
  const settings = useLearner((s) => s.settings);
  const setSettings = useLearner((s) => s.setSettings);
  const lessonUpdate = useLearner((s) => s.lessonUpdate);
  const record = useLearner((s) => s.record);
  const addNote = useLearner((s) => s.addNote);
  useTimeLog('lessons');

  const total = compiled.steps.length;
  const [idx, setIdx] = useState(() => Math.min(progress?.done ? 0 : progress?.step ?? 0, total - 1));
  const [finished, setFinished] = useState(false);
  const [doneSet, setDoneSet] = useState<Set<number>>(() => new Set(Object.keys(progress?.results ?? {}).map(Number)));
  const [view, setView] = useState<BoardView>({ fen: compiled.steps[0]?.fen ?? '' });
  const [advance, setAdvance] = useState<Advance | null>(null);
  const [flip, setFlip] = useState(false);
  const [showEval, setShowEval] = useState(false);
  const [saved, setSaved] = useState('');
  const [coachOpen, setCoachOpen] = useState<null | { fen: string; q: string }>(null);
  const moveHandler = useRef<((m: BoardMove) => void) | null>(null);
  const ex = useExplorer();
  const cs = compiled.steps[idx];
  const mod = moduleById(lesson.module);

  useEffect(() => { if (!preview) lessonUpdate(lesson.id, (p) => ({ ...p, visits: p.visits + 1 })); }, []); // eslint-disable-line
  useEffect(() => { ex.exit(); setShowEval(false); if (!preview) lessonUpdate(lesson.id, (p) => ({ ...p, step: Math.max(p.step, idx) })); window.scrollTo?.({ top: 0 }); }, [idx]); // eslint-disable-line

  const doneRef = useRef(doneSet);
  const complete = useCallback((result?: StepResult) => {
    if (doneRef.current.has(idx)) return;
    const next = new Set(doneRef.current); next.add(idx);
    doneRef.current = next;
    setDoneSet(next);
    if (preview) return;
    const step = compiled.steps[idx].step;
    if (result && INTERACTIVE_KINDS.includes(step.kind)) {
      const concept = step.concept ?? lesson.concepts[0];
      record({ concept, source: 'lesson', ok: result.ok, firstTry: result.firstTry, hints: result.hints, unfamiliar: !!step.transfer, itemId: `${lesson.id}#${idx}`, category: conceptCategory(concept) });
      lessonUpdate(lesson.id, (p) => ({ ...p, answered: p.answered + 1, correct: p.correct + (result.ok && result.firstTry && result.hints === 0 ? 1 : 0), results: { ...p.results, [idx]: result } }));
    } else lessonUpdate(lesson.id, (p) => ({ ...p, results: { ...p.results, [idx]: p.results[idx] ?? { ok: true, firstTry: true, hints: 0 } } }));
  }, [idx, compiled, lesson, preview, record, lessonUpdate]);

  const setMoveHandler = useCallback((fn: ((m: BoardMove) => void) | null) => { moveHandler.current = fn; }, []);
  const exploreLine = useCallback((fen: string, moves: string[]) => { ex.startLine(fen, moves); }, [ex]);

  const onBoardMove = (m: BoardMove) => {
    if (ex.active) { ex.play(m); return; }
    if (moveHandler.current) { moveHandler.current(m); return; }
    ex.start(view.fen, m);
  };

  const stepDone = doneSet.has(idx);
  const isInteractive = INTERACTIVE_KINDS.includes(cs.step.kind);
  const goNext = () => { if (idx < total - 1) setIdx(idx + 1); else { setFinished(true); if (!preview) lessonUpdate(lesson.id, (p) => ({ ...p, done: true, doneAt: Date.now() })); } };

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight') { if (ex.active) return; if (advance) advance.fn(); else if (stepDone) goNext(); }
      if (e.key === 'ArrowLeft' && !ex.active && idx > 0) setIdx(idx - 1);
      if (e.key === 'f') setFlip((f) => !f);
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  });

  const boardFen = ex.active && ex.fen ? ex.fen : view.fen;
  const orient = flip ? (cs.orient === 'w' ? 'b' : 'w') : cs.orient;
  const prims = useMemo(() => (ex.active ? [] : resolveAnnotations(view.ann, view.fen).prims), [view.ann, view.fen, ex.active]);
  const independent = cs.step.kind === 'move' && !stepDone && !ex.active;
  const evalAllowed = settings.engineInLessons && !independent;
  const { analysis } = useAnalysis(showEval && evalAllowed ? boardFen : null, { depth: 16, multipv: settings.depth === 'deep' ? 3 : 1 });

  const View = VIEWS[cs.step.kind] as (p: StepProps) => ReactElement;
  const stepProps: StepProps = { cs, lesson, depth: settings.depth, overlays: settings.overlays, engineOn: settings.engineInLessons, done: stepDone, setView, setMoveHandler, setAdvance, complete, exploreLine };
  const saveNote = (fen: string, line?: string) => { addNote({ section: 'positions', title: `${lesson.title} — ${cs.step.title ?? STEP_LABEL[cs.step.kind]}`, note: line ? `Explored: ${line}` : '', fen, line, tags: lesson.concepts, source: lesson.id }); setSaved('Saved to your notebook'); setTimeout(() => setSaved(''), 2200); };

  if (finished) return <LessonSummary lesson={lesson} onRestart={() => { setFinished(false); setIdx(0); }} />;

  return (
    <>
      {compiled.errors.length > 0 && <div className="note danger" style={{ margin: 16 }}><b>This lesson has content errors and should not be trusted until fixed:</b><ul className="bullets">{compiled.errors.map((e, i) => <li key={i}>{e}</li>)}</ul></div>}
      <div className="lesson" data-testid="lesson">
        <aside className="lesson-nav card flat" aria-label="Lesson outline">
          <div className="eyebrow">{mod?.title ?? 'Lesson'}</div>
          <h3 style={{ marginBottom: 4 }}>{lesson.title}</h3>
          <Progress value={doneSet.size / total} />
          <ol>
            {compiled.steps.map((s, i) => {
              const reachable = i <= Math.max(idx, ...[...doneSet].map((d) => d + 1), progress?.step ?? 0) || preview;
              return (
                <li key={i}><button className={`${i === idx ? 'current' : ''}${reachable ? '' : ' locked'}`} onClick={() => reachable && setIdx(i)} disabled={!reachable} aria-current={i === idx ? 'step' : undefined}>
                  <span className="tick">{doneSet.has(i) ? '✓' : i + 1}</span><span>{s.step.title ?? STEP_LABEL[s.step.kind]}</span>
                </button></li>
              );
            })}
          </ol>
          <hr className="divider" />
          <div className="tiny muted" style={{ marginBottom: 4 }}>Objectives</div>
          <ul className="bullets tiny muted">{lesson.objectives.map((o, i) => <li key={i}>{o}</li>)}</ul>
          {mod && <><div className="tiny muted" style={{ margin: '8px 0 4px' }}>In this module</div><ul className="list-plain tiny">{lessonsInModule(mod.id).map((l) => <li key={l.id}><Link to={`/lesson/${l.id}`} style={{ fontWeight: l.id === lesson.id ? 700 : 500 }}>{l.title}</Link></li>)}</ul></>}
        </aside>

        <section className="lesson-center">
          {ex.active && <div className="explore-banner"><span><Icon name="branch" size={14} /> You are exploring a side line. The lesson is paused at step {idx + 1}.</span><button className="btn sm" onClick={ex.exit} data-testid="return-btn">Return to lesson</button></div>}
          <div className="board-box">
            <Board fen={boardFen} orientation={orient} interactive={!view.locked || ex.active} onMove={onBoardMove} lastMove={ex.active ? (ex.lastMove as never) : view.lastMove}
              annotations={prims} select={ex.active ? null : view.select ?? null} showCoords={settings.coords} hidePieces={view.hidePieces} />
          </div>
          {view.replay && !ex.active && <ReplayBar plies={view.replay.plies} index={view.replay.index} onIndex={view.replay.go} hint={view.replay.hint} />}
          <div className="toolbar">
            <button className="btn sm" onClick={() => setFlip((f) => !f)} title="Flip board (f)"><Icon name="flip" size={14} /> Flip</button>
            <button className="btn sm" onClick={() => setSettings({ overlays: !settings.overlays })} aria-pressed={settings.overlays} title="Show or hide teaching overlays"><Icon name={settings.overlays ? 'eye' : 'eyeoff'} size={14} /> Overlays {settings.overlays ? 'on' : 'off'}</button>
            <button className="btn sm" onClick={() => setShowEval((v) => !v)} disabled={!evalAllowed} aria-pressed={showEval} title={independent ? 'Engine analysis is hidden while you solve' : 'Optional engine analysis'}><Icon name="engine" size={14} /> Engine</button>
            <button className="btn sm" onClick={() => saveNote(boardFen)}><Icon name="save" size={14} /> Save position</button>
            {saved && <span className="chip good">{saved}</span>}
          </div>
          {showEval && evalAllowed && (
            <div className="card flat small" style={{ width: '100%', marginTop: 10 }}>
              <div className="row between"><b>Engine analysis</b><EngineBadge /></div>
              {!analysis && <p className="muted" style={{ margin: '6px 0 0' }}>Analysing…</p>}
              {analysis && analysis.lines.map((l) => <p key={l.multipv} style={{ margin: '6px 0 0' }}><span className="eval-pill">{formatScore(l)}</span> {formatLine(boardFen, uciLineToSan(boardFen, l.pv.slice(0, 6)))}</p>)}
              {analysis?.lines[0] && <p className="muted" style={{ margin: '6px 0 0' }}>{describeScore(analysis.lines[0])} (depth {analysis.depth}). An evaluation is an estimate, not a verdict — small differences between moves rarely matter.</p>}
              <p style={{ margin: '6px 0 0' }}><Link to={`/analysis?fen=${encodeURIComponent(boardFen)}`} data-testid="lesson-to-analysis">Open this position on the analysis board</Link> <span className="muted">to search deeper and try moves of your own.</span></p>
            </div>
          )}
          <div style={{ marginTop: 10, width: '100%' }}><Legend /></div>
        </section>

        <section className="tutor" aria-label="Tutor">
          {ex.active && <ExplorePanel ex={ex} engine={settings.engineInLessons} onExit={ex.exit} onSave={saveNote} onAsk={(fen, q) => setCoachOpen({ fen, q })}
            reference={cs.main && ex.tree?.nodes[ex.tree.root].fen === cs.fen && (stepDone || cs.step.kind === 'demo') ? { san: cs.main.san, label: 'The lesson move' } : null} />}
          <div className="card" style={ex.active ? { opacity: 0.55 } : undefined} data-testid="step-card">
            <div className="step-kind">
              <span className="row" style={{ gap: 6 }}><span className={`chip ${isInteractive ? 'accent' : 'key'}`}>{STEP_LABEL[cs.step.kind]}</span>{cs.step.transfer && <span className="chip plan" title="A position you have not seen in this lesson. Practice-game positions come from games simulated by the engine at club strength; the solution is engine-verified.">Transfer test</span>}<span className="tiny muted">Step {idx + 1} of {total}</span></span>
              <Seg label="Explanation depth" value={settings.depth} onChange={(v) => setSettings({ depth: v })} options={[{ value: 'quick', label: 'Quick' }, { value: 'full', label: 'Full' }, { value: 'deep', label: 'Deep' }]} />
            </div>
            {cs.step.title && <h2 style={{ fontSize: '1.25rem' }}>{cs.step.title}</h2>}
            <View key={`${lesson.id}-${idx}`} {...stepProps} />
          </div>
          <CoachDock onPlayLine={exploreLine} fen={boardFen} lessonTitle={lesson.title} lessonContext={`${lesson.summary} Current step: ${cs.step.title ?? STEP_LABEL[cs.step.kind]}.`} solving={independent} seed={coachOpen} onSeedUsed={() => setCoachOpen(null)} />
          <div className="tiny faint">Lesson content: {lesson.review === 'human-reviewed' ? 'reviewed by a human coach' : 'written by AI, every move and claim checked with chess.js and Stockfish; not yet reviewed by a human coach'}.</div>
        </section>
      </div>
      <div className="lesson-foot">
        <button className="btn" onClick={() => (idx > 0 ? setIdx(idx - 1) : nav('/lessons'))}><Icon name="left" size={16} /> {idx > 0 ? 'Back' : 'Lessons'}</button>
        <div className="tiny muted" style={{ flex: 1, textAlign: 'center' }}>{lesson.concepts.slice(0, 2).map(conceptName).join(' · ')}</div>
        {ex.active ? <button className="btn primary" onClick={ex.exit}>Return to lesson</button>
          : advance ? <button className="btn primary" onClick={advance.fn} data-testid="advance-btn">{advance.label} <Icon name="right" size={16} /></button>
          : stepDone ? <button className="btn primary" onClick={goNext} data-testid="next-btn">{idx < total - 1 ? 'Next step' : 'Finish lesson'} <Icon name="right" size={16} /></button>
          : <button className="btn ghost" onClick={goNext} title="Skipping is allowed, but a skipped exercise earns no mastery evidence" data-testid="skip-btn">Skip for now</button>}
      </div>
    </>
  );
}

function LessonSummary({ lesson, onRestart }: { lesson: Lesson; onRestart: () => void }) {
  const p = useLearner((s) => s.lessons[lesson.id]);
  const next = nextLesson(lesson.id);
  const results = Object.values(p?.results ?? {});
  const interactive = lesson.steps.filter((s) => INTERACTIVE_KINDS.includes(s.kind)).length;
  const unaided = Object.entries(p?.results ?? {}).filter(([i, r]) => INTERACTIVE_KINDS.includes(lesson.steps[Number(i)]?.kind) && r.ok && r.firstTry && r.hints === 0).length;
  void results;
  return (
    <div className="page" style={{ maxWidth: 820 }} data-testid="lesson-summary">
      <div className="eyebrow">Lesson complete</div>
      <h1>{lesson.title}</h1>
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="row between"><div><b style={{ fontSize: '1.4rem' }}>{unaided} of {interactive}</b> <span className="muted">exercises solved first time without hints</span></div><div style={{ width: 180 }}><Progress value={interactive ? unaided / interactive : 0} brass /></div></div>
        <p className="muted small" style={{ margin: '8px 0 0' }}>{lesson.practice?.themes[0]?.startsWith('endgame-drill:')
          ? 'Finishing a lesson is not the same as mastering it. An endgame idea is yours when you can carry it out move by move against an opponent who defends well. The positions that go with this lesson are waiting in the Endgame Academy.'
          : lesson.practice?.themes[0]?.startsWith('opening-line:')
          ? 'Finishing a lesson is not the same as knowing an opening. Play the line from memory in the Opening Academy, and then use the opening in your own games: that is where it is really learned.'
          : 'Finishing a lesson is not the same as mastering it. Mastery is confirmed only when you solve fresh positions on this idea unaided, including after a few days. The practice set and your revision queue take care of that.'}</p>
      </div>
      <div className="grid cols-2">
        <div className="card"><h3>Take with you</h3><ul className="bullets">{lesson.takeaways.map((t, i) => <li key={i}><Rich text={t} /></li>)}</ul></div>
        {!!lesson.misconceptions?.length && <div className="card"><h3>Common misconceptions</h3>{lesson.misconceptions.map((m, i) => <p key={i} className="small"><b>“{m.myth}”</b><br /><span className="muted"><Rich text={m.reality} /></span></p>)}</div>}
      </div>
      <div className="row" style={{ marginTop: 18 }}>
        {lesson.practice && <Link className="btn primary" to={`/practice/drill?themes=${lesson.practice.themes.join(',')}&concept=${lesson.concepts[0]}&n=${lesson.practice.count}`} data-testid="lesson-practice">{lesson.practice.themes[0]?.startsWith('opening-line:') ? 'Play the line from memory' : lesson.practice.themes[0]?.startsWith('endgame-drill:') ? 'Play it out against the engine' : 'Practise this on fresh positions'}</Link>}
        {next && <Link className="btn" to={`/lesson/${next.id}`}>Next lesson: {next.title}</Link>}
        <button className="btn ghost" onClick={onRestart}>Review the lesson</button>
        <Link className="btn ghost" to="/">Home</Link>
      </div>
    </div>
  );
}

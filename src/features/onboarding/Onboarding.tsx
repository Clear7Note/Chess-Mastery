import { useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnnBoard } from '../../board/AnnBoard';
import type { BoardMove } from '../../board/Board';
import { normSan, tryChess, tryMove } from '../../chess/core';
import { DIAGNOSTIC_ITEMS, type DiagItem } from '../../content/diagnostic';
import { MODULES } from '../../content/index';
import { PUZZLES, conceptOf, mainTheme, pickQuiet, type Puzzle, type QuietPosition } from '../../content/practice';
import { CATEGORIES, type CategoryId } from '../../content/schema';
import { skillUncertainty, updateSkill, type Evidence, type SkillEstimate } from '../../learning/mastery';
import { useLearner, type DiagnosticResult } from '../../learning/store';
import { Icon, Progress, Rich } from '../../ui/kit';
import { BlunderItem, DetectItem, OpeningItem, VisualiseItem } from '../practice/items';
import { PuzzlePlayer, type ItemResult } from '../practice/PuzzlePlayer';

/** the second-stage modules whose every chapter is a real lesson, so the welcome text cannot fall behind the content */
const WRITTEN_B2 = MODULES.filter((m) => m.band === 2 && m.chapters.every((c) => c.lessonId)).map((m) => m.title.toLowerCase());
const B2_COMPLETE = WRITTEN_B2.length > 0 && WRITTEN_B2.length === MODULES.filter((m) => m.band === 2).length;
const WRITTEN_B3 = MODULES.filter((m) => m.band === 3 && m.chapters.every((c) => c.lessonId)).map((m) => m.title.toLowerCase());
const B3_COMPLETE = B2_COMPLETE && WRITTEN_B3.length === MODULES.filter((m) => m.band === 3).length;
const WRITTEN_B4 = MODULES.filter((m) => m.band === 4 && m.chapters.every((c) => c.lessonId)).map((m) => m.title.toLowerCase());
const B4_COMPLETE = B3_COMPLETE && WRITTEN_B4.length === MODULES.filter((m) => m.band === 4).length;
const WRITTEN_B5 = MODULES.filter((m) => m.band === 5 && m.chapters.every((c) => c.lessonId)).map((m) => m.title.toLowerCase());
const B5_COMPLETE = B4_COMPLETE && WRITTEN_B5.length === MODULES.filter((m) => m.band === 5).length;
const WRITTEN_B6 = MODULES.filter((m) => m.band === 6 && m.chapters.every((c) => c.lessonId)).map((m) => m.title.toLowerCase());
const B6_COMPLETE = B5_COMPLETE && WRITTEN_B6.length === MODULES.filter((m) => m.band === 6).length;
const WRITTEN_B7 = MODULES.filter((m) => m.band === 7 && m.chapters.every((c) => c.lessonId)).map((m) => m.title.toLowerCase());
const B7_COMPLETE = B6_COMPLETE && WRITTEN_B7.length === MODULES.filter((m) => m.band === 7).length;

const GOALS = ['Stop blundering pieces', 'Understand openings instead of memorising', 'Find tactics in my own games', 'Know what to do when there is no tactic', 'Win won endgames', 'Calculate more accurately', 'Manage the clock better', 'Reach a rating goal'];
const FOCUS_MODULE: Partial<Record<CategoryId, string>> = { evaluation: 'b1-m1', coordination: 'b1-m1', awareness: 'b1-m2', calculation: 'b1-m2', tactics: 'b1-m3', openings: 'b1-m4', endgames: 'b1-m5', decisions: 'b1-m6' };

type Slot = 'tactic' | 'blunder' | 'detect-t' | 'detect-q' | 'visualise' | 'opening' | `item:${string}`;
const PLAN: Slot[] = ['tactic', 'blunder', 'item:d-end-mate1', 'tactic', 'opening', 'item:d-eval-count', 'visualise', 'tactic', 'detect-q', 'item:d-end-square-win', 'blunder', 'tactic', 'item:d-eval-develop', 'item:d-end-square-draw', 'detect-t', 'opening', 'visualise', 'tactic', 'item:d-end-opposition'];
const SLOT_CAT = (s: Slot, item?: DiagItem): CategoryId => (item ? item.category : s === 'tactic' ? 'tactics' : s === 'blunder' ? 'awareness' : s === 'opening' ? 'openings' : 'calculation');

/** A hand-written diagnostic question (choice or single move). */
function AuthoredItem({ item, onResult, onNext }: { item: DiagItem; onResult: (r: ItemResult) => void; onNext: () => void }) {
  const [picked, setPicked] = useState<number | null>(null);
  const [moveOk, setMoveOk] = useState<null | boolean>(null);
  const [view, setView] = useState<{ fen: string; last: { from: string; to: string } | null }>({ fen: item.fen, last: null });
  const t0 = useRef(Date.now());
  const done = picked !== null || moveOk !== null;
  const turn = item.orient ?? (item.fen.split(' ')[1] === 'b' ? 'b' : 'w');
  const onMove = (bm: BoardMove) => {
    if (item.kind !== 'move' || done) return;
    const c = tryChess(item.fen)!; const m = tryMove(c, bm); if (!m) return;
    const ok = item.accept.some((a) => normSan(a) === normSan(m.san));
    setView({ fen: c.fen(), last: { from: m.from, to: m.to } }); setMoveOk(ok);
    onResult({ ok, firstTry: true, hints: 0, ms: Date.now() - t0.current });
  };
  const choose = (i: number) => { if (item.kind !== 'choice' || done) return; setPicked(i); onResult({ ok: !!item.options[i].correct, firstTry: true, hints: 0, ms: Date.now() - t0.current }); };
  const ok = item.kind === 'choice' ? picked !== null && !!item.options[picked].correct : !!moveOk;
  return (
    <div className="trainer">
      <div className="trainer-board"><div className="board-box">
        <AnnBoard fen={view.fen} orientation={turn} interactive={item.kind === 'move' && !done} onMove={onMove} lastMove={view.last as never} ann={done && item.kind === 'choice' ? item.ann : undefined} ariaLabel="Assessment board" />
      </div></div>
      <div className="trainer-side"><div className="card">
        <div className="prompt">{item.prompt}</div>
        {item.kind === 'choice' && <div className="optlist">{item.options.map((o, i) => (
          <button key={i} className="btn" disabled={done} onClick={() => choose(i)} data-testid={`diag-opt-${o.correct ? 'right' : 'other'}`}>
            {o.text}{done && o.correct && <span className="chip good">correct</span>}{done && picked === i && !o.correct && <span className="chip danger">your answer</span>}
          </button>))}</div>}
        {item.kind === 'move' && !done && <p className="small muted">Make the move on the board.</p>}
        {done && (
          <div className="stack fade-in" style={{ marginTop: 10 }}>
            <div className={`feedback ${ok ? 'ok' : 'no'}`}><b className="tag">{ok ? 'Correct' : 'Not this time'}</b><Rich text={item.explain} /></div>
            <button className="btn primary" onClick={onNext} data-testid="next-item">Next <Icon name="right" size={16} /></button>
          </div>
        )}
      </div></div>
    </div>
  );
}

function Diagnostic({ onDone, onSkip }: { onDone: () => void; onSkip: () => void }) {
  const profile = useLearner((s) => s.profile);
  const record = useLearner((s) => s.record);
  const setDiagnostic = useLearner((s) => s.setDiagnostic);
  const start = Math.max(700, Math.min(1500, profile.rating ?? 1000));
  const [idx, setIdx] = useState(0);
  const [skills, setSkills] = useState<Partial<Record<CategoryId, SkillEstimate>>>({});
  const [tally, setTally] = useState<Partial<Record<CategoryId, { n: number; correct: number }>>>({});
  const used = useRef(new Set<string>());
  const usedThemes = useRef<string[]>([]);
  const answered = useRef(false);
  const slot = PLAN[idx];
  const tacticEst = skills.tactics?.est ?? start;

  // resolve the item for this slot once (tactics adapt to the running estimate)
  const current = useMemo(() => {
    if (!slot) return null;
    answered.current = false;
    if (slot.startsWith('item:')) return { item: DIAGNOSTIC_ITEMS.find((d) => d.id === slot.slice(5))! };
    if (slot === 'opening') { const q = pickQuiet(1, true, used.current)[0]; used.current.add(q.id); return { quiet: q }; }
    if (slot === 'detect-q') { const q = pickQuiet(1, false, used.current)[0]; used.current.add(q.id); return { quiet: q }; }
    const pool = PUZZLES.filter((p) => !used.current.has(p.id) && (slot !== 'blunder' || p.pre) && (slot !== 'visualise' || p.solution.length >= 3));
    const target = slot === 'tactic' ? tacticEst : start;
    const fresh = pool.filter((p) => slot !== 'tactic' || !usedThemes.current.slice(-2).includes(mainTheme(p)));
    const pick = [...(fresh.length ? fresh : pool)].sort((a, b) => Math.abs(a.rating - target) - Math.abs(b.rating - target) || a.id.localeCompare(b.id))[Math.floor(Math.random() * 4)] ?? pool[0];
    used.current.add(pick.id); usedThemes.current.push(mainTheme(pick));
    return { puzzle: pick };
  }, [idx]); // eslint-disable-line react-hooks/exhaustive-deps

  const finish = (sk: typeof skills, tl: typeof tally) => {
    const byCategory: DiagnosticResult['byCategory'] = {};
    for (const [cat, s] of Object.entries(sk)) byCategory[cat as CategoryId] = { est: s!.est, n: s!.n, correct: tl[cat as CategoryId]?.correct ?? 0 };
    const ranked = Object.entries(byCategory).filter(([, v]) => v!.n >= 2).sort((a, b) => b[1]!.est - a[1]!.est).map(([c]) => c as CategoryId);
    setDiagnostic({ t: Date.now(), items: PLAN.length, byCategory, strengths: ranked.slice(0, 2), weaknesses: ranked.slice(-2).reverse() }, sk);
    onDone();
  };
  const onResult = (r: ItemResult) => {
    if (answered.current || !current) return;
    answered.current = true;
    const cat = SLOT_CAT(slot, current.item);
    const difficulty = current.item?.difficulty ?? current.puzzle?.rating ?? (slot === 'opening' ? 1000 : 1100);
    const concept = current.item?.concept ?? (slot === 'tactic' && current.puzzle ? conceptOf(current.puzzle) : slot === 'blunder' ? 'awareness.blunder-check' : slot === 'opening' ? 'opening.development' : slot === 'visualise' ? 'calc.visualise' : 'calc.ghosts');
    const e: Evidence = { t: Date.now(), concept, source: 'diagnostic', ok: r.ok, firstTry: r.firstTry, hints: r.hints, unfamiliar: true, ms: r.ms, difficulty };
    record({ ...e });
    setSkills((s) => ({ ...s, [cat]: updateSkill(s[cat], difficulty, e, start) }));
    setTally((t) => ({ ...t, [cat]: { n: (t[cat]?.n ?? 0) + 1, correct: (t[cat]?.correct ?? 0) + (r.ok && r.firstTry ? 1 : 0) } }));
  };
  const next = () => { if (idx + 1 >= PLAN.length) finish(skills, tally); else setIdx(idx + 1); };
  if (!current) return null;
  const common = { onResult, onNext: next };
  return (
    <div className="page page-wide" data-testid="diagnostic">
      <div className="row between" style={{ marginBottom: 6 }}>
        <div><div className="eyebrow">Starting assessment</div><b>Question {idx + 1} of {PLAN.length}</b></div>
        <div className="row"><button className="btn sm ghost" onClick={() => finish(skills, tally)} disabled={idx < 6} title={idx < 6 ? 'Answer a few more first' : ''}>Finish early</button><button className="btn sm ghost" onClick={onSkip}>Skip the assessment</button></div>
      </div>
      <div style={{ marginBottom: 14 }}><Progress value={idx / PLAN.length} /></div>
      <div key={idx}>
        {current.item && <AuthoredItem item={current.item} {...common} />}
        {slot === 'tactic' && current.puzzle && <PuzzlePlayer puzzle={current.puzzle as Puzzle} showTheme={false} {...common} nextLabel="Next" />}
        {slot === 'blunder' && current.puzzle && <BlunderItem puzzle={current.puzzle as Puzzle} {...common} />}
        {slot === 'visualise' && current.puzzle && <VisualiseItem puzzle={current.puzzle as Puzzle} {...common} />}
        {slot === 'detect-t' && current.puzzle && <DetectItem puzzle={current.puzzle as Puzzle} {...common} />}
        {slot === 'detect-q' && current.quiet && <DetectItem quiet={current.quiet as QuietPosition} {...common} />}
        {slot === 'opening' && current.quiet && <OpeningItem quiet={current.quiet as QuietPosition} {...common} />}
      </div>
      <p className="tiny faint" style={{ marginTop: 14 }}>Tactics adapt to your answers. Do not use hints unless you are stuck: the point is to find out where you are, not to score well.</p>
    </div>
  );
}

export function DiagnosticReport({ compact }: { compact?: boolean }) {
  const d = useLearner((s) => s.diagnostic);
  const skill = useLearner((s) => s.skill);
  if (!d) return null;
  const rows = CATEGORIES.filter((c) => d.byCategory[c.id]).map((c) => ({ ...c, ...d.byCategory[c.id]!, unc: skillUncertainty(skill[c.id] ?? { est: d.byCategory[c.id]!.est, n: d.byCategory[c.id]!.n }) }));
  const notAssessed = CATEGORIES.filter((c) => !d.byCategory[c.id]).map((c) => c.name);
  const focus = d.weaknesses.map((w) => MODULES.find((m) => m.id === FOCUS_MODULE[w])).filter(Boolean);
  return (
    <div className="stack" data-testid="diagnostic-report">
      <table className="table">
        <thead><tr><th>Area</th><th>Estimate</th><th>Based on</th><th>Reading</th></tr></thead>
        <tbody>{rows.map((r) => (
          <tr key={r.id}><td><b>{r.name}</b></td><td>{r.est} <span className="muted small">± {r.unc}</span></td><td className="small muted">{r.correct} of {r.n} unaided</td>
            <td className="small">{d.strengths.includes(r.id) ? <span className="chip good">relative strength</span> : d.weaknesses.includes(r.id) ? <span className="chip key">train first</span> : <span className="chip">in between</span>}</td></tr>))}</tbody>
      </table>
      <div className="note">
        <b>How to read this.</b> These are internal training estimates on a rating-like scale, built from {d.items} questions or fewer. They are not competitive ratings, and the ± range is wide because the evidence is thin. They will sharpen as you practise.
        {!compact && notAssessed.length > 0 && <> Not assessed yet: {notAssessed.join(', ')}. Those areas will be estimated from your practice and your own games.</>}
      </div>
      {!compact && focus.length > 0 && <p style={{ margin: 0 }}><b>Suggested emphasis:</b> {focus.map((m) => m!.title).join(' and ')}. The learning path still runs in order, because later chapters build on earlier ones, but your daily plan will lean on these.</p>}
    </div>
  );
}

export function OnboardingPage() {
  const nav = useNavigate();
  const [q] = useSearchParams();
  const profile = useLearner((s) => s.profile);
  const setProfile = useLearner((s) => s.setProfile);
  const setSettings = useLearner((s) => s.setSettings);
  const [step, setStep] = useState<'welcome' | 'profile' | 'offer' | 'diagnostic' | 'report'>(q.get('step') === 'diagnostic' ? 'diagnostic' : 'welcome');
  const [f, setF] = useState({ name: profile.name, rating: profile.rating ? String(profile.rating) : '', platform: profile.platform || 'Chess.com', timeControl: profile.timeControl || 'Rapid', experience: profile.experience || '1-3 years', studyMinutes: profile.studyMinutes || 30, goals: profile.goals, style: profile.style || 'Not sure yet' });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const saveProfile = () => {
    const r = parseInt(f.rating, 10);
    setProfile({ name: f.name.trim(), rating: Number.isFinite(r) && r >= 100 && r <= 3200 ? r : null, platform: f.platform, timeControl: f.timeControl, experience: f.experience, studyMinutes: f.studyMinutes, goals: f.goals, style: f.style, onboarded: true, createdAt: profile.createdAt || Date.now() });
    setSettings({ sessionMinutes: f.studyMinutes });
    setStep('offer');
  };
  const finish = () => { setProfile({ onboarded: true }); nav('/'); };

  if (step === 'diagnostic') return <Diagnostic onDone={() => { setProfile({ onboarded: true }); setStep('report'); }} onSkip={finish} />;
  return (
    <div className="page" style={{ maxWidth: 820 }} data-testid="onboarding">
      <div className="row" style={{ marginBottom: 18 }}><span className="brand-mark" aria-hidden="true">♞</span><b style={{ fontFamily: 'var(--font-serif)', fontSize: '1.2rem' }}>Chess Mastery</b></div>
      {step === 'welcome' && (
        <div className="card fade-in">
          <div className="eyebrow">The intuitive chess academy</div>
          <h1>Learn how to think, not only what to play.</h1>
          <p>Most chess material tells you the right move. This course is built around the reasons: what a move does, what it stops doing, what your opponent wants, and how to find the idea yourself next time.</p>
          <ul className="bullets">
            <li>Every lesson is played on a live board. Text and highlights move together, and you can try any other move to see why it works or fails.</li>
            <li>The course tracks <b>mastery, not completion</b>: unaided answers on positions you have not seen, repeated after a few days.</li>
            <li>The curriculum is organised in rating bands from 1000 to 2400+. These are stages of understanding, not promises about your rating.</li>
          </ul>
          <div className="note" style={{ marginBottom: 14 }}>
            <b>What is ready today.</b> {B7_COMPLETE ? `All seven stages, from 1000 to 2400+, are written in depth: ${WRITTEN_B7.join(', ')} in the seventh` : B6_COMPLETE ? `The first six stages, from 1000 to 2200, are written in depth: ${WRITTEN_B6.join(', ')} in the sixth` : B5_COMPLETE ? `The first five stages, from 1000 to 2000, are written in depth: ${WRITTEN_B5.join(', ')} in the fifth` : B4_COMPLETE ? `The first four stages, from 1000 to 1800, are written in depth: ${WRITTEN_B4.join(', ')} in the fourth` : B3_COMPLETE ? `The 1000–1200, 1200–1400 and 1400–1600 stages are written in depth: ${WRITTEN_B3.join(', ')} in the third` : B2_COMPLETE ? `The 1000–1200 and 1200–1400 stages are written in depth: ${WRITTEN_B2.join(', ')} in the second` : `The 1000–1200 stage is written in depth${WRITTEN_B2.length ? `, and so ${WRITTEN_B2.length === 1 ? 'is the first module' : `are the first ${WRITTEN_B2.length} modules`} of the 1200–1400 stage (${WRITTEN_B2.join(', ')})` : ''}`}{B2_COMPLETE && !B3_COMPLETE && WRITTEN_B3.length ? `; and so ${WRITTEN_B3.length === 1 ? 'is the first module' : `are the first ${WRITTEN_B3.length} modules`} of the 1400–1600 stage (${WRITTEN_B3.join(', ')})` : ''}{B3_COMPLETE && !B4_COMPLETE && WRITTEN_B4.length ? `; and so ${WRITTEN_B4.length === 1 ? 'is the first module' : `are the first ${WRITTEN_B4.length} modules`} of the 1600–1800 stage (${WRITTEN_B4.join(', ')})` : ''}{B4_COMPLETE && !B5_COMPLETE && WRITTEN_B5.length ? `; and so ${WRITTEN_B5.length === 1 ? 'is the first module' : `are the first ${WRITTEN_B5.length} modules`} of the 1800–2000 stage (${WRITTEN_B5.join(', ')})` : ''}{B5_COMPLETE && !B6_COMPLETE && WRITTEN_B6.length ? `; and so ${WRITTEN_B6.length === 1 ? 'is the first module' : `are the first ${WRITTEN_B6.length} modules`} of the 2000–2200 stage (${WRITTEN_B6.join(', ')})` : ''}{B6_COMPLETE && !B7_COMPLETE && WRITTEN_B7.length ? `; and so ${WRITTEN_B7.length === 1 ? 'is the first module' : `are the first ${WRITTEN_B7.length} modules`} of the 2200–2400+ stage (${WRITTEN_B7.join(', ')})` : ''}.{B7_COMPLETE ? '' : ' Everything after that is outlined so you can see the road, and is marked as not yet written.'} Lessons were written by AI and every move and claim in them was checked with a rules library and the Stockfish engine; they have not yet been reviewed by a human coach.
          </div>
          <button className="btn primary" onClick={() => setStep('profile')} data-testid="onb-start">Set up my training <Icon name="right" size={16} /></button>
        </div>
      )}
      {step === 'profile' && (
        <div className="card fade-in">
          <h2>About you</h2>
          <p className="muted">Everything stays in this browser. All fields are optional.</p>
          <div className="grid cols-2">
            <label className="field">Name or nickname<input className="input" value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="Optional" data-testid="onb-name" /></label>
            <label className="field">Current rating (your own estimate)<input className="input" inputMode="numeric" value={f.rating} onChange={(e) => set('rating', e.target.value.replace(/\D/g, '').slice(0, 4))} placeholder="e.g. 1050, or leave empty" data-testid="onb-rating" /></label>
            <label className="field">Where is that rating from?<select className="select" value={f.platform} onChange={(e) => set('platform', e.target.value)}>{['Chess.com', 'Lichess', 'FIDE', 'National federation', 'No rating yet'].map((o) => <option key={o}>{o}</option>)}</select></label>
            <label className="field">Time control you play most<select className="select" value={f.timeControl} onChange={(e) => set('timeControl', e.target.value)}>{['Bullet', 'Blitz', 'Rapid', 'Classical', 'Daily'].map((o) => <option key={o}>{o}</option>)}</select></label>
            <label className="field">How long have you played?<select className="select" value={f.experience} onChange={(e) => set('experience', e.target.value)}>{['Less than a year', '1-3 years', '3-10 years', 'More than 10 years'].map((o) => <option key={o}>{o}</option>)}</select></label>
            <label className="field">Minutes you can study on a normal day<select className="select" value={f.studyMinutes} onChange={(e) => set('studyMinutes', parseInt(e.target.value, 10))}>{[10, 20, 30, 45, 60, 90].map((o) => <option key={o} value={o}>{o} minutes</option>)}</select></label>
          </div>
          <div style={{ marginTop: 14 }}><b className="small">What do you most want from this? (pick any)</b>
            <div className="row" style={{ marginTop: 6 }}>{GOALS.map((g) => { const on = f.goals.includes(g); return <button key={g} className={`btn sm${on ? ' primary' : ''}`} aria-pressed={on} onClick={() => set('goals', on ? f.goals.filter((x) => x !== g) : [...f.goals, g])}>{g}</button>; })}</div>
          </div>
          <div className="row" style={{ marginTop: 18 }}><button className="btn primary" onClick={saveProfile} data-testid="onb-save">Continue</button><button className="btn ghost" onClick={() => setStep('welcome')}>Back</button></div>
        </div>
      )}
      {step === 'offer' && (
        <div className="card fade-in">
          <h2>Find your starting point</h2>
          <p>A short assessment (about ten minutes, {PLAN.length} questions) looks at tactics, board awareness, calculation, opening play and basic endgames. It adapts to your answers and gives a first estimate for each area, with an honest margin of error.</p>
          <p className="muted">You can skip it and take it later from the Progress page. Without it, the course starts from the first chapter.</p>
          <div className="row"><button className="btn primary" onClick={() => setStep('diagnostic')} data-testid="onb-diagnostic">Take the assessment</button><button className="btn" onClick={finish} data-testid="onb-skip">Skip for now</button></div>
        </div>
      )}
      {step === 'report' && (
        <div className="card fade-in">
          <h2>Your starting profile</h2>
          <DiagnosticReport />
          <div className="row" style={{ marginTop: 16 }}><button className="btn primary" onClick={finish} data-testid="onb-finish">Go to my dashboard <Icon name="right" size={16} /></button></div>
        </div>
      )}
    </div>
  );
}

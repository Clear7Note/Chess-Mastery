import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CONCEPTS } from '../../content/concepts';
import { LESSONS } from '../../content/index';
import { LEAN_THEME, themeLabel } from '../../content/practice';
import { CATEGORIES, type MistakeTag } from '../../content/schema';
import { LEVEL_LABEL, calibration, skillUncertainty, type MasteryLevel } from '../../learning/mastery';
import { LEAN_MIN_EACH, leanings, namedLeans } from '../../learning/leanings';
import { MISTAKE_DRILL, categorySummary, masteryMap, mistakeDrillLink, stageCheckId } from '../../learning/recommend';
import { dayKey, useLearner } from '../../learning/store';
import { Columns, HBars, LineChart } from '../../ui/charts';
import { PageHead, fmtDate, fmtDur, pct } from '../../ui/kit';
import { DiagnosticReport } from '../onboarding/Onboarding';

const MISTAKE_LABEL: Record<string, string> = {
  'tactical-oversight': 'Missed a tactic', 'hanging-piece': 'Left a piece hanging', 'missed-threat': "Missed the opponent's threat", calculation: 'Calculation error', 'candidate-generation': 'Did not consider the move',
  'opening-principle': 'Opening principle', 'positional-evaluation': 'Misjudged the position', 'premature-attack': 'Premature attack', 'passive-play': 'Passive play', 'wrong-exchange': 'Wrong exchange',
  'pawn-structure': 'Pawn structure', 'pawn-break': 'Pawn break', coordination: 'Poor coordination', 'king-safety': 'King safety', 'missed-plan': 'Missed plan', 'endgame-technique': 'Endgame technique',
  'time-management': 'Time management', conversion: 'Failed to convert', counterplay: 'Allowed counterplay',
};
const pctOf = (n: number, of: number) => (of ? `${Math.round((n / of) * 100)}%` : '–');
const LEVEL_CHIP: Record<MasteryLevel, string> = { unseen: '', learning: '', developing: 'key', proficient: 'good', mastered: 'good' };
const TIME_LABEL: Record<string, string> = { lesson: 'Lessons', practice: 'Practice', endgames: 'Endgames', openings: 'Openings', middlegame: 'Middlegame', play: 'Playing', analysis: 'Game analysis', games: 'Model games', coach: 'Coach' };

export function ProgressPage() {
  const s = useLearner();
  const addRating = useLearner((x) => x.addRating);
  const [tab, setTab] = useState<'overview' | 'ideas' | 'mistakes' | 'assessment'>('overview');
  const [rating, setRating] = useState('');
  const mm = useMemo(() => masteryMap(s.evidence), [s.evidence]);
  const cats = categorySummary(s);
  const days = useMemo(() => Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (13 - i)); const k = dayKey(d.getTime()); const ms = Object.values(s.time[k] ?? {}).reduce((a: number, b) => a + (b ?? 0), 0); return { label: d.toLocaleDateString(undefined, { day: 'numeric' }), full: d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }), value: Math.round(ms / 60000) }; }), [s.time]);
  const byCat = useMemo(() => { const t: Record<string, number> = {}; for (const d of Object.values(s.time)) for (const [k, v] of Object.entries(d)) t[k] = (t[k] ?? 0) + (v ?? 0); return Object.entries(t).sort((a, b) => b[1] - a[1]); }, [s.time]);
  const totalMs = byCat.reduce((n, [, v]) => n + v, 0);
  const lessonsDone = LESSONS.filter((l) => s.lessons[l.id]?.done).length;
  const indep = s.evidence.filter((e) => e.ok && e.firstTry && e.hints === 0).length;
  const mist = useMemo(() => { const c: Record<string, number> = {}; for (const m of s.mistakes) c[m.tag] = (c[m.tag] ?? 0) + 1; for (const g of s.games) for (const [k, v] of Object.entries(g.review?.counts ?? {})) c[k] = (c[k] ?? 0) + (v ?? 0); return Object.entries(c).sort((a, b) => b[1] - a[1]); }, [s.mistakes, s.games]);
  const cal = calibration(s.evidence).filter((c) => c.n >= 3);
  const lean = useMemo(() => leanings(s.evidence), [s.evidence]);
  const leanNamed = namedLeans(lean);
  const leanCounted = lean.filter((r) => r.verdict !== 'too-few').length;
  const assessed = cats.filter((c) => c.attempts > 0);

  return (
    <div className="page" data-testid="progress">
      <PageHead eyebrow="Progress and analytics" title="What the evidence says">
        Everything here is computed from your own answers. Where there is little evidence, the page says so instead of guessing.
      </PageHead>
      <div className="tabs" role="tablist">
        {([['overview', 'Overview'], ['ideas', 'Ideas and mastery'], ['mistakes', 'Mistake patterns'], ['assessment', 'Assessment']] as const).map(([id, label]) => <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}>{label}</button>)}
      </div>

      {tab === 'overview' && (
        <div className="stack" style={{ gap: 16 }}>
          <div className="grid cols-4">
            <div className="card kpi"><b>{lessonsDone}/{LESSONS.length}</b><span>lessons finished</span></div>
            <div className="card kpi"><b>{s.evidence.length}</b><span>questions answered</span></div>
            <div className="card kpi"><b>{s.evidence.length ? pct(indep / s.evidence.length) : 'n/a'}</b><span>answered unaided on the first attempt</span></div>
            <div className="card kpi"><b>{fmtDur(totalMs)}</b><span>total study time recorded</span></div>
          </div>
          <div className="grid cols-2" style={{ alignItems: 'start' }}>
            <div className="card"><h3>Study time, last 14 days</h3><p className="small muted">Minutes per day with the app in the foreground.</p>
              <Columns data={days.map((d) => ({ label: d.label, value: d.value, tip: `${d.value} min, ${d.full}` }))} unit="min" head={['Day', 'Minutes']} labelEvery={2} /></div>
            <div className="card"><h3>Where the time went</h3>
              {byCat.length === 0 ? <p className="muted small">No study time recorded yet.</p> : <HBars data={byCat.map(([k, v]) => ({ label: TIME_LABEL[k] ?? k, value: Math.round(v / 60000), tip: fmtDur(v) }))} format={(v) => `${v} min`} head={['Activity', 'Time']} />}</div>
          </div>
          <div className="grid cols-2" style={{ alignItems: 'start' }}>
            <div className="card"><h3>Skill profile</h3><p className="small muted">Evidence-weighted success by area (0–100%). Unaided answers on unfamiliar positions count most; hints and second attempts earn less.</p>
              {assessed.length === 0 ? <p className="muted small">No answers yet.</p> : <HBars max={1} data={assessed.map((c) => ({ label: c.name, value: c.score, sub: `${c.attempts} answers`, tip: `${pct(c.score)} from ${c.attempts} answers` }))} format={pct} head={['Area', 'Score']} />}</div>
            <div className="card"><h3>Your rating outside this app</h3><p className="small muted">Enter your online or over-the-board rating from time to time. The course cannot know it otherwise, and never claims its own estimates are ratings.</p>
              <LineChart points={s.ratings.map((r) => ({ t: r.t, v: r.rating, label: fmtDate(r.t) }))} head={['Date', 'Rating']} />
              <div className="row" style={{ marginTop: 10 }}><input className="input" style={{ width: 140 }} inputMode="numeric" placeholder="e.g. 1085" value={rating} onChange={(e) => setRating(e.target.value.replace(/\D/g, '').slice(0, 4))} aria-label="Current rating" />
                <button className="btn" disabled={!rating} onClick={() => { addRating(parseInt(rating, 10), s.profile.platform || 'self-reported'); setRating(''); }}>Record today's rating</button></div></div>
          </div>
        </div>
      )}

      {tab === 'ideas' && (
        <div className="card">
          <p className="muted small">An idea is <b>mastered</b> only with at least six unaided first-attempt answers, two of them on unfamiliar positions, repeated on days at least two days apart, with no more than one recent miss. Finishing a lesson is not enough.</p>
          {CATEGORIES.map((cat) => {
            const cs = CONCEPTS.filter((c) => c.category === cat.id);
            if (!cs.length) return null;
            return (
              <div key={cat.id} style={{ marginBottom: 14 }}>
                <h3>{cat.name}</h3>
                <table className="table"><thead><tr><th style={{ width: '30%' }}>Idea</th><th>Level</th><th>Evidence</th><th>Why this level</th><th>Next review</th></tr></thead><tbody>
                  {cs.map((c) => { const m = mm[c.id]; const st = s.concepts[c.id]; return (
                    <tr key={c.id}><td><b>{c.name}</b><br /><span className="tiny muted">{c.blurb}</span></td>
                      <td><span className={`chip ${LEVEL_CHIP[m.level]}`}>{LEVEL_LABEL[m.level]}</span></td>
                      <td className="small">{m.attempts ? `${m.independent} unaided of ${m.attempts}; ${m.unfamiliarOk} on new positions` : 'none'}</td>
                      <td className="small muted">{m.why}</td>
                      <td className="small">{st ? (st.due <= Date.now() ? <span className="chip key">due now</span> : fmtDate(st.due)) : ''}</td></tr>); })}
                </tbody></table>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'mistakes' && (<>
        <div className="grid cols-2" style={{ alignItems: 'start' }}>
          <div className="card"><h3>Mistakes by type</h3><p className="small muted">Counted from lesson answers and from games you have had reviewed. These are observed errors, sorted by what went wrong on the board, not guesses about what you were thinking.</p>
            {mist.length === 0 ? <div className="empty">No mistakes recorded yet. <Link to="/analysis">Review one of your games</Link> to start building this picture.</div> : <HBars data={mist.map(([k, v]) => ({ label: MISTAKE_LABEL[k] ?? k, value: v }))} head={['Type', 'Count']} />}
            {mist.length > 0 && (<>
              <h3 style={{ marginTop: 16 }}>A drill for each of the largest</h3>
              <p className="small muted">The drill that asks the question each kind of mistake got wrong. The pairing is a judgement, not a measurement.</p>
              <ul className="list-plain stack" style={{ gap: 4 }} data-testid="mistake-drills">{mist.filter(([k]) => k in MISTAKE_DRILL).slice(0, 3).map(([k, v]) => { const d = MISTAKE_DRILL[k as MistakeTag]; return (
                <li key={k} className="small"><b>{MISTAKE_LABEL[k] ?? k}</b> ({v}): <Link to={mistakeDrillLink(k as MistakeTag)} data-testid={`mistake-drill-${k}`}>{'to' in d ? d.label : themeLabel(d.themes)}</Link></li>); })}</ul>
            </>)}</div>
          <div className="card"><h3>Confidence calibration</h3><p className="small muted">When you say how sure you are before seeing the answer, this compares confidence with results. Shown once there are at least three answers at a confidence level.</p>
            {cal.length === 0 ? <p className="muted small">Not enough confidence-rated answers yet.</p> : <HBars max={1} data={cal.map((c) => ({ label: ['', 'Unsure', 'Fairly sure', 'Certain'][c.confidence], value: c.accuracy ?? 0, sub: `${c.n} answers` }))} format={pct} head={['Confidence', 'Accuracy']} />}
            <h3 style={{ marginTop: 16 }}>Recent misses</h3>
            <ul className="bullets small">{s.evidence.filter((e) => !e.ok).slice(-6).reverse().map((e, i) => <li key={i}>{fmtDate(e.t)}: {CONCEPTS.find((c) => c.id === e.concept)?.name ?? e.concept} <span className="muted">({e.source})</span></li>)}{!s.evidence.some((e) => !e.ok) && <li className="muted">None yet.</li>}</ul>
          </div>
        </div>
        <div className="card" style={{ marginTop: 16 }} data-testid="leanings">
          <div className="row between"><h3 style={{ margin: 0 }}>Which way your wrong answers fall</h3><Link className="btn sm" to={`/practice/drill?themes=${LEAN_THEME}&concept=self.biases&n=16`} data-testid="leanings-drill">Answer sixteen mixed decisions</Link></div>
          <p className="small muted">Eight drills ask a question with two answers, and every position has a stored answer. So a wrong answer has a direction: yes where the answer was no, or no where it was yes. This table sets the two side by side, counting your first answer to each position. A lean is named only once you have answered at least {LEAN_MIN_EACH} positions of each kind and the two error rates differ by 20 points or more. That threshold is a rule of thumb, and this is a count of answers, not a test of character.</p>
          {leanCounted === 0 && <p className="small" data-testid="leanings-empty">Not enough answers yet for any of the eight questions. The mixed drill gives two positions of each.</p>}
          <div className="lean-table" data-testid="leanings-table">
            <div className="lean-row lean-head" aria-hidden="true"><span>Question</span><span>Answer was yes, you said no</span><span>Answer was no, you said yes</span><span>What the count says</span></div>
            {lean.map((r) => (
              <div key={r.axis.id} className="lean-row" data-lean-row data-testid={`lean-${r.axis.id}`} data-verdict={r.verdict}>
                <div className="lean-q"><b>{r.axis.title}</b><div className="tiny muted">{r.axis.question}</div><Link className="tiny" to={`/practice/drill?themes=${r.axis.drill}&n=8`}>{themeLabel(r.axis.drill)}</Link></div>
                <div><span className="lean-label tiny muted">Answer was yes, you said no</span>{r.missedYes} of {r.yesSeen}{r.yesSeen ? ` (${pctOf(r.missedYes, r.yesSeen)})` : ''}<div className="tiny muted">{r.axis.missedYes}</div></div>
                <div><span className="lean-label tiny muted">Answer was no, you said yes</span>{r.falseYes} of {r.noSeen}{r.noSeen ? ` (${pctOf(r.falseYes, r.noSeen)})` : ''}<div className="tiny muted">{r.axis.falseYes}</div></div>
                <div className="lean-says">{r.verdict === 'too-few' ? <span className="muted">Too few answers: {Math.max(0, LEAN_MIN_EACH - r.yesSeen)} more where the answer is yes and {Math.max(0, LEAN_MIN_EACH - r.noSeen)} more where it is no.</span> : r.verdict === 'even' ? 'No lean: the two rates are within 20 points of each other.' : r.verdict === 'yes' ? r.axis.tooYes : r.axis.tooNo}</div>
              </div>))}
          </div>
          {leanNamed.length > 0 && <p className="small" data-testid="leanings-named" style={{ marginTop: 10 }}><b>Largest difference:</b> {leanNamed[0].axis.title.toLowerCase()}. {leanNamed[0].verdict === 'yes' ? leanNamed[0].axis.tooYes : leanNamed[0].axis.tooNo} The drill for it is <Link to={`/practice/drill?themes=${leanNamed[0].axis.drill}&n=8`}>{themeLabel(leanNamed[0].axis.drill)}</Link>.</p>}
        </div>
      </>)}

      {tab === 'assessment' && (
        <div className="stack" style={{ gap: 16 }}>
          <div className="card"><div className="row between"><h3 style={{ margin: 0 }}>Starting assessment</h3><Link className="btn sm" to="/welcome?step=diagnostic">{s.diagnostic ? 'Retake' : 'Take it now'}</Link></div>
            {s.diagnostic ? <><p className="small muted">Taken {fmtDate(s.diagnostic.t)}.</p><DiagnosticReport /></> : <p className="muted">Not taken yet. It takes about ten minutes.</p>}</div>
          <div className="card"><h3>Internal skill estimates</h3><p className="small muted">Updated after every question whose difficulty is known. They are training estimates on a rating-like scale with wide uncertainty, not competitive ratings.</p>
            <table className="table"><thead><tr><th>Area</th><th>Estimate</th><th>Questions</th></tr></thead><tbody>
              {cats.filter((c) => c.est !== null).map((c) => <tr key={c.id}><td>{c.name}</td><td><b>{c.est}</b> <span className="muted small">± {skillUncertainty({ est: c.est!, n: c.n })}</span></td><td>{c.n}</td></tr>)}
              {!cats.some((c) => c.est !== null) && <tr><td colSpan={3} className="muted">No estimates yet.</td></tr>}
            </tbody></table>
            <div className="row" style={{ marginTop: 10 }}><Link className="btn" to={`/practice/drill?mode=assessment&stage=${stageCheckId(s)}`} data-testid="progress-stage-check">Take a stage check</Link></div></div>
        </div>
      )}
    </div>
  );
}

import { Link } from 'react-router-dom';
import { BANDS, LESSONS, MODULES, conceptName } from '../../content/index';
import { CONCEPTS } from '../../content/concepts';
import { useCoachHealth, checkCoach } from '../coach/api';
import { useEngineStatus } from '../../engine/browser';
import { LEVEL_LABEL, type MasteryLevel } from '../../learning/mastery';
import { bandProgress, categorySummary, dailyPlan, dueConcepts, masteryMap, nextLesson, recommendations, weakConcepts } from '../../learning/recommend';
import { BACKUP_SNOOZE_DAYS, backupAdvice } from '../../learning/backup';
import { dayKey, useLearner } from '../../learning/store';
import { Icon, PageHead, Progress, fmtDur, pct } from '../../ui/kit';
import { useEffect } from 'react';

const KIND_ICON: Record<string, string> = { lesson: 'book', review: 'clock', practice: 'target', analysis: 'search', diagnostic: 'chart', endgame: 'crown', calc: 'bulb', play: 'play' };

function streak(time: Record<string, Partial<Record<string, number>>>): number {
  let n = 0; const d = new Date();
  const active = (k: string) => Object.values(time[k] ?? {}).reduce((a: number, b) => a + (b ?? 0), 0) > 60000;
  if (!active(dayKey(d.getTime()))) d.setDate(d.getDate() - 1); // today not finished yet does not break a streak
  while (active(dayKey(d.getTime()))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

export function HomePage() {
  const s = useLearner();
  const engine = useEngineStatus((e) => e.status);
  const coach = useCoachHealth();
  useEffect(() => { void checkCoach(); }, []);
  const plan = dailyPlan(s);
  const recs = recommendations(s);
  const stage = BANDS.find((b) => b.id === (nextLesson(s)?.band ?? 0)) ?? [...BANDS].reverse().find((b) => b.status !== 'outlined') ?? BANDS[0];
  const bp = bandProgress(stage.id, s);
  const mm = masteryMap(s.evidence);
  const cats = categorySummary(s).filter((c) => c.attempts > 0).sort((a, b) => b.attempts - a.attempts);
  const due = dueConcepts(s);
  const weak = weakConcepts(s.evidence).slice(0, 3);
  const levels: MasteryLevel[] = ['mastered', 'proficient', 'developing', 'learning'];
  const stageIdeas = CONCEPTS.filter((c) => c.band === stage.id);
  const today = Object.values(s.time[dayKey()] ?? {}).reduce((a: number, b) => a + (b ?? 0), 0);
  const st = streak(s.time);
  const advice = backupAdvice(s as unknown as Record<string, unknown>, Date.now());
  const hour = new Date().getHours();
  const hello = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const planFor = s.settings.sessionMinutes || 30;

  return (
    <div className="page" data-testid="home">
      <PageHead eyebrow="Your training" title={`${hello}${s.profile.name ? `, ${s.profile.name}` : ''}`}>
        {s.evidence.length === 0 ? 'Your plan starts below. Each item says why it was chosen.' : `You have studied ${fmtDur(today)} today${st > 1 ? `, on a ${st}-day run` : ''}.`}
      </PageHead>

      {advice.remind && (
        <div className="note" style={{ marginBottom: 16 }} data-testid="backup-reminder">
          <div className="row between" style={{ flexWrap: 'wrap', gap: 10 }}>
            <span style={{ flex: '1 1 320px' }}><b>Your progress exists only in this browser.</b> {advice.days === null ? 'No backup has been made from it yet' : `The last backup was ${advice.days} days ago`}, and clearing the browser’s data would lose it. A backup is one click and one small file.</span>
            <span className="row"><Link className="btn sm primary" to="/settings" data-testid="backup-now">Back up now</Link><button className="btn sm ghost" onClick={() => s.snoozeBackup(BACKUP_SNOOZE_DAYS)} data-testid="backup-later">Not now</button></span>
          </div>
        </div>
      )}

      <div className="grid" style={{ gridTemplateColumns: 'minmax(0, 1.6fr) minmax(0, 1fr)', alignItems: 'start' }} data-layout="home-main">
        <div className="card" data-testid="daily-plan">
          <div className="row between"><h2 style={{ margin: 0 }}>Today's session</h2><span className="chip">{plan.minutes} of {planFor} min planned</span></div>
          <p className="muted small">Built from what is due, what you missed recently, and where you are in the course. Change the session length in <Link to="/settings">Settings</Link>.</p>
          {plan.items.length === 0 && <div className="empty">Nothing is queued. Open the <Link to="/path">learning path</Link> to choose a lesson.</div>}
          <div className="stack">
            {plan.items.map((it, i) => (
              <Link key={it.id} to={it.to} className="tile" style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 14 }} data-testid={`plan-${it.kind}`}>
                <div style={{ width: 34, height: 34, borderRadius: 10, background: 'var(--accent-soft)', color: 'var(--accent)', display: 'grid', placeItems: 'center', flex: 'none' }}><Icon name={KIND_ICON[it.kind] ?? 'target'} /></div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div className="row between"><span className="tiny muted" style={{ textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 700 }}>{i + 1}. {it.slot}</span><span className="tiny muted">{it.minutes} min</span></div>
                  <h3>{it.title}</h3>
                  <p><b>Why:</b> {it.why}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="stack">
          <div className="card">
            <div className="row between"><h3 style={{ margin: 0 }}>Stage {stage.id} · {stage.range}</h3><Link to="/path" className="small">Path</Link></div>
            <p className="small muted" style={{ marginTop: 4 }}>{bp.done} of {bp.lessons} lessons finished{stage.status === 'partial' ? `. This stage is partly written: ${bp.lessons} of ${bp.planned} planned chapters exist so far.` : ''}</p>
            <Progress value={bp.lessons ? bp.done / bp.lessons : 0} />
            <div className="row" style={{ marginTop: 10, gap: 6 }}>
              {levels.map((lv) => { const n = stageIdeas.filter((c) => mm[c.id]?.level === lv).length; return <span key={lv} className={`chip ${lv === 'mastered' || lv === 'proficient' ? 'good' : lv === 'developing' ? 'key' : ''}`}>{n} {LEVEL_LABEL[lv].toLowerCase()}</span>; })}
            </div>
            <p className="tiny muted" style={{ margin: '8px 0 0' }}>{stageIdeas.length} ideas {stage.status === 'partial' ? 'introduced so far in this stage' : 'in this stage'}. Finishing a lesson does not mark an idea as mastered; unaided answers on new positions do.</p>
          </div>
          <div className="card">
            <h3>Needs attention</h3>
            {due.length === 0 && weak.length === 0 && <p className="muted small" style={{ margin: 0 }}>Nothing yet. As you answer questions, ideas that slip will show up here.</p>}
            {due.length > 0 && <p className="small" style={{ margin: '0 0 6px' }}><Link to="/practice/drill?mode=review"><b>{due.length} due for review</b></Link>: {due.slice(0, 3).map((d) => d.name).join(', ')}</p>}
            {weak.map((w) => <p key={w.concept} className="small" style={{ margin: '0 0 4px' }}><span className="chip danger">{w.recentMisses} recent misses</span> {conceptName(w.concept)}</p>)}
          </div>
        </div>
      </div>

      <div className="grid cols-2" style={{ marginTop: 16, alignItems: 'start' }}>
        <div className="card">
          <h3>Other suggestions</h3>
          <div className="stack" style={{ gap: 4 }}>
            {recs.filter((r) => !plan.items.some((p) => p.id === r.id)).slice(0, 5).map((r) => (
              <Link key={r.id} to={r.to} className="row" style={{ padding: '8px 4px', borderBottom: '1px solid var(--line)', color: 'inherit', alignItems: 'flex-start', flexWrap: 'nowrap' }}>
                <span style={{ color: 'var(--accent)', flex: 'none' }}><Icon name={KIND_ICON[r.kind] ?? 'target'} /></span>
                <span><b>{r.title}</b><br /><span className="small muted">{r.why}</span></span>
              </Link>
            ))}
            {recs.length <= plan.items.length && <p className="muted small">Your plan above covers everything recommended right now.</p>}
          </div>
        </div>
        <div className="card">
          <div className="row between"><h3 style={{ margin: 0 }}>Skill profile</h3><Link to="/progress" className="small">Details</Link></div>
          {cats.length === 0 && <p className="muted small">No evidence yet. {s.diagnostic ? '' : <>The <Link to="/welcome?step=diagnostic">starting assessment</Link> gives a first reading in about ten minutes.</>}</p>}
          <div className="stack" style={{ gap: 8, marginTop: 8 }}>
            {cats.slice(0, 6).map((c) => (
              <div key={c.id}><div className="row between small"><span>{c.name}</span><span className="muted">{pct(c.score)} · {c.attempts} answers</span></div><Progress value={c.score} brass /></div>
            ))}
          </div>
          {cats.length > 0 && <p className="tiny muted" style={{ marginBottom: 0 }}>Evidence-weighted success: unaided answers on unfamiliar positions count most.</p>}
        </div>
      </div>

      <div className="card flat" style={{ marginTop: 16 }}>
        <div className="row" style={{ gap: 18 }}>
          <span className="small"><span className={`status-dot ${engine}`} /> Engine (Stockfish, in your browser): {engine === 'ready' ? 'ready' : engine === 'failed' ? 'failed to load' : engine === 'loading' ? 'loading' : 'loads when first needed'}</span>
          <span className="small"><span className={`status-dot ${coach.health?.tutor.configured ? 'ready' : coach.checked ? 'failed' : 'loading'}`} /> AI coach: {coach.health?.tutor.configured ? `connected (${coach.health.tutor.model})` : coach.checked ? <>not configured. <Link to="/coach">Set it up</Link></> : 'checking'}</span>
          <span className="small muted">{LESSONS.length} lessons available{(() => { const o = MODULES.filter((m) => !m.chapters.some((c) => c.lessonId)).length; return o ? ` · ${o} later ${o === 1 ? 'module' : 'modules'} outlined, not yet written` : ''; })()}</span>
        </div>
      </div>
    </div>
  );
}

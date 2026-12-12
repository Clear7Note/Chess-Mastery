import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ENDGAME_EXERCISES, endgameSolved } from '../../content/endgames';
import { BANDS, LESSONS, getLesson, modulesInBand } from '../../content/index';
import { OPENINGS } from '../../content/openings';
import type { BandDef } from '../../content/schema';
import { conceptMastery } from '../../learning/mastery';
import { bandProgress, lessonUnlocked, nextLesson } from '../../learning/recommend';
import { useLearner } from '../../learning/store';
import { Icon, PageHead, Progress } from '../../ui/kit';

function StageCheck({ band }: { band: number }) {
  const s = useLearner();
  const bp = bandProgress(band, s);
  const ls = LESSONS.filter((l) => l.band === band);
  const concepts = [...new Set(ls.flatMap((l) => l.concepts))];
  const ms = concepts.map((c) => conceptMastery(c, s.evidence));
  const strong = ms.filter((m) => m.level === 'proficient' || m.level === 'mastered').length;
  const retained = ms.filter((m) => m.retained).length;
  const assessed = s.evidence.filter((e) => e.source === 'assessment' && (e.stage ?? 1) === band);
  const recent = assessed.slice(-24);
  const acc = recent.length ? recent.filter((e) => e.ok && e.firstTry && e.hints === 0).length / recent.length : 0;
  const crit = [
    { ok: bp.lessons > 0 && bp.done === bp.lessons, text: `All lessons finished (${bp.done}/${bp.lessons})` },
    { ok: concepts.length > 0 && strong / concepts.length >= 0.8, text: `At least 80% of ideas proficient or better (${strong}/${concepts.length})` },
    { ok: concepts.length > 0 && retained / concepts.length >= 0.5, text: `Half of the ideas confirmed after a delay of two days or more (${retained}/${concepts.length})` },
    { ok: recent.length >= 12 && acc >= 0.7, text: `Stage check: 70% unaided over the last 12+ questions (${recent.length ? `${Math.round(acc * 100)}% of ${recent.length}` : 'not taken'})` },
  ];
  // what a drill cannot test is counted where it is practised
  if (band === 2) {
    const lines = OPENINGS.filter((o) => o.kind === 'opening' && s.evidence.some((e) => e.ok && e.itemId?.startsWith(`open-${o.id}-`))).length;
    crit.push({ ok: lines >= 3, text: `At least three opening lines played from memory in the Opening Academy (${lines} so far)` });
  }
  if (band >= 2 && band <= 5) {
    const ends = ENDGAME_EXERCISES.filter((e) => e.band === band).map((e) => endgameSolved(e, s.evidence));
    const solved = ends.reduce((a, x) => a + x.solved, 0), of = ends.reduce((a, x) => a + x.of, 0);
    crit.push({ ok: of > 0 && solved / of >= 0.8, text: `At least 80% of this stage’s endgame positions solved against the engine (${solved}/${of})` });
  }
  const ready = crit.every((c) => c.ok);
  const nextBand = BANDS.find((b) => b.id === band + 1);
  const nextWritten = nextBand && nextBand.status !== 'outlined' ? modulesInBand(nextBand.id).filter((m) => m.chapters.every((c) => c.lessonId)) : [];
  return (
    <div className="card flat" data-testid="stage-check">
      <div className="row between"><h3 style={{ margin: 0 }}>{nextBand ? 'Ready for the next stage?' : 'Have you finished the course?'}</h3><Link className="btn sm" to={`/practice/drill?mode=assessment&stage=${band}`} data-testid={`stage-check-link-${band}`}>Take a stage check</Link></div>
      <p className="small muted">{nextBand ? 'Moving on' : 'Finishing'} is decided by evidence, not by reaching the last page. All {({ 4: 'four', 5: 'five', 6: 'six' } as Record<number, string>)[crit.length] ?? crit.length} must hold:</p>
      <ul className="list-plain stack" style={{ gap: 4 }}>{crit.map((c, i) => <li key={i} className="small"><span className={`chip ${c.ok ? 'good' : ''}`} style={{ marginRight: 8 }}>{c.ok ? '✓ met' : 'not yet'}</span>{c.text}</li>)}</ul>
      {ready && !nextBand && <div className="note good" style={{ marginTop: 10 }} data-testid="course-complete">You meet the criteria for the last stage. There is no stage after it. From here the work is your own games and the routine of the last lesson: count what goes wrong, train the largest thing, count again. A rating range in this course is a milestone, not a promise.</div>}
      {ready && nextBand && (nextWritten.length
        ? <div className="note good" style={{ marginTop: 10 }}>You meet the criteria for this stage. Stage {nextBand!.id} is open below{nextBand!.status === 'partial' ? `: ${nextWritten.map((m) => m.title).join(', ')} is written, and the rest of the stage is still an outline` : ''}.</div>
        : <div className="note good" style={{ marginTop: 10 }}>You meet the criteria for this stage. The next stage is outlined below but its lessons are not written yet; until they are, mixed practice and reviewing your own games are the best use of your time.</div>)}
    </div>
  );
}

function BandCard({ band, open, onToggle }: { band: BandDef; open: boolean; onToggle: () => void }) {
  const s = useLearner();
  const mods = modulesInBand(band.id);
  const bp = bandProgress(band.id, s);
  const next = nextLesson(s);
  const available = band.status === 'available';
  const partial = band.status === 'partial';
  const written = mods.filter((m) => m.chapters.every((c) => c.lessonId));
  return (
    <section className="card" style={{ marginBottom: 16 }} data-testid={`band-${band.id}`}>
      <button onClick={onToggle} className="row between" style={{ width: '100%', background: 'none', border: 0, padding: 0, cursor: 'pointer', textAlign: 'left', color: 'inherit', flexWrap: 'wrap', gap: 8, alignItems: 'flex-start' }} aria-expanded={open}>
        <div style={{ flex: '1 1 220px', minWidth: 0 }}>
          <div className="eyebrow">Stage {band.id} · {band.range}</div>
          <h2 style={{ margin: '2px 0 4px' }}>{band.title}</h2>
          <p className="muted" style={{ margin: 0 }}>{band.tagline}</p>
        </div>
        <span className="row" style={{ flex: 'none' }}>{available ? <span className="chip good">Available</span> : partial ? <span className="chip key">Partly written · {written.length} of {mods.length} modules</span> : <span className="chip">Outlined · not yet written</span>}<Icon name={open ? 'left' : 'right'} /></span>
      </button>
      {(available || partial) && <div style={{ marginTop: 12 }}><div className="row between small muted"><span>{bp.done} of {bp.planned} chapters finished{bp.lessons < bp.planned ? ` (${bp.lessons} written so far)` : ''}</span><span>{bp.mastered + bp.proficient} of {bp.concepts} ideas proficient or better</span></div><Progress value={bp.planned ? bp.done / bp.planned : 0} /></div>}
      {open && (
        <div className="stack fade-in" style={{ marginTop: 16, gap: 16 }}>
          <div className="grid cols-2">
            <div><h4>By the end of this stage you can</h4><ul className="bullets small">{band.objectives.map((o) => <li key={o}>{o}</li>)}</ul></div>
            <div><h4>Shown by</h4><ul className="bullets small">{band.competencies.map((o) => <li key={o}>{o}</li>)}</ul>
              <h4 style={{ marginTop: 10 }}>Before you start</h4><ul className="bullets small">{band.prerequisites.map((o) => <li key={o}>{o}</li>)}</ul></div>
          </div>
          {!available && (
            <div className="grid cols-2">
              {([['Patterns', band.patterns], ['Tactics', band.tactical], ['Strategy', band.strategic], ['Calculation', band.calculation], ['Endgames', band.endgame], ['Practical play', band.practical]] as const).map(([h, list]) => (
                <div key={h}><h4>{h}</h4><ul className="bullets small">{list.map((o) => <li key={o}>{o}</li>)}</ul></div>
              ))}
            </div>
          )}
          {mods.map((m) => (
            <div key={m.id} className="card flat" data-testid={`module-${m.id}`}>
              <div className="eyebrow">Module {m.order}{partial ? (written.includes(m) ? ' · written' : ' · outline') : ''}</div>
              <h3>{m.title}</h3>
              <p className="muted small">{m.goal}</p>
              <ol className="list-plain stack" style={{ gap: 2 }}>
                {m.chapters.map((ch, i) => {
                  const l = ch.lessonId ? getLesson(ch.lessonId) : undefined;
                  const p = l ? s.lessons[l.id] : undefined;
                  const unlocked = l ? lessonUnlocked(l, s) : false;
                  const isNext = l && next?.id === l.id;
                  const body = (
                    <div className="row" style={{ flexWrap: 'nowrap', alignItems: 'flex-start', padding: '8px 10px', borderRadius: 10, background: isNext ? 'var(--accent-soft)' : 'transparent' }}>
                      <span style={{ width: 22, flex: 'none', color: p?.done ? 'var(--tone-good)' : 'var(--faint)', fontWeight: 700 }}>{p?.done ? '✓' : i + 1}</span>
                      <span style={{ flex: 1, minWidth: 0 }}><b>{l?.title ?? ch.title}</b><br /><span className="small muted">{l?.summary ?? ch.description}</span></span>
                      <span className="row" style={{ flex: 'none', gap: 6 }}>
                        {!l && <span className="chip">{available ? 'Being written' : 'Planned'}</span>}
                        {l && !p?.done && (p?.step ?? 0) > 0 && <span className="chip key">In progress</span>}
                        {l && isNext && !((p?.step ?? 0) > 0) && <span className="chip accent">Next</span>}
                        {l && !unlocked && !p?.done && <span className="chip" title="Earlier chapters are recommended first; you can still open this one.">Recommended later</span>}
                        {l && <span className="tiny muted">{l.minutes} min</span>}
                      </span>
                    </div>
                  );
                  return <li key={i}>{l ? <Link to={`/lesson/${l.id}`} style={{ color: 'inherit', textDecoration: 'none', display: 'block' }} data-testid={`chapter-${l.id}`}>{body}</Link> : <div style={{ opacity: 0.7 }}>{body}</div>}</li>;
                })}
              </ol>
            </div>
          ))}
          {available ? <StageCheck band={band.id} /> : partial ? <div className="note" data-testid="partial-note"><b>This stage is partly written.</b> {written.map((m) => m.title).join(', ')} ({bp.lessons} lessons) {written.length > 1 ? 'are' : 'is'} complete, written by AI and checked against the engine in the same way as the first stage. The other {mods.length - written.length} modules are outlines, and nothing in them is presented as finished. The stage check for this stage opens when all of it is written.</div> : <div className="note">This stage is an outline: the structure, objectives and chapter list are in place so the course can grow into it, but no lessons have been written. Nothing here is presented as finished.</div>}
          <div><h4>How this stage is assessed</h4><ul className="bullets small">{band.assessment.map((o) => <li key={o}>{o}</li>)}</ul></div>
        </div>
      )}
    </section>
  );
}

export function PathPage() {
  const s = useLearner();
  const [open, setOpen] = useState<number>(() => nextLesson(s)?.band ?? 1);
  return (
    <div className="page" data-testid="path">
      <PageHead eyebrow="Learning path" title="From 1000 to master level, one stage at a time">
        The stages are milestones of understanding. The rating ranges describe the kind of chess each stage prepares you for; they are not a promise about your results. Ideas return in later stages at greater depth.
      </PageHead>
      {BANDS.map((b) => <BandCard key={b.id} band={b} open={open === b.id} onToggle={() => setOpen(open === b.id ? 0 : b.id)} />)}
    </div>
  );
}

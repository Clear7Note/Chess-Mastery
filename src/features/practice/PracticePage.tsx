import { useMemo, useRef, useState } from 'react';
import { Link, Route, Routes, useNavigate, useSearchParams } from 'react-router-dom';
import { CONCEPT_BY_ID } from '../../content/concepts';
import { LESSONS, conceptName, lessonsForConcept } from '../../content/index';
import { ADVANCED_DRILL_THEMES, BLUNDER_CHECK_THEME, DRILL_THEMES, OPENING_QUIET, POSITIONAL, POSITIONAL_DRILL_THEMES, PRACTICE_META, PUZZLES, QUIET, THEME_COUNTS, conceptOf, pickPuzzles, pickQuiet, themeLabel, type Puzzle, type QuietPosition } from '../../content/practice';
import type { ReviewStep } from '../../content/schema';
import { LEVEL_LABEL, conceptMastery, type EvidenceSource } from '../../learning/mastery';
import { CONCEPT_THEMES, bankCovers, dueConcepts } from '../../learning/recommend';
import { conceptCategory } from '../../learning/selectors';
import { useLearner } from '../../learning/store';
import { useTimeLog } from '../../learning/useTimeLog';
import { Icon, PageHead, pct } from '../../ui/kit';
import { BlunderItem, DetectItem, OpeningItem, RecallItem, VisualiseItem } from './items';
import { PuzzlePlayer, type ItemResult } from './PuzzlePlayer';

type Kind = 'puzzle' | 'detect' | 'blunder' | 'visualise' | 'opening' | 'recall';
interface Item {
  key: string; kind: Kind; concept: string; unfamiliar: boolean; showTheme: boolean; source: EvidenceSource; difficulty?: number;
  puzzle?: Puzzle; quiet?: QuietPosition; recall?: { title: string; question: string; answer: string; points: string[]; lessonId?: string };
}

const MODES: { id: string; title: string; text: string; icon: string; to: string; count: () => number }[] = [
  { id: 'mixed', title: 'Mixed tactics', text: 'The theme is hidden, as in a real game. This is the evidence that counts most towards mastery.', icon: 'target', to: '/practice/drill?mode=mixed&n=8', count: () => PUZZLES.length },
  { id: 'detect', title: 'Tactic or no tactic?', text: 'Half of these positions are quiet. Learn to tell when a combination exists and when it does not.', icon: 'eye', to: '/practice/drill?mode=detect&n=8', count: () => PUZZLES.length + QUIET.length },
  { id: 'blunder', title: 'Blunder check', text: 'Two natural moves; one loses material. Train the safety check you should make before every move.', icon: 'x', to: '/practice/drill?mode=blunder&n=8', count: () => PUZZLES.filter((p) => p.pre).length },
  { id: 'visualise', title: 'Visualisation', text: 'Follow a short line in your head without moving the pieces, then say where a piece ends up.', icon: 'bulb', to: '/practice/drill?mode=visualise&n=6', count: () => PUZZLES.filter((p) => p.solution.length >= 3).length },
  { id: 'opening', title: 'Opening principles', text: 'Quiet opening positions. Choose a sound developing move; several answers can be right.', icon: 'opening', to: '/practice/drill?mode=opening&n=6', count: () => OPENING_QUIET.length },
];

function buildSession(q: URLSearchParams, s: ReturnType<typeof useLearner.getState>): { title: string; items: Item[]; note?: string } {
  const n = Math.max(1, Math.min(20, parseInt(q.get('n') ?? '8', 10) || 8));
  const mode = q.get('mode') ?? (q.get('themes') ? 'themes' : 'mixed');
  const rating = Math.max(700, Math.min(1700, s.skill.tactics?.est ?? s.profile.rating ?? 1100));
  const seen = s.items;
  const P = (p: Puzzle, o: Partial<Item> = {}): Item => ({ key: p.id, kind: 'puzzle', concept: conceptOf(p), unfamiliar: true, showTheme: false, source: 'practice', difficulty: p.rating, puzzle: p, ...o });
  if (mode === 'themes') {
    const themes = (q.get('themes') ?? '').split(',').filter(Boolean);
    const concept = q.get('concept') ?? undefined;
    if (themes.includes('opening-principles')) {
      return { title: 'Opening principles', items: pickQuiet(n, true).map((x) => ({ key: x.id, kind: 'opening', concept: concept ?? 'opening.development', unfamiliar: true, showTheme: true, source: 'practice', quiet: x })) };
    }
    if (themes.includes('quiet')) {
      return { title: 'Quiet positions: find a sound move', items: pickQuiet(n * 3).filter((x) => (parseInt(x.fen.split(' ')[5] ?? '1', 10) || 1) > 12).slice(0, n).map((x) => ({ key: x.id, kind: 'opening', concept: concept ?? 'activity.worst-piece', unfamiliar: true, showTheme: true, source: 'practice', quiet: x })) };
    }
    if (themes.includes(BLUNDER_CHECK_THEME)) {
      const credit = concept && bankCovers(concept, BLUNDER_CHECK_THEME) ? concept : 'awareness.blunder-check';
      return { title: 'Is this move safe?', items: pickPuzzles({ n, rating, seen, needPre: true }).map((p) => P(p, { kind: 'blunder', concept: credit, key: `bl-${p.id}` })) };
    }
    // positions tagged with the idea itself come first; related themes only fill the set if the bank runs short
    const own = concept ? themes.filter((t) => (CONCEPT_THEMES[concept] ?? []).includes(t)) : [];
    const first = own.length && own.length < themes.length ? pickPuzzles({ themes: own, n, rating, seen }) : [];
    const ps = [...first, ...(first.length < n ? pickPuzzles({ themes, n: n - first.length, rating, seen, exclude: new Set(first.map((p) => p.id)) }) : [])];
    const ownCount = ps.filter((p) => p.themes.some((t) => own.includes(t))).length;
    const filled = own.length > 0 && ownCount < ps.length;
    return { title: themes.map(themeLabel).join(', '), items: ps.map((p) => P(p, { showTheme: true, unfamiliar: !seen[p.id], concept: concept && bankCovers(concept, p.themes) ? concept : conceptOf(p) })),
      note: ps.length < n ? `Only ${ps.length} verified positions exist for this theme so far.` : filled ? `This set has ${ownCount} position${ownCount === 1 ? '' : 's'} for ${own.map(themeLabel).join(', ')}; the rest comes from related themes and is credited to those.` : undefined };
  }
  if (mode === 'detect') {
    const ps = pickPuzzles({ n: Math.ceil(n / 2), rating, seen }); const qs = pickQuiet(Math.floor(n / 2));
    const items: Item[] = [...ps.map((p) => P(p, { kind: 'detect', concept: 'calc.ghosts' })), ...qs.map((x): Item => ({ key: x.id, kind: 'detect', concept: 'calc.ghosts', unfamiliar: true, showTheme: false, source: 'practice', quiet: x }))];
    return { title: 'Tactic or no tactic?', items: items.map((i) => ({ i, k: Math.random() })).sort((a, b) => a.k - b.k).map((x) => x.i) };
  }
  if (mode === 'blunder') return { title: 'Blunder check', items: pickPuzzles({ n, rating, seen, needPre: true }).map((p) => P(p, { kind: 'blunder', concept: 'awareness.blunder-check', key: `bl-${p.id}` })) };
  if (mode === 'visualise') return { title: 'Visualisation', items: pickPuzzles({ n, rating: rating + 150, seen, minMoves: 3 }).map((p) => P(p, { kind: 'visualise', concept: 'calc.visualise', source: 'calc', key: `vis-${p.id}` })) };
  if (mode === 'opening') return { title: 'Opening principles', items: pickQuiet(n, true).map((x) => ({ key: x.id, kind: 'opening', concept: 'opening.development', unfamiliar: true, showTheme: true, source: 'practice', quiet: x })) };
  if (mode === 'review') {
    const due = dueConcepts(s).slice(0, 6);
    const items: Item[] = [];
    const used = new Set<string>();
    for (const d of due) {
      const themes = CONCEPT_THEMES[d.concept] ?? [];
      if (themes.includes('opening-principles')) { for (const x of pickQuiet(1, true, used)) { used.add(x.id); items.push({ key: `${d.concept}-${x.id}`, kind: 'opening', concept: d.concept, unfamiliar: true, showTheme: true, source: 'review', quiet: x }); } continue; }
      if (themes.includes(BLUNDER_CHECK_THEME)) { for (const p of pickPuzzles({ n: 2, rating, seen, needPre: true, exclude: used })) { used.add(p.id); items.push(P(p, { kind: 'blunder', concept: d.concept, source: 'review', key: `${d.concept}-bl-${p.id}` })); } continue; }
      const ps = themes.length ? pickPuzzles({ themes, n: 2, rating, seen, exclude: used }) : [];
      if (ps.length) { for (const p of ps) { used.add(p.id); items.push(P(p, { concept: d.concept, source: 'review', key: `${d.concept}-${p.id}` })); } continue; }
      const lesson = lessonsForConcept(d.concept)[0];
      const rv = lesson?.steps.find((st) => st.kind === 'review') as ReviewStep | undefined;
      const c = CONCEPT_BY_ID[d.concept];
      items.push({ key: `recall-${d.concept}`, kind: 'recall', concept: d.concept, unfamiliar: false, showTheme: true, source: 'review', recall: { title: c?.name ?? d.concept, question: `Explain in your own words: ${c?.name ?? d.concept}. When does it matter, and what do you look for on the board?`, answer: rv?.principle ?? c?.blurb ?? '', points: rv?.points ?? [], lessonId: lesson?.id } });
    }
    return { title: 'Spaced review', items, note: due.length ? undefined : 'Nothing is due for review right now.' };
  }
  if (mode === 'assessment') {
    const a = pickPuzzles({ n: 8, rating, seen }); const used = new Set(a.map((p) => p.id));
    const b = pickPuzzles({ n: 2, rating, seen, needPre: true, exclude: used }); b.forEach((p) => used.add(p.id));
    const c = pickPuzzles({ n: 2, rating: rating + 150, seen, minMoves: 3, exclude: used });
    return { title: 'Stage check', note: 'Answer without hints if you can. This session is weighted more heavily than ordinary practice.', items: [
      ...a.map((p) => P(p, { source: 'assessment' })), ...b.map((p) => P(p, { kind: 'blunder', concept: 'awareness.blunder-check', key: `bl-${p.id}`, source: 'assessment' })),
      ...c.map((p) => P(p, { kind: 'visualise', concept: 'calc.visualise', key: `vis-${p.id}`, source: 'assessment' })) ] };
  }
  return { title: 'Mixed tactics', items: pickPuzzles({ n, rating, seen }).map((p) => P(p)) };
}

function Drill() {
  useTimeLog('practice');
  const [q] = useSearchParams();
  const nav = useNavigate();
  const record = useLearner((s) => s.record);
  const seeItem = useLearner((s) => s.seeItem);
  const evidence = useLearner((s) => s.evidence);
  const [round, setRound] = useState(0);
  // the session is fixed when it starts; results recorded during it must not reshuffle it
  const session = useMemo(() => buildSession(q, useLearner.getState()), [q, round]); // eslint-disable-line react-hooks/exhaustive-deps
  const [idx, setIdx] = useState(0);
  const [results, setResults] = useState<(ItemResult | null)[]>([]);
  const startRef = useRef(Date.now());
  const item = session.items[idx];
  const finished = idx >= session.items.length;

  const onResult = (r: ItemResult) => {
    if (!item || results[idx]) return;
    setResults((rs) => { const c = [...rs]; c[idx] = r; return c; });
    record({ concept: item.concept, source: item.source, ok: r.ok, firstTry: r.firstTry, hints: r.hints, unfamiliar: item.unfamiliar, ms: r.ms, itemId: item.key, difficulty: item.difficulty, category: conceptCategory(item.concept) });
    seeItem(item.puzzle?.id ?? item.quiet?.id ?? item.key, r.ok);
  };
  const next = () => setIdx((i) => i + 1);
  const restart = () => { setIdx(0); setResults([]); setRound((r) => r + 1); startRef.current = Date.now(); };

  if (!session.items.length) {
    return (
      <div className="page"><PageHead eyebrow="Practice Arena" title={session.title} />
        <div className="empty">{session.note ?? 'No positions are available for this selection yet.'}<div style={{ marginTop: 12 }}><Link className="btn" to="/practice">Back to practice</Link></div></div>
      </div>
    );
  }
  if (finished) {
    const done = results.filter(Boolean) as ItemResult[];
    const ok = done.filter((r) => r.ok).length, unaided = done.filter((r) => r.ok && r.firstTry && r.hints === 0).length;
    const concepts = [...new Set(session.items.map((i) => i.concept))];
    return (
      <div className="page" data-testid="drill-summary">
        <PageHead eyebrow="Practice Arena" title={`${session.title}: session complete`} />
        <div className="grid cols-3" style={{ marginBottom: 16 }}>
          <div className="card kpi"><b>{ok}/{done.length}</b><span>solved</span></div>
          <div className="card kpi"><b>{unaided}</b><span>unaided on the first attempt</span></div>
          <div className="card kpi"><b>{Math.max(1, Math.round((Date.now() - startRef.current) / 60000))} min</b><span>time spent</span></div>
        </div>
        <div className="card">
          <h3>What this tells us</h3>
          <p className="muted small">Mastery is judged from unaided answers on unfamiliar positions, repeated after a delay. A single good session moves the estimate, but cannot confirm retention.</p>
          <table className="table"><thead><tr><th>Idea</th><th>Level now</th><th>Why</th></tr></thead><tbody>
            {concepts.map((c) => { const m = conceptMastery(c, evidence); return <tr key={c}><td><b>{conceptName(c)}</b></td><td><span className="chip">{LEVEL_LABEL[m.level]}</span> <span className="tiny muted">{pct(m.score)}</span></td><td className="small muted">{m.why}</td></tr>; })}
          </tbody></table>
          <div className="row" style={{ marginTop: 14 }}>
            <button className="btn primary" onClick={restart}>Another round</button>
            <button className="btn" onClick={() => nav('/practice')}>Back to practice</button>
            <Link className="btn ghost" to="/">Home</Link>
          </div>
        </div>
      </div>
    );
  }
  const common = { onResult, onNext: next };
  return (
    <div className="page page-wide" data-testid="drill">
      <div className="row between" style={{ marginBottom: 12 }}>
        <div className="row"><Link to="/practice" className="btn sm ghost"><Icon name="left" size={14} /> Practice</Link><b>{session.title}</b><span className="muted small">{idx + 1} of {session.items.length}</span></div>
        <div className="session-dots" aria-label="Session progress">{session.items.map((it, i) => { const r = results[i]; return <i key={it.key} className={r ? (r.ok ? (r.firstTry && r.hints === 0 ? 'ok' : 'part') : 'no') : i === idx ? 'cur' : ''} />; })}</div>
      </div>
      {session.note && <div className="note" style={{ marginBottom: 12 }}>{session.note}</div>}
      <div key={`${round}-${item.key}`}>
        {item.kind === 'puzzle' && <PuzzlePlayer puzzle={item.puzzle!} showTheme={item.showTheme} {...common} nextLabel={idx + 1 === session.items.length ? 'Finish' : 'Next position'} />}
        {item.kind === 'detect' && <DetectItem puzzle={item.puzzle} quiet={item.quiet} {...common} />}
        {item.kind === 'blunder' && <BlunderItem puzzle={item.puzzle!} {...common} />}
        {item.kind === 'visualise' && <VisualiseItem puzzle={item.puzzle!} {...common} />}
        {item.kind === 'opening' && <OpeningItem quiet={item.quiet!} {...common} />}
        {item.kind === 'recall' && <RecallItem {...item.recall!} {...common} />}
      </div>
    </div>
  );
}

function Hub() {
  const s = useLearner();
  const due = dueConcepts(s);
  const withMastery = (t: string) => {
    const concept = Object.entries(CONCEPT_THEMES).find(([, ts]) => ts.includes(t))?.[0];
    return { t, concept, m: concept ? conceptMastery(concept, s.evidence) : null };
  };
  const themed = DRILL_THEMES.map(withMastery);
  const advanced = ADVANCED_DRILL_THEMES.map(withMastery);
  const positional = POSITIONAL_DRILL_THEMES.map(withMastery);
  const attempts = s.evidence.filter((e) => e.source === 'practice' || e.source === 'review' || e.source === 'calc');
  const week = attempts.filter((e) => Date.now() - e.t < 7 * 86400000);
  return (
    <div className="page">
      <PageHead eyebrow="Practice Arena" title="Train what you have learned">
        Lessons explain an idea; practice shows whether you can use it. Everything here is recorded as evidence for your mastery profile, with more weight for unaided answers on positions you have not seen.
      </PageHead>
      {due.length > 0 && (
        <div className="card" style={{ marginBottom: 16, borderColor: 'var(--brass)' }}>
          <div className="row between">
            <div><h3 style={{ margin: 0 }}>{due.length} idea{due.length > 1 ? 's are' : ' is'} due for review</h3><p className="muted small" style={{ margin: 0 }}>{due.slice(0, 4).map((d) => d.name).join(' · ')}{due.length > 4 ? ' …' : ''}</p></div>
            <Link className="btn primary" to="/practice/drill?mode=review" data-testid="start-review">Start review</Link>
          </div>
        </div>
      )}
      <div className="grid cols-3" style={{ marginBottom: 22 }}>
        {MODES.map((m) => (
          <Link key={m.id} to={m.to} className="tile" data-testid={`mode-${m.id}`}>
            <div className="row between"><span className="chip accent"><Icon name={m.icon} size={14} /> {m.count()} positions</span></div>
            <h3>{m.title}</h3><p>{m.text}</p>
          </Link>
        ))}
        <div className="card flat kpi" style={{ justifyContent: 'center' }}><b>{week.length}</b><span>practice answers in the last 7 days{week.length ? `, ${pct(week.filter((e) => e.ok).length / week.length)} correct` : ''}</span></div>
      </div>
      <h2>Pattern drills</h2>
      <p className="muted">One motif at a time, to build recognition. Because you know the theme in advance, these count for less than mixed practice.</p>
      <div className="grid cols-4" style={{ marginBottom: 22 }}>
        {themed.map(({ t, concept, m }) => (
          <Link key={t} to={`/practice/drill?themes=${t}${concept ? `&concept=${concept}` : ''}&n=8`} className="tile" data-testid={`theme-${t}`}>
            <h3>{themeLabel(t)}</h3>
            <p>{THEME_COUNTS[t]} positions</p>
            {m && <span className={`chip ${m.level === 'mastered' || m.level === 'proficient' ? 'good' : m.level === 'unseen' ? '' : 'key'}`}>{LEVEL_LABEL[m.level]}</span>}
          </Link>
        ))}
      </div>
      {advanced.length > 0 && (<>
        <h2>Combination patterns</h2>
        <p className="muted">The ideas from the tactical development module of the 1200–1400 stage. These are harder: most start with a sacrifice or a quiet move.</p>
        <div className="grid cols-4" style={{ marginBottom: 22 }} data-testid="advanced-themes">
          {advanced.map(({ t, concept, m }) => (
            <Link key={t} to={`/practice/drill?themes=${t}${concept ? `&concept=${concept}` : ''}&n=8`} className="tile" data-testid={`theme-${t}`}>
              <h3>{themeLabel(t)}</h3>
              <p>{THEME_COUNTS[t]} positions</p>
              {m && <span className={`chip ${m.level === 'mastered' || m.level === 'proficient' ? 'good' : m.level === 'unseen' ? '' : 'key'}`}>{LEVEL_LABEL[m.level]}</span>}
            </Link>
          ))}
        </div>
      </>)}
      {positional.length > 0 && (<>
        <h2>Positional play</h2>
        <p className="muted">The ideas from the positional foundations module of the 1200–1400 stage. In each position one quiet move, neither a capture nor a check, is clearly the best according to the engine, and the theme tells you what kind of move it is.</p>
        <div className="grid cols-4" style={{ marginBottom: 22 }} data-testid="positional-themes">
          {positional.map(({ t, concept, m }) => (
            <Link key={t} to={`/practice/drill?themes=${t}${concept ? `&concept=${concept}` : ''}&n=8`} className="tile" data-testid={`theme-${t}`}>
              <h3>{themeLabel(t)}</h3>
              <p>{THEME_COUNTS[t]} positions</p>
              {m && <span className={`chip ${m.level === 'mastered' || m.level === 'proficient' ? 'good' : m.level === 'unseen' ? '' : 'key'}`}>{LEVEL_LABEL[m.level]}</span>}
            </Link>
          ))}
        </div>
      </>)}
      <div className="note">
        <b>About these positions.</b> {PRACTICE_META.note} The bank holds {PUZZLES.length} tactical, {POSITIONAL.length} positional and {QUIET.length} quiet positions, generated {new Date(PRACTICE_META.generatedAt).toLocaleDateString()} with {PRACTICE_META.engine}.
        Hand-explained examples live in the <Link to="/lessons">lessons</Link>; {LESSONS.length} are available now.
      </div>
    </div>
  );
}

export function PracticePage() {
  return <Routes><Route path="drill" element={<Drill />} /><Route path="*" element={<Hub />} /></Routes>;
}

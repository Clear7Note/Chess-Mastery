import { useState } from 'react';
import { Link } from 'react-router-dom';
import validation from '../../content/data/validation.json';
import { BANDS, LESSONS, conceptName, modulesInBand } from '../../content/index';
import { LEVEL_LABEL, conceptMastery } from '../../learning/mastery';
import { useLearner } from '../../learning/store';
import { PageHead, Seg } from '../../ui/kit';

const V = validation as { generatedAt: string; engine: string | null; depth: number | null; lessons: Record<string, { errors: number; warnings: number; checks: number }> };

export function LessonsPage() {
  const s = useLearner();
  const [filter, setFilter] = useState<'all' | 'todo' | 'done'>('all');
  const [q, setQ] = useState('');
  const match = (id: string, title: string, concepts: string[]) => {
    const p = s.lessons[id];
    if (filter === 'todo' && p?.done) return false;
    if (filter === 'done' && !p?.done) return false;
    const needle = q.trim().toLowerCase();
    return !needle || title.toLowerCase().includes(needle) || concepts.some((c) => conceptName(c).toLowerCase().includes(needle));
  };
  const checks = Object.values(V.lessons).reduce((n, l) => n + l.checks, 0);
  return (
    <div className="page" data-testid="lessons">
      <PageHead eyebrow="Lessons" title="All lessons" actions={<><input className="input" style={{ width: 220 }} placeholder="Search lessons or ideas" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search lessons" /><Seg value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All' }, { value: 'todo', label: 'To do' }, { value: 'done', label: 'Finished' }]} label="Filter" /></>}>
        Each lesson follows the same arc: see the idea, find it yourself, be corrected, explain it, then meet it in a fresh position.
      </PageHead>
      <div className="note" style={{ marginBottom: 18 }}>
        <b>How these lessons were made.</b> Written by AI. Every position, move and line is checked for legality, and every claim about a move's quality is compared with Stockfish
        {V.depth ? ` (${checks} engine checks at depth ${V.depth}, last run ${new Date(V.generatedAt).toLocaleDateString()})` : ''}. They have not yet been reviewed by a human coach, so treat the explanations as carefully checked study notes rather than a published book.
      </div>
      {BANDS.filter((b) => b.status !== 'outlined').map((b) => (
        <div key={b.id} data-testid={`lessons-band-${b.id}`}>
          <h2>Stage {b.id} · {b.range}</h2>
          {b.status === 'partial' && <p className="muted small">This stage is partly written. Only the modules shown here have lessons; the rest of the stage is outlined on the <Link to="/path">learning path</Link>.</p>}
          {modulesInBand(b.id).map((m) => {
            const ls = LESSONS.filter((l) => l.module === m.id && match(l.id, l.title, l.concepts));
            const pending = m.chapters.filter((c) => c.lessonId && !LESSONS.some((l) => l.id === c.lessonId)).length;
            if (!m.chapters.some((c) => c.lessonId)) return null;
            if (!ls.length && (q || filter !== 'all')) return null;
            return (
              <div key={m.id} style={{ marginBottom: 20 }}>
                <h3 style={{ marginBottom: 2 }}>{m.order}. {m.title}</h3>
                <p className="muted small">{m.goal}</p>
                <div className="grid cols-2">
                  {ls.map((l) => {
                    const p = s.lessons[l.id];
                    const v = V.lessons[l.id];
                    return (
                      <Link key={l.id} to={`/lesson/${l.id}`} className="tile" data-testid={`lesson-${l.id}`}>
                        <div className="row between"><span className="tiny muted">{l.minutes} min · {l.steps.length} steps</span>{p?.done ? <span className="chip good">Finished</span> : (p?.step ?? 0) > 0 ? <span className="chip key">In progress</span> : <span className="chip">Not started</span>}</div>
                        <h3>{l.title}</h3>
                        <p>{l.summary}</p>
                        <div className="row" style={{ gap: 6 }}>{l.concepts.slice(0, 3).map((c) => { const mlevel = conceptMastery(c, s.evidence).level; return <span key={c} className={`chip ${mlevel === 'mastered' || mlevel === 'proficient' ? 'good' : mlevel === 'developing' ? 'key' : ''}`} title={LEVEL_LABEL[mlevel]}>{conceptName(c)}</span>; })}</div>
                        {v && <span className="tiny faint">{v.errors === 0 ? `Engine-checked: ${v.checks} claims` : 'Validation reported problems'}</span>}
                      </Link>
                    );
                  })}
                </div>
                {pending > 0 && filter === 'all' && !q && <p className="small muted" style={{ marginTop: 8 }}>{pending} more chapter{pending > 1 ? 's' : ''} in this module {pending > 1 ? 'are' : 'is'} being written.</p>}
              </div>
            );
          })}
        </div>
      ))}
      {(() => {
        const o = BANDS.filter((b) => b.status === 'outlined');
        return o.length
          ? <p className="muted small">Stages {o[0].id} to {o[o.length - 1].id} are outlined on the <Link to="/path">learning path</Link>. Their lessons are not written yet.</p>
          : <p className="muted small" data-testid="lessons-all-written">All {BANDS.length} stages are written. The <Link to="/path">learning path</Link> shows them in order, with what each stage asks of you before the next.</p>;
      })()}
    </div>
  );
}

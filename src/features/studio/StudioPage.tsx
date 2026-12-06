import { useMemo, useState } from 'react';
import validation from '../../content/data/validation.json';
import { compileLesson } from '../../content/compile';
import { LESSONS } from '../../content/index';
import { STEP_LABEL, type Lesson } from '../../content/schema';
import { PageHead } from '../../ui/kit';
import { LessonPlayer } from '../lesson/LessonPlayer';

const V = validation as { generatedAt: string; depth: number | null; lessons: Record<string, { errors: number; warnings: number; checks: number }> };

export function StudioPage() {
  const [text, setText] = useState('');
  const [preview, setPreview] = useState<Lesson | null>(null);
  const parsed = useMemo(() => {
    if (!text.trim()) return null;
    try {
      const l = JSON.parse(text) as Lesson;
      if (!l || typeof l !== 'object' || !Array.isArray(l.steps) || !l.id) return { error: 'The JSON must be a lesson object with an "id" and a "steps" array.' };
      return { lesson: l, result: compileLesson(l) };
    } catch (e) { return { error: `Not valid JSON: ${(e as Error).message}` }; }
  }, [text]);
  if (preview) {
    return (
      <div>
        <div className="row" style={{ padding: '10px 18px', borderBottom: '1px solid var(--line)' }}><span className="chip plan">Preview · nothing is saved to your progress</span><button className="btn sm" onClick={() => setPreview(null)}>Back to the studio</button></div>
        <LessonPlayer lesson={preview} preview />
      </div>
    );
  }
  return (
    <div className="page" data-testid="studio">
      <PageHead eyebrow="Content studio" title="Check and preview lesson content">
        Lessons are plain data in a versioned schema (v1). Paste a lesson here to check it against the rules of chess and step through it exactly as a learner would. Engine checks of move quality run from the command line with <code>npm run validate:content</code>.
      </PageHead>
      <div className="grid cols-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <h3>Lesson JSON</h3>
          <div className="row" style={{ marginBottom: 8 }}>
            <select className="select" style={{ maxWidth: 340 }} value="" onChange={(e) => { const l = LESSONS.find((x) => x.id === e.target.value); if (l) setText(JSON.stringify(l, null, 2)); }} aria-label="Load an existing lesson">
              <option value="">Load an existing lesson as a starting point…</option>{LESSONS.map((l) => <option key={l.id} value={l.id}>{l.id}: {l.title}</option>)}
            </select>
            <button className="btn sm ghost" onClick={() => setText('')}>Clear</button>
          </div>
          <textarea className="textarea" style={{ minHeight: 420, fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} data-testid="studio-text" placeholder='{ "schema": 1, "id": "my-lesson", "steps": [ … ] }' />
        </div>
        <div className="stack">
          <div className="card" data-testid="studio-result">
            <h3>Rules check</h3>
            {!parsed && <p className="muted small">Paste or load a lesson to check it.</p>}
            {parsed && 'error' in parsed && <div className="feedback no">{parsed.error}</div>}
            {parsed && 'result' in parsed && parsed.result && (
              <>
                <p><span className={`chip ${parsed.result.errors.length ? 'danger' : 'good'}`}>{parsed.result.errors.length ? `${parsed.result.errors.length} errors` : 'No rule errors'}</span> <span className="chip">{parsed.result.warnings.length} warnings</span> <span className="chip">{parsed.result.steps.length} steps</span></p>
                {parsed.result.errors.length > 0 && <ul className="bullets small">{parsed.result.errors.map((e, i) => <li key={i} style={{ color: 'var(--tone-danger)' }}>{e}</li>)}</ul>}
                {parsed.result.warnings.length > 0 && <ul className="bullets small muted">{parsed.result.warnings.map((e, i) => <li key={i}>{e}</li>)}</ul>}
                <ol className="small" style={{ paddingLeft: '1.4em' }}>{parsed.result.steps.map((cs) => <li key={cs.index}><b>{STEP_LABEL[cs.step.kind]}</b>{cs.step.title ? `: ${cs.step.title}` : ''} <span className="faint">{cs.main ? `· ${cs.main.san}` : ''}</span></li>)}</ol>
                <button className="btn primary" disabled={parsed.result.errors.length > 0} onClick={() => setPreview(parsed.lesson!)} data-testid="studio-preview">Preview as a learner</button>
                {parsed.result.errors.length > 0 && <p className="small muted">Fix the errors to preview. A lesson with an illegal move is never shown to learners.</p>}
              </>
            )}
          </div>
          <div className="card flat">
            <h3>Published lessons</h3>
            <p className="small muted">Last full validation: {V.depth ? `${new Date(V.generatedAt).toLocaleString()} at engine depth ${V.depth}` : 'rules only'}.</p>
            <table className="table"><thead><tr><th>Lesson</th><th>Engine checks</th><th>Result</th></tr></thead><tbody>
              {LESSONS.map((l) => { const v = V.lessons[l.id]; return <tr key={l.id}><td>{l.id}</td><td>{v?.checks ?? 'not run'}</td><td>{v ? (v.errors ? <span className="chip danger">{v.errors} errors</span> : <span className="chip good">passed{v.warnings ? `, ${v.warnings} notes` : ''}</span>) : <span className="chip">not validated</span>}</td></tr>; })}
            </tbody></table>
            <p className="small muted">Authoring guide: <code>docs/CONTENT-GUIDE.md</code>. Step kinds: {Object.values(STEP_LABEL).join(', ')}.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnnBoard } from '../../board/AnnBoard';
import { validatePosition } from '../../chess/core';
import { useLearner, type NotebookEntry } from '../../learning/store';
import { Icon, Modal, PageHead, fmtDate } from '../../ui/kit';

const SECTIONS: { id: NotebookEntry['section']; label: string; hint: string }[] = [
  { id: 'positions', label: 'Positions', hint: 'Positions worth remembering.' },
  { id: 'observations', label: 'Observations', hint: 'Things you noticed about how you play.' },
  { id: 'mistakes', label: 'My mistakes', hint: 'Errors from your own games, in your own words.' },
  { id: 'tactics', label: 'Tactics', hint: 'Patterns saved from practice.' },
  { id: 'openings', label: 'Openings', hint: 'Ideas and plans, not move lists.' },
  { id: 'endgames', label: 'Endgames', hint: 'Positions and rules of thumb.' },
  { id: 'questions', label: 'Open questions', hint: 'Things you do not understand yet.' },
  { id: 'coach', label: 'Coach answers', hint: 'Saved explanations.' },
  { id: 'framework', label: 'My thinking rules', hint: 'Your personal checklist, revised as you learn.' },
];

function Editor({ entry, section, onClose }: { entry?: NotebookEntry; section: NotebookEntry['section']; onClose: () => void }) {
  const addNote = useLearner((s) => s.addNote);
  const updateNote = useLearner((s) => s.updateNote);
  const [f, setF] = useState({ title: entry?.title ?? '', note: entry?.note ?? '', fen: entry?.fen ?? '', tags: (entry?.tags ?? []).join(', '), section: entry?.section ?? section });
  const fenOk = !f.fen.trim() || validatePosition(f.fen.trim()).ok;
  const save = () => {
    const data = { title: f.title.trim() || 'Untitled note', note: f.note, fen: f.fen.trim() || undefined, tags: f.tags.split(',').map((t) => t.trim()).filter(Boolean), section: f.section };
    if (entry) updateNote(entry.id, data); else addNote({ ...data, source: 'manual' });
    onClose();
  };
  return (
    <Modal title={entry ? 'Edit note' : 'New note'} onClose={onClose}>
      <div className="stack">
        <label className="field">Title<input className="input" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} data-testid="note-title" autoFocus /></label>
        <label className="field">Section<select className="select" value={f.section} onChange={(e) => setF({ ...f, section: e.target.value as NotebookEntry['section'] })}>{SECTIONS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
        <label className="field">Note<textarea className="textarea" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} data-testid="note-text" placeholder="Write it in your own words. What would you tell yourself before the next game?" /></label>
        <label className="field">Position (FEN, optional)<input className="input" value={f.fen} onChange={(e) => setF({ ...f, fen: e.target.value })} placeholder="Paste a FEN to attach a board" /></label>
        {!fenOk && <p className="small" style={{ color: 'var(--tone-danger)', margin: 0 }}>That FEN is not a legal position.</p>}
        {f.fen.trim() && fenOk && <div className="board-box board-sm"><AnnBoard fen={f.fen.trim()} /></div>}
        <label className="field">Tags (comma separated)<input className="input" value={f.tags} onChange={(e) => setF({ ...f, tags: e.target.value })} /></label>
        <div className="row"><button className="btn primary" onClick={save} disabled={!fenOk} data-testid="note-save">Save</button><button className="btn ghost" onClick={onClose}>Cancel</button></div>
      </div>
    </Modal>
  );
}

export function NotebookPage() {
  const notes = useLearner((s) => s.notebook);
  const removeNote = useLearner((s) => s.removeNote);
  const [section, setSection] = useState<NotebookEntry['section'] | 'all'>('all');
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState<NotebookEntry | 'new' | null>(null);
  const list = useMemo(() => notes.filter((n) => (section === 'all' || n.section === section) && (!q.trim() || `${n.title} ${n.note} ${n.tags.join(' ')}`.toLowerCase().includes(q.trim().toLowerCase()))).sort((a, b) => b.t - a.t), [notes, section, q]);
  const exportMd = () => {
    const md = SECTIONS.map((s) => { const ns = notes.filter((n) => n.section === s.id); return ns.length ? `## ${s.label}\n\n${ns.map((n) => `### ${n.title}\n${new Date(n.t).toLocaleDateString()}${n.tags.length ? ` · ${n.tags.join(', ')}` : ''}\n\n${n.note}\n${n.fen ? `\nFEN: \`${n.fen}\`\n` : ''}${n.line ? `Line: ${n.line}\n` : ''}`).join('\n')}` : ''; }).filter(Boolean).join('\n\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([`# My chess notebook\n\n${md}\n`], { type: 'text/markdown' })); a.download = 'chess-notebook.md'; a.click(); URL.revokeObjectURL(a.href);
  };
  const cur = SECTIONS.find((s) => s.id === section);
  return (
    <div className="page" data-testid="notebook">
      <PageHead eyebrow="Personal chess notebook" title="Your own words, your own positions" actions={<><button className="btn" onClick={exportMd} disabled={!notes.length}><Icon name="save" size={16} /> Export</button><button className="btn primary" onClick={() => setEdit('new')} data-testid="note-new"><Icon name="plus" size={16} /> New note</button></>}>
        Writing an idea down in your own words is part of learning it. Lessons, practice and game review can all save positions here.
      </PageHead>
      <div className="tabs">
        <button className={section === 'all' ? 'active' : ''} onClick={() => setSection('all')}>All ({notes.length})</button>
        {SECTIONS.map((s) => <button key={s.id} className={section === s.id ? 'active' : ''} onClick={() => setSection(s.id)}>{s.label} ({notes.filter((n) => n.section === s.id).length})</button>)}
      </div>
      <div className="row" style={{ marginBottom: 14 }}><input className="input" style={{ maxWidth: 320 }} placeholder="Search notes" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search notes" />{cur && <span className="muted small">{cur.hint}</span>}</div>
      {list.length === 0 && <div className="empty">{notes.length ? 'No notes match.' : 'Your notebook is empty. Save a position from a lesson or a practice puzzle, or write your first note.'}</div>}
      <div className="grid cols-2">
        {list.map((n) => (
          <div key={n.id} className="card" data-testid="note-card">
            <div className="row" style={{ alignItems: 'flex-start', flexWrap: 'nowrap', gap: 14 }}>
              {n.fen && <div style={{ width: 150, flex: 'none' }}><AnnBoard fen={n.fen} ann={n.ann} showCoords={false} /></div>}
              <div style={{ minWidth: 0, flex: 1 }}>
                <div className="row between" style={{ flexWrap: 'nowrap' }}><span className="chip">{SECTIONS.find((s) => s.id === n.section)?.label}</span><span className="tiny muted">{fmtDate(n.t)}</span></div>
                <h3 style={{ margin: '6px 0 4px' }}>{n.title}</h3>
                <p className="small" style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{n.note}</p>
                {n.line && <p className="small muted" style={{ margin: '4px 0 0' }}>Line: {n.line}</p>}
                <div className="row" style={{ marginTop: 8, gap: 6 }}>
                  {n.tags.map((t) => <span key={t} className="chip">{t}</span>)}
                  <span style={{ flex: 1 }} />
                  {n.fen && <Link className="btn sm" to={`/analysis?fen=${encodeURIComponent(n.fen)}`}>Analyse</Link>}
                  <button className="btn sm" onClick={() => setEdit(n)}>Edit</button>
                  <button className="btn sm ghost icon-only" aria-label="Delete note" onClick={() => { if (window.confirm('Delete this note?')) removeNote(n.id); }}><Icon name="trash" size={14} /></button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
      {edit && <Editor entry={edit === 'new' ? undefined : edit} section={section === 'all' ? 'observations' : section} onClose={() => setEdit(null)} />}
    </div>
  );
}

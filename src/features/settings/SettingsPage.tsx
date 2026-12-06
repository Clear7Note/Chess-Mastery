import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { restartEngine, useEngineStatus } from '../../engine/browser';
import { exportState, useLearner } from '../../learning/store';
import { PageHead, Seg } from '../../ui/kit';

export function SettingsPage() {
  const s = useLearner();
  const engine = useEngineStatus((e) => e.status);
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [confirm, setConfirm] = useState('');
  const set = s.setSettings;
  const download = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([exportState()], { type: 'application/json' })); a.download = `chess-mastery-progress-${new Date().toISOString().slice(0, 10)}.json`; a.click(); URL.revokeObjectURL(a.href); };
  const onFile = async (f: File | undefined) => { if (!f) return; const ok = s.importState(await f.text()); setMsg(ok ? 'Progress imported.' : 'That file is not a Chess Mastery export.'); };
  const Row = ({ title, text, children }: { title: string; text: string; children: React.ReactNode }) => (
    <div className="row between" style={{ padding: '12px 0', borderBottom: '1px solid var(--line)', alignItems: 'flex-start', flexWrap: 'wrap' }}><div style={{ maxWidth: '60ch' }}><b>{title}</b><br /><span className="small muted">{text}</span></div><div>{children}</div></div>
  );
  return (
    <div className="page" style={{ maxWidth: 860 }} data-testid="settings">
      <PageHead eyebrow="Settings" title="Make it yours" />
      <div className="card">
        <h3>Learning</h3>
        <Row title="Explanation depth" text="How much each move explanation opens by default. You can always expand further inside a lesson.">
          <Seg value={s.settings.depth} onChange={(v) => set({ depth: v })} options={[{ value: 'quick', label: 'Quick' }, { value: 'full', label: 'Full' }, { value: 'deep', label: 'Deep' }]} label="Explanation depth" /></Row>
        <Row title="Teaching highlights" text="Arrows and coloured squares that follow the text. Transfer exercises always hide them.">
          <Seg value={s.settings.overlays ? 'on' : 'off'} onChange={(v) => set({ overlays: v === 'on' })} options={[{ value: 'on', label: 'On' }, { value: 'off', label: 'Off' }]} label="Highlights" /></Row>
        <Row title="Engine checks in lessons and practice" text="When you play a move the lesson did not anticipate, Stockfish checks it instead of calling it wrong. Runs in your browser; nothing is sent anywhere.">
          <Seg value={s.settings.engineInLessons ? 'on' : 'off'} onChange={(v) => set({ engineInLessons: v === 'on' })} options={[{ value: 'on', label: 'On' }, { value: 'off', label: 'Off' }]} label="Engine checks" /></Row>
        <Row title="Coaching while you play" text="How much help Play and Learn gives during a game.">
          <Seg value={s.settings.coaching} onChange={(v) => set({ coaching: v })} options={[{ value: 'full', label: 'Guided' }, { value: 'minimal', label: 'Light' }, { value: 'independent', label: 'None' }]} label="Coaching" /></Row>
        <Row title="Daily session length" text="Used to size the plan on your home page.">
          <select className="select" value={s.settings.sessionMinutes} onChange={(e) => set({ sessionMinutes: parseInt(e.target.value, 10) })} aria-label="Session minutes">{[10, 20, 30, 45, 60, 90].map((m) => <option key={m} value={m}>{m} minutes</option>)}</select></Row>
        <h3 style={{ marginTop: 18 }}>Display</h3>
        <Row title="Theme" text="Light, dark, or follow your device.">
          <Seg value={s.settings.theme} onChange={(v) => set({ theme: v })} options={[{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }, { value: 'system', label: 'Auto' }]} label="Theme" /></Row>
        <Row title="Board coordinates" text="File letters and rank numbers on the board edge.">
          <Seg value={s.settings.coords ? 'on' : 'off'} onChange={(v) => set({ coords: v === 'on' })} options={[{ value: 'on', label: 'Show' }, { value: 'off', label: 'Hide' }]} label="Coordinates" /></Row>
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <h3>Profile</h3>
        <div className="grid cols-2">
          <label className="field">Name<input className="input" value={s.profile.name} onChange={(e) => s.setProfile({ name: e.target.value })} /></label>
          <label className="field">Rating (your own estimate)<input className="input" inputMode="numeric" value={s.profile.rating ?? ''} onChange={(e) => { const v = parseInt(e.target.value.replace(/\D/g, ''), 10); s.setProfile({ rating: Number.isFinite(v) ? Math.min(3200, v) : null }); }} /></label>
        </div>
        <p className="small muted" style={{ marginBottom: 0 }}>Retake the <Link to="/welcome?step=diagnostic">starting assessment</Link> at any time.</p>
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <h3>Your data</h3>
        <p className="small muted">Progress is stored in this browser only (local storage). There are no accounts and no server copy, so export a backup before clearing browser data or moving to another device.</p>
        <div className="row"><button className="btn" onClick={download} data-testid="export">Export progress</button><button className="btn" onClick={() => file.current?.click()}>Import progress</button><input ref={file} type="file" accept="application/json" hidden onChange={(e) => onFile(e.target.files?.[0])} /></div>
        {msg && <p className="small" role="status">{msg}</p>}
        <hr className="divider" />
        <b>Reset everything</b><p className="small muted">Deletes progress, notes and saved games in this browser. Type RESET to confirm.</p>
        <div className="row"><input className="input" style={{ width: 140 }} value={confirm} onChange={(e) => setConfirm(e.target.value)} aria-label="Type RESET" /><button className="btn" disabled={confirm !== 'RESET'} onClick={() => { s.reset(); setConfirm(''); setMsg('All local data was deleted.'); }}>Delete my data</button></div>
      </div>
      <div className="card" style={{ marginTop: 16 }}>
        <h3>Engine and credits</h3>
        <p className="small"><span className={`status-dot ${engine}`} /> Stockfish (WebAssembly, runs in your browser): {engine}. <button className="linklike" onClick={() => restartEngine()}>Restart engine</button></p>
        <ul className="bullets small muted">
          <li>Chess engine: Stockfish, GPL-3.0, via the <code>stockfish</code> npm package.</li>
          <li>Rules and move generation: chess.js, BSD-2-Clause.</li>
          <li>Piece images: the “cburnett” set by Colin M.L. Burnett, GPLv2+, as distributed with Lichess.</li>
          <li>Lessons: written by AI, checked by chess.js and Stockfish, not yet reviewed by a human coach.</li>
        </ul>
      </div>
    </div>
  );
}

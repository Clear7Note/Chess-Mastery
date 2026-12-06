import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnnBoard } from '../../board/AnnBoard';
import { START_FEN, validatePosition } from '../../chess/core';
import { useLearner } from '../../learning/store';
import { useTimeLog } from '../../learning/useTimeLog';
import { PageHead, fmtDate } from '../../ui/kit';
import { ExplorePanel, useExplorer } from '../explore/Explore';
import { checkCoach, useCoachHealth } from './api';
import { CoachDock } from './CoachDock';

export function CoachPage() {
  useTimeLog('coach');
  const [q] = useSearchParams();
  const { health, checked, offline } = useCoachHealth();
  const log = useLearner((s) => s.coachLog);
  const engineOn = useLearner((s) => s.settings.engineInLessons);
  const [fen, setFen] = useState(q.get('fen') && validatePosition(q.get('fen')!).ok ? q.get('fen')! : START_FEN);
  const [input, setInput] = useState(fen);
  const [verify, setVerify] = useState<{ ok: boolean; message: string } | null>(null);
  const [testing, setTesting] = useState(false);
  const ex = useExplorer();
  useEffect(() => { void checkCoach(true); }, []);
  const v = validatePosition(input.trim());
  const configured = !!health?.tutor.configured;
  const test = async () => {
    setTesting(true); setVerify(null);
    try { const r = await fetch('/api/health?verify=1'); const d = await r.json(); setVerify(d.verify ?? { ok: false, message: 'No answer from the server.' }); }
    catch { setVerify({ ok: false, message: 'The API server could not be reached.' }); }
    setTesting(false);
  };
  return (
    <div className="page page-wide" data-testid="coach-page">
      <PageHead eyebrow="AI coach" title="A coach that asks before it tells">
        The coach is Claude, called from this app's own server. It is given facts computed from the board and can check lines with the rules and with Stockfish before it speaks. Every line it shows you is re-checked for legality before it reaches the screen.
      </PageHead>
      <div className="card" style={{ marginBottom: 16 }} data-testid="coach-status">
        <div className="row between">
          <div><span className={`status-dot ${configured ? 'ready' : checked ? 'failed' : 'loading'}`} /> <b>{configured ? `Connected: ${health!.tutor.model}` : offline ? 'The API server is not running' : checked ? 'Not configured' : 'Checking…'}</b>
            {!configured && checked && !offline && <span className="muted small"> · {health?.tutor.reason}</span>}</div>
          <div className="row"><button className="btn sm" onClick={() => checkCoach(true)}>Check again</button>{configured && <button className="btn sm" onClick={test} disabled={testing}>{testing ? 'Testing…' : 'Test the connection'}</button>}</div>
        </div>
        {verify && <p className="small" role="status" style={{ marginBottom: 0 }}><span className={`chip ${verify.ok ? 'good' : 'danger'}`}>{verify.ok ? 'works' : 'failed'}</span> {verify.message}</p>}
        {!configured && (
          <div className="stack" style={{ marginTop: 12 }}>
            <div className="note"><b>Nothing here is simulated.</b> Until credentials are set up, the coach panel shows only the lesson's own hints and facts computed from the rules, and says so. The rest of the app, including lessons, practice and engine analysis, works without it.</div>
            <h3 style={{ marginBottom: 0 }}>Setting it up</h3>
            <ol className="bullets small">
              <li>Run the app with its server: <code>npm run dev</code> while developing, or <code>npm run build</code> and <code>npm start</code>.</li>
              <li>Give the server Claude API credentials, either way:
                <ul className="bullets">
                  <li>sign in from a terminal with <code>ant auth login</code> (browser sign-in to a Claude Console account, no key to manage), or</li>
                  <li>copy <code>.env.example</code> to <code>.env</code> and set <code>ANTHROPIC_API_KEY</code>.</li>
                </ul></li>
              <li>Restart the server and press “Check again”.</li>
            </ol>
            <p className="small muted" style={{ margin: 0 }}>The key stays on the server and is never sent to the browser. API usage is billed to your own Claude Console account. The model, reasoning effort and a per-user rate limit are configurable in <code>.env</code>; see <code>docs/AI-COACH.md</code>.</p>
          </div>
        )}
      </div>
      <div className="trainer">
        <div className="trainer-board">
          <div className="board-box"><AnnBoard fen={ex.active && ex.fen ? ex.fen : fen} orientation={fen.split(' ')[1] === 'b' ? 'b' : 'w'} interactive onMove={(m) => { if (ex.active) ex.play(m); else ex.start(fen, m); }} lastMove={ex.active ? (ex.lastMove as never) : null} allowDraw ariaLabel="Coach board" /></div>
          <div className="row" style={{ marginTop: 10 }}>
            <input className="input" style={{ flex: 1, minWidth: 200 }} value={input} onChange={(e) => setInput(e.target.value)} aria-label="Position as FEN" placeholder="Paste a FEN" />
            <button className="btn" disabled={!v.ok} onClick={() => { ex.exit(); setFen(input.trim()); }}>Set position</button>
            <button className="btn ghost" onClick={() => { ex.exit(); setFen(START_FEN); setInput(START_FEN); }}>Start position</button>
          </div>
          {!v.ok && input.trim() && <p className="small" style={{ color: 'var(--tone-danger)' }}>Not a legal position: {v.error}</p>}
        </div>
        <div className="trainer-side">
          {ex.active && <ExplorePanel ex={ex} engine={engineOn} onExit={ex.exit} exitLabel="Back to the position" />}
          <CoachDock fen={ex.active && ex.fen ? ex.fen : fen} startOpen onPlayLine={(f, moves) => ex.startLine(f, moves)} />
          {log.length > 0 && (
            <div className="card flat"><h3>Earlier answers</h3>
              <div className="stack" style={{ gap: 8, maxHeight: 320, overflow: 'auto' }}>{[...log].reverse().slice(0, 12).map((l, i) => (
                <details key={i} className="small"><summary><b>{l.q.slice(0, 90)}</b> <span className="muted">· {fmtDate(l.t)}</span></summary><p style={{ whiteSpace: 'pre-wrap' }}>{l.a}</p><button className="linklike" onClick={() => { ex.exit(); setFen(l.fen); setInput(l.fen); }}>Show that position</button></details>))}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { PIECE_NAME, sideName } from '../../chess/core';
import { positionFacts } from '../../chess/insight';
import { useLearner } from '../../learning/store';
import { Icon, Rich } from '../../ui/kit';
import { askCoach, checkCoach, useCoachHealth, type CoachReply } from './api';

interface Turn { role: 'user' | 'assistant'; text: string; reply?: CoachReply; error?: boolean }

/** Rule-based facts about a position. Shown when the AI coach is not configured — clearly labelled, never presented as AI. */
export function FactsCard({ fen }: { fen: string }) {
  const f = useMemo(() => positionFacts(fen), [fen]);
  if (!f) return null;
  const pn = (p: { type: keyof typeof PIECE_NAME; square: string }) => `${PIECE_NAME[p.type]} on ${p.square}`;
  const rows: string[] = [];
  rows.push(`${sideName(f.turn)} to move${f.inCheck ? ' and in check' : ''}. Material: White ${f.material.w}, Black ${f.material.b}.`);
  for (const col of ['w', 'b'] as const) {
    const hang = f.loose[col].filter((l) => l.status !== 'undefended');
    if (hang.length) rows.push(`${sideName(col)} pieces that can be won right now: ${hang.map(pn).join(', ')}.`);
    const undefended = f.loose[col].filter((l) => l.status === 'undefended');
    if (undefended.length) rows.push(`${sideName(col)} pieces nobody defends: ${undefended.map(pn).join(', ')}.`);
    const t = f.threats[col].slice(0, 2);
    if (t.length) rows.push(`${sideName(col)}'s immediate tactical ideas: ${t.map((x) => x.text).join('; ')}.`);
    if (f.pins[col].length) rows.push(`${sideName(col)} has a piece pinned to the king on ${f.pins[col].map((p) => p.pinned).join(', ')}.`);
  }
  return <ul className="bullets small">{rows.map((r, i) => <li key={i}>{r}</li>)}</ul>;
}

const HINT_ASK = [
  '',
  'Point my attention to an important feature of this position, without naming the idea or any move.',
  'Tell me which concept applies here, without naming a move.',
  'Suggest two or three candidate moves I should compare, without saying which is best.',
  'Show me the strongest continuation and explain it.',
];

export function CoachDock({ fen, lessonTitle, lessonContext, solving = false, seed, onSeedUsed, onPlayLine, startOpen = false, history }: {
  fen: string; lessonTitle?: string; lessonContext?: string; solving?: boolean; seed?: { fen: string; q: string } | null; onSeedUsed?: () => void;
  onPlayLine?: (fen: string, moves: string[]) => void; startOpen?: boolean; history?: string[];
}) {
  const { health, checked, offline } = useCoachHealth();
  const rating = useLearner((s) => s.profile.rating);
  const depth = useLearner((s) => s.settings.depth);
  const logCoach = useLearner((s) => s.logCoach);
  const addNote = useLearner((s) => s.addNote);
  const [open, setOpen] = useState(startOpen);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState(0);
  const endRef = useRef<HTMLDivElement>(null);
  const configured = !!health?.tutor.configured;

  useEffect(() => { checkCoach(); }, []);
  useEffect(() => { if (seed) { setOpen(true); setQ(seed.q); onSeedUsed?.(); } }, [seed]); // eslint-disable-line
  useEffect(() => { endRef.current?.scrollIntoView?.({ block: 'nearest' }); }, [turns.length, busy]);
  useEffect(() => { setHint(0); }, [fen]);

  const send = async (question: string, hintLevel: 0 | 1 | 2 | 3 | 4 = 0) => {
    if (!question.trim() || busy) return;
    const convo = turns.filter((t) => !t.error).slice(-6).map((t) => ({ role: t.role, text: t.text }));
    setTurns((t) => [...t, { role: 'user', text: question }]);
    setQ(''); setBusy(true);
    try {
      const reply = await askCoach({ fen, question, lessonTitle, lessonContext, rating, hintLevel, solving, depth, conversation: convo, history });
      setTurns((t) => [...t, { role: 'assistant', text: reply.reply, reply }]);
      logCoach(fen, question, reply.reply);
    } catch (e) {
      setTurns((t) => [...t, { role: 'assistant', text: (e as Error).message, error: true }]);
    } finally { setBusy(false); }
  };
  const nextHint = () => { const level = Math.min(4, hint + 1) as 1 | 2 | 3 | 4; setHint(level); send(HINT_ASK[level], level); };

  return (
    <div className="card flat" data-testid="coach-dock">
      <button className="row between" style={{ width: '100%', background: 'none', border: 0, cursor: 'pointer', padding: 0 }} onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className="row" style={{ gap: 8 }}><Icon name="chat" /><b>Ask the coach</b>
          {checked && <span className={`chip ${configured ? 'good' : ''}`}>{configured ? 'AI coach connected' : 'AI coach not configured'}</span>}</span>
        <Icon name={open ? 'x' : 'right'} size={14} />
      </button>
      {open && (
        <div className="stack fade-in" style={{ marginTop: 10 }}>
          {!configured && (
            <>
              <div className="note small">
                {offline ? <>The coach service is not running. Start the app with <code>npm run dev</code> or <code>npm start</code> so the API server is available.</>
                  : <>The conversational AI coach needs Anthropic API credentials on the server (see the <Link to="/coach">setup instructions</Link>). No answers are simulated: until it is configured you get the lesson's own hints and the rule-based facts below.</>}
              </div>
              <div><div className="tiny muted" style={{ textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 700 }}>Position facts · computed from the rules, not AI</div><FactsCard fen={fen} /></div>
            </>
          )}
          {configured && (
            <>
              <div className="stack" style={{ maxHeight: 340, overflowY: 'auto', gap: 8 }} aria-live="polite">
                {!turns.length && <p className="small muted" style={{ margin: 0 }}>Ask anything about the position on the board. The coach sees the exact position, checks every line with the rules and the engine, and guides rather than hands over answers while you are solving.</p>}
                {turns.map((t, i) => (
                  <div key={i} className={t.role === 'user' ? 'note control small' : t.error ? 'note danger small' : 'small'}>
                    {t.role === 'user' ? <b>You: </b> : null}<span style={{ whiteSpace: 'pre-wrap' }}><Rich text={t.text} /></span>
                    {t.reply?.variations.filter((v) => v.valid).map((v, k) => (
                      <div key={k} className="alt-row"><button className="btn sm" onClick={() => onPlayLine?.(fen, v.moves)} disabled={!onPlayLine}>Play</button><div><b>{v.label}:</b> <span className="san">{v.moves.join(' ')}</span>{v.evalText ? <span className="muted"> — {v.evalText}</span> : null}</div></div>
                    ))}
                    {t.reply?.question && <p style={{ margin: '6px 0 0' }}><i><Rich text={t.reply.question} /></i></p>}
                    {!!t.reply?.unverified.length && <p className="tiny" style={{ color: 'var(--tone-danger)', margin: '6px 0 0' }}>Caution: these move references could not be verified on this board and may be wrong: {t.reply.unverified.join(', ')}.</p>}
                    {t.reply && <div className="row" style={{ marginTop: 4 }}><button className="linklike tiny" onClick={() => addNote({ section: 'coach', title: lessonTitle ? `Coach — ${lessonTitle}` : 'Coach conversation', note: `Q: ${turns[i - 1]?.text ?? ''}\n\nA: ${t.text}`, fen, tags: [], source: 'coach' })}>Save to notebook</button><span className="tiny faint">AI-generated · {t.reply.model}{t.reply.engineDepth ? ` · engine depth ${t.reply.engineDepth}` : ''}</span></div>}
                  </div>
                ))}
                {busy && <p className="small muted">The coach is thinking — checking lines against the board…</p>}
                <div ref={endRef} />
              </div>
              {solving && <div className="row"><button className="btn sm" onClick={nextHint} disabled={busy || hint >= 4}><Icon name="bulb" size={14} /> Coach hint {Math.min(4, hint + 1)} of 4</button><span className="tiny muted">Each level reveals a little more.</span></div>}
              <form className="row" onSubmit={(e) => { e.preventDefault(); send(q); }}>
                <input className="input" style={{ flex: 1, minWidth: 0 }} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Why can't I…? What does my opponent want?" aria-label="Question for the coach" maxLength={600} />
                <button className="btn primary" disabled={busy || !q.trim()}>Ask</button>
              </form>
            </>
          )}
        </div>
      )}
    </div>
  );
}

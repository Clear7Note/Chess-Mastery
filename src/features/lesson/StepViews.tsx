import { useEffect, useMemo, useRef, useState } from 'react';
import type { BoardMove } from '../../board/Board';
import { Chess, formatLine, normSan, tryChess, tryMove, uciLineToSan, uciOf, type Move, type Square } from '../../chess/core';
import { exchangeOn, material } from '../../chess/insight';
import { getEngine, getOpponentEngine } from '../../engine/browser';
import { judgeMove } from '../../engine/judge';
import { formatScore, scoreFor } from '../../engine/uci';
import type { CalcStep, CandidatesStep, ChoiceStep, DemoStep, MoveStep, PlayStep, ReasonStep, ReviewStep, SequenceStep, SquaresStep } from '../../content/schema';
import { Icon, Rich } from '../../ui/kit';
import { plyLabel, plyLast, plyOf, type ReplayPly } from '../../ui/Replay';
import { checkCoach, gradeExplanation, useCoachHealth, type GradeReply } from '../coach/api';
import { useLearner } from '../../learning/store';
import { Beats, HintBar, MoveExplain, VERDICT, lineTokens, useBeats, type StepProps } from './common';

const sqPair = (m?: Move | null) => (m ? { from: m.from, to: m.to } : null);

/* ------------------------------------------------------------------ explain / observe */
export function NarrativeStep(p: StepProps) {
  const b = useBeats(p.cs.step.beats, p.done);
  useEffect(() => { p.setView({ fen: p.cs.fen, ann: p.overlays ? b.ann : [] }); }, [p.cs.fen, b.active, p.overlays]); // eslint-disable-line
  useEffect(() => {
    p.setMoveHandler(null);
    if (!b.allShown) p.setAdvance({ label: 'Continue', fn: b.next });
    else { p.setAdvance(null); p.complete(); }
  }, [b.allShown, b.shown]); // eslint-disable-line
  return <Beats b={b} />;
}

/* ------------------------------------------------------------------ demonstration */
export function DemoStepView(p: StepProps) {
  const step = p.cs.step as DemoStep;
  const pre = useBeats(step.beats, p.done);
  const [phase, setPhase] = useState<'pre' | 'moved' | 'reply'>(p.done ? (step.reply ? 'reply' : 'moved') : 'pre');
  const after = useBeats(step.after, p.done);
  const rep = useBeats(step.reply?.beats, p.done);
  // stepping back: null follows the step, a number shows that entry of the moves made so far
  const [at, setAt] = useState<number | null>(null);
  const plies = useMemo<ReplayPly[]>(() => {
    const out: ReplayPly[] = [{ fen: p.cs.fen, label: 'Position' }];
    if (phase !== 'pre' && p.cs.main) out.push(plyOf(p.cs.main));
    if (phase === 'reply' && p.cs.reply) out.push(plyOf(p.cs.reply));
    return out;
  }, [phase, p.cs]);
  useEffect(() => { setAt(null); }, [phase]);

  useEffect(() => {
    const live = plies.length - 1;
    const replay = plies.length > 1 ? { plies, index: at ?? live, go: setAt } : null;
    if (at !== null && at < live) { p.setView({ fen: plies[at].fen, lastMove: plyLast(plies[at]), ann: [], replay }); return; }
    if (phase === 'pre') p.setView({ fen: p.cs.fen, ann: p.overlays ? pre.ann : [] });
    else if (phase === 'moved') p.setView({ fen: p.cs.fenAfterMain!, lastMove: sqPair(p.cs.main), ann: p.overlays ? after.ann : [], replay });
    else p.setView({ fen: p.cs.fenEnd, lastMove: sqPair(p.cs.reply), ann: p.overlays ? rep.ann : [], replay });
  }, [phase, at, plies, pre.active, after.active, rep.active, p.overlays]); // eslint-disable-line

  useEffect(() => {
    p.setMoveHandler(null);
    if (phase === 'pre') p.setAdvance(pre.allShown ? { label: `Show the move`, fn: () => setPhase('moved') } : { label: 'Continue', fn: pre.next });
    else if (phase === 'moved') {
      if (!after.allShown) p.setAdvance({ label: 'Continue', fn: after.next });
      else if (step.reply && p.cs.reply) p.setAdvance({ label: "Show the opponent's reply", fn: () => setPhase('reply') });
      else { p.setAdvance(null); p.complete(); }
    } else if (!rep.allShown) p.setAdvance({ label: 'Continue', fn: rep.next });
    else { p.setAdvance(null); p.complete(); }
  }, [phase, pre.allShown, pre.shown, after.allShown, after.shown, rep.allShown, rep.shown]); // eslint-disable-line

  return (
    <div className="stack">
      <Beats b={pre} />
      {phase !== 'pre' && p.cs.main && (
        <>
          <div className="row fade-in"><span className="chip accent">The move</span><span className="san" style={{ fontSize: '1.1rem' }}>{p.cs.main.san}</span></div>
          <Beats b={after} />
          {after.allShown && <MoveExplain move={p.cs.main} fen={p.cs.fen} ex={step.ex} depth={p.depth} onTry={p.exploreLine} />}
        </>
      )}
      {phase === 'reply' && p.cs.reply && (
        <div className="stack fade-in">
          <div className="chip danger" style={{ alignSelf: 'flex-start' }}>Opponent replies {p.cs.reply.san}</div>
          <Beats b={rep} />
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ sequence */
export function SequenceStepView(p: StepProps) {
  const step = p.cs.step as SequenceStep;
  const seq = p.cs.seq ?? [];
  const intro = useBeats(step.beats, true);
  const [i, setI] = useState(p.done ? seq.length : 0); // number of moves played
  const [auto, setAuto] = useState(false);
  useEffect(() => {
    if (i === 0) p.setView({ fen: p.cs.fen, ann: p.overlays ? intro.ann : [] });
    else p.setView({ fen: seq[i - 1].fen, lastMove: sqPair(seq[i - 1].move), ann: p.overlays ? step.moves[i - 1].ann : [] });
  }, [i, intro.active, p.overlays]); // eslint-disable-line
  useEffect(() => {
    p.setMoveHandler(null);
    if (i < seq.length) p.setAdvance({ label: i === 0 ? 'Play the first move' : 'Next move', fn: () => setI((x) => Math.min(seq.length, x + 1)) });
    else { p.setAdvance(null); p.complete(); }
  }, [i]); // eslint-disable-line
  useEffect(() => {
    if (!auto) return;
    if (i >= seq.length) { setAuto(false); return; }
    const t = setTimeout(() => setI((x) => x + 1), 1300);
    return () => clearTimeout(t);
  }, [auto, i, seq.length]);
  return (
    <div className="stack">
      <Beats b={intro} />
      <div className="movelist">
        {seq.map((s, k) => <span key={k} className={`mv${k === i - 1 ? ' cur' : ''}`} onClick={() => setI(k + 1)}>{formatLine(k === 0 ? p.cs.fen : seq[k - 1].fen, [s.move.san])}</span>)}
      </div>
      {i > 0 && step.moves[i - 1].text && <div className="beat active fade-in" key={i}><Rich text={step.moves[i - 1].text!} /></div>}
      <div className="row">
        <button className="btn sm" onClick={() => setI(0)} disabled={i === 0}><Icon name="first" size={14} /> Start</button>
        <button className="btn sm" onClick={() => setI((x) => Math.max(0, x - 1))} disabled={i === 0}><Icon name="left" size={14} /></button>
        <button className="btn sm" onClick={() => setI((x) => Math.min(seq.length, x + 1))} disabled={i >= seq.length}><Icon name="right" size={14} /></button>
        <button className="btn sm" onClick={() => { if (i >= seq.length) setI(0); setAuto((a) => !a); }}><Icon name="play" size={14} /> {auto ? 'Pause' : 'Animate'}</button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ find the move */
type Fb = { type: 'ok' | 'no' | 'alt' | 'info'; title: string; text: string; line?: string[]; pending?: boolean };

export function MoveStepView(p: StepProps) {
  const step = p.cs.step as MoveStep;
  const lead = useBeats(step.beats, p.done);
  const [status, setStatus] = useState<'asking' | 'solved' | 'revealed'>(p.done ? 'solved' : 'asking');
  const [attempts, setAttempts] = useState(0);
  const [hints, setHints] = useState(0);
  const [fb, setFb] = useState<Fb | null>(null);
  const [replyShown, setReplyShown] = useState(p.done && !!p.cs.reply);
  const rep = useBeats(step.reply?.beats, p.done);
  const seqRef = useRef(0);
  const asking = status === 'asking';
  const showAnn = p.overlays && !step.bare;
  // the move the learner made, when it was accepted and is not the lesson's own move: the board goes on from the lesson's move, and the learner's stays in the replay
  const [own, setOwn] = useState<Move | null>(null);
  // stepping back: null follows the step, a number shows that entry of the moves made so far
  const [at, setAt] = useState<number | null>(null);
  const plies = useMemo<ReplayPly[]>(() => {
    const out: ReplayPly[] = [{ fen: p.cs.fen, label: 'Position' }];
    if (asking || !p.cs.main) return out;
    if (own) out.push(plyOf(own, 'You'));
    out.push(plyOf(p.cs.main, own ? 'Lesson' : undefined));
    if (replyShown && p.cs.reply) out.push(plyOf(p.cs.reply));
    return out;
  }, [asking, own, replyShown, p.cs]);
  useEffect(() => { setAt(null); }, [status, replyShown]);

  useEffect(() => {
    if (asking) { p.setView({ fen: p.cs.fen, ann: showAnn ? lead.ann : [] }); return; }
    const live = plies.length - 1;
    const replay = plies.length > 1 ? { plies, index: at ?? live, go: setAt, hint: 'Step back to see the position before the move. A move you make on the board from any of these positions opens a side line.' } : null;
    if (at !== null && at < live) p.setView({ fen: plies[at].fen, lastMove: plyLast(plies[at]), ann: [], replay });
    else if (replyShown && p.cs.reply) p.setView({ fen: p.cs.fenEnd, lastMove: sqPair(p.cs.reply), ann: p.overlays ? rep.ann : [], replay });
    else p.setView({ fen: p.cs.fenAfterMain ?? p.cs.fen, lastMove: sqPair(p.cs.main), replay });
  }, [status, replyShown, at, plies, lead.active, rep.active, p.overlays]); // eslint-disable-line

  const finish = (ok: boolean, title: string, text: string, type: Fb['type'] = 'ok', played?: Move) => {
    if (played && p.cs.main && normSan(played.san) !== normSan(p.cs.main.san)) setOwn(played);
    setStatus(ok ? 'solved' : 'revealed');
    setFb({ type, title, text });
    p.complete({ ok, firstTry: attempts === 0, hints });
  };

  const onUserMove = (bm: BoardMove) => {
    const c = tryChess(p.cs.fen)!;
    const m = tryMove(c, bm);
    if (!m) return;
    const hit = step.accept.find((a) => normSan(a.san) === normSan(m.san));
    if (hit) { finish(true, hit.grade === 'good' ? `${m.san} — a strong move` : `${m.san} — correct`, hit.text, 'ok', m); return; }
    const bad = step.wrong?.find((w) => normSan(w.san) === normSan(m.san));
    setAttempts((a) => a + 1);
    if (bad) { setFb({ type: 'no', title: bad.soft ? `${m.san} — playable, but it misses the point here` : `${m.san} — not this time`, text: bad.text, line: bad.line ? lineTokens(bad.line) : [m.san] }); return; }
    const ticket = ++seqRef.current;
    if (!p.engineOn) { setFb({ type: 'no', title: `${m.san} is not the move this position asks for`, text: step.otherwise ?? 'Look again at what the position is telling you.', line: [m.san] }); return; }
    setFb({ type: 'info', title: `Checking ${m.san}…`, text: 'Your move is not one the lesson anticipated, so the engine is checking it rather than guessing.', pending: true });
    getEngine().then((e) => judgeMove(e, p.cs.fen, uciOf(m), 13)).then((j) => {
      if (ticket !== seqRef.current) return;
      const tol = step.check === 'unique' ? 20 : 45;
      if (j.loss <= tol && step.check !== 'none') {
        setAttempts((a) => Math.max(0, a - 1));
        setOwn(m);
        setStatus('solved');
        setFb({ type: 'alt', title: `${m.san} is also sound`, text: `The engine rates your move about as highly as the lesson's ${p.cs.main?.san} (${formatScore(j.played)} vs ${formatScore(j.best)} at depth ${j.depth}). It counts as correct. Compare it with the lesson move below — the reasoning there is what this lesson wants you to take away.` });
        p.complete({ ok: true, firstTry: attempts === 0, hints });
        return;
      }
      const reply = uciLineToSan(p.cs.fen, j.played.pv.slice(0, 4));
      setFb({ type: 'no', title: `${m.san} — not quite`, text: `${step.otherwise ? step.otherwise + ' ' : ''}Engine check: after ${formatLine(p.cs.fen, reply)} the evaluation is ${formatScore(j.played)}, compared with ${formatScore(j.best)} for the best move.`, line: reply });
    }).catch(() => { if (ticket === seqRef.current) setFb({ type: 'no', title: `${m.san} is not the move this position asks for`, text: (step.otherwise ?? 'Try again.') + ' (The engine was unavailable, so this move could not be checked further.)', line: [m.san] }); });
  };

  useEffect(() => {
    p.setMoveHandler(asking && lead.allShown ? onUserMove : null);
    if (asking && !lead.allShown) p.setAdvance({ label: 'Continue', fn: lead.next });
    else if (asking) p.setAdvance(null);
    else if (p.cs.reply && !replyShown) p.setAdvance({ label: "Show the opponent's reply", fn: () => setReplyShown(true) });
    else if (replyShown && !rep.allShown) p.setAdvance({ label: 'Continue', fn: rep.next });
    else p.setAdvance(null);
  }, [status, lead.allShown, lead.shown, replyShown, rep.allShown, rep.shown, attempts, hints]); // eslint-disable-line

  return (
    <div className="stack">
      <Beats b={lead} />
      {lead.allShown && <div className="prompt" data-testid="prompt"><Rich text={step.prompt} /></div>}
      {asking && lead.allShown && <p className="small muted" style={{ margin: 0 }}>Make your move on the board{step.transfer ? ' — this is a fresh position, so no overlays' : ''}.</p>}
      {fb && (
        <div className={`feedback ${fb.type} fade-in`} role="status" data-testid="feedback">
          <b className="tag">{fb.title}</b><Rich text={fb.text} />
          {asking && fb.line && !fb.pending && <div style={{ marginTop: 6 }}><button className="btn sm" onClick={() => p.exploreLine(p.cs.fen, fb.line!)}>See it on the board</button></div>}
        </div>
      )}
      {asking && lead.allShown && (
        <HintBar hints={step.hints} shown={hints} onHint={() => setHints((h) => h + 1)} canReveal={attempts >= 2}
          onReveal={() => finish(false, `The move was ${p.cs.main?.san}`, step.accept[0].text, 'info')} />
      )}
      {!asking && p.cs.main && <MoveExplain move={p.cs.main} fen={p.cs.fen} ex={step.ex} depth={p.depth} onTry={p.exploreLine} />}
      {!asking && replyShown && p.cs.reply && (
        <div className="stack fade-in"><div className="chip danger" style={{ alignSelf: 'flex-start' }}>Opponent replies {p.cs.reply.san}</div><Beats b={rep} /></div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ click squares / pieces */
export function SquaresStepView(p: StepProps) {
  const step = p.cs.step as SquaresStep;
  const lead = useBeats(step.beats, true);
  const [chosen, setChosen] = useState<Square[]>([]);
  const [state, setState] = useState<'asking' | 'right' | 'wrong'>(p.done ? 'right' : 'asking');
  const [attempts, setAttempts] = useState(0);
  const [hints, setHints] = useState(0);
  const toggle = (s: Square) => setChosen((c) => (c.includes(s) ? c.filter((x) => x !== s) : [...c, s]));
  useEffect(() => {
    p.setMoveHandler(null);
    if (state === 'right') p.setView({ fen: p.cs.fen, ann: step.revealAnn ?? step.answer.map((s) => `G:${s}`), locked: true });
    else p.setView({ fen: p.cs.fen, ann: p.overlays ? lead.ann : [], select: { chosen, onToggle: toggle } });
  }, [chosen, state, lead.active, p.overlays]); // eslint-disable-line
  useEffect(() => { p.setAdvance(null); }, []); // eslint-disable-line
  const check = () => {
    const ans = new Set(step.answer);
    const good = chosen.filter((s) => ans.has(s)).length;
    const bad = chosen.length - good;
    const ok = bad === 0 && good >= (step.need ?? step.answer.length);
    if (ok) { setState('right'); p.complete({ ok: true, firstTry: attempts === 0, hints }); }
    else { setState('wrong'); setAttempts((a) => a + 1); }
  };
  return (
    <div className="stack">
      <Beats b={lead} />
      <div className="prompt"><Rich text={step.prompt} /></div>
      {state !== 'right' && <p className="small muted" style={{ margin: 0 }}>Tap {step.what === 'pieces' ? 'the pieces' : 'the squares'} on the board, then check. {chosen.length ? `Selected: ${chosen.join(', ')}` : ''}</p>}
      {state === 'wrong' && <div className="feedback no fade-in" role="status"><b className="tag">Not yet</b><Rich text={step.wrongText} /></div>}
      {state === 'right' && <div className="feedback ok fade-in" role="status" data-testid="feedback"><b className="tag">Correct</b><Rich text={step.right} /></div>}
      {state !== 'right' && (
        <>
          <div className="row"><button className="btn primary" onClick={check} disabled={!chosen.length} data-testid="check-btn">Check</button><button className="btn ghost" onClick={() => { setChosen([]); setState('asking'); }}>Clear</button></div>
          <HintBar hints={step.hints ?? []} shown={hints} onHint={() => setHints((h) => h + 1)} canReveal={attempts >= 2} onReveal={() => { setState('right'); p.complete({ ok: false, firstTry: false, hints }); }} />
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ multiple choice */
export function ChoiceBlock({ prompt, options, multi, onResult, done }: { prompt: string; options: { text: string; correct?: boolean; why: string }[]; multi?: boolean; onResult: (ok: boolean, firstTry: boolean) => void; done?: boolean }) {
  const [picked, setPicked] = useState<number[]>([]);
  const [checked, setChecked] = useState(!!done);
  const [tries, setTries] = useState(0);
  const order = useMemo(() => options.map((_, i) => i), [options]);
  const submit = (sel: number[]) => {
    const ok = options.every((o, i) => !!o.correct === sel.includes(i));
    if (ok || multi || tries >= 1) { setChecked(true); onResult(ok, tries === 0); }
    else setTries((t) => t + 1);
  };
  return (
    <div>
      <div className="prompt" data-testid="prompt"><Rich text={prompt} /></div>
      {order.map((i) => {
        const o = options[i];
        const isPicked = picked.includes(i);
        const reveal = checked || (isPicked && !multi);
        const cls = reveal ? (o.correct ? (checked || isPicked ? 'right' : '') : isPicked ? 'wrong' : '') : isPicked ? 'picked' : '';
        return (
          <button key={i} className={`option ${cls}`} disabled={checked} data-correct={o.correct ? '1' : '0'}
            onClick={() => { if (multi) setPicked((pk) => (pk.includes(i) ? pk.filter((x) => x !== i) : [...pk, i])); else { setPicked((pk) => [...pk, i]); submit([i]); } }}>
            <span aria-hidden="true">{reveal ? (o.correct ? '✓' : isPicked ? '✕' : '·') : multi ? (isPicked ? '☑' : '☐') : '○'}</span>
            <span><Rich text={o.text} />{reveal && (isPicked || checked) && <span className="why"><Rich text={o.why} /></span>}</span>
          </button>
        );
      })}
      {multi && !checked && <button className="btn primary" onClick={() => submit(picked)} disabled={!picked.length}>Check</button>}
      {!multi && !checked && tries > 0 && <p className="small muted">Read the note on your choice and try once more.</p>}
    </div>
  );
}

export function ChoiceStepView(p: StepProps) {
  const step = p.cs.step as ChoiceStep;
  const lead = useBeats(step.beats, true);
  const [hints, setHints] = useState(0);
  useEffect(() => { p.setMoveHandler(null); p.setAdvance(null); }, []); // eslint-disable-line
  useEffect(() => { p.setView({ fen: p.cs.fen, ann: p.overlays ? lead.ann : [] }); }, [lead.active, p.overlays]); // eslint-disable-line
  return (
    <div className="stack">
      <Beats b={lead} />
      <ChoiceBlock prompt={step.prompt} options={step.options} multi={step.multi} done={p.done} onResult={(ok, firstTry) => p.complete({ ok, firstTry, hints })} />
      {!p.done && !!step.hints?.length && <HintBar hints={step.hints} shown={hints} onHint={() => setHints((h) => h + 1)} />}
    </div>
  );
}

/* ------------------------------------------------------------------ free-form reasoning */
export function ReasonStepView(p: StepProps) {
  const step = p.cs.step as ReasonStep;
  const lead = useBeats(step.beats, true);
  const [text, setText] = useState('');
  const [shown, setShown] = useState(p.done);
  const [ticks, setTicks] = useState<boolean[]>(step.ideas.map(() => false));
  useEffect(() => { p.setMoveHandler(null); p.setAdvance(null); }, []); // eslint-disable-line
  useEffect(() => { p.setView({ fen: p.cs.fen, ann: p.overlays ? lead.ann : [] }); }, [lead.active, p.overlays]); // eslint-disable-line
  const reveal = () => {
    const lower = text.toLowerCase();
    setTicks(step.ideas.map((idea) => idea.keywords.some((k) => lower.includes(k.toLowerCase()))));
    setShown(true);
  };
  const confirm = () => { const n = ticks.filter(Boolean).length; p.complete({ ok: n >= Math.ceil(step.ideas.length / 2), firstTry: true, hints: 0 }); };
  // Optional second opinion from the AI coach. Offered only when the server really has credentials; it never replaces the self-assessment.
  const coachReady = useCoachHealth((h) => !!h.health?.tutor.configured);
  const rating = useLearner((st) => st.profile.rating);
  const [ai, setAi] = useState<{ state: 'idle' | 'loading' | 'done' | 'error'; reply?: GradeReply; error?: string }>({ state: 'idle' });
  useEffect(() => { void checkCoach(); }, []);
  const askAi = async () => {
    setAi({ state: 'loading' });
    try { setAi({ state: 'done', reply: await gradeExplanation({ fen: p.cs.fen, prompt: step.prompt, reference: step.model, answer: text, rating }) }); }
    catch (err) { setAi({ state: 'error', error: (err as Error).message }); }
  };
  return (
    <div className="stack">
      <Beats b={lead} />
      <div className="prompt"><Rich text={step.prompt} /></div>
      <textarea className="textarea" value={text} onChange={(e) => setText(e.target.value)} placeholder="Write your reasoning in your own words — a few sentences is enough." disabled={shown} aria-label="Your reasoning" />
      {!shown && <button className="btn primary" onClick={reveal} disabled={text.trim().length < 15}>Compare with the coach's reasoning</button>}
      {shown && (
        <div className="stack fade-in">
          <div className="note"><b>Coach's reasoning.</b> <Rich text={step.model} /></div>
          <div>
            <p className="small muted" style={{ marginBottom: 6 }}>Which of these ideas did your answer contain? Ticks are pre-filled from keywords in your text — correct them honestly; this is self-assessment.</p>
            {step.ideas.map((idea, i) => (
              <label key={i} className="option" style={{ cursor: p.done ? 'default' : 'pointer' }}>
                <input type="checkbox" checked={ticks[i]} disabled={p.done} onChange={() => setTicks((t) => t.map((v, k) => (k === i ? !v : v)))} />
                <span>{idea.label}</span>
              </label>
            ))}
          </div>
          {coachReady && text.trim().length >= 15 && ai.state !== 'done' && <button className="btn sm" onClick={askAi} disabled={ai.state === 'loading'}>{ai.state === 'loading' ? 'The AI coach is reading your answer…' : 'Ask the AI coach to assess my answer'}</button>}
          {ai.state === 'error' && <div className="feedback info" role="status">{ai.error}</div>}
          {ai.state === 'done' && ai.reply && (
            <div className="note" data-testid="ai-grade">
              <b>AI coach’s assessment.</b> <span className="chip">AI-generated · {ai.reply.model}</span>
              <p style={{ margin: '6px 0' }}>{ai.reply.feedback}</p>
              {ai.reply.covered.length > 0 && <p className="small" style={{ margin: '4px 0' }}><b>Covered:</b> {ai.reply.covered.join('; ')}</p>}
              {ai.reply.missing.length > 0 && <p className="small" style={{ margin: '4px 0' }}><b>Missing:</b> {ai.reply.missing.join('; ')}</p>}
              {ai.reply.misconceptions.length > 0 && <p className="small" style={{ margin: '4px 0' }}><b>Check again:</b> {ai.reply.misconceptions.join('; ')}</p>}
              <p className="tiny faint" style={{ margin: 0 }}>Written by a language model comparing your text with the course’s reference answer. It can be wrong. Your own ticks above are what is recorded.</p>
            </div>
          )}
          {!p.done && <button className="btn primary" onClick={confirm}>Record my self-assessment</button>}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ candidate comparison */
export function CandidatesStepView(p: StepProps) {
  const step = p.cs.step as CandidatesStep;
  const lead = useBeats(step.beats, true);
  const [pick, setPick] = useState<number | null>(p.done ? 0 : null);
  const [focus, setFocus] = useState<number | null>(null);
  const [seen, setSeen] = useState<Set<number>>(new Set());
  const revealed = pick !== null;
  const cands = useMemo(() => step.moves.map((m) => { const c = new Chess(p.cs.fen); const mv = c.move(m.san); return { ...m, mv, fen: c.fen() }; }), [step, p.cs.fen]);
  useEffect(() => { p.setMoveHandler(null); p.setAdvance(null); }, []); // eslint-disable-line
  useEffect(() => {
    if (focus !== null) { const c = cands[focus]; p.setView({ fen: c.fen, lastMove: sqPair(c.mv), ann: p.overlays ? c.ann : [] }); }
    else p.setView({ fen: p.cs.fen, ann: cands.map((c) => `${revealed ? ({ best: 'G', good: 'G', playable: 'B', inferior: 'Y', mistake: 'R', 'wrong-plan': 'P' } as const)[c.verdict] : 'B'}:${c.mv.from}>${c.mv.to}`) });
  }, [focus, revealed, p.overlays]); // eslint-disable-line
  const choose = (i: number) => {
    if (pick === null) { setPick(i); const v = cands[i].verdict; p.complete({ ok: v === 'best' || v === 'good', firstTry: true, hints: 0 }); }
    setFocus(i); setSeen((s) => new Set(s).add(i));
  };
  return (
    <div className="stack">
      <Beats b={lead} />
      <div className="prompt"><Rich text={step.prompt} /></div>
      {!revealed && <p className="small muted" style={{ margin: 0 }}>Decide first, then pick the move you would play. The verdicts appear afterwards.</p>}
      {cands.map((c, i) => (
        <div key={c.san} className={`option ${focus === i ? 'picked' : ''}`} style={{ cursor: 'default' }}>
          <button className="btn sm" onClick={() => choose(i)}>{c.mv.san}</button>
          <span>
            {revealed ? <><span className={`chip ${VERDICT[c.verdict].tone}`}>{VERDICT[c.verdict].label}</span>{pick === i && <span className="chip" style={{ marginLeft: 6 }}>your choice</span>}<span className="why" style={{ color: 'inherit' }}><Rich text={c.text} /></span>
              {c.line && <button className="linklike small" onClick={() => p.exploreLine(p.cs.fen, lineTokens(c.line!))}>Play through {c.line}</button>}</> : <span className="muted small">Candidate {i + 1}</span>}
          </span>
        </div>
      ))}
      {revealed && <div className="row"><button className="btn sm" onClick={() => setFocus(null)}>Show starting position</button><span className="tiny muted">{seen.size}/{cands.length} candidates examined</span></div>}
    </div>
  );
}

/* ------------------------------------------------------------------ calculation / visualisation */
export function CalcStepView(p: StepProps) {
  const step = p.cs.step as CalcStep;
  const lead = useBeats(step.beats, true);
  const [answered, setAnswered] = useState<null | boolean>(p.done ? true : null);
  const [chosen, setChosen] = useState<Square[]>([]);
  const [san, setSan] = useState('');
  const [played, setPlayed] = useState(p.done ? (p.cs.calcMoves?.length ?? 0) : 0);
  const reveal = useBeats(step.reveal, p.done);
  const moves = p.cs.calcMoves ?? [];
  const q = step.question;
  const [at, setAt] = useState<number | null>(null);
  const calcPlies = useMemo<ReplayPly[]>(() => [{ fen: p.cs.fen, label: 'Position' }, ...moves.map((m) => plyOf(m))], [p.cs]); // eslint-disable-line

  useEffect(() => { p.setMoveHandler(null); }, []); // eslint-disable-line
  useEffect(() => {
    if (answered === null) {
      p.setView({ fen: p.cs.fen, locked: true, ann: [], select: q.type === 'squares' ? { chosen, onToggle: (s) => setChosen((c) => (c.includes(s) ? c.filter((x) => x !== s) : [...c, s])) } : null });
    } else {
      // once the whole line has been shown it can be stepped through; until then it plays by itself
      const shown = played >= moves.length && at !== null ? Math.min(at, moves.length) : played;
      const c = new Chess(p.cs.fen);
      let last: Move | null = null;
      for (let k = 0; k < shown; k++) last = c.move(moves[k].san);
      const replay = played >= moves.length && moves.length > 0 ? { plies: calcPlies, index: shown, go: setAt } : null;
      p.setView({ fen: c.fen(), lastMove: sqPair(last), ann: shown >= moves.length && p.overlays ? reveal.ann : [], locked: played < moves.length, replay });
    }
  }, [answered, played, at, chosen, reveal.active, p.overlays]); // eslint-disable-line
  useEffect(() => {
    if (answered === null || played >= moves.length) return;
    const t = setTimeout(() => setPlayed((x) => x + 1), 900);
    return () => clearTimeout(t);
  }, [answered, played, moves.length]);
  useEffect(() => {
    if (answered !== null && played >= moves.length && !reveal.allShown) p.setAdvance({ label: 'Continue', fn: reveal.next });
    else p.setAdvance(null);
  }, [answered, played, reveal.allShown, reveal.shown]); // eslint-disable-line

  const finish = (ok: boolean) => { setAnswered(ok); p.complete({ ok, firstTry: true, hints: 0 }); };
  const why = q.type === 'choice' ? '' : q.why;
  return (
    <div className="stack">
      <Beats b={lead} />
      <div className="prompt"><Rich text={step.prompt} /></div>
      <div className="note plan"><b className="tiny" style={{ display: 'block', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Visualise — do not move the pieces</b><span className="san" style={{ fontSize: '1.05rem' }}>{formatLine(p.cs.fen, moves.map((m) => m.san))}</span></div>
      {answered === null && q.type === 'choice' && <ChoiceBlock prompt={q.prompt} options={q.options} onResult={(ok) => finish(ok)} />}
      {answered === null && q.type === 'squares' && (
        <>
          <div className="prompt"><Rich text={q.prompt} /></div>
          <p className="small muted" style={{ margin: 0 }}>Tap the square(s) on the board as it stands now — the pieces have not moved. {chosen.join(', ')}</p>
          <button className="btn primary" disabled={!chosen.length} onClick={() => finish(chosen.length === q.answer.length && chosen.every((s) => q.answer.includes(s)))}>Check</button>
        </>
      )}
      {answered === null && q.type === 'move' && (
        <>
          <div className="prompt"><Rich text={q.prompt} /></div>
          <form className="row" onSubmit={(e) => { e.preventDefault(); const c = tryChess(p.cs.calcFen!)!; const m = tryMove(c, san.trim()); finish(!!m && q.accept.some((a) => normSan(a) === normSan(m.san))); }}>
            <input className="input" style={{ maxWidth: 160 }} value={san} onChange={(e) => setSan(e.target.value)} placeholder="e.g. Qxf7+" aria-label="Your move in notation" />
            <button className="btn primary" disabled={!san.trim()}>Submit</button>
          </form>
        </>
      )}
      {answered !== null && (
        <div className={`feedback ${answered ? 'ok' : 'no'} fade-in`} role="status" data-testid="feedback"><b className="tag">{answered ? 'You saw it correctly' : 'Not what happens'}</b>{why && <Rich text={why} />} Watch the line on the board.</div>
      )}
      {answered !== null && played >= moves.length && <Beats b={reveal} />}
    </div>
  );
}

/* ------------------------------------------------------------------ play it out against the engine */
export function PlayStepView(p: StepProps) {
  const step = p.cs.step as PlayStep;
  const lead = useBeats(step.beats, true);
  const [fens, setFens] = useState<string[]>([p.cs.fen]);
  // the moves of the game so far, one for each position after the first, and the entry being looked at (null follows the game)
  const [hist, setHist] = useState<ReplayPly[]>([]);
  const [at, setAt] = useState<number | null>(null);
  const [last, setLast] = useState<Move | null>(null);
  const [state, setState] = useState<'playing' | 'thinking' | 'won' | 'failed' | 'noengine'>(p.done ? 'won' : 'playing');
  const [msg, setMsg] = useState('');
  const [tries, setTries] = useState(0);
  const me = p.cs.fen.split(' ')[1] as 'w' | 'b';
  const startMat = useMemo(() => material(new Chess(p.cs.fen)).diff * (me === 'w' ? 1 : -1), [p.cs.fen, me]);
  const fen = fens[fens.length - 1];
  const myMoves = Math.floor(fens.length / 2);

  useEffect(() => { p.setAdvance(null); }, []); // eslint-disable-line
  useEffect(() => { setAt(null); }, [fens.length]);
  useEffect(() => {
    const plies: ReplayPly[] = [{ fen: p.cs.fen, label: 'Position' }, ...hist];
    const live = plies.length - 1;
    const replay = plies.length > 1 && state !== 'thinking' ? { plies, index: at ?? live, go: setAt, hint: state === 'playing' ? 'The game goes on from the last move. Step forward to the end to play.' : undefined } : null;
    if (replay && at !== null && at < live) { p.setView({ fen: plies[at].fen, lastMove: plyLast(plies[at]), ann: [], locked: true, replay }); return; }
    p.setView({ fen, lastMove: sqPair(last), ann: fens.length === 1 && p.overlays ? lead.ann : [], locked: state !== 'playing', replay });
  }, [fen, state, at, hist, lead.active, p.overlays]); // eslint-disable-line

  const fail = (text: string) => { setState('failed'); setMsg(text); setTries((t) => t + 1); };
  const win = (text: string) => { setState('won'); setMsg(text); p.complete({ ok: true, firstTry: tries === 0, hints: 0 }); };
  const restart = () => { setFens([p.cs.fen]); setHist([]); setAt(null); setLast(null); setState('playing'); setMsg(''); };

  const onUserMove = (bm: BoardMove) => {
    const c = new Chess(fen);
    const m = tryMove(c, bm);
    if (!m) return;
    const g = step.goal;
    setLast(m);
    setHist((h) => [...h, plyOf(m)]);
    const after = c.fen();
    if (c.isCheckmate()) { setFens((f) => [...f, after]); return g.type === 'mate' || g.type === 'win-material' || g.type === 'promote' ? win('Checkmate.') : win('Checkmate — more than was asked.'); }
    if (c.isStalemate()) { setFens((f) => [...f, after]); return g.type === 'draw' || g.type === 'hold' ? win('Stalemate — the draw is secured.') : fail('Stalemate: the opponent has no legal move but is not in check, so the game is drawn. Always leave the king a square — or give check.'); }
    if (c.isDraw()) { setFens((f) => [...f, after]); return g.type === 'draw' || g.type === 'hold' ? win('Drawn.') : fail('The position is now a draw.'); }
    if (g.type === 'promote' && m.promotion && exchangeOn(c, m.to, c.turn()) === 0) { setFens((f) => [...f, after]); return win('The pawn has promoted safely.'); }
    if (g.maxMoves && myMoves + 1 >= g.maxMoves && g.type !== 'hold' && g.type !== 'draw') { setFens((f) => [...f, after]); return fail(`That took more than ${g.maxMoves} moves. The technique can be faster — try again with the method from the lesson.`); }
    setState('thinking');
    setFens((f) => [...f, after]);
    getOpponentEngine().then(async (e) => {
      const a = await e.analyze(after, { depth: 12, multipv: 3 });
      const stm = c.turn();
      const top = scoreFor(a.lines[0], stm);
      const pool = a.lines.filter((l) => top - scoreFor(l, stm) <= 25);
      const choice = pool[Math.floor(Math.random() * pool.length)] ?? a.lines[0];
      const r = tryMove(c, choice.pv[0]);
      if (!r) throw new Error('engine move illegal');
      setLast(r);
      setHist((h) => [...h, plyOf(r)]);
      const now = c.fen();
      setFens((f) => [...f, now]);
      if (c.isCheckmate()) return fail('You have been checkmated.');
      if (c.isDraw() || c.isStalemate()) return g.type === 'draw' || g.type === 'hold' ? win('Drawn — exactly what was needed.') : fail('The game is drawn.');
      const mat = material(c).diff * (me === 'w' ? 1 : -1);
      if (g.type === 'win-material' && mat - startMat >= (g.material ?? 2)) return win('Material won and kept.');
      if ((g.type === 'mate' || g.type === 'promote') && mat < startMat - 2 && !c.moves().some((x) => x.includes('#'))) return fail('The winning material has been lost. Check what each move leaves undefended.');
      if ((g.type === 'hold' || g.type === 'draw') && g.maxMoves && myMoves + 1 >= g.maxMoves) {
        const ev = await e.analyze(now, { depth: 12 });
        return scoreFor(ev.lines[0], me) > -120 ? win('You held the position.') : fail('The position has slipped — the engine now sees a clear advantage for the opponent.');
      }
      setState('playing');
    }).catch(() => { setState('noengine'); setMsg('The engine opponent could not start, so this exercise cannot be played right now. You can continue with the lesson; it will not count as mastered.'); });
  };
  useEffect(() => { p.setMoveHandler(state === 'playing' ? onUserMove : null); }, [state, fen]); // eslint-disable-line

  return (
    <div className="stack">
      <Beats b={lead} />
      <div className="prompt"><Rich text={step.prompt} /></div>
      {!!step.tips?.length && state !== 'won' && <ul className="bullets small muted">{step.tips.map((t, i) => <li key={i}><Rich text={t} /></li>)}</ul>}
      <div className="row"><span className="chip">{state === 'thinking' ? 'Opponent is thinking…' : state === 'playing' ? 'Your move' : state === 'won' ? 'Completed' : 'Stopped'}</span><span className="tiny muted">Move {myMoves + (state === 'playing' ? 1 : 0)}{step.goal.maxMoves ? ` of at most ${step.goal.maxMoves}` : ''} · the defender varies its replies</span></div>
      {state === 'won' && <div className="feedback ok fade-in" role="status" data-testid="feedback"><b className="tag">Done</b>{msg} <Rich text={step.debrief} /></div>}
      {state === 'failed' && <div className="feedback no fade-in" role="status"><b className="tag">Try again</b>{msg}</div>}
      {state === 'noengine' && <div className="feedback info">{msg}</div>}
      {(state === 'failed' || state === 'won' || fens.length > 1) && <div className="row"><button className="btn sm" onClick={restart}><Icon name="reset" size={14} /> Restart position</button>{state === 'noengine' && <button className="btn sm" onClick={() => p.complete()}>Continue without it</button>}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ principle / review */
export function ReviewStepView(p: StepProps) {
  const step = p.cs.step as ReviewStep;
  useEffect(() => { p.setMoveHandler(null); p.setAdvance(null); p.setView({ fen: p.cs.fen }); p.complete(); }, []); // eslint-disable-line
  return (
    <div className="stack">
      <blockquote style={{ margin: 0, padding: '12px 16px', borderLeft: '4px solid var(--brass)', background: 'var(--brass-soft)', borderRadius: '0 10px 10px 0', font: '500 1.08rem/1.5 var(--font-serif)' }}><Rich text={step.principle} /></blockquote>
      <ul className="bullets">{step.points.map((t, i) => <li key={i}><Rich text={t} /></li>)}</ul>
      {!!step.exceptions?.length && <div className="note danger"><b>When this breaks down</b><ul className="bullets" style={{ marginTop: 4 }}>{step.exceptions.map((t, i) => <li key={i}><Rich text={t} /></li>)}</ul></div>}
    </div>
  );
}

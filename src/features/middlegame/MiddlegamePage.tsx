import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Route, Routes, useNavigate, useSearchParams } from 'react-router-dom';
import { resolveAnnotations, sideControlPrims } from '../../board/annotations';
import { Board, type BoardMove } from '../../board/Board';
import { Chess, PIECE_NAME, PIECE_VALUE, formatLine, sideName, tryChess, tryMove, uciLineToSan, uciOf, type Color, type Square } from '../../chess/core';
import { activity, loosePieces, material, pawnStructure, type ActivityRow } from '../../chess/insight';
import { LESSONS } from '../../content/index';
import { QUIET, type QuietPosition } from '../../content/practice';
import { getEngine } from '../../engine/browser';
import { judgeMove, type Judgement } from '../../engine/judge';
import { describeScore, formatScore, scoreOf, type EngineLine } from '../../engine/uci';
import { conceptCategory } from '../../learning/selectors';
import { useLearner } from '../../learning/store';
import { useTimeLog } from '../../learning/useTimeLog';
import { Icon, PageHead, Seg } from '../../ui/kit';
import { ReplayBar, plyLabel } from '../../ui/Replay';
import { CoachDock } from '../coach/CoachDock';

const fullmove = (fen: string) => parseInt(fen.split(' ')[5] ?? '1', 10) || 1;
const MIDDLE = QUIET.filter((q) => { const n = fullmove(q.fen); return n >= 13 && n <= 34; });
const pieceAt = (c: Chess, sq: Square) => { const p = c.get(sq); return p ? `${PIECE_NAME[p.type]} on ${sq}` : sq; };
const list = (xs: string[]) => (xs.length ? xs.join(', ') : 'none');
type Three = 'w' | 'eq' | 'b';
const THREE: { value: Three; label: string }[] = [{ value: 'w', label: 'White' }, { value: 'eq', label: 'About level' }, { value: 'b', label: 'Black' }];

/** Non-pawn pieces with no defender at all, for both sides: the "loose pieces" of the position. */
function undefended(c: Chess): Square[] {
  return (['w', 'b'] as Color[]).flatMap((col) => loosePieces(c, col).filter((p) => p.type !== 'p' && p.defenders.length === 0).map((p) => p.square));
}
function countText(c: Chess, col: Color) {
  const m = material(c).counts[col];
  const parts = (['q', 'r', 'b', 'n', 'p'] as const).filter((t) => m[t]).map((t) => `${m[t]} ${PIECE_NAME[t]}${m[t] > 1 ? 's' : ''}`);
  return `${parts.join(', ')} = ${(['q', 'r', 'b', 'n', 'p'] as const).reduce((s, t) => s + m[t] * PIECE_VALUE[t], 0)} points`;
}

const STEPS = ['Material', 'Loose pieces', 'Least active piece', 'Overall verdict', 'Your move'] as const;

function Worksheet() {
  useTimeLog('middlegame');
  const nav = useNavigate();
  const record = useLearner((s) => s.record);
  const seen = useLearner((s) => s.items);
  const seeItem = useLearner((s) => s.seeItem);
  const pick = (not?: string): QuietPosition => {
    const pool = MIDDLE.filter((q) => q.id !== not);
    const fresh = pool.filter((q) => !seen[`ws-${q.id}`]);
    const from = fresh.length ? fresh : pool;
    return from[Math.floor(Math.random() * from.length)];
  };
  const [pos, setPos] = useState<QuietPosition>(() => pick());
  const c = useMemo(() => new Chess(pos.fen), [pos]);
  const me = c.turn();
  const [step, setStep] = useState(0);
  const [done, setDone] = useState<boolean[]>([]); // result of each finished step
  const [answered, setAnswered] = useState(false);
  const [chosen, setChosen] = useState<Square[]>([]);
  const [pickThree, setPickThree] = useState<Three | null>(null);
  const [engine, setEngine] = useState<EngineLine | null>(null);
  const [engineFailed, setEngineFailed] = useState(false);
  const [played, setPlayed] = useState<{ san: string; fen: string; from: Square; to: Square } | null>(null);
  // after the move: 0 shows the position before it again, 1 the position after it
  const [viewAt, setViewAt] = useState(1);
  const [judged, setJudged] = useState<Judgement | null>(null);
  const t0 = useRef(Date.now());

  // one engine look at the position, used for the verdict step (never shown before the learner has answered)
  useEffect(() => {
    let live = true; setEngine(null); setEngineFailed(false);
    getEngine().then((e) => e.analyze(pos.fen, { depth: 15 })).then((a) => { if (live && a.lines[0]) setEngine(a.lines[0]); }).catch(() => { if (live) setEngineFailed(true); });
    return () => { live = false; };
  }, [pos]);

  const mat = material(c);
  const loose = useMemo(() => undefended(c), [c]);
  const act = useMemo(() => activity(c, me).sort((a, b) => a.mobility - b.mobility), [c, me]);
  const minMob = act[0]?.mobility ?? 0;
  const evalW = engine ? scoreOf(engine) : null;

  const finishStep = (ok: boolean) => { setAnswered(true); setDone((d) => { const n = [...d]; n[step] = ok; return n; }); };
  const next = () => {
    if (step === 4) return;
    setStep(step + 1); setAnswered(false); setChosen([]); setPickThree(null);
  };
  const newPosition = () => { setPos(pick(pos.id)); setStep(0); setDone([]); setAnswered(false); setChosen([]); setPickThree(null); setPlayed(null); setJudged(null); t0.current = Date.now(); };

  const toggle = (sq: Square) => {
    if (answered) return;
    const p = c.get(sq); if (!p || p.type === 'k' || p.type === 'p') return;
    if (step === 2) { if (p.color === me) setChosen([sq]); return; }
    setChosen((cur) => (cur.includes(sq) ? cur.filter((x) => x !== sq) : [...cur, sq]));
  };
  const onMove = async (bm: BoardMove) => {
    if (step !== 4 || played) return;
    const t = new Chess(pos.fen); const m = tryMove(t, bm); if (!m) return;
    setViewAt(1); setPlayed({ san: m.san, fen: t.fen(), from: m.from, to: m.to });
    let ok = false;
    try { const j = await judgeMove(await getEngine(), pos.fen, uciOf(m), 13); setJudged(j); ok = j.loss <= 50; } catch { setEngineFailed(true); }
    finishStep(ok);
    // evidence: one entry per skill the worksheet exercised
    const base = { source: 'practice' as const, firstTry: true, hints: 0, unfamiliar: true, ms: Date.now() - t0.current, itemId: `ws-${pos.id}`, difficulty: 1100 };
    const d = [...done]; d[4] = ok;
    record({ ...base, concept: 'activity.material-vs-position', ok: !!d[0] && !!d[3], category: conceptCategory('activity.material-vs-position') });
    record({ ...base, concept: 'activity.coordination', ok: !!d[1], category: conceptCategory('activity.coordination') });
    record({ ...base, concept: 'activity.worst-piece', ok: !!d[2], category: conceptCategory('activity.worst-piece') });
    seeItem(`ws-${pos.id}`, d.filter(Boolean).length >= 4);
  };

  // annotations that reveal the answer of the current step
  const ann: string[] = [];
  if (answered && step === 1) { const missed = loose.filter((s) => !chosen.includes(s)), wrong = chosen.filter((s) => !loose.includes(s)); if (loose.length) ann.push(`Y@${loose.join(',')}`); if (wrong.length) ann.push(`R@${wrong.join(',')}`); void missed; }
  if (answered && step === 2 && act.length) ann.push(`R@${act.filter((a) => a.mobility === minMob).map((a) => a.square).join(',')}`, `G@${act[act.length - 1].square}`);
  if (step === 4 && judged && judged.quality !== 'best') ann.push(`G:${judged.best.pv[0].slice(0, 2)}>${judged.best.pv[0].slice(2, 4)}`);
  const prims = useMemo(() => resolveAnnotations(ann, pos.fen).prims, [ann.join('|'), pos.fen]); // eslint-disable-line react-hooks/exhaustive-deps
  const selecting = (step === 1 || step === 2) && !answered;
  const verdictOk = (a: Three) => (evalW === null ? false : (a === 'eq' && Math.abs(evalW) <= 110) || (a === 'w' && evalW >= 50) || (a === 'b' && evalW <= -50));
  const score = done.filter(Boolean).length;

  return (
    <div className="page page-wide" data-testid="worksheet">
      <div className="row" style={{ marginBottom: 12 }}><button className="btn sm ghost" onClick={() => nav('/middlegame')}><Icon name="left" size={14} /> Middlegame Laboratory</button><b>Evaluation worksheet</b><span className="chip accent">{sideName(me)} to move</span></div>
      <div className="trainer">
        <div className="trainer-board"><div className="board-box">
          <Board fen={played && step === 4 && viewAt === 1 ? played.fen : pos.fen} orientation={me} interactive={step === 4 && !played} onMove={onMove} lastMove={played && step === 4 && viewAt === 1 ? { from: played.from, to: played.to } : null}
            annotations={prims} select={selecting ? { chosen, onToggle: toggle, tone: 'key' } : null} ariaLabel="Worksheet position" />
        </div>
          {played && step === 4 && <ReplayBar plies={[{ fen: pos.fen, label: 'Position' }, { fen: played.fen, label: plyLabel(pos.fen, played.san), from: played.from, to: played.to, who: 'You' }]} index={viewAt} onIndex={setViewAt} />}</div>
        <div className="trainer-side">
          <div className="session-dots" aria-label="Worksheet steps">{STEPS.map((s, i) => <span key={s} className={`chip ${i === step ? 'accent' : done[i] === true ? 'good' : done[i] === false ? 'danger' : ''}`}>{i + 1}. {s}{done[i] === true ? ' ✓' : done[i] === false ? ' ✗' : ''}</span>)}</div>
          <div className="card">
            {step === 0 && <>
              <div className="prompt" data-testid="prompt">Count the material. Who is ahead?</div>
              <p className="small muted" style={{ marginTop: 0 }}>Queen 9, rook 5, bishop 3, knight 3, pawn 1. Count both sides before you answer.</p>
              {!answered && <div className="row">{THREE.map((o) => <button key={o.value} className="btn" data-testid={`ws-${o.value}`} onClick={() => { setPickThree(o.value); finishStep(o.value === (mat.diff > 0 ? 'w' : mat.diff < 0 ? 'b' : 'eq')); }}>{o.value === 'eq' ? 'Level' : o.label}</button>)}</div>}
              {answered && <div className={`feedback ${done[0] ? 'ok' : 'no'} fade-in`} role="status" data-testid="feedback"><b className="tag">{done[0] ? 'Correct' : 'Count again'}</b>White: {countText(c, 'w')}. Black: {countText(c, 'b')}. {mat.diff === 0 ? 'Material is level.' : `${mat.diff > 0 ? 'White' : 'Black'} is ahead by ${Math.abs(mat.diff)}.`} Material is the first thing to count and the last thing to trust: the next steps look at what the pieces are doing.</div>}
            </>}
            {step === 1 && <>
              <div className="prompt" data-testid="prompt">Tap every piece, of either colour, that no other piece defends.</div>
              <p className="small muted" style={{ marginTop: 0 }}>Ignore pawns and kings. Undefended pieces are where tactics come from, so a strong player knows where they are at all times.</p>
              {!answered && <div className="row"><button className="btn primary" data-testid="ws-check" onClick={() => finishStep(chosen.length === loose.length && chosen.every((s) => loose.includes(s)))}>{chosen.length ? `Check my ${chosen.length} choice${chosen.length > 1 ? 's' : ''}` : 'There are none'}</button></div>}
              {answered && <div className={`feedback ${done[1] ? 'ok' : 'no'} fade-in`} role="status" data-testid="feedback"><b className="tag">{done[1] ? 'All found' : 'Not quite'}</b>
                {loose.length ? <>Undefended: {list(loose.map((s) => pieceAt(c, s)))} (ringed in yellow).</> : 'Every piece on the board is defended by another.'}
                {chosen.filter((s) => !loose.includes(s)).length > 0 && <> You also marked {list(chosen.filter((s) => !loose.includes(s)).map((s) => pieceAt(c, s)))}, which {chosen.filter((s) => !loose.includes(s)).length > 1 ? 'are' : 'is'} defended: look for the piece or pawn that covers the square.</>}
                {' '}An undefended piece is not lost, but any double attack that includes it will win something.</div>}
            </>}
            {step === 2 && <>
              <div className="prompt" data-testid="prompt">Which of {sideName(me)}'s pieces is doing the least?</div>
              <p className="small muted" style={{ marginTop: 0 }}>Tap one knight, bishop, rook or queen. Ask of each piece: how many safe squares can it go to, and what does it aim at?</p>
              {!answered && <div className="row"><button className="btn primary" disabled={!chosen.length} data-testid="ws-check" onClick={() => { const row = act.find((a) => a.square === chosen[0]); finishStep(!!row && row.mobility <= minMob + 1); }}>Check</button></div>}
              {answered && <div className={`feedback ${done[2] ? 'ok' : 'no'} fade-in`} role="status" data-testid="feedback"><b className="tag">{done[2] ? 'Agreed' : 'Look again'}</b>
                Safe squares available to each piece: {act.map((a: ActivityRow) => `${PIECE_NAME[a.type]} ${a.square}: ${a.mobility}`).join('; ')}. The least mobile is ringed in red, the most mobile in green.
                {' '}This is a count, not a verdict: a piece with few moves can still be doing a vital defensive job. But when nothing is forced, improving the piece with the fewest prospects is the most reliable plan there is.</div>}
            </>}
            {step === 3 && <>
              <div className="prompt" data-testid="prompt">Putting it together: who stands better?</div>
              <p className="small muted" style={{ marginTop: 0 }}>Weigh material, king safety and piece activity. Commit to a verdict before you see the engine's.</p>
              {!answered && <div className="row">{THREE.map((o) => <button key={o.value} className="btn" disabled={evalW === null && !engineFailed} data-testid={`ws-${o.value}`} onClick={() => { setPickThree(o.value); finishStep(verdictOk(o.value)); }}>{o.label}</button>)}{evalW === null && !engineFailed && <span className="tiny muted">The engine is still forming its view…</span>}</div>}
              {answered && engine && <div className={`feedback ${done[3] ? 'ok' : 'no'} fade-in`} role="status" data-testid="feedback"><b className="tag">{done[3] ? 'The engine agrees' : 'The engine sees it differently'}</b>
                You said: {THREE.find((t) => t.value === pickThree)?.label.toLowerCase()}. Stockfish: {describeScore(engine)} <span className="eval-pill">{formatScore(engine)}</span> at depth {engine.depth}.
                {mat.diff !== 0 && Math.sign(mat.diff) !== Math.sign(evalW!) && Math.abs(evalW!) > 50 ? ' Notice that the side with less material stands better here: activity or king safety outweighs the count.' : ''}
                {mat.diff === 0 && Math.abs(evalW!) > 110 ? ' Material is level, so the difference comes from what the pieces and kings are doing.' : ''}
                {' '}A number is not an explanation. Use the X-ray tool or the coach to find out why.</div>}
              {answered && !engine && <div className="feedback info">The engine is unavailable, so this verdict could not be checked. It is not counted.</div>}
            </>}
            {step === 4 && <>
              <div className="prompt" data-testid="prompt">Now choose a move for {sideName(me)} and play it on the board.</div>
              <p className="small muted" style={{ marginTop: 0 }}>There is no tactic in this position. A good move here improves a piece, covers a weakness or prepares something.</p>
              {played && !judged && !engineFailed && <p className="small muted">Checking {played.san} with the engine…</p>}
              {played && judged && <div className={`feedback ${done[4] ? 'ok' : 'no'} fade-in`} role="status" data-testid="feedback"><b className="tag">{judged.loss <= 20 ? 'A sound choice' : done[4] ? 'Playable' : 'This gives something away'}</b>
                <span className="san">{played.san}</span>: {describeScore(judged.played)} <span className="eval-pill">{formatScore(judged.played)}</span>.
                {judged.quality !== 'best' && <> The engine's first choice is <span className="san">{uciLineToSan(pos.fen, judged.best.pv.slice(0, 1))[0]}</span> (green arrow): {formatLine(pos.fen, uciLineToSan(pos.fen, judged.best.pv.slice(0, 4)))}.</>}
                {!done[4] && <> The reply to look at is <span className="san">{uciLineToSan(played.fen, judged.played.pv.slice(1, 2))[0]}</span>.</>}</div>}
              {played && engineFailed && !judged && <div className="feedback info">The engine is unavailable, so the move could not be checked.</div>}
            </>}
            <div className="row" style={{ marginTop: 10 }}>
              {answered && step < 4 && <button className="btn primary" onClick={next} data-testid="ws-next">Next: {STEPS[step + 1].toLowerCase()} <Icon name="right" size={14} /></button>}
              {step === 4 && answered && <><span className="chip">{score} of 5 steps right</span><button className="btn primary" onClick={newPosition} data-testid="ws-new">Another position</button><Link className="btn sm" to={`/middlegame/xray?fen=${encodeURIComponent(pos.fen)}`}>X-ray this position</Link></>}
              {!(step === 4 && answered) && <button className="btn sm ghost" onClick={newPosition}>Skip this position</button>}
            </div>
          </div>
          {step === 4 && answered && <CoachDock fen={pos.fen} lessonTitle="Evaluation worksheet" lessonContext="The learner has just evaluated this quiet middlegame position step by step: material, undefended pieces, least active piece, overall verdict, and a move." />}
          <p className="tiny faint" style={{ margin: 0 }}>Positions come from the generated practice bank ({MIDDLE.length} quiet middlegame positions, selected by Stockfish as having no forced win). Steps 1 to 3 are checked by rule; steps 4 and 5 by the engine. Not hand-reviewed.</p>
        </div>
      </div>
    </div>
  );
}

type Layer = 'pawns' | 'loose' | 'activity' | 'control';
const SAMPLE = 'r2q1rk1/pp2bppp/2n1bn2/3p4/3N4/2N1B1P1/PP2PPBP/R2Q1RK1 w - - 0 11';

function Xray() {
  useTimeLog('middlegame');
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [fen, setFen] = useState(() => (params.get('fen') && tryChess(params.get('fen')!) ? params.get('fen')! : SAMPLE));
  const [input, setInput] = useState(fen);
  const [bad, setBad] = useState(false);
  const [layer, setLayer] = useState<Layer>('pawns');
  const [who, setWho] = useState<Color>('w');
  const c = useMemo(() => new Chess(fen), [fen]);
  const ps = useMemo(() => ({ w: pawnStructure(c, 'w'), b: pawnStructure(c, 'b') }), [c]);
  const lp = useMemo(() => ({ w: loosePieces(c, 'w'), b: loosePieces(c, 'b') }), [c]);
  const act = useMemo(() => ({ w: activity(c, 'w').sort((a, b) => b.mobility - a.mobility), b: activity(c, 'b').sort((a, b) => b.mobility - a.mobility) }), [c]);
  const specs: string[] = [];
  if (layer === 'pawns') {
    const all = (k: 'isolated' | 'doubled' | 'passed' | 'backward') => [...ps.w[k], ...ps.b[k]];
    if (all('passed').length) specs.push(`G@${all('passed').join(',')}`);
    if (all('isolated').length) specs.push(`R@${all('isolated').join(',')}`);
    if (all('doubled').length) specs.push(`Y@${all('doubled').join(',')}`);
    if (all('backward').length) specs.push(`P@${all('backward').join(',')}`);
  }
  if (layer === 'loose') {
    const at = [...lp.w, ...lp.b];
    const danger = at.filter((p) => p.status !== 'undefended').map((p) => p.square), und = at.filter((p) => p.status === 'undefended').map((p) => p.square);
    if (danger.length) specs.push(`R@${danger.join(',')}`);
    if (und.length) specs.push(`Y@${und.join(',')}`);
  }
  if (layer === 'activity' && act[who].length) { specs.push(`G@${act[who][0].square}`); if (act[who].length > 1) specs.push(`R@${act[who][act[who].length - 1].square}`); }
  const prims = useMemo(() => (layer === 'control' ? sideControlPrims(c, who) : resolveAnnotations(specs, fen).prims), [layer, who, fen, specs.join('|')]); // eslint-disable-line react-hooks/exhaustive-deps
  const load = (f: string) => { if (tryChess(f.trim())) { setFen(f.trim()); setInput(f.trim()); setBad(false); } else setBad(true); };
  const pawnRow = (col: Color) => { const p = ps[col]; return (
    <tr key={col}><th scope="row">{sideName(col)}</th><td>{p.islands}</td><td>{list(p.passed)}</td><td>{list(p.isolated)}</td><td>{list(p.doubled)}</td><td>{list(p.backward)}</td><td>{list(p.halfOpenFiles)}</td></tr>); };
  return (
    <div className="page page-wide" data-testid="xray">
      <div className="row" style={{ marginBottom: 12 }}><button className="btn sm ghost" onClick={() => nav('/middlegame')}><Icon name="left" size={14} /> Middlegame Laboratory</button><b>Position X-ray</b><span className="chip">Rule-based: no engine</span></div>
      <div className="trainer">
        <div className="trainer-board"><div className="board-box"><Board fen={fen} annotations={prims} ariaLabel="X-ray position" /></div></div>
        <div className="trainer-side">
          <div className="card">
            <Seg label="What to show" value={layer} onChange={setLayer} options={[{ value: 'pawns', label: 'Pawn structure' }, { value: 'loose', label: 'Loose pieces' }, { value: 'activity', label: 'Piece activity' }, { value: 'control', label: 'Squares controlled' }]} />
            {(layer === 'activity' || layer === 'control') && <div style={{ marginTop: 8 }}><Seg label="Side" value={who} onChange={setWho} options={[{ value: 'w', label: 'White' }, { value: 'b', label: 'Black' }]} /></div>}
            <hr className="divider" />
            {layer === 'pawns' && <div data-testid="xray-pawns">
              <div style={{ overflowX: 'auto' }}><table className="table small"><thead><tr><th /><th>Islands</th><th>Passed ✓</th><th>Isolated !</th><th>Doubled ★</th><th>Backward ◆</th><th>Half-open files</th></tr></thead><tbody>{pawnRow('w')}{pawnRow('b')}</tbody></table></div>
              <p className="small">Open files (no pawns at all): <b>{list(ps.w.openFiles)}</b>. Rooks belong on open files and on your own half-open files.</p>
              <ul className="bullets small">
                <li><b>Passed pawn</b> (green ring): no enemy pawn can stop or capture it on its way. It grows in value as pieces come off.</li>
                <li><b>Isolated pawn</b> (red ring): no friendly pawn on a neighbouring file, so only pieces can defend it.</li>
                <li><b>Doubled pawns</b> (yellow ring): two on one file. They cannot protect each other.</li>
                <li><b>Backward pawn</b> (purple ring): its neighbours have advanced past it and the square in front is covered by an enemy pawn.</li>
                <li><b>Pawn islands</b>: groups of pawns separated by empty files. Fewer islands are easier to defend.</li>
              </ul>
            </div>}
            {layer === 'loose' && <div data-testid="xray-loose">
              {(['w', 'b'] as Color[]).map((col) => <p key={col} className="small" style={{ marginTop: 0 }}><b>{sideName(col)}.</b> {lp[col].length ? lp[col].map((p) => `${PIECE_NAME[p.type]} ${p.square} (${p.status === 'hanging' ? 'attacked and not defended' : p.status === 'underdefended' ? `attacked, and the exchange loses ${p.loss}` : 'not defended'})`).join('; ') : 'Nothing loose.'}</p>)}
              <ul className="bullets small">
                <li><b>Red ring</b>: can be captured with gain right now.</li>
                <li><b>Yellow ring</b>: nobody attacks it yet, but nothing defends it. One double attack and it falls.</li>
              </ul>
              <p className="small muted" style={{ marginBottom: 0 }}>Exchanges are counted by playing out the captures on that square, cheapest attacker first. Pins and other tactics are not taken into account.</p>
            </div>}
            {layer === 'activity' && <div data-testid="xray-activity">
              <table className="table small"><thead><tr><th>Piece</th><th>Safe squares</th><th>Enemy men attacked</th><th>Notes</th></tr></thead>
                <tbody>{act[who].map((a) => <tr key={a.square}><th scope="row">{PIECE_NAME[a.type]} {a.square}</th><td>{a.mobility}</td><td>{a.attacks}</td><td>{[a.onStart ? 'still on its starting square' : '', a.central ? 'centralised' : ''].filter(Boolean).join(', ') || '–'}</td></tr>)}</tbody></table>
              <p className="small muted" style={{ marginBottom: 0 }}>Safe squares are squares the piece could move to that are not covered by an enemy pawn. Green ring: the most mobile piece. Red ring: the least mobile, and the first candidate for improvement.</p>
            </div>}
            {layer === 'control' && <p className="small" style={{ margin: 0 }} data-testid="xray-control">Every square that at least one {sideName(who).toLowerCase()} piece or pawn attacks is marked with a dot. Look for the squares in the enemy half that are covered, and for holes in your own half that are not.</p>}
          </div>
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Position</h3>
            <label className="small muted" htmlFor="xray-fen">Paste a FEN, or take a position from the practice bank.</label>
            <div className="row" style={{ marginTop: 6 }}><input id="xray-fen" className="input" style={{ flex: 1, minWidth: 180 }} value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} data-testid="xray-fen" /><button className="btn sm" onClick={() => load(input)}>Load</button><button className="btn sm" onClick={() => load(MIDDLE[Math.floor(Math.random() * MIDDLE.length)].fen)} data-testid="xray-random">Random position</button></div>
            {bad && <p className="small" style={{ color: 'var(--tone-danger)', marginBottom: 0 }}>That is not a legal position.</p>}
            <p className="small" style={{ marginBottom: 0 }}><Link to={`/analysis?fen=${encodeURIComponent(fen)}`}>Open in analysis with the engine</Link></p>
          </div>
        </div>
      </div>
    </div>
  );
}

function Hub() {
  const lessonState = useLearner((s) => s.lessons);
  const items = useLearner((s) => s.items);
  const lessons = LESSONS.filter((l) => l.module === 'b1-m1' || l.id === 'b1-m4-transition' || l.id === 'b1-m6-routine');
  const sheets = Object.keys(items).filter((k) => k.startsWith('ws-')).length;
  return (
    <div className="page" data-testid="middlegame">
      <PageHead eyebrow="Middlegame Laboratory" title="Learn to read a position">
        Most middlegame moves are not tactics. They come from an honest look at the position: what each side has, what is loose, which piece is idle. The laboratory trains that look until it is a habit.
      </PageHead>
      <div className="grid cols-2" style={{ marginBottom: 24 }}>
        <Link to="/middlegame/worksheet" className="tile" data-testid="open-worksheet"><div className="row between"><span className="chip accent">Guided exercise</span><span className="tiny muted">{sheets ? `${sheets} completed` : 'Not tried yet'}</span></div><h3>Evaluation worksheet</h3><p>Five questions about a quiet position: material, loose pieces, the least active piece, your verdict, your move. Rules check the first three; Stockfish checks the last two.</p></Link>
        <Link to="/middlegame/xray" className="tile" data-testid="open-xray"><div className="row between"><span className="chip control">Tool</span><span className="tiny muted">Any position</span></div><h3>Position X-ray</h3><p>Show the pawn structure, the loose pieces, the activity of every piece or the squares a side controls, on any position you paste in.</p></Link>
      </div>
      <h2>Lessons that belong here</h2>
      <div className="grid cols-2">
        {lessons.map((l) => <Link key={l.id} to={`/lesson/${l.id}`} className="tile"><div className="row between"><span className="tiny muted">{l.minutes} min</span>{lessonState[l.id]?.done ? <span className="chip good">Finished</span> : <span className="chip">Not started</span>}</div><h3>{l.title}</h3><p>{l.summary}</p></Link>)}
      </div>
      <div className="note" style={{ marginTop: 20 }}>
        <b>Scope today.</b> At this stage the laboratory teaches evaluation: counting, loose pieces, activity and a first verdict. The planning library of the later stages (pawn-structure plans, outposts, minority attack, good and bad bishops, attack and defence studies, prophylaxis) is designed for in the curriculum map but is not built yet.
      </div>
    </div>
  );
}

export function MiddlegamePage() {
  return <Routes><Route path="worksheet" element={<Worksheet />} /><Route path="xray" element={<Xray />} /><Route path="*" element={<Hub />} /></Routes>;
}

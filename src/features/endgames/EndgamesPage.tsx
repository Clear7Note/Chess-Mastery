import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { AnnBoard } from '../../board/AnnBoard';
import type { BoardMove } from '../../board/Board';
import { Chess, tryMove, type Square } from '../../chess/core';
import { LESSONS, conceptName } from '../../content/index';
import { getEngine, getOpponentEngine } from '../../engine/browser';
import { scoreFor } from '../../engine/uci';
import { LEVEL_LABEL, conceptMastery } from '../../learning/mastery';
import { conceptCategory } from '../../learning/selectors';
import { useLearner } from '../../learning/store';
import { useTimeLog } from '../../learning/useTimeLog';
import { Icon, PageHead, Rich } from '../../ui/kit';

interface Exercise {
  id: string; title: string; concept: string; summary: string; you: 'w' | 'b';
  goal: 'mate' | 'promote' | 'draw'; maxMoves: number; difficulty: number;
  fens?: string[]; random?: 'kqk' | 'krk';
  tips: string[]; debrief: string;
}

const EXERCISES: Exercise[] = [
  { id: 'ladder', title: 'Two rooks: the ladder', concept: 'endgame.mating-patterns', you: 'w', goal: 'mate', maxMoves: 12, difficulty: 800, fens: ['8/8/8/4k3/8/8/R7/1R4K1 w - - 0 1', '8/8/3k4/8/8/8/7R/K5R1 w - - 0 1', '5k2/8/8/8/8/R7/1R6/6K1 w - - 0 1'],
    summary: 'Drive the king to the edge with two rooks taking turns.',
    tips: ['One rook holds a rank as a wall; the other gives check on the next rank.', 'When the king attacks a rook, move it to the far side of the same rank. Do not let go of the wall.'],
    debrief: 'The rooks climbed rank by rank like a ladder. The same pattern works with a queen and a rook.' },
  { id: 'kqk', title: 'King and queen against king', concept: 'endgame.kqk', you: 'w', goal: 'mate', maxMoves: 16, difficulty: 950, random: 'kqk',
    summary: 'Shrink the box with the queen, bring your king, deliver mate. Beware stalemate.',
    tips: ['Put the queen a knight’s move away from the enemy king. Each time it moves, follow it and the box shrinks.', 'When the king is on the edge, stop moving the queen and bring your own king.', 'Before every queen move ask: does the king still have a legal move? If not, and it is not check, it is stalemate.'],
    debrief: 'The queen confined, the king helped, and mate came on the edge. From any position this takes at most ten moves with best play.' },
  { id: 'krk', title: 'King and rook against king', concept: 'endgame.krk', you: 'w', goal: 'mate', maxMoves: 26, difficulty: 1150, random: 'krk',
    summary: 'The rook builds the box; your king does the pushing. Needs patience and a waiting move.',
    tips: ['The rook cuts the king off along a rank or file. It cannot push alone: your king must come.', 'When the kings stand opposite each other with one square between them, a rook check drives the king back a rank.', 'If it is your move and the kings are not opposite, make a waiting move with the rook along its line.'],
    debrief: 'King and rook worked together: the rook as the wall, the king taking the squares in front. With best play it never takes more than sixteen moves.' },
  { id: 'kp-win', title: 'King and pawn: escort it home', concept: 'endgame.key-squares', you: 'w', goal: 'promote', maxMoves: 22, difficulty: 1100, fens: ['4k3/8/4K3/4P3/8/8/8/8 w - - 0 1', '8/5k2/8/8/4K3/4P3/8/8 w - - 0 1', '6k1/8/8/8/8/8/4P3/4K3 w - - 0 1'],
    summary: 'Lead with the king. The pawn follows only when the road is clear.',
    tips: ['The king goes in front of the pawn, not behind it.', 'Aim for the squares two ranks ahead of the pawn (the key squares). Once your king stands on one, the pawn promotes.', 'Keep a pawn move in reserve: it lets you hand the move to your opponent when the kings face each other.'],
    debrief: 'The king reached a key square in front of the pawn, and from there the defender could only step aside.' },
  { id: 'kp-hold', title: 'King against king and pawn: hold the draw', concept: 'endgame.opposition', you: 'b', goal: 'draw', maxMoves: 14, difficulty: 1200, fens: ['8/2k5/8/2K5/2P5/8/8/8 w - - 0 1', '8/8/8/8/3k4/8/3KP3/8 w - - 0 1', '8/8/4k3/8/4K3/4P3/8/8 w - - 0 1'],
    summary: 'You are a pawn down. Stay in front of the pawn and take the opposition.',
    tips: ['Stand directly in front of the pawn whenever you can.', 'When the enemy king steps beside its pawn, face it with one square between the kings: that is the opposition.', 'When you must retreat, go straight back, so you can meet either side step by stepping in front again.'],
    debrief: 'By keeping the opposition you never let the attacking king reach a key square. This one skill saves many half points.' },
  { id: 'square', title: 'Catch the passed pawn', concept: 'endgame.square', you: 'b', goal: 'draw', maxMoves: 8, difficulty: 1000, fens: ['8/8/8/4k3/P7/8/8/7K w - - 0 1', '8/8/8/8/5k1P/8/8/K7 w - - 0 1', '8/8/2k5/8/8/7P/8/K7 w - - 0 1'],
    summary: 'No calculation: draw the square of the pawn and step into it.',
    tips: ['Picture a square from the pawn to its queening square and the same distance sideways.', 'If your king can step inside that square on its move, it catches the pawn. Move diagonally towards the queening corner.'],
    debrief: 'The king entered the square of the pawn and arrived in time. The square is redrawn, one rank smaller, after each pawn move.' },
];

function randomStart(kind: 'kqk' | 'krk'): string {
  for (let i = 0; i < 400; i++) {
    const sq = () => `${'abcdefgh'[Math.floor(Math.random() * 8)]}${1 + Math.floor(Math.random() * 8)}`;
    const bk = `${'cdef'[Math.floor(Math.random() * 4)]}${3 + Math.floor(Math.random() * 4)}`, wk = sq(), p = sq();
    if (new Set([bk, wk, p]).size < 3) continue;
    if (Math.abs(bk.charCodeAt(0) - wk.charCodeAt(0)) <= 1 && Math.abs(+bk[1] - +wk[1]) <= 1) continue;
    const c = new Chess('8/8/8/8/8/8/8/8 w - - 0 1', { skipValidation: true });
    c.put({ type: 'k', color: 'b' }, bk as Square); c.put({ type: 'k', color: 'w' }, wk as Square); c.put({ type: kind === 'kqk' ? 'q' : 'r', color: 'w' }, p as Square);
    const fen = c.fen();
    try {
      const t = new Chess(fen); if (t.isGameOver() || t.inCheck()) continue;
      if (new Chess(fen.replace(' w ', ' b ')).inCheck()) continue; // black must not already be in check
      if (new Chess(fen.replace(' w ', ' b ')).moves().some((m) => m.includes('x'))) continue; // the piece must not hang at once
      return fen;
    } catch { continue; }
  }
  return kind === 'kqk' ? '8/8/8/3k4/8/8/8/KQ6 w - - 0 1' : '8/8/8/3k4/8/8/8/KR6 w - - 0 1';
}

function Trainer({ ex }: { ex: Exercise }) {
  useTimeLog('endgames');
  const record = useLearner((s) => s.record);
  const nav = useNavigate();
  const pickStart = () => (ex.random ? randomStart(ex.random) : ex.fens![Math.floor(Math.random() * ex.fens!.length)]);
  const [start, setStart] = useState(pickStart);
  const [fen, setFen] = useState(start);
  const [last, setLast] = useState<{ from: Square; to: Square } | null>(null);
  const [state, setState] = useState<'playing' | 'thinking' | 'won' | 'failed' | 'noengine'>('playing');
  const [msg, setMsg] = useState('');
  const [moves, setMoves] = useState(0);
  const [hints, setHints] = useState(0);
  const [hintAnn, setHintAnn] = useState<string[] | undefined>();
  const [par, setPar] = useState<number | null>(null);
  const [attempt, setAttempt] = useState(1);
  const reported = useRef(false);
  const t0 = useRef(Date.now());

  const finish = (ok: boolean, text: string) => {
    setState(ok ? 'won' : 'failed'); setMsg(text);
    if (reported.current) return; reported.current = true;
    record({ concept: ex.concept, source: 'endgame', ok, firstTry: attempt === 1, hints, unfamiliar: !!ex.random || attempt === 1, ms: Date.now() - t0.current, itemId: `end-${ex.id}`, difficulty: ex.difficulty, category: conceptCategory(ex.concept) });
  };
  const engineMove = async (from: string) => {
    setState('thinking');
    try {
      const e = await getOpponentEngine();
      const a = await e.analyze(from, { depth: 13 });
      const c = new Chess(from); const m = tryMove(c, a.bestmove ?? a.lines[0]?.pv[0] ?? '');
      if (!m) throw new Error('no move');
      setFen(c.fen()); setLast({ from: m.from, to: m.to });
      if (c.isCheckmate()) return finish(false, 'You have been checkmated.');
      if (c.isStalemate() || c.isDraw()) return finish(ex.goal === 'draw', ex.goal === 'draw' ? 'Drawn. The half point is saved.' : 'The game is drawn.');
      if (ex.goal === 'draw' && m.promotion) return finish(false, 'The pawn has promoted. Replay it and look for the moment your king left the path of the pawn or gave up the opposition.');
      if (ex.goal !== 'draw' && !c.board().flat().some((p) => p && p.color === ex.you && p.type !== 'k')) return finish(false, 'Your last piece has been captured. Before each move, check that it cannot be taken for nothing.');
      setState('playing');
    } catch { setState('noengine'); setMsg('The engine opponent could not start, so this exercise cannot be played right now.'); }
  };
  // start of an attempt: the engine's own estimate of the fastest win, and the first move if the engine starts
  useEffect(() => {
    let live = true;
    setPar(null);
    if (ex.goal === 'mate') getEngine().then((e) => e.analyze(start, { depth: 18 })).then((a) => { const l = a.lines[0]; if (live && l?.mate !== undefined) setPar(Math.abs(l.mate)); }).catch(() => {});
    if (start.split(' ')[1] !== ex.you) void engineMove(start);
    return () => { live = false; };
  }, [start]); // eslint-disable-line react-hooks/exhaustive-deps

  const restart = (fresh: boolean) => { const s = fresh ? pickStart() : start; reported.current = false; t0.current = Date.now(); setAttempt((a) => (fresh ? 1 : a + 1)); setHints(0); setHintAnn(undefined); setMoves(0); setLast(null); setMsg(''); setState('playing'); setFen(s); if (s === start && s.split(' ')[1] !== ex.you) void engineMove(s); setStart(s); };

  const onMove = (bm: BoardMove) => {
    if (state !== 'playing') return;
    const c = new Chess(fen); const m = tryMove(c, bm); if (!m) return;
    setHintAnn(undefined);
    const after = c.fen(); const n = moves + 1;
    setFen(after); setLast({ from: m.from, to: m.to }); setMoves(n);
    if (c.isCheckmate()) return finish(ex.goal !== 'draw', ex.goal === 'mate' ? `Checkmate in ${n} moves.` : 'Checkmate.');
    if (c.isStalemate()) return finish(ex.goal === 'draw', ex.goal === 'draw' ? 'Stalemate: a draw, which is what you needed.' : 'Stalemate. The king has no legal move and is not in check, so the game is a draw. Always leave it one square, or give check.');
    if (c.isDraw()) return finish(ex.goal === 'draw', ex.goal === 'draw' ? 'Drawn. The half point is saved.' : 'The game is drawn.');
    if (ex.goal === 'promote' && m.promotion) { const safe = !new Chess(after).moves({ verbose: true }).some((x) => x.to === m.to); return safe ? finish(true, `The pawn promoted safely on move ${n}.`) : void engineMove(after); }
    if (ex.goal === 'draw' && !c.board().flat().some((p) => p && p.type === 'p')) return finish(true, 'The pawn is gone. Draw secured.');
    if (n >= ex.maxMoves) {
      if (ex.goal === 'draw') { getEngine().then((e) => e.analyze(after, { depth: 16 })).then((a) => { const s = scoreFor(a.lines[0], ex.you); finish(s > -150, s > -150 ? `You have held the position for ${n} moves and the engine sees no way through.` : 'The position has slipped: the engine now finds a win for the attacker.'); }).catch(() => finish(true, `You held for ${n} moves.`)); return; }
      return finish(false, `That took more than ${ex.maxMoves} moves. The method can be much faster; read the tips and try again.`);
    }
    void engineMove(after);
  };
  const hint = async () => {
    try { const e = await getEngine(); const a = await e.analyze(fen, { depth: 16 }); const u = a.bestmove ?? a.lines[0]?.pv[0]; if (u) { setHintAnn([`G:${u.slice(0, 2)}>${u.slice(2, 4)}`]); setHints((h) => h + 1); } } catch { /* engine unavailable */ }
  };
  const evidence = useLearner((s) => s.evidence);
  const m = useMemo(() => conceptMastery(ex.concept, evidence), [ex.concept, evidence]);
  return (
    <div className="page page-wide" data-testid="endgame-trainer">
      <div className="row" style={{ marginBottom: 12 }}><button className="btn sm ghost" onClick={() => nav('/endgames')}><Icon name="left" size={14} /> Endgame Academy</button><b>{ex.title}</b><span className="chip">{conceptName(ex.concept)}: {LEVEL_LABEL[m.level]}</span></div>
      <div className="trainer">
        <div className="trainer-board"><div className="board-box"><AnnBoard fen={fen} orientation={ex.you} interactive={state === 'playing'} onMove={onMove} lastMove={last} ann={hintAnn} allowDraw ariaLabel="Endgame board" /></div></div>
        <div className="trainer-side">
          <div className="card">
            <div className="step-kind"><span className="chip accent">You play {ex.you === 'w' ? 'White' : 'Black'}</span><span className="chip">{state === 'thinking' ? 'Engine is thinking…' : state === 'playing' ? 'Your move' : state === 'won' ? 'Done' : 'Stopped'}</span></div>
            <div className="prompt">{ex.goal === 'mate' ? `Checkmate the king in at most ${ex.maxMoves} moves.` : ex.goal === 'promote' ? 'Promote the pawn safely.' : 'Hold the draw against best play.'}</div>
            <p className="small muted" style={{ marginTop: 0 }}>Move {moves + (state === 'playing' ? 1 : 0)} of at most {ex.maxMoves}{par ? ` · the engine's fastest mate from the start: ${par}` : ''} · attempt {attempt}{hints ? ` · ${hints} hint${hints > 1 ? 's' : ''}` : ''}</p>
            {state !== 'won' && <ul className="bullets small">{ex.tips.map((t, i) => <li key={i}><Rich text={t} /></li>)}</ul>}
            {state === 'won' && <div className="feedback ok fade-in" role="status" data-testid="feedback"><b className="tag">Done</b>{msg} {ex.debrief}{par && ex.goal === 'mate' ? ` You needed ${moves} moves; the engine needs ${par}.` : ''}</div>}
            {state === 'failed' && <div className="feedback no fade-in" role="status" data-testid="feedback"><b className="tag">Not this time</b>{msg}</div>}
            {state === 'noengine' && <div className="feedback info">{msg}</div>}
            <div className="row" style={{ marginTop: 10 }}>
              {state === 'playing' && <button className="btn sm" onClick={hint} data-testid="hint-btn"><Icon name="bulb" size={14} /> Show the engine's move</button>}
              <button className="btn sm" onClick={() => restart(false)}><Icon name="reset" size={14} /> Same position again</button>
              {(ex.random || (ex.fens?.length ?? 0) > 1) && <button className={`btn sm${state === 'won' ? ' primary' : ''}`} onClick={() => restart(true)}>New position</button>}
            </div>
          </div>
          <p className="tiny faint" style={{ margin: 0 }}>The opponent is Stockfish playing its best move. Results are engine-backed, not looked up in an endgame tablebase.{ex.random ? ' Starting positions are generated at random, so each attempt is new.' : ''}</p>
          {(state === 'won' || state === 'failed') && <p className="small" style={{ margin: 0 }}><Link to={`/analysis?fen=${encodeURIComponent(fen)}`}>Open the final position in analysis</Link></p>}
        </div>
      </div>
    </div>
  );
}

function TrainerRoute() { const { id } = useParams(); const ex = EXERCISES.find((e) => e.id === id); return ex ? <Trainer key={ex.id} ex={ex} /> : <Hub />; }

function Hub() {
  const s = useLearner();
  const lessons = LESSONS.filter((l) => l.module === 'b1-m5');
  const best = useMemo(() => Object.fromEntries(EXERCISES.map((e) => { const ev = s.evidence.filter((x) => x.itemId === `end-${e.id}`); return [e.id, { n: ev.length, ok: ev.filter((x) => x.ok).length }]; })), [s.evidence]);
  return (
    <div className="page" data-testid="endgames">
      <PageHead eyebrow="Endgame Academy" title="Technique you can rely on">
        Endgames reward method over memory. Learn the idea in a lesson, then play the position out against the engine until the method is automatic.
      </PageHead>
      <h2>Play it out</h2>
      <div className="grid cols-3" style={{ marginBottom: 24 }}>
        {EXERCISES.map((e) => { const m = conceptMastery(e.concept, s.evidence); return (
          <Link key={e.id} to={`/endgames/train/${e.id}`} className="tile" data-testid={`endgame-${e.id}`}>
            <div className="row between"><span className="chip accent">You play {e.you === 'w' ? 'White' : 'Black'}</span><span className={`chip ${m.level === 'mastered' || m.level === 'proficient' ? 'good' : ''}`}>{LEVEL_LABEL[m.level]}</span></div>
            <h3>{e.title}</h3><p>{e.summary}</p>
            <span className="tiny muted">{best[e.id].n ? `${best[e.id].ok} of ${best[e.id].n} attempts succeeded` : 'Not tried yet'}{e.random ? ' · random start' : ''}</span>
          </Link>); })}
      </div>
      <h2>Lessons</h2>
      <div className="grid cols-2">
        {lessons.map((l) => <Link key={l.id} to={`/lesson/${l.id}`} className="tile"><div className="row between"><span className="tiny muted">{l.minutes} min</span>{s.lessons[l.id]?.done ? <span className="chip good">Finished</span> : <span className="chip">Not started</span>}</div><h3>{l.title}</h3><p>{l.summary}</p></Link>)}
        {lessons.length === 0 && <div className="empty">Endgame lessons are being written.</div>}
      </div>
      <div className="note" style={{ marginTop: 20 }}>
        <b>Scope today.</b> This stage covers the basic mates, king-and-pawn endings, the square of the pawn and the opposition. Rook endings, minor-piece endings and tablebase lookups belong to later stages and are not built yet.
      </div>
    </div>
  );
}

export function EndgamesPage() {
  return <Routes><Route path="train/:id" element={<TrainerRoute />} /><Route path="*" element={<Hub />} /></Routes>;
}

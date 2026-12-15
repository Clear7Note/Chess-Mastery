import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnnBoard } from '../../board/AnnBoard';
import type { BoardMove } from '../../board/Board';
import { Chess, START_FEN, formatLine, tryMove, uciLineToSan, uciOf, type Move, type Square } from '../../chess/core';
import { describeChange, enPrise, immediateThreats, whatChanged } from '../../chess/insight';
import { PIECE_NAME } from '../../chess/core';
import { getEngine, getOpponentEngine } from '../../engine/browser';
import { judgeMove, type Judgement } from '../../engine/judge';
import { formatScore, scoreFor } from '../../engine/uci';
import { useLearner } from '../../learning/store';
import { useTimeLog } from '../../learning/useTimeLog';
import { Icon, PageHead, Seg } from '../../ui/kit';
import { ReplayBar, plyLast, plyOf, type ReplayPly } from '../../ui/Replay';

interface Persona { id: string; name: string; about: string; band: string; skill: number; depth: number; slip: number }
const PERSONAS: Persona[] = [
  { id: 'casual', name: 'The casual player', band: 'roughly 800–1000', about: 'Develops loosely, often misses simple threats, and will take material you leave hanging.', skill: 0, depth: 2, slip: 0.28 },
  { id: 'beginner', name: 'The club beginner', band: 'roughly 1000–1200', about: 'Knows the opening principles, punishes one-move blunders, but overlooks two-move tactics.', skill: 1, depth: 4, slip: 0.14 },
  { id: 'improver', name: 'The improver', band: 'roughly 1200–1400', about: 'Solid development and basic tactics. You have to play with a purpose to beat this one.', skill: 4, depth: 6, slip: 0.06 },
  { id: 'solid', name: 'The solid club player', band: 'roughly 1400–1600', about: 'Rarely gives anything away. A real test for the end of this stage.', skill: 8, depth: 9, slip: 0 },
];
const ROUTINE = ['What did the last move change? What does it threaten?', 'Is anything of mine undefended or attacked?', 'Checks, captures and threats: for both sides.', 'If nothing forcing works: which piece is doing the least?', 'Choose a move. Then picture the reply.', 'Blunder check: what does this move stop defending?'];
type Coaching = 'full' | 'minimal' | 'independent';

async function personaMove(p: Persona, fen: string): Promise<string | null> {
  const e = await getOpponentEngine();
  const a = await e.analyze(fen, { depth: p.depth, multipv: 5, skill: p.skill });
  if (!a.lines.length) return a.bestmove;
  const stm = fen.split(' ')[1] as 'w' | 'b';
  const top = scoreFor(a.lines[0], stm);
  // never "slip" past a mate in one or into one: weak players still take a free mate
  if (a.lines[0].mate !== undefined && Math.abs(a.lines[0].mate) <= 1) return a.lines[0].pv[0];
  if (Math.random() < p.slip) {
    const pool = a.lines.filter((l) => top - scoreFor(l, stm) <= 350 && scoreFor(l, stm) > -90000);
    return (pool[Math.floor(Math.random() * pool.length)] ?? a.lines[0]).pv[0];
  }
  return a.bestmove ?? a.lines[0].pv[0];
}

export function PlayPage() {
  useTimeLog('play');
  const s = useLearner();
  const [persona, setPersona] = useState(PERSONAS[1].id);
  const [color, setColor] = useState<'w' | 'b' | 'random'>('w');
  const [coaching, setCoaching] = useState<Coaching>(s.settings.coaching);
  const [game, setGame] = useState<{ me: 'w' | 'b'; persona: Persona } | null>(null);
  const [moves, setMoves] = useState<Move[]>([]);
  const [fen, setFen] = useState(START_FEN);
  const [status, setStatus] = useState<'me' | 'opp' | 'over' | 'noengine' | 'guard'>('me');
  const [result, setResult] = useState<{ text: string; score: string } | null>(null);
  const [guard, setGuard] = useState<{ move: Move; j: Judgement; before: string } | null>(null);
  const [lastJudge, setLastJudge] = useState<{ san: string; j: Judgement } | null>(null);
  const [changed, setChanged] = useState<string[]>([]);
  const [hint, setHint] = useState<{ level: number; text: string; ann?: string[] } | null>(null);
  const [stats, setStats] = useState({ blunders: 0, guarded: 0, hints: 0 });
  const [savedId, setSavedId] = useState<string | null>(null);
  const live = useRef(0);
  // looking back through the game: the entry shown (null: the position the game has reached)
  const [at, setAt] = useState<number | null>(null);
  useEffect(() => { setAt(null); }, [moves.length]);

  const start = () => {
    const me = color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : color;
    const p = PERSONAS.find((x) => x.id === persona)!;
    live.current++;
    setGame({ me, persona: p }); setMoves([]); setFen(START_FEN); setResult(null); setGuard(null); setLastJudge(null); setChanged([]); setHint(null); setStats({ blunders: 0, guarded: 0, hints: 0 }); setSavedId(null);
    setStatus(me === 'w' ? 'me' : 'opp');
    if (me === 'b') void oppMove(START_FEN, [], p, me);
  };

  const finish = (c: Chess, all: Move[], me: 'w' | 'b', p: Persona, resigned?: boolean) => {
    const score = resigned ? (me === 'w' ? '0-1' : '1-0') : c.isCheckmate() ? (c.turn() === 'w' ? '0-1' : '1-0') : '1/2-1/2';
    const won = score !== '1/2-1/2' && ((score === '1-0') === (me === 'w'));
    const text = resigned ? 'You resigned.' : c.isCheckmate() ? (won ? 'Checkmate. You won.' : 'Checkmate. You lost.') : c.isStalemate() ? 'Stalemate: a draw.' : c.isThreefoldRepetition() ? 'Draw by repetition.' : c.isInsufficientMaterial() ? 'Draw: not enough material to mate.' : 'Draw.';
    setResult({ text, score }); setStatus('over');
    const g = new Chess(); for (const m of all) g.move(m.san);
    g.setHeader('White', me === 'w' ? (s.profile.name || 'You') : p.name); g.setHeader('Black', me === 'b' ? (s.profile.name || 'You') : p.name); g.setHeader('Result', score); g.setHeader('Event', 'Play and Learn');
    if (all.length >= 8) setSavedId(s.saveGame({ pgn: g.pgn(), white: g.getHeaders().White ?? 'White', black: g.getHeaders().Black ?? 'Black', result: score, you: me, source: 'played' }));
  };
  const afterMove = (c: Chess, all: Move[], me: 'w' | 'b', p: Persona): boolean => { if (c.isGameOver()) { finish(c, all, me, p); return true; } return false; };

  const oppMove = async (from: string, all: Move[], p: Persona, me: 'w' | 'b') => {
    const ticket = live.current;
    setStatus('opp');
    try {
      const uci = await personaMove(p, from);
      if (ticket !== live.current) return;
      const c = new Chess(from); const m = uci ? tryMove(c, uci) : null;
      if (!m) throw new Error('no move');
      const next = [...all, m];
      setMoves(next); setFen(c.fen()); setHint(null);
      const rep = whatChanged(from, m.san);
      const facts = rep ? describeChange(rep).slice(0, 3) : [];
      const th = immediateThreats(c, c.turn() === 'w' ? 'b' : 'w').filter((t) => t.kind === 'mate' || t.gain >= 1).slice(0, 2).map((t) => `Threat: ${t.text}`);
      setChanged([...th, ...facts]);
      if (!afterMove(c, next, me, p)) setStatus('me');
    } catch { if (ticket === live.current) setStatus('noengine'); }
  };

  const commit = (before: string, m: Move, j: Judgement | null) => {
    if (!game) return;
    const c = new Chess(before); c.move(m.san);
    const next = [...moves, m];
    setMoves(next); setFen(c.fen()); setGuard(null); setChanged([]); setHint(null);
    if (j) { setLastJudge({ san: m.san, j }); if (j.quality === 'blunder' || j.quality === 'mistake') setStats((x) => ({ ...x, blunders: x.blunders + 1 })); }
    if (!afterMove(c, next, game.me, game.persona)) void oppMove(c.fen(), next, game.persona, game.me);
  };

  const onMove = (bm: BoardMove) => {
    if (!game || status !== 'me') return;
    const c = new Chess(fen); const m = tryMove(c, bm); if (!m) return;
    if (coaching === 'independent' || c.isCheckmate()) { commit(fen, m, null); return; }
    const before = fen, ticket = live.current;
    setStatus('guard');
    getEngine().then((e) => judgeMove(e, before, uciOf(m), 11)).then((j) => {
      if (ticket !== live.current) return;
      // Guided mode pauses on a serious error before it is final; Light mode only reports afterwards
      if (coaching === 'full' && j.loss >= 200 && scoreFor(j.played, game.me) < 600) { setGuard({ move: m, j, before }); setStats((x) => ({ ...x, guarded: x.guarded + 1 })); return; }
      setStatus('me'); commit(before, m, j);
    }).catch(() => { if (ticket === live.current) { setStatus('me'); commit(before, m, null); } });
  };

  const askHint = async () => {
    if (!game || status !== 'me') return;
    const level = Math.min(3, (hint?.level ?? 0) + 1);
    setStats((x) => ({ ...x, hints: x.hints + 1 }));
    const c = new Chess(fen); const opp = game.me === 'w' ? 'b' : 'w';
    if (level === 1) {
      const mine = enPrise(c, game.me).filter((l) => l.loss > 0), theirs = enPrise(c, opp).filter((l) => l.loss > 0);
      setHint({ level, text: mine.length ? `Something of yours can be won right now. Check your ${mine.map((l) => PIECE_NAME[l.type]).join(' and ')}.` : theirs.length ? 'One of the opponent\'s pieces can be won. Count attackers and defenders.' : 'Nothing is hanging on either side. Look for the piece of yours that is doing the least.' });
      return;
    }
    try {
      const e = await getEngine(); const a = await e.analyze(fen, { depth: 13 }); const u = a.bestmove ?? a.lines[0]?.pv[0]; if (!u) return;
      const piece = c.get(u.slice(0, 2) as Square);
      if (level === 2) setHint({ level, text: `Consider a move with your ${piece ? PIECE_NAME[piece.type] : 'piece'} on ${u.slice(0, 2)}.`, ann: [`Y@${u.slice(0, 2)}`] });
      else setHint({ level, text: `The engine suggests ${uciLineToSan(fen, [u])[0]}: ${formatLine(fen, uciLineToSan(fen, a.lines[0].pv.slice(0, 4)))}.`, ann: [`G:${u.slice(0, 2)}>${u.slice(2, 4)}`] });
    } catch { setHint({ level: 1, text: 'The engine is unavailable, so no further hint can be given.' }); }
  };

  // record one piece of evidence per finished game: did the pre-move safety check hold?
  useEffect(() => {
    if (status !== 'over' || !game || moves.length < 16) return;
    s.record({ concept: 'awareness.blunder-check', source: 'game', ok: stats.blunders === 0 && stats.guarded === 0, firstTry: stats.guarded === 0, hints: Math.min(3, stats.hints), unfamiliar: true, itemId: `play-${savedId ?? Date.now()}`, category: 'decisions' });
  }, [status]); // eslint-disable-line react-hooks/exhaustive-deps

  const last = moves[moves.length - 1];
  const moveText = useMemo(() => moves.map((m, i) => `${i % 2 === 0 ? `${i / 2 + 1}.` : ''}${m.san}`).join(' '), [moves]);

  if (!game) {
    return (
      <div className="page" data-testid="play-setup">
        <PageHead eyebrow="Play and Learn" title="Play a full game, with as much coaching as you want">
          Choose an opponent near your level. The coaching setting decides how much the app says while you play; every game is saved so you can review it afterwards.
        </PageHead>
        <div className="grid cols-2" style={{ marginBottom: 16 }}>
          {PERSONAS.map((p) => (
            <button key={p.id} className="tile" onClick={() => setPersona(p.id)} aria-pressed={persona === p.id} style={persona === p.id ? { borderColor: 'var(--accent)', boxShadow: '0 0 0 2px var(--accent-soft)' } : undefined} data-testid={`persona-${p.id}`}>
              <div className="row between"><h3>{p.name}</h3><span className="chip">{p.band}</span></div><p>{p.about}</p>
            </button>
          ))}
        </div>
        <div className="card">
          <div className="row" style={{ gap: 22 }}>
            <div><div className="small muted">You play</div><Seg value={color} onChange={setColor} options={[{ value: 'w', label: 'White' }, { value: 'b', label: 'Black' }, { value: 'random', label: 'Random' }]} label="Colour" /></div>
            <div><div className="small muted">Coaching</div><Seg value={coaching} onChange={setCoaching} options={[{ value: 'full', label: 'Guided' }, { value: 'minimal', label: 'Light' }, { value: 'independent', label: 'None' }]} label="Coaching" /></div>
            <button className="btn primary" onClick={start} data-testid="play-start">Start the game</button>
          </div>
          <ul className="bullets small muted" style={{ marginTop: 12, marginBottom: 0 }}>
            <li><b>Guided:</b> shows what the opponent's move changed, keeps the thinking routine in view, and pauses before a serious blunder so you can look again.</li>
            <li><b>Light:</b> tells you after the fact when a move was a mistake. No take-backs offered.</li>
            <li><b>None:</b> a normal game. Feedback comes in the review afterwards.</li>
          </ul>
        </div>
        <p className="tiny faint">The opponents are Stockfish with reduced search depth and deliberate slips. The rating ranges are rough targets, not measured ratings.</p>
      </div>
    );
  }

  const plies: ReplayPly[] = [{ fen: START_FEN, label: 'Start' }, ...moves.map((m) => plyOf(m))];
  const canLook = moves.length > 0 && (status === 'me' || status === 'over');
  const looking = canLook && at !== null && at < plies.length - 1 ? plies[at] : null;

  return (
    <div className="page page-wide" data-testid="play">
      <div className="row between" style={{ marginBottom: 12 }}>
        <div className="row"><b>{game.persona.name}</b><span className="chip">{game.persona.band}</span><span className="chip accent">You are {game.me === 'w' ? 'White' : 'Black'}</span></div>
        <div className="row"><Seg value={coaching} onChange={setCoaching} options={[{ value: 'full', label: 'Guided' }, { value: 'minimal', label: 'Light' }, { value: 'independent', label: 'None' }]} label="Coaching" />
          {status !== 'over' && <button className="btn sm" onClick={() => { if (window.confirm('Resign this game?')) { live.current++; finish(new Chess(fen), moves, game.me, game.persona, true); } }}>Resign</button>}
          <button className="btn sm ghost" onClick={() => { live.current++; setGame(null); }}>New game</button></div>
      </div>
      <div className="trainer">
        <div className="trainer-board"><div className="board-box">
          <AnnBoard fen={looking ? looking.fen : guard ? (() => { const c = new Chess(guard.before); c.move(guard.move.san); return c.fen(); })() : fen} orientation={game.me} interactive={status === 'me' && !looking} onMove={onMove}
            lastMove={looking ? plyLast(looking) : guard ? { from: guard.move.from, to: guard.move.to } : last ? { from: last.from, to: last.to } : null} ann={status === 'me' && !looking ? hint?.ann : undefined} allowDraw ariaLabel="Game board" />
        </div>
          {canLook && <ReplayBar plies={plies} index={at ?? plies.length - 1} onIndex={setAt} title="The game, move by move" hint={looking && status === 'me' ? 'You are looking at an earlier position. Step forward to the last move to play on.' : undefined} />}</div>
        <div className="trainer-side">
          <div className="card">
            <div className="step-kind"><span className="chip">{status === 'opp' ? 'Opponent is thinking…' : status === 'guard' && !guard ? 'Checking your move…' : status === 'me' ? 'Your move' : status === 'over' ? 'Game over' : status === 'guard' ? 'Paused' : 'Engine unavailable'}</span><span className="tiny muted">Move {Math.floor(moves.length / 2) + 1}</span></div>
            {status === 'noengine' && <div className="feedback info">The engine opponent could not be started in this browser, so the game cannot continue.</div>}
            {guard && (
              <div className="feedback no fade-in" role="alert" data-testid="guard">
                <b className="tag">Look again before you commit</b>
                <span className="san">{guard.move.san}</span> loses about {(guard.j.loss / 100).toFixed(1)} pawns. Ask what the move stops defending, and what the opponent's checks and captures are afterwards.
                <div className="row" style={{ marginTop: 8 }}>
                  <button className="btn sm primary" onClick={() => { setGuard(null); setStatus('me'); }} data-testid="guard-back">Take it back</button>
                  <button className="btn sm" onClick={() => { const g = guard; setStatus('me'); commit(g.before, g.move, g.j); }}>Play it anyway</button>
                </div>
              </div>
            )}
            {result && (
              <div className="feedback ok fade-in" role="status" data-testid="play-result"><b className="tag">{result.score}</b>{result.text}
                <div className="row" style={{ marginTop: 8 }}>{savedId && <Link className="btn sm primary" to={`/analysis?game=${savedId}`}>Review this game</Link>}<button className="btn sm" onClick={start}>Play again</button></div>
                {!savedId && <p className="tiny" style={{ margin: '6px 0 0' }}>Very short games are not saved.</p>}
              </div>
            )}
            {coaching !== 'independent' && lastJudge && status !== 'over' && (lastJudge.j.quality === 'mistake' || lastJudge.j.quality === 'blunder' || lastJudge.j.quality === 'inaccuracy') && (
              <div className="note danger small fade-in" style={{ marginTop: 8 }}>Your last move <b>{lastJudge.san}</b> was {lastJudge.j.quality === 'inaccuracy' ? 'an inaccuracy' : `a ${lastJudge.j.quality}`} ({formatScore(lastJudge.j.played)} against {formatScore(lastJudge.j.best)} for the best move). It will be in the review.</div>
            )}
            {coaching === 'full' && status === 'me' && changed.length > 0 && (
              <div style={{ marginTop: 8 }}><div className="tiny muted" style={{ textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 700 }}>What {last?.san} changed (computed from the board)</div><ul className="bullets small">{changed.map((f, i) => <li key={i}>{f}</li>)}</ul></div>
            )}
            {hint && status === 'me' && <div className="note small fade-in"><b>Hint {hint.level}.</b> {hint.text}</div>}
            {status === 'me' && coaching !== 'independent' && <div className="row" style={{ marginTop: 8 }}><button className="btn sm" onClick={askHint} disabled={(hint?.level ?? 0) >= 3} data-testid="play-hint"><Icon name="bulb" size={14} /> {hint ? 'Stronger hint' : 'Hint'}</button></div>}
            <p className="small muted" style={{ marginTop: 10, marginBottom: 0, wordBreak: 'break-word' }}>{moveText || 'No moves yet.'}</p>
          </div>
          {coaching === 'full' && status !== 'over' && (
            <div className="card flat"><h3>Before every move</h3><ol className="small" style={{ margin: 0, paddingLeft: '1.3em' }}>{ROUTINE.map((r) => <li key={r} style={{ marginBottom: 3 }}>{r}</li>)}</ol></div>
          )}
          <p className="tiny faint" style={{ margin: 0 }}>Feedback during play comes from Stockfish and from rule-based facts about the position. It is not written commentary.</p>
        </div>
      </div>
    </div>
  );
}

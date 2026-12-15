import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { AnnBoard } from '../../board/AnnBoard';
import type { BoardMove } from '../../board/Board';
import { Chess, START_FEN, normSan, playLine, sanTokens, tryMove, uciOf, type Square } from '../../chess/core';
import { COURSE_GAMES } from '../../content/courseGames';
import { conceptName, getLesson } from '../../content/index';
import { MODEL_GAMES, type GameNote, type ModelGame } from '../../content/modelGames';
import { getEngine } from '../../engine/browser';
import { judgeMove } from '../../engine/judge';
import { conceptCategory } from '../../learning/selectors';
import { useLearner } from '../../learning/store';
import { useTimeLog } from '../../learning/useTimeLog';
import { Icon, Legend, PageHead, Rich } from '../../ui/kit';
import { CoachDock } from '../coach/CoachDock';

const label = (ply: number, san: string) => `${Math.ceil(ply / 2)}.${ply % 2 ? '' : '..'}${san}`;
const sideOf = (ply: number) => (ply % 2 ? 'White' : 'Black');

function Viewer({ game }: { game: ModelGame }) {
  useTimeLog('games');
  const nav = useNavigate();
  const record = useLearner((s) => s.record);
  const seeItem = useLearner((s) => s.seeItem);
  const items = useLearner((s) => s.items);
  const addNote = useLearner((s) => s.addNote);
  const line = useMemo(() => playLine(START_FEN, sanTokens(game.moves)), [game]);
  const total = line.moves.length;
  const notes = useMemo(() => Object.fromEntries(game.notes.map((n) => [n.ply, n])) as Record<number, GameNote>, [game]);
  const [ply, setPly] = useState(0);              // number of game moves shown
  const [guessing, setGuessing] = useState(true); // "what would you play?" mode
  const [solved, setSolved] = useState<Record<number, 'yes' | 'alt' | 'shown'>>({});
  const [tryFen, setTryFen] = useState<{ fen: string; from: Square; to: Square } | null>(null);
  const [fb, setFb] = useState<{ kind: 'checking' | 'alt' | 'no'; text: string } | null>(null);
  const [tries, setTries] = useState(0);
  const [side, setSide] = useState<{ at: number; fens: string[]; moves: { san: string; from: string; to: string }[]; i: number; note: GameNote } | null>(null);
  const [saved, setSaved] = useState(false);
  const t0 = useRef(Date.now());

  const nextNote = notes[ply + 1];
  const pending = guessing && !side && ply < total && !!nextNote?.guess && !solved[ply + 1];
  const cur = notes[ply];
  const fen = side ? side.fens[side.i] : tryFen ? tryFen.fen : line.fens[ply];
  const lastMv = side ? (side.i > 0 ? side.moves[side.i - 1] : null) : tryFen ?? (ply > 0 ? line.moves[ply - 1] : null);
  const last = lastMv ? { from: lastMv.from as Square, to: lastMv.to as Square } : null;
  const guessStats = game.notes.filter((n) => n.guess);
  const found = Object.values(solved).filter((v) => v === 'yes').length;

  const settle = (p: number, how: 'yes' | 'alt' | 'shown') => {
    const g = notes[p].guess!;
    setSolved((s) => ({ ...s, [p]: how }));
    const id = `mg-${game.id}-${p}`;
    record({ concept: g.concept, source: 'practice', ok: how !== 'shown', firstTry: tries === 0, hints: 0, unfamiliar: !items[id], ms: Date.now() - t0.current, itemId: id, difficulty: 1100, category: conceptCategory(g.concept) });
    seeItem(id, how !== 'shown');
    setTries(0); setTryFen(null); setFb(null); t0.current = Date.now();
    setPly(p);
  };
  const go = (n: number) => { setSide(null); setTryFen(null); setFb(null); setPly(Math.max(0, Math.min(total, n))); t0.current = Date.now(); };
  const forward = () => { if (side) { setSide((s) => (s ? { ...s, i: Math.min(s.moves.length, s.i + 1) } : s)); return; } if (pending) return settle(ply + 1, 'shown'); go(ply + 1); };
  const back = () => { if (side) { setSide((s) => (s && s.i > 0 ? { ...s, i: s.i - 1 } : null)); return; } go(ply - 1); };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName; if (tag === 'TEXTAREA' || tag === 'INPUT') return;
      if (e.key === 'ArrowRight' && !pending) forward();
      if (e.key === 'ArrowLeft') back();
    };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  });

  const onMove = async (bm: BoardMove) => {
    if (!pending || fb?.kind === 'checking') return;
    const from = line.fens[ply];
    const c = new Chess(from); const m = tryMove(c, bm); if (!m) return;
    const target = line.moves[ply];
    if (normSan(m.san) === normSan(target.san)) return settle(ply + 1, 'yes');
    setTries((t) => t + 1); setTryFen({ fen: c.fen(), from: m.from, to: m.to }); setFb({ kind: 'checking', text: '' });
    try {
      const j = await judgeMove(await getEngine(), from, uciOf(m), 13);
      if (j.loss <= 50) setFb({ kind: 'alt', text: `**${m.san}** is strong as well: the engine sees little or no difference. The game went another way.` });
      else setFb({ kind: 'no', text: `**${m.san}** lets the advantage slip (about ${(Math.min(j.loss, 900) / 100).toFixed(1)} pawns by the engine's count). Look for something more forcing: checks first, then captures, then threats.` });
    } catch { setFb({ kind: 'no', text: `**${m.san}** is not the move played. The engine is unavailable, so its quality could not be checked.` }); }
  };
  const openSide = (n: GameNote) => {
    const at = n.side!.kind === 'then' ? n.ply : n.ply - 1;
    const r = playLine(line.fens[at], sanTokens(n.side!.line));
    setTryFen(null); setFb(null);
    setSide({ at, fens: r.fens, moves: r.moves.map((m) => ({ san: m.san, from: m.from, to: m.to })), i: 1, note: n });
  };
  const sideLabel = (i: number) => { const base = side!.at; return label(base + i + 1, side!.moves[i].san); };

  return (
    <div className="page page-wide" data-testid="model-game">
      <div className="row" style={{ marginBottom: 12 }}><button className="btn sm ghost" onClick={() => nav('/games')}><Icon name="left" size={14} /> Model Games</button><b>{game.title}</b><span className="chip">{game.white} – {game.black}, {game.where}</span></div>
      <div className="trainer">
        <div className="trainer-board">
          <div className="board-box"><AnnBoard fen={fen} orientation="w" interactive={pending && fb?.kind !== 'checking'} onMove={onMove} lastMove={last} ann={!side && !tryFen && !pending ? cur?.ann : undefined} ariaLabel={`${game.title} board`} /></div>
          <div className="row" style={{ justifyContent: 'center', marginTop: 8 }}>
            <button className="btn sm icon-only" onClick={() => go(0)} aria-label="Start of the game"><Icon name="first" size={14} /></button>
            <button className="btn sm" onClick={back} data-testid="mg-prev"><Icon name="left" size={14} /> Back</button>
            <button className="btn sm primary" onClick={forward} disabled={side ? side.i >= side.moves.length : ply >= total} data-testid="mg-next">{pending ? 'Show the move' : 'Next'} <Icon name="right" size={14} /></button>
          </div>
          <label className="row small" style={{ justifyContent: 'center', marginTop: 8, gap: 6 }}><input type="checkbox" checked={guessing} onChange={(e) => { setGuessing(e.target.checked); setTryFen(null); setFb(null); }} data-testid="mg-guess-toggle" /> Stop at the key moments and let me find the move</label>
        </div>
        <div className="trainer-side">
          {side ? (
            <div className="card fade-in" style={{ borderColor: 'var(--tone-plan)' }} data-testid="mg-side">
              <div className="step-kind"><span className="chip plan"><Icon name="branch" size={14} /> Not played: {side.note.side!.label}</span><button className="btn sm" onClick={() => setSide(null)}>Back to the game</button></div>
              <div className="movelist">{side.moves.map((m, i) => <span key={i} className={`mv${i + 1 === side.i ? ' cur' : ''}`} onClick={() => setSide({ ...side, i: i + 1 })}>{sideLabel(i)}</span>)}</div>
              <p style={{ marginBottom: 0 }}><Rich text={side.note.side!.text} /></p>
              <p className="tiny faint" style={{ marginBottom: 0 }}>Checked with Stockfish.</p>
            </div>
          ) : pending ? (
            <div className="card fade-in" style={{ borderColor: 'var(--brass)' }} data-testid="mg-guess">
              <div className="step-kind"><span className="chip key">What would you play?</span><span className="chip accent">{sideOf(ply + 1)} to move</span></div>
              <div className="prompt" data-testid="prompt">{nextNote.guess!.prompt}</div>
              <p className="small muted" style={{ marginTop: 0 }}>Play your move on the board. If it differs from the game, the engine says how good it is.</p>
              {fb?.kind === 'checking' && <p className="small muted">Checking your move…</p>}
              {fb?.kind === 'alt' && <div className="feedback alt fade-in" role="status" data-testid="feedback"><b className="tag">Also good</b><Rich text={fb.text} /></div>}
              {fb?.kind === 'no' && <div className="feedback no fade-in" role="status" data-testid="feedback"><b className="tag">Not this one</b><Rich text={fb.text} /></div>}
              <div className="row" style={{ marginTop: 10 }}>
                {fb?.kind === 'alt' && <button className="btn primary" onClick={() => settle(ply + 1, 'alt')} data-testid="mg-continue">See what was played <Icon name="right" size={14} /></button>}
                {fb?.kind === 'no' && <button className="btn sm" onClick={() => { setTryFen(null); setFb(null); }}><Icon name="reset" size={14} /> Try again</button>}
                {fb?.kind !== 'alt' && <button className="btn sm ghost" onClick={() => settle(ply + 1, 'shown')}>Show the move</button>}
              </div>
            </div>
          ) : (
            <div className="card" data-testid="mg-note">
              <div className="step-kind"><span className="chip accent">{ply === 0 ? 'Before the game' : `Move ${Math.ceil(ply / 2)}, ${sideOf(ply)}`}</span><span className="chip">{ply} of {total}</span></div>
              {ply === 0 && <p style={{ margin: 0 }}>{game.intro}</p>}
              {ply > 0 && <><b className="san">{label(ply, line.moves[ply - 1].san)}</b>
                {solved[ply] && <span className={`chip ${solved[ply] === 'shown' ? '' : 'good'}`} style={{ marginLeft: 8 }}>{solved[ply] === 'yes' ? 'You found it' : solved[ply] === 'alt' ? 'You found another good move' : 'Shown'}</span>}
                <p style={{ margin: '4px 0 0' }}>{cur ? <Rich text={cur.text} /> : <span className="muted">A natural move; no comment needed.</span>}</p></>}
              {cur?.side && <button className="btn sm" style={{ marginTop: 10 }} onClick={() => openSide(cur)} data-testid="mg-open-side"><Icon name="branch" size={14} /> {cur.side.label}</button>}
              {cur?.ann && <div style={{ marginTop: 10 }}><Legend /></div>}
            </div>
          )}
          <div className="card">
            <div className="movelist" aria-label="Game moves">{line.moves.map((m, i) => { const hidden = guessing && i + 1 > ply && game.notes.some((n) => n.guess && !solved[n.ply] && n.ply <= i + 1); return hidden ? null : <span key={i} className={`mv${i + 1 === ply && !side ? ' cur' : ''}`} onClick={() => go(i + 1)}>{label(i + 1, m.san)}{notes[i + 1]?.guess ? ' ★' : ''}</span>; })}
              {guessing && guessStats.some((n) => !solved[n.ply] && n.ply > ply) && <span className="tiny muted" style={{ marginLeft: 6 }}>The rest is hidden until you reach it.</span>}</div>
            <p className="tiny muted" style={{ margin: '6px 0 0' }}>★ marks a moment where you are asked for the move. Found so far: {found} of {guessStats.length}.</p>
          </div>
          {ply === total && !side && (
            <div className="card fade-in" data-testid="mg-takeaways">
              <h3 style={{ marginTop: 0 }}>What to take from this game</h3>
              <ul className="bullets">{game.takeaways.map((t, i) => <li key={i}>{t}</li>)}</ul>
              <div className="row"><button className="btn sm" onClick={() => { addNote({ section: 'observations', title: `${game.title}: lessons`, note: game.takeaways.map((t) => `• ${t}`).join('\n'), fen: line.fens[total], line: game.moves, tags: ['model-game', game.id], source: `/games/${game.id}` }); setSaved(true); }}><Icon name="save" size={14} /> Save these to my notebook</button>{saved && <span className="small muted">Saved. <Link to="/notebook">Open the notebook</Link></span>}</div>
            </div>
          )}
          <div className="row"><Link className="btn sm" to={`/analysis?fen=${encodeURIComponent(fen)}`}><Icon name="search" size={14} /> Open this position in analysis</Link></div>
          {!pending && <CoachDock fen={fen} lessonTitle={game.title} lessonContext={`Model game: ${game.white} v ${game.black}, ${game.where}. Theme: ${game.theme}.`} history={side ? undefined : line.moves.slice(0, ply).map((m) => m.san)} />}
          <p className="tiny faint" style={{ margin: 0 }}>Ideas practised: {game.concepts.map(conceptName).join(', ')}. The game is historical; the notes were written by AI, checked for legality and with Stockfish, and have not yet been reviewed by a human coach.</p>
        </div>
      </div>
    </div>
  );
}

function ViewerRoute() { const { id } = useParams(); const g = MODEL_GAMES.find((x) => x.id === id); return g ? <Viewer key={g.id} game={g} /> : <Hub />; }

/** The published games the lessons are built on, in order of year, with the lessons that teach from each. */
function CourseGames() {
  const [q, setQ] = useState('');
  const progress = useLearner((s) => s.lessons);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const rows = COURSE_GAMES.map((g) => ({ g, lessons: g.lessons.map((id) => getLesson(id)).filter((l) => !!l) }))
    .filter(({ g, lessons }) => { const text = `${g.white} ${g.black} ${g.event} ${lessons.map((l) => `${l!.title} stage ${l!.band}`).join(' ')}`.toLowerCase(); return words.every((w) => text.includes(w)); });
  return (
    <section style={{ marginTop: 28 }} data-testid="course-games">
      <h2>Master games inside the lessons</h2>
      <p className="muted">{COURSE_GAMES.length} published games, from {COURSE_GAMES[0].year} to {COURSE_GAMES[COURSE_GAMES.length - 1].year}, are taught from in the course. Each lesson named here teaches from positions of its game, taken from the score as its source prints it, and every judgement in a lesson is checked with the engine. Some lessons follow a game from start to finish; others take one moment from it.</p>
      <div className="row" style={{ gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
        <input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a game: a player, a place, a year, a lesson…" aria-label="Find a game" data-testid="course-games-find" style={{ flex: '1 1 260px', maxWidth: 420 }} />
        <span className="small muted" role="status" data-testid="course-games-count">{words.length ? (rows.length ? `${rows.length} game${rows.length === 1 ? '' : 's'}` : 'No game matches.') : ''}</span>
      </div>
      <ul className="list-plain course-games">
        {rows.map(({ g, lessons }) => (
          <li key={g.id} className="card flat" data-testid={`course-game-${g.id}`}>
            <div className="course-game-who"><b>{g.white} – {g.black}</b><span className="small muted">{g.event}</span></div>
            <div className="course-game-lessons">
              {lessons.map((l) => <Link key={l!.id} to={`/lesson/${l!.id}`} className="chip" title={`Stage ${l!.band}: ${l!.title}`}>{progress[l!.id]?.done ? '✓ ' : ''}Stage {l!.band} · {l!.title}</Link>)}
              {MODEL_GAMES.some((m) => m.id === g.id) && <Link to={`/games/${g.id}`} className="chip accent">Guess the moves</Link>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Hub() {
  const items = useLearner((s) => s.items);
  return (
    <div className="page" data-testid="games">
      <PageHead eyebrow="Model Games" title="Watch the ideas win a game">
        Short classics in which one idea decides everything. Each game stops at its key moments and asks what you would play, so you study it the way strong players do: by guessing the move before you see it.
      </PageHead>
      <div className="grid cols-3">
        {MODEL_GAMES.map((g) => { const stops = g.notes.filter((n) => n.guess); const done = stops.filter((n) => items[`mg-${g.id}-${n.ply}`]).length; return (
          <Link key={g.id} to={`/games/${g.id}`} className="tile" data-testid={`game-${g.id}`}>
            <div className="row between"><span className="chip accent">{g.theme}</span><span className="tiny muted">{Math.ceil(sanTokens(g.moves).length / 2)} moves</span></div>
            <h3>{g.title}</h3><p>{g.white} – {g.black}. {g.where}.</p><p>{g.intro}</p>
            <span className="tiny muted">{stops.length} moments to find · {done ? `${done} attempted` : 'not started'}</span>
          </Link>); })}
      </div>
      <CourseGames />
      <div className="note" style={{ marginTop: 20 }}>
        <b>Scope today.</b> Three fully annotated miniatures to guess through, chosen for the 1000–1200 themes: development, the exposed king and double check. The longer games of the later stages are taught inside their lessons, which the list above opens; a guess-the-move viewer for those games is not built.
      </div>
    </div>
  );
}

export function ModelGamesPage() {
  return <Routes><Route path=":id" element={<ViewerRoute />} /><Route path="*" element={<Hub />} /></Routes>;
}

import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnnBoard } from '../../board/AnnBoard';
import type { BoardMove } from '../../board/Board';
import { Chess, START_FEN, formatLine, tryMove, uciLineToSan, uciOf, validatePosition, type Move, type Square } from '../../chess/core';
import { addMove, mainline, newTree, pathTo, treeFromPgn, type Tree } from '../../chess/tree';
import { getEngine } from '../../engine/browser';
import { useAnalysis } from '../../engine/hooks';
import { judgeMove } from '../../engine/judge';
import { describeScore, formatScore, scoreOf } from '../../engine/uci';
import { conceptCategory } from '../../learning/selectors';
import { useLearner, type SavedGame } from '../../learning/store';
import { useTimeLog } from '../../learning/useTimeLog';
import { Icon, PageHead, Progress, Seg, fmtDate } from '../../ui/kit';
import { CoachDock } from '../coach/CoachDock';
import { ImportGames } from './ImportGames';
import { TAG_ADVICE, TAG_CONCEPT, TAG_LABEL, reviewGame, type Moment, type Review } from './review';
import { DEPTHS, LADDER_FROM, ladderRuns, type LadderRow } from './ladder';

const SAMPLE = `[Event "Paris Opera"]\n[White "Paul Morphy"]\n[Black "Duke Karl / Count Isouard"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0`;
const QUALITY_CHIP: Record<string, string> = { inaccuracy: 'key', mistake: 'danger', blunder: 'danger' };

function EvalGraph({ review, at, onPick }: { review: Review; at: number; onPick: (ply: number) => void }) {
  const W = 560, H = 70, n = review.evals.length;
  const val = (i: number) => { const e = review.evals[i]; const cp = e.line ? Math.max(-600, Math.min(600, scoreOf(e.line))) : e.over === 'mate' ? (i % 2 === 1 ? 600 : -600) : 0; return cp; };
  const x = (i: number) => (i / Math.max(1, n - 1)) * W, y = (cp: number) => H / 2 - (cp / 600) * (H / 2 - 4);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Evaluation through the game, from White's side" style={{ display: 'block', cursor: 'pointer' }}
      onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); onPick(Math.round(((e.clientX - r.left) / r.width) * (n - 1))); }}>
      <line x1={0} x2={W} y1={H / 2} y2={H / 2} stroke="var(--line)" strokeWidth={1} />
      <polyline points={review.evals.map((_, i) => `${x(i)},${y(val(i))}`).join(' ')} fill="none" stroke="var(--accent)" strokeWidth={2} strokeLinejoin="round" />
      {review.moments.map((m) => <circle key={m.ply} cx={x(m.ply + 1)} cy={y(val(m.ply + 1))} r={4} fill="var(--tone-danger)" stroke="var(--surface)" strokeWidth={2}><title>{`${m.played}: loses ${(m.loss / 100).toFixed(1)}`}</title></circle>)}
      <line x1={x(at)} x2={x(at)} y1={0} y2={H} stroke="var(--faint)" strokeWidth={1} />
    </svg>
  );
}

export function AnalysisPage() {
  useTimeLog('analysis');
  const [q] = useSearchParams();
  const s = useLearner();
  const [tree, setTree] = useState<Tree | null>(null);
  const [at, setAt] = useState(0);
  const [meta, setMeta] = useState<{ white: string; black: string; result: string; gameId?: string }>({ white: 'White', black: 'Black', result: '*' });
  const [you, setYou] = useState<'w' | 'b'>('w');
  const [pgn, setPgn] = useState('');
  const [fenIn, setFenIn] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [engineOn, setEngineOn] = useState(true);
  const [review, setReview] = useState<Review | null>(null);
  const [prog, setProg] = useState<{ done: number; total: number } | null>(null);
  const [guided, setGuided] = useState<{ i: number; state: 'ask' | 'right' | 'wrong' | 'shown'; text?: string } | null>(null);
  const [savedNote, setSavedNote] = useState<number | null>(null);
  const cancel = useRef<{ cancelled: boolean } | null>(null);

  const load = (text: string, opts: { gameId?: string; you?: 'w' | 'b' | null } = {}) => {
    const r = treeFromPgn(text);
    if (!r || r.last === 0) { setErr('That PGN could not be read. Paste the moves of one game, with or without headers.'); return false; }
    setTree(r.tree); setAt(0); setReview(null); setGuided(null); setErr(null);
    setMeta({ white: r.headers.White || 'White', black: r.headers.Black || 'Black', result: r.headers.Result || '*', gameId: opts.gameId });
    if (opts.you) setYou(opts.you);
    return true;
  };
  useEffect(() => {
    const g = q.get('game') ? s.games.find((x) => x.id === q.get('game')) : null;
    const f = q.get('fen');
    if (g) load(g.pgn, { gameId: g.id, you: g.you });
    else if (f && validatePosition(f).ok) { setTree(newTree(new Chess(f).fen())); setAt(0); setYou(f.split(' ')[1] === 'b' ? 'b' : 'w'); }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const node = tree?.nodes[at];
  const path = useMemo(() => (tree ? pathTo(tree, at) : []), [tree, at]);
  const main = useMemo(() => (tree ? [tree.nodes[tree.root], ...mainline(tree, tree.root)] : []), [tree]);
  const onMain = main.findIndex((n) => n.id === at);
  const [depth, setDepth] = useState<number>(DEPTHS[1]);
  const { analysis, busy, status } = useAnalysis(node?.fen ?? null, { enabled: engineOn && !!node && !guided, depth, multipv: 3 });
  // the engine's first choice at each depth of the search of this position, kept as the search goes deeper
  const [ladder, setLadder] = useState<{ fen: string; rows: Record<number, LadderRow> }>({ fen: '', rows: {} });
  useEffect(() => {
    const first = analysis?.lines.find((l) => l.multipv === 1);
    if (!analysis || !first || first.depth < LADDER_FROM || !first.pv[0]) return;
    setLadder((prev) => {
      const rows = prev.fen === analysis.fen ? prev.rows : {};
      const old = rows[first.depth];
      if (prev.fen === analysis.fen && old && old.uci === first.pv[0] && old.cp === first.cp && old.mate === first.mate) return prev;
      return { fen: analysis.fen, rows: { ...rows, [first.depth]: { uci: first.pv[0], cp: first.cp, mate: first.mate } } };
    });
  }, [analysis]);
  const runs = node && ladder.fen === node.fen ? ladderRuns(ladder.rows) : [];
  const go = (id: number) => { if (tree?.nodes[id]) setAt(id); };
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (!tree || (e.target as HTMLElement)?.tagName === 'TEXTAREA' || (e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === 'ArrowLeft' && node?.parent !== null && node) go(node.parent!);
      if (e.key === 'ArrowRight' && node?.children.length) go(node.children[0]);
    };
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  }, [tree, node]); // eslint-disable-line react-hooks/exhaustive-deps

  const saveGame = () => {
    if (!tree) return;
    const c = new Chess(tree.nodes[tree.root].fen);
    for (const n of main.slice(1)) c.move(n.san!);
    c.setHeader('White', meta.white); c.setHeader('Black', meta.black); c.setHeader('Result', meta.result);
    const id = s.saveGame({ id: meta.gameId, pgn: c.pgn(), white: meta.white, black: meta.black, result: meta.result, you, source: s.games.find((g) => g.id === meta.gameId)?.source ?? 'imported' });
    setMeta((m) => ({ ...m, gameId: id }));
    return id;
  };

  const runReview = async () => {
    if (!tree || main.length < 2) return;
    const fens = main.map((n) => n.fen);
    const c = new Chess(fens[0]); const moves: Move[] = main.slice(1).map((n) => c.move(n.san!));
    const signal = { cancelled: false }; cancel.current = signal;
    setProg({ done: 0, total: fens.length }); setReview(null); setGuided(null);
    try {
      const e = await getEngine();
      const r = await reviewGame(e, fens, moves, 12, (done, total) => setProg({ done, total }), signal);
      if (!r) return;
      setReview(r);
      const mine = r.moments.filter((m) => m.mover === you);
      const counts: Record<string, number> = {};
      for (const m of mine) for (const t of m.tags) counts[t] = (counts[t] ?? 0) + 1;
      const gid = saveGame();
      if (gid) s.updateGame(gid, { review: { analysedAt: Date.now(), depth: r.depth, moments: mine.map((m) => ({ ply: m.ply, fen: m.fen, played: m.played, best: m.best, loss: m.loss, tags: m.tags })), counts } });
      for (const m of mine) for (const t of m.tags) s.logMistake({ tag: t, fen: m.fen, played: m.played, best: m.best, source: 'game' });
    } catch { setErr('The engine could not be started, so the game was not reviewed.'); }
    finally { setProg(null); }
  };

  const myMoments = useMemo(() => (review ? review.moments.filter((m) => m.mover === you).sort((a, b) => b.loss - a.loss) : []), [review, you]);
  const key = guided ? myMoments[guided.i] : null;

  const onBoardMove = (bm: BoardMove) => {
    if (!tree || !node) return;
    if (guided && key && guided.state === 'ask') {
      const c = new Chess(key.fen); const m = tryMove(c, bm); if (!m) return;
      const uci = uciOf(m);
      if (uci === key.playedUci) { setGuided({ ...guided, text: `${m.san} is the move played in the game. Look for something else.` }); return; }
      setGuided({ ...guided, text: `Checking ${m.san}…` });
      getEngine().then((e) => judgeMove(e, key.fen, uci, 13)).then((j) => {
        const ok = j.loss <= 45;
        const concept = TAG_CONCEPT[key.tags[0]] ?? 'thinking.routine';
        s.record({ concept, source: 'game', ok, firstTry: true, hints: 0, unfamiliar: true, itemId: `game-${meta.gameId ?? 'x'}-${key.ply}`, mistake: key.tags[0], category: conceptCategory(concept) });
        setGuided({ i: guided.i, state: ok ? 'right' : 'wrong', text: ok ? `${m.san} is a real improvement (${formatScore(j.played)}, against ${formatScore(j.best)} for the engine's first choice).` : `${m.san} is not better (${formatScore(j.played)}). The engine's choice was ${key.best}.` });
      }).catch(() => setGuided({ ...guided, state: 'shown', text: 'The engine was unavailable.' }));
      return;
    }
    const r = addMove(tree, at, bm);
    if (r) { setTree(r.tree); setAt(r.id); }
  };
  const startGuided = (i: number) => { const m = myMoments[i]; if (!m) return; const n = main[m.ply]; if (n) setAt(n.id); setGuided({ i, state: 'ask' }); setSavedNote(null); };
  const showAnswer = () => { if (!tree || !key) return; const n = main[key.ply]; let t = tree, id = n.id; for (const san of key.bestLine) { const r = addMove(t, id, san); if (!r) break; t = r.tree; id = r.id; } setTree(t); const first = addMove(t, n.id, key.bestLine[0]); if (first) setAt(first.id); };

  // ---------------- start screen
  if (!tree) {
    const games = [...s.games].sort((a, b) => b.t - a.t);
    return (
      <div className="page" data-testid="analysis-start">
        <PageHead eyebrow="Game analysis" title="Learn from your own games">
          Import your games by username or paste one, and the review finds the moments that cost you the most, sorts them by the kind of mistake, and asks you to find a better move before it shows one. The results feed your training plan.
        </PageHead>
        <div className="grid cols-2" style={{ alignItems: 'start' }}>
          <div className="card">
            <h3>Paste a game (PGN)</h3>
            <p className="small muted">On Chess.com or Lichess, open a finished game and use Share or Export to copy its PGN.</p>
            <textarea className="textarea" style={{ minHeight: 180, fontFamily: 'var(--font-mono)', fontSize: '0.82rem' }} value={pgn} onChange={(e) => setPgn(e.target.value)} placeholder="1. e4 e5 2. Nf3 Nc6 …" data-testid="pgn-input" />
            <div className="row" style={{ marginTop: 8 }}>
              <span className="small">I played</span><Seg value={you} onChange={setYou} options={[{ value: 'w', label: 'White' }, { value: 'b', label: 'Black' }]} label="Your colour" />
              <button className="btn primary" disabled={!pgn.trim()} onClick={() => load(pgn)} data-testid="pgn-load">Open game</button>
              <button className="btn ghost" onClick={() => { setPgn(SAMPLE); }} data-testid="pgn-sample">Use a sample game</button>
            </div>
            {err && <p className="small" role="alert" style={{ color: 'var(--tone-danger)' }}>{err}</p>}
            <hr className="divider" />
            <h3>Or analyse a position</h3>
            <div className="row"><input className="input" style={{ flex: 1 }} value={fenIn} onChange={(e) => setFenIn(e.target.value)} placeholder="Paste a FEN" aria-label="FEN" />
              <button className="btn" disabled={!validatePosition(fenIn.trim()).ok} onClick={() => { setTree(newTree(new Chess(fenIn.trim()).fen())); setAt(0); }}>Open</button>
              <button className="btn ghost" onClick={() => { setTree(newTree(START_FEN)); setAt(0); }}>Empty board</button></div>
          </div>
          <div className="stack" style={{ gap: 16 }}>
          <ImportGames onOpen={(g) => load(g.pgn, { gameId: g.id, you: g.you })} />
          <div className="card" data-testid="saved-games">
            <h3>Saved games</h3>
            {games.length === 0 && <p className="muted small">Games you import here or play in <Link to="/play">Play and Learn</Link> are kept in this browser.</p>}
            <div className="stack" style={{ gap: 6 }}>
              {games.map((g: SavedGame) => (
                <div key={g.id} className="row between" style={{ borderBottom: '1px solid var(--line)', padding: '6px 0' }}>
                  <button className="linklike" style={{ textAlign: 'left' }} onClick={() => load(g.pgn, { gameId: g.id, you: g.you })}>{g.white} – {g.black} <span className="muted">{g.result}</span></button>
                  <span className="row" style={{ gap: 6 }}><span className="tiny muted">{g.date ?? fmtDate(g.t)} · {g.site === 'lichess' ? 'Lichess' : g.site === 'chesscom' ? 'Chess.com' : g.source}</span>{g.review ? <span className="chip good">reviewed</span> : <span className="chip">not reviewed</span>}
                    <button className="btn sm ghost icon-only" aria-label="Delete game" onClick={() => { if (window.confirm('Delete this saved game?')) s.removeGame(g.id); }}><Icon name="trash" size={14} /></button></span>
                </div>
              ))}
            </div>
          </div>
          </div>
        </div>
      </div>
    );
  }

  // ---------------- analysis board
  const lines = analysis?.lines ?? [];
  const bestArrow = engineOn && !guided && lines[0]?.pv[0] ? [`G:${lines[0].pv[0].slice(0, 2)}>${lines[0].pv[0].slice(2, 4)}`] : undefined;
  const momentHere = review && onMain > 0 ? review.moments.find((m) => m.ply === onMain - 1) : null;
  const variation = onMain < 0;
  return (
    <div className="page page-wide" data-testid="analysis">
      <div className="row between" style={{ marginBottom: 12 }}>
        <div className="row"><button className="btn sm ghost" onClick={() => { cancel.current && (cancel.current.cancelled = true); setTree(null); setReview(null); setGuided(null); }}><Icon name="left" size={14} /> Games</button><b>{meta.white} – {meta.black}</b><span className="muted small">{meta.result}</span></div>
        <div className="row"><span className="small">You:</span><Seg value={you} onChange={(v) => { setYou(v); setGuided(null); }} options={[{ value: 'w', label: 'White' }, { value: 'b', label: 'Black' }]} label="Your colour" />
          <Seg value={engineOn ? 'on' : 'off'} onChange={(v) => setEngineOn(v === 'on')} options={[{ value: 'on', label: 'Engine on' }, { value: 'off', label: 'Engine off' }]} label="Engine" /></div>
      </div>
      <div className="trainer">
        <div className="trainer-board">
          <div className="board-box"><AnnBoard fen={guided && key && guided.state === 'ask' ? key.fen : node!.fen} orientation={you} interactive onMove={onBoardMove}
            lastMove={guided && guided.state === 'ask' ? null : node!.from && node!.to ? { from: node!.from as Square, to: node!.to as Square } : null} ann={bestArrow} allowDraw ariaLabel="Analysis board" /></div>
          <div className="toolbar">
            <button className="btn sm icon-only" aria-label="Start" onClick={() => go(tree.root)}><Icon name="first" size={16} /></button>
            <button className="btn sm icon-only" aria-label="Back" disabled={node!.parent === null} onClick={() => go(node!.parent!)} data-testid="an-prev"><Icon name="left" size={16} /></button>
            <button className="btn sm icon-only" aria-label="Forward" disabled={!node!.children.length} onClick={() => go(node!.children[0])} data-testid="an-next"><Icon name="right" size={16} /></button>
            <button className="btn sm icon-only" aria-label="End" onClick={() => go(main[main.length - 1].id)}><Icon name="last" size={16} /></button>
            {variation && <button className="btn sm" onClick={() => { const back = [...path].reverse().find((n) => main.some((m) => m.id === n.id)); if (back) go(back.id); }}>Back to the game</button>}
            <button className="btn sm" onClick={() => { s.addNote({ section: 'positions', title: `${meta.white} – ${meta.black}, move ${Math.ceil(path.length / 2)}`, note: '', fen: node!.fen, tags: ['my games'], source: 'analysis' }); setSavedNote(at); }} disabled={savedNote === at}><Icon name="save" size={14} /> {savedNote === at ? 'Saved' : 'Save position'}</button>
          </div>
        </div>
        <div className="trainer-side">
          {guided && key ? (
            <div className="card" data-testid="guided">
              <div className="step-kind"><span className="chip plan">Guided review · moment {guided.i + 1} of {myMoments.length}</span><button className="btn sm" onClick={() => setGuided(null)}>Leave review</button></div>
              <div className="prompt">Move {Math.floor(key.ply / 2) + 1}: you played <span className="san">{key.played}</span>, and it cost about {(key.loss / 100).toFixed(1)} pawns. Find a better move on the board.</div>
              <p className="small"><span className="chip danger">{key.tags.map((t) => TAG_LABEL[t]).join(', ')}</span> {TAG_ADVICE[key.tags[0]]}</p>
              {guided.text && <div className={`feedback ${guided.state === 'right' ? 'ok' : guided.state === 'wrong' ? 'no' : 'info'} fade-in`} role="status">{guided.text}</div>}
              {guided.state !== 'ask' && <p className="small" style={{ marginTop: 8 }}><b>Engine line:</b> {formatLine(key.fen, key.bestLine)}{key.reply && <>. In the game, {key.played} was met by <span className="san">{key.reply}</span>.</>}</p>}
              <div className="row" style={{ marginTop: 8 }}>
                {guided.state === 'ask' && <button className="btn sm" onClick={() => { setGuided({ ...guided, state: 'shown', text: `The engine's choice was ${key.best}.` }); }}>Show me</button>}
                {guided.state !== 'ask' && <button className="btn sm" onClick={() => { showAnswer(); setGuided(null); }}><Icon name="branch" size={14} /> See the line on the board</button>}
                {guided.state !== 'ask' && guided.i + 1 < myMoments.length && <button className="btn primary sm" onClick={() => startGuided(guided.i + 1)}>Next moment</button>}
                {guided.state !== 'ask' && <button className="btn sm" onClick={() => { s.addNote({ section: 'mistakes', title: `${TAG_LABEL[key.tags[0]]}: ${key.played} instead of ${key.best}`, note: TAG_ADVICE[key.tags[0]] ?? '', fen: key.fen, line: key.bestLine.join(' '), tags: key.tags, source: 'analysis' }); setGuided({ ...guided, text: 'Saved to your notebook under “My mistakes”.' }); }}><Icon name="save" size={14} /> Save to notebook</button>}
              </div>
            </div>
          ) : (
            <>
              <div className="card">
                <div className="movelist" aria-label="Moves" style={{ maxHeight: 220, overflow: 'auto' }}>
                  {main.slice(1).map((n, i) => { const m = review?.moments.find((x) => x.ply === i); return (
                    <span key={n.id} className={`mv${n.id === at ? ' cur' : ''}`} onClick={() => go(n.id)} style={m ? { textDecoration: 'underline', textDecorationColor: m.quality === 'inaccuracy' ? 'var(--tone-key)' : 'var(--tone-danger)', textDecorationThickness: 2 } : undefined} title={m ? `${m.quality}: loses ${(m.loss / 100).toFixed(1)}` : undefined}>
                      {i % 2 === 0 ? `${i / 2 + 1}.` : ''}{n.san}{m ? (m.quality === 'blunder' ? '??' : m.quality === 'mistake' ? '?' : '?!') : ''} </span>); })}
                  {main.length < 2 && <span className="muted small">Make moves on the board to explore this position.</span>}
                </div>
                {variation && <p className="small" style={{ marginBottom: 0 }}><span className="chip plan">Side line</span> {formatLine(path[0].fen, path.slice(1).map((n) => n.san!))}</p>}
              </div>
              {engineOn && (
                <div className="card" data-testid="engine-panel">
                  <div className="row between"><h3 style={{ margin: 0 }}>Engine</h3><span className="tiny muted">{status === 'failed' ? 'unavailable' : busy ? `thinking… depth ${analysis?.depth ?? 0}` : analysis ? `depth ${analysis.depth}` : ''}</span></div>
                  {status === 'failed' && <p className="small muted">Stockfish could not be loaded in this browser. You can still step through the game and explore moves.</p>}
                  {lines[0] && <p className="small" style={{ margin: '6px 0' }}>{describeScore(lines[0])}.</p>}
                  {lines.map((l) => <p key={l.multipv} className="small" style={{ margin: '2px 0' }}><span className="eval-pill">{formatScore(l)}</span> {formatLine(node!.fen, uciLineToSan(node!.fen, l.pv.slice(0, 7)))}</p>)}
                  {momentHere && <div className="note danger small" style={{ marginTop: 8 }}><b>{momentHere.played}</b> was {momentHere.quality === 'inaccuracy' ? 'an inaccuracy' : `a ${momentHere.quality}`} ({TAG_LABEL[momentHere.tags[0]]}). Better was {formatLine(momentHere.fen, momentHere.bestLine.slice(0, 4))}.</div>}
                  <div className="row" style={{ gap: 6, marginTop: 10, alignItems: 'center', flexWrap: 'wrap' }} data-testid="engine-depths">
                    <span className="tiny muted">Search to depth</span>
                    {DEPTHS.map((d) => <button key={d} className={`btn sm${d === depth ? ' primary' : ''}`} aria-pressed={d === depth} onClick={() => setDepth(d)} data-testid={`engine-depth-${d}`}>{d}</button>)}
                  </div>
                  {runs.length > 0 && (
                    <div className="small" style={{ marginTop: 8 }} data-testid="depth-ladder" data-changes={runs.length - 1}>
                      <b>First choice as the search went deeper:</b>{' '}
                      {runs.map((r, i) => <span key={r.from}>{i ? ' · ' : ''}depth {r.from === r.to ? r.from : `${r.from} to ${r.to}`}: <span className="san">{uciLineToSan(node!.fen, [r.uci])[0]}</span> <span className="muted">({formatScore({ cp: r.cp, mate: r.mate })})</span></span>)}.
                      {runs.length > 1 && <span> The first choice changed {runs.length - 1 === 1 ? 'once' : `${runs.length - 1} times`}. In a position like this a number from a short search is not settled: go deeper, or play the line out and search at its end.</span>}
                    </div>
                  )}
                  <p className="tiny faint" style={{ marginBottom: 0 }}>Evaluations are from White's side, in pawns. They are estimates from a limited search, not exact truths. Depth 24 can take a minute or more in your browser. The engine remembers what it has searched, so a second look at a position can show the deep answer at once.</p>
                </div>
              )}
              {main.length > 1 && (
                <div className="card" data-testid="review-card">
                  <div className="row between"><h3 style={{ margin: 0 }}>Game review</h3>{!prog && <button className="btn sm primary" onClick={runReview} data-testid="run-review">{review ? 'Run again' : 'Review this game'}</button>}{prog && <button className="btn sm" onClick={() => { if (cancel.current) cancel.current.cancelled = true; setProg(null); }}>Cancel</button>}</div>
                  {prog && <div style={{ marginTop: 10 }}><p className="small muted">Analysing position {prog.done} of {prog.total} in your browser…</p><Progress value={prog.done / prog.total} /></div>}
                  {!review && !prog && <p className="small muted">Stockfish checks every move (depth 12, about half a minute for a normal game) and sorts your errors by type.</p>}
                  {review && (
                    <div className="stack" style={{ marginTop: 10 }}>
                      <EvalGraph review={review} at={Math.max(0, onMain)} onPick={(ply) => main[ply] && go(main[ply].id)} />
                      <table className="table"><thead><tr><th></th><th>Avg. loss per move</th><th>Inaccuracies</th><th>Mistakes</th><th>Blunders</th></tr></thead><tbody>
                        {(['w', 'b'] as const).map((k) => <tr key={k}><td><b>{k === 'w' ? meta.white : meta.black}</b>{k === you ? ' (you)' : ''}</td><td>{(review.sides[k].avgLoss / 100).toFixed(2)}</td><td>{review.sides[k].inaccuracy}</td><td>{review.sides[k].mistake}</td><td>{review.sides[k].blunder}</td></tr>)}
                      </tbody></table>
                      {myMoments.length === 0 ? <div className="note good">No significant errors found for your side at this depth. Step through the game and ask where you could have set more problems.</div> : (
                        <>
                          <div className="row between"><b>Your key moments</b><button className="btn sm primary" onClick={() => startGuided(0)} data-testid="start-guided">Start guided review</button></div>
                          <div className="stack" style={{ gap: 4 }}>{myMoments.slice(0, 8).map((m, i) => (
                            <button key={m.ply} className="row between" style={{ background: 'none', border: 0, borderBottom: '1px solid var(--line)', padding: '6px 0', cursor: 'pointer', color: 'inherit', textAlign: 'left' }} onClick={() => startGuided(i)}>
                              <span><b>{Math.floor(m.ply / 2) + 1}{m.mover === 'w' ? '.' : '…'} {m.played}</b> <span className={`chip ${QUALITY_CHIP[m.quality] ?? ''}`}>{m.quality}</span> <span className="small muted">{m.tags.map((t) => TAG_LABEL[t]).join(', ')}</span></span>
                              <span className="small muted">−{(m.loss / 100).toFixed(1)}</span>
                            </button>))}</div>
                          <p className="tiny faint" style={{ margin: 0 }}>Categories are assigned by rules from what happened on the board. Treat them as a starting point for your own review, not a verdict. They have been added to your mistake profile.</p>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}
              <CoachDock fen={node!.fen} history={path.slice(1).map((n) => n.san!)} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

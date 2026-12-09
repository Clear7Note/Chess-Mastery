import { useEffect, useMemo, useRef, useState, type KeyboardEvent as RKeyboardEvent, type PointerEvent as RPointerEvent } from 'react';
import { ALL_SQUARES, Chess, FILES, PIECE_NAME, RANKS, fileOf, findKing, rankOf, toSquare, tryChess, type Color, type Move, type Square } from '../chess/core';
import { TONE_ICON, type Prim, type Tone } from './annotations';
import { describeSquare, isMoveChar, matchTypedMove, stepSquare } from './keyboard';
import './board.css';

export interface BoardMove { from: Square; to: Square; promotion?: 'q' | 'r' | 'b' | 'n' }
export interface BoardProps {
  fen: string;
  orientation?: Color;
  /** allow the side to move to be moved by the user (legal moves only) */
  interactive?: boolean;
  onMove?: (m: BoardMove) => void;
  lastMove?: { from: Square; to: Square } | null;
  annotations?: Prim[];
  /** square / piece selection mode (used by "click the hanging piece" style questions) */
  select?: { chosen: Square[]; onToggle: (s: Square) => void; tone?: Tone } | null;
  showCoords?: boolean;
  showLegal?: boolean;
  hidePieces?: boolean;
  allowDraw?: boolean;
  ariaLabel?: string;
}

interface PieceView { id: number; sq: Square; code: string }
let nextId = 1;

function placement(fen: string): Map<Square, string> {
  const map = new Map<Square, string>();
  const rows = fen.split(' ')[0].split('/');
  rows.forEach((row, i) => {
    let f = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) f += parseInt(ch, 10);
      else { map.set(toSquare(f, 7 - i), (ch === ch.toUpperCase() ? 'w' : 'b') + ch.toUpperCase()); f++; }
    }
  });
  return map;
}

/** Keep piece identities stable between positions so a move animates as a slide rather than a teleport. */
function reconcile(prev: PieceView[], fen: string, lastMove?: { from: Square; to: Square } | null): { list: PieceView[]; animate: boolean } {
  const next = placement(fen);
  const used = new Set<Square>();
  const list: PieceView[] = [];
  const missing: PieceView[] = [];
  for (const p of prev) {
    if (next.get(p.sq) === p.code) { list.push(p); used.add(p.sq); } else missing.push(p);
  }
  const fresh = [...next.entries()].filter(([s]) => !used.has(s));
  let moved = 0;
  for (const [sq, code] of fresh) {
    let idx = -1;
    if (lastMove && sq === lastMove.to) idx = missing.findIndex((m) => m.sq === lastMove.from && m.code[0] === code[0]);
    if (idx < 0) {
      let best = 99;
      missing.forEach((m, i) => {
        if (m.code !== code) return;
        const d = Math.max(Math.abs(fileOf(m.sq) - fileOf(sq)), Math.abs(rankOf(m.sq) - rankOf(sq)));
        if (d < best) { best = d; idx = i; }
      });
    }
    if (idx >= 0) { list.push({ id: missing[idx].id, sq, code }); missing.splice(idx, 1); moved++; }
    else list.push({ id: nextId++, sq, code });
  }
  return { list, animate: moved > 0 && moved <= 2 && fresh.length <= 3 };
}

const TONE_CLASS: Record<Tone, string> = { good: 'ann-good', danger: 'ann-danger', control: 'ann-control', key: 'ann-key', plan: 'ann-plan' };

export function Board({ fen, orientation = 'w', interactive = false, onMove, lastMove, annotations = [], select, showCoords = true, showLegal = true, hidePieces = false, allowDraw = true, ariaLabel }: BoardProps) {
  const boardRef = useRef<HTMLDivElement>(null);
  const prevRef = useRef<PieceView[]>([]);
  const { list: pieceList, animate } = useMemo(() => {
    const r = reconcile(prevRef.current, fen, lastMove);
    prevRef.current = r.list;
    return r;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen]);

  const chess = useMemo(() => tryChess(fen), [fen]);
  const legal: Move[] = useMemo(() => (chess && interactive ? chess.moves({ verbose: true }) : []), [chess, interactive]);
  const turn = chess?.turn() ?? 'w';
  const checkSquare = chess && chess.inCheck() ? findKing(chess, turn) : null;

  const [selected, setSelected] = useState<Square | null>(null);
  const [drag, setDrag] = useState<{ from: Square; x: number; y: number; moved: boolean } | null>(null);
  const [promo, setPromo] = useState<{ from: Square; to: Square } | null>(null);
  const [userPrims, setUserPrims] = useState<Prim[]>([]);
  const drawStart = useRef<Square | null>(null);
  // keyboard: a cursor square, a typed move, and what a screen reader is told. Active only when focus came from the keyboard,
  // so that a click on the board does not take the arrow keys away from the page (lessons use them to step).
  const [kbd, setKbd] = useState(false);
  const [cursor, setCursor] = useState<Square | null>(null);
  const [typed, setTyped] = useState('');
  const [say, setSay] = useState('');
  const [kbdError, setKbdError] = useState('');
  const byPointer = useRef(false);

  // a new position: the cursor goes to where the last move ended, so that the reply is the first thing found
  useEffect(() => { setSelected(null); setDrag(null); setPromo(null); setUserPrims([]); setTyped(''); setKbdError(''); if (lastMove) setCursor(lastMove.to); }, [fen]); // eslint-disable-line react-hooks/exhaustive-deps
  // tell a screen reader what just happened on the board
  useEffect(() => {
    if (!kbd || !chess || !lastMove) return;
    const p = chess.get(lastMove.to);
    setSay(`${p ? `${p.color === 'w' ? 'White' : 'Black'} ${PIECE_NAME[p.type]}` : 'Piece'} from ${lastMove.from} to ${lastMove.to}.${chess.isCheckmate() ? ' Checkmate.' : chess.inCheck() ? ' Check.' : ''} ${turn === 'w' ? 'White' : 'Black'} to move.`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fen]);

  const xy = (sq: Square) => (orientation === 'w' ? { x: fileOf(sq), y: 7 - rankOf(sq) } : { x: 7 - fileOf(sq), y: rankOf(sq) });
  const squareAt = (clientX: number, clientY: number): Square | null => {
    const el = boardRef.current;
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const fx = Math.floor(((clientX - r.left) / r.width) * 8), fy = Math.floor(((clientY - r.top) / r.height) * 8);
    if (fx < 0 || fx > 7 || fy < 0 || fy > 7) return null;
    return orientation === 'w' ? toSquare(fx, 7 - fy) : toSquare(7 - fx, fy);
  };

  const destsFrom = (from: Square) => legal.filter((m) => m.from === from);
  const tryUserMove = (from: Square, to: Square): boolean => {
    const options = destsFrom(from).filter((m) => m.to === to);
    if (!options.length) return false;
    if (options.some((m) => m.promotion)) { setPromo({ from, to }); return true; }
    setSelected(null);
    onMove?.({ from, to });
    return true;
  };

  const onPointerDown = (e: RPointerEvent<HTMLDivElement>) => {
    byPointer.current = true; setTimeout(() => { byPointer.current = false; }, 0); // the focus event that this press causes comes before the timer
    if (kbd) { setKbd(false); setTyped(''); setKbdError(''); }
    const sq = squareAt(e.clientX, e.clientY);
    if (!sq) return;
    if (e.button === 2) { if (allowDraw) drawStart.current = sq; return; }
    if (userPrims.length) setUserPrims([]);
    if (select) { select.onToggle(sq); return; }
    if (!interactive || promo) return;
    const piece = chess?.get(sq);
    if (selected && selected !== sq && tryUserMove(selected, sq)) return;
    if (piece && piece.color === turn && destsFrom(sq).length) {
      setSelected(sq);
      const r = boardRef.current!.getBoundingClientRect();
      setDrag({ from: sq, x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, moved: false });
      boardRef.current!.setPointerCapture(e.pointerId);
    } else setSelected(null);
  };
  const onPointerMove = (e: RPointerEvent<HTMLDivElement>) => {
    if (!drag) return;
    const r = boardRef.current!.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    const start = xy(drag.from);
    const moved = drag.moved || Math.abs(x * 8 - (start.x + 0.5)) > 0.35 || Math.abs(y * 8 - (start.y + 0.5)) > 0.35;
    setDrag({ ...drag, x, y, moved });
  };
  const onPointerUp = (e: RPointerEvent<HTMLDivElement>) => {
    if (e.button === 2 && allowDraw && drawStart.current) {
      const end = squareAt(e.clientX, e.clientY);
      const start = drawStart.current;
      drawStart.current = null;
      if (end) {
        const prim: Prim = end === start ? { k: 'ring', sq: start, tone: e.shiftKey ? 'danger' : 'good' } : { k: 'arrow', from: start, to: end, tone: e.shiftKey ? 'danger' : 'good' };
        const key = JSON.stringify(prim);
        setUserPrims((u) => (u.some((p) => JSON.stringify(p) === key) ? u.filter((p) => JSON.stringify(p) !== key) : [...u, prim]));
      }
      return;
    }
    if (!drag) return;
    const sq = squareAt(e.clientX, e.clientY);
    const d = drag;
    setDrag(null);
    if (d.moved && sq && sq !== d.from) { if (!tryUserMove(d.from, sq)) setSelected(null); }
  };

  const usable = interactive || !!select;
  const cursorStart = (): Square => selected ?? lastMove?.to ?? (chess ? findKing(chess, turn) : null) ?? 'e4';
  const promote = (t: 'q' | 'r' | 'b' | 'n') => { if (!promo) return; const pm = promo; setPromo(null); setSelected(null); onMove?.({ from: pm.from, to: pm.to, promotion: t }); };
  /** Enter or Space on the cursor square: toggle it (selection questions), or pick a piece up and put it down */
  const activate = (sq: Square) => {
    if (select) { select.onToggle(sq); setSay(`${sq} ${select.chosen.includes(sq) ? 'removed' : 'chosen'}.`); return; }
    if (!interactive) return;
    if (selected && selected !== sq && tryUserMove(selected, sq)) return;
    if (selected === sq) { setSelected(null); setSay(`${sq} put down.`); return; }
    const piece = chess?.get(sq); const moves = destsFrom(sq);
    if (piece && piece.color === turn && moves.length) { setSelected(sq); setSay(`${PIECE_NAME[piece.type]} on ${sq} picked up. It can go to ${[...new Set(moves.map((m) => m.to))].join(', ')}.`); }
    else { setSelected(null); setSay(selected ? `The ${PIECE_NAME[chess?.get(selected)?.type ?? 'p']} on ${selected} cannot go to ${sq}.` : piece && piece.color === turn ? `The ${PIECE_NAME[piece.type]} on ${sq} has no legal move.` : `${describeSquare(chess, sq)}. Nothing to pick up here.`); }
  };
  /** Enter with text typed: a move (Nf3, exd5, g1f3, O-O), or a square name in a selection question */
  const submitTyped = () => {
    const text = typed.trim(); setTyped('');
    if (select) { if (/^[a-h][1-8]$/i.test(text)) { const sq = text.toLowerCase() as Square; setCursor(sq); activate(sq); } else setKbdError(`“${text}” is not a square. Type one such as e4.`); return; }
    const r = matchTypedMove(text, legal);
    if (r.kind === 'move') { setSelected(null); setKbdError(''); onMove?.({ from: r.move.from, to: r.move.to, promotion: r.move.promotion as BoardMove['promotion'] }); }
    else if (r.kind === 'promotion') { setKbdError(''); setPromo({ from: r.from, to: r.to }); setSay('Choose the piece: Q, R, B or N.'); }
    else if (r.kind === 'ambiguous') setKbdError(`“${text}” fits more than one move: ${r.options.join(' or ')}.`);
    else setKbdError(`No legal move matches “${text}”.`);
  };
  const onKeyDown = (e: RKeyboardEvent<HTMLDivElement>) => {
    if (!usable || !kbd || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target !== e.currentTarget && e.key !== 'Escape' && !promo) return; // a button inside the board has the focus
    const handled = () => { e.preventDefault(); e.stopPropagation(); };
    if (promo) {
      const t = e.key.toLowerCase();
      if (t === 'q' || t === 'r' || t === 'b' || t === 'n') { handled(); promote(t); boardRef.current?.focus(); }
      else if (e.key === 'Escape') { handled(); setPromo(null); boardRef.current?.focus(); }
      return;
    }
    if (e.key.startsWith('Arrow')) {
      handled(); setTyped(''); setKbdError('');
      const from = cursor ?? cursorStart();
      const to = cursor ? stepSquare(from, e.key, orientation) ?? from : from;
      setCursor(to); setSay(describeSquare(chess, to));
    } else if (e.key === 'Enter' || e.key === ' ') {
      handled(); // Space never scrolls the page while the board has the keyboard
      if (typed.trim()) { if (e.key === 'Enter') submitTyped(); } else { const sq = cursor ?? cursorStart(); setCursor(sq); activate(sq); }
    } else if (e.key === 'Escape') {
      if (typed || selected || kbdError) { handled(); setTyped(''); setSelected(null); setKbdError(''); setSay('Cleared.'); }
    } else if (e.key === 'Backspace') {
      if (typed) { handled(); setTyped(typed.slice(0, -1)); }
    } else if (isMoveChar(e.key) && typed.length < 8) {
      handled(); setKbdError(''); setTyped(typed + e.key);
    }
  };
  const dests = selected ? destsFrom(selected) : [];
  const allPrims = [...annotations, ...userPrims];
  const center = (sq: Square) => { const p = xy(sq); return { cx: p.x * 100 + 50, cy: p.y * 100 + 50 }; };
  const description = useMemo(() => {
    if (!chess) return 'Invalid position';
    const names = ALL_SQUARES.map((s) => { const p = chess.get(s); return p ? `${p.color === 'w' ? 'White' : 'Black'} ${PIECE_NAME[p.type]} ${s}` : null; }).filter(Boolean);
    return `${ariaLabel ?? 'Chess position'}. ${turn === 'w' ? 'White' : 'Black'} to move. ${names.join(', ')}.`;
  }, [chess, turn, ariaLabel]);

  return (
    <div className="board-wrap">
      <div
        ref={boardRef}
        className={`board${interactive ? ' is-interactive' : ''}${select ? ' is-select' : ''}${drag?.moved ? ' is-dragging' : ''}`}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={() => setDrag(null)}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={onKeyDown}
        onFocus={(e) => { if (e.target === e.currentTarget && !byPointer.current && usable) { setKbd(true); setCursor((c) => c ?? cursorStart()); } }}
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) { setKbd(false); setTyped(''); setKbdError(''); } }}
        tabIndex={usable ? 0 : undefined}
        role={usable ? 'application' : 'img'} aria-roledescription={usable ? 'chess board' : undefined}
        aria-label={usable ? `${description} ${select ? 'Arrow keys move between squares and Enter chooses a square.' : 'Arrow keys move between squares, Enter picks a piece up and puts it down. Or type a move such as N f 3 and press Enter.'}` : description}
        data-fen={fen} data-testid="board" data-kbd={kbd ? 'on' : undefined}
      >
        <svg className="board-squares" viewBox="0 0 800 800" aria-hidden="true">
          {ALL_SQUARES.map((s) => {
            const p = xy(s);
            const light = (fileOf(s) + rankOf(s)) % 2 === 1;
            return <rect key={s} x={p.x * 100} y={p.y * 100} width={100} height={100} className={light ? 'sq-light' : 'sq-dark'} />;
          })}
          {lastMove && [lastMove.from, lastMove.to].map((s) => { const p = xy(s); return <rect key={'lm' + s} x={p.x * 100} y={p.y * 100} width={100} height={100} className="sq-last" />; })}
          {selected && (() => { const p = xy(selected); return <rect x={p.x * 100} y={p.y * 100} width={100} height={100} className="sq-selected" />; })()}
          {kbd && cursor && (() => { const p = xy(cursor); return <rect x={p.x * 100 + 4} y={p.y * 100 + 4} width={92} height={92} rx={6} className="sq-cursor" data-testid="board-cursor" data-square={cursor} />; })()}
          {checkSquare && (() => { const p = center(checkSquare); return <circle cx={p.cx} cy={p.cy} r={48} className="sq-check" />; })()}
          {allPrims.filter((a) => a.k === 'square').map((a, i) => {
            if (a.k !== 'square') return null;
            const p = xy(a.sq);
            return <rect key={'s' + i} x={p.x * 100} y={p.y * 100} width={100} height={100} className={`ann-square ${TONE_CLASS[a.tone]}`} />;
          })}
          {select?.chosen.map((s) => { const p = xy(s); return <rect key={'sel' + s} x={p.x * 100 + 4} y={p.y * 100 + 4} width={92} height={92} rx={8} className={`ann-chosen ${TONE_CLASS[select.tone ?? 'key']}`} />; })}
          {showCoords && FILES.map((f, i) => <text key={f} x={(orientation === 'w' ? i : 7 - i) * 100 + 92} y={792} className={`coord ${(i + (orientation === 'w' ? 0 : 1)) % 2 === 0 ? 'on-dark' : 'on-light'}`} textAnchor="end">{f}</text>)}
          {showCoords && RANKS.map((r, i) => <text key={r} x={7} y={(orientation === 'w' ? 7 - i : i) * 100 + 24} className={`coord ${(i + (orientation === 'w' ? 0 : 1)) % 2 === 0 ? 'on-dark' : 'on-light'}`}>{r}</text>)}
        </svg>

        {!hidePieces && pieceList.map((p) => {
          const pos = xy(p.sq);
          const dragging = drag && drag.moved && drag.from === p.sq;
          const style = dragging
            ? { transform: `translate(${(drag!.x * 8 - 0.5) * 100}%, ${(drag!.y * 8 - 0.5) * 100}%)`, transition: 'none', zIndex: 5 }
            : { transform: `translate(${pos.x * 100}%, ${pos.y * 100}%)`, transition: animate ? undefined : 'none' };
          return <div key={p.id} className={`piece${dragging ? ' dragging' : ''}`} style={style} data-square={p.sq} data-piece={p.code}><img src={`/pieces/${p.code}.svg`} alt="" draggable={false} /></div>;
        })}

        <svg className="board-overlay" viewBox="0 0 800 800" aria-hidden="true">
          {showLegal && dests.map((m) => { const p = center(m.to); return m.captured ? <circle key={m.to + (m.promotion ?? '')} cx={p.cx} cy={p.cy} r={45} className="legal-capture" /> : <circle key={m.to + (m.promotion ?? '')} cx={p.cx} cy={p.cy} r={14} className="legal-dot" />; })}
          {allPrims.map((a, i) => {
            if (a.k === 'dot') { const p = center(a.sq); return <circle key={i} cx={p.cx} cy={p.cy} r={12} className={`ann-dot ${TONE_CLASS[a.tone]}`} />; }
            if (a.k === 'ring') { const p = center(a.sq); return <circle key={i} cx={p.cx} cy={p.cy} r={44} className={`ann-ring ${TONE_CLASS[a.tone]}`} />; }
            if (a.k === 'square') {
              const p = xy(a.sq);
              const icon = a.icon ?? TONE_ICON[a.tone];
              return (
                <g key={i} className={TONE_CLASS[a.tone]}>
                  {icon && <><circle cx={p.x * 100 + 82} cy={p.y * 100 + 18} r={13} className="ann-badge" /><text x={p.x * 100 + 82} y={p.y * 100 + 24} textAnchor="middle" className="ann-badge-text">{icon}</text></>}
                  {a.label && <text x={p.x * 100 + 50} y={p.y * 100 + 93} textAnchor="middle" className="ann-label">{a.label}</text>}
                </g>
              );
            }
            const s = center(a.from), e = center(a.to);
            const dx = e.cx - s.cx, dy = e.cy - s.cy, len = Math.hypot(dx, dy) || 1;
            const ux = dx / len, uy = dy / len;
            const x1 = s.cx + ux * 28, y1 = s.cy + uy * 28, x2 = e.cx - ux * 38, y2 = e.cy - uy * 38;
            const hx = e.cx - ux * 14, hy = e.cy - uy * 14;
            const head = `${hx},${hy} ${x2 - uy * 22},${y2 + ux * 22} ${x2 + uy * 22},${y2 - ux * 22}`;
            return (
              <g key={i} className={`ann-arrow ${TONE_CLASS[a.tone]}`}>
                <line x1={x1} y1={y1} x2={x2} y2={y2} />
                <polygon points={head} />
                {a.tone === 'danger' && <><circle cx={(x1 + x2) / 2} cy={(y1 + y2) / 2} r={13} className="ann-badge" /><text x={(x1 + x2) / 2} y={(y1 + y2) / 2 + 6} textAnchor="middle" className="ann-badge-text">!</text></>}
                {a.label && <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 16} textAnchor="middle" className="ann-label">{a.label}</text>}
              </g>
            );
          })}
        </svg>

        {promo && (
          <div className="promo" role="dialog" aria-label="Choose promotion piece">
            {(['q', 'r', 'b', 'n'] as const).map((t) => (
              <button key={t} onPointerDown={(e) => e.stopPropagation()} onClick={() => promote(t)} aria-label={`Promote to ${PIECE_NAME[t]}`}>
                <img src={`/pieces/${turn}${t.toUpperCase()}.svg`} alt="" />
              </button>
            ))}
            <button className="promo-cancel" onPointerDown={(e) => e.stopPropagation()} onClick={() => setPromo(null)}>Cancel</button>
          </div>
        )}
      </div>
      {usable && <div className="sr-only" aria-live="polite" data-testid="board-say">{say}</div>}
      {usable && kbd && (
        <div className={`board-kbd${kbdError ? ' is-error' : ''}`} data-testid="board-kbd" role={kbdError ? 'alert' : undefined}>
          {kbdError ? kbdError
            : promo ? 'Promotion: press Q, R, B or N. Esc cancels.'
              : typed ? <><b>{typed}</b> · Enter to {select ? 'choose the square' : 'play'}, Esc to clear</>
                : select ? 'Arrow keys and Enter choose squares, or type a square such as e4 and press Enter.'
                  : 'Type a move (Nf3, exd5, O-O) and press Enter, or use the arrow keys and Enter to pick a piece up and put it down.'}
        </div>
      )}
    </div>
  );
}

export function validFen(fen: string) { return !!tryChess(fen); }
export { Chess };

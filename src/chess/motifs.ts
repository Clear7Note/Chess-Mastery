/**
 * Tactical motif detection from a verified solution line. Conservative on purpose:
 * a motif is only tagged when the line actually cashes it in (e.g. a fork counts only if one of
 * the forked pieces is then captured). Used to tag engine-generated practice and to name missed tactics in game review.
 */
import { Chess, PIECE_VALUE, fileOf, findKing, onBoard, other, pieces, rankOf, toSquare, tryMove, type Color, type Move, type Square } from './core';
import { absolutePins, captureGain, exchangeOn, mobility, pieceAttacks } from './insight';

export type Motif =
  | 'mate-in-1' | 'mate-in-2' | 'mate' | 'back-rank-mate'
  | 'fork' | 'knight-fork' | 'pin' | 'skewer'
  | 'discovered-attack' | 'discovered-check' | 'double-check'
  | 'hanging-piece' | 'remove-defender' | 'deflection' | 'trapped-piece' | 'promotion' | 'material';

export const MOTIF_LABEL: Record<Motif, string> = {
  'mate-in-1': 'Mate in one', 'mate-in-2': 'Mate in two', mate: 'Checkmate', 'back-rank-mate': 'Back-rank mate',
  fork: 'Fork / double attack', 'knight-fork': 'Knight fork', pin: 'Pin', skewer: 'Skewer',
  'discovered-attack': 'Discovered attack', 'discovered-check': 'Discovered check', 'double-check': 'Double check',
  'hanging-piece': 'Hanging piece', 'remove-defender': 'Removing the defender', deflection: 'Deflection / overload',
  'trapped-piece': 'Trapped piece', promotion: 'Promotion', material: 'Winning material',
};

function between(a: Square, b: Square): Square[] | null {
  const df = Math.sign(fileOf(b) - fileOf(a)), dr = Math.sign(rankOf(b) - rankOf(a));
  const dx = Math.abs(fileOf(b) - fileOf(a)), dy = Math.abs(rankOf(b) - rankOf(a));
  if (!(dx === 0 || dy === 0 || dx === dy)) return null;
  const out: Square[] = [];
  let f = fileOf(a) + df, r = rankOf(a) + dr;
  while (f !== fileOf(b) || r !== rankOf(b)) { out.push(toSquare(f, r)); f += df; r += dr; }
  return out;
}

/** First piece behind `through` when looking from `from` along their shared line. */
function behind(c: Chess, from: Square, through: Square): Square | null {
  const df = Math.sign(fileOf(through) - fileOf(from)), dr = Math.sign(rankOf(through) - rankOf(from));
  let f = fileOf(through) + df, r = rankOf(through) + dr;
  while (onBoard(f, r)) { const s = toSquare(f, r); if (c.get(s)) return s; f += df; r += dr; }
  return null;
}

const isSlider = (t: string) => t === 'b' || t === 'r' || t === 'q';
function sliderHits(type: string, from: Square, to: Square): boolean {
  const dx = Math.abs(fileOf(to) - fileOf(from)), dy = Math.abs(rankOf(to) - rankOf(from));
  const diag = dx === dy && dx > 0, orth = (dx === 0) !== (dy === 0);
  return type === 'q' ? diag || orth : type === 'b' ? diag : type === 'r' ? orth : false;
}

export function detectMotifs(fen: string, solution: string[]): Motif[] {
  const tags = new Set<Motif>();
  const c0 = new Chess(fen);
  const solver: Color = c0.turn(), opp = other(solver);
  const c = new Chess(fen);
  const moves: Move[] = [];
  const fens: string[] = [fen];
  for (const u of solution) { const m = tryMove(c, u); if (!m) break; moves.push(m); fens.push(c.fen()); }
  if (!moves.length) return [];
  const m1 = moves[0];
  const p1 = new Chess(fens[1]);
  const solverMoves = moves.filter((_, i) => i % 2 === 0);
  const laterCaptureSquares = solverMoves.slice(1).filter((m) => m.captured).map((m) => m.to);

  // --- mates
  if (c.isCheckmate() && c.turn() === opp) {
    const n = solverMoves.length;
    tags.add(n === 1 ? 'mate-in-1' : n === 2 ? 'mate-in-2' : 'mate');
    const last = moves[moves.length - 1];
    const k = findKing(c, opp)!;
    const backRank = opp === 'w' ? 0 : 7;
    if (rankOf(k) === backRank && (last.piece === 'r' || last.piece === 'q') && rankOf(last.to) === backRank) {
      const fwd = opp === 'w' ? 1 : -1;
      const front = [-1, 0, 1].map((d) => fileOf(k) + d).filter((f) => f >= 0 && f < 8).map((f) => c.get(toSquare(f, backRank + fwd)));
      if (front.every((p) => p && p.color === opp)) tags.add('back-rank-mate');
    }
  }
  if (solverMoves.some((m) => m.promotion)) tags.add('promotion');

  // --- discovered attacks (a friendly slider now hits something through the vacated square)
  let discoveredCheck = false;
  for (const s of pieces(p1, solver)) {
    if (!isSlider(s.type) || s.square === m1.to) continue;
    const line = pieceAttacks(p1, s.square).filter((t) => !pieceAttacks(c0, s.square).includes(t));
    for (const t of line) {
      const path = between(s.square, t);
      if (!path || !path.includes(m1.from)) continue;
      const target = p1.get(t);
      if (!target || target.color !== opp) continue;
      if (target.type === 'k') { discoveredCheck = true; tags.add('discovered-check'); }
      else if ((PIECE_VALUE[target.type] > PIECE_VALUE[s.type] || !p1.attackers(t, opp).length) && (laterCaptureSquares.includes(t) || solverMoves.slice(1).some((m) => m.captured))) tags.add('discovered-attack');
    }
  }
  if (discoveredCheck && pieceAttacks(p1, m1.to).includes(findKing(p1, opp)!)) tags.add('double-check');

  // --- fork: the moved piece attacks two or more worthwhile targets, and one of them falls
  if (!c.isCheckmate() || solverMoves.length > 1) {
    const mover = p1.get(m1.to);
    if (mover) {
      const targets = pieceAttacks(p1, m1.to).filter((t) => {
        const o = p1.get(t);
        if (!o || o.color !== opp) return false;
        return o.type === 'k' || PIECE_VALUE[o.type] > PIECE_VALUE[mover.type] || !p1.attackers(t, opp).length;
      });
      if (targets.length >= 2 && solverMoves.slice(1).some((m) => m.captured && targets.includes(m.to) && m.from === m1.to)) {
        tags.add('fork');
        if (mover.type === 'n') tags.add('knight-fork');
      }
    }
  }

  // --- pin / skewer created by the first move
  const mv = p1.get(m1.to);
  if (mv && isSlider(mv.type)) {
    for (const t of pieceAttacks(p1, m1.to)) {
      const front = p1.get(t);
      if (!front || front.color !== opp) continue;
      const b = behind(p1, m1.to, t);
      const back = b ? p1.get(b) : null;
      if (!b || !back || back.color !== opp || !sliderHits(mv.type, m1.to, b)) continue;
      if (front.type !== 'k' && PIECE_VALUE[back.type] > PIECE_VALUE[front.type] && laterCaptureSquares.includes(t)) tags.add('pin');
      if ((front.type === 'k' || PIECE_VALUE[front.type] > PIECE_VALUE[back.type]) && solverMoves.slice(1).some((m) => m.captured && m.to === b && m.from === m1.to)) tags.add('skewer');
    }
  }
  // --- attacking or capturing something that an absolutely pinned piece cannot defend / a pinned piece itself
  const pinsBefore = absolutePins(c0, opp);
  if (pinsBefore.length) {
    const pinnedSquares = pinsBefore.map((p) => p.pinned);
    if (solverMoves.some((m) => m.captured && pinnedSquares.includes(m.to))) tags.add('pin');
    if (m1.captured && c0.attackers(m1.to, opp).some((d) => pinnedSquares.includes(d)) && captureGain(c0, m1) <= 0 && solverMoves.length === 1) tags.add('pin');
  }

  // --- removing the defender / deflection
  if (moves.length >= 3) {
    const m3 = moves[2];
    if (m3.captured && m3.to !== m1.to) {
      if (m1.captured && pieceAttacks(c0, m1.to).includes(m3.to) && c0.get(m3.to)?.color === opp) tags.add('remove-defender');
      const m2 = moves[1];
      const before2 = new Chess(fens[1]);
      if (!m1.captured && m2.piece !== 'k' && pieceAttacks(before2, m2.from).includes(m3.to) && !pieceAttacks(new Chess(fens[2]), m2.to).includes(m3.to)) tags.add('deflection');
    }
    if (c.isCheckmate() && moves[1].captured && moves[1].to === m1.to && !m1.san.includes('+') === false) {
      // a checking sacrifice that drags a guard away before mate
      const guardBefore = pieceAttacks(new Chess(fens[1]), moves[1].from);
      if (guardBefore.includes(moves[2].to)) tags.add('deflection');
    }
  }

  // --- trapped piece: first move attacks a piece with no safe retreat, which is then won
  if (!m1.captured && solverMoves.length >= 2) {
    for (const t of pieceAttacks(p1, m1.to)) {
      const o = p1.get(t);
      if (!o || o.color !== opp || o.type === 'k' || o.type === 'p') continue;
      if (!laterCaptureSquares.includes(t)) continue;
      const safe = mobility(p1, t, false).filter((s) => {
        const probe = new Chess(p1.fen());
        const mm = tryMove(probe, { from: t, to: s, promotion: 'q' });
        if (!mm) return false;
        return exchangeOn(probe, s, solver) < PIECE_VALUE[o.type] - (mm.captured ? PIECE_VALUE[mm.captured] : 0);
      });
      if (!safe.length && !tags.has('fork') && !tags.has('pin')) tags.add('trapped-piece');
    }
  }

  // --- simply taking a loose piece
  if (m1.captured && solverMoves.length === 1 && !c.isCheckmate() && captureGain(c0, m1) >= 2) tags.add('hanging-piece');

  if (!tags.size || (tags.size === 1 && tags.has('promotion'))) tags.add('material');
  return [...tags];
}

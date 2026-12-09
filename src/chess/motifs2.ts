/**
 * Detection of the second-stage tactical ideas from a verified solution line.
 *
 * Like motifs.ts this is conservative: an idea is tagged only when the line shows the whole mechanism
 * (the sacrifice is accepted, the cut-off piece is then taken, the recapture really is delayed and then made).
 * A position that merely looks like the idea is not tagged. Used to tag the practice bank.
 */
import { Chess, PIECE_VALUE, fileOf, findKing, onBoard, other, rankOf, toSquare, tryMove, type Color, type Move, type Square } from './core';
import { pieceAttacks } from './insight';

export type AdvancedMotif = 'decoy' | 'interference' | 'clearance' | 'zwischenzug' | 'smothered-mate' | 'greek-gift' | 'exchange-sacrifice';

export const ADVANCED_MOTIF_LABEL: Record<AdvancedMotif, string> = {
  decoy: 'Decoy', interference: 'Interference', clearance: 'Clearance sacrifice', zwischenzug: 'In-between move',
  'smothered-mate': 'Smothered mate', 'greek-gift': 'Greek gift', 'exchange-sacrifice': 'Exchange sacrifice',
};
export const ADVANCED_MOTIFS = Object.keys(ADVANCED_MOTIF_LABEL) as AdvancedMotif[];

const isSlider = (t: string) => t === 'b' || t === 'r' || t === 'q';
function between(a: Square, b: Square): Square[] {
  const dx = Math.abs(fileOf(b) - fileOf(a)), dy = Math.abs(rankOf(b) - rankOf(a));
  if (!(dx === 0 || dy === 0 || dx === dy)) return [];
  const df = Math.sign(fileOf(b) - fileOf(a)), dr = Math.sign(rankOf(b) - rankOf(a));
  const out: Square[] = [];
  let f = fileOf(a) + df, r = rankOf(a) + dr;
  while (f !== fileOf(b) || r !== rankOf(b)) { out.push(toSquare(f, r)); f += df; r += dr; }
  return out;
}
const val = (m: Move) => PIECE_VALUE[m.piece];
const taken = (m: Move) => (m.captured ? PIECE_VALUE[m.captured] : 0);

/**
 * @param fen       position with the solver to move
 * @param solution  verified line in UCI, solver first
 * @param pre       the move the opponent made to reach `fen`, when known (needed for one form of in-between move)
 */
export function detectAdvancedMotifs(fen: string, solution: string[], pre?: { fen: string; blunder: string }): AdvancedMotif[] {
  const tags = new Set<AdvancedMotif>();
  const c0 = new Chess(fen);
  const solver: Color = c0.turn(), opp = other(solver);
  const c = new Chess(fen);
  const moves: Move[] = [];
  const fens: string[] = [fen];
  for (const u of solution) { const m = tryMove(c, u); if (!m) break; moves.push(m); fens.push(c.fen()); }
  if (!moves.length) return [];
  const [m1, m2, m3] = moves;
  const mate = c.isCheckmate() && c.turn() === opp;
  const solverMoves = moves.filter((_, i) => i % 2 === 0);
  const laterSolver = solverMoves.slice(1);
  const wins = mate || laterSolver.some((m) => taken(m) >= 3 || m.promotion);

  // --- smothered mate: a knight mates, and every square next to the king is filled by the king's own pieces
  if (mate) {
    const last = moves[moves.length - 1];
    const k = findKing(c, opp)!;
    if (last.piece === 'n' && !last.promotion) {
      let smothered = true, neighbours = 0;
      for (let df = -1; df <= 1; df++) for (let dr = -1; dr <= 1; dr++) {
        if (!df && !dr) continue;
        const f = fileOf(k) + df, r = rankOf(k) + dr;
        if (!onBoard(f, r)) continue;
        neighbours++;
        const p = c.get(toSquare(f, r));
        if (!p || p.color !== opp) smothered = false;
      }
      // the knight must be the only piece giving check, otherwise it is a double-check mate, not a smothered one
      if (smothered && neighbours >= 3 && c.attackers(k, solver).length === 1) tags.add('smothered-mate');
    }
  }

  // --- Greek gift: the bishop takes the h-pawn with check against a king castled short, and the king takes it
  {
    const sq = solver === 'w' ? 'h7' : 'h2', home = solver === 'w' ? 'g8' : 'g1';
    // only the accepted sacrifice followed by a knight or queen check counts: a bishop that takes the pawn and is left alone has simply won a pawn
    if (m1.piece === 'b' && m1.to === sq && m1.captured === 'p' && findKing(c0, opp) === home && m1.san.includes('+')
      && m2?.piece === 'k' && m2.to === sq && m3 && (m3.piece === 'n' || m3.piece === 'q') && m3.san.includes('+')) tags.add('greek-gift');
  }

  if (m2 && m3) {
    const accepted = m2.to === m1.to && !!m2.captured;            // the opponent took the piece that just moved
    const given = val(m1) - taken(m1);                            // what the first move gave up on that square

    // --- exchange sacrifice: a rook takes a minor piece, is taken back, and the line still wins
    if (m1.piece === 'r' && (m1.captured === 'n' || m1.captured === 'b') && accepted && wins) tags.add('exchange-sacrifice');

    // --- decoy: a sacrifice taken by the king or queen, which is then hit on the square it was dragged to
    if (accepted && given >= 2 && (m2.piece === 'k' || m2.piece === 'q') && wins) {
      const p3 = new Chess(fens[3]);
      // for a queen, taking her at once on that square is a pin or a plain exchange, not a decoy: the next move must hit her from elsewhere and win her later
      if (m2.piece === 'k' ? m3.san.includes('+') || m3.san.includes('#') : m3.to !== m1.to && p3.attackers(m1.to, solver).length > 0 && laterSolver.slice(1).some((m) => m.captured === 'q')) tags.add('decoy');
    }

    // --- clearance: the sacrificed piece stood on, or in the way to, the square another piece uses next
    if (accepted && given >= 1 && m3.from !== m1.to && m3.to !== m1.to && wins) { // a recapture on the same square is a battery, not a clearance
      const p2 = new Chess(fens[2]);
      const mover = p2.get(m3.from);
      const through = mover && isSlider(mover.type) ? between(m3.from, m3.to) : [];
      if (m3.to === m1.from || through.includes(m1.from)) tags.add('clearance');
    }

    // --- interference: the first move lands between an enemy line piece and something it guarded, which is then taken
    if (!m1.san.includes('#')) {
      const p1 = new Chess(fens[1]);
      for (const cap of laterSolver) {
        if (!cap.captured || cap.to === m1.to) continue;
        const target = c0.get(cap.to);
        if (!target || target.color !== opp) continue;
        for (const d of c0.attackers(cap.to, opp)) {
          const dp = c0.get(d);
          if (!dp || !isSlider(dp.type) || !between(d, cap.to).includes(m1.to)) continue;
          // the guard is still there after the first move, but its line to the target is now blocked
          if (p1.get(d)?.type === dp.type && !pieceAttacks(p1, d).includes(cap.to) && m2.from !== cap.to) tags.add('interference');
        }
      }
    }

    // --- in-between move, inside the line: the opponent captures, the solver could take back but first plays
    //     a check or a bigger capture elsewhere, and takes back on that square afterwards
    for (let i = 1; i + 3 < moves.length + 1; i += 2) {
      const oppCap = moves[i], mid = moves[i + 1], back = moves[i + 3];
      if (!oppCap?.captured || !mid || !back) continue;
      const canRetake = new Chess(fens[i + 1]).moves({ verbose: true }).some((m) => m.to === oppCap.to && m.captured);
      if (canRetake && mid.to !== oppCap.to && (mid.san.includes('+') || taken(mid) > 0) && back.captured && back.to === oppCap.to) tags.add('zwischenzug');
    }
  }

  // --- in-between move, at the start: the opponent has just captured, and the solver delays the recapture
  if (pre && m3) {
    const before = new Chess(pre.fen);
    const blunder = tryMove(before, pre.blunder);
    if (blunder?.captured) {
      const canRetake = c0.moves({ verbose: true }).some((m) => m.to === blunder.to && m.captured);
      if (canRetake && m1.to !== blunder.to && (m1.san.includes('+') || taken(m1) > 0) && laterSolver.some((m) => m.captured && m.to === blunder.to)) tags.add('zwischenzug');
    }
  }

  return [...tags];
}

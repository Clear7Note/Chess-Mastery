import { describe, expect, it } from 'vitest';
import { between, describeGuards, pawnGuards, pawnMoveReason, pawnMoveView } from '../../src/chess/pawnmove';

describe('what a pawn gives up when it moves', () => {
  it('a pawn guards the two squares diagonally in front of it, and fewer on the edge', () => {
    expect(pawnGuards('e2', 'w')).toEqual(['d3', 'f3']);
    expect(pawnGuards('e7', 'b')).toEqual(['d6', 'f6']);
    expect(pawnGuards('a2', 'w')).toEqual(['b3']);
    expect(pawnGuards('h7', 'b')).toEqual(['g6']);
  });
  it('lists the squares between two squares on a line, and nothing otherwise', () => {
    expect(between('b5', 'e5')).toEqual(['c5', 'd5']);
    expect(between('h5', 'e8')).toEqual(['g6', 'f7']);
    expect(between('a1', 'b3')).toEqual([]);
  });
  it('names the piece a pawn was defending before it moved', () => {
    const v = pawnMoveView('r1bqr2k/1ppnppb1/2n4p/pB1p2p1/3P4/P1P1PNBP/1PQ2PP1/RN3RK1 b - - 0 14', 'b7b6')!;
    expect(v.before).toEqual([{ square: 'a6', piece: undefined }, { square: 'c6', piece: 'knight' }]);
    expect(describeGuards(v)).toMatch(/the knight on c6/);
    expect(describeGuards(v)).toMatch(/cannot go back/);
  });
  it('is not defined for a move that is not a pawn move', () => {
    expect(pawnMoveView('rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2', 'b8c6')).toBeNull();
  });
  it('recognises a reply that takes the piece the pawn was defending', () => {
    const r = pawnMoveReason('r1bqr2k/1ppnppb1/2n4p/pB1p2p1/3P4/P1P1PNBP/1PQ2PP1/RN3RK1 b - - 0 14', 'b7b6', ['b5c6']);
    expect(r?.cls).toBe('unguarded-piece');
    expect(r?.text).toMatch(/Bxc6 takes the knight on c6/);
  });
  it('recognises a reply that lands on a square the pawn used to guard', () => {
    const r = pawnMoveReason('2krr3/2p2pp1/p1n2q2/1p3b2/2Bpp2p/B6P/PPP1QPP1/3RNRK1 w - - 0 17', 'c2c3', ['d4d3']);
    expect(r?.cls).toBe('unguarded-square');
  });
  it('recognises a line that the pawn was closing: a later move along the rank it left', () => {
    const r = pawnMoveReason('r1bqk2r/1pp2pp1/7p/p2pb3/2P4P/PQ1BP3/1P1N1PP1/2R1K2R b K - 1 15', 'd5d4', ['b3b5', 'e8f8', 'b5e5']);
    expect(r?.cls).toBe('opened-line');
    expect(r?.text).toMatch(/Qxe5 runs through d5/);
  });
  it('recognises a check along a diagonal the pawn used to close', () => {
    const r = pawnMoveReason('rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2', 'f7f6', ['f3e5', 'f6e5', 'd1h5']);
    expect(r?.cls).toBe('opened-line');
    expect(r?.text).toMatch(/Qh5\+ gives check along a line that ran through f7/);
  });
  it('says nothing when the line against the move has no connection with the pawn', () => {
    // a rook's pawn moves on the other wing while a knight is simply taken
    expect(pawnMoveReason('r1bqr2k/1ppnppb1/2n4p/pB1p2p1/3P4/P1P1PNBP/1PQ2PP1/RN3RK1 b - - 0 14', 'a5a4', ['f3g5'])).toBeNull();
  });
});

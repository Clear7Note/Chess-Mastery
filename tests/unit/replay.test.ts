import { describe, expect, it } from 'vitest';
import { Chess, START_FEN } from '../../src/chess/core';
import { linePlies, plyLabel, plyLast, plyOf, uciPlies } from '../../src/ui/Replay';

describe('the replay of moves made on a board', () => {
  it('numbers a move by the position it was played from', () => {
    expect(plyLabel(START_FEN, 'e4')).toBe('1.e4');
    expect(plyLabel('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1', 'e5')).toBe('1…e5');
    expect(plyLabel('8/8/4k3/8/4K3/8/8/R7 w - - 0 37', 'Ra6+')).toBe('37.Ra6+');
    expect(plyLabel('8/8/4k3/8/4K3/8/8/R7 b - - 0 37', 'Kd7')).toBe('37…Kd7');
  });

  it('starts with the position itself and adds one entry for each move of a line', () => {
    const plies = linePlies(START_FEN, ['e4', 'e5', 'Nf3']);
    expect(plies.map((p) => p.label)).toEqual(['Position', '1.e4', '1…e5', '2.Nf3']);
    expect(plies[0].fen).toBe(START_FEN);
    expect(plyLast(plies[0])).toBeNull();
    expect(plyLast(plies[3])).toEqual({ from: 'g1', to: 'f3' });
    // each entry holds the position after its move
    const c = new Chess();
    for (const [i, san] of ['e4', 'e5', 'Nf3'].entries()) { c.move(san); expect(plies[i + 1].fen).toBe(c.fen()); }
  });

  it('reads a line given as from-to moves, promotions included', () => {
    const plies = uciPlies('8/4P1k1/8/8/8/8/8/4K3 w - - 0 1', ['e7e8q', 'g7f6']);
    expect(plies.map((p) => p.label)).toEqual(['Position', '1.e8=Q', '1…Kf6']);
    expect(plies[1].fen.startsWith('4Q3/6k1')).toBe(true);
  });

  it('stops at the first move that cannot be played, and keeps what came before it', () => {
    expect(linePlies(START_FEN, ['e4', 'Ke3', 'Nf3']).map((p) => p.label)).toEqual(['Position', '1.e4']);
    expect(uciPlies(START_FEN, ['e2e4', 'e2e4']).map((p) => p.label)).toEqual(['Position', '1.e4']);
    expect(uciPlies('not a position', ['e2e4'])).toHaveLength(1);
  });

  it('labels a move with who made it when that is given', () => {
    const m = new Chess().move('d4');
    expect(plyOf(m, 'You')).toEqual({ fen: m.after, label: '1.d4', from: 'd2', to: 'd4', who: 'You' });
    expect(plyOf(m).who).toBeUndefined();
  });
});

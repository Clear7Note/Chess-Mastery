import { describe, expect, it } from 'vitest';
import { Chess, START_FEN, fenAfter, gameStatus, normSan, playLine, sanTokens, tryMove, uciLineToSan, uciOf, validatePosition } from '../../src/chess/core';

describe('position validation', () => {
  it('accepts the starting position', () => expect(validatePosition(START_FEN).ok).toBe(true));
  it('rejects malformed FEN', () => expect(validatePosition('not a fen').ok).toBe(false));
  it('rejects a position where the side not to move is in check', () => {
    // White to move, but the black king on e8 is attacked by the rook on e1
    const r = validatePosition('4k3/8/8/8/8/8/8/4RK2 w - - 0 1');
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/check/i);
  });
  it('rejects a pawn on the back rank', () => expect(validatePosition('P3k3/8/8/8/8/8/8/4K3 w - - 0 1').ok).toBe(false));
});

describe('playing lines', () => {
  it('plays a legal SAN line and returns every intermediate position', () => {
    const r = playLine(START_FEN, 'e4 e5 Nf3 Nc6 Bc4');
    expect(r.ok).toBe(true);
    expect(r.moves.map((m) => m.san)).toEqual(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4']);
    expect(r.fens).toHaveLength(6);
  });
  it('accepts numbered move text', () => {
    expect(sanTokens('1.e4 e5 2.Nf3 Nc6')).toEqual(['e4', 'e5', 'Nf3', 'Nc6']);
    expect(fenAfter('1.e4 e5 2.Nf3')).toContain(' b ');
  });
  it('reports the first illegal move without throwing', () => {
    const r = playLine(START_FEN, ['e4', 'e5', 'Ke3']);
    expect(r.ok).toBe(false);
    expect(r.error).toContain('Ke3');
    expect(r.moves).toHaveLength(2);
  });
  it('enforces pins: a pinned knight may not move', () => {
    // Black knight on e7 is pinned to the king on e8 by the rook on e1
    const c = new Chess('4k3/4n3/8/8/8/8/8/4RK2 b - - 0 1');
    expect(tryMove(c, 'Nc6')).toBeNull();
    expect(tryMove(c, 'Kd7')).not.toBeNull();
  });
  it('handles castling, en passant and promotion', () => {
    expect(playLine(START_FEN, 'e4 e5 Nf3 Nc6 Bc4 Bc5 O-O').ok).toBe(true);
    const ep = playLine(START_FEN, 'e4 a6 e5 d5 exd6');
    expect(ep.ok).toBe(true);
    expect(ep.moves[4].flags).toContain('e');
    const promo = playLine('8/P6k/8/8/8/8/8/K7 w - - 0 1', ['a8=Q']);
    expect(promo.ok).toBe(true);
    expect(uciOf(promo.moves[0])).toBe('a7a8q');
  });
  it('converts UCI lines to SAN', () => expect(uciLineToSan(START_FEN, ['e2e4', 'e7e5', 'g1f3'])).toEqual(['e4', 'e5', 'Nf3']));
  it('normalises SAN decorations', () => {
    expect(normSan('Nxe5+!')).toBe('Nxe5');
    expect(normSan('0-0')).toBe('O-O');
  });
});

describe('game status', () => {
  it('recognises checkmate', () => {
    const s = gameStatus(new Chess(fenAfter('1.f3 e5 2.g4 Qh4#')));
    expect(s.over).toBe(true);
    expect(s.result).toBe('0-1');
  });
  it('recognises stalemate as a draw', () => {
    const s = gameStatus(new Chess('7k/8/6Q1/8/8/8/8/6K1 b - - 0 1'));
    expect(s.over).toBe(true);
    expect(s.result).toBe('1/2-1/2');
  });
  it('a normal position is not over', () => expect(gameStatus(new Chess(START_FEN)).over).toBe(false));
});

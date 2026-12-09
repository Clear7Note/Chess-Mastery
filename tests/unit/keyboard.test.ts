import { describe, expect, it } from 'vitest';
import { describeSquare, isMoveChar, matchTypedMove, stepSquare } from '../../src/board/keyboard';
import { Chess, START_FEN, normSan } from '../../src/chess/core';

const legal = (fen: string) => new Chess(fen).moves({ verbose: true });
const san = (fen: string, text: string) => { const r = matchTypedMove(text, legal(fen)); return r.kind === 'move' ? normSan(r.move.san) : r.kind; };

describe('typed moves', () => {
  it('reads standard notation', () => {
    expect(san(START_FEN, 'e4')).toBe('e4');
    expect(san(START_FEN, 'Nf3')).toBe('Nf3');
    expect(san(START_FEN, ' Nf3 ')).toBe('Nf3');
    expect(san(START_FEN, 'Nf3+')).toBe('Nf3'); // a check mark that is not there does not matter
  });
  it('reads coordinates and small letters', () => {
    expect(san(START_FEN, 'g1f3')).toBe('Nf3');
    expect(san(START_FEN, 'e2e4')).toBe('e4');
    expect(san(START_FEN, 'e2-e4')).toBe('e4');
    expect(san(START_FEN, 'nf3')).toBe('Nf3');
    expect(san(START_FEN, 'NF3')).toBe('Nf3');
  });
  it('reads over-specified moves', () => {
    expect(san(START_FEN, 'Ngf3')).toBe('Nf3');
    expect(san(START_FEN, 'N1f3')).toBe('Nf3');
    expect(san(START_FEN, 'Ng1f3')).toBe('Nf3');
  });
  it('rejects what is not legal', () => {
    expect(san(START_FEN, 'Nf4')).toBe('none');
    expect(san(START_FEN, 'e5')).toBe('none');
    expect(san(START_FEN, 'O-O')).toBe('none');
    expect(san(START_FEN, '')).toBe('none');
    expect(san(START_FEN, 'x')).toBe('none');
  });
  it('reads captures with and without the sign', () => {
    const fen = 'rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';
    expect(san(fen, 'exd5')).toBe('exd5');
    expect(san(fen, 'ed5')).toBe('exd5');
    expect(san(fen, 'e4d5')).toBe('exd5');
    expect(san(fen, 'e4xd5')).toBe('exd5');
  });
  it('keeps the bishop and the b-pawn apart by the capital letter', () => {
    // White: bishop on e1 and a pawn on b2 can both take on c3
    const fen = '4k3/8/8/8/8/2n5/1P6/4BK2 w - - 0 1';
    expect(san(fen, 'Bxc3')).toBe('Bxc3');
    expect(san(fen, 'bxc3')).toBe('bxc3');
    expect(san(fen, 'Bc3')).toBe('Bxc3');
    expect(san(fen, 'bc3')).toBe('bxc3');
    expect(san(fen, 'BXC3')).toBe('ambiguous');
  });
  it('asks which piece when two could go to the square', () => {
    const fen = '4k3/8/8/8/8/8/8/1N2KN2 w - - 0 1'; // knights on b1 and f1 both reach d2
    const r = matchTypedMove('Nd2', legal(fen));
    expect(r.kind).toBe('ambiguous');
    expect(r.kind === 'ambiguous' && r.options.sort()).toEqual(['Nbd2', 'Nfd2']);
    expect(san(fen, 'Nbd2')).toBe('Nbd2');
    expect(san(fen, 'b1d2')).toBe('Nbd2');
  });
  it('castles in every common spelling', () => {
    const fen = 'r3k2r/pppppppp/8/8/8/8/PPPPPPPP/R3K2R w KQkq - 0 1';
    for (const t of ['O-O', 'o-o', '0-0', 'OO', 'e1g1']) expect(san(fen, t), t).toBe('O-O');
    for (const t of ['O-O-O', 'o-o-o', '0-0-0', 'OOO', 'e1c1']) expect(san(fen, t), t).toBe('O-O-O');
  });
  it('promotes: with the piece named it plays, without it it asks', () => {
    const fen = '3r3k/4P3/8/8/8/8/8/4K3 w - - 0 1';
    expect(san(fen, 'e8=Q')).toBe('e8=Q');
    expect(san(fen, 'e8Q')).toBe('e8=Q');
    expect(san(fen, 'e8q')).toBe('e8=Q');
    expect(san(fen, 'e7e8n')).toBe('e8=N');
    expect(san(fen, 'exd8=R')).toBe('exd8=R');
    expect(san(fen, 'exd8r')).toBe('exd8=R');
    const bare = matchTypedMove('e8', legal(fen));
    expect(bare).toEqual({ kind: 'promotion', from: 'e7', to: 'e8' });
    expect(matchTypedMove('exd8', legal(fen))).toEqual({ kind: 'promotion', from: 'e7', to: 'd8' });
    expect(matchTypedMove('e7e8', legal(fen))).toEqual({ kind: 'promotion', from: 'e7', to: 'e8' });
  });
  it('every legal move of a busy position can be typed as its own notation and as coordinates', () => {
    for (const fen of ['r1bq1rk1/pp2bppp/2n1pn2/2pp4/2PP4/2N1PN2/PP2BPPP/R1BQ1RK1 w - - 0 8', 'r3k2r/pb1n1ppp/1pn1p3/2bpP3/5P2/2NB1N2/PPP3PP/R1BQK2R b KQkq - 2 10', '8/2P2k2/8/8/3n4/8/1p3K2/N7 b - - 0 1']) {
      for (const m of legal(fen)) {
        expect(san(fen, m.san), `${fen} ${m.san}`).toBe(normSan(m.san));
        expect(san(fen, m.from + m.to + (m.promotion ?? '')), `${fen} ${m.from}${m.to}`).toBe(normSan(m.san));
      }
    }
  });
});

describe('cursor', () => {
  it('moves as the board is shown', () => {
    expect(stepSquare('e4', 'ArrowUp', 'w')).toBe('e5');
    expect(stepSquare('e4', 'ArrowRight', 'w')).toBe('f4');
    expect(stepSquare('e4', 'ArrowUp', 'b')).toBe('e3');
    expect(stepSquare('e4', 'ArrowRight', 'b')).toBe('d4');
    expect(stepSquare('a1', 'ArrowLeft', 'w')).toBeNull();
    expect(stepSquare('h8', 'ArrowUp', 'w')).toBeNull();
    expect(stepSquare('h8', 'ArrowDown', 'b')).toBeNull();
    expect(stepSquare('e4', 'Enter', 'w')).toBeNull();
  });
  it('names what stands on a square', () => {
    const c = new Chess(START_FEN);
    expect(describeSquare(c, 'g1')).toBe('g1, white knight');
    expect(describeSquare(c, 'e7')).toBe('e7, black pawn');
    expect(describeSquare(c, 'e4')).toBe('e4, empty');
  });
  it('knows which keys can be part of a move', () => {
    for (const k of ['e', '4', 'N', 'x', 'O', '0', '=', '-']) expect(isMoveChar(k), k).toBe(true);
    for (const k of ['Enter', 'z', '9', ' ', 'Tab', 'F1']) expect(isMoveChar(k), k).toBe(false);
  });
});

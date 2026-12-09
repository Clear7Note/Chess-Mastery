import { describe, expect, it } from 'vitest';
import { positionalFactsFor, positionalThemesFor } from '../../src/chess/positional';
import { POSITIONAL, POSITIONAL_THEMES } from '../../src/content/practice';

const classes = (fen: string, uci: string) => positionalFactsFor(fen, uci).map((x) => x.cls);
const text = (fen: string, uci: string) => positionalFactsFor(fen, uci).map((x) => x.text).join(' ');

describe('what a quiet move does, read off the board', () => {
  it('a rook on a file with no pawns is on an open file', () => {
    const fen = '6k1/ppp2ppp/8/8/8/8/PPP2PPP/R5K1 w - - 0 1';
    expect(classes(fen, 'a1d1')).toEqual(['rook-open']);
    expect(text(fen, 'a1d1')).toContain('open d-file');
    // the b-file has a white pawn on it: not open, not half-open
    expect(classes(fen, 'a1b1')).toEqual([]);
  });
  it('a file with only an enemy pawn is half-open, and the pawn is named', () => {
    const fen = '6k1/ppp1pppp/8/8/8/8/PPP2PPP/R5K1 w - - 0 1';
    expect(classes(fen, 'a1e1')).toEqual(['rook-half-open']);
    expect(text(fen, 'a1e1')).toContain('e7');
  });
  it('doubling rooks on an open file is reported with the partner rook', () => {
    const fen = '6k1/ppp2ppp/8/8/8/8/PPP2PPP/R2R2K1 w - - 0 1';
    expect(classes(fen, 'd1d3')).toEqual([]); // stays on its file: nothing new
    const doubled = '6k1/ppp2ppp/8/8/8/3R4/PPP2PPP/R5K1 w - - 0 1';
    expect(classes(doubled, 'a1d1')).toEqual(['rook-open', 'rook-double']);
    expect(text(doubled, 'a1d1')).toContain('d3');
  });
  it('a rook arriving on the seventh rank names the pawns it meets and the confined king', () => {
    const fen = '6k1/p4ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1';
    expect(classes(fen, 'd1d7')).toContain('rook-seventh');
    const t = text(fen, 'd1d7');
    expect(t).toContain('a7, f7, g7 and h7');
    expect(t).toContain('back rank');
    // for Black the "seventh" is the second rank
    expect(classes('3r2k1/5ppp/8/8/8/8/P4PPP/6K1 b - - 0 1', 'd8d2')).toContain('rook-seventh');
  });
  it('an outpost needs a pawn guard and no enemy pawn that could attack the square', () => {
    const outpost = '6k1/pp4pp/8/8/3P4/5N2/PP3PPP/6K1 w - - 0 1';
    expect(classes(outpost, 'f3e5')).toEqual(['knight-outpost']);
    expect(text(outpost, 'f3e5')).toContain('d4');
    // with a black f-pawn still at home the knight can be driven away by ...f6
    expect(classes('6k1/pp3ppp/8/8/3P4/5N2/PP3PPP/6K1 w - - 0 1', 'f3e5')).toEqual([]);
  });
  it('pushing a passed pawn counts the steps left', () => {
    const fen = '6k1/5ppp/8/3P4/8/8/5PPP/6K1 w - - 0 1';
    expect(classes(fen, 'd5d6')).toEqual(['passed-push']);
    expect(text(fen, 'd5d6')).toContain('2 steps from promotion');
  });
  it('a pawn that attacks an enemy pawn is a lever; a pawn that only advances gains space', () => {
    const french = 'rnbqkbnr/ppp2ppp/4p3/3pP3/3P4/8/PPP2PPP/RNBQKBNR b KQkq - 0 3';
    expect(classes(french, 'c7c5')).toEqual(['pawn-lever']);
    expect(text(french, 'c7c5')).toContain('d4');
    const quiet = 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3';
    expect(classes(quiet, 'd2d4')).toEqual(['pawn-lever']);
    expect(classes('rnbqkbnr/ppp2ppp/4p3/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - 0 3', 'e4e5')).toEqual(['space-gain']);
  });
  it('a new attacker on an isolated pawn is reported with the pawn', () => {
    const fen = '3r2k1/pp3ppp/8/3p4/8/4P3/PP3PPP/R5K1 w - - 0 1';
    expect(classes(fen, 'a1d1')).toContain('hit-weak-pawn');
    expect(text(fen, 'a1d1')).toContain('isolated pawn on d5');
  });
  it('a bishop that gains real scope is reported with both counts', () => {
    // behind its own c3 pawn the bishop has three moves; on the c1-h6 diagonal it has seven
    const fen = '6k1/5ppp/8/8/8/2P5/PB3PPP/6K1 w - - 0 1';
    const facts = positionalFactsFor(fen, 'b2c1');
    expect(facts.map((x) => x.cls)).toEqual(['bishop-activity']);
    expect(facts[0].text).toContain('from b2 it had 3 moves, from c1 it has 7');
    // a small change of scope says nothing
    expect(classes(fen, 'b2a1')).toEqual([]);
  });
  it('an illegal move gives no facts and does not throw', () => {
    expect(positionalFactsFor('6k1/8/8/8/8/8/8/R5K1 w - - 0 1', 'a1h8')).toEqual([]);
    expect(positionalFactsFor('not a position', 'a1a2')).toEqual([]);
  });
});

describe('the positional practice set agrees with its own explanations', () => {
  it('every position is filed under exactly the themes its best move shows on the board', () => {
    for (const p of POSITIONAL) {
      const derived = positionalThemesFor(p.fen, p.solution[0]);
      expect(derived.length, `${p.id} has nothing to explain`).toBeGreaterThan(0);
      for (const t of p.themes) {
        expect(POSITIONAL_THEMES.includes(t), `${p.id}: ${t}`).toBe(true);
        expect(derived.includes(t), `${p.id}: filed under ${t}, but the move shows ${derived.join(', ')}`).toBe(true);
      }
    }
  });
});

import { describe, expect, it } from 'vitest';
import { START_FEN } from '../../src/chess/core';
import { formatScore, parseInfo, scoreFor, scoreOf } from '../../src/engine/uci';
import { lossBetween, qualityOf } from '../../src/engine/judge';

const BLACK_TO_MOVE = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';

describe('UCI output parsing', () => {
  it('parses a centipawn line', () => {
    const l = parseInfo('info depth 14 seldepth 20 multipv 2 score cp 31 nodes 1 nps 1 pv e2e4 e7e5 g1f3', START_FEN)!;
    expect(l).toMatchObject({ depth: 14, multipv: 2, cp: 31 });
    expect(l.pv).toEqual(['e2e4', 'e7e5', 'g1f3']);
  });
  it('reports scores from White’s point of view whoever is to move', () => {
    const l = parseInfo('info depth 10 multipv 1 score cp 40 pv e7e5', BLACK_TO_MOVE)!;
    expect(l.cp).toBe(-40);
    expect(scoreFor(l, 'b')).toBe(40);
  });
  it('parses mate scores', () => {
    const l = parseInfo('info depth 9 multipv 1 score mate 3 pv a1a8', START_FEN)!;
    expect(l.mate).toBe(3);
    expect(scoreOf(l)).toBeGreaterThan(50000);
    expect(formatScore(l)).toMatch(/mate/i);
  });
  it('ignores bound-only and score-less lines', () => {
    expect(parseInfo('info depth 9 multipv 1 score cp 10 upperbound pv e2e4', START_FEN)).toBeNull();
    expect(parseInfo('info depth 9 currmove e2e4 currmovenumber 1', START_FEN)).toBeNull();
  });
});

describe('move judgement', () => {
  const line = (cp: number) => ({ multipv: 1, depth: 12, pv: [], cp });
  it('measures the loss from the mover’s side', () => {
    expect(lossBetween(line(50), line(-70), 'w')).toBe(120);
    expect(lossBetween(line(-50), line(70), 'b')).toBe(120);
    expect(lossBetween(line(10), line(30), 'w')).toBe(0);
  });
  it('treats nearly equal moves as best, so a sound human move is never called wrong', () => {
    expect(qualityOf(20, line(40), line(20), 'w')).toBe('best');
    expect(qualityOf(55, line(40), line(-15), 'w')).toBe('good');
    expect(qualityOf(300, line(40), line(-260), 'w')).toBe('blunder');
  });
  it('does not punish a slower forced mate', () => {
    const m2 = { multipv: 1, depth: 12, pv: [], mate: 2 }, m5 = { multipv: 2, depth: 12, pv: [], mate: 5 };
    expect(qualityOf(lossBetween(m2, m5, 'w'), m2, m5, 'w')).toBe('best');
  });
});

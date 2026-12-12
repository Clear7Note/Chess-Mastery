import { describe, expect, it } from 'vitest';
import { DEPTHS, LADDER_FROM, ladderRuns } from '../../src/features/analysis/ladder';

describe('the analysis board\'s record of the first choice by depth', () => {
  it('joins consecutive depths with the same first move and keeps the score of the last of them', () => {
    const runs = ladderRuns({ 6: { uci: 'd6b8', cp: -50 }, 8: { uci: 'd6b8', cp: -68 }, 10: { uci: 'd6b8', cp: -163 }, 12: { uci: 'e2a6', cp: -79 }, 14: { uci: 'g6d3', cp: -246 }, 16: { uci: 'g6d3', cp: -344 } });
    expect(runs).toEqual([{ from: 6, to: 10, uci: 'd6b8', cp: -163, mate: undefined }, { from: 12, to: 12, uci: 'e2a6', cp: -79, mate: undefined }, { from: 14, to: 16, uci: 'g6d3', cp: -344, mate: undefined }]);
  });
  it('a move that comes back later starts a new run: the changes of mind are counted, not the moves', () => {
    const runs = ladderRuns({ 10: { uci: 'a2a3' }, 11: { uci: 'b2b3' }, 12: { uci: 'a2a3' } });
    expect(runs.map((r) => [r.from, r.to, r.uci])).toEqual([[10, 10, 'a2a3'], [11, 11, 'b2b3'], [12, 12, 'a2a3']]);
  });
  it('orders by depth whatever the order of arrival, keeps mate scores, and gives nothing for nothing', () => {
    expect(ladderRuns({ 14: { uci: 'h7h8q', mate: 3 }, 8: { uci: 'h7h8q', cp: 900 } })).toEqual([{ from: 8, to: 14, uci: 'h7h8q', cp: undefined, mate: 3 }]);
    expect(ladderRuns({})).toEqual([]);
  });
  it('offers four depths with 16 as the default, and records from depth 6', () => {
    expect([...DEPTHS]).toEqual([12, 16, 20, 24]);
    expect(DEPTHS[1]).toBe(16);
    expect(LADDER_FROM).toBe(6);
  });
});

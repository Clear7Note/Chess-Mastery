import { describe, expect, it } from 'vitest';
import { tradeFacts } from '../../src/chess/tradefacts';
import { TRADES } from '../../src/content/practice';

describe('facts about an exchange, read off the board', () => {
  it('compares what the two pieces can do and names a recapture by a piece', () => {
    const f = tradeFacts('r2q1rk1/1pp2ppp/2n5/p2n4/2BPN1b1/5N2/PP3PPP/2RQ1RK1 w - - 2 13', 'c4d5', ['c4d5', 'd8d5']);
    expect(f[0]).toBe('White’s bishop on c4 has 6 legal moves; Black’s knight on d5 would have 7 if it were Black’s turn.');
    expect(f[1]).toBe('Black takes back with the queen (Qxd5), which then stands on d5.');
    expect(f[2]).toMatch(/Material is level/);
  });
  it('says what a recapture by a pawn does to the pawn structure', () => {
    const f = tradeFacts('3r1k2/5pp1/1p1P1p2/p3r3/4b3/5B1P/1P4P1/R2R1K2 b - - 0 45', 'e4f3', ['e4f3', 'g2f3']);
    expect(f[1]).toMatch(/takes back with a pawn \(gxf3\)/);
    expect(f[1]).toMatch(/the g-file loses its white pawn/);
    expect(f[2]).toBe('Black is 1 point ahead in material.');
  });
  it('recognises doubled pawns after the recapture', () => {
    // Bxc6 bxc6 in a Ruy Lopez structure: Black's b-pawn joins the c-pawn
    const f = tradeFacts('r1bqkbnr/1ppp1ppp/p1n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4', 'b5c6', ['b5c6', 'b7c6']);
    expect(f[1]).toMatch(/doubled pawns on the c-file/);
  });
  it('adds the remark about being ahead only when the difference is two points or more', () => {
    const f = tradeFacts('r1b1k3/ppp2p2/2nb2p1/3ppqBr/3Pn2P/2PBPN2/PP2QP2/R3K2R w KQq - 0 16', 'd3e4', ['d3e4', 'f5e4']);
    expect(f[2]).toMatch(/3 points behind in material\. Exchanges of pieces usually suit the side that is ahead\./);
  });
  it('gives at least two facts for every position of the practice set', () => {
    for (const t of TRADES) expect(tradeFacts(t.fen, t.trade, t.lineTrade).length, t.id).toBeGreaterThanOrEqual(2);
  });
});

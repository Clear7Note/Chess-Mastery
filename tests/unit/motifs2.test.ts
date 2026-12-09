import { describe, expect, it } from 'vitest';
import { ADVANCED_MOTIFS, detectAdvancedMotifs } from '../../src/chess/motifs2';
import { convertLichessRow } from '../../src/content/lichessImport';
import { ADVANCED_DRILL_THEMES, PUZZLES, THEME_COUNTS, mainTheme, themeLabel } from '../../src/content/practice';
import { THEME_CONCEPT, CONCEPT_BY_ID } from '../../src/content/concepts';

const bank = (id: string) => { const p = PUZZLES.find((x) => x.id === id); if (!p) throw new Error(`practice position ${id} is missing`); return p; };
const tags = (fen: string, line: string) => detectAdvancedMotifs(fen, line.split(' '));

describe('second-stage motif detection', () => {
  it('smothered mate: Philidor’s legacy ends with a knight mating a king boxed in by its own pieces', () => {
    expect(tags('5r1k/6pp/7N/8/8/1Q6/5PPP/6K1 w - - 0 1', 'b3g8 f8g8 h6f7')).toContain('smothered-mate');
  });
  it('a back-rank mate by a rook is not a smothered mate', () => {
    expect(tags('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', 'a1a8')).not.toContain('smothered-mate');
  });
  it('a knight mate with free squares next to the king is not smothered', () => {
    // king on h8 with g8 empty but covered by the bishop: mate, but not a smothered one
    expect(tags('7k/6pp/8/4N3/2B5/8/8/6K1 w - - 0 1', 'e5f7')).not.toContain('smothered-mate');
  });
  it('Greek gift: the bishop takes on h7 with check against the castled king', () => {
    expect(tags('rnbq1rk1/pppn1ppp/4p3/3pP3/1b1P4/2NB1N2/PPP2PPP/R1BQK2R w KQ - 0 1', 'd3h7 g8h7 f3g5')).toContain('greek-gift');
  });
  it('decoy and exchange sacrifice: the rook takes the bishop, the king is dragged onto the bishop’s diagonal', () => {
    const t = tags('4kb1r/1p1b1p1p/1p2ppn1/8/r2R4/2P3N1/1P2BPPP/1K4NR w k - 4 18', 'd4d7 e8d7 e2b5 d7c7 b5a4');
    expect(t).toContain('decoy');
    expect(t).toContain('exchange-sacrifice');
  });
  it('a queen that takes a pinning rook and is recaptured is a pin, not a decoy', () => {
    const p = bank('g2-9');
    expect(detectAdvancedMotifs(p.fen, p.solution, p.pre)).not.toContain('decoy');
  });
  it('clearance: the rook is given up to open the queen’s diagonal', () => {
    expect(tags('r4r2/2qbn2k/4pp1p/2p5/2p1P2P/3PPNR1/1PP4Q/1R4K1 w - - 0 28', 'g3g7 h7g7 h2c7')).toContain('clearance');
  });
  it('a recapture on the same square by the piece behind is a battery, not a clearance', () => {
    expect(tags('r3kb1r/pp1npppp/3q4/8/2Q5/3pP1B1/PP3PPP/2R1KB1R w Kkq - 1 15', 'c4c8 a8c8 c1c8')).not.toContain('clearance');
  });
  it('interference: a pawn or piece lands between a defender and what it defends', () => {
    for (const id of ['g4-177', 'g3-77']) { const p = bank(id); expect(detectAdvancedMotifs(p.fen, p.solution, p.pre), id).toContain('interference'); }
  });
  it('in-between move: the recapture is delayed for something stronger, and needs the move that came before', () => {
    const p = bank('g3-35');
    expect(detectAdvancedMotifs(p.fen, p.solution, p.pre)).toContain('zwischenzug');
    expect(detectAdvancedMotifs(p.fen, p.solution)).not.toContain('zwischenzug');
  });
  it('a plain fork gets none of these labels', () => {
    expect(tags('4k3/8/8/3q4/8/4N3/8/4K3 w - - 0 1', 'e3d5')).toEqual([]);
    expect(tags('r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', 'b5c7 e8d7 c7a8')).toEqual([]);
  });
});

describe('second-stage themes in the practice bank', () => {
  it('every tag in the bank is confirmed by the detector on the stored solution', () => {
    for (const p of PUZZLES) {
      const stored = p.themes.filter((t) => (ADVANCED_MOTIFS as string[]).includes(t)).sort();
      if (!stored.length) continue;
      expect(detectAdvancedMotifs(p.fen, p.solution, p.pre).sort(), p.id).toEqual(stored);
    }
  });
  it('every second-stage theme has a label and credits a stage-2 idea', () => {
    for (const t of ADVANCED_MOTIFS) {
      expect(themeLabel(t)).not.toBe(t.replace(/-/g, ' '));
      expect(CONCEPT_BY_ID[THEME_CONCEPT[t]]?.band, t).toBe(2);
    }
  });
  it('themes offered as drills have enough positions for a full set', () => {
    for (const t of ADVANCED_DRILL_THEMES) expect(THEME_COUNTS[t], t).toBeGreaterThanOrEqual(8);
  });
  it('a position tagged with a second-stage idea is "about" that idea', () => {
    const p = PUZZLES.find((x) => x.themes.includes('smothered-mate'))!;
    expect(mainTheme(p)).toBe('smothered-mate');
  });
});

describe('Lichess import of second-stage themes', () => {
  // Réti–Tartakower, one move earlier: Black plays ...Nxe4?? and White answers Qd8+!
  const row = 'TEST1,rnb1kb1r/pp3ppp/2p2n2/4q3/4N3/3Q4/PPPB1PPP/2KR1BNR b kq - 3 8,f6e4 d3d8 e8d8 d2g5 d8c7 g5d8,1500,80,95,5000,attraction doubleCheck mate mateIn3 sacrifice short,https://lichess.org/x,';
  it('maps the Lichess names (attraction, intermezzo, smotheredMate…) to the app’s themes', () => {
    const r = convertLichessRow(row);
    expect(r.ok).toBe(true);
    if (r.ok) { expect(r.puzzle.themes).toContain('decoy'); expect(r.puzzle.themes).toContain('double-check'); }
  });
  it('adds themes Lichess does not tag, from our own detector', () => {
    const gift = 'TEST2,rnbq1rk1/pppn1ppp/4p3/3pP3/1b1P4/2NB1N2/PPP2PPP/R1BQK2R b KQ - 1 1,c7c6 d3h7 g8h7 f3g5 h7g8 d1h5,1700,80,95,5000,kingsideAttack sacrifice long,https://lichess.org/y,';
    const r = convertLichessRow(gift);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.puzzle.themes).toContain('greek-gift');
  });
});

import { describe, expect, it } from 'vitest';
import { Chess } from '../../src/chess/core';
import { imbalanceSheet, imbalanceSummary } from '../../src/chess/imbalances';
import { material } from '../../src/chess/insight';
import { hasStructure, structuresOf } from '../../src/chess/structures';
import { CONCEPTS, CONCEPT_BY_ID } from '../../src/content/concepts';
import { LESSONS, MODULES } from '../../src/content/index';
import { BREAKS, DEFENCE, JUDGE, POSITIONAL, STRATEGY_STRUCTURES, STRATEGY_THEMES, TRADES, UNEVEN_MATERIAL, breakPool, isStrategyTheme, judgePool, pickBreaks, pickJudge, pickStrategy, strategyPoolSize, themeLabel } from '../../src/content/practice';
import { CONCEPT_THEMES, bankCovers } from '../../src/learning/recommend';

/** a repeatable random source, so a failure can be reproduced */
const seeded = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const of = (fen: string) => structuresOf(fen).map((f) => `${f.id}/${f.side}`);

describe('pawn structures read off the board', () => {
  it('finds none in the starting position', () => {
    expect(structuresOf(START)).toEqual([]);
    expect(structuresOf('not a position')).toEqual([]);
  });
  it('knows an isolated queen’s pawn, for either side', () => {
    expect(of('r1bq1rk1/pp2bppp/2n1p3/3n4/3P4/2NB1N2/PP3PPP/R1BQR1K1 b - - 5 10')).toEqual(['iqp/w']);
    expect(of('r1bq1rk1/pp3ppp/2n2n2/2bp4/8/2N2NP1/PP2PPBP/R1BQ1RK1 w - - 0 10')).toEqual(['iqp/b']);
    // a d-pawn with a neighbour is not isolated
    expect(hasStructure('r1bq1rk1/pp2bppp/2n1p3/3n4/3P4/2NBPN2/PP3PPP/R1BQR1K1 b - - 5 10', 'iqp')).toBe(false);
  });
  it('knows hanging pawns, and stops calling them that once a neighbour appears', () => {
    const f = structuresOf('2rq1rk1/pb2bppp/1pn1pn2/8/2PP4/3B1N2/PB1NQPPP/3R1RK1 b - - 0 13');
    expect(f.map((x) => `${x.id}/${x.side}`)).toEqual(['hanging/w']);
    expect([...f[0].squares].sort()).toEqual(['c4', 'd4']);
    expect(of('2r3k1/r2nqpp1/p3b2p/2pp4/8/Q3PN2/PP2BPPP/2R2RK1 w - - 4 18')).toEqual(['hanging/b']);
    expect(hasStructure('2rq1rk1/pb2bppp/1pn1pn2/8/1PPP4/3B1N2/PB1NQPPP/3R1RK1 b - - 0 13', 'hanging')).toBe(false);
  });
  it('knows the Carlsbad structure and names the side with the minority', () => {
    expect(of('r1bqrnk1/pp2bppp/2p2n2/3p2B1/3P4/2NBPN2/PPQ2PPP/R4RK1 w - - 8 11')).toEqual(['carlsbad/w']);
  });
  it('counts a wing majority only while no passed pawn has been made, and not in the structures that have names of their own', () => {
    const f = structuresOf('8/pp3ppp/3k4/8/PPPK2PP/8/8/8 w - - 0 1').filter((x) => x.id === 'majority');
    expect(f.map((x) => `${x.side}/${x.wing}`).sort()).toEqual(['b/kingside', 'w/queenside']);
    // after the candidate has gone through, the work is done
    const sides = (fen: string) => structuresOf(fen).filter((x) => x.id === 'majority').map((x) => x.side);
    expect(sides('8/pp3ppp/3k4/2P5/PP1K2PP/8/8/8 b - - 0 1')).toContain('w');
    expect(sides('8/p4ppp/3k4/1PP5/3K2PP/8/8/8 b - - 0 1')).toEqual(['b']);
    expect(hasStructure('r1bq1rk1/pp2bppp/2n1p3/3n4/3P4/2NB1N2/PP3PPP/R1BQR1K1 b - - 5 10', 'majority')).toBe(false);
  });
  it('knows a weak colour complex: the knight’s pawn has moved, the bishop is gone, and someone can use the holes', () => {
    const f = structuresOf('2r2rk1/pp1bpp1p/2np2pQ/q7/4P2P/2N2N2/PPP2PP1/2KR3R w - - 1 3').filter((x) => x.id === 'colour-complex');
    expect(f.map((x) => x.side)).toEqual(['b']);
    expect([...f[0].squares].sort()).toEqual(['f6', 'h6']);
    // with the bishop still on g7 the squares are covered
    expect(hasStructure('2rq1rk1/pp1bppbp/2np2p1/8/4P2P/2N1BN2/PPPQ1PP1/2KR3R w - - 0 1', 'colour-complex')).toBe(false);
  });
});

describe('the imbalance sheet', () => {
  it('lists the same headings for every position, with development only while it still matters', () => {
    const early = imbalanceSheet('r1b1kbnr/1pp2ppp/p1p5/8/3NP3/8/PPP2PPP/RNB1K2R b KQkq - 0 7');
    expect(early.map((r) => r.key)).toEqual(['material', 'minor', 'pawns', 'space', 'activity', 'king', 'development']);
    const late = imbalanceSheet('8/pp3ppp/3k4/8/PPPK2PP/8/8/8 w - - 0 31');
    expect(late.map((r) => r.key)).toEqual(['material', 'minor', 'pawns', 'space', 'activity', 'king']);
    expect(imbalanceSheet('nonsense')).toEqual([]);
  });
  it('gives the bishop pair to the side that has it and the pawn structure to the side without doubled pawns', () => {
    // the Exchange Ruy Lopez: Black has two bishops, White the healthier pawns
    const rows = Object.fromEntries(imbalanceSheet('r1b1kbnr/1pp2ppp/p1p5/8/3NP3/8/PPP2PPP/RNB1K2R b KQkq - 0 7').map((r) => [r.key, r]));
    expect(rows.material.edge).toBeNull();
    expect(rows.minor.edge).toBe('b');
    expect(rows.minor.b).toContain('two bishops');
    expect(rows.pawns.edge).toBe('w');
    expect(rows.pawns.b).toContain('doubled');
  });
  it('shows no edge anywhere in a symmetrical position', () => {
    expect(imbalanceSummary(imbalanceSheet(START))).toEqual([]);
  });
  it('gives no verdict on king safety once the queens are off', () => {
    const rows = imbalanceSheet('r1b1kbnr/1pp2ppp/p1p5/8/3NP3/8/PPP2PPP/RNB1K2R b KQkq - 0 7');
    expect(rows.find((r) => r.key === 'king')!.edge).toBeNull();
  });
});

describe('judged positions in the practice bank', () => {
  it('has a real set, with no answer more than twice as common as another', () => {
    const n = (v: string) => JUDGE.filter((p) => p.verdict === v).length;
    expect(JUDGE.length).toBeGreaterThanOrEqual(900);
    for (const v of ['white', 'level', 'black']) expect(n(v), v).toBeGreaterThanOrEqual(250);
    expect(new Set(JUDGE.map((p) => p.id)).size).toBe(JUDGE.length);
    expect(new Set(JUDGE.map((p) => p.fen.split(' ').slice(0, 4).join(' '))).size).toBe(JUDGE.length);
  });
  it('every position is level in material, not in check, and has a legal engine line that wins nothing at once', () => {
    for (const p of JUDGE) {
      const c = new Chess(p.fen);
      expect(material(c).diff, p.id).toBe(0);
      expect(c.inCheck(), p.id).toBe(false);
      expect(p.id.startsWith('j'), p.id).toBe(true);
      if (p.verdict === 'level') expect(Math.abs(p.score), p.id).toBeLessThanOrEqual(30);
      else { expect(Math.abs(p.score), p.id).toBeGreaterThanOrEqual(100); expect(Math.abs(p.score), p.id).toBeLessThanOrEqual(350); expect(p.score > 0, p.id).toBe(p.verdict === 'white'); }
      expect(p.line.length, p.id).toBeGreaterThan(0);
      for (const u of p.line) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      if (p.verdict !== 'level') expect(Math.abs(material(c).diff), `${p.id}: the line wins material`).toBeLessThanOrEqual(1);
    }
  });
  it('the structure tags stored with a position are the ones the board shows', () => {
    for (const p of JUDGE) expect([...(p.st ?? [])].sort(), p.id).toEqual([...new Set(structuresOf(p.fen).map((f) => f.id))].sort());
  });
});

describe('pawn-break decisions in the practice bank', () => {
  it('every decision is about a legal advance of a pawn of the structure, by the side that has it', () => {
    expect(BREAKS.length).toBeGreaterThanOrEqual(100);
    expect(new Set(BREAKS.map((b) => b.id)).size).toBe(BREAKS.length);
    for (const b of BREAKS) {
      const c = new Chess(b.fen);
      const fact = structuresOf(b.fen).find((f) => f.id === b.st && f.side === c.turn());
      expect(fact, `${b.id}: no ${b.st} for the side to move`).toBeDefined();
      const from = b.move.slice(0, 2);
      expect(c.get(from as never)?.type, b.id).toBe('p');
      expect(fact!.squares.includes(from as never), `${b.id}: ${from} is not a pawn of the structure`).toBe(true);
      expect(b.move[0], `${b.id}: an advance, not a capture`).toBe(b.move[2]);
      expect(c.moves({ verbose: true }).some((m) => m.from + m.to === b.best.slice(0, 4)), `${b.id}: best move`).toBe(true);
      expect(b.line[0], b.id).toBe(b.move);
      expect(b.bestLine[0], b.id).toBe(b.best);
      for (const line of [b.line, b.bestLine]) { const d = new Chess(b.fen); for (const u of line) d.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); }
      if (b.now) expect(b.loss, b.id).toBeLessThanOrEqual(20); else { expect(b.loss, b.id).toBeGreaterThanOrEqual(90); expect(b.best, b.id).not.toBe(b.move); }
    }
  });
  it('has both answers in equal numbers for each structure, so neither is the safe guess', () => {
    for (const st of new Set(BREAKS.map((b) => b.st))) {
      const mine = BREAKS.filter((b) => b.st === st);
      expect(mine.filter((b) => b.now).length, st).toBe(mine.filter((b) => !b.now).length);
    }
  });
});

describe('the strategy drills', () => {
  it('each drill has a name and enough positions for several sets', () => {
    for (const t of STRATEGY_THEMES) {
      expect(isStrategyTheme(t)).toBe(true);
      expect(themeLabel(t), t).not.toBe(t.replace(/-/g, ' '));
      expect(strategyPoolSize(t), `${t}: only ${strategyPoolSize(t)} positions`).toBeGreaterThanOrEqual(40);
    }
    expect(isStrategyTheme('fork')).toBe(false);
    expect(judgePool('judge')).toHaveLength(JUDGE.length);
    expect(breakPool('judge')).toEqual([]);
  });
  it('a structure drill uses only positions with that structure', () => {
    for (const t of STRATEGY_THEMES.filter((x) => x !== 'judge')) {
      const st = STRATEGY_STRUCTURES[t];
      for (const p of judgePool(t)) expect(structuresOf(p.fen).some((f) => st.includes(f.id)), `${t}: ${p.id}`).toBe(true);
      for (const b of breakPool(t)) expect(st.includes(b.st), `${t}: ${b.id}`).toBe(true);
    }
  });
  it('“who stands better?” comes out with the three answers in near-equal numbers', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const set = pickJudge({ n: 9, rand: seeded(seed) });
      expect(set).toHaveLength(9);
      expect(new Set(set.map((p) => p.id)).size).toBe(9);
      for (const v of ['white', 'level', 'black']) expect(set.filter((p) => p.verdict === v).length, `seed ${seed}: ${v}`).toBe(3);
    }
    const eight = pickJudge({ n: 8, rand: seeded(5) });
    for (const v of ['white', 'level', 'black']) expect(eight.filter((p) => p.verdict === v).length).toBeGreaterThanOrEqual(2);
  });
  it('unseen positions come before seen ones, and excluded ones are left out', () => {
    const first = pickJudge({ n: 6, rand: seeded(3) });
    const seen = Object.fromEntries(first.map((p) => [p.id, { seen: 1, ok: 1, last: Date.now() }]));
    const again = pickJudge({ n: 6, seen, rand: seeded(3) });
    expect(again.some((p) => seen[p.id])).toBe(false);
    const excluded = pickJudge({ n: 6, exclude: new Set(first.map((p) => p.id)), rand: seeded(3) });
    expect(excluded.some((p) => first.some((f) => f.id === p.id))).toBe(false);
  });
  it('break decisions come out half and half', () => {
    for (const t of STRATEGY_THEMES.filter((x) => breakPool(x).length >= 8)) {
      const set = pickBreaks({ n: 8, theme: t, rand: seeded(11) });
      expect(set, t).toHaveLength(8);
      expect(set.filter((b) => b.now).length, t).toBe(4);
    }
  });
  it('a structure drill mixes the two questions, and the judging drill asks only one', () => {
    for (let seed = 1; seed <= 10; seed++) {
      expect(pickStrategy('judge', { n: 8, rand: seeded(seed) }).every((p) => p.ask === 'judge')).toBe(true);
      for (const t of STRATEGY_THEMES.filter((x) => x !== 'judge')) {
        const set = pickStrategy(t, { n: 8, rand: seeded(seed) });
        expect(set, t).toHaveLength(8);
        const ids = set.map((p) => (p.ask === 'judge' ? p.judge.id : p.brk.id));
        expect(new Set(ids).size, t).toBe(8);
        if (breakPool(t).length >= 8) { expect(set.filter((p) => p.ask === 'break').length, t).toBe(4); expect(set.filter((p) => p.ask === 'judge').length, t).toBe(4); }
        else expect(set.filter((p) => p.ask === 'judge').length, t).toBeGreaterThanOrEqual(4);
      }
    }
  });
});

describe('the middlegame strategy module', () => {
  const lessons = LESSONS.filter((l) => l.module === 'b3-m2').sort((a, b) => a.order - b.order);
  it('has ten lessons, in the order of the learning path, each with one new idea', () => {
    const mod = MODULES.find((m) => m.id === 'b3-m2')!;
    expect(lessons).toHaveLength(10);
    expect(mod.chapters.map((c) => c.lessonId)).toEqual(lessons.map((l) => l.id));
    expect(lessons.map((l) => l.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const ideas = lessons.map((l) => l.concepts[0]);
    expect(new Set(ideas).size).toBe(10);
    for (const id of ideas) { expect(CONCEPT_BY_ID[id]?.band, id).toBe(3); expect(id.startsWith('strategy.')).toBe(true); }
    expect(CONCEPTS.filter((c) => c.band === 3 && c.id.startsWith('strategy.')).map((c) => c.id).sort()).toEqual([...ideas].sort());
    for (const c of mod.chapters) expect(c.concepts?.[0], c.title).toBe(lessons.find((l) => l.id === c.lessonId)!.concepts[0]);
  });
  it('each lesson follows the one before it, and the module follows the calculation module', () => {
    expect(lessons[0].prerequisites).toContain('b3-m1-elimination');
    for (let i = 1; i < lessons.length; i++) expect(lessons[i].prerequisites, lessons[i].id).toContain(lessons[i - 1].id);
  });
  it('each lesson is practised on positions of its own idea, and every set is big enough to come back to', () => {
    const size = (theme: string): number =>
      isStrategyTheme(theme) ? strategyPoolSize(theme)
        : theme === 'trade-uneven' ? TRADES.filter((t) => Math.abs(t.diff) >= UNEVEN_MATERIAL).length
          : theme === 'defence' ? DEFENCE.length
            : POSITIONAL.filter((p) => p.themes.includes(theme)).length;
    for (const l of lessons) {
      const own = CONCEPT_THEMES[l.concepts[0]];
      expect(own, l.id).toBeDefined();
      expect(l.practice!.themes, l.id).toEqual(own);
      expect(bankCovers(l.concepts[0], own[0])).toBe(true);
      expect(bankCovers(l.concepts[0], 'fork'), `${l.id} must not be credited for a fork`).toBe(false);
      const n = own.reduce((a, t) => a + size(t), 0);
      expect(n, `${l.id}: only ${n} positions for ${own.join(', ')}`).toBeGreaterThanOrEqual(40);
    }
    // the five drills made for this module are each used by one lesson
    const used = lessons.map((l) => l.practice!.themes[0]).filter(isStrategyTheme);
    expect([...used].sort()).toEqual([...STRATEGY_THEMES].sort());
  });
});

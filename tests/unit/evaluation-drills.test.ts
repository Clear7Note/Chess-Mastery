import { describe, expect, it } from 'vitest';
import { stepStart } from '../../scripts/lesson-source-positions';
import { Chess } from '../../src/chess/core';
import { material } from '../../src/chess/insight';
import { deficitText, extras, unlikePieces, unlikeText } from '../../src/chess/materialText';
import { CONCEPTS, CONCEPT_BY_ID } from '../../src/content/concepts';
import { LESSONS, MODULES } from '../../src/content/index';
import { COMPS, EVAL_BLURB, EVAL_LABEL, EVAL_THEMES, JUDGE, JUDGE_PIECES, MOMENTUM, POSITIONAL, PUZZLES, evalPoolSize, isEvalTheme, pickComps, pickJudge, pickMomentum, themeLabel } from '../../src/content/practice';
import { shortNote } from '../../src/features/practice/evaluationItems';
import { CONCEPT_THEMES, bankCovers } from '../../src/learning/recommend';

/** a repeatable random source, so a failure can be reproduced */
const seeded = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const key = (fen: string) => fen.split(' ').slice(0, 4).join(' ');
const play = (c: Chess, u: string) => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });

describe('material differences in words', () => {
  it('says who is behind and by what', () => {
    expect(deficitText('rn1qkb1r/5ppp/b2p1n2/2pPp3/7P/2N5/PP2PPP1/R1BQKBNR w KQkq - 0 8')).toEqual({ behind: 'b', points: 1, text: 'Black is a pawn down' });
    expect(deficitText('rnb1k2r/ppppqppp/5n2/8/1bB1P3/2N5/PB2NPPP/R2QK2R w KQkq - 5 8').text).toBe('White is two pawns down');
    expect(deficitText('5rk1/ppp2ppp/2b5/8/8/8/PPP2PPP/R3R1K1 w - - 0 1').text).toBe('Black is the exchange down');
    expect(deficitText('5rk1/pp3ppp/2b5/8/8/8/PPP2PPP/R3R1K1 w - - 0 1').text).toBe('Black is the exchange and a pawn down');
    expect(deficitText('5rk1/ppp2ppp/2b5/8/8/8/PP3PPP/R3R1K1 w - - 0 1').text).toBe('Black is the exchange down, with a pawn for it');
    expect(deficitText('5rk1/ppp2ppp/2bn4/8/8/8/PPP2PPP/R3R1K1 w - - 0 1')).toMatchObject({ behind: 'w', points: 1, text: 'White is behind: Black has a bishop and a knight for the rook' });
    expect(deficitText(new Chess().fen())).toEqual({ behind: null, points: 0, text: 'Material is level' });
  });
  it('the points in the sentence are the points on the board', () => {
    for (const fen of ['5rk1/pp3ppp/2b5/8/8/8/PPP2PPP/R3R1K1 w - - 0 1', '3q1rk1/ppp2ppp/8/8/8/8/PPP2PPP/R3R1K1 w - - 0 1', 'r4rk1/5pp1/3B1b1p/2pP3P/Pn2P1q1/1QN5/1P3PP1/R3K2R b KQ - 2 22']) {
      const m = material(new Chess(fen)); const d = deficitText(fen);
      expect(d.points).toBe(Math.abs(m.diff)); expect(d.behind).toBe(m.diff > 0 ? 'b' : 'w'); expect(extras(fen).diff).toBe(m.diff);
    }
  });
  it('names unlike pieces, and the bishop pair when that is the difference', () => {
    expect(unlikePieces(new Chess().fen())).toBe(false);
    expect(unlikeText(new Chess().fen())).toBe('');
    expect(unlikeText('r4rk1/ppp2ppp/2b5/8/8/2N5/PPP2PPP/R3R1K1 w - - 0 1')).toBe('White has a knight for Black’s bishop');
    expect(unlikeText('r3r1k1/ppp2ppp/2n1b3/8/8/2B1B3/PPP2PPP/R3R1K1 w - - 0 1')).toBe('White has a bishop for Black’s knight, and White has the two bishops');
    expect(unlikeText('5rk1/ppp2ppp/2bn4/8/8/8/PPPP1PPP/R3R1K1 w - - 0 1')).toBe('White has a rook and a pawn for Black’s bishop and knight');
    // a difference in pawns alone is not a difference in pieces
    expect(unlikePieces('rn1qkb1r/5ppp/b2p1n2/2pPp3/7P/2N5/PP2PPP1/R1BQKBNR w KQkq - 0 8')).toBe(false);
  });
});

describe('the compensation set', () => {
  it('each position is what the question says: the named side is behind by the stated points, nobody is in check, and the board is still full', () => {
    expect(COMPS.length).toBeGreaterThanOrEqual(200);
    expect(new Set(COMPS.map((p) => p.id)).size).toBe(COMPS.length);
    expect(new Set(COMPS.map((p) => key(p.fen))).size).toBe(COMPS.length);
    for (const p of COMPS) {
      const c = new Chess(p.fen); const m = material(c);
      expect(c.inCheck(), p.id).toBe(false);
      expect(Math.abs(m.diff), p.id).toBe(p.deficit);
      expect(p.deficit, p.id).toBeGreaterThanOrEqual(1); expect(p.deficit, p.id).toBeLessThanOrEqual(3);
      expect(m.diff > 0 ? 'b' : 'w', p.id).toBe(p.behind);
      expect(deficitText(p.fen).behind, p.id).toBe(p.behind);
      expect(c.board().flat().filter(Boolean).length, p.id).toBeGreaterThanOrEqual(16);
    }
  });
  it('the stored score agrees with the stored answer, and unclear positions were left out', () => {
    for (const p of COMPS) {
      if (p.verdict === 'enough') { expect(p.score, p.id).toBeGreaterThanOrEqual(-25); expect(p.score, p.id).toBeLessThanOrEqual(200); }
      else { expect(p.score, p.id).toBeLessThanOrEqual(-80); expect(p.score, p.id).toBeGreaterThanOrEqual(-450); }
    }
  });
  it('the engine’s line can be played, and does not begin with a capture or a check', () => {
    for (const p of COMPS) {
      const c = new Chess(p.fen);
      expect(p.line.length, p.id).toBeGreaterThanOrEqual(2);
      p.line.forEach((u, i) => { const m = play(c, u); if (i === 0) { expect(m.captured, p.id).toBeUndefined(); expect(c.inCheck(), p.id).toBe(false); } });
    }
  });
  it('neither answer is the safe guess, in the set or in a session', () => {
    const enough = COMPS.filter((p) => p.verdict === 'enough').length;
    expect(Math.abs(enough - (COMPS.length - enough))).toBeLessThanOrEqual(Math.ceil(COMPS.length * 0.05));
    for (const seed of [1, 2, 3, 4, 5]) {
      const got = pickComps({ n: 8, rand: seeded(seed) });
      expect(got).toHaveLength(8);
      expect(new Set(got.map((p) => p.id)).size).toBe(8);
      expect(got.filter((p) => p.verdict === 'enough')).toHaveLength(4);
    }
    const a = pickComps({ n: 8, rand: seeded(7) }), again = pickComps({ n: 8, rand: seeded(7) });
    expect(again.map((p) => p.id)).toEqual(a.map((p) => p.id));
    expect(pickComps({ n: 8, rand: seeded(7), exclude: new Set(a.map((p) => p.id)) }).some((p) => a.includes(p))).toBe(false);
  });
  it('positions not seen before come first', () => {
    const seen = Object.fromEntries(COMPS.slice(0, COMPS.length - 8).map((p) => [p.id, { seen: 1 }])) as never;
    const got = pickComps({ n: 4, seen, rand: seeded(3) });
    expect(got.every((p) => COMPS.indexOf(p) >= COMPS.length - 8)).toBe(true);
  });
});

describe('the sentence after a "not enough" answer', () => {
  it('compares the score with the bare value of the material', () => {
    expect(shortNote({ score: -100, deficit: 1 })).toBe('which is roughly what the material is worth.');
    expect(shortNote({ score: -450, deficit: 3 })).toBe('which is more than the missing material alone would account for.');
    expect(shortNote({ score: -230, deficit: 3 })).toBe('which is less than the full value of the material: there is something in return.');
    expect(shortNote({ score: -180, deficit: 2 })).toBe('which is roughly what the material is worth.');
  });
});

describe('the one-move-keeps-it set', () => {
  it('each position has one legal solution move and a different second-best move with its line', () => {
    expect(MOMENTUM.length).toBeGreaterThanOrEqual(40);
    expect(new Set(MOMENTUM.map((p) => p.id)).size).toBe(MOMENTUM.length);
    for (const p of MOMENTUM) {
      expect(p.kind, p.id).toBe('momentum');
      expect(p.solution, p.id).toHaveLength(1);
      const c = new Chess(p.fen);
      expect(c.inCheck(), p.id).toBe(false);
      expect(c.moves().length, p.id).toBeGreaterThanOrEqual(6);
      play(c, p.solution[0]);
      expect(p.alt, p.id).toBeTruthy(); expect(p.alt, p.id).not.toBe(p.solution[0]);
      expect(p.gap!, p.id).toBeGreaterThanOrEqual(80);
      // the second-best move and the line after it can be played too
      const d = new Chess(p.fen); for (const u of [p.alt!, ...(p.altLine ?? [])]) play(d, u);
      expect(p.line?.[0], p.id).toBe(p.solution[0]);
      const e = new Chess(p.fen); for (const u of p.line ?? []) play(e, u);
    }
  });
  it('is of two kinds: level material with an advantage to keep, or material given up with the initiative to keep', () => {
    for (const p of MOMENTUM) {
      const c = new Chess(p.fen); const m = material(c); const mover = c.turn();
      if (p.themes.includes('keep-advantage')) { expect(m.diff, p.id).toBe(0); expect(p.deficit ?? 0, p.id).toBe(0); }
      else {
        expect(p.themes, p.id).toContain('keep-initiative');
        expect(p.deficit, p.id).toBeGreaterThanOrEqual(1); expect(p.deficit, p.id).toBeLessThanOrEqual(2);
        expect(Math.abs(m.diff), p.id).toBe(p.deficit);
        expect(m.diff > 0 ? 'b' : 'w', p.id).toBe(mover);
      }
    }
    expect(MOMENTUM.some((p) => p.themes.includes('keep-advantage'))).toBe(true);
    expect(MOMENTUM.some((p) => p.themes.includes('keep-initiative'))).toBe(true);
  });
  it('shares no position with the tactical or positional sets, and a session has no repeats', () => {
    const other = new Set([...PUZZLES, ...POSITIONAL].map((p) => key(p.fen)));
    expect(MOMENTUM.filter((p) => other.has(key(p.fen)))).toEqual([]);
    const got = pickMomentum({ n: 8, rand: seeded(2) });
    expect(got).toHaveLength(8); expect(new Set(got.map((p) => p.id)).size).toBe(8);
    expect(pickMomentum({ n: 8, rand: seeded(2), exclude: new Set(got.map((p) => p.id)) }).some((p) => got.includes(p))).toBe(false);
  });
});

describe('unlike pieces: who stands better?', () => {
  it('draws only on judged positions in which the points are level and the pieces are not', () => {
    expect(JUDGE_PIECES.length).toBeGreaterThanOrEqual(200);
    for (const p of JUDGE_PIECES) {
      expect(JUDGE, p.id).toContain(p);
      expect(material(new Chess(p.fen)).diff, p.id).toBe(0);
      expect(unlikeText(p.fen), p.id).toMatch(/^(White|Black) has /);
    }
    const got = pickJudge({ n: 9, pool: JUDGE_PIECES, rand: seeded(5) });
    expect(got).toHaveLength(9);
    expect(got.every((p) => unlikePieces(p.fen))).toBe(true);
    expect(new Set(got.map((p) => p.verdict)).size).toBe(3);
  });
});

describe('the strategic evaluation module', () => {
  it('has four drills, each with a name, a description and enough positions for a session', () => {
    expect(EVAL_THEMES).toEqual(['judge-pieces', 'keep-advantage', 'compensation', 'plan-mixed']);
    for (const t of EVAL_THEMES) {
      expect(isEvalTheme(t)).toBe(true);
      expect(EVAL_LABEL[t].length, t).toBeGreaterThan(8); expect(EVAL_BLURB[t].length, t).toBeGreaterThan(40);
      expect(themeLabel(t), t).toBe(EVAL_LABEL[t]);
      expect(evalPoolSize(t), t).toBeGreaterThanOrEqual(40);
    }
    expect(isEvalTheme('judge')).toBe(false);
    expect(themeLabel('keep-initiative')).toBe('Keep the initiative');
  });
  it('each of its four ideas is a stage-four concept with its own drill', () => {
    const map: Record<string, string> = { 'evaluation.factors': 'judge-pieces', 'evaluation.lasting': 'keep-advantage', 'evaluation.compensation': 'compensation', 'evaluation.plan': 'plan-mixed' };
    for (const [concept, theme] of Object.entries(map)) {
      expect(CONCEPT_BY_ID[concept], concept).toBeTruthy();
      expect(CONCEPTS.find((c) => c.id === concept)!.band, concept).toBe(4);
      expect(CONCEPT_THEMES[concept], concept).toEqual([theme]);
      expect(bankCovers(concept, theme), concept).toBe(true);
    }
  });
  it('is on the path as four lessons in order, each practised with its own drill', () => {
    const mod = MODULES.find((m) => m.id === 'b4-m1')!;
    expect(mod.chapters.map((c) => c.lessonId)).toEqual(['b4-m1-factors', 'b4-m1-lasting', 'b4-m1-compensation', 'b4-m1-plan']);
    const ls = LESSONS.filter((l) => l.module === 'b4-m1').sort((a, b) => a.order - b.order);
    expect(ls.map((l) => l.id)).toEqual(mod.chapters.map((c) => c.lessonId));
    expect(ls.map((l) => l.practice!.themes)).toEqual([['judge-pieces'], ['keep-advantage'], ['compensation'], ['plan-mixed']]);
    expect(ls.map((l) => l.concepts[0])).toEqual(mod.chapters.map((c) => c.concepts![0]));
    expect(ls[0].prerequisites).toEqual(['b3-m5-conversion']);
    for (let i = 1; i < ls.length; i++) expect(ls[i].prerequisites, ls[i].id).toEqual([ls[i - 1].id]);
    expect(LESSONS.filter((l) => l.module === 'b4-m1')).toHaveLength(4);
  });
  it('no practice position repeats a position that one of its lessons explains', () => {
    const taught = new Set<string>();
    for (const l of LESSONS.filter((x) => x.module === 'b4-m1')) for (const s of l.steps) { const c = s.fen ? stepStart(s.fen) : null; if (c) taught.add(key(c.fen())); }
    expect(taught.size).toBeGreaterThan(8);
    expect([...COMPS, ...MOMENTUM].filter((p) => taught.has(key(p.fen)))).toEqual([]);
  });
});

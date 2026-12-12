import { describe, expect, it } from 'vitest';
import { COMP, EDGE, GAMBIT_STARTS, MARGIN, QUEENLESS_STARTS, checkMargin, leastPieces, materialAfter, materialFor, queenless, quietCut, type MarginItem } from '../../scripts/add-margin-practice';
import { quietResource } from '../../scripts/add-resist-practice';
import { Chess } from '../../src/chess/core';
import { BANDS } from '../../src/content/bands';
import { CONCEPT_BY_ID } from '../../src/content/concepts';
import { LESSONS, MODULES } from '../../src/content/index';
import {
  ADV, COMP_KEPT_LABEL, COMP_KEPT_SET, COMP_KEPT_THEME, DEEP_SET, DEFENCE, EDGE_LABEL, EDGE_SET, EDGE_THEME, MOMENTUM, PSACS, PUZZLES, RESIST_SET, TURN_THEME,
  pickCompKept, pickEdge, puzzleById, themeLabel,
} from '../../src/content/practice';
import { CONCEPT_THEMES, bankCovers } from '../../src/learning/recommend';
import published from '../fixtures/games/published.json';

/** the sizes the sets had when they were first stored, rounded down: a merge that loses positions fails here */
const MIN = { edge: 120, comp: 70 };
const lessons = LESSONS.filter((l) => l.module === 'b7-m1').sort((a, b) => a.order - b.order);
const stream = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const key = (fen: string) => fen.split(' ').slice(0, 4).join(' ');
const replay = (line: string) => { const c = new Chess(); for (const san of line.replace(/\d+\./g, ' ').trim().split(/\s+/)) c.move(san); return c.fen(); };

describe('the "small edge" set (stage 7)', () => {
  it('every stored position passes the rules that need no engine', () => {
    expect(new Set(EDGE_SET.map((p) => p.id)).size).toBe(EDGE_SET.length);
    expect(EDGE_SET.flatMap((p) => checkMargin(p as unknown as MarginItem))).toEqual([]);
    expect(EDGE_SET.length).toBeGreaterThanOrEqual(MIN.edge);
  });
  it('no queens, level material before and after the line, a quiet move, and the numbers the drill quotes', () => {
    for (const p of EDGE_SET) {
      expect(p.kind, p.id).toBe('margin');
      expect(p.themes, p.id).toEqual([EDGE_THEME]);
      expect(queenless(p.fen), p.id).toBe(true);
      expect(leastPieces(p.fen), p.id).toBeGreaterThanOrEqual(EDGE.minPieces);
      expect(materialFor(p.fen), p.id).toBe(0);
      expect(materialAfter(p.fen, p.line!), p.id).toBe(0);
      expect(quietResource(p.fen, p.solution[0]), p.id).toBe(true);
      expect(new Chess(p.fen).inCheck(), p.id).toBe(false);
      expect(p.score!, p.id).toBeGreaterThanOrEqual(EDGE.min);
      expect(p.score!, p.id).toBeLessThanOrEqual(EDGE.max);
      expect(p.gap!, p.id).toBeGreaterThanOrEqual(EDGE.minGap);
      expect(p.altScore!, p.id).toBeLessThanOrEqual(EDGE.maxSecond);
      expect(p.deficit, p.id).toBeUndefined();
      expect(p.rating, p.id).toBe(MARGIN.rating);
      expect(puzzleById(p.id), p.id).toBe(p);
    }
  });
});

describe('the "keep the compensation" set (stage 7)', () => {
  it('every stored position passes the rules that need no engine', () => {
    expect(new Set(COMP_KEPT_SET.map((p) => p.id)).size).toBe(COMP_KEPT_SET.length);
    expect(COMP_KEPT_SET.flatMap((p) => checkMargin(p as unknown as MarginItem))).toEqual([]);
    expect(COMP_KEPT_SET.length).toBeGreaterThanOrEqual(MIN.comp);
  });
  it('the mover is a pawn or more behind, none of the material has come back at the end of the line, the move is quiet, and the engine’s count is in the stated band', () => {
    for (const p of COMP_KEPT_SET) {
      expect(p.kind, p.id).toBe('margin');
      expect(p.themes, p.id).toEqual([COMP_KEPT_THEME]);
      expect(materialFor(p.fen), p.id).toBeLessThanOrEqual(-COMP.behind);
      expect(leastPieces(p.fen), p.id).toBeGreaterThanOrEqual(COMP.minPieces);
      expect(p.deficit, p.id).toBe(-materialFor(p.fen));
      expect(p.deficitEnd, p.id).toBe(-materialAfter(p.fen, p.line!));
      expect(p.deficitEnd!, p.id).toBeGreaterThanOrEqual(p.deficit!); // none of the material has come back
      expect(quietResource(p.fen, p.solution[0]), p.id).toBe(true);
      expect(new Chess(p.fen).inCheck(), p.id).toBe(false);
      expect(p.score!, p.id).toBeGreaterThanOrEqual(COMP.min);
      expect(p.score!, p.id).toBeLessThanOrEqual(COMP.max);
      expect(p.gap!, p.id).toBeGreaterThanOrEqual(COMP.minGap);
      expect(p.rating, p.id).toBe(MARGIN.rating);
      expect(puzzleById(p.id), p.id).toBe(p);
    }
  });
  it('what the tile says is true: a pawn behind in some positions and more in others', () => {
    const one = COMP_KEPT_SET.filter((p) => p.deficit === 1).length;
    expect(one).toBeGreaterThan(0);
    expect(one + COMP_KEPT_SET.filter((p) => (p.deficit ?? 0) > 1).length).toBe(COMP_KEPT_SET.length);
  });
});

describe('both stage-7 sets', () => {
  it('the stored line is cut where it is quiet: six to ten half-moves, and the last of them is not a capture', () => {
    for (const p of [...EDGE_SET, ...COMP_KEPT_SET]) {
      expect(p.line!.length, p.id).toBeGreaterThanOrEqual(MARGIN.lineMin);
      expect(p.line!.length, p.id).toBeLessThanOrEqual(MARGIN.lineMax);
      expect(p.line![0], p.id).toBe(p.solution[0]);
      expect(quietCut(p.fen, p.line!), p.id).toBeGreaterThan(0);
    }
  });
  it('no position was used in an earlier drill', () => {
    const earlier = new Set([...PUZZLES, ...DEFENCE, ...MOMENTUM, ...PSACS, ...ADV, ...DEEP_SET, ...RESIST_SET].map((p) => key(p.fen)));
    for (const p of [...EDGE_SET, ...COMP_KEPT_SET]) expect(earlier.has(key(p.fen)), p.id).toBe(false);
  });
  it('the pickers give the number asked for, without repeats, from the right set', () => {
    const e = pickEdge({ n: 8, rand: stream(3) }), c = pickCompKept({ n: 8, rand: stream(4) });
    expect(e).toHaveLength(8); expect(new Set(e.map((p) => p.id)).size).toBe(8); expect(e.every((p) => p.themes[0] === EDGE_THEME)).toBe(true);
    expect(c).toHaveLength(8); expect(new Set(c.map((p) => p.id)).size).toBe(8); expect(c.every((p) => p.themes[0] === COMP_KEPT_THEME)).toBe(true);
    const exclude = new Set(e.map((p) => p.id));
    expect(pickEdge({ n: 8, exclude, rand: stream(5) }).some((p) => exclude.has(p.id))).toBe(false);
  });
  it('the starting lines of the search are what their names say: no queens in the first list, a pawn or more given in the second', () => {
    for (const l of QUEENLESS_STARTS) { const fen = replay(l); expect(queenless(fen), l).toBe(true); expect(materialFor(fen), l).toBe(0); }
    for (const l of GAMBIT_STARTS) expect(Math.abs(materialFor(replay(l))), l).toBeGreaterThanOrEqual(1);
  });
  it('the count of pieces besides pawns takes the smaller side: a rook against two rooks is 5, bare kings are 0', () => {
    expect(leastPieces('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1')).toBe(0);
    expect(leastPieces('r3k3/8/8/8/8/8/4P3/R3K2R w - - 0 1')).toBe(5);
    expect(leastPieces('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1')).toBe(31);
  });
  it('the labels are the ones the practice page shows', () => {
    expect(themeLabel(EDGE_THEME)).toBe(EDGE_LABEL);
    expect(themeLabel(COMP_KEPT_THEME)).toBe(COMP_KEPT_LABEL);
  });
});

describe('the first module of the 2200–2400+ stage: evaluation at the margin', () => {
  it('has three chapters, each with its lesson, in order, and the stage is marked as partly written', () => {
    const mod = MODULES.find((m) => m.id === 'b7-m1')!;
    expect(mod.chapters).toHaveLength(3);
    expect(lessons.map((l) => l.id)).toEqual(['b7-m1-compensation', 'b7-m1-edge', 'b7-m1-compare']);
    expect(lessons.map((l) => l.id)).toEqual(mod.chapters.map((c) => c.lessonId));
    expect(lessons.map((l) => l.prerequisites)).toEqual([['b6-m3-self'], ['b7-m1-compensation'], ['b7-m1-edge']]);
    for (const [i, c] of mod.chapters.entries()) expect(c.concepts, c.title).toEqual([lessons[i].concepts[0]]);
    expect(BANDS.find((b) => b.id === 7)!.status).toBe('partial');
    expect(MODULES.filter((m) => m.band === 7).map((m) => m.id)).toEqual(['b7-m1', 'b7-m2', 'b7-m3']);
    // the third module is an outline: no lesson is linked from it (the second has its own test in short-practice.test.ts)
    expect(MODULES.find((m) => m.id === 'b7-m3')!.chapters.some((c) => !!c.lessonId)).toBe(false);
  });
  it('each lesson introduces an idea of the seventh stage and practises on a drill whose note says where its positions come from', () => {
    const want: [string, string, string, RegExp][] = [
      ['b7-m1-compensation', 'evaluation.unrecovered', COMP_KEPT_THEME, /games the engine played against itself.*does not tell you what the compensation is made of.*given by rule, not measured/s],
      ['b7-m1-edge', 'evaluation.small-edge', EDGE_THEME, /games the engine played against itself.*cannot train the patience.*given by rule, not measured/s],
      ['b7-m1-compare', 'analysis.compare-games', TURN_THEME, /no drill of its own.*2000–2200 stage/s],
    ];
    for (const [id, concept, theme, note] of want) {
      const l = LESSONS.find((x) => x.id === id)!;
      expect(l.band, id).toBe(7);
      expect(l.concepts[0], id).toBe(concept);
      expect(CONCEPT_BY_ID[concept].band, concept).toBe(7);
      expect(l.practice!.themes, id).toEqual([theme]);
      expect(l.practice!.note, id).toMatch(note);
      expect(CONCEPT_THEMES[concept], concept).toEqual([theme]);
      expect(bankCovers(concept, theme), concept).toBe(true);
    }
  });
  it('what the comparison lesson says of its two games is true of the published scores: the same up to White’s fifteenth move, and never the same position again', () => {
    const positions = (id: string) => {
      const c = new Chess(); const out: string[] = [];
      for (const t of (published as { id: string; moves: string }[]).find((g) => g.id === id)!.moves.replace(/\d+\./g, ' ').trim().split(/\s+/)) { if (/^(1-0|0-1|1\/2)/.test(t)) break; c.move(t); out.push(key(c.fen())); }
      return out;
    };
    const third = positions('kramnik-anand-2008-3'), fifth = positions('kramnik-anand-2008-5');
    let same = 0; while (third[same] === fifth[same]) same++;
    expect(same).toBe(29); // fourteen moves each and White's fifteenth
    expect(third.slice(same).filter((x) => fifth.includes(x))).toEqual([]);
    const text = JSON.stringify(LESSONS.find((l) => l.id === 'b7-m1-compare'));
    expect(text).toContain('The games part at Black’s fifteenth move');
    expect(text).toContain('never reach the same position again');
  });
  it('the numbers the practice notes quote are the thresholds of the search', () => {
    const edge = LESSONS.find((x) => x.id === 'b7-m1-edge')!.practice!.note!;
    expect(edge).toContain(`between ${(EDGE.min / 100).toFixed(1)} and ${(EDGE.max / 100).toFixed(1)} pawns`);
    expect(edge).toContain(`gives up ${(EDGE.minGap / 100).toFixed(1)} of a pawn or more`);
  });
});

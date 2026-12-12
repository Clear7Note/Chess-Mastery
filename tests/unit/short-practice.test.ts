import { describe, expect, it } from 'vitest';
import { SHORT, checkShort, settledFrom, type ShortItem } from '../../scripts/add-short-practice';
import { Chess } from '../../src/chess/core';
import { BANDS } from '../../src/content/bands';
import { CONCEPT_BY_ID } from '../../src/content/concepts';
import { LESSONS, MODULES } from '../../src/content/index';
import {
  ADV, COMP_KEPT_SET, DEEP_SET, DEFENCE, EDGE_SET, EDGE_THEME, MOMENTUM, PSACS, PUZZLES, RESIST_SET, RESIST_THEME, SHORT_LABEL, SHORT_SET, SHORT_THEME,
  pickShort, puzzleById, themeLabel,
} from '../../src/content/practice';
import { CONCEPT_THEMES, bankCovers } from '../../src/learning/recommend';
import published from '../fixtures/games/published.json';

/** the size the set had when it was first stored, rounded down: a merge that loses positions fails here */
const MIN = 95;
const lessons = LESSONS.filter((l) => l.module === 'b7-m2').sort((a, b) => a.order - b.order);
const stream = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const key = (fen: string) => fen.split(' ').slice(0, 4).join(' ');
/** the positions of a published game, one after each half-move */
const fens = (id: string) => {
  const c = new Chess(); const out: string[] = [c.fen()];
  for (const t of (published as { id: string; moves: string }[]).find((g) => g.id === id)!.moves.replace(/\d+\./g, ' ').trim().split(/\s+/)) { if (/^(1-0|0-1|1\/2)/.test(t)) break; c.move(t); out.push(c.fen()); }
  return out;
};
const men = (fen: string) => fen.split(' ')[0].replace(/[^a-zA-Z]/g, '').length;
const pawns = (fen: string, white: boolean) => (fen.split(' ')[0].match(white ? /P/g : /p/g) ?? []).length;

describe('the "what the short search missed" set (stage 7)', () => {
  it('every stored position passes the rules that need no engine', () => {
    expect(new Set(SHORT_SET.map((p) => p.id)).size).toBe(SHORT_SET.length);
    expect(SHORT_SET.flatMap((p) => checkShort(p as unknown as ShortItem))).toEqual([]);
    expect(SHORT_SET.length).toBeGreaterThanOrEqual(MIN);
  });
  it('the short search’s move is not the solution and costs a pawn and a half or more; the solution is a pawn or more ahead of the second choice', () => {
    for (const p of SHORT_SET) {
      expect(p.kind, p.id).toBe('short');
      expect(p.themes, p.id).toEqual([SHORT_THEME]);
      expect(new Chess(p.fen).inCheck(), p.id).toBe(false);
      expect(p.short, p.id).not.toBe(p.solution[0]);
      expect(p.cost!, p.id).toBe(p.score! - p.shortScore!);
      expect(p.cost!, p.id).toBeGreaterThanOrEqual(SHORT.minCost);
      expect(p.gap!, p.id).toBeGreaterThanOrEqual(SHORT.minGap);
      expect(p.score!, p.id).toBeGreaterThanOrEqual(SHORT.minScore);
      expect(p.score!, p.id).toBeLessThanOrEqual(SHORT.maxScore);
      expect(p.line![0], p.id).toBe(p.solution[0]);
      expect(p.rating, p.id).toBe(SHORT.rating);
      expect(puzzleById(p.id), p.id).toBe(p);
    }
  });
  it('the ladder runs from depth 6 to depth 20, shows the short search’s move at depth 8 and the solution at 18 and 20, and `from` is where the solution settles', () => {
    for (const p of SHORT_SET) {
      expect(p.ladder!.map((l) => l.depth), p.id).toEqual(SHORT.ladder);
      expect(p.ladder!.find((l) => l.depth === SHORT.short)!.move, p.id).toBe(p.short);
      for (const l of p.ladder!.filter((x) => x.depth >= SHORT.depth)) expect(l.move, p.id).toBe(p.solution[0]);
      expect(p.from, p.id).toBe(settledFrom(p.ladder!, p.solution[0]));
      expect(p.from!, p.id).toBeGreaterThan(SHORT.short);
      expect(p.from!, p.id).toBeLessThanOrEqual(SHORT.depth);
    }
  });
  it('what the tile says is true: every position settles either at depth 10 or at depth 12 or later', () => {
    expect(SHORT_SET.filter((p) => p.from === 10).length + SHORT_SET.filter((p) => (p.from ?? 0) >= 12).length).toBe(SHORT_SET.length);
  });
  it('settledFrom finds the first depth of the last unbroken run', () => {
    const l = (moves: string[]) => moves.map((move, i) => ({ depth: 6 + 2 * i, move }));
    expect(settledFrom(l(['a', 'a', 'b', 'b', 'b', 'b', 'b', 'b']), 'b')).toBe(10);
    expect(settledFrom(l(['a', 'a', 'b', 'a', 'b', 'b', 'b', 'b']), 'b')).toBe(14);
    expect(settledFrom(l(['a', 'a', 'a', 'a', 'a', 'a', 'a', 'a']), 'b')).toBe(Infinity);
    expect(settledFrom(l(['b', 'b', 'b', 'b', 'b', 'b', 'b', 'b']), 'b')).toBe(6);
  });
  it('the rules catch a position whose short move is the solution, whose cost is too small, or whose ladder disagrees', () => {
    const good = SHORT_SET[0] as unknown as ShortItem;
    expect(checkShort(good)).toEqual([]);
    expect(checkShort({ ...good, short: good.solution[0] }).length).toBeGreaterThan(0);
    expect(checkShort({ ...good, shortScore: good.score - 100, cost: 100 }).length).toBeGreaterThan(0);
    expect(checkShort({ ...good, ladder: good.ladder.map((x) => (x.depth === 20 ? { ...x, move: good.short } : x)) }).length).toBeGreaterThan(0);
    expect(checkShort({ ...good, from: 6 }).length).toBeGreaterThan(0);
  });
  it('no position was used in an earlier drill', () => {
    const earlier = new Set([...PUZZLES, ...DEFENCE, ...MOMENTUM, ...PSACS, ...ADV, ...DEEP_SET, ...RESIST_SET, ...EDGE_SET, ...COMP_KEPT_SET].map((p) => key(p.fen)));
    for (const p of SHORT_SET) expect(earlier.has(key(p.fen)), p.id).toBe(false);
  });
  it('the picker gives the number asked for, without repeats', () => {
    const s = pickShort({ n: 8, rand: stream(3) });
    expect(s).toHaveLength(8); expect(new Set(s.map((p) => p.id)).size).toBe(8);
    const exclude = new Set(s.map((p) => p.id));
    expect(pickShort({ n: 8, exclude, rand: stream(5) }).some((p) => exclude.has(p.id))).toBe(false);
    expect(themeLabel(SHORT_THEME)).toBe(SHORT_LABEL);
  });
});

describe('the second module of the 2200–2400+ stage: working with the engine', () => {
  it('has three chapters, each with its lesson, in order; the third module is still an outline', () => {
    const mod = MODULES.find((m) => m.id === 'b7-m2')!;
    expect(mod.chapters).toHaveLength(3);
    expect(lessons.map((l) => l.id)).toEqual(['b7-m2-investigate', 'b7-m2-innovation', 'b7-m2-rare-endings']);
    expect(lessons.map((l) => l.id)).toEqual(mod.chapters.map((c) => c.lessonId));
    expect(lessons.map((l) => l.prerequisites)).toEqual([['b7-m1-compare'], ['b7-m2-investigate'], ['b7-m2-innovation']]);
    for (const [i, c] of mod.chapters.entries()) expect(c.concepts, c.title).toEqual([lessons[i].concepts[0]]);
    expect(BANDS.find((b) => b.id === 7)!.status).toBe('partial');
    expect(MODULES.find((m) => m.id === 'b7-m3')!.chapters.some((c) => !!c.lessonId)).toBe(false);
  });
  it('each lesson introduces an idea of the seventh stage and practises on a drill whose note says what it is', () => {
    const want: [string, string, string, RegExp][] = [
      ['b7-m2-investigate', 'analysis.engine', SHORT_THEME, /drill of this module.*You are told the short search’s move.*first choice at each depth from 6 to 20/s],
      ['b7-m2-innovation', 'strategy.innovation', EDGE_THEME, /no drill of its own.*first module of this stage.*cannot be drilled by a program/s],
      ['b7-m2-rare-endings', 'endgame.rare-balance', RESIST_THEME, /no drill of its own.*no set of positions with a queen against two rooks.*2000–2200 stage/s],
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
  it('the numbers the first lesson’s practice note quotes are the depths and the threshold of the search', () => {
    const note = LESSONS.find((x) => x.id === 'b7-m2-investigate')!.practice!.note!;
    expect(note).toContain(`a search to depth ${SHORT.short} plays one move and searches to depths ${SHORT.depth} and ${SHORT.depth2} play another`);
    expect(SHORT.minCost).toBe(150); expect(note).toContain('a pawn and a half or more worse');
    expect(note).toContain(`each depth from ${SHORT.ladder[0]} to ${SHORT.ladder[SHORT.ladder.length - 1]}`);
  });
  it('the constructed position of the innovation lesson is the game’s position after Black’s eighth move with every piece taken off, and the lesson calls it constructed', () => {
    const after8 = fens('kasparov-kramnik-2000-1')[16].split(' ')[0];
    const bare = after8.split('/').map((rank) => rank.replace(/[^kKpP1-8]/g, '1').replace(/\d+/g, (run) => String([...run].reduce((n, ch) => n + Number(ch), 0)))).join('/');
    expect(bare).toBe('3k4/ppp2ppp/2p5/4P3/8/8/PPP2PPP/6K1');
    const l = LESSONS.find((x) => x.id === 'b7-m2-innovation')!;
    const step = l.steps.find((s) => s.fen === `${bare} w - - 0 1`)!;
    expect(step.kind).toBe('choice');
    expect((step as { prompt: string }).prompt).toMatch(/^This is a constructed position, not one from a game/);
    // no other step leaves the game except through that one position
    expect(l.steps.filter((s) => /^[1-8kKpP/]+ [wb] /.test(s.fen ?? '')).length).toBe(1);
  });
  it('what the endgame lesson counts is on the board: twelve men when the ending begins, eleven after Black’s 45th move, and three pawns each from move 42 to move 60', () => {
    const g = fens('leko-kramnik-2004-1');
    const at = (move: number, side: 'w' | 'b') => g[2 * (move - 1) + (side === 'b' ? 1 : 0)]; // the position before that move
    expect(men(at(37, 'b'))).toBe(12);
    expect(men(at(46, 'w'))).toBe(11);
    for (let m = 43; m <= 60; m++) for (const side of ['w', 'b'] as const) { expect(pawns(at(m, side), true), `${m}${side}`).toBe(3); expect(pawns(at(m, side), false), `${m}${side}`).toBe(3); }
    expect(pawns(at(61, 'w'), true)).toBe(2);
    // a queen against two rooks from White's 37th move to the exchange at move 64
    for (let m = 38; m <= 63; m++) expect(at(m, 'w').split(' ')[0].replace(/[^QqRr]/g, '').split('').sort().join(''), String(m)).toBe('Qrr');
    const text = JSON.stringify(LESSONS.find((l) => l.id === 'b7-m2-rare-endings'));
    expect(text).toContain('this position has twelve');
    expect(text).toContain('a position with eleven men');
    expect(text).toContain('The complete tables of solved endings stop at seven men');
  });
  it('where the lessons say the engine and a published account differ, they say which is which', () => {
    const rare = JSON.stringify(LESSONS.find((l) => l.id === 'b7-m2-rare-endings'));
    expect(rare).toContain('The published account marks this position as winning for Black. This app’s engine does not go that far.');
    expect(rare).toContain('this lesson cannot tell you whether the position is a forced win');
    const inv = JSON.stringify(LESSONS.find((l) => l.id === 'b7-m2-investigate'));
    expect(inv).toContain('What any program showed during the preparation in 2004 is not known');
  });
});

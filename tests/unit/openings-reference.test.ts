import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { isMoveOrder, loadReference, locate, report, sanList, walk, type Report } from '../../scripts/openings-reference';
import { stepStart } from '../../scripts/lesson-source-positions';
import { LESSONS } from '../../src/content/index';
import { OPENINGS } from '../../src/content/openings';
import { OPENING_SOURCES, openingSourceNote } from '../../src/content/openingSources';

/**
 * Opening lines and book positions are compared with the Lichess openings list (tests/fixtures/openings: 3,865
 * named lines, public domain). The comparison is by position, so a line that reaches a named position by another
 * move order still counts.
 *
 * What this can and cannot show: that the moves of a line are the moves of a named opening for as far as the list
 * goes (4 to 28 half-moves, depending on the opening), and that the name used is the list's name. Moves after the
 * last position the list knows are not covered by it.
 */
const recorded = JSON.parse(readFileSync(new URL('../fixtures/openings/checked.json', import.meta.url), 'utf8')) as Report;
const current = report(OPENINGS, LESSONS);

/** the family the list must name somewhere along each Opening Academy line */
const FAMILY: Record<string, RegExp> = {
  italian: /^Italian Game/, qgd: /^Queen's Gambit Declined/, london: /London System/, 'ruy-lopez': /^Ruy Lopez/, scotch: /^Scotch Game/,
  'caro-kann': /^Caro-Kann Defense/, french: /^French Defense/, sicilian: /^Sicilian Defense: Dragon Variation/, 'kings-indian': /^King's Indian Defense/,
  'scholars-mate': /^Bishop's Opening/, legal: /^Philidor Defense/, 'fried-liver': /Fried Liver Attack|Two Knights Defense/,
};
/** traps and mistakes that the list knows by name: the line in the app must pass through the named position */
const NAMED_TRAPS: [study: string, mistake: RegExp, name: RegExp][] = [
  ['ruy-lopez', /Noah/, /Noah's Ark Trap/],
  ['french', /d-pawn/, /Milner-Barry Gambit/],
  ['fried-liver', /recapture/, /Fried Liver Attack/],
];

describe('the openings reference', () => {
  const ref = loadReference();
  it('is the complete list, and every line in it is legal', () => {
    expect(ref.lines).toBe(3865); // loadReference plays every line; an illegal move would have thrown
    expect(ref.onLine.size).toBeGreaterThan(7500);
    expect(locate('rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2').name?.name).toBe("King's Knight Opening");
  });
  it('follows a line by position, not by move order', () => {
    const a = walk(sanList('1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.Ba4 Nf6 5.O-O Be7 6.Re1 b5 7.Bb3 d6'));
    expect(a.onLineUntil).toBe(14); expect(a.deepest?.eco).toBe('C88');
    const transposed = walk(sanList('1.Nf3 Nf6 2.c4 g6 3.Nc3 Bg7 4.e4 d6 5.d4 O-O 6.Be2 e5')); // a King's Indian by an English move order
    expect(transposed.deepest?.name).toMatch(/^King's Indian Defense/); expect(transposed.lastKnown).toBe(12);
    const nonsense = walk(sanList('1.a4 h5 2.Ra3 Rh6'));
    expect(nonsense.lastKnown).toBeLessThan(3);
  });
});

describe('the Opening Academy against the reference', () => {
  it('has a family check for every study', () => {
    expect(Object.keys(FAMILY).sort()).toEqual(OPENINGS.map((o) => o.id).sort());
  });
  for (const o of OPENINGS) it(`${o.id}: the moves are those of the opening it is named after`, () => {
    const first = walk(sanList(o.firstMoves));
    // a trap's first moves end with the move that sets the trap, which the reference need not know
    expect(first.onLineUntil, `${o.id}: the first moves ${o.firstMoves} are not a line of the reference`).toBeGreaterThanOrEqual(first.total - (o.kind === 'trap' ? 1 : 0));
    const w = walk(o.moves.map((m) => m.san));
    expect(w.passed.some((p) => FAMILY[o.id].test(p.name)), `${o.id}: the line never reaches a position the reference calls ${FAMILY[o.id]}`).toBe(true);
    // an opening study follows named theory for at least its first ten half-moves (a trap leaves it sooner, by design)
    if (o.kind === 'opening') expect(w.lastKnown, `${o.id}: the reference loses the line after ${w.lastKnown} half-moves`).toBeGreaterThanOrEqual(10);
    else expect(w.onLineUntil).toBeGreaterThanOrEqual(5);
  });
  it('named traps pass through the position the reference gives that name', () => {
    for (const [id, title, name] of NAMED_TRAPS) {
      const m = (OPENINGS.find((o) => o.id === id)!.mistakes ?? []).find((x) => title.test(x.title));
      expect(m, `${id}: no mistake matching ${title}`).toBeDefined();
      expect(walk(sanList(m!.line)).passed.some((p) => name.test(p.name)), `${id}: ${m!.title}`).toBe(true);
    }
  });
});

describe('lesson positions against the reference', () => {
  const steps = LESSONS.flatMap((l) => (l.steps as { kind: string; title?: string; fen?: string; prompt?: string; beats?: { text: string }[] }[]).map((s, i) => ({ l, s, i })));
  it('every position written as a move order starts as a named opening', () => {
    const lines = Object.entries(current.lessonLines);
    expect(lines.length).toBeGreaterThan(120);
    for (const [line, c] of lines) {
      expect(c.name, `${c.lessons[0]}: "${line}" never reaches a named position`).not.toBe('');
      expect(c.followed, `${c.lessons[0]}: "${line}" leaves the reference at once`).toBeGreaterThanOrEqual(Math.min(2, c.plies));
    }
  });
  it('no diagram hides a position the reference knows: book positions are written as their move order', () => {
    // A position that lies on a named line after move two must be given as "1.e4 e5 2.Nf3 ...", so that the
    // comparison above covers it. (Diagrams are for middlegames, endings and positions from practice games.)
    for (const { l, s, i } of steps) {
      if (!s.fen || isMoveOrder(s.fen)) continue;
      const c = stepStart(s.fen); if (!c) continue;
      const fen = c.fen(); if (+fen.split(' ')[5] < 3) continue;
      expect(locate(fen).onLine, `${l.id} step ${i + 1}: this diagram is a known opening position; write it as its moves from move one`).toBe(false);
    }
  });
  it('a step that calls its position a book position or a main line gives the moves that lead to it', () => {
    const claims = /\b(book position|book line|main line of|a line of the|Variation of the|variation of the)\b/;
    const not = /practice game|engine game|engine played|constructed/;
    for (const { l, s, i } of steps) {
      if (!s.fen || isMoveOrder(s.fen)) continue;
      const text = `${s.title ?? ''} ${s.prompt ?? ''} ${(s.beats ?? []).map((b) => b.text).join(' ')}`;
      expect(claims.test(text) && !not.test(text), `${l.id} step ${i + 1} names a book line but shows a diagram; write the position as its moves from move one`).toBe(false);
    }
  });
});

describe('the recorded comparison', () => {
  // tests/fixtures/openings/checked.json is written by `npm run check:openings -- --write`. A new or changed
  // opening line makes this fail until the comparison has been run again and its result read.
  it('matches the content as it is now', () => {
    expect(Object.keys(current.academy)).toEqual(Object.keys(recorded.academy));
    for (const id of Object.keys(current.academy)) expect(current.academy[id], id).toEqual(recorded.academy[id]);
    expect(Object.keys(current.lessonLines).sort()).toEqual(Object.keys(recorded.lessonLines).sort());
    for (const line of Object.keys(current.lessonLines)) expect(current.lessonLines[line], line).toEqual(recorded.lessonLines[line]);
  });
  it('is what the app shows beside each Opening Academy line', () => {
    for (const o of OPENINGS) {
      const c = current.academy[o.id].line; const s = OPENING_SOURCES[o.id];
      expect(s, o.id).toEqual({ plies: c.plies, lastKnown: c.lastKnown, eco: c.eco, name: c.name });
      const note = openingSourceNote(o.id);
      expect(note).toContain(c.name); expect(note).toContain(`code ${c.eco}`);
      if (c.lastKnown >= c.plies) expect(note).toMatch(/^Every move of this line was found/);
      else expect(note).toContain(`${c.lastKnown % 2 ? 'White' : 'Black'}’s move ${Math.ceil(c.lastKnown / 2)}`);
    }
    expect(openingSourceNote('no-such-opening')).toMatch(/have not been compared/);
  });
  it('covers every stage that has lessons', () => {
    const bands = new Set(Object.values(current.lessonLines).flatMap((c) => c.lessons.map((id) => id.slice(0, 2))));
    expect([...bands].sort()).toEqual(['b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7']);
  });
});

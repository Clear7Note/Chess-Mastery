import { describe, expect, it } from 'vitest';
import { stepStart } from '../../scripts/lesson-source-positions';
import { Chess } from '../../src/chess/core';
import { material } from '../../src/chess/insight';
import { CONCEPTS, CONCEPT_BY_ID } from '../../src/content/concepts';
import { LESSONS, MODULES } from '../../src/content/index';
import {
  ADV, ADV_BLURB, ADV_DRILLS, ADV_KINDS, ADV_KIND_OF, ADV_LABEL, ADV_MIXED_THEME, ATTACK, DEFENCE, DEFEND, MOMENTUM, POSITIONAL, PUZZLES, SACS, TAKES, TEMPTS, TEMPT_THEME,
  advKind, advPool, advPoolSize, isAdvDrill, pickAdv, pickTempts, themeLabel,
} from '../../src/content/practice';
import { CONCEPT_THEMES, bankCovers } from '../../src/learning/recommend';

/** a repeatable random source, so a failure can be reproduced */
const seeded = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const key = (fen: string) => fen.split(' ').slice(0, 4).join(' ');
const play = (c: Chess, u: string) => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
const of = (kind: string) => ADV.filter((p) => advKind(p) === kind);
const pieces = (fen: string) => (fen.split(' ')[0].match(/[nbrqNBRQ]/g) ?? []).length;

describe('the advanced tactics set', () => {
  it('every position has one kind, a legal solution that ends on the solver’s move, and is a middlegame', () => {
    expect(ADV.length).toBeGreaterThanOrEqual(150);
    expect(new Set(ADV.map((p) => p.id)).size).toBe(ADV.length);
    expect(new Set(ADV.map((p) => key(p.fen))).size).toBe(ADV.length);
    for (const p of ADV) {
      expect(p.kind, p.id).toBe('adv'); expect(p.themes, p.id).toHaveLength(1);
      expect(ADV_KINDS, p.id).toContain(advKind(p));
      expect(p.solution.length % 2, p.id).toBe(1);
      expect(pieces(p.fen), p.id).toBeGreaterThanOrEqual(4);
      const c = new Chess(p.fen);
      for (const u of p.solution) play(c, u);
      // the second choice and its line can be played too
      const d = new Chess(p.fen); play(d, p.alt!); for (const u of p.altLine ?? []) play(d, u);
      expect(p.alt, p.id).not.toBe(p.solution[0]);
      expect(p.gap, p.id).toBeGreaterThanOrEqual(140);
    }
  });
  it('quiet winning moves are quiet and winning: no capture, no check, and at least two pawns ahead', () => {
    const xs = of('quiet-win'); expect(xs.length).toBeGreaterThanOrEqual(40);
    for (const p of xs) {
      const c = new Chess(p.fen); expect(c.inCheck(), p.id).toBe(false);
      const m = play(c, p.solution[0]);
      expect(m.captured, p.id).toBeUndefined(); expect(c.inCheck(), p.id).toBe(false);
      expect(p.score, p.id).toBeGreaterThanOrEqual(200);
    }
  });
  it('in-between moves: the opponent has just captured, a recapture exists and is playable, and the solution is a different move that is clearly better', () => {
    const xs = of('zwischenzug'); expect(xs.length).toBeGreaterThanOrEqual(40);
    for (const p of xs) {
      expect(p.last, p.id).toBeTruthy();
      const before = new Chess(p.last!.fen); const lm = play(before, p.last!.move);
      expect(lm.captured, p.id).toBeTruthy(); expect(key(before.fen()), p.id).toBe(key(p.fen));
      const c = new Chess(p.fen); expect(c.inCheck(), p.id).toBe(false);
      const re = play(new Chess(p.fen), p.recapture!);
      expect(re.to, p.id).toBe(lm.to); expect(re.captured, p.id).toBeTruthy();
      const first = play(c, p.solution[0]);
      expect(first.to === lm.to && !!first.captured, p.id).toBe(false);
      expect(p.recaptureLoss, p.id).toBeGreaterThanOrEqual(120);
      expect(p.score, p.id).toBeGreaterThanOrEqual(-50);
    }
  });
  it('refutations: the move just played was a capture or a check, one reply wins and the next best does not', () => {
    const xs = of('refute'); expect(xs.length).toBeGreaterThanOrEqual(8);
    for (const p of xs) {
      const before = new Chess(p.last!.fen); const lm = play(before, p.last!.move);
      expect(!!lm.captured || before.inCheck(), p.id).toBe(true);
      expect(key(before.fen()), p.id).toBe(key(p.fen));
      expect(p.score, p.id).toBeGreaterThanOrEqual(150); expect(p.gap, p.id).toBeGreaterThanOrEqual(200);
      // never simply taking back the piece that moved: that is a decision one move earlier, not a puzzle
      const first = play(new Chess(p.fen), p.solution[0]);
      expect(!!first.captured && first.to === lm.to, p.id).toBe(false);
    }
  });
  it('sacrifices that take time: three moves or more by the solver, who is behind in material after the first two', () => {
    const xs = of('multi-sac'); expect(xs.length).toBeGreaterThanOrEqual(8);
    for (const p of xs) {
      expect(p.solution.length, p.id).toBeGreaterThanOrEqual(5);
      const c = new Chess(p.fen); const M = c.turn(); const mine = () => (M === 'w' ? 1 : -1) * material(c).diff; const m0 = mine();
      play(c, p.solution[0]); play(c, p.solution[1]); expect(mine(), p.id).toBeLessThanOrEqual(m0 - 2);
      play(c, p.solution[2]); play(c, p.solution[3]); expect(mine(), p.id).toBeLessThanOrEqual(m0 - 1);
      expect(p.deficit, p.id).toBeGreaterThanOrEqual(1);
      expect(p.score, p.id).toBeGreaterThanOrEqual(200);
    }
  });
  it('the only move, twice: two moves by the solver, nothing won, and the position is held', () => {
    const xs = of('defend-deep'); expect(xs.length).toBeGreaterThanOrEqual(40);
    for (const p of xs) {
      expect(p.solution.length, p.id).toBeGreaterThanOrEqual(3);
      const c = new Chess(p.fen); expect(c.inCheck(), p.id).toBe(false);
      const M = c.turn(); const m0 = (M === 'w' ? 1 : -1) * material(c).diff;
      for (const u of p.solution) play(c, u);
      expect(Math.abs((M === 'w' ? 1 : -1) * material(c).diff - m0), p.id).toBeLessThanOrEqual(1);
      expect(p.score, p.id).toBeGreaterThanOrEqual(-100); expect(p.score, p.id).toBeLessThanOrEqual(150);
      expect(p.gap, p.id).toBeGreaterThanOrEqual(250);
    }
  });
  it('shares no position with any other practice set', () => {
    const other = new Set([...PUZZLES, ...POSITIONAL, ...DEFENCE, ...DEFEND, ...ATTACK, ...MOMENTUM, ...SACS, ...TAKES].map((p) => key(p.fen)));
    expect(ADV.filter((p) => other.has(key(p.fen)))).toEqual([]);
    expect(TEMPTS.filter((p) => other.has(key(p.fen)))).toEqual([]);
  });
});

describe('does it work against the best defence?', () => {
  it('has as many moves that work as moves that do not, each a capture or a check or a move that leaves a piece to be taken', () => {
    expect(TEMPTS.length).toBeGreaterThanOrEqual(40);
    expect(new Set(TEMPTS.map((t) => t.id)).size).toBe(TEMPTS.length);
    expect(new Set(TEMPTS.map((t) => key(t.fen))).size).toBe(TEMPTS.length);
    expect(TEMPTS.filter((t) => t.sound).length).toBe(TEMPTS.filter((t) => !t.sound).length);
  });
  it('a move that works is the engine’s first choice and leaves the mover at least two pawns ahead after the best reply', () => {
    const V: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
    for (const t of TEMPTS.filter((x) => x.sound)) {
      // and it does not look safe: a check or capture played instead of a recapture, a piece given for a smaller one, or a reply that hits back
      const r = new Chess(t.fen); const m = play(r, t.move);
      const gives = r.moves({ verbose: true }).some((x) => x.to === m.to && x.captured) && V[m.piece] > V[m.captured ?? ''];
      const reply = t.line[1] ? play(r, t.line[1]) : null;
      const hitsBack = !!reply && (r.inCheck() || (!!reply.captured && reply.captured !== 'p' && reply.to !== m.to));
      expect(gives || hitsBack || t.id.startsWith('tz'), t.id).toBe(true);
      expect(t.best, t.id).toBe(t.move); expect(t.loss, t.id).toBe(0);
      expect(t.score, t.id).toBeGreaterThanOrEqual(200);
      expect(t.line[0], t.id).toBe(t.move);
      const c = new Chess(t.fen); for (const u of t.line) play(c, u);
    }
  });
  it('a move that fails is refuted by one reply, which is stored with the next best reply', () => {
    for (const t of TEMPTS.filter((x) => !x.sound)) {
      expect(t.best, t.id).not.toBe(t.move);
      expect(t.score, t.id).toBeLessThanOrEqual(-150);
      expect(t.loss, t.id).toBeGreaterThanOrEqual(110);
      expect(t.line[0], t.id).toBe(t.move); expect(t.line.length, t.id).toBeGreaterThanOrEqual(2);
      const c = new Chess(t.fen); const m = play(c, t.move);
      expect(!!m.captured || c.inCheck(), t.id).toBe(true);
      for (const u of t.line.slice(1)) play(c, u);
      expect(t.natural, t.id).toBeTruthy(); expect(t.natural, t.id).not.toBe(t.line[1]);
      const d = new Chess(t.fen); for (const u of t.naturalLine ?? []) play(d, u);
      expect(t.naturalLine?.[1], t.id).toBe(t.natural);
      const b = new Chess(t.fen); for (const u of t.bestLine) play(b, u);
    }
  });
  it('no decision shows the position one move before a refutation puzzle', () => {
    const before = new Set(ADV.filter((p) => p.last).map((p) => key(p.last!.fen)));
    expect(TEMPTS.filter((t) => before.has(key(t.fen)))).toEqual([]);
  });
  it('a session is half and half, without repeats', () => {
    const got = pickTempts({ n: 8, rand: seeded(3) });
    expect(got).toHaveLength(8); expect(new Set(got.map((t) => t.id)).size).toBe(8);
    expect(got.filter((t) => t.sound)).toHaveLength(4);
    expect(pickTempts({ n: 8, rand: seeded(3), exclude: new Set(got.map((t) => t.id)) }).some((t) => got.includes(t))).toBe(false);
  });
});

describe('the advanced tactics module', () => {
  it('has seven drills, each with a name, a description and enough positions for a session', () => {
    expect(ADV_DRILLS).toEqual(['adv-quiet', 'adv-between', 'adv-refute', 'adv-sacrifice', 'adv-defend', ADV_MIXED_THEME, TEMPT_THEME]);
    for (const t of ADV_DRILLS) {
      expect(isAdvDrill(t)).toBe(true);
      expect(ADV_LABEL[t].length, t).toBeGreaterThan(8); expect(ADV_BLURB[t].length, t).toBeGreaterThan(40);
      expect(themeLabel(t), t).toBe(ADV_LABEL[t]);
      expect(advPoolSize(t), t).toBeGreaterThanOrEqual(8);
    }
    expect(isAdvDrill('quiet-win')).toBe(false);
    expect(advPool(ADV_MIXED_THEME)).toBe(ADV);
    for (const t of ['adv-quiet', 'adv-between', 'adv-refute', 'adv-sacrifice', 'adv-defend'] as const) expect(advPool(t).every((p) => advKind(p) === ADV_KIND_OF[t]), t).toBe(true);
  });
  it('a session of one drill holds only its kind, and a mixed session holds all five', () => {
    const one = pickAdv('adv-between', { n: 8, rand: seeded(1) });
    expect(one).toHaveLength(8); expect(new Set(one.map((p) => p.id)).size).toBe(8);
    expect(one.every((p) => advKind(p) === 'zwischenzug')).toBe(true);
    const mixed = pickAdv(ADV_MIXED_THEME, { n: 10, rand: seeded(4) });
    expect(mixed).toHaveLength(10); expect(new Set(mixed.map((p) => p.id)).size).toBe(10);
    expect(new Set(mixed.map((p) => advKind(p))).size).toBe(5);
    expect(pickAdv('adv-quiet', { n: 8, rand: seeded(1), exclude: new Set(one.map((p) => p.id)) })).toHaveLength(8);
  });
  it('each of its six ideas is a stage-four concept with its own drill', () => {
    const map: Record<string, string> = { 'calc.quiet-move': 'adv-quiet', 'calc.intermediate': 'adv-between', 'calc.counter-combination': 'adv-refute', 'calc.long-sacrifice': 'adv-sacrifice', 'calc.defensive': 'adv-defend', 'calc.best-defence': TEMPT_THEME };
    for (const [concept, theme] of Object.entries(map)) {
      expect(CONCEPT_BY_ID[concept], concept).toBeTruthy();
      expect(CONCEPTS.find((c) => c.id === concept)!.band, concept).toBe(4);
      expect(CONCEPT_THEMES[concept], concept).toEqual([theme]);
      expect(bankCovers(concept, theme), concept).toBe(true);
    }
  });
  it('is on the path as six lessons in order, each practised with its own drill', () => {
    const mod = MODULES.find((m) => m.id === 'b4-m3')!;
    expect(mod.chapters.map((c) => c.lessonId)).toEqual(['b4-m3-quiet', 'b4-m3-between', 'b4-m3-counter', 'b4-m3-sacrifices', 'b4-m3-defence', 'b4-m3-best-defence']);
    const ls = LESSONS.filter((l) => l.module === 'b4-m3').sort((a, b) => a.order - b.order);
    expect(ls.map((l) => l.id)).toEqual(mod.chapters.map((c) => c.lessonId));
    expect(ls.map((l) => l.practice!.themes)).toEqual([['adv-quiet'], ['adv-between'], ['adv-refute'], ['adv-sacrifice'], ['adv-defend'], [TEMPT_THEME]]);
    expect(ls.map((l) => l.concepts[0])).toEqual(mod.chapters.map((c) => c.concepts![0]));
    expect(ls[0].prerequisites).toEqual(['b4-m2-transformations']);
    for (let i = 1; i < ls.length; i++) expect(ls[i].prerequisites, ls[i].id).toEqual([ls[i - 1].id]);
  });
  it('no practice position repeats a position that one of its lessons shows or reaches', () => {
    const taught = new Set<string>();
    for (const l of LESSONS.filter((x) => x.module === 'b4-m3')) {
      let c: Chess | null = null;
      for (const s of l.steps as { kind: string; fen?: string; moves?: { san: string }[]; accept?: { san: string }[]; reply?: { move: string } }[]) {
        if (s.fen) c = stepStart(s.fen);
        if (!c) continue;
        taught.add(key(c.fen()));
        if (s.kind === 'sequence') for (const m of s.moves ?? []) { c.move(m.san); taught.add(key(c.fen())); }
        if (s.kind === 'move' && s.accept?.[0]) { c.move(s.accept[0].san); taught.add(key(c.fen())); if (s.reply) { c.move(s.reply.move); taught.add(key(c.fen())); } }
      }
    }
    expect(taught.size).toBeGreaterThan(20);
    expect(ADV.filter((p) => taught.has(key(p.fen)))).toEqual([]);
    expect(TEMPTS.filter((p) => taught.has(key(p.fen)))).toEqual([]);
  });
});

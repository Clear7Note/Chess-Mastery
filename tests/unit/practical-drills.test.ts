import { describe, expect, it } from 'vitest';
import { stepStart } from '../../scripts/lesson-source-positions';
import { Chess } from '../../src/chess/core';
import { piecesEnPrise } from '../../src/chess/restricted';
import { CONCEPTS, CONCEPT_BY_ID } from '../../src/content/concepts';
import { LESSONS, MODULES } from '../../src/content/index';
import {
  ADV, ASKS, ASKS_REST, ASKS_WORSE, ATTACK, CASH, COMPS, CRIT, DEFENCE, DEFEND, HOLD, MOMENTUM, POSITIONAL, PRAC_BLURB, PRAC_DRILLS, PRAC_LABEL, PSACQ, PSACS, PUZZLES, SACS, SHUT, TAKES, TEMPTS, UNBAL,
  isPracDrill, pickAsks, pickCash, pickCrit, pracPoolSize, themeLabel,
} from '../../src/content/practice';
import { CONCEPT_THEMES, bankCovers } from '../../src/learning/recommend';

/** a repeatable random source, so a failure can be reproduced */
const seeded = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const key = (fen: string) => fen.split(' ').slice(0, 4).join(' ');
const play = (c: Chess, u: string) => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
/** the move in the position, or null when it is not legal there */
const legal = (fen: string, u: string) => { try { return play(new Chess(fen), u); } catch { return null; } };
const after = (fen: string, line: string[]) => { const c = new Chess(fen); for (const u of line) play(c, u); return c.fen(); };
const count = (fen: string) => { const b = fen.split(' ')[0]; const n = (ch: string) => b.split(ch).length - 1; return { P: n('P'), M: n('N') + n('B'), R: n('R'), Q: n('Q'), p: n('p'), m: n('n') + n('b'), r: n('r'), q: n('q') }; };
/** pawns, minor pieces, rooks and queens of `side` minus the other side's */
const balance = (fen: string, side: 'w' | 'b') => { const k = count(fen); const s = side === 'w' ? 1 : -1; return { p: s * (k.P - k.p), m: s * (k.M - k.m), r: s * (k.R - k.r), q: s * (k.Q - k.q) }; };
const points = (b: { p: number; m: number; r: number; q: number }) => b.p + 3 * b.m + 5 * b.r + 9 * b.q;
const mover = (fen: string) => fen.split(' ')[1] as 'w' | 'b';
/** neither a capture nor a promotion nor a check */
const quiet = (fen: string, u: string) => { const c = new Chess(fen); const m = play(c, u); return !m.captured && !m.promotion && !c.inCheck(); };
/** what every position of the module is: a middlegame in which nobody is in check and there is a real choice */
function checkPosition(id: string, fen: string) {
  const c = new Chess(fen); const board = fen.split(' ')[0];
  expect(c.inCheck(), id).toBe(false);
  expect(c.moves().length, id).toBeGreaterThanOrEqual(6);
  expect((board.match(/[a-zA-Z]/g) ?? []).length, id).toBeGreaterThanOrEqual(14);
  expect((board.match(/[NBRQ]/g) ?? []).length, id).toBeGreaterThanOrEqual(2); expect((board.match(/[nbrq]/g) ?? []).length, id).toBeGreaterThanOrEqual(2);
}
const unique = (xs: { id: string; fen: string }[]) => { expect(new Set(xs.map((x) => x.id)).size).toBe(xs.length); expect(new Set(xs.map((x) => key(x.fen))).size).toBe(xs.length); };

describe('the practical decision sets', () => {
  it('one move or several: as many of each; one quiet move at least 1.2 pawns ahead of the rest, or at least four moves within 0.3 of each other', () => {
    expect(CRIT.length).toBeGreaterThanOrEqual(40); unique(CRIT);
    expect(CRIT.filter((p) => p.one).length).toBe(CRIT.filter((p) => !p.one).length);
    for (const p of CRIT) {
      checkPosition(p.id, p.fen);
      expect(legal(p.fen, p.best), p.id).toBeTruthy(); expect(p.line[0], p.id).toBe(p.best);
      expect(() => after(p.fen, p.line), p.id).not.toThrow();
      if (p.one) {
        expect(quiet(p.fen, p.best), p.id).toBe(true);
        expect(p.gap!, p.id).toBeGreaterThanOrEqual(120); expect(Math.abs(p.score), p.id).toBeLessThanOrEqual(300);
        expect(p.second, p.id).not.toBe(p.best); expect(legal(p.fen, p.second!), p.id).toBeTruthy();
        expect(() => after(p.fen, [p.second!, ...p.secondLine!]), p.id).not.toThrow();
      } else {
        expect(p.good!.length, p.id).toBeGreaterThanOrEqual(4); expect(p.good![0].move, p.id).toBe(p.best);
        expect(new Set(p.good!.map((g) => g.move)).size, p.id).toBe(p.good!.length);
        for (const g of p.good!) { expect(legal(p.fen, g.move), p.id).toBeTruthy(); expect(p.score - g.score, p.id).toBeLessThanOrEqual(30); expect(p.score - g.score, p.id).toBeGreaterThanOrEqual(0); }
        expect(Math.abs(p.score), p.id).toBeLessThanOrEqual(150);
      }
    }
  });
  it('keep the advantage: one to five points ahead, clearly better, and one quiet move at least a pawn better than the second choice', () => {
    expect(HOLD.length).toBeGreaterThanOrEqual(40); unique(HOLD);
    for (const p of HOLD) {
      checkPosition(p.id, p.fen);
      expect(p.kind, p.id).toBe('hold'); expect(p.themes, p.id).toEqual(['hold']);
      expect(p.solution, p.id).toHaveLength(1); expect(p.line![0], p.id).toBe(p.solution[0]);
      expect(quiet(p.fen, p.solution[0]), p.id).toBe(true);
      const ahead = points(balance(p.fen, mover(p.fen)));
      expect(ahead, p.id).toBeGreaterThanOrEqual(1); expect(ahead, p.id).toBeLessThanOrEqual(5); expect(p.ahead, p.id).toBe(ahead);
      expect(p.score!, p.id).toBeGreaterThanOrEqual(120); expect(p.score!, p.id).toBeLessThanOrEqual(700);
      expect(p.gap!, p.id).toBeGreaterThanOrEqual(100);
      expect(p.alt, p.id).not.toBe(p.solution[0]);
      expect(() => after(p.fen, p.line!), p.id).not.toThrow(); expect(() => after(p.fen, [p.alt!, ...p.altLine!]), p.id).not.toThrow();
      // what the opponent would do with a free move is a line he can really play with the move given to him
      if (p.threat) { const f = p.fen.split(' '); f[1] = f[1] === 'w' ? 'b' : 'w'; f[3] = '-'; expect(() => after(f.join(' '), [p.threat!, ...p.threatLine!]), p.id).not.toThrow(); }
    }
  });
  it('take the pawn or build: as many of each; material level, the pawn stays won for a move, and the move it is weighed against is not a capture', () => {
    expect(CASH.length).toBeGreaterThanOrEqual(16); unique(CASH);
    expect(CASH.filter((p) => p.cash).length).toBe(CASH.filter((p) => !p.cash).length);
    for (const p of CASH) {
      checkPosition(p.id, p.fen);
      const side = mover(p.fen); const d0 = balance(p.fen, side);
      expect(points(d0) === 0, p.id).toBe(true);
      const m = legal(p.fen, p.move)!; expect(m, p.id).toBeTruthy();
      expect(m.captured, p.id).toBe('p'); expect(m.promotion, p.id).toBeUndefined();
      expect(p.line[0], p.id).toBe(p.move); expect(() => after(p.fen, p.line), p.id).not.toThrow();
      expect(p.score, p.id).toBeGreaterThanOrEqual(70); expect(p.score, p.id).toBeLessThanOrEqual(350);
      // after the capture and the reply the mover is exactly the pawn ahead: no sacrifice, and not taken back
      const up = (n: number) => { const b = balance(after(p.fen, p.line.slice(0, n)), side); return b.p === d0.p + 1 && b.m === d0.m && b.r === d0.r && b.q === d0.q; };
      expect(up(2), p.id).toBe(true);
      expect(p.best, p.id).not.toBe(p.move); expect(p.bestLine[0], p.id).toBe(p.best);
      expect(legal(p.fen, p.best)!.captured, p.id).toBeUndefined();
      expect(() => after(p.fen, p.bestLine), p.id).not.toThrow();
      if (p.cash) { expect(p.loss, p.id).toBe(0); expect(p.gap!, p.id).toBeGreaterThanOrEqual(50); expect(up(4), p.id).toBe(true); expect(up(6), p.id).toBe(true); }
      else expect(p.loss, p.id).toBeGreaterThanOrEqual(70);
      // the move it is weighed against wins no material in its own line
      expect(points(balance(after(p.fen, p.bestLine.slice(0, 4)), side)), p.id).toBeLessThanOrEqual(0);
    }
  });
  it('which move asks more: two moves of the same value; one leaves a single quiet reply and attacks no piece, the other leaves at least three', () => {
    expect(ASKS.length).toBeGreaterThanOrEqual(16); unique(ASKS);
    for (const p of ASKS) {
      checkPosition(p.id, p.fen);
      expect(p.ask, p.id).not.toBe(p.wide);
      const a = legal(p.fen, p.ask)!, w = legal(p.fen, p.wide)!; expect(a, p.id).toBeTruthy(); expect(w, p.id).toBeTruthy();
      expect(quiet(p.fen, p.ask), p.id).toBe(true);
      const fa = after(p.fen, [p.ask]), fw = after(p.fen, [p.wide]);
      // the question is not "your piece is attacked": the asking move leaves no knight, bishop, rook or queen en prise
      expect(piecesEnPrise(fa, mover(fa)), p.id).toEqual([]);
      expect(Math.abs(p.scoreAsk - p.scoreWide), p.id).toBeLessThanOrEqual(25);
      expect(quiet(fa, p.only), p.id).toBe(true); expect(p.next, p.id).not.toBe(p.only); expect(legal(fa, p.next), p.id).toBeTruthy();
      expect(p.nextCost, p.id).toBeGreaterThanOrEqual(100);
      expect(() => after(fa, [p.only, ...p.onlyLine]), p.id).not.toThrow(); expect(() => after(fa, [p.next, ...p.nextLine]), p.id).not.toThrow();
      expect(p.replies.length, p.id).toBeGreaterThanOrEqual(3); expect(p.replies[0].cost, p.id).toBe(0);
      expect(new Set(p.replies.map((r) => r.move)).size, p.id).toBe(p.replies.length);
      for (const r of p.replies) { expect(legal(fw, r.move), p.id).toBeTruthy(); expect(r.cost, p.id).toBeLessThanOrEqual(35); }
      const best = Math.max(p.scoreAsk, p.scoreWide);
      expect(p.stand, p.id).toBe(best <= -80 ? 'worse' : best >= 80 ? 'better' : 'level');
      expect(best, p.id).toBeGreaterThanOrEqual(-400); expect(best, p.id).toBeLessThanOrEqual(300);
    }
    expect(ASKS_WORSE.length + ASKS_REST.length).toBe(ASKS.length);
    expect(ASKS_WORSE.every((p) => p.stand === 'worse')).toBe(true); expect(ASKS_REST.some((p) => p.stand === 'worse')).toBe(false);
  });
  it('unlike material: different kinds of piece within two points, near level, and the first choice leaves the material as it is', () => {
    expect(UNBAL.length).toBeGreaterThanOrEqual(40); unique(UNBAL);
    for (const p of UNBAL) {
      checkPosition(p.id, p.fen);
      expect(p.kind, p.id).toBe('unbal'); expect(p.themes, p.id).toEqual(['unbalanced']);
      const side = mover(p.fen); const d = balance(p.fen, side);
      expect(d.m !== 0 || d.r !== 0 || d.q !== 0, p.id).toBe(true); expect(Math.abs(points(d)), p.id).toBeLessThanOrEqual(2);
      expect(Math.abs(p.score!), p.id).toBeLessThanOrEqual(150); expect(p.gap!, p.id).toBeGreaterThanOrEqual(50);
      expect(p.solution, p.id).toHaveLength(1); expect(p.line![0], p.id).toBe(p.solution[0]);
      expect(p.line!.length, p.id).toBeGreaterThanOrEqual(4);
      expect(balance(after(p.fen, p.line!.slice(0, 4)), side), p.id).toEqual(d);
      expect(p.alt, p.id).not.toBe(p.solution[0]); expect(() => after(p.fen, [p.alt!, ...p.altLine!]), p.id).not.toThrow();
    }
  });
  it('share no position with each other or with any other practice set', () => {
    const mine = [...CRIT, ...HOLD, ...CASH, ...ASKS, ...UNBAL].map((p) => key(p.fen));
    expect(new Set(mine).size).toBe(mine.length);
    const other = new Set([...PUZZLES, ...POSITIONAL, ...DEFENCE, ...DEFEND, ...ATTACK, ...MOMENTUM, ...SACS, ...TAKES, ...ADV, ...TEMPTS, ...COMPS, ...PSACS, ...PSACQ, ...SHUT].map((p) => key(p.fen)));
    expect(mine.filter((k) => other.has(k))).toEqual([]);
  });
});

describe('the practical decision-making module', () => {
  it('has six drills, each with a name, a description and enough positions for a session', () => {
    expect(PRAC_DRILLS).toEqual(['prac-asks', 'prac-unbal', 'prac-cash', 'prac-hold', 'prac-problems', 'prac-critical']);
    for (const t of PRAC_DRILLS) {
      expect(isPracDrill(t)).toBe(true);
      expect(PRAC_LABEL[t].length, t).toBeGreaterThan(8); expect(PRAC_BLURB[t].length, t).toBeGreaterThan(40);
      expect(themeLabel(t), t).toBe(PRAC_LABEL[t]);
      expect(pracPoolSize(t), t).toBeGreaterThanOrEqual(8);
    }
    expect(isPracDrill('hold')).toBe(false);
    expect(pracPoolSize('prac-asks')).toBe(ASKS_REST.length); expect(pracPoolSize('prac-problems')).toBe(ASKS_WORSE.length);
    expect(pracPoolSize('prac-critical')).toBe(CRIT.length); expect(pracPoolSize('prac-cash')).toBe(CASH.length);
  });
  it('a session of decisions is half and half and without repeats, and the two "asks" drills do not share positions', () => {
    const crit = pickCrit({ n: 8, rand: seeded(2) });
    expect(crit).toHaveLength(8); expect(new Set(crit.map((p) => p.id)).size).toBe(8); expect(crit.filter((p) => p.one)).toHaveLength(4);
    expect(pickCrit({ n: 8, rand: seeded(2), exclude: new Set(crit.map((p) => p.id)) }).some((p) => crit.includes(p))).toBe(false);
    const cash = pickCash({ n: 8, rand: seeded(3) });
    expect(cash).toHaveLength(8); expect(new Set(cash.map((p) => p.id)).size).toBe(8); expect(cash.filter((p) => p.cash)).toHaveLength(4);
    const worse = pickAsks({ n: 8, worse: true, rand: seeded(4) }), rest = pickAsks({ n: 8, worse: false, rand: seeded(4) });
    expect(worse).toHaveLength(8); expect(worse.every((p) => p.stand === 'worse')).toBe(true);
    expect(rest).toHaveLength(8); expect(rest.some((p) => p.stand === 'worse')).toBe(false);
    expect(new Set([...worse, ...rest].map((p) => p.id)).size).toBe(16);
  });
  it('each of its six ideas is a stage-four concept with its own drill', () => {
    const map: Record<string, string> = { 'practical.plans': 'prac-asks', 'practical.unclear': 'prac-unbal', 'practical.convert': 'prac-cash', 'practical.maintain': 'prac-hold', 'practical.complicate': 'prac-problems', 'practical.critical': 'prac-critical' };
    for (const [concept, theme] of Object.entries(map)) {
      expect(CONCEPT_BY_ID[concept], concept).toBeTruthy();
      expect(CONCEPTS.find((c) => c.id === concept)!.band, concept).toBe(4);
      expect(CONCEPT_THEMES[concept], concept).toEqual([theme]);
      expect(bankCovers(concept, theme), concept).toBe(true);
    }
  });
  it('is on the path as six lessons in order, each practised with its own drill', () => {
    const mod = MODULES.find((m) => m.id === 'b4-m5')!;
    expect(mod.chapters.map((c) => c.lessonId)).toEqual(['b4-m5-plans', 'b4-m5-unclear', 'b4-m5-convert', 'b4-m5-maintain', 'b4-m5-complicate', 'b4-m5-critical']);
    const ls = LESSONS.filter((l) => l.module === 'b4-m5').sort((a, b) => a.order - b.order);
    expect(ls.map((l) => l.id)).toEqual(mod.chapters.map((c) => c.lessonId));
    expect(ls.map((l) => l.practice!.themes)).toEqual([['prac-asks'], ['prac-unbal'], ['prac-cash'], ['prac-hold'], ['prac-problems'], ['prac-critical']]);
    expect(ls.map((l) => l.concepts[0])).toEqual(mod.chapters.map((c) => c.concepts![0]));
    expect(ls[0].prerequisites).toEqual(['b4-m4-restricted']);
    for (let i = 1; i < ls.length; i++) expect(ls[i].prerequisites, ls[i].id).toEqual([ls[i - 1].id]);
  });
  it('no practice position repeats a position that one of its lessons shows or reaches', () => {
    const taught = new Set<string>();
    for (const l of LESSONS.filter((x) => x.module === 'b4-m5')) {
      let c: Chess | null = null;
      for (const s of l.steps as { kind: string; fen?: string; moves?: { san: string }[]; accept?: { san: string }[]; reply?: { move: string } }[]) {
        if (s.fen) c = stepStart(s.fen);
        if (!c) continue;
        taught.add(key(c.fen()));
        if (s.kind === 'sequence') for (const m of s.moves ?? []) { c.move(m.san); taught.add(key(c.fen())); }
        if (s.kind === 'move' && s.accept?.[0]) { c.move(s.accept[0].san); taught.add(key(c.fen())); if (s.reply) { c.move(s.reply.move); taught.add(key(c.fen())); } }
      }
    }
    expect(taught.size).toBeGreaterThan(30);
    for (const set of [CRIT, HOLD, CASH, ASKS, UNBAL]) expect(set.filter((p) => taught.has(key(p.fen)))).toEqual([]);
  });
});

import { describe, expect, it } from 'vitest';
import { ATTACK_THEMES, attackTheme, describeAttackMove, kingInCentre, kingZone, oppositeCastling, reinforceKind, shieldSacrifices } from '../../src/chess/attack';
import { Chess, pieces } from '../../src/chess/core';
import { CONCEPTS, CONCEPT_BY_ID } from '../../src/content/concepts';
import { LESSONS, MODULES } from '../../src/content/index';
import { ATTACK, ATTACK_DRILLS, ATTACK_MIXED_THEME, PUZZLES, SACS, SAC_THEME, attackPool, attackPoolSize, isAttackDrill, pickAttack, pickSacs, themeLabel } from '../../src/content/practice';
import { CONCEPT_THEMES, bankCovers } from '../../src/learning/recommend';

/** a repeatable random source, so a failure can be reproduced */
const seeded = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const key = (fen: string) => fen.split(' ').slice(0, 4).join(' ');
// positions taught in the lessons of the module
const LASKER = 'r4rk1/1b2bppp/ppq1p3/2ppB2n/5P2/1P1BP3/P1PPQ1PP/R4RK1 w - - 0 15';
const ITALIAN = 'r1bqk2r/pppp1ppp/2n5/8/2BP4/B4N2/P4PPP/b2Q1RK1 w kq - 0 11';
const STORM = '2r2rk1/p2npp1p/q1p2npQ/7P/1p1p2P1/1P3PN1/2P5/1NKR3R w - - 1 19';
const HOOK = 'r1b2rk1/pp1nn1p1/1q2p2p/3pp2P/2pP2P1/P1P2N1Q/2PB1P2/2R1KBR1 w - - 0 18';
const LIFT = '1r3rk1/2pq1p1p/3b1p2/p2Bp3/P3P3/1R6/1P2QPPP/3R2K1 w - - 7 25';
const BATTERY = 'r3br1k/6R1/5p1P/2pP1p2/pp2qN2/4P3/PP3P2/2KQ3R w - - 8 34';
const PINNED = '3q1rk1/pp1bppb1/3p4/7p/4P3/2P1BN2/P1PQ4/1K4R1 w - - 0 20';

describe('the king’s zone, read off the board', () => {
  it('lists the squares round the king, its pawn cover, and who bears on them', () => {
    const z = kingZone(new Chess(PINNED), 'b')!;
    expect(z.king).toBe('g8');
    expect([...z.zone].sort()).toEqual(['f6', 'f7', 'f8', 'g6', 'g7', 'h6', 'h7', 'h8']);
    expect(z.shield).toEqual(['f7']);
    expect(z.attackers.map((p) => p.square).sort()).toEqual(['e3', 'g1']);
    expect(z.defenders.map((p) => p.square).sort()).toEqual(['d8', 'f8', 'g7']);
    expect(kingZone(new Chess(START), 'w')!.shield.sort()).toEqual(['d2', 'e2', 'f2']);
  });
  it('knows a king that is still in the middle from one that has castled', () => {
    const centre = (fen: string, col: 'w' | 'b') => kingInCentre(new Chess(fen), col);
    expect(centre(START, 'w')).toBe(true);
    expect(centre(ITALIAN, 'b')).toBe(true);
    expect(centre(ITALIAN, 'w')).toBe(false);
    // castled long: the king on c1 with the rook inside it
    expect(centre(STORM, 'w')).toBe(false);
    // a king that has stepped to f1 with the rook still shut in on h1 has not castled
    expect(centre('r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQ1K1R b kq - 0 5', 'w')).toBe(true);
  });
  it('knows when the kings have castled on opposite wings', () => {
    expect(oppositeCastling(new Chess(STORM))).toBe(true);
    expect(oppositeCastling(new Chess(LASKER))).toBe(false);
    expect(oppositeCastling(new Chess(HOOK))).toBe(false);
  });
  it('lists the piece sacrifices on the shelter that can be taken back', () => {
    expect(shieldSacrifices(new Chess(LASKER)).sort()).toEqual(['d3h7', 'e5g7']);
    expect(shieldSacrifices(new Chess(START))).toEqual([]);
  });
});

describe('what kind of attacking move a move is', () => {
  it('names the five kinds on the positions the lessons teach', () => {
    expect(attackTheme(LASKER, 'd3h7')).toBe('shield-sacrifice');
    expect(attackTheme(ITALIAN, 'f1e1')).toBe('king-centre');
    expect(attackTheme(STORM, 'g4g5')).toBe('pawn-storm');
    expect(attackTheme(HOOK, 'g4g5')).toBe('line-opening');
    expect(attackTheme(LIFT, 'b3h3')).toBe('reinforce');
    expect(attackTheme(BATTERY, 'd1g1')).toBe('reinforce');
  });
  it('tells a rook lift from a battery, and says so in words', () => {
    expect(reinforceKind(LIFT, 'b3h3')).toBe('lift');
    expect(reinforceKind(BATTERY, 'd1g1')).toBe('battery');
    expect(reinforceKind(LASKER, 'd3h7')).toBeNull();
    expect(describeAttackMove(LIFT, 'b3h3')).toContain('rook lift');
    expect(describeAttackMove(BATTERY, 'd1g1')).toContain('battery');
    expect(describeAttackMove(LASKER, 'd3h7')).toContain('sacrifice on the shelter');
    expect(describeAttackMove(STORM, 'g4g5')).toContain('pawn storm');
    expect(describeAttackMove(START, 'e2e4')).toBeNull();
  });
  it('is not fooled by moves that are not attacks', () => {
    expect(attackTheme(START, 'e2e4')).toBeNull();
    expect(attackTheme('not a position', 'e2e4')).toBeNull();
    // a pawn move on the far wing touches nothing in front of the king
    expect(attackTheme(HOOK, 'a3a4')).toBeNull();
    // a centre pawn advance is not a pawn storm, even with the kings on opposite wings
    expect(attackTheme('1r1q1rk1/p3pp1p/2pp1npQ/1n6/Np1PP2P/5P1N/PPP3P1/1K1R3R w - - 3 15', 'e4e5')).not.toBe('pawn-storm');
    // no queen, no attack; and an ending is not a middlegame
    expect(attackTheme('r4rk1/1b2bppp/pp2p3/2ppB2n/5P2/1P1BP3/P1PP2PP/R4RK1 w - - 0 15', 'd3h7')).toBeNull();
    expect(attackTheme('6k1/5ppp/8/8/8/3B4/2Q2PPP/6K1 w - - 0 1', 'd3h7')).toBeNull();
  });
});

describe('attack positions in the practice bank', () => {
  it('has a real set of each kind', () => {
    expect(ATTACK.length).toBeGreaterThanOrEqual(400);
    expect(new Set(ATTACK.map((p) => p.id)).size).toBe(ATTACK.length);
    expect(new Set(ATTACK.map((p) => key(p.fen))).size).toBe(ATTACK.length);
    for (const t of ATTACK_THEMES) expect(attackPool(t).length, t).toBeGreaterThanOrEqual(60);
  });
  it('every position is from a practice game, has a legal line, and is the kind of move it is filed under', () => {
    const tactical = new Set(PUZZLES.map((p) => key(p.fen)));
    for (const p of ATTACK) {
      expect(p.id.startsWith('g'), p.id).toBe(true);
      expect(p.kind, p.id).toBe('attack');
      expect(p.themes, p.id).toHaveLength(1);
      expect(attackTheme(p.fen, p.solution[0]), p.id).toBe(p.themes[0]);
      expect(p.solution.length % 2, p.id).toBe(1);
      const c = new Chess(p.fen); const me = c.turn();
      expect(c.inCheck(), p.id).toBe(false);
      for (const u of p.solution) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      // an attack, not a trade: the attacker still has a queen when the line ends, unless it ended in mate
      expect(c.isCheckmate() || pieces(c, me).some((x) => x.type === 'q'), p.id).toBe(true);
      expect(tactical.has(key(p.fen)), `${p.id} is also in the tactics pool`).toBe(false);
    }
  });
  it('one move stands at least half a pawn above the rest, wins less than a piece on the spot, and no line asks for a promotion', () => {
    const VAL: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
    const balance = (c: Chess, me: 'w' | 'b') => pieces(c).reduce((s, p) => s + (p.color === me ? 1 : -1) * VAL[p.type], 0);
    for (const p of ATTACK as (typeof ATTACK[number] & { score: number; second: number })[]) {
      expect(p.score - p.second, p.id).toBeGreaterThanOrEqual(50);
      expect(p.score, p.id).toBeGreaterThanOrEqual(100);
      const c = new Chess(p.fen); const me = c.turn(); const before = balance(c, me);
      const target = c.get(p.solution[0].slice(2, 4) as never);
      c.move({ from: p.solution[0].slice(0, 2), to: p.solution[0].slice(2, 4), promotion: p.solution[0][4] });
      expect(balance(c, me) - before, p.id).toBeLessThan(3);
      if (p.themes[0] === 'shield-sacrifice') expect(target?.type, p.id).toBe('p');
      expect(p.solution.every((u) => u.length === 4), p.id).toBe(true);
    }
  });

  it('the reinforcing moves are quiet moves, and each is a lift, a battery or at least the third piece', () => {
    for (const p of attackPool('reinforce')) {
      const c = new Chess(p.fen); const them = c.turn() === 'w' ? 'b' : 'w';
      expect(c.get(p.solution[0].slice(2, 4) as never), `${p.id}: a capture`).toBeFalsy();
      const k = reinforceKind(p.fen, p.solution[0]);
      expect(k, p.id).not.toBeNull();
      if (k === 'join') { c.move({ from: p.solution[0].slice(0, 2), to: p.solution[0].slice(2, 4) }); expect(kingZone(c, them)!.attackers.length, p.id).toBeGreaterThanOrEqual(3); }
    }
  });
});

describe('sacrifice decisions in the practice bank', () => {
  const kindOf = (fen: string, uci: string) => new Chess(fen).get(uci.slice(0, 2) as never)!.type;
  it('has both answers in equal numbers, overall and for each kind of piece given up', () => {
    expect(SACS.length).toBeGreaterThanOrEqual(200);
    expect(new Set(SACS.map((s) => s.id)).size).toBe(SACS.length);
    expect(SACS.filter((s) => s.sound).length).toBe(SACS.length / 2);
    for (const t of ['b', 'n', 'r', 'q']) {
      const mine = SACS.filter((s) => kindOf(s.fen, s.move) === t);
      expect(mine.filter((s) => s.sound).length, t).toBe(mine.filter((s) => !s.sound).length);
    }
  });
  it('every one is a real offer: a piece takes a pawn in front of the king, can be taken there, and it is not mate', () => {
    const attackFens = new Set(ATTACK.map((p) => key(p.fen)));
    for (const s of SACS) {
      expect(s.id.startsWith('j'), s.id).toBe(true);
      const c = new Chess(s.fen); const them = c.turn() === 'w' ? 'b' : 'w';
      expect(shieldSacrifices(c), s.id).toContain(s.move.slice(0, 4));
      expect(kingZone(c, them)!.attackers.length, s.id).toBeGreaterThanOrEqual(2);
      expect(c.get(s.move.slice(2, 4) as never)?.type, s.id).toBe('p');
      expect(c.moves({ verbose: true }).some((m) => m.from + m.to === s.best.slice(0, 4)), `${s.id}: best move`).toBe(true);
      const m = c.move({ from: s.move.slice(0, 2), to: s.move.slice(2, 4), promotion: s.move[4] });
      expect(c.isCheckmate(), s.id).toBe(false);
      expect(c.moves({ verbose: true }).some((x) => x.to === m.to), `${s.id}: cannot be taken`).toBe(true);
      expect(s.line[0], s.id).toBe(s.move);
      expect(s.bestLine[0], s.id).toBe(s.best);
      for (const line of [s.line, s.bestLine]) { const d = new Chess(s.fen); for (const u of line) d.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); }
      if (s.sound) { expect(s.loss, s.id).toBeLessThanOrEqual(25); expect(s.score, s.id).toBeGreaterThanOrEqual(100); }
      else { expect(s.loss, s.id).toBeGreaterThanOrEqual(150); expect(s.best, s.id).not.toBe(s.move); }
      expect(attackFens.has(key(s.fen)), `${s.id} is also an attack position`).toBe(false);
    }
  });
});

describe('the attack drills', () => {
  it('each drill has a name and enough positions for several sets', () => {
    for (const t of ATTACK_DRILLS) {
      expect(isAttackDrill(t)).toBe(true);
      expect(themeLabel(t), t).not.toBe(t.replace(/-/g, ' '));
      expect(attackPoolSize(t), `${t}: only ${attackPoolSize(t)} positions`).toBeGreaterThanOrEqual(60);
    }
    expect(isAttackDrill('fork')).toBe(false);
    expect(attackPool(ATTACK_MIXED_THEME)).toHaveLength(ATTACK.length);
    expect(attackPool(SAC_THEME)).toEqual([]);
    expect(attackPoolSize(SAC_THEME)).toBe(SACS.length);
  });
  it('a drill of one kind uses only that kind, and the mixed drill spreads the kinds', () => {
    for (let seed = 1; seed <= 10; seed++) {
      for (const t of ATTACK_THEMES) {
        const set = pickAttack(t, { n: 8, rand: seeded(seed) });
        expect(set, t).toHaveLength(8);
        expect(new Set(set.map((p) => p.id)).size, t).toBe(8);
        expect(set.every((p) => p.themes[0] === t), t).toBe(true);
      }
      const mixed = pickAttack(ATTACK_MIXED_THEME, { n: 10, rand: seeded(seed) });
      expect(mixed).toHaveLength(10);
      expect(new Set(mixed.map((p) => p.id)).size).toBe(10);
      for (const t of ATTACK_THEMES) expect(mixed.filter((p) => p.themes[0] === t).length, `seed ${seed}: ${t}`).toBe(2);
    }
    expect(pickAttack(SAC_THEME, { n: 8 })).toEqual([]);
  });
  it('sacrifice decisions come out half and half, unseen ones first', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const set = pickSacs({ n: 8, rand: seeded(seed) });
      expect(set).toHaveLength(8);
      expect(new Set(set.map((s) => s.id)).size).toBe(8);
      expect(set.filter((s) => s.sound).length, `seed ${seed}`).toBe(4);
    }
    const first = pickSacs({ n: 8, rand: seeded(3) });
    const seen = Object.fromEntries(first.map((s) => [s.id, { seen: 1, ok: 1, last: Date.now() }]));
    expect(pickSacs({ n: 8, seen, rand: seeded(3) }).some((s) => seen[s.id])).toBe(false);
    expect(pickSacs({ n: 8, exclude: new Set(first.map((s) => s.id)), rand: seeded(3) }).some((s) => first.some((f) => f.id === s.id))).toBe(false);
  });
});

describe('the attacking chess module', () => {
  const lessons = LESSONS.filter((l) => l.module === 'b3-m3').sort((a, b) => a.order - b.order);
  it('has seven lessons, in the order of the learning path, each with one new idea', () => {
    const mod = MODULES.find((m) => m.id === 'b3-m3')!;
    expect(lessons).toHaveLength(7);
    expect(mod.chapters.map((c) => c.lessonId)).toEqual(lessons.map((l) => l.id));
    expect(lessons.map((l) => l.order)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    const ideas = lessons.map((l) => l.concepts[0]);
    expect(new Set(ideas).size).toBe(7);
    for (const id of ideas) { expect(CONCEPT_BY_ID[id]?.band, id).toBe(3); expect(id.startsWith('attack.')).toBe(true); }
    expect(CONCEPTS.filter((c) => c.id.startsWith('attack.')).map((c) => c.id).sort()).toEqual([...ideas].sort());
    for (const c of mod.chapters) expect(c.concepts?.[0], c.title).toBe(lessons.find((l) => l.id === c.lessonId)!.concepts[0]);
    for (const l of lessons) for (const id of l.concepts) expect(CONCEPT_BY_ID[id], `${l.id}: ${id}`).toBeDefined();
  });
  it('each lesson follows the one before it, and the module follows the strategy module', () => {
    expect(lessons[0].prerequisites).toContain('b3-m2-two-weaknesses');
    for (let i = 1; i < lessons.length; i++) expect(lessons[i].prerequisites, lessons[i].id).toContain(lessons[i - 1].id);
  });
  it('each lesson is practised on its own drill, and every drill is used by one lesson', () => {
    for (const l of lessons) {
      const own = CONCEPT_THEMES[l.concepts[0]];
      expect(own, l.id).toBeDefined();
      expect(l.practice!.themes, l.id).toEqual(own);
      expect(own.every(isAttackDrill), l.id).toBe(true);
      expect(bankCovers(l.concepts[0], own[0])).toBe(true);
      expect(bankCovers(l.concepts[0], 'fork'), `${l.id} must not be credited for a fork`).toBe(false);
    }
    expect(lessons.map((l) => l.practice!.themes[0]).sort()).toEqual([...ATTACK_DRILLS].sort());
  });
  it('the positions the lessons teach are not asked again in the drills', () => {
    const drill = new Set([...ATTACK.map((p) => key(p.fen)), ...SACS.map((s) => key(s.fen))]);
    for (const fen of [LASKER, ITALIAN, STORM, HOOK, LIFT, BATTERY, PINNED]) expect(drill.has(key(fen)), fen).toBe(false);
  });
});

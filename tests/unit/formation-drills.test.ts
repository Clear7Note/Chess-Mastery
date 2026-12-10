import { describe, expect, it } from 'vitest';
import { stepStart } from '../../scripts/lesson-source-positions';
import { Chess } from '../../src/chess/core';
import { FORMATIONS, FORMATION_NAME, PLANS as PLAN_TEXT, centreType, formationBreaks, formationLead, formationOf, formationsOf, planOfMover } from '../../src/chess/formations';
import { material } from '../../src/chess/insight';
import { CONCEPT_BY_ID } from '../../src/content/concepts';
import { LESSONS, MODULES } from '../../src/content/index';
import { BREAKS, BREAK_TIMING_THEME, CENTRES, CENTRE_THEME, FBREAKS, FORM_THEMES, PLANS, PLAN_THEMES, formPoolSize, formationOfTheme, isFormTheme, pickCentres, pickPlans, pickTiming, planPool, themeLabel } from '../../src/content/practice';
import { CONCEPT_THEMES, bankCovers } from '../../src/learning/recommend';

/** a repeatable random source, so a failure can be reproduced */
const seeded = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const key = (fen: string) => fen.split(' ').slice(0, 4).join(' ');
const ids = (fen: string) => formationsOf(fen).map((f) => `${f.id}/${f.owner}`);

describe('named pawn formations read off the board', () => {
  it('finds none in the starting position', () => {
    expect(formationsOf(START)).toEqual([]);
    expect(centreType(START)).toBeNull();
  });
  it('knows each of the eight from its lesson’s first position, and whose it is', () => {
    const first: Record<string, [string, string]> = {
      carlsbad: ['r1bqrnk1/pp2bppp/2p2n2/3p2B1/3P4/2NBPN2/PPQ2PPP/R4RK1 w - - 8 11', 'carlsbad/w'],
      maroczy: ['r2q1rk1/pp1bppbp/2np1np1/8/2PNP3/2N1B3/PP2BPPP/R2Q1RK1 w - - 2 10', 'maroczy/w'],
      iqp: ['r1bq1rk1/pp2bppp/2n1pn2/8/2BP4/2N2N2/PP3PPP/R1BQR1K1 w - - 5 10', 'iqp/w'],
      hanging: ['r2q1rk1/pb2bppp/1pn1pn2/8/2PP4/3B1N2/PB1NQPPP/R4RK1 b - - 0 12', 'hanging/w'],
      french: ['r1b1kbnr/pp3ppp/1qn1p3/2ppP3/3P4/2P2N2/PP3PPP/RNBQKB1R w KQkq - 3 6', 'french/w'],
      sicilian: ['r1bq1rk1/1p2bppp/p1nppn2/8/3NPP2/2N1B3/PPP1B1PP/R2Q1RK1 w - - 0 10', 'sicilian/b'],
      kid: ['r1bq1rk1/ppp1n1bp/3p1np1/3Pp3/2P1Pp2/2NN1P2/PP1BB1PP/R2Q1RK1 w - - 0 13', 'kid/w'],
      stonewall: ['rnbqk2r/pp4pp/2pbpn2/3p1p2/2PP4/5NP1/PP2PPBP/RNBQ1RK1 w kq - 0 7', 'stonewall/b'],
    };
    for (const fm of FORMATIONS) {
      const [fen, want] = first[fm];
      expect(ids(fen), fm).toContain(want);
      const fact = formationOf(fen, fm)!;
      expect(fact.squares.length, fm).toBeGreaterThan(0);
      const c = new Chess(fen);
      for (const sq of fact.squares) expect(c.get(sq)?.type, `${fm}: ${sq}`).toBe('p');
      expect(formationLead(fen, fm).toLowerCase().startsWith(FORMATION_NAME[fm].toLowerCase()), fm).toBe(true);
    }
  });
  it('a formation has a plan for each side, and a position gets the plan of the side to move', () => {
    for (const fm of FORMATIONS) {
      expect(PLAN_TEXT[fm][0]).not.toBe(PLAN_TEXT[fm][1]);
      expect(planOfMover({ fm, owner: true })).toBe(PLAN_TEXT[fm][0]);
      expect(planOfMover({ fm, owner: false })).toBe(PLAN_TEXT[fm][1]);
    }
    expect(planOfMover({})).toBe('');
  });
  it('sorts centres into closed, open and semi-open, and leaves the unclear ones alone', () => {
    expect(centreType('2rqkb1r/pp1b1ppp/2n1p1n1/1N1pP3/1P1P2P1/P4N2/5P1P/R1BQKB1R w KQk - 7 14')).toEqual({ type: 'closed' });
    expect(centreType('r5k1/p2n1ppp/2bq4/2pN4/4r3/1Q3N2/PP3PPP/2R2RK1 w - - 0 18')).toEqual({ type: 'open' });
    expect(centreType('r2q1rk1/pp1bppbp/2np1np1/8/2PNP3/2N1B3/PP2BPPP/R2Q1RK1 w - - 2 10')).toEqual({ type: 'semi-open', side: 'w' });
    expect(centreType('r2qk2r/1b1nbpp1/p2ppn1p/1p6/3NP1P1/P1NBBP2/1PPQ3P/2KR3R b kq - 2 12')).toEqual({ type: 'semi-open', side: 'w' });
    // pawns that can still capture each other: the centre has not settled
    expect(centreType('rnbqkbnr/ppp2ppp/4p3/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - 0 3')).toBeNull();
  });
  it('offers only legal pawn advances as thematic breaks', () => {
    const fen = 'r1bq1rk1/ppp1n1bp/3p1np1/3Pp3/2P1Pp2/2NN1P2/PP1BB1PP/R2Q1RK1 w - - 0 13';
    const c = new Chess(fen);
    const br = formationBreaks(c, formationOf(fen, 'kid')!);
    expect(br).toContain('c4c5');
    for (const u of br) { expect(c.get(u.slice(0, 2) as never)?.type).toBe('p'); expect(u[0]).toBe(u[2]); }
  });
});

describe('plan moves in the practice bank', () => {
  it('has a real set for every formation', () => {
    expect(new Set(PLANS.map((p) => p.id)).size).toBe(PLANS.length);
    expect(new Set(PLANS.map((p) => key(p.fen))).size).toBe(PLANS.length);
    for (const fm of FORMATIONS) expect(planPool(fm).length, fm).toBeGreaterThanOrEqual(40);
  });
  it('every position shows its formation, with the owner recorded correctly', () => {
    for (const p of PLANS) {
      const fact = formationOf(p.fen, p.fm!);
      expect(fact, `${p.id}: no ${p.fm}`).not.toBeNull();
      expect(p.owner, p.id).toBe(fact!.owner === new Chess(p.fen).turn());
      expect(p.themes, p.id).toEqual([`plan-${p.fm}`]);
    }
  });
  it('every answer is a quiet move that wins nothing at once, clearly better than the next, and not forced by a threat', () => {
    for (const p of PLANS) {
      const c = new Chess(p.fen);
      expect(c.inCheck(), p.id).toBe(false);
      expect(Math.abs(material(c).diff), p.id).toBeLessThanOrEqual(1);
      expect(p.solution, p.id).toHaveLength(1);
      const u = p.solution[0];
      const m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      expect(m.captured, `${p.id}: a capture`).toBeUndefined();
      expect(c.inCheck(), `${p.id}: a check`).toBe(false);
      expect(p.gap, p.id).toBeGreaterThanOrEqual(50);
      expect(p.need, `${p.id}: the move answers a threat`).toBeLessThanOrEqual(80);
      expect(p.alt, p.id).not.toBe(u);
      const d = new Chess(p.fen);
      for (const x of [p.alt!, ...(p.altLine ?? [])]) d.move({ from: x.slice(0, 2), to: x.slice(2, 4), promotion: x[4] });
      const e = new Chess(p.fen);
      for (const x of p.line ?? []) e.move({ from: x.slice(0, 2), to: x.slice(2, 4), promotion: x[4] });
      expect(p.line?.[0], p.id).toBe(u);
    }
  });
  it('a break is marked as one only when it is a thematic advance of the formation', () => {
    for (const p of PLANS) {
      const c = new Chess(p.fen);
      const thematic = formationBreaks(c, formationOf(p.fen, p.fm!)!);
      expect(!!p.brk, p.id).toBe(thematic.includes(p.solution[0]));
    }
  });
});

describe('break decisions in the eight formations', () => {
  it('every decision is about a legal thematic advance, with both lines legal', () => {
    expect(FBREAKS.length).toBeGreaterThanOrEqual(200);
    expect(new Set(FBREAKS.map((b) => b.id)).size).toBe(FBREAKS.length);
    const old = new Set(BREAKS.map((b) => key(b.fen)));
    for (const b of FBREAKS) {
      expect(old.has(key(b.fen)), `${b.id} repeats a stage-3 position`).toBe(false);
      const c = new Chess(b.fen);
      const fact = formationOf(b.fen, b.fm);
      expect(fact, `${b.id}: no ${b.fm}`).not.toBeNull();
      expect(b.owner, b.id).toBe(fact!.owner === c.turn());
      expect(formationBreaks(c, fact!), b.id).toContain(b.move);
      expect(b.line[0], b.id).toBe(b.move);
      expect(b.bestLine[0], b.id).toBe(b.best);
      for (const line of [b.line, b.bestLine]) { const d = new Chess(b.fen); for (const u of line) d.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); }
      if (b.now) expect(b.loss, b.id).toBeLessThanOrEqual(20); else { expect(b.loss, b.id).toBeGreaterThanOrEqual(90); expect(b.best, b.id).not.toBe(b.move); }
    }
  });
  it('has both answers in equal numbers for each formation, so neither is the safe guess', () => {
    for (const fm of new Set(FBREAKS.map((b) => b.fm))) {
      const mine = FBREAKS.filter((b) => b.fm === fm);
      expect(mine.filter((b) => b.now).length, fm).toBe(mine.filter((b) => !b.now).length);
    }
    // the isolated pawn and the hanging pawns have breaks for their owner only, and the stage-3 set already holds those
    expect([...new Set(FBREAKS.map((b) => b.fm))].sort()).toEqual(FORMATIONS.filter((f) => f !== 'iqp' && f !== 'hanging').sort());
  });
});

describe('centre positions in the practice bank', () => {
  it('each is what the board shows, in equal numbers of the three kinds', () => {
    expect(new Set(CENTRES.map((p) => p.id)).size).toBe(CENTRES.length);
    const n: Record<string, number> = {};
    for (const p of CENTRES) {
      const t = centreType(p.fen);
      expect(t?.type, p.id).toBe(p.type);
      expect(t?.side, p.id).toBe(p.side);
      n[p.type] = (n[p.type] ?? 0) + 1;
      const c = new Chess(p.fen);
      expect(p.line[0], p.id).toBe(p.best);
      for (const u of p.line) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    }
    expect(Object.keys(n).sort()).toEqual(['closed', 'open', 'semi-open']);
    expect(n.closed).toBe(n.open); expect(n.open).toBe(n['semi-open']);
    expect(n.open).toBeGreaterThanOrEqual(25);
  });
});

describe('the formation drills', () => {
  it('each has a name and enough positions for several sets', () => {
    expect(FORM_THEMES).toHaveLength(10);
    for (const t of FORM_THEMES) {
      expect(isFormTheme(t)).toBe(true);
      expect(themeLabel(t), t).not.toBe(t);
      expect(formPoolSize(t), t).toBeGreaterThanOrEqual(40);
    }
    expect(isFormTheme('fork')).toBe(false);
    expect(PLAN_THEMES.map((t) => formationOfTheme(t))).toEqual([...FORMATIONS]);
    expect(formationOfTheme(CENTRE_THEME)).toBeNull();
  });
  it('a plan drill uses only its own formation, unseen positions first, and leaves out excluded ones', () => {
    for (const fm of FORMATIONS) {
      const pool = planPool(fm);
      const seen = Object.fromEntries(pool.slice(0, pool.length - 5).map((p) => [p.id, { seen: 1, ok: 1, last: Date.now() }]));
      const set = pickPlans(fm, { n: 8, seen, rand: seeded(3) });
      expect(set).toHaveLength(8);
      expect(set.every((p) => p.fm === fm)).toBe(true);
      expect(set.slice(0, 5).every((p) => !seen[p.id]), fm).toBe(true);
      const ex = new Set(pool.slice(0, 10).map((p) => p.id));
      expect(pickPlans(fm, { n: 8, exclude: ex, rand: seeded(4) }).some((p) => ex.has(p.id))).toBe(false);
    }
  });
  it('the centre drill gives the three kinds in near-equal numbers', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const set = pickCentres({ n: 9, rand: seeded(seed) });
      expect(set).toHaveLength(9);
      for (const t of ['closed', 'open', 'semi-open']) expect(set.filter((p) => p.type === t).length, `seed ${seed} ${t}`).toBe(3);
      expect(new Set(set.map((p) => p.id)).size).toBe(9);
    }
  });
  it('break timing comes out half and half, from the old structures and the new ones together', () => {
    let form = 0, old = 0;
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const set = pickTiming({ n: 10, rand: seeded(seed) });
      expect(set).toHaveLength(10);
      const b = set.map((x) => ('form' in x ? x.form : x.old));
      expect(b.filter((x) => x.now).length, `seed ${seed}`).toBe(5);
      form += set.filter((x) => 'form' in x).length; old += set.filter((x) => 'old' in x).length;
    }
    expect(form).toBeGreaterThan(0); expect(old).toBeGreaterThan(0);
  });
});

describe('the advanced pawn structures module', () => {
  const lessons = LESSONS.filter((l) => l.module === 'b4-m2').sort((a, b) => a.order - b.order);
  it('has ten lessons, in the order of the learning path, each with one new idea', () => {
    const mod = MODULES.find((m) => m.id === 'b4-m2')!;
    expect(lessons).toHaveLength(10);
    expect(mod.chapters.map((c) => c.lessonId)).toEqual(lessons.map((l) => l.id));
    expect(lessons.map((l) => l.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const ideas = lessons.map((l) => l.concepts[0]);
    expect(new Set(ideas).size).toBe(10);
    for (const id of ideas) { expect(CONCEPT_BY_ID[id]?.band, id).toBe(4); expect(id.startsWith('structure.')).toBe(true); }
    for (const c of mod.chapters) expect(c.concepts?.[0], c.title).toBe(lessons.find((l) => l.id === c.lessonId)!.concepts[0]);
  });
  it('each lesson follows the one before it, and the module follows the evaluation module', () => {
    expect(lessons[0].prerequisites).toEqual(['b4-m1-plan']);
    for (let i = 1; i < lessons.length; i++) expect(lessons[i].prerequisites, lessons[i].id).toEqual([lessons[i - 1].id]);
  });
  it('each lesson is practised with its own drill, and every drill is used once', () => {
    for (const l of lessons) {
      const own = CONCEPT_THEMES[l.concepts[0]];
      expect(own, l.id).toBeDefined();
      expect(l.practice!.themes, l.id).toEqual(own);
      expect(isFormTheme(own[0]), l.id).toBe(true);
      expect(bankCovers(l.concepts[0], own[0])).toBe(true);
      expect(bankCovers(l.concepts[0], 'fork'), `${l.id} must not be credited for a fork`).toBe(false);
    }
    expect(lessons.map((l) => l.practice!.themes[0]).sort()).toEqual([...FORM_THEMES].sort());
    expect(lessons.find((l) => l.id === 'b4-m2-centres')!.practice!.themes).toEqual([CENTRE_THEME]);
    expect(lessons.find((l) => l.id === 'b4-m2-transformations')!.practice!.themes).toEqual([BREAK_TIMING_THEME]);
  });
  it('no practice position repeats a position that one of the lessons teaches', () => {
    const taught = new Set<string>();
    for (const l of lessons) {
      let c: Chess | null = null;
      for (const s of l.steps as { kind: string; fen?: string; moves?: { san: string }[]; accept?: { san: string }[]; reply?: { move: string } }[]) {
        if (s.fen) c = stepStart(s.fen);
        if (!c) continue;
        taught.add(key(c.fen()));
        if (s.kind === 'sequence') for (const m of s.moves ?? []) { c.move(m.san); taught.add(key(c.fen())); }
        if (s.kind === 'move' && s.accept?.[0]) { c.move(s.accept[0].san); if (s.reply) c.move(s.reply.move); taught.add(key(c.fen())); }
      }
    }
    expect(taught.size).toBeGreaterThan(60);
    for (const p of [...PLANS, ...FBREAKS, ...CENTRES]) expect(taught.has(key(p.fen)), `${p.id} repeats a lesson position`).toBe(false);
  });
});

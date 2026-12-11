import { describe, expect, it } from 'vitest';
import { DEFENCE_METHODS, METHOD_NAME, defenceMethod, describeDefence, givenUp, makesThreat, offersPiece, threatStands, tradeIn, underPressure } from '../../src/chess/defence';
import { Chess } from '../../src/chess/core';
import { compileLesson } from '../../src/content/compile';
import { CONCEPTS, CONCEPT_BY_ID } from '../../src/content/concepts';
import { LESSONS, MODULES } from '../../src/content/index';
import { ATTACK, DEFEND, DEFEND_DRILLS, DEFEND_METHODS, DEFEND_MIXED_THEME, PUZZLES, TAKES, TAKE_THEME, defendPool, defendPoolSize, isDefendDrill, pickDefend, pickTakes, themeLabel } from '../../src/content/practice';
import { CONCEPT_THEMES, bankCovers } from '../../src/learning/recommend';

/** a repeatable random source, so a failure can be reproduced */
const seeded = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const key = (fen: string) => fen.split(' ').slice(0, 4).join(' ');
const uci = (fen: string, sans: string) => { const c = new Chess(fen); return sans.split(' ').map((s) => { const m = c.move(s); return m.from + m.to + (m.promotion ?? ''); }); };
const play = (c: Chess, u: string) => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });

// positions taught in the lessons of the module, with the engine's line after the saving move
const PAWN_HITS_QUEEN = 'r1bqr1k1/1p3pp1/p2bp2p/n7/P3Q3/2P2N1P/1PB2PP1/R1B2RK1 b - - 0 17';
const COUNTER = 'rnb2rk1/p3pp1p/2pp1np1/6P1/3PP3/2p2P2/PPP3P1/2KR1BNR w - - 0 13';
const QUEEN_TRADE = '8/6pk/Q1q1p2p/1p1n1p2/p2P3P/3NP1P1/P2R1PK1/2r5 w - - 2 41';
const KNIGHT_TRADE = 'r1r5/p3p1k1/3ppnp1/7p/q1nPP2P/1N3P2/P1PQB1P1/1K1R3R w - - 5 25';
const QUEEN_FOR_BISHOP = 'rnb3k1/ppp2p2/3p3R/6N1/2q5/2B1R1P1/P5P1/6K1 b - - 2 26';
const ROOK_BLOCK = 'r1r2bk1/5p1p/p2p1PpP/q1nPp3/1p2P3/1P1bBP1N/P2QN3/1KR2B1R w - - 1 22';
const KING_WALK = '5rk1/1b3ppp/p5r1/1p5Q/3N4/2PPB1q1/PP6/R3RK2 w - - 0 23';
const PERPETUAL = '3r2k1/p4p2/8/1Bp3p1/1q2NPP1/8/2P4Q/2K4R b - - 2 39';
const PAWN_BLOCK = '3r1rk1/p1b2pp1/2p2n2/n3q2p/4p3/2NPB3/PPP1BPPP/R2Q1RK1 w - - 5 18';
const COMBINATION = 'r1b1k2r/p4pp1/2p2n1p/n1b1N3/3qp3/3P4/PPP1BPPP/RNBQK2R w KQkq - 1 12';

describe('what kind of defence a saving move is', () => {
  it('names the method on the positions the lessons teach', () => {
    const m = (fen: string, sans: string, engine: { perpetual?: boolean; threat?: string } = {}) => defenceMethod(fen, uci(fen, sans), engine);
    expect(m(PAWN_HITS_QUEEN, 'f5 Qe2')).toBe('active');
    expect(m(COUNTER, 'gxf6 cxb2+ Kxb2 exf6', { threat: 'c3b2' })).toBe('counter');
    expect(m(QUEEN_TRADE, 'Qxc6 Rxc6')).toBe('trade');
    expect(m(KNIGHT_TRADE, 'Bxc4 Qxc4 Qd3')).toBe('trade');
    expect(m(QUEEN_FOR_BISHOP, 'Qxc3 Rxc3 Nc6')).toBe('return');
    expect(m(ROOK_BLOCK, 'Rc2 Bxc2+ Qxc2')).toBe('return');
    expect(m(KING_WALK, 'Ke2 Qg2+ Kd1', { threat: 'g3g2' })).toBe('run');
    expect(m(PERPETUAL, 'Qa3+ Kb1 Qb4+ Ka2 Qa5+', { perpetual: true })).toBe('perpetual');
    expect(m(PAWN_BLOCK, 'g3 Nc4 Bf4', { threat: 'e5h2' })).toBe('parry');
  });
  it('does not file a combination or a plain loss of material as a defence', () => {
    // the bishop move defends and then wins a piece: a tactic, taught as one
    expect(defenceMethod(COMBINATION, uci(COMBINATION, 'Be3 Qxb2 Bxc5'))).toBeNull();
    // the rook is simply left to be taken: five points gone, and not on the square the defender moved to
    const lost = '6k1/5ppp/8/3r4/8/8/5PPP/3Q2K1 b - - 0 1';
    expect(givenUp(lost, ['h7h6', 'd1d5', 'g8h7'])).toBe(5);
    expect(defenceMethod(lost, ['h7h6', 'd1d5', 'g8h7'])).toBeNull();
    expect(defenceMethod('not a position', ['e2e4'])).toBeNull();
    expect(defenceMethod(PAWN_BLOCK, [])).toBeNull();
  });
  it('counts what is given up, and sees an offer that is taken where it lands', () => {
    expect(givenUp(QUEEN_FOR_BISHOP, uci(QUEEN_FOR_BISHOP, 'Qxc3 Rxc3 Nc6'))).toBe(6);
    expect(givenUp(ROOK_BLOCK, uci(ROOK_BLOCK, 'Rc2 Bxc2+ Qxc2'))).toBe(2);
    expect(givenUp(QUEEN_TRADE, uci(QUEEN_TRADE, 'Qxc6 Rxc6'))).toBe(0);
    expect(offersPiece(ROOK_BLOCK, uci(ROOK_BLOCK, 'Rc2 Bxc2+ Qxc2'))).toBe(true);
    expect(offersPiece(QUEEN_TRADE, uci(QUEEN_TRADE, 'Qxc6 Rxc6'))).toBe(false);
    expect(offersPiece(KING_WALK, uci(KING_WALK, 'Ke2 Qg2+ Kd1'))).toBe(false);
  });
  it('recognises the exchange of an attacker, and where that attacker stood', () => {
    expect(tradeIn(QUEEN_TRADE, uci(QUEEN_TRADE, 'Qxc6 Rxc6'))).toEqual({ piece: 'q', from: 'c6', attacker: true });
    expect(tradeIn(KNIGHT_TRADE, uci(KNIGHT_TRADE, 'Bxc4 Qxc4 Qd3'))).toEqual({ piece: 'n', from: 'c4', attacker: true });
    // an offer: the queen steps to h5 and is taken there; the piece that leaves is the queen that stood on e5
    const offer = '8/1p4pk/p3p2p/2n1q3/5rQ1/5B1P/PPP3P1/1K1R4 w - - 9 38';
    expect(tradeIn(offer, uci(offer, 'Qh5 Qxh5 Bxh5'))).toEqual({ piece: 'q', from: 'e5', attacker: true });
    expect(tradeIn(KING_WALK, uci(KING_WALK, 'Ke2 Qg2+ Kd1'))).toBeNull();
    // a rook for a bishop is not an exchange of equals
    expect(tradeIn(ROOK_BLOCK, uci(ROOK_BLOCK, 'Rc2 Bxc2+ Qxc2'))).toBeNull();
  });
  it('sees the threat a defending move makes, and whether the opponent’s threat still stands', () => {
    expect(makesThreat(PAWN_HITS_QUEEN, 'f7f5')).toEqual({ check: false, target: { type: 'q', square: 'e4' } });
    expect(makesThreat(PERPETUAL, 'b4a3')?.check).toBe(true);
    expect(makesThreat(PAWN_BLOCK, 'g2g3')).toBeNull();
    expect(threatStands(COUNTER, 'g5f6', 'c3b2')).toBe(true);
    // the pawn on g3 shuts the diagonal: the queen can no longer take on h2
    expect(threatStands(PAWN_BLOCK, 'g2g3', 'e5h2')).toBe(false);
    expect(threatStands(PAWN_BLOCK, 'g2g3', undefined)).toBe(false);
  });
  it('says in words how the move defends', () => {
    for (const m of DEFENCE_METHODS) expect(METHOD_NAME[m], m).toBeTruthy();
    expect(describeDefence(QUEEN_FOR_BISHOP, uci(QUEEN_FOR_BISHOP, 'Qxc3 Rxc3 Nc6'), 'return')).toContain('6 points');
    expect(describeDefence(QUEEN_TRADE, uci(QUEEN_TRADE, 'Qxc6 Rxc6'), 'trade')).toContain('queen that stood on c6');
    expect(describeDefence(PAWN_HITS_QUEEN, uci(PAWN_HITS_QUEEN, 'f5 Qe2'), 'active')).toContain('queen on e4');
    expect(describeDefence(PERPETUAL, uci(PERPETUAL, 'Qa3+ Kb1'), 'perpetual')).toContain('drawn by repetition');
    expect(describeDefence(KING_WALK, uci(KING_WALK, 'Ke2 Qg2+ Kd1'), 'run')).toContain('king');
    expect(describeDefence('not a position', ['e2e4'], 'parry')).toBe('');
    // a plain parry that takes the piece making the threat says so, also when the capture is en passant
    expect(describeDefence('6k1/8/8/4r3/3P4/8/8/R5K1 w - - 0 1', ['d4e5'], 'parry', 'e5e1')).toContain('takes the rook that was about to carry out the threat');
    expect(describeDefence('6k1/8/8/5pP1/4R3/8/8/6K1 w - f6 0 1', ['g5f6'], 'parry', 'f5e4')).toContain('takes the pawn that was about to carry out the threat');
    expect(describeDefence(PAWN_BLOCK, uci(PAWN_BLOCK, 'g3 Nc4 Bf4'), 'parry', 'e5h2')).toContain('blocks the line');
    // the name of the method is given once, by the caller, and not repeated in the sentence
    for (const m of DEFENCE_METHODS) expect(describeDefence(PAWN_BLOCK, uci(PAWN_BLOCK, 'g3 Nc4 Bf4'), m).startsWith(METHOD_NAME[m]), m).toBe(false);
    expect(themeLabel('defend-parry')).toBe('A plain parry');
    expect(themeLabel('defend-run')).toBe('The king walks away');
    expect(themeLabel('defend-active')).toBe('Defend with a threat');
  });
  it('knows a defender under pressure from one who is simply winning', () => {
    expect(underPressure(PAWN_BLOCK, 100)).toBe(true);
    expect(underPressure(PAWN_BLOCK, 300)).toBe(false);
    // far ahead in material, a larger score still counts as defending what was won
    expect(underPressure(QUEEN_FOR_BISHOP, 300)).toBe(true);
    expect(underPressure(QUEEN_FOR_BISHOP, 400)).toBe(false);
  });
});

describe('defending positions in the practice bank', () => {
  it('has a real set, with every method present', () => {
    expect(DEFEND.length).toBeGreaterThanOrEqual(1000);
    expect(new Set(DEFEND.map((p) => p.id)).size).toBe(DEFEND.length);
    expect(new Set(DEFEND.map((p) => key(p.fen))).size).toBe(DEFEND.length);
    for (const m of DEFENCE_METHODS) expect(DEFEND.filter((p) => p.method === m).length, m).toBeGreaterThanOrEqual(20);
  });
  it('every position is from a practice game, has a legal line, and is filed under the method the board shows', () => {
    const elsewhere = new Set([...PUZZLES, ...ATTACK].map((p) => key(p.fen)));
    for (const p of DEFEND) {
      expect(/^g[de]\d+-\d+$/.test(p.id), p.id).toBe(true);
      expect(p.kind, p.id).toBe('defence');
      expect(p.themes, p.id).toEqual([`defend-${p.method}`]);
      expect(p.solution, p.id).toEqual([p.line![0]]);
      expect(p.solution[0].length, `${p.id}: a promotion`).toBe(4);
      expect(p.line!.length, p.id).toBeGreaterThanOrEqual(4);
      const c = new Chess(p.fen);
      for (const u of p.line!) play(c, u);
      expect(defenceMethod(p.fen, p.line!, { perpetual: p.method === 'perpetual', threat: p.threat }), p.id).toBe(p.method);
      expect(p.rating, p.id).toBeGreaterThanOrEqual(1400);
      expect(p.rating, p.id).toBeLessThanOrEqual(1650);
      expect(elsewhere.has(key(p.fen)), `${p.id} is also in another pool`).toBe(false);
    }
  });
  it('one move holds: it stands at least a pawn and a half above the next, and the defender is neither lost nor simply winning', () => {
    for (const p of DEFEND as (typeof DEFEND[number] & { gap: number })[]) {
      expect(p.gap, p.id).toBeGreaterThanOrEqual(150);
      expect(p.score!, p.id).toBeGreaterThanOrEqual(-90);
      expect(underPressure(p.fen, p.score!), p.id).toBe(true);
    }
  });
  it('the threat on file is a move the opponent could really play, and it is missing only when the defender is in check', () => {
    for (const p of DEFEND) {
      const c = new Chess(p.fen);
      if (!p.threat) { expect(c.inCheck(), p.id).toBe(true); continue; }
      const f = p.fen.split(' '); f[1] = f[1] === 'w' ? 'b' : 'w'; f[3] = '-';
      const d = new Chess(f.join(' '));
      for (const u of p.threatLine ?? [p.threat]) play(d, u);
      expect((p.threatLine ?? [p.threat])[0], p.id).toBe(p.threat);
    }
  });
  it('each method is what it says: kings walk, checks repeat, material is returned, attackers are exchanged', () => {
    for (const p of DEFEND) {
      const c = new Chess(p.fen); const first = play(c, p.line![0]);
      if (p.method === 'run') { expect(first.piece, p.id).toBe('k'); expect(first.captured, p.id).toBeUndefined(); }
      if (p.method === 'return') { expect(givenUp(p.fen, p.line!), p.id).toBeGreaterThanOrEqual(2); expect(offersPiece(p.fen, p.line!), p.id).toBe(true); }
      if (p.method === 'trade') expect(tradeIn(p.fen, p.line!)?.attacker, p.id).toBe(true);
      if (p.method === 'active') expect(makesThreat(p.fen, p.line![0]), p.id).not.toBeNull();
      if (p.method === 'counter') { expect(p.line![1], p.id).toBe(p.threat); expect(threatStands(p.fen, p.line![0], p.threat), p.id).toBe(true); }
      if (p.method === 'perpetual') {
        // level, and the defender's first three moves of the line are all checks
        expect(Math.abs(p.score!), p.id).toBeLessThanOrEqual(10);
        const d = new Chess(p.fen);
        p.line!.slice(0, 5).forEach((u, i) => { play(d, u); if (i % 2 === 0) expect(d.inCheck(), `${p.id}: move ${i / 2 + 1} is not a check`).toBe(true); });
      }
    }
  });
});

describe('"take it, or leave it?" decisions in the practice bank', () => {
  const VAL: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  it('has both answers in equal numbers', () => {
    expect(TAKES.length).toBeGreaterThanOrEqual(80);
    expect(new Set(TAKES.map((t) => t.id)).size).toBe(TAKES.length);
    expect(TAKES.filter((t) => t.verdict === 'take').length).toBe(TAKES.length / 2);
    // "take" is not only the answer to a bad sacrifice
    expect(TAKES.filter((t) => t.verdict === 'take' && t.sound).length).toBeGreaterThanOrEqual(10);
  });
  it('every one is a real decision: a piece has just been given up, it can be taken, and the two answers differ by at least a pawn', () => {
    const defending = new Set(DEFEND.map((p) => key(p.fen)));
    for (const t of TAKES) {
      expect(t.id.startsWith('jt'), t.id).toBe(true);
      // the move before really leads to the position, and the piece it moved is the one on the square
      const b = new Chess(t.last.fen); const sac = play(b, t.last.move);
      expect(key(b.fen()), t.id).toBe(key(t.fen));
      expect(sac.to, t.id).toBe(t.square);
      expect(sac.piece, t.id).not.toBe('p');
      const c = new Chess(t.fen);
      expect(c.get(t.square as never)?.color, t.id).toBe(c.turn() === 'w' ? 'b' : 'w');
      const take = play(new Chess(t.fen), t.take), decline = play(new Chess(t.fen), t.decline);
      expect(take.to, t.id).toBe(t.square);
      expect(decline.to, t.id).not.toBe(t.square);
      // declining is a quiet move, a king move or the capture of a pawn: not a bigger capture somewhere else
      expect(VAL[decline.captured ?? 'k'], t.id).toBeLessThanOrEqual(1);
      expect(t.takeLine[0], t.id).toBe(t.take);
      expect(t.declineLine[0], t.id).toBe(t.decline);
      for (const line of [t.takeLine, t.declineLine]) { const d = new Chess(t.fen); for (const u of line) play(d, u); }
      const diff = t.scoreTake - t.scoreDecline;
      if (t.verdict === 'take') expect(diff, t.id).toBeGreaterThanOrEqual(100); else expect(-diff, t.id).toBeGreaterThanOrEqual(100);
      // the better answer leaves a game: not lost, and not already won
      const better = Math.max(t.scoreTake, t.scoreDecline);
      expect(better, t.id).toBeGreaterThanOrEqual(-300);
      expect(better, t.id).toBeLessThanOrEqual(350);
      expect(defending.has(key(t.fen)), `${t.id} is also a defending position`).toBe(false);
    }
  });
});

describe('the defence drills', () => {
  it('each drill has a name and positions to draw on', () => {
    const least: Record<string, number> = { [DEFEND_MIXED_THEME]: 1000, 'defend-active': 150, 'defend-counter': 25, 'defend-trade': 150, 'defend-return': 20, 'defend-escape': 150, [TAKE_THEME]: 80 };
    for (const t of DEFEND_DRILLS) {
      expect(isDefendDrill(t)).toBe(true);
      expect(themeLabel(t), t).not.toBe(t.replace(/-/g, ' '));
      expect(defendPoolSize(t), `${t}: only ${defendPoolSize(t)} positions`).toBeGreaterThanOrEqual(least[t]);
    }
    expect(isDefendDrill('fork')).toBe(false);
    expect(isDefendDrill('defence')).toBe(false);
    expect(defendPool(DEFEND_MIXED_THEME)).toHaveLength(DEFEND.length);
    expect(defendPool(TAKE_THEME)).toEqual([]);
    expect(defendPoolSize(TAKE_THEME)).toBe(TAKES.length);
  });
  it('a drill of one method uses only that method, and the mixed and escape drills spread their methods', () => {
    for (let seed = 1; seed <= 10; seed++) {
      for (const t of ['defend-active', 'defend-counter', 'defend-trade', 'defend-return'] as const) {
        const set = pickDefend(t, { n: 8, rand: seeded(seed) });
        expect(set, t).toHaveLength(8);
        expect(new Set(set.map((p) => p.id)).size, t).toBe(8);
        expect(set.every((p) => p.method === DEFEND_METHODS[t][0]), t).toBe(true);
      }
      const mixed = pickDefend(DEFEND_MIXED_THEME, { n: 14, rand: seeded(seed) });
      expect(mixed).toHaveLength(14);
      expect(new Set(mixed.map((p) => p.id)).size).toBe(14);
      for (const m of DEFENCE_METHODS) expect(mixed.filter((p) => p.method === m).length, `seed ${seed}: ${m}`).toBe(2);
      const escape = pickDefend('defend-escape', { n: 8, rand: seeded(seed) });
      expect(escape).toHaveLength(8);
      expect(escape.filter((p) => p.method === 'run').length, `seed ${seed}`).toBe(4);
      expect(escape.filter((p) => p.method === 'perpetual').length, `seed ${seed}`).toBe(4);
    }
    expect(pickDefend(TAKE_THEME, { n: 8 })).toEqual([]);
  });
  it('take-or-leave decisions come out half and half, unseen ones first', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const set = pickTakes({ n: 8, rand: seeded(seed) });
      expect(set).toHaveLength(8);
      expect(new Set(set.map((t) => t.id)).size).toBe(8);
      expect(set.filter((t) => t.verdict === 'take').length, `seed ${seed}`).toBe(4);
    }
    const first = pickTakes({ n: 8, rand: seeded(3) });
    const seen = Object.fromEntries(first.map((t) => [t.id, { seen: 1, ok: 1, last: Date.now() }]));
    expect(pickTakes({ n: 8, seen, rand: seeded(3) }).some((t) => seen[t.id])).toBe(false);
    expect(pickTakes({ n: 8, exclude: new Set(first.map((t) => t.id)), rand: seeded(3) }).some((t) => first.some((f) => f.id === t.id))).toBe(false);
  });
});

describe('the defensive chess module', () => {
  const lessons = LESSONS.filter((l) => l.module === 'b3-m4').sort((a, b) => a.order - b.order);
  it('has six lessons, in the order of the learning path, each with one new idea', () => {
    const mod = MODULES.find((m) => m.id === 'b3-m4')!;
    expect(lessons).toHaveLength(6);
    expect(mod.chapters.map((c) => c.lessonId)).toEqual(lessons.map((l) => l.id));
    expect(lessons.map((l) => l.order)).toEqual([1, 2, 3, 4, 5, 6]);
    const ideas = lessons.map((l) => l.concepts[0]);
    expect(new Set(ideas).size).toBe(6);
    for (const id of ideas) { expect(CONCEPT_BY_ID[id]?.band, id).toBe(3); expect(id.startsWith('defence.')).toBe(true); }
    // the chapter on returning material also teaches when to take a piece that is offered: a seventh idea, with its own drill
    expect(lessons[3].concepts).toEqual(['defence.return-material', 'defence.accept']);
    expect(CONCEPTS.filter((c) => c.id.startsWith('defence.') && c.band === 3).map((c) => c.id).sort()).toEqual([...ideas, 'defence.accept'].sort());
    for (const c of mod.chapters) expect(c.concepts?.[0], c.title).toBe(lessons.find((l) => l.id === c.lessonId)!.concepts[0]);
    for (const l of lessons) for (const id of l.concepts) expect(CONCEPT_BY_ID[id], `${l.id}: ${id}`).toBeDefined();
  });
  it('each lesson follows the one before it, and the module follows the attacking module', () => {
    expect(lessons[0].prerequisites).toContain('b3-m3-premature');
    for (let i = 1; i < lessons.length; i++) expect(lessons[i].prerequisites, lessons[i].id).toContain(lessons[i - 1].id);
  });
  it('each lesson is practised on its own drill, and every drill belongs to one idea', () => {
    for (const l of lessons) {
      const own = CONCEPT_THEMES[l.concepts[0]];
      expect(own, l.id).toBeDefined();
      expect(l.practice!.themes, l.id).toEqual(own);
      expect(own.every(isDefendDrill), l.id).toBe(true);
      expect(bankCovers(l.concepts[0], own[0])).toBe(true);
      expect(bankCovers(l.concepts[0], 'fork'), `${l.id} must not be credited for a fork`).toBe(false);
    }
    expect(CONCEPT_THEMES['defence.accept']).toEqual([TAKE_THEME]);
    expect([...lessons.map((l) => l.practice!.themes[0]), TAKE_THEME].sort()).toEqual([...DEFEND_DRILLS].sort());
  });
  it('the positions the lessons teach are not asked again in the drills', () => {
    const drill = new Set([...DEFEND.map((p) => key(p.fen)), ...TAKES.map((t) => key(t.fen))]);
    let taught = 0;
    for (const l of lessons) for (const st of compileLesson(l).steps) for (const fen of [st.fen, st.fenEnd, st.fenAfterMain, ...(st.seq ?? []).map((x) => x.fen)]) {
      if (!fen) continue;
      taught++;
      expect(drill.has(key(fen)), `${l.id}: ${fen}`).toBe(false);
    }
    expect(taught).toBeGreaterThan(60);
  });
});

import { describe, expect, it } from 'vitest';
import { stepStart } from '../../scripts/lesson-source-positions';
import { Chess, type Square } from '../../src/chess/core';
import { material } from '../../src/chess/insight';
import { enPrise, pinnedToKing, safeMoves, shutIn, withTurn } from '../../src/chess/restricted';
import { CONCEPTS, CONCEPT_BY_ID } from '../../src/content/concepts';
import { LESSONS, MODULES } from '../../src/content/index';
import {
  ADV, ATTACK, COMPS, COMPS_QUEENLESS, DEFENCE, DEFEND, MOMENTUM, MOMENTUM_BEHIND, POSITIONAL, PSACQ, PSACS, PSAC_BLURB, PSAC_DRILLS, PSAC_LABEL, PUZZLES, SACS, SHUT, TAKES, TEMPTS,
  isPsacDrill, pickCompsQueenless, pickPsacDecisions, pickShut, psacFindPool, psacPoolSize, themeLabel,
} from '../../src/content/practice';
import { CONCEPT_THEMES, bankCovers } from '../../src/learning/recommend';

/** a repeatable random source, so a failure can be reproduced */
const seeded = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const key = (fen: string) => fen.split(' ').slice(0, 4).join(' ');
const play = (c: Chess, u: string) => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
const count = (fen: string) => { const b = fen.split(' ')[0]; const n = (ch: string) => b.split(ch).length - 1; return { P: n('P'), M: n('N') + n('B'), R: n('R'), Q: n('Q'), p: n('p'), m: n('n') + n('b'), r: n('r'), q: n('q') }; };
/** pawns, minor pieces, rooks and queens of `side` minus the other side's */
const balance = (fen: string, side: 'w' | 'b') => { const k = count(fen); const s = side === 'w' ? 1 : -1; return { p: s * (k.P - k.p), m: s * (k.M - k.m), r: s * (k.R - k.r), q: s * (k.Q - k.q) }; };
const points = (b: { p: number; m: number; r: number; q: number }) => b.p + 3 * b.m + 5 * b.r + 9 * b.q;
/** what the mover has given at this point of the line, in the miner's words, or null */
function given(fen: string, line: string[], plies: number): 'pawn' | 'exchange' | null {
  const c = new Chess(fen); const side = c.turn(); const a = balance(fen, side);
  for (const u of line.slice(0, plies)) play(c, u);
  const z = balance(c.fen(), side); const d = { p: z.p - a.p, m: z.m - a.m, r: z.r - a.r, q: z.q - a.q };
  if (d.q) return null;
  if (!d.r && !d.m && d.p === -1) return 'pawn';
  if (d.r === -1 && d.m === 1 && (d.p === 0 || d.p === 1)) return 'exchange';
  return null;
}
const pointsAfter = (fen: string, line: string[], plies: number) => { const c = new Chess(fen); const side = c.turn(); for (const u of line.slice(0, plies)) play(c, u); return points(balance(c.fen(), side)) - points(balance(fen, side)); };
const pieces = (fen: string, white: boolean) => (fen.split(' ')[0].match(white ? /[NBRQ]/g : /[nbrq]/g) ?? []).length;
/** the rules every stored sacrifice obeys: a middlegame, level before, given at once, still given five moves in, and no repetition */
function checkGiven(id: string, fen: string, line: string[], what: 'pawn' | 'exchange') {
  expect(pieces(fen, true), id).toBeGreaterThanOrEqual(3); expect(pieces(fen, false), id).toBeGreaterThanOrEqual(3);
  const start = points(balance(fen, new Chess(fen).turn()));
  expect(start, id).toBeGreaterThanOrEqual(-1); expect(start, id).toBeLessThanOrEqual(what === 'exchange' ? 1 : 0);
  expect(line, id).toHaveLength(10);
  expect(pointsAfter(fen, line, 4), id).toBeLessThanOrEqual(-1);
  for (const n of [6, 8, 10]) expect(given(fen, line, n), `${id} after ${n} plies`).toBe(what);
  const c = new Chess(fen); const seen = new Set([key(fen)]);
  for (const u of line) { play(c, u); expect(seen.has(key(c.fen())), id).toBe(false); seen.add(key(c.fen())); }
}
/** six plies into a line the mover has lost nothing */
const keeps = (fen: string, line: string[]) => line.length >= 6 && pointsAfter(fen, line, 6) >= 0;

describe('pieces with no safe move', () => {
  it('Karpov–Kasparov 1985, game 16, after Black’s 21st move: counts the three white pieces Kasparov shut in, and no black piece', () => {
    const c = stepStart('1.e4 c5 2.Nf3 e6 3.d4 cxd4 4.Nxd4 Nc6 5.Nb5 d6 6.c4 Nf6 7.N1c3 a6 8.Na3 d5 9.cxd5 exd5 10.exd5 Nb4 11.Be2 Bc5 12.O-O O-O 13.Bf3 Bf5 14.Bg5 Re8 15.Qd2 b5 16.Rad1 Nd3 17.Nab1 h6 18.Bh4 b4 19.Na4 Bd6 20.Bg3 Rc8 21.b3 g5')!;
    const got = shutIn(c.fen());
    expect(got.map((s) => s.square).sort()).toEqual(['b1', 'd1', 'f1']);
    expect(got.every((s) => s.side === 'w')).toBe(true);
    expect(safeMoves(c.fen(), 'a4')!.safe).toEqual(['Nb2']);
    expect(safeMoves(c.fen(), 'b1')).toEqual({ legal: ['Na3', 'Nbc3'], safe: [] });
  });
  it('a move is safe when the piece cannot be taken by something cheaper, or is defended against an equal piece, or wins its own value', () => {
    // the rook can go to d5 (defended by the pawn, attacked by a rook) and cannot go to d6 (attacked by a pawn)
    const fen = '3r2k1/2p3pp/8/8/4P3/8/6PP/3R2K1 w - - 0 1';
    const m = safeMoves(fen, 'd1')!;
    expect(m.safe).toContain('Rd5'); expect(m.safe).not.toContain('Rd6'); expect(m.safe).toContain('Rxd8+');
  });
  it('gives the move to the piece’s side, and refuses when the other king would be in check', () => {
    expect(withTurn('4k3/8/8/8/8/8/8/R3K3 b - - 0 1', 'w')!.turn()).toBe('w');
    expect(withTurn('4k3/8/8/8/8/8/4R3/4K3 w - - 0 1', 'b')!.turn()).toBe('b');
    // White to move with the black king in check from the rook: not a position
    expect(withTurn('4k3/8/8/8/8/8/4R3/4K3 b - - 0 1', 'w')).toBeNull();
  });
  it('a pinned piece and a piece that can simply be taken are not counted as shut in', () => {
    // the knight on e2 is pinned to its king by the rook
    const pinned = '4r1k1/8/8/8/8/8/4N3/4K3 w - - 0 1';
    expect(pinnedToKing(pinned, 'e2' as Square)).toBe(true);
    expect(shutIn(pinned)).toEqual([]);
    // the bishop on h7 is attacked by the king and defended by nothing
    const loose = '6k1/7B/8/8/8/8/8/4K3 b - - 0 1';
    expect(enPrise(loose, 'h7' as Square)).toBe(true);
  });
});

describe('the positional sacrifice sets', () => {
  it('find the sacrifice: one legal first move that gives a pawn or the exchange, which is still given five moves into the line', () => {
    expect(PSACS.length).toBeGreaterThanOrEqual(8);
    expect(new Set(PSACS.map((p) => p.id)).size).toBe(PSACS.length);
    expect(new Set(PSACS.map((p) => key(p.fen))).size).toBe(PSACS.length);
    for (const p of PSACS) {
      expect(p.kind, p.id).toBe('psac'); expect(p.themes, p.id).toHaveLength(1);
      expect(['pawn-sac', 'exchange-sac'], p.id).toContain(p.themes[0]);
      expect(p.solution, p.id).toHaveLength(1); expect(p.line![0], p.id).toBe(p.solution[0]);
      const c = new Chess(p.fen); expect(c.inCheck(), p.id).toBe(false);
      checkGiven(p.id, p.fen, p.line!, p.themes[0] === 'pawn-sac' ? 'pawn' : 'exchange');
      expect(p.score, p.id).toBeGreaterThanOrEqual(-30); expect(p.score, p.id).toBeLessThanOrEqual(300);
      // the second choice keeps the material and is clearly worse
      expect(p.alt, p.id).not.toBe(p.solution[0]); expect(p.gap, p.id).toBeGreaterThanOrEqual(40);
      expect(keeps(p.fen, [p.alt!, ...p.altLine!]), p.id).toBe(true);
    }
  });
  it('sound or not: as many of each for pawns and for the exchange, and in every one the material stays gone', () => {
    expect(PSACQ.length).toBeGreaterThanOrEqual(16);
    expect(new Set(PSACQ.map((d) => d.id)).size).toBe(PSACQ.length);
    expect(new Set(PSACQ.map((d) => key(d.fen))).size).toBe(PSACQ.length);
    for (const w of ['pawn', 'exchange'] as const) expect(PSACQ.filter((d) => d.what === w && d.sound).length, w).toBe(PSACQ.filter((d) => d.what === w && !d.sound).length);
    for (const d of PSACQ) {
      expect(d.line[0], d.id).toBe(d.move);
      checkGiven(d.id, d.fen, d.line, d.what);
      const m = play(new Chess(d.fen), d.move);
      if (d.what === 'pawn') { expect(m.piece, d.id).toBe('p'); expect(m.captured, d.id).toBeUndefined(); } else expect(m.piece, d.id).toBe('r');
      // the best other move keeps the material
      expect(d.best, d.id).not.toBe(d.move); expect(d.bestLine[0], d.id).toBe(d.best);
      expect(keeps(d.fen, d.bestLine), d.id).toBe(true);
      if (d.sound) { expect(d.loss, d.id).toBeLessThanOrEqual(25); expect(d.score, d.id).toBeGreaterThanOrEqual(-30); expect(d.score, d.id).toBeLessThanOrEqual(300); }
      else { expect(d.loss, d.id).toBeGreaterThanOrEqual(90); expect(d.loss, d.id).toBeLessThanOrEqual(350); }
    }
  });
  it('shut-in pieces: exactly one on the board, material level within a point, and it is still shut in at the end of the engine’s line', () => {
    expect(SHUT.length).toBeGreaterThanOrEqual(40);
    expect(new Set(SHUT.map((s) => s.id)).size).toBe(SHUT.length);
    expect(new Set(SHUT.map((s) => key(s.fen))).size).toBe(SHUT.length);
    for (const s of SHUT) {
      const got = shutIn(s.fen);
      expect(got, s.id).toHaveLength(1);
      expect(got[0].square, s.id).toBe(s.square); expect(got[0].piece, s.id).toBe(s.piece); expect(got[0].side, s.id).toBe(s.side); expect(got[0].legal, s.id).toEqual(s.legal);
      expect(Math.abs(material(new Chess(s.fen)).diff), s.id).toBeLessThanOrEqual(1);
      expect(s.score, s.id).toBeGreaterThanOrEqual(70); expect(s.score, s.id).toBeLessThanOrEqual(600);
      expect(s.line.length, s.id).toBeGreaterThanOrEqual(6);
      const c = new Chess(s.fen);
      for (const u of s.line) { play(c, u); const p = c.get(s.square as Square); expect(p && p.type === s.piece && p.color === s.side, s.id).toBe(true); }
      expect(shutIn(c.fen()).some((y) => y.square === s.square), s.id).toBe(true);
    }
  }, 120_000);
  it('share no position with each other or with any other practice set', () => {
    const mine = [...PSACS, ...PSACQ, ...SHUT].map((p) => key(p.fen));
    expect(new Set(mine).size).toBe(mine.length);
    const other = new Set([...PUZZLES, ...POSITIONAL, ...DEFENCE, ...DEFEND, ...ATTACK, ...MOMENTUM, ...SACS, ...TAKES, ...ADV, ...TEMPTS, ...COMPS].map((p) => key(p.fen)));
    expect(mine.filter((k) => other.has(k))).toEqual([]);
  });
});

describe('the positional sacrifice module', () => {
  it('has six drills, each with a name, a description and enough positions for a session', () => {
    expect(PSAC_DRILLS).toEqual(['psac-pawn', 'psac-exchange', 'psac-sound', 'psac-initiative', 'psac-lasting', 'psac-restricted']);
    for (const t of PSAC_DRILLS) {
      expect(isPsacDrill(t)).toBe(true);
      expect(PSAC_LABEL[t].length, t).toBeGreaterThan(8); expect(PSAC_BLURB[t].length, t).toBeGreaterThan(40);
      expect(themeLabel(t), t).toBe(PSAC_LABEL[t]);
      expect(psacPoolSize(t), t).toBeGreaterThanOrEqual(8);
    }
    expect(isPsacDrill('pawn-sac')).toBe(false);
    expect(psacPoolSize('psac-pawn')).toBe(psacFindPool('pawn').length + PSACQ.filter((d) => d.what === 'pawn').length);
    expect(psacPoolSize('psac-sound')).toBe(PSACQ.length);
  });
  it('the initiative drill uses only positions where the mover is behind, and the lasting drill only positions without queens', () => {
    expect(MOMENTUM_BEHIND.length).toBeGreaterThanOrEqual(40);
    expect(MOMENTUM_BEHIND.every((p) => (p.deficit ?? 0) >= 1)).toBe(true);
    expect(COMPS_QUEENLESS.length).toBeGreaterThanOrEqual(40);
    expect(COMPS_QUEENLESS.every((p) => !/[qQ]/.test(p.fen.split(' ')[0]))).toBe(true);
    const got = pickCompsQueenless({ n: 8, rand: seeded(2) });
    expect(got).toHaveLength(8); expect(got.filter((p) => p.verdict === 'enough')).toHaveLength(4);
  });
  it('a session of decisions is half and half, without repeats, and can be kept to one kind of sacrifice', () => {
    const got = pickPsacDecisions({ n: 8, rand: seeded(3) });
    expect(got).toHaveLength(8); expect(new Set(got.map((t) => t.id)).size).toBe(8);
    expect(got.filter((t) => t.sound)).toHaveLength(4);
    expect(pickPsacDecisions({ n: 8, rand: seeded(3), exclude: new Set(got.map((t) => t.id)) }).some((t) => got.includes(t))).toBe(false);
    const pawns = pickPsacDecisions({ n: 4, what: 'pawn', rand: seeded(5) });
    expect(pawns).toHaveLength(4); expect(pawns.every((d) => d.what === 'pawn')).toBe(true); expect(pawns.filter((d) => d.sound)).toHaveLength(2);
    const ex = pickPsacDecisions({ n: 2, what: 'exchange', rand: seeded(5) });
    expect(ex).toHaveLength(2); expect(ex.every((d) => d.what === 'exchange')).toBe(true); expect(ex.filter((d) => d.sound)).toHaveLength(1);
    const shut = pickShut({ n: 8, rand: seeded(1) });
    expect(shut).toHaveLength(8); expect(new Set(shut.map((s) => s.id)).size).toBe(8);
  });
  it('each of its six ideas is a stage-four concept with its own drill', () => {
    const map: Record<string, string> = { 'sacrifice.pawn-activity': 'psac-pawn', 'sacrifice.exchange': 'psac-exchange', 'sacrifice.judgement': 'psac-sound', 'sacrifice.initiative': 'psac-initiative', 'sacrifice.long-term': 'psac-lasting', 'sacrifice.restricted': 'psac-restricted' };
    for (const [concept, theme] of Object.entries(map)) {
      expect(CONCEPT_BY_ID[concept], concept).toBeTruthy();
      expect(CONCEPTS.find((c) => c.id === concept)!.band, concept).toBe(4);
      expect(CONCEPT_THEMES[concept], concept).toEqual([theme]);
      expect(bankCovers(concept, theme), concept).toBe(true);
    }
  });
  it('is on the path as five lessons in order, each practised with its own drill', () => {
    const mod = MODULES.find((m) => m.id === 'b4-m4')!;
    expect(mod.chapters.map((c) => c.lessonId)).toEqual(['b4-m4-pawn', 'b4-m4-exchange', 'b4-m4-initiative', 'b4-m4-lasting', 'b4-m4-restricted']);
    const ls = LESSONS.filter((l) => l.module === 'b4-m4').sort((a, b) => a.order - b.order);
    expect(ls.map((l) => l.id)).toEqual(mod.chapters.map((c) => c.lessonId));
    expect(ls.map((l) => l.practice!.themes)).toEqual([['psac-pawn'], ['psac-exchange'], ['psac-initiative'], ['psac-lasting'], ['psac-restricted']]);
    expect(ls.map((l) => l.concepts[0])).toEqual(mod.chapters.map((c) => c.concepts![0]));
    expect(ls[0].prerequisites).toEqual(['b4-m3-best-defence']);
    for (let i = 1; i < ls.length; i++) expect(ls[i].prerequisites, ls[i].id).toEqual([ls[i - 1].id]);
  });
  it('no practice position repeats a position that one of its lessons shows or reaches', () => {
    const taught = new Set<string>();
    for (const l of LESSONS.filter((x) => x.module === 'b4-m4')) {
      let c: Chess | null = null;
      for (const s of l.steps as { kind: string; fen?: string; moves?: { san: string }[]; accept?: { san: string }[]; reply?: { move: string } }[]) {
        if (s.fen) c = stepStart(s.fen);
        if (!c) continue;
        taught.add(key(c.fen()));
        if (s.kind === 'sequence') for (const m of s.moves ?? []) { c.move(m.san); taught.add(key(c.fen())); }
        if (s.kind === 'move' && s.accept?.[0]) { c.move(s.accept[0].san); taught.add(key(c.fen())); if (s.reply) { c.move(s.reply.move); taught.add(key(c.fen())); } }
      }
    }
    expect(taught.size).toBeGreaterThan(60);
    for (const set of [PSACS, PSACQ, SHUT, MOMENTUM_BEHIND, COMPS_QUEENLESS]) expect(set.filter((p) => taught.has(key(p.fen)))).toEqual([]);
  });
});

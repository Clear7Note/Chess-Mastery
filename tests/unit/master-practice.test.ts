import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MAX_LOSS, MAX_WIDTH, candidates } from '../../scripts/add-master-practice';
import { Chess } from '../../src/chess/core';
import { BANDS } from '../../src/content/bands';
import { CONCEPT_BY_ID } from '../../src/content/concepts';
import { LESSONS, MODULES } from '../../src/content/index';
import { MASTER, MASTER_BLURB, MASTER_DRILLS, MASTER_GAME, MASTER_GAMES, MASTER_LABEL, MASTER_MIXED_THEME, isMasterDrill, masterGamesText, masterPool, masterPoolSize, masterWhere, pickPuzzles, puzzleById, themeLabel } from '../../src/content/practice';
import { CONCEPT_THEMES, bankCovers } from '../../src/learning/recommend';

interface Game { id: string; white: string; black: string; event: string; source: string; moves: string }
const GAMES = JSON.parse(readFileSync(new URL('../fixtures/games/published.json', import.meta.url), 'utf8')) as Game[];
const play = (c: Chess, u: string) => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
const legalLine = (fen: string, line: string[]) => { const c = new Chess(fen); try { for (const u of line) play(c, u); return true; } catch { return false; } };
const lessons = LESSONS.filter((l) => l.module === 'b5-m1').sort((a, b) => a.order - b.order);
/** the game each lesson of the module follows, in order */
const LESSON_GAME = ['karpov-unzicker-1974', 'johner-nimzowitsch-1926', 'kasparov-andersson-1981', 'samisch-nimzowitsch-1923', 'botvinnik-zagoriansky-1943', 'spassky-fischer-3', 'capablanca-treybal-1929', 'taimanov-najdorf-1953'];

describe('the master-games practice set', () => {
  it('every position is in a published game, and the answer is the move that was played there', () => {
    expect(MASTER.length).toBeGreaterThanOrEqual(120);
    expect(new Set(MASTER.map((p) => p.id)).size).toBe(MASTER.length);
    const byGame = new Map(GAMES.map((g) => [g.id, candidates(g)]));
    for (const p of MASTER) {
      expect(p.kind, p.id).toBe('master'); expect(p.source, p.id).toBe('game'); expect(p.solution, p.id).toHaveLength(1);
      const cnd = byGame.get(p.game!.id)?.find((c) => c.ply === p.game!.ply);
      expect(cnd, `${p.id}: not a position of ${p.game!.id} that passes the rules`).toBeDefined();
      expect(cnd!.fen, p.id).toBe(p.fen);
      expect(cnd!.move, p.id).toBe(p.solution[0]);
      expect(p.id).toBe(`mg-${p.game!.id}-${p.game!.ply}`);
    }
  });
  it('the rules that need no engine hold: move 9 or later, no check, no recapture, and the piece that moves was not in danger', () => {
    const value: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 99 };
    for (const p of MASTER) {
      const c = new Chess(p.fen);
      expect(c.inCheck(), p.id).toBe(false);
      expect(Math.floor(p.game!.ply / 2) + 1, p.id).toBeGreaterThanOrEqual(9);
      expect(c.turn(), p.id).toBe(p.game!.ply % 2 === 0 ? 'w' : 'b');
      const from = p.solution[0].slice(0, 2) as Parameters<Chess['get']>[0]; const piece = c.get(from)!;
      if (piece.type === 'k') continue;
      const them = c.turn() === 'w' ? 'b' : 'w';
      const attackers = c.attackers(from, them);
      if (attackers.length) {
        expect(c.attackers(from, c.turn()).length, `${p.id}: the piece that moves was attacked and undefended`).toBeGreaterThan(0);
        for (const sq of attackers) expect(value[c.get(sq)!.type], `${p.id}: the piece that moves was attacked by a smaller piece`).toBeGreaterThanOrEqual(value[piece.type]);
      }
    }
  });
  it('what the engine found is stored in a usable form: two legal lines, a move within 0.15 of a pawn of the best, at most three good moves', () => {
    for (const p of MASTER) {
      const x = p as typeof p & { width: number };
      expect(p.line![0], p.id).toBe(p.solution[0]);
      expect(legalLine(p.fen, p.line!), `${p.id}: line`).toBe(true);
      expect(p.alt, p.id).not.toBe(p.solution[0]);
      expect(legalLine(p.fen, [p.alt!, ...(p.altLine ?? [])]), `${p.id}: other line`).toBe(true);
      expect(p.gap!, p.id).toBeGreaterThanOrEqual(-MAX_LOSS);
      expect(x.width, p.id).toBeGreaterThanOrEqual(1); expect(x.width, p.id).toBeLessThanOrEqual(MAX_WIDTH);
      // one good move means the best other move is at least 0.3 of a pawn behind
      if (x.width === 1) expect(p.gap!, p.id).toBeGreaterThanOrEqual(30);
      expect(p.score!, p.id).toBeGreaterThanOrEqual(-200); expect(p.score!, p.id).toBeLessThanOrEqual(700);
      expect([1800, 1950, 2050], p.id).toContain(p.rating);
    }
  });
  it('the players, event and source shown with a position are those of the published score', () => {
    const used = new Set(MASTER.map((p) => p.game!.id));
    expect(Object.keys(MASTER_GAME).sort()).toEqual([...used].sort());
    for (const id of used) {
      const g = GAMES.find((x) => x.id === id)!; const m = MASTER_GAME[id];
      expect({ white: m.white, black: m.black, event: m.event, source: m.source }, id).toEqual({ white: g.white, black: g.black, event: g.event, source: g.source });
      expect(m.source, id).toMatch(/^https?:\/\//);
    }
    const p = MASTER.find((x) => x.game!.id === 'karpov-unzicker-1974')!;
    expect(masterWhere(p)).toMatch(/^Anatoly Karpov against Wolfgang Unzicker, Olympiad, Nice 1974, before (White|Black)’s \d+(st|nd|rd|th) move$/);
    for (const q of MASTER) expect(masterWhere(q), q.id).not.toMatch(/\(|undefined/);
    expect(puzzleById(p.id)).toBe(p);
  });
  it('each drill has a name, a description and games that exist; the mixed drill is every position', () => {
    for (const t of MASTER_DRILLS) {
      expect(isMasterDrill(t)).toBe(true);
      expect(MASTER_LABEL[t].length, t).toBeGreaterThan(10); expect(MASTER_BLURB[t].length, t).toBeGreaterThan(60);
      expect(themeLabel(t)).toBe(MASTER_LABEL[t]);
      expect(MASTER_BLURB[t], t).toMatch(/as good as its best/);
      expect(masterGamesText(t), t).toMatch(/against/);
    }
    expect(masterPool(MASTER_MIXED_THEME)).toHaveLength(MASTER.length);
    for (const [t, ids] of Object.entries(MASTER_GAMES)) {
      for (const id of ids) expect(GAMES.some((g) => g.id === id), `${t}: ${id}`).toBe(true);
      expect(new Set(ids).size, t).toBe(ids.length);
      const pool = masterPool(t as keyof typeof MASTER_GAMES);
      expect(pool.length, t).toBeGreaterThanOrEqual(6);
      for (const p of pool) expect(ids, p.id).toContain(p.game!.id);
      // a session never repeats a position
      const picked = pickPuzzles({ n: 6, pool, rating: 1900 });
      expect(new Set(picked.map((p) => p.id)).size, t).toBe(picked.length);
    }
  });
});

describe('the expert strategy module (stage 5, module 1)', () => {
  it('has eight chapters, each with its lesson, in order, and the stage is marked as partly written', () => {
    const mod = MODULES.find((m) => m.id === 'b5-m1')!;
    expect(mod.chapters).toHaveLength(8);
    expect(lessons.map((l) => l.id)).toEqual(mod.chapters.map((c) => c.lessonId));
    expect(lessons.map((l) => l.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(BANDS.find((b) => b.id === 5)!.status).toBe('partial');
    for (const m of MODULES.filter((x) => x.band === 5 && x.id !== 'b5-m1' && x.id !== 'b5-m2')) expect(m.chapters.every((c) => !c.lessonId), m.id).toBe(true);
    expect(lessons[0].prerequisites).toEqual(['b4-m6-transition']);
    for (let i = 1; i < lessons.length; i++) expect(lessons[i].prerequisites, lessons[i].id).toEqual([lessons[i - 1].id]);
    for (const [i, c] of mod.chapters.entries()) expect(c.concepts, c.title).toEqual([lessons[i].concepts[0]]);
  });
  it('every lesson introduces one idea of the stage and practises it on the games of that idea, its own game first', () => {
    const drills = new Set<string>();
    for (const [i, l] of lessons.entries()) {
      expect(l.band, l.id).toBe(5);
      const concept = CONCEPT_BY_ID[l.concepts[0]];
      expect(concept, l.id).toBeDefined(); expect(concept.band, l.id).toBe(5);
      for (const c of l.concepts) expect(CONCEPT_BY_ID[c], `${l.id}: ${c}`).toBeDefined();
      expect(l.practice, l.id).toBeDefined();
      expect(l.practice!.themes, l.id).toHaveLength(1);
      const t = l.practice!.themes[0];
      expect(isMasterDrill(t) && t !== MASTER_MIXED_THEME, `${l.id}: ${t}`).toBe(true);
      drills.add(t);
      const ids = MASTER_GAMES[t as keyof typeof MASTER_GAMES];
      expect(ids[0], l.id).toBe(LESSON_GAME[i]);
      expect(l.practice!.count, l.id).toBeLessThanOrEqual(masterPoolSize(t as keyof typeof MASTER_GAMES));
      expect(l.practice!.count, l.id).toBeGreaterThanOrEqual(5);
      expect(l.practice!.note, l.id).toMatch(/published games?/);
      expect(l.practice!.note, l.id).toMatch(/not explained by hand/);
      expect(CONCEPT_THEMES[l.concepts[0]], l.id).toEqual([t]);
      expect(bankCovers(l.concepts[0], t), l.id).toBe(true);
      expect(bankCovers(l.concepts[0], 'fork'), l.id).toBe(false);
    }
    expect(drills.size).toBe(8);
  });
});

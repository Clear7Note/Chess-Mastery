import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { sanList } from '../../scripts/openings-reference';
import { Chess } from '../../src/chess/core';
import { compileLesson } from '../../src/content/compile';
import { ENDGAME_EXERCISES } from '../../src/content/endgames';
import { LESSONS } from '../../src/content/index';
import { MODEL_GAMES } from '../../src/content/modelGames';
import { COURSE_GAMES } from '../../src/content/courseGames';

/**
 * The classical games in the course against their published scores (tests/fixtures/games/published.json, each
 * with its source). A lesson that says "this is what was played" has to show positions that occur in the game.
 */
interface Published { id: string; white: string; black: string; event: string; source: string; moves: string }
const GAMES = JSON.parse(readFileSync(new URL('../fixtures/games/published.json', import.meta.url), 'utf8')) as Published[];
const key = (fen: string) => fen.split(' ').slice(0, 4).join(' ');
const positions = new Map<string, Set<string>>();
for (const g of GAMES) { const c = new Chess(); const s = new Set([key(c.fen())]); for (const m of sanList(g.moves)) { c.move(m); s.add(key(c.fen())); } positions.set(g.id, s); }

/** lesson, game, and the steps (counted from 1) that follow the game move for move */
const FOLLOWS: [lesson: string, game: string, from: number, to: number][] = [
  ['b2-m1-decoy', 'reti-tartakower', 12, 16],
  ['b2-m1-deflection', 'reti-tartakower', 14, 14],
  ['b3-m2-hanging-pawns', 'fischer-spassky-6', 9, 13],
  ['b3-m3-pawn-shield', 'lasker-bauer', 1, 10],
  ['b3-m5-rook-activity', 'rubinstein-lasker', 1, 6],
  ['b3-m5-rook-activity', 'capablanca-tartakower', 7, 15],
  ['b4-m1-factors', 'winter-capablanca', 9, 12],
  ['b4-m1-plan', 'winter-capablanca', 1, 6],
  ['b4-m1-lasting', 'opera', 1, 4],
  ['b4-m1-lasting', 'fischer-petrosian-7', 5, 13],
  ['b4-m3-quiet', 'rubinstein-lasker', 1, 4],
  ['b4-m3-sacrifices', 'lasker-bauer', 1, 2],
  ['b4-m4-pawn', 'karpov-kasparov-16', 1, 8],
  ['b4-m4-pawn', 'karpov-kasparov-16', 11, 11],
  ['b4-m4-exchange', 'reshevsky-petrosian', 1, 10],
  ['b4-m4-exchange', 'reshevsky-petrosian', 14, 14],
  ['b4-m4-restricted', 'karpov-kasparov-16', 1, 1],
  ['b4-m4-restricted', 'karpov-kasparov-16', 3, 11],
  ['b4-m4-restricted', 'karpov-kasparov-16', 14, 14],
  ['b4-m5-critical', 'fischer-spassky-6', 1, 6],
  ['b4-m6-bishop-pair', 'flohr-botvinnik-6', 1, 15],
  ['b4-m6-majority', 'marshall-capablanca-1909', 8, 16],
  ['b4-m6-transition', 'marshall-capablanca-1909', 8, 9],
  ['b5-m1-stages', 'karpov-unzicker-1974', 1, 19],
  ['b5-m1-restraint', 'johner-nimzowitsch-1926', 1, 18],
  ['b5-m1-initiative', 'kasparov-andersson-1981', 1, 18],
  ['b5-m1-domination', 'samisch-nimzowitsch-1923', 1, 15],
  ['b5-m1-second-front', 'botvinnik-zagoriansky-1943', 1, 16],
  ['b5-m1-concessions', 'spassky-fischer-3', 1, 17],
  ['b5-m1-closed', 'capablanca-treybal-1929', 1, 19],
  ['b5-m1-long-attack', 'taimanov-najdorf-1953', 1, 18],
  ['b6-m2-imbalance', 'botvinnik-capablanca-1938', 1, 2],
  ['b6-m2-imbalance', 'botvinnik-capablanca-1938', 4, 18],
  ['b6-m2-exchange', 'kasparov-shirov-1994', 1, 16],
  ['b6-m2-prevent', 'petrosian-unzicker-1960', 1, 21],
  // steps 9 and 12 ask for the move the loser should have played, so they leave the game on purpose
  ['b6-m3-model', 'carlsen-anand-2013-5', 1, 8],
  ['b6-m3-model', 'carlsen-anand-2013-5', 10, 11],
  ['b6-m3-model', 'carlsen-anand-2013-5', 13, 18],
  ['b7-m1-compensation', 'kramnik-anand-2008-3', 1, 7],
  ['b7-m1-compensation', 'kramnik-anand-2008-3', 9, 9],
  ['b7-m1-compensation', 'kramnik-anand-2008-3', 11, 11],
  ['b7-m1-compensation', 'kramnik-anand-2008-3', 13, 13],
  ['b7-m1-compensation', 'kramnik-anand-2008-3', 15, 18],
  ['b7-m1-edge', 'carlsen-karjakin-2016-10', 1, 1],
  ['b7-m1-edge', 'carlsen-karjakin-2016-10', 5, 8],
  ['b7-m1-edge', 'carlsen-karjakin-2016-10', 10, 23],
  ['b7-m1-compare', 'kramnik-anand-2008-5', 1, 4],
  ['b7-m1-compare', 'kramnik-anand-2008-5', 6, 8],
  ['b7-m1-compare', 'kramnik-anand-2008-5', 10, 17],
  ['b7-m2-investigate', 'kramnik-leko-2004-8', 1, 2],
  ['b7-m2-investigate', 'kramnik-leko-2004-8', 4, 17],
  // step 4 is a constructed position (the kings and pawns with every piece taken off), so it is not in the game
  ['b7-m2-innovation', 'kasparov-kramnik-2000-1', 1, 3],
  ['b7-m2-innovation', 'kasparov-kramnik-2000-1', 5, 17],
  // steps 9 and 15 ask for the move the loser should have played, and step 12 is a line the account gives, so they leave the game
  ['b7-m2-rare-endings', 'leko-kramnik-2004-1', 1, 8],
  ['b7-m2-rare-endings', 'leko-kramnik-2004-1', 10, 11],
  ['b7-m2-rare-endings', 'leko-kramnik-2004-1', 13, 14],
  ['b7-m2-rare-endings', 'leko-kramnik-2004-1', 16, 25],
  // the two steps left out of the first lesson show moves that were not played (15…Bf5 and 16.Bxg5), and the lesson says so
  ['b7-m3-prepare', 'kramnik-leko-2004-8', 1, 6],
  ['b7-m3-prepare', 'kramnik-leko-2004-8', 8, 8],
  ['b7-m3-prepare', 'kramnik-leko-2004-8', 10, 14],
  ['b7-m3-opponent', 'kasparov-kramnik-2000-1', 1, 12],
];

describe('published game scores', () => {
  it('are legal from the first move to the last, and each names its source', () => {
    expect(GAMES).toHaveLength(31);
    for (const g of GAMES) {
      const c = new Chess(); for (const m of sanList(g.moves)) c.move(m); // an illegal move throws
      expect(g.source, g.id).toMatch(/^https:\/\//);
    }
    for (const id of ['opera', 'reti-tartakower', 'greco']) { const c = new Chess(); for (const m of sanList(GAMES.find((g) => g.id === id)!.moves)) c.move(m); expect(c.isCheckmate(), id).toBe(true); }
  });
  it('the list of master games on the Model Games page names the published games and exactly the lessons that follow them', () => {
    const pairs = new Set(FOLLOWS.map(([l, g]) => `${l} ${g}`));
    const listed = new Set<string>();
    expect(new Set(COURSE_GAMES.map((g) => g.id)).size).toBe(COURSE_GAMES.length);
    for (const cg of COURSE_GAMES) {
      const g = GAMES.find((x) => x.id === cg.id);
      expect(g, `${cg.id}: not in tests/fixtures/games/published.json`).toBeDefined();
      expect([cg.white, cg.black], cg.id).toEqual([g!.white, g!.black]);
      expect(g!.event.toLowerCase().startsWith(cg.event.toLowerCase()), `${cg.id}: "${cg.event}" should be how the published score names the event ("${g!.event.slice(0, 60)}")`).toBe(true);
      expect(cg.event, cg.id).toContain(String(cg.year));
      expect(cg.lessons.length, cg.id).toBeGreaterThan(0);
      for (const l of cg.lessons) {
        expect(LESSONS.some((x) => x.id === l), `${cg.id}: lesson ${l} does not exist`).toBe(true);
        expect(pairs.has(`${l} ${cg.id}`), `${cg.id}: lesson ${l} is not checked against this game above`).toBe(true);
        listed.add(`${l} ${cg.id}`);
      }
    }
    expect([...pairs].filter((p) => !listed.has(p)), 'lessons that follow a published game but are missing from the list').toEqual([]);
    expect(COURSE_GAMES.map((g) => g.year)).toEqual([...COURSE_GAMES.map((g) => g.year)].sort((a, b) => a - b));
  });
  it('the model games are the published scores, move for move', () => {
    for (const mg of MODEL_GAMES) {
      const g = GAMES.find((x) => x.id === mg.id);
      expect(g, `${mg.id}: no published score to compare with; add one to tests/fixtures/games/published.json`).toBeDefined();
      expect(sanList(mg.moves), mg.id).toEqual(sanList(g!.moves));
    }
  });
  for (const [lid, gid, from, to] of FOLLOWS) it(`${lid}, steps ${from} to ${to}: every position occurs in ${gid}`, () => {
    const game = positions.get(gid)!; const steps = compileLesson(LESSONS.find((l) => l.id === lid)!).steps;
    expect(steps.length).toBeGreaterThanOrEqual(to);
    for (let i = from - 1; i < to; i++) {
      const cs = steps[i];
      for (const f of [cs.fen, cs.fenAfterMain, cs.fenEnd, ...(cs.seq ?? []).map((x) => x.fen)]) if (f) expect(game.has(key(f)), `${lid} step ${i + 1} (${cs.step.kind}) shows a position that is not in the published game: ${f}`).toBe(true);
    }
  });
  it('the two rook endings in endgame practice start from positions of the games they name', () => {
    const ex = ENDGAME_EXERCISES.find((e) => e.id === 'rook-initiative') as unknown as { starts: { fen: string; note?: string }[] };
    const named = ex.starts.filter((s) => /Capablanca–Tartakower|Rubinstein–Lasker/.test(s.note ?? ''));
    expect(named).toHaveLength(2);
    for (const s of named) expect(positions.get(/Capablanca/.test(s.note!) ? 'capablanca-tartakower' : 'rubinstein-lasker')!.has(key(s.fen)), s.note).toBe(true);
  });
  it('the two game positions in the majorities practice are from Marshall–Capablanca', () => {
    const ex = ENDGAME_EXERCISES.find((e) => e.id === 'majorities') as unknown as { starts: { fen: string; note?: string }[] };
    const named = ex.starts.filter((s) => /Marshall–Capablanca|The same game/.test(s.note ?? ''));
    expect(named).toHaveLength(2);
    for (const s of named) expect(positions.get('marshall-capablanca-1909')!.has(key(s.fen)), s.fen).toBe(true);
  });
  it('the two-bishops practice starts from positions of Flohr–Botvinnik', () => {
    const ex = ENDGAME_EXERCISES.find((e) => e.id === 'bishop-pair') as unknown as { starts: { fen: string }[] };
    expect(ex.starts.length).toBeGreaterThanOrEqual(2);
    for (const s of ex.starts) expect(positions.get('flohr-botvinnik-6')!.has(key(s.fen)), s.fen).toBe(true);
  });
});

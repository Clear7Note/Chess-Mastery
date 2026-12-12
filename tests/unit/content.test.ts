import { describe, expect, it } from 'vitest';
import { Chess, PIECE_VALUE, START_FEN, playLine, tryMove, uciLineToSan, validatePosition } from '../../src/chess/core';
import { BANDS, CONCEPT_BY_ID, LESSONS, MODULES, getLesson } from '../../src/content';
import { compileLesson } from '../../src/content/compile';
import { resolveAnnotations } from '../../src/board/annotations';
import { PAWN_MOVES, POSITIONAL, POSITIONAL_DRILL_THEMES, POSITIONAL_THEMES, PUZZLES, QUIET, TRADES, UNEVEN_MATERIAL, conceptOf, openingOfTheme, pickPawnMoves, pickTrades, themeLabel } from '../../src/content/practice';
import { material } from '../../src/chess/insight';
import { pawnMoveReason, pawnMoveView } from '../../src/chess/pawnmove';
import { OPENINGS } from '../../src/content/openings';
import { ENDGAME_EXERCISES, ENDGAME_RULES, endgameItemId, endgameOfTheme, endgameSolved, isEndgameItem, materialLead, pawnOnRank, startsOf } from '../../src/content/endgames';
import { MODEL_GAMES } from '../../src/content/modelGames';
import validation from '../../src/content/data/validation.json';
import openingsChecked from '../fixtures/openings/checked.json';

describe('curriculum structure', () => {
  it('defines seven rating bands with a goal each', () => {
    expect(BANDS).toHaveLength(7);
    for (const b of BANDS) expect(b.objectives.length).toBeGreaterThan(0);
  });
  it('lesson ids are unique and every lesson belongs to a declared module', () => {
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length);
    for (const l of LESSONS) expect(MODULES.some((m) => m.id === l.module && m.band === l.band)).toBe(true);
  });
  it('every band-1 chapter listed in the learning path has a real lesson behind it', () => {
    const chapters = MODULES.filter((m) => m.band === 1).flatMap((m) => m.chapters);
    expect(chapters.length).toBe(28);
    for (const ch of chapters) {
      expect(ch.lessonId, `chapter "${ch.title}" has no lesson id`).toBeTruthy();
      expect(getLesson(ch.lessonId!), `lesson ${ch.lessonId} is missing`).toBeDefined();
    }
  });
  it('higher bands do not claim lessons that do not exist', () => {
    for (const m of MODULES.filter((x) => x.band > 1)) for (const ch of m.chapters) if (ch.lessonId) expect(getLesson(ch.lessonId), `lesson ${ch.lessonId} is missing`).toBeDefined();
  });
  it('every lesson is listed as a chapter of its module, so nothing written is unreachable from the path', () => {
    for (const l of LESSONS) expect(MODULES.find((m) => m.id === l.module)?.chapters.some((ch) => ch.lessonId === l.id), `${l.id} is not listed in ${l.module}`).toBe(true);
  });
  it('band status matches what is written: available = all chapters, partial = some whole modules, outlined = none', () => {
    for (const b of BANDS) {
      const mods = MODULES.filter((m) => m.band === b.id);
      const chapters = mods.flatMap((m) => m.chapters);
      const written = chapters.filter((ch) => ch.lessonId).length;
      if (b.status === 'available') expect(written, `band ${b.id}`).toBe(chapters.length);
      else if (b.status === 'outlined') expect(written, `band ${b.id}`).toBe(0);
      else {
        expect(written, `band ${b.id}`).toBeGreaterThan(0);
        expect(written, `band ${b.id}`).toBeLessThan(chapters.length);
        // a module is either wholly written or wholly an outline: no half-finished modules are shown as open
        for (const m of mods) { const n = m.chapters.filter((ch) => ch.lessonId).length; expect(n === 0 || n === m.chapters.length, `module ${m.id}`).toBe(true); }
      }
    }
  });
  it('the first module of band 2 (tactical development) is fully written: ten chapters, ten lessons', () => {
    const mod = MODULES.find((m) => m.id === 'b2-m1')!;
    expect(mod.chapters).toHaveLength(10);
    expect(LESSONS.filter((l) => l.module === 'b2-m1')).toHaveLength(10);
    const pos = MODULES.find((m) => m.id === 'b2-m2')!;
    expect(pos.chapters).toHaveLength(8);
    expect(pos.chapters.every((c) => !!c.lessonId)).toBe(true);
    expect(LESSONS.filter((l) => l.module === 'b2-m2')).toHaveLength(8);
    const plan = MODULES.find((m) => m.id === 'b2-m3')!;
    expect(plan.chapters).toHaveLength(6);
    expect(plan.chapters.every((c) => !!c.lessonId)).toBe(true);
    expect(LESSONS.filter((l) => l.module === 'b2-m3')).toHaveLength(6);
    const open = MODULES.find((m) => m.id === 'b2-m4')!;
    expect(open.chapters).toHaveLength(9);
    expect(open.chapters.every((c) => !!c.lessonId)).toBe(true);
    expect(LESSONS.filter((l) => l.module === 'b2-m4')).toHaveLength(9);
    const end = MODULES.find((m) => m.id === 'b2-m5')!;
    expect(end.chapters).toHaveLength(7);
    expect(end.chapters.every((c) => !!c.lessonId)).toBe(true);
    expect(LESSONS.filter((l) => l.module === 'b2-m5')).toHaveLength(7);
    // every chapter of the stage has a lesson, so the stage is open in full and ends in a stage check
    expect(BANDS.find((b) => b.id === 2)!.status).toBe('available');
    expect(LESSONS.filter((l) => l.band === 2)).toHaveLength(40);
  });
  it('each endgame lesson of stage 2 is practised by playing out its own exercise, and every such exercise belongs to one lesson', () => {
    const lessons = LESSONS.filter((l) => l.module === 'b2-m5');
    const seen = new Set<string>();
    for (const l of lessons) {
      const ex = endgameOfTheme(l.practice!.themes[0]);
      expect(ex, `${l.id}: ${l.practice!.themes[0]} names no endgame exercise`).toBeDefined();
      // a solved position is recorded against the exercise's concept, which must be the lesson's own
      expect(ex!.concept, l.id).toBe(l.concepts[0]);
      expect(ex!.band).toBe(2);
      expect(l.practice!.count, l.id).toBe(startsOf(ex!).length);
      seen.add(ex!.id);
    }
    expect([...seen].sort()).toEqual(ENDGAME_EXERCISES.filter((e) => e.band === 2).map((e) => e.id).sort());
    expect(endgameOfTheme('fork')).toBeUndefined();
    expect(endgameOfTheme('endgame-drill:no-such-exercise')).toBeUndefined();
    expect(themeLabel('endgame-drill:rook-pawn')).toContain('play it out');
  });
  it('the third stage is fully written: five modules, forty lessons, and the endgame module has eight chapters', () => {
    const mods = MODULES.filter((m) => m.band === 3);
    expect(mods.map((m) => m.id)).toEqual(['b3-m1', 'b3-m2', 'b3-m3', 'b3-m4', 'b3-m5']);
    for (const m of mods) expect(m.chapters.every((c) => !!c.lessonId), m.id).toBe(true);
    const end = MODULES.find((m) => m.id === 'b3-m5')!;
    expect(end.chapters).toHaveLength(8);
    expect(LESSONS.filter((l) => l.module === 'b3-m5').map((l) => l.id)).toEqual(end.chapters.map((c) => c.lessonId));
    expect(BANDS.find((b) => b.id === 3)!.status).toBe('available');
    expect(BANDS.find((b) => b.id === 5)!.status).toBe('available');
    expect(LESSONS.filter((l) => l.band === 3)).toHaveLength(40);
    // each chapter of the endgame module follows the one before it, and the first follows the end of the defence module
    const order = LESSONS.filter((l) => l.module === 'b3-m5').sort((a, b) => a.order - b.order);
    expect(order[0].prerequisites).toEqual(['b3-m4-escape']);
    for (let i = 1; i < order.length; i++) expect(order[i].prerequisites, order[i].id).toEqual([order[i - 1].id]);
  });
  it('each endgame lesson of stage 3 is practised by playing out its own exercise, and every such exercise belongs to one lesson', () => {
    const lessons = LESSONS.filter((l) => l.module === 'b3-m5');
    expect(lessons).toHaveLength(8);
    const seen = new Set<string>();
    for (const l of lessons) {
      const ex = endgameOfTheme(l.practice!.themes[0]);
      expect(ex, `${l.id}: ${l.practice!.themes[0]} names no endgame exercise`).toBeDefined();
      expect(ex!.concept, l.id).toBe(l.concepts[0]);
      expect(CONCEPT_BY_ID[ex!.concept]?.band, l.id).toBe(3);
      expect(ex!.band).toBe(3);
      expect(l.practice!.count, l.id).toBe(startsOf(ex!).length);
      seen.add(ex!.id);
    }
    expect([...seen].sort()).toEqual(ENDGAME_EXERCISES.filter((e) => e.band === 3).map((e) => e.id).sort());
  });
  it('the fourth stage is fully written: six modules, and the endgame module has six chapters in order', () => {
    const mods = MODULES.filter((m) => m.band === 4);
    expect(mods.map((m) => m.id)).toEqual(['b4-m1', 'b4-m2', 'b4-m3', 'b4-m4', 'b4-m5', 'b4-m6']);
    for (const m of mods) expect(m.chapters.every((c) => !!c.lessonId), m.id).toBe(true);
    const end = MODULES.find((m) => m.id === 'b4-m6')!;
    expect(end.chapters).toHaveLength(6);
    expect(LESSONS.filter((l) => l.module === 'b4-m6').sort((a, b) => a.order - b.order).map((l) => l.id)).toEqual(end.chapters.map((c) => c.lessonId));
    expect(BANDS.find((b) => b.id === 4)!.status).toBe('available');
    expect(LESSONS.filter((l) => l.band === 4)).toHaveLength(mods.reduce((n, m) => n + m.chapters.length, 0));
    const order = LESSONS.filter((l) => l.module === 'b4-m6').sort((a, b) => a.order - b.order);
    expect(order[0].prerequisites).toEqual(['b4-m5-critical']);
    for (let i = 1; i < order.length; i++) expect(order[i].prerequisites, order[i].id).toEqual([order[i - 1].id]);
  });
  it('each endgame lesson of stage 4 is practised by playing out its own exercise, and every such exercise belongs to one lesson', () => {
    const lessons = LESSONS.filter((l) => l.module === 'b4-m6');
    expect(lessons).toHaveLength(6);
    const seen = new Set<string>();
    for (const l of lessons) {
      const ex = endgameOfTheme(l.practice!.themes[0]);
      expect(ex, `${l.id}: ${l.practice!.themes[0]} names no endgame exercise`).toBeDefined();
      expect(ex!.concept, l.id).toBe(l.concepts[0]);
      expect(CONCEPT_BY_ID[ex!.concept]?.band, l.id).toBe(4);
      expect(ex!.band).toBe(4);
      expect(l.practice!.count, l.id).toBe(startsOf(ex!).length);
      seen.add(ex!.id);
    }
    expect([...seen].sort()).toEqual(ENDGAME_EXERCISES.filter((e) => e.band === 4).map((e) => e.id).sort());
  });
  it('each opening lesson is practised on the line of its own opening study, from the side that chooses the opening', () => {
    const lessons = LESSONS.filter((l) => l.module === 'b2-m4');
    const defences = ['caro-kann', 'french', 'sicilian', 'kings-indian'];
    for (const l of lessons) {
      const theme = l.practice!.themes[0];
      const study = openingOfTheme(theme);
      expect(study, `${l.id}: ${theme} names no opening study`).toBeDefined();
      expect(study!.kind).toBe('opening');
      // a passed run of the line is recorded against the study's first concept, which must be the lesson's own
      expect(study!.concepts[0], l.id).toBe(l.concepts[0]);
      expect(study!.mainSide ?? 'w', study!.id).toBe(defences.includes(study!.id) ? 'b' : 'w');
      expect(study!.moves.length, study!.id).toBeGreaterThanOrEqual(12);
      expect(study!.mistakes?.length ?? 0, `${study!.id}: at least one typical mistake`).toBeGreaterThan(0);
      expect(themeLabel(theme)).toContain(study!.name);
    }
    expect(new Set(lessons.map((l) => l.practice!.themes[0])).size).toBe(9);
    expect(openingOfTheme('fork')).toBeUndefined();
    expect(openingOfTheme('opening-line:no-such-opening')).toBeUndefined();
  });
  it('lessons reference known concepts, prerequisites and related lessons', () => {
    for (const l of LESSONS) {
      for (const c of l.concepts) expect(CONCEPT_BY_ID[c], `${l.id}: unknown concept ${c}`).toBeDefined();
      for (const p of l.prerequisites ?? []) expect(getLesson(p), `${l.id}: unknown prerequisite ${p}`).toBeDefined();
      for (const r of l.related ?? []) expect(getLesson(r), `${l.id}: unknown related lesson ${r}`).toBeDefined();
    }
  });
});

describe('endgame exercises', () => {
  it('every starting position is legal, unfinished, and has the learner’s side, goal and move limit filled in', () => {
    for (const ex of ENDGAME_EXERCISES) {
      expect(CONCEPT_BY_ID[ex.concept], ex.id).toBeDefined();
      const starts = startsOf(ex);
      if (!ex.random) expect(starts.length, ex.id).toBeGreaterThan(0);
      for (const st of starts) {
        expect(validatePosition(st.fen).ok, `${ex.id}: ${st.fen}`).toBe(true);
        expect(new Chess(st.fen).isGameOver(), `${ex.id}: ${st.fen}`).toBe(false);
        expect(['w', 'b']).toContain(st.you);
        expect(st.maxMoves).toBeGreaterThan(0);
        // a position to be won on material must leave room to gain it
        if (st.goal === 'win') expect(st.gain).toBeGreaterThanOrEqual(1);
      }
    }
  });
  it('stage-2 exercises teach from both sides: each has several positions and most include one to hold', () => {
    const b2 = ENDGAME_EXERCISES.filter((e) => e.band === 2);
    expect(b2).toHaveLength(7);
    for (const ex of b2) { expect(ex.starts, `${ex.id}: fixed starts, so that every position has to be solved`).toBeDefined(); expect(startsOf(ex).length, ex.id).toBeGreaterThanOrEqual(2); }
    expect(b2.filter((ex) => startsOf(ex).some((s) => s.goal === 'draw')).length).toBeGreaterThanOrEqual(5);
    expect(b2.reduce((n, ex) => n + startsOf(ex).length, 0)).toBe(21);
  });
  it('stage-3 exercises: eight of them, thirty-three positions, and the drawing methods are practised from the defender’s side', () => {
    const b3 = ENDGAME_EXERCISES.filter((e) => e.band === 3);
    expect(b3).toHaveLength(8);
    for (const ex of b3) { expect(ex.starts, `${ex.id}: fixed starts, so that every position has to be solved`).toBeDefined(); expect(startsOf(ex).length, ex.id).toBeGreaterThanOrEqual(2); }
    expect(b3.reduce((n, ex) => n + startsOf(ex).length, 0)).toBe(33);
    for (const id of ['philidor', 'opposite-bishops', 'knight-bishop', 'pawn-races', 'triangulation', 'lucena']) expect(startsOf(b3.find((e) => e.id === id)!).some((s) => s.goal === 'draw'), id).toBe(true);
    // no position is shared with an earlier stage
    const earlier = new Set(ENDGAME_EXERCISES.filter((e) => e.band !== 3).flatMap((e) => startsOf(e).map((s) => s.fen)));
    for (const ex of b3) for (const st of startsOf(ex)) expect(earlier.has(st.fen), `${ex.id}: ${st.fen}`).toBe(false);
  });
  it('stage-4 exercises: six of them, twenty-six positions, none shared with an earlier stage, and the holding methods are practised from the defender’s side', () => {
    const b4 = ENDGAME_EXERCISES.filter((e) => e.band === 4);
    expect(b4.map((e) => e.id)).toEqual(['rook-defences', 'bishop-pair', 'knight-routes', 'majorities', 'fortress', 'transitions']);
    for (const ex of b4) { expect(ex.starts, `${ex.id}: fixed starts, so that every position has to be solved`).toBeDefined(); expect(startsOf(ex).length, ex.id).toBeGreaterThanOrEqual(2); }
    expect(b4.reduce((n, ex) => n + startsOf(ex).length, 0)).toBe(26);
    for (const id of ['rook-defences', 'knight-routes', 'majorities', 'fortress', 'transitions']) expect(startsOf(b4.find((e) => e.id === id)!).some((s) => s.goal === 'draw'), id).toBe(true);
    const earlier = new Set(ENDGAME_EXERCISES.filter((e) => e.band !== 4).flatMap((e) => startsOf(e).map((s) => s.fen)));
    for (const ex of b4) for (const st of startsOf(ex)) expect(earlier.has(st.fen), `${ex.id}: ${st.fen}`).toBe(false);
    // every start is a legal position with the learner's side named
    for (const ex of b4) for (const st of startsOf(ex)) expect(['w', 'b']).toContain(st.you);
  });
  it('finds a pawn on a rank counted from its own side', () => {
    expect(pawnOnRank('4K3/4P3/8/8/1k6/8/8/4r3 b - - 0 1', 'w', 7)).toBe(true);
    expect(pawnOnRank('4K3/4P3/8/8/1k6/8/8/4r3 b - - 0 1', 'w', 6)).toBe(false);
    expect(pawnOnRank('4K3/4P3/8/8/1k6/8/8/4r3 b - - 0 1', 'b', 2)).toBe(false);
    expect(pawnOnRank('8/8/8/8/8/1K6/4p3/4k3 w - - 0 1', 'b', 7)).toBe(true);
    expect(pawnOnRank(START_FEN, 'w', 2)).toBe(true);
    expect(pawnOnRank(START_FEN, 'b', 2)).toBe(true);
  });
  it('a win that stops at a pawn rank says what comes after', () => {
    for (const ex of ENDGAME_EXERCISES) for (const st of startsOf(ex)) if (st.pawnTo) { expect(st.goal, ex.id).toBe('win'); expect(st.after, ex.id).toBeTruthy(); expect(st.pawnTo).toBeGreaterThanOrEqual(5); expect(st.pawnTo).toBeLessThanOrEqual(7); }
  });
  it('counts material from the learner’s side', () => {
    expect(materialLead(START_FEN, 'w')).toBe(0);
    expect(materialLead('8/1r3pk1/1P4p1/7p/7P/6P1/1R3PK1/8 w - - 0 1', 'w')).toBe(1);
    expect(materialLead('8/1r3pk1/1P4p1/7p/7P/6P1/1R3PK1/8 w - - 0 1', 'b')).toBe(-1);
    expect(materialLead('7k/8/6K1/7P/8/8/8/3B4 w - - 0 1', 'w')).toBe(4);
    expect(ENDGAME_RULES.WIN_SLIP).toBeLessThan(ENDGAME_RULES.START_WIN);
    expect(ENDGAME_RULES.DRAW_SLIP).toBeLessThan(ENDGAME_RULES.START_DRAW);
  });
  it('tracks each fixed position separately, and the older exercises as one item', () => {
    const kp = ENDGAME_EXERCISES.find((e) => e.id === 'kp-technique')!;
    const kqk = ENDGAME_EXERCISES.find((e) => e.id === 'kqk')!;
    expect(endgameItemId(kp, 2)).toBe('end-kp-technique#2');
    expect(endgameItemId(kqk, 0)).toBe('end-kqk');
    expect(isEndgameItem('end-kp-technique#2', 'kp-technique')).toBe(true);
    expect(isEndgameItem('end-kp-win', 'kp')).toBe(false);
    expect(isEndgameItem('end-kp-technique#2', 'kp-win')).toBe(false);
    const ev = [{ itemId: 'end-kp-technique#0', ok: true }, { itemId: 'end-kp-technique#0', ok: true }, { itemId: 'end-kp-technique#1', ok: false }, { itemId: 'end-kp-technique#3', ok: true }];
    expect(endgameSolved(kp, ev)).toEqual({ solved: 2, of: 4 });
    expect(endgameSolved(kqk, [{ itemId: 'end-kqk', ok: true }])).toEqual({ solved: 1, of: 1 });
    expect(endgameSolved(kqk, [])).toEqual({ solved: 0, of: 1 });
  });
});

describe('every lesson is complete and legal', () => {
  for (const lesson of LESSONS) {
    it(lesson.id, () => {
      const comp = compileLesson(lesson);
      expect(comp.errors).toEqual([]);
      const kinds = lesson.steps.map((s) => s.kind);
      // no placeholder lessons: explanation, interaction and a closing review are all required
      expect(kinds.some((k) => k === 'explain' || k === 'observe' || k === 'demo' || k === 'sequence')).toBe(true);
      expect(kinds.filter((k) => ['move', 'squares', 'choice', 'candidates', 'calc', 'play', 'reason'].includes(k)).length).toBeGreaterThanOrEqual(4);
      expect(kinds).toContain('review');
      expect(lesson.objectives.length).toBeGreaterThanOrEqual(3);
      expect(lesson.misconceptions?.length ?? 0).toBeGreaterThan(0);
      expect(lesson.takeaways?.length ?? 0).toBeGreaterThan(0);
      for (const cs of comp.steps) {
        expect(validatePosition(cs.fen).ok, `${lesson.id}: illegal position ${cs.fen}`).toBe(true);
        const step = cs.step;
        if (step.kind === 'move') {
          expect(step.hints.length, `${lesson.id} "${step.title}": progressive hints`).toBeGreaterThanOrEqual(3);
          expect(step.accept.length).toBeGreaterThan(0);
          for (const a of step.accept) expect(tryMove(new Chess(cs.fen), a.san), `${lesson.id}: ${a.san}`).not.toBeNull();
        }
        const beats = 'beats' in step && Array.isArray(step.beats) ? step.beats : [];
        for (const beat of beats) expect(resolveAnnotations(beat.ann, cs.fen).errors, `${lesson.id}: annotation ${beat.ann?.join(' ')}`).toEqual([]);
      }
    });
  }
});

describe('engine validation report', () => {
  /** lessons that make no claim an engine could check: every board is a named opening position reached by a move list, and the questions are about names and move orders */
  const NAMES_ONLY = new Set(['b6-m3-repertoire']);
  const report = validation as { engine: string | null; depth: number | null; lessons: Record<string, { errors: number; warnings: number; checks: number }>; other: Record<string, { errors: number; warnings: number; checks: number }> };
  it('was produced with the engine, not rules only', () => {
    expect(report.engine).toMatch(/Stockfish/);
    expect(report.depth).toBeGreaterThanOrEqual(12);
  });
  it('covers every lesson with zero errors', () => {
    for (const l of LESSONS) {
      const r = report.lessons[l.id];
      expect(r, `${l.id} is missing from validation.json: run npm run validate:content`).toBeDefined();
      expect(r.errors, `${l.id} has validation errors`).toBe(0);
      if (!NAMES_ONLY.has(l.id)) expect(r.checks, l.id).toBeGreaterThan(0);
    }
  });
  it('a lesson with no engine check is one about opening names only, and the opening list has checked its lines instead', () => {
    const lines = (openingsChecked as { lessonLines: Record<string, { followed: number; plies: number; lessons: string[] }> }).lessonLines;
    for (const id of NAMES_ONLY) {
      const l = LESSONS.find((x) => x.id === id)!;
      expect(report.lessons[id].checks, id).toBe(0);
      // every position is a move list, and no step asks the engine to rate a move
      for (const s of l.steps) {
        if ('fen' in s && s.fen) expect(s.fen.includes('/'), `${id}: ${s.fen.slice(0, 30)}`).toBe(false);
        if (s.kind === 'move') expect(s.check, `${id}: ${s.id}`).toBe('none');
        expect(['calc', 'play', 'candidates'], `${id}: ${s.id}`).not.toContain(s.kind);
      }
      // and each of those move lists was compared with the public opening list, move for move
      const mine = Object.entries(lines).filter(([, v]) => v.lessons.includes(id));
      expect(mine.length, id).toBeGreaterThanOrEqual(10);
      for (const [line, v] of mine) expect(v.followed, `${id}: ${line}`).toBe(v.plies);
    }
  });
  it('covers every endgame exercise with zero errors', () => {
    for (const ex of ENDGAME_EXERCISES) {
      const r = report.other[`endgame:${ex.id}`];
      expect(r, `endgame:${ex.id} is missing from validation.json: run npm run validate:content`).toBeDefined();
      expect(r.errors, `endgame:${ex.id} has validation errors`).toBe(0);
      if (ex.band && ex.band >= 2) expect(r.checks, ex.id).toBe(2 * startsOf(ex).length); // the starting evaluation and the play-out of every position
    }
  });
});

describe('practice bank', () => {
  it('has a usable number of positions', () => {
    expect(PUZZLES.length).toBeGreaterThan(1000);
    expect(QUIET.length).toBeGreaterThan(500);
  });
  it('every puzzle is a legal position with a legal solution line', () => {
    for (const p of PUZZLES) {
      expect(validatePosition(p.fen).ok, p.id).toBe(true);
      expect(playLine(p.fen, p.solution).ok, `${p.id}: ${p.solution.join(' ')}`).toBe(true);
      expect(p.themes.length).toBeGreaterThan(0);
    }
  });
  it('every mate-in-1 puzzle really is mate', () => {
    for (const p of PUZZLES.filter((x) => x.themes.includes('mate-in-1'))) {
      const c = new Chess(p.fen);
      tryMove(c, p.solution[0]);
      expect(c.isCheckmate(), p.id).toBe(true);
    }
  });
  it('every quiet position lists only legal moves', () => {
    for (const q of QUIET) for (const m of q.good) expect(tryMove(new Chess(q.fen), m), `${q.id}: ${m}`).not.toBeNull();
  });
  it('every positional position is legal and its answer is a quiet move: no capture, no check', () => {
    expect(POSITIONAL.length).toBeGreaterThan(100);
    for (const p of POSITIONAL) {
      expect(p.kind, p.id).toBe('positional');
      expect(validatePosition(p.fen).ok, p.id).toBe(true);
      expect(p.solution, p.id).toHaveLength(1);
      const c = new Chess(p.fen);
      const m = tryMove(c, p.solution[0]);
      expect(m, `${p.id}: ${p.solution[0]}`).not.toBeNull();
      expect(m!.captured, `${p.id} captures`).toBeUndefined();
      expect(c.inCheck(), `${p.id} gives check`).toBe(false);
      expect(p.themes.length, p.id).toBeGreaterThan(0);
      for (const t of p.themes) expect(POSITIONAL_THEMES.includes(t), `${p.id}: ${t}`).toBe(true);
    }
  });
  it('positional positions have their own ids and are credited to a positional concept', () => {
    const ids = new Set(PUZZLES.map((p) => p.id));
    for (const p of POSITIONAL) {
      expect(ids.has(p.id), p.id).toBe(false);
      ids.add(p.id);
      expect(CONCEPT_BY_ID[conceptOf(p)], `${p.id}: ${conceptOf(p)}`).toBeDefined();
    }
  });
  it('a positional theme is offered as a drill only when it has at least eight positions', () => {
    for (const t of POSITIONAL_DRILL_THEMES) {
      const n = [...POSITIONAL, ...PUZZLES].filter((p) => p.themes.includes(t)).length;
      expect(n, t).toBeGreaterThanOrEqual(8);
    }
  });
});

describe('decision drills of the planning module', () => {
  it('every "trade or keep?" position offers a legal equal exchange and a legal alternative, and its verdict matches its scores', () => {
    expect(TRADES.length).toBeGreaterThanOrEqual(100);
    const ids = new Set<string>();
    for (const t of TRADES) {
      expect(ids.has(t.id), t.id).toBe(false); ids.add(t.id);
      expect(validatePosition(t.fen).ok, t.id).toBe(true);
      const c = new Chess(t.fen);
      expect(c.inCheck(), `${t.id} starts in check`).toBe(false);
      const m = tryMove(c, t.trade);
      expect(m?.captured, `${t.id}: the exchange must be a capture`).toBeDefined();
      expect(PIECE_VALUE[m!.piece] === PIECE_VALUE[m!.captured!] && m!.piece !== 'p', `${t.id}: ${m!.san} is not an equal exchange of pieces`).toBe(true);
      expect(c.moves({ verbose: true }).some((r) => r.to === m!.to && r.captured), `${t.id}: no recapture`).toBe(true);
      expect(t.keep, t.id).not.toBe(t.trade);
      expect(playLine(t.fen, uciLineToSan(t.fen, t.lineTrade)).ok && uciLineToSan(t.fen, t.lineTrade).length === t.lineTrade.length, `${t.id}: exchange line`).toBe(true);
      expect(uciLineToSan(t.fen, t.lineKeep).length, `${t.id}: other line`).toBe(t.lineKeep.length);
      expect(t.lineTrade[0], t.id).toBe(t.trade);
      expect(t.lineKeep[0], t.id).toBe(t.keep);
      // the margin is large enough to be a decision and small enough not to be a blunder
      const margin = t.verdict === 'trade' ? t.scoreTrade - t.scoreKeep : t.scoreKeep - t.scoreTrade;
      expect(margin, `${t.id}: margin`).toBeGreaterThanOrEqual(70);
      expect(margin, `${t.id}: margin`).toBeLessThanOrEqual(350);
      const mat = material(new Chess(t.fen));
      expect(t.diff, `${t.id}: material`).toBe((t.fen.split(' ')[1] === 'w' ? mat.diff : -mat.diff) + 0);
    }
  });
  it('a set of trade positions mixes both answers, and the uneven set really is uneven', () => {
    let seed = 7; const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const set = pickTrades({ n: 8, rand });
    expect(set).toHaveLength(8);
    expect(set.filter((t) => t.verdict === 'trade').length, 'exchanges in a set of eight').toBeGreaterThanOrEqual(3);
    expect(set.filter((t) => t.verdict === 'keep').length, 'refusals in a set of eight').toBeGreaterThanOrEqual(3);
    const uneven = pickTrades({ n: 8, uneven: true, rand });
    expect(uneven.length).toBeGreaterThanOrEqual(6);
    for (const t of uneven) expect(Math.abs(t.diff), t.id).toBeGreaterThanOrEqual(UNEVEN_MATERIAL);
    expect(uneven.some((t) => t.verdict === 'trade') && uneven.some((t) => t.verdict === 'keep'), 'both answers when material is uneven').toBe(true);
  });
  it('every "is this pawn move safe?" position proposes a quiet pawn move, and an unsafe one has a reason that can be read off the board', () => {
    expect(PAWN_MOVES.length).toBeGreaterThanOrEqual(100);
    const ids = new Set<string>();
    for (const p of PAWN_MOVES) {
      expect(ids.has(p.id), p.id).toBe(false); ids.add(p.id);
      expect(validatePosition(p.fen).ok, p.id).toBe(true);
      const c = new Chess(p.fen);
      const m = tryMove(c, p.move);
      expect(m?.piece, `${p.id}: ${p.move}`).toBe('p');
      expect(m!.captured, `${p.id} captures`).toBeUndefined();
      expect(pawnMoveView(p.fen, p.move), p.id).not.toBeNull();
      expect(tryMove(new Chess(p.fen), p.best), `${p.id}: best move`).not.toBeNull();
      if (p.safe) expect(p.loss, `${p.id}: a safe move is close to the best`).toBeLessThanOrEqual(30);
      else {
        expect(p.loss, `${p.id}: an unsafe move loses clearly`).toBeGreaterThanOrEqual(150);
        expect(p.best, p.id).not.toBe(p.move);
        expect(uciLineToSan(c.fen(), p.refutation).length, `${p.id}: refutation`).toBe(p.refutation.length);
        expect(pawnMoveReason(p.fen, p.move, p.refutation)?.cls, `${p.id}: reason`).toBe(p.cost);
      }
    }
    const safe = PAWN_MOVES.filter((p) => p.safe).length;
    expect(Math.abs(safe * 2 - PAWN_MOVES.length), 'safe and unsafe are balanced').toBeLessThanOrEqual(PAWN_MOVES.length * 0.1);
  });
  it('a set of pawn-move positions has both answers', () => {
    const set = pickPawnMoves({ n: 8 });
    expect(set).toHaveLength(8);
    expect(set.filter((p) => p.safe)).toHaveLength(4);
  });
});

describe('openings and model games', () => {
  it('opening lines and their punished mistakes are legal from the starting position', () => {
    expect(OPENINGS.length).toBeGreaterThan(0);
    for (const o of OPENINGS) {
      expect(playLine(START_FEN, o.moves.map((m) => m.san)).ok, o.id).toBe(true);
      for (const m of o.moves) expect(m.why.trim().length, `${o.id} ${m.san}: every move has a reason`).toBeGreaterThan(3);
      for (const mk of o.mistakes ?? []) expect(playLine(START_FEN, mk.line).ok, `${o.id}: ${mk.title}`).toBe(true);
    }
  });
  it('model games are legal, annotated, and end as recorded', () => {
    expect(MODEL_GAMES.length).toBeGreaterThan(0);
    for (const g of MODEL_GAMES) {
      const r = playLine(START_FEN, g.moves);
      expect(r.ok, g.id).toBe(true);
      expect(g.notes.length).toBeGreaterThan(3);
      const end = new Chess(r.fens[r.fens.length - 1]);
      if (end.isCheckmate()) expect(g.result).toBe(end.turn() === 'b' ? '1-0' : '0-1');
    }
  });
});

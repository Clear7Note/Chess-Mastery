import { describe, expect, it } from 'vitest';
import { Chess, START_FEN, playLine, tryMove, validatePosition } from '../../src/chess/core';
import { BANDS, CONCEPT_BY_ID, LESSONS, MODULES, getLesson } from '../../src/content';
import { compileLesson } from '../../src/content/compile';
import { resolveAnnotations } from '../../src/board/annotations';
import { PUZZLES, QUIET } from '../../src/content/practice';
import { OPENINGS } from '../../src/content/openings';
import { MODEL_GAMES } from '../../src/content/modelGames';
import validation from '../../src/content/data/validation.json';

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
    expect(BANDS.find((b) => b.id === 2)!.status).toBe('partial');
  });
  it('lessons reference known concepts, prerequisites and related lessons', () => {
    for (const l of LESSONS) {
      for (const c of l.concepts) expect(CONCEPT_BY_ID[c], `${l.id}: unknown concept ${c}`).toBeDefined();
      for (const p of l.prerequisites ?? []) expect(getLesson(p), `${l.id}: unknown prerequisite ${p}`).toBeDefined();
      for (const r of l.related ?? []) expect(getLesson(r), `${l.id}: unknown related lesson ${r}`).toBeDefined();
    }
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
  const report = validation as { engine: string | null; depth: number | null; lessons: Record<string, { errors: number; warnings: number; checks: number }> };
  it('was produced with the engine, not rules only', () => {
    expect(report.engine).toMatch(/Stockfish/);
    expect(report.depth).toBeGreaterThanOrEqual(12);
  });
  it('covers every lesson with zero errors', () => {
    for (const l of LESSONS) {
      const r = report.lessons[l.id];
      expect(r, `${l.id} is missing from validation.json: run npm run validate:content`).toBeDefined();
      expect(r.errors, `${l.id} has validation errors`).toBe(0);
      expect(r.checks).toBeGreaterThan(0);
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

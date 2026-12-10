/**
 * The Lichess openings list (tests/fixtures/openings, public domain) as a lookup: which positions lie on a named
 * opening line, and what the deepest named position along a sequence of moves is called.
 * Used by scripts/check-openings.ts and by tests/unit/openings-reference.test.ts.
 */
import { readFileSync } from 'node:fs';
import { Chess } from '../src/chess/core';

export interface RefName { eco: string; name: string; pgn: string; plies: number }
export interface Reference { /** every position that occurs on a named line, the starting position included */ onLine: Set<string>; /** positions at the end of a named line */ named: Map<string, RefName>; lines: number }

/** board, side to move and castling rights: enough to tell opening positions apart, and independent of how en passant squares are written */
export const posKey = (fen: string) => fen.split(' ').slice(0, 3).join(' ');
export const sanList = (pgn: string) => pgn.replace(/\d+\.(\.\.)?/g, ' ').split(/\s+/).filter((t) => t && t !== '*');

let cache: Reference | null = null;
export function loadReference(): Reference {
  if (cache) return cache;
  const onLine = new Set<string>(); const named = new Map<string, RefName>(); let lines = 0;
  onLine.add(posKey(new Chess().fen()));
  for (const f of ['a', 'b', 'c', 'd', 'e']) {
    const rows = readFileSync(new URL(`../tests/fixtures/openings/${f}.tsv`, import.meta.url), 'utf8').split('\n').slice(1).filter(Boolean);
    for (const row of rows) {
      const [eco, name, pgn] = row.split('\t');
      const c = new Chess(); const moves = sanList(pgn);
      for (const m of moves) { c.move(m); onLine.add(posKey(c.fen())); }
      const k = posKey(c.fen()); const old = named.get(k);
      // a position reached by two named move orders keeps the name of the longer one
      if (!old || old.plies < moves.length) named.set(k, { eco, name, pgn, plies: moves.length });
      lines++;
    }
  }
  return (cache = { onLine, named, lines });
}

export interface Walk {
  /** half-moves played */ total: number;
  /** how many half-moves from the start the reference follows without a break: after each of them the position lies on a named line */ onLineUntil: number;
  /** the last half-move after which the position lies on a named line, counting positions reached again by another move order */ lastKnown: number;
  /** the deepest position along the way that ends a named line */ deepest: (RefName & { atPly: number }) | null;
  /** every named position passed, in order */ passed: (RefName & { atPly: number })[];
  fen: string;
}
/** plays moves from the starting position and reports how far the reference follows them */
export function walk(moves: string[]): Walk {
  const ref = loadReference(); const c = new Chess();
  let onLineUntil = 0; let lastKnown = 0; const passed: Walk['passed'] = []; let still = true;
  moves.forEach((m, i) => {
    c.move(m); const k = posKey(c.fen()); const known = ref.onLine.has(k);
    if (still && known) onLineUntil = i + 1; else still = false;
    if (known) lastKnown = i + 1;
    const n = ref.named.get(k); if (n) passed.push({ ...n, atPly: i + 1 });
  });
  return { total: moves.length, onLineUntil, lastKnown, deepest: passed[passed.length - 1] ?? null, passed, fen: c.fen() };
}
/** the name of a position, when it ends a named line, and whether it lies on one */
export function locate(fen: string): { onLine: boolean; name: RefName | null } {
  const ref = loadReference(); const k = posKey(fen);
  return { onLine: ref.onLine.has(k), name: ref.named.get(k) ?? null };
}

/** what the check records for one line: its length, how far the reference follows it, and the deepest named position on it */
export interface Checked { plies: number; followed: number; lastKnown: number; eco: string; name: string; namedAt: number }
export function checked(moves: string[]): Checked {
  const w = walk(moves);
  return { plies: w.total, followed: w.onLineUntil, lastKnown: w.lastKnown, eco: w.deepest?.eco ?? '', name: w.deepest?.name ?? '', namedAt: w.deepest?.atPly ?? 0 };
}
export const isMoveOrder = (spec: string) => /^\d+\./.test(spec.trim());

interface StudyLike { id: string; firstMoves: string; moves: { san: string }[]; mistakes?: { title: string; line: string }[] }
interface LessonLike { id: string; steps: unknown[] }
export interface Report {
  academy: Record<string, { firstMoves: Checked; line: Checked; mistakes: Record<string, Checked> }>;
  /** every position that a lesson gives as a move order from move one */
  lessonLines: Record<string, Checked & { lessons: string[] }>;
}
/** the whole comparison: every Opening Academy line and every lesson position written as a move order */
export function report(studies: StudyLike[], lessons: LessonLike[]): Report {
  const academy: Report['academy'] = {};
  for (const o of studies) academy[o.id] = {
    firstMoves: checked(sanList(o.firstMoves)), line: checked(o.moves.map((m) => m.san)),
    mistakes: Object.fromEntries((o.mistakes ?? []).map((m) => [m.title, checked(sanList(m.line))])),
  };
  const lessonLines: Report['lessonLines'] = {};
  for (const l of lessons) for (const s of l.steps as { fen?: string }[]) {
    if (!s.fen || !isMoveOrder(s.fen)) continue;
    const e = (lessonLines[s.fen] ??= { ...checked(sanList(s.fen)), lessons: [] });
    if (!e.lessons.includes(l.id)) e.lessons.push(l.id);
  }
  return { academy, lessonLines };
}

/**
 * Lessons give a position either as a diagram (FEN) or, for book positions, as its move order from move one.
 * The practice builders list what the lessons show so that the practice bank never repeats it; these helpers
 * make sure the positions written as move orders are on that list too.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { Chess, tryChess } from '../src/chess/core';

const key = (fen: string) => fen.split(' ').slice(0, 4).join(' ');
const isMoveOrder = (spec: string) => /^\d+\./.test(spec.trim());
const sans = (spec: string) => spec.replace(/\d+\.(\.\.)?/g, ' ').split(/\s+/).filter(Boolean);

/** the board a step starts from, whichever way the lesson wrote it; null when it cannot be read */
export function stepStart(spec: string): Chess | null {
  if (!isMoveOrder(spec)) return tryChess(spec);
  const c = new Chess();
  try { for (const m of sans(spec)) c.move(m); } catch { return null; }
  return c;
}

/** every position (first four FEN fields) that a lesson file gives as a move order from move one */
export function moveOrderPositions(dir: URL): string[] {
  const out = new Set<string>();
  for (const f of readdirSync(dir)) for (const m of readFileSync(new URL(f, dir), 'utf8').matchAll(/fen: '(\d+\.[^']+)'/g)) {
    const c = stepStart(m[1]); if (c) out.add(key(c.fen()));
  }
  return [...out];
}

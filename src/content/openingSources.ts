/**
 * What the openings check found for each Opening Academy line: how far the Lichess openings list (public domain,
 * 3,865 named lines) follows it, and what the list calls it. The data file is written by
 * `npm run check:openings -- --write` and compared with the content again by tests/unit/openings-reference.test.ts.
 */
import data from './data/opening-sources.json';

export interface OpeningSource { /** half-moves in the line */ plies: number; /** the last half-move after which the position is in the list */ lastKnown: number; eco: string; name: string }
export const OPENING_SOURCES = data as Record<string, OpeningSource>;

const moveOf = (ply: number) => `${ply % 2 ? 'White' : 'Black'}’s move ${Math.ceil(ply / 2)}`;

/** one sentence for the page: what was compared, and how far the comparison reaches */
export function openingSourceNote(id: string): string {
  const s = OPENING_SOURCES[id];
  if (!s || !s.name) return 'The moves of this line have not been compared with an openings list.';
  const called = `which calls it “${s.name}” (code ${s.eco})`;
  return s.lastKnown >= s.plies
    ? `Every move of this line was found in the Lichess openings list, ${called}.`
    : `The moves were compared with the Lichess openings list, ${called}. The list follows the line to ${moveOf(s.lastKnown)}; the moves after that are not in it.`;
}

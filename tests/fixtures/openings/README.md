# Openings reference

`a.tsv` to `e.tsv` are the Lichess openings list (https://github.com/lichess-org/chess-openings), copied unchanged
on 2026-12-10: 3,865 named opening lines, each with its ECO code, its name and its moves.

Licence: the list is dedicated to the public domain (CC0 1.0), as its README states.

Use: `scripts/openings-reference.ts` reads these files, and `tests/unit/openings-reference.test.ts` checks the
Opening Academy lines and the opening positions used in lessons against them. To update, replace the five files
with newer copies and run `npm test`.

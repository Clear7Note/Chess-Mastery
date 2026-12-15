# Chess Mastery: instructions for an AI working in this repository

Read this file first. It is short on purpose. The long version, with the history, the reasons and step-by-step recipes, is [docs/HANDOVER.md](docs/HANDOVER.md). Read that before your first change.

## What this is

An interactive chess course for one learner in one browser, taking a player from 1000 to 2400+ in seven rating stages. The aim in the owner's words: teach the player how to think, not only what to play. All seven stages are written: 182 lessons, more than a hundred practice themes, an endgame trainer with 29 exercises, an opening trainer, games against the engine, game import and review, a progress model built on evidence, and an optional AI coach.

Stack: Vite + React + TypeScript single-page app (hash routes), zustand store saved in `localStorage`, chess.js for rules, Stockfish (lite WebAssembly build) in a Web Worker, and a small Express server that exists to keep the Claude API key out of the browser and to fetch a learner's games.

## Commands

```bash
npm install
npm run dev                 # web on :5173, API on :8787
npm run typecheck           # tsc --noEmit
npm test                    # unit tests (vitest), under a minute
npm run validate:content    # replays every lesson and checks every claim with Stockfish; about 23 minutes on four cores; rewrites src/content/data/validation.json
npm run -s validate:content -- --lesson b1-m3-forks   # one lesson, seconds
npm run check:openings      # opening lines against the Lichess openings list; add -- --write after adding a line
npm run check:opponents     # plays the Play and Learn opponents against each other; run it after changing src/features/play/personas.ts
npm run build && npm run test:e2e -- --trace off      # browser tests on the production build, about ten minutes
E2E_ONLY="step back|stage check" npm run test:e2e     # only the browser tests whose name contains one of the parts
```

`node scripts/gen-lesson-index.mjs` regenerates `src/content/lessons/index.ts`. It runs by itself before `dev`, `build`, `test` and `validate:content`.

## Rules that are not negotiable

1. **Never state a chess fact from memory.** Every move is checked with chess.js and every judgement ("best", "loses a piece", "level") with Stockfish before it is written. The validator and the unit tests enforce this; do not weaken either to make something pass. If the engine does not support a well-known judgement, follow the engine and say so in the text.
2. **Label what things are.** Lessons are written by AI and checked by machine, not reviewed by a titled player. A composed position is called "a constructed position". A position from engine self-play is called that. Engine numbers are quoted with their depth. Ratings given by rule say "given by rule, not measured". Invented data (an opponent's record, example counts) is called invented where it appears. Advice about time, preparation or routine is called a rule of thumb. Endgame results are the engine's, not a tablebase's. Partial features are called partial in `docs/STATUS.md`.
3. **Game scores and opening lines come from sources, not memory.** A published game is entered in `tests/fixtures/games/published.json` exactly as its source prints it, with the source named. A book position is written as a move list from move one (never as a bare FEN), so that `check:openings` can compare it with the openings list.
4. **Do not fabricate integrations.** No canned AI answers, no fake imports. Without credentials the coach says it is not configured. Anything not tested against the live service is labelled as not tested live.
5. **Secrets and personal details stay out of the repository.** It is public. `.env` is ignored; keep it that way. Do not put the owner's name, email or account details in code, tests, documents or commit messages. API credentials stay on the server side.
6. **Do not break what works.** Run the unit tests after every change and the affected browser tests before every commit. A change to a lesson needs that lesson re-validated; a change to shared content code needs the full validation.
7. **Ask the owner before merging to `main`**, unless they have already said to. Work on a branch, push it, then ask. Do not open a pull request unless asked.

## Where things are

| Path | What it holds |
|---|---|
| `src/content/lessons/*.ts` | one file per lesson (`b<stage>-m<module>-<name>.ts`) |
| `src/content/bands.ts`, `concepts.ts` | the seven stages, their modules and chapters; the ideas mastery is tracked by |
| `src/content/practice.ts`, `src/content/data/*.json` | the practice bank: types, pickers, drill labels; the stored positions |
| `src/features/practice/PracticePage.tsx` | how a drill session is built from the bank (`buildSession`) and the practice page |
| `src/features/lesson/` | lesson player and one view per step kind |
| `src/learning/` | learner store, mastery model, recommendations, leanings |
| `src/ui/Replay.tsx` | the step-back bar every board uses once moves have been made on it |
| `src/ui/ErrorBoundary.tsx`, `src/App.tsx` | the recovery panel around every page; routes, page titles, scroll to top on a new page |
| `src/learning/backup.ts` | reading a backup file before an import, and the rule for the backup reminder |
| `src/features/play/personas.ts` | the eight opponents of Play and Learn and how one chooses a move |
| `src/content/courseGames.ts` | the published games the lessons teach from, as listed on the Model Games page |
| `scripts/validate-content.ts` | the engine validator |
| `scripts/add-*-practice.ts`, `scripts/authoring/` | builders that mine and verify practice positions; authoring tools |
| `server/` | Express: coach endpoints, game import, static files |
| `tests/unit`, `tests/e2e/run.ts` | vitest unit tests; one playwright-core script with every browser test |
| `docs/` | STATUS (what is finished, partial, not built, with evidence), CONTENT-GUIDE (lesson format), ARCHITECTURE, AI-COACH, HANDOVER |

## Before you say something is done

- `npm run typecheck` and `npm test` pass.
- Lessons you touched pass `validate:content -- --lesson <id>` with 0 errors and 0 warnings; after shared content changes the full run passes and `validation.json` is committed.
- Browser tests for the screens you touched pass on a fresh `npm run build`. Look at a screenshot on a desktop and a phone size for anything visual; pages must not scroll sideways on a 390-pixel screen.
- `README.md` and `docs/STATUS.md` carry the real numbers from the runs you made, and say plainly which runs you did not make.

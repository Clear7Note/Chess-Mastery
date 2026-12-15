# Handover

This document is for whoever continues the work on Chess Mastery, a person or an AI assistant starting with no memory of how it was built. It says what exists, why it is the way it is, how the work has been done, and what is still open. It is written to be read once from top to bottom, and then used as a reference.

The short rule sheet is [CLAUDE.md](../CLAUDE.md) in the repository root. The other documents each have one job:

| Document | Its job |
|---|---|
| [README.md](../README.md) | what the app is, how to run and test it |
| [docs/STATUS.md](STATUS.md) | the honest ledger: what is finished, partial, not built, the known limits, and the test runs behind every number |
| [docs/CONTENT-GUIDE.md](CONTENT-GUIDE.md) | the lesson format, the authoring tools, what the validator checks, how each practice set is built |
| [docs/ARCHITECTURE.md](ARCHITECTURE.md) | the layers of the code and the design decisions |
| [docs/AI-COACH.md](AI-COACH.md) | the coach: set-up, cost, how it is kept honest |
| [docs/LICENSES.md](LICENSES.md) | third-party licences (Stockfish is GPL; the openings list is CC0) |

Contents: [1. The brief](#1-the-brief) · [2. State at handover](#2-state-at-handover) · [3. Running, testing, and how long things take](#3-running-testing-and-how-long-things-take) · [4. How the work is done](#4-how-the-work-is-done) · [5. The code, layer by layer](#5-the-code-layer-by-layer) · [6. The content system](#6-the-content-system) · [7. The practice bank and the drills](#7-the-practice-bank-and-the-drills) · [8. The learner model](#8-the-learner-model) · [9. Interface conventions](#9-interface-conventions) · [10. Tests](#10-tests) · [11. Recipes](#11-recipes) · [12. Traps that have already cost time](#12-traps-that-have-already-cost-time) · [13. Open items and what to do next](#13-open-items-and-what-to-do-next) · [14. History](#14-history) · [15. Glossary](#15-glossary)

---

## 1. The brief

The owner asked for "Chess Mastery — The Intuitive Chess Academy": a production-quality interactive chess learning application that takes a player from a rating of 1000 to 2400 and beyond, in rating stages, and that teaches **how to think, not just what to play**. The specification had 36 sections. The parts that shaped the design most:

- **Seven rating stages** ("bands" in the code): 1000–1200, 1200–1400, 1400–1600, 1600–1800, 1800–2000, 2000–2200, 2200–2400+. Each has modules, each module has chapters, and a chapter is one lesson.
- **Lessons are interactive, on a live board**, with synchronized annotations (arrows, highlighted squares), exercises that accept every sound move, graded hints, and feedback that explains why a move works or fails.
- **Mastery is evidence, not completion.** Finishing a lesson proves nothing. A concept counts as mastered when fresh positions are solved unaided, at the first attempt, on different days.
- **Practice, openings, middlegame, endgames, play against an engine, analysis of the learner's own games, a notebook, progress analytics, an AI coach.**
- **Honesty requirements, stated in the brief itself:** keep API credentials on the server; do not fabricate AI responses or present simulated integrations as working; actually build the application, do not answer with a plan.

Standing wishes the owner added during the work, which still apply:

- Everything should make the app "useful to a great degree". Depth and correctness matter more than surface.
- The owner dislikes unexplained caveats. If something is partial, either finish it or say exactly what is missing, why, and what would fix it.
- After a correct answer the learner must be able to go back and look at every move again (see section 9, the replay bar).
- Improvements are welcome, but nothing that works may be broken by them.

## 2. State at handover

**All seven stages are written and merged.** At the time of writing `main` holds the whole course.

| | |
|---|---|
| Lessons | 182 (28 + 40 + 40 + 37 + 17 + 9 + 11 across the seven stages) |
| Engine checks in a full validation | 3,310 at depth 14 or deeper, 0 errors, 0 warnings |
| Other validated content | 45 sets: 12 opening studies, 3 model games, the starting assessment, 29 endgame exercises |
| Practice bank | about 13,500 stored positions and decisions in `practice.generated.json`, plus ten smaller files for the later stages; more than a hundred themes |
| Stage checks | one per stage from the second on (stage 1 uses the mixed assessment) |
| Unit tests | 752 in 40 files |
| Browser tests | 142 in one script, desktop and phone sizes |
| Published games used | entered in `tests/fixtures/games/published.json`, each with its source |
| Opening lines | 12 Opening Academy studies and 272 lesson lines compared with 3,865 named lines of the Lichess openings list |

The exact, current numbers and the runs they come from are at the end of [STATUS.md](STATUS.md) under "Evidence". Treat that table as the source of truth and update it whenever a number changes.

**What has never been done, and is labelled so in the app and in STATUS:**

- No titled player or coach has reviewed any lesson. Everything is written by an AI model and checked by machine.
- The AI coach has never been called against the live Claude API from this project: no API key was available in the environment the work was done in. The code path is complete and is tested with a scripted stand-in client. It needs one live test by the owner (see section 13).
- The game import (Lichess and Chess.com usernames) has never fetched from the real sites, for the same kind of reason: those hosts were blocked in the build environment. It is tested against a local stand-in that serves the same formats.
- The Lichess puzzle importer has been run on sample rows only, never on the full database file.
- No learner has used the stage checks; no pass mark was measured on players. Ratings attached to mined positions are "given by rule, not measured".

**Branches.** `main` is the released state. Feature work has been done on branches named for the stage (`band-6-analysis`, `band-7-mastery`) and merged by fast-forward after the owner approved. The branch `band-7-mastery` contains nothing that `main` lacks once its last merge is done; check with `git log main..origin/band-7-mastery` before relying on that. The two later branches, `step-back-and-handover` and `improvements`, were merged the same way; the owner gave standing approval for the improvements to be merged once all their tests passed. That approval covered that piece of work only: ask again for anything new.

## 3. Running, testing, and how long things take

Node 20.12 or newer; built and tested on Node 22. Four CPU cores were available where the timings below were measured.

| Command | What it does | Time |
|---|---|---|
| `npm run dev` | Vite on :5173 and the API on :8787 | |
| `npm run build` | type-check, then the production bundle into `dist/` | seconds |
| `npm start` | the production server on :8787, serving `dist/` | |
| `npm run typecheck` | `tsc --noEmit` | seconds |
| `npm test` | all unit tests | about 45 seconds |
| `npx vitest run tests/unit/<file>` | one unit test file | seconds |
| `npm run validate:content` | every lesson, study, model game, assessment item and endgame exercise against chess.js and Stockfish; rewrites `src/content/data/validation.json` | about 23 minutes; prints nothing useful until it ends |
| `npm run -s validate:content -- --lesson <id>` | one lesson | seconds |
| `npm run check:openings` | opening lines against the Lichess openings list (also part of `npm test`) | seconds |
| `npm run check:openings -- --write` | the same, and records the lines found in `tests/fixtures/openings/checked.json` | seconds |
| `npm run build && npm run test:e2e -- --trace off` | all browser tests against the production build | about ten minutes |
| `E2E_ONLY="part one|part two" npm run test:e2e` | only the browser tests whose name contains one of the parts | |
| `npm run build && npm run test:endgames` | plays the endgame positions in the app with the engine as the learner | about fifteen minutes; `ENDGAME_BAND=4` for one stage |

Things worth knowing:

- `validate:content` starts each lesson from a clean engine, so a lesson gets the same result alone and in the full run. It rewrites `validation.json`, and `tests/unit/content.test.ts` fails if any lesson is missing from that file. So: after adding or changing lessons, run the full validation before the unit tests are expected to pass, and commit the new `validation.json`.
- The browser tests need a Chromium-family browser. The runner looks in the usual places; set `CHROME_PATH` otherwise. It starts the app's own server on port 8799 and a local stand-in for the game sites on port 8796 (`E2E_PORT`, `E2E_SITES_PORT`). Screenshots go to `tests/e2e/screenshots/`, which is ignored by git; failures are saved there as `FAIL-<name>.png`.
- In an environment where a foreground command is cut off after ten minutes, start the long runs in the background and poll the log: `nohup npm run -s validate:content > /tmp/validate.log 2>&1 &`.

## 4. How the work is done

These are the working habits that produced the current state. They are the reason the content can be trusted as far as it can, so keep them.

### 4.1 Facts first, text second

A lesson is never written from memory and then checked. The order is: find or construct the position; measure it with the engine (`scripts/authoring/scout.ts`, `line.ts`); write the text to say what was measured and no more; run the validator; then read every sentence again against the numbers. That last reading pass has found something in every module: a "the only move" that had a close second, a "wins a pawn" that won two, a "within two-tenths" that was three. Do the pass.

Where the engine and a famous judgement disagree, the lesson follows the engine and says that it does. Several lessons contain a sentence of the form "the published account says X; this app's engine at depth N says Y". That is deliberate.

### 4.2 The honesty vocabulary

These phrases have fixed meanings across the app and the documents. Use them the same way.

| Phrase | Meaning |
|---|---|
| "a constructed position" | composed for the lesson, not from any game |
| "from a game the engine played against itself" / "a practice game" / "a simulated game" | engine self-play at reduced strength; never a human game |
| "from a published game" | a real game whose score is in `tests/fixtures/games/published.json` with its source |
| "at depth N" | the search depth of this app's Stockfish for the number quoted; measured with an empty memory |
| "given by rule, not measured" | a difficulty rating assigned by a formula, not by results of players |
| "a rule of thumb" | advice (time per move, preparation routine) that was not measured |
| "invented" | example data (an opponent's record, sample counts) that describes nothing real |
| "engine-backed, not tablebase" | an endgame result is the engine's verdict at the depths tried |
| "not hand-explained" / "not hand-reviewed" | a mined position whose reason the program does not put into words |
| "milestone, not a promise" | a rating range names a stage; it is not a prediction |

### 4.3 Sources

- **Opening lines** are written as move lists from move one. `scripts/check-openings.ts` compares them, by position, with the Lichess openings list (copy in `tests/fixtures/openings`, CC0). The list is short; where a lesson goes past it, the lesson says how far the list reaches.
- **Game scores** are fetched from a published source and stored exactly as printed in `tests/fixtures/games/published.json`. `tests/unit/game-scores.test.ts` replays them and checks that each lesson built on a game follows its score (the `FOLLOWS` table in that test: lesson id, game id, first and last move).
- **Circumstances of games and players' motives** are stated only where a fetched source says them, and then as a quotation with the source named.

### 4.4 Privacy and secrets

The repository is public. Nothing personal about the owner goes into it: no name, email, account names or project identifiers in code, tests, documents or commit messages. The test profile is called "Tester" and the stand-in player for game import is `study_player`.

`.env` holds the API key when there is one and is in `.gitignore`. Before every push, look at the staged diff for anything that resembles a credential:

```bash
git diff --cached -U0 | grep -nE "sk-ant-|ANTHROPIC_API_KEY=|ghp_[A-Za-z0-9]{20}|github_pat_|BEGIN (RSA|OPENSSH|PRIVATE)"
```

Add the owner's name and email to that pattern locally when you run it. No output means clean.

### 4.5 Commits, branches, merging

- Work on a branch. Commit in units a reader can follow: one module, one feature, one fix. The commit message says what was added and gives the check results (validation totals, test counts).
- Push the branch. Then ask the owner before moving `main`. Merges have been fast-forwards (`git push origin <sha>:refs/heads/main` after checking that `main` is an ancestor), so history stays linear.
- No pull requests unless the owner asks for one.
- Test numbers in a commit message or a document are the numbers of a run that was actually made on that state. If only part of the browser suite was run, the text says which part and when the rest last passed.

### 4.6 Re-running tests

After a failure, re-run only what failed while you fix it (`npx vitest run <file>`, `E2E_ONLY=...`). Run a full suite again when the change is broad, when more than a fifth failed, or before a merge. The full validation and the full browser suite are expensive; do not launch them over and over to see whether something has changed.

### 4.7 Documents

`README.md` and `docs/STATUS.md` are updated in the same commit as the work they describe. STATUS has one row per module, per practice set and per stage check, each ending in a **Limits** sentence. A new feature gets a row and its limits; a number that changed is changed everywhere it appears (`grep -n "182 lessons" README.md docs/*.md`).

## 5. The code, layer by layer

[ARCHITECTURE.md](ARCHITECTURE.md) has the diagram and the design decisions. This section is the working map.

```
src/
  chess/      rules and position facts, no React
  board/      the SVG board, the annotation language, keyboard move entry
  engine/     Stockfish over UCI: browser worker, Node process, judging a move
  content/    the curriculum as data, the practice bank, the compiler
  learning/   the learner's saved state and everything derived from it
  features/   one folder per screen
  ui/         shared components: kit (icons, buttons, text), charts, Replay
  styles/     app.css, one file
server/       Express: coach, game import, static files
scripts/      validator, practice builders, authoring tools
tests/        unit (vitest), e2e (playwright-core), fixtures
```

### `src/chess`

- `core.ts` wraps chess.js. `tryChess`, `tryMove`, `playLine` never throw; use them instead of calling chess.js directly in screens. `formatLine(fen, sans)` numbers a line; `uciLineToSan` converts engine output.
- `insight.ts` computes facts: attackers and defenders, exchange results (`exchangeOn`), loose pieces, pins, mobility, pawn structure, material, and `whatChanged(fen, san)`, which describes what a move altered. The "computed from the board" lists in the interface come from here.
- `tree.ts` is the variation tree used by the analysis board and by exploring side lines.
- `motifs.ts`, `motifs2.ts` label tactics. `positional.ts`, `structures.ts`, `formations.ts`, `imbalances.ts`, `attack.ts`, `defence.ts`, `pawnmove.ts`, `tradefacts.ts`, `restricted.ts`, `materialText.ts` each turn a position into the sentences one family of drills shows after an answer. The same functions are used by the builders that mine positions, so a label and its explanation cannot disagree.

### `src/board`

- `Board.tsx` is the board: click or drag to move, legal-move dots, promotion choice, last-move highlight, square selection (`select` prop), drawing arrows by hand (`allowDraw`), and keyboard entry (type `Nf3`, or move a cursor with the arrow keys). It carries `data-testid="board"` and `data-fen`, which the browser tests read.
- `annotations.ts` resolves the annotation mini-language of lesson data (`G:e2>e4` a green arrow, `Y@d5` a marked square, `rank:4`, `file:d`, computed overlays such as attacked squares) against the position at render time.
- `AnnBoard.tsx` is `Board` plus annotation strings plus the learner's display settings. Screens other than the lesson player use it.

### `src/engine`

- `uci.ts` parses and formats; scores are always from White's side. `scoreFor(line, colour)` turns one around.
- `browser.ts` runs the engine in a Web Worker (`getEngine()` for analysis, `getOpponentEngine()` for an opponent, so that the two do not disturb each other). `node.ts` runs the same build for scripts and the server.
- `judge.ts`: `judgeMove(engine, fen, uci, depth)` compares a move with the best move and returns the loss in centipawns and a quality. Everywhere a learner's unexpected move is assessed, this is what does it.
- `hooks.ts`: `useAnalysis`, `useJudgement` for React.

### `src/content`

Section 6 covers lessons and section 7 the practice bank. The other files: `bands.ts` (stages, modules, chapters, each chapter tied to a lesson id), `concepts.ts` (about 200 ideas, each with a category), `openings.ts` and `openingSources.ts` (the Opening Academy), `endgames.ts` (29 exercises with fixed starting positions and goals), `modelGames.ts`, `diagnostic.ts` (the starting assessment), `lichessImport.ts`, `calcshape.ts`.

### `src/learning`

Section 8.

### `src/features`

| Folder | Route | Notes |
|---|---|---|
| `home` | `/` | today's plan, recommendations, counts |
| `onboarding` | `/welcome` | first visit, optional starting assessment |
| `path` | `/path` | the seven stages with their modules, and the stage-check card with its criteria |
| `lesson` | `/lessons`, `/lesson/:id` | `LessonPlayer.tsx` owns the board; `StepViews.tsx` has one component per step kind; `common.tsx` has the contract between them |
| `practice` | `/practice`, `/practice/drill?...` | `PracticePage.tsx` builds sessions; `PuzzlePlayer.tsx` is "find the move"; the `*Items.tsx` files are the decision drills; `HubFinder.tsx` is the find-a-drill box and the section links |
| `openings` | `/openings` | study a line, then play it from memory |
| `middlegame` | `/middlegame` | the evaluation worksheet and the X-ray views |
| `endgames` | `/endgames` | play a position out against the engine |
| `play` | `/play` | a game against a weakened engine, with optional coaching; the eight opponents and the way one picks a move are in `personas.ts` |
| `analysis` | `/analysis` | board with engine, depth ladder, PGN import, game import by username, game review |
| `games` | `/games` | annotated model games with guess-the-move, and the list of published games the lessons teach from (`src/content/courseGames.ts`) |
| `coach` | `/coach` | the AI coach page; `CoachDock.tsx` is the coach inside a lesson |
| `explore` | (no route) | `useExplorer` and `ExplorePanel`: play a side line on any teaching board and get an engine-backed account of it |
| `progress` | `/progress` | mastery by concept, mistake types, leanings, calibration, time |
| `notebook`, `settings`, `studio` | | saved positions; preferences, export, and import with a confirmation (`src/learning/backup.ts` reads and describes the file); a lesson previewer for authors |

### `server`

`index.ts` (routes, rate limit, static files), `tutor.ts` and `tutorCore.ts` (the coach; the core is pure and unit-tested), `engine.ts` (one shared Stockfish), `gameImport.ts` and `net.ts` (fetch a player's recent games from Lichess or Chess.com, with host allow-listing and size limits). Environment variables are listed in `.env.example`; the two base URLs of the game sites can be overridden for tests (`CHESS_IMPORT_LICHESS_URL`, `CHESS_IMPORT_CHESSCOM_URL`).

## 6. The content system

### 6.1 A lesson file

`src/content/lessons/b<stage>-m<module>-<name>.ts` exports one `defineLesson({...})`. [CONTENT-GUIDE.md](CONTENT-GUIDE.md) is the full reference; the essentials:

- Header: `id`, `band`, `module`, `order`, `title`, `summary`, at least three `objectives`, `concepts` (ids from `concepts.ts`), `prerequisites`, `minutes`, `difficulty`.
- `steps`: each has a `kind`, optionally a `fen` (a FEN **or a move list from the starting position**), `title`, and `beats` built with `b(text, ...annotations)`.
- Step kinds: `explain`, `observe`, `demo`, `sequence`, `move`, `choice`, `squares`, `reason`, `candidates`, `calc`, `play`, `review`. At least four steps of a lesson must be interactive.
- A `move` step has `accept[{san, text, grade: 'best' | 'good'}]`, `wrong[{san, text, tag, line, soft}]`, `otherwise`, at least three `hints`, and `check: 'unique' | 'top' | 'none'` with an optional `depth`.
- A `choice` step has `options[{text, why, correct?}]` with exactly one correct option.
- End matter: `misconceptions: [{ myth, reality }]`, `takeaways`, `practice: { themes, count, note }`.
- `orient: 'b'` on a step shows the board from Black's side.

Lessons built on a published game define the game's tokens once and take positions with a helper (`before(move, side)`), so that every board is reached by the game's own moves.

### 6.2 What the validator enforces

`scripts/validate-content.ts`, default depth 14 (22 in pawn endings; a step can set its own):

- every move legal, every line replayable, every annotation resolvable;
- `check: 'unique'`: the accepted move must lead the next move by at least 60 centipawns (under 100 warns);
- `check: 'top'`: the accepted move must be among the best (a "best" move may lose at most 45, warns; 90, error);
- every `wrong` move must really be worse by at least 25 (under 50 warns unless marked `soft`);
- every lesson needs at least one engine check, except those listed in `NAMES_ONLY` in `tests/unit/content.test.ts` (currently one lesson about opening names, which has nothing to check and says so).

**The bar is 0 errors and 0 warnings.** A warning means the text claims more than the engine supports: change the step (`'unique'` to `'top'`, a deeper `depth`, a different position) or change the claim. Do not silence it.

### 6.3 Stages, modules, chapters

`bands.ts`. A band has `status: 'available' | 'partial' | 'outlined'`; all seven are `'available'`. A chapter is playable when a lesson with its id exists. `tests/unit/content.test.ts` checks that the status matches what is written, that every chapter of an available band has a lesson, and that lesson order and prerequisites are consistent.

### 6.4 Stage checks

`/practice/drill?mode=assessment&stage=N`. Each is a branch in `buildSession` in `PracticePage.tsx` that draws a fixed mix of items from that stage's drills. Answers are recorded with `source: 'assessment'` and `stage: N` and weigh more than practice. The Learning Path shows the criteria for the stage (`PathPage.tsx`, `StageCheck`) and, for the last stage, says when the course is finished.

## 7. The practice bank and the drills

### 7.1 Where positions come from

Almost all practice positions were **mined by program**: the engine plays games against itself (two fallible players, sharp openings from `scripts/sharp-starts.ts`), a builder searches those games for positions of a defined shape, verifies each at two or three depths with thresholds written at the top of the builder, and stores what it found. The thresholds are exported, and the unit test for each set applies the same ones to the stored data without an engine.

| File in `src/content/data/` | Built by | Holds |
|---|---|---|
| `practice.generated.json` | `gen-practice.ts` and the `add-*-practice.ts` scripts for stages 1 to 4 | 27 arrays: tactics puzzles, quiet positions, trade decisions, pawn-move decisions, defence, judging, breaks, attack, sacrifices, compensation, plans, centres, and so on |
| `master.generated.json` | `add-master-practice.ts` | positions from published master games (stage 5) |
| `expert.generated.json` | `add-expert-practice.ts` | move order, recaptures, pawn tension, exchanges (stage 5) |
| `deep.generated.json` | `add-deep-practice.ts` | deep lines and move-order positions (stage 6) |
| `prevent.generated.json` | `add-prevent-practice.ts` | "Stop his plan" (stage 6) |
| `turning.generated.json`, `resist.generated.json`, `inferior.generated.json`, `transposition.generated.json` | `add-turning-practice.ts`, `add-resist-practice.ts`, `add-inferior-practice.ts`, `add-transposition-practice.ts` | the analysis-and-preparation drills (stage 6) |
| `margin.generated.json` | `add-margin-practice.ts` | small edges and compensation kept (stage 7) |
| `short.generated.json` | `add-short-practice.ts` | "What the short search missed" (stage 7) |
| `practice.imported.json` | `import-lichess-puzzles.ts` | empty until the owner runs the import on the Lichess puzzle database |
| `validation.json` | `validate-content.ts` | the last validation result per lesson |
| `opening-sources.json` | `check-openings.ts` | which lines were found in the openings list |

Each builder's header documents its filters and how to run it in shards and merge. A merge adds to what is stored; it does not replace it. Building a new set means hours of engine time, so plan it as a batch job.

### 7.2 How a drill is wired

Follow one existing drill end to end before adding another. For "What the short search missed":

1. **Data and picker** in `src/content/practice.ts`: `SHORT_SET`, `SHORT_THEME = 'short-search'`, `SHORT_LABEL`, `SHORT_BLURB`, `pickShort(...)`, and an entry in `THEME_LABEL`.
2. **Session builder** in `PracticePage.tsx`: `shortItems(...)` turns picked positions into items, and a branch in `buildSession` answers `themes.includes(SHORT_THEME)`.
3. **Item view**: for a "find the move" drill, `PuzzlePlayer.tsx` with a block for the puzzle `kind` (the text after the answer, the hints, the footer that says where the position came from). For a decision drill (yes or no, choose one of several), a component in one of the `*Items.tsx` files.
4. **Tile** on the practice page, with `data-testid="theme-<theme>"`.
5. **Recommendations**: the concept-to-drill table `CONCEPT_THEMES` in `src/learning/recommend.ts`, so that a weak concept leads to the drill.
6. **Lesson**: `practice: { themes: ['short-search'], count, note }`; the note says only what the bank guarantees.
7. **Unit test** (`tests/unit/short-practice.test.ts`): the stored set replayed against the builder's rules, the picker, the wiring.
8. **Browser test**: one position solved, with the question, the note and the answer checked against the stored entry; and the drill opened on a phone.
9. **Documents**: a row in STATUS with limits, a paragraph in CONTENT-GUIDE.

### 7.3 What a practice explanation may say

Only what the bank guarantees. A mined position has measured facts (this move is first at these depths, by this margin; material is this; the alternative loses this much). The text after an answer states those facts and, where the program cannot say why the move is good, says so and asks the learner to name the reason. It never invents a reason.

## 8. The learner model

One zustand store (`src/learning/store.ts`), persisted under the `localStorage` key `chess-mastery-learner`, version 1 with a forward `migrate`. Its main parts: `profile`, `settings`, `evidence[]`, `concepts` (revision schedule), `skill` (a rating estimate per category), `lessons` (progress per lesson), `items` (how often a practice item was seen), `notebook`, `games` (saved and reviewed games), `mistakes`, `ratings`, `time`, `diagnostic`, `coachLog`.

**Evidence** is the atom. Every answer anywhere becomes one record:

```ts
{ t, stage?, concept, source, ok, firstTry, hints, unfamiliar, ms?, confidence?, itemId?, difficulty?, mistake? }
```

`source` is one of `lesson`, `practice`, `assessment`, `diagnostic`, `game`, `endgame`, `calc`, `review`. Everything else is derived:

- `mastery.ts`: `conceptMastery(concept, evidence)` gives a level (`unseen`, `learning`, `developing`, `proficient`, `mastered`) **and a sentence saying why**. Mastered needs a high score, at least six independent answers, two on unfamiliar positions, retention after a delay, and few recent misses. `schedule` is the spaced-revision interval. `calibration` compares stated confidence with results.
- `recommend.ts`: what to do next, the daily plan, weak and due concepts, `CONCEPT_THEMES` (concept to drill), `MISTAKE_DRILL` (mistake type to drill), stage progress.
- `leanings.ts`: for eight kinds of yes-or-no decision, whether the learner's wrong first answers fall on the "yes" side or the "no" side. A leaning is named only with at least six positions of each answer and a difference of twenty points; both thresholds are set by rule.
- `selectors.ts`: concept categories and small helpers.

Mistakes in reviewed games are named by `src/features/analysis/review.ts` (`classify`), a rule-based classifier that reports what can be observed. It produces nine of the nineteen mistake names; the others come only from lesson answers, where the author tagged the wrong move.

If the stored shape changes, raise `STORE_VERSION`, extend `migrate` so that old data loads, and add a case to `tests/unit/store.test.ts`. A learner's progress lives only in their browser; a migration bug destroys it.

## 9. Interface conventions

- **Routes** are hash routes (`/#/lesson/b1-m3-forks`), so the built app can be served from any static path.
- **Test ids.** Interactive elements that tests need carry `data-testid`. Common ones: `board`, `lesson`, `step-card`, `prompt`, `feedback`, `advance-btn`, `next-btn`, `skip-btn`, `hint-btn`, `move-explain`, `puzzle`, `drill`, `next-item`, `theme-<theme>`, `replay`, `replay-first`, `replay-prev`, `replay-next`, `replay-last`, `replay-move-<n>`. Decision items carry their stored answer in a data attribute (`data-sound`, `data-verdict`, `data-safe`) so a test can answer correctly without an engine.
- **The lesson player contract** (`src/features/lesson/common.tsx`). A step view never renders a board. It calls `setView({ fen, ann, lastMove, locked, select, replay })`, `setMoveHandler(fn | null)`, `setAdvance({ label, fn } | null)` and `complete(result)`. If no move handler is set and the board is not locked, a move the learner makes starts a side line in the explorer.
- **The replay bar** (`src/ui/Replay.tsx`). Any board on which moves have been made gives the learner a bar under it: first, back, forward, last, and the moves as buttons. In lessons the step view passes `replay` in the view; elsewhere the screen renders `<ReplayBar>` itself, or uses `useLineReplay(fen, line)` when it shows the end of a stored line. While the bar has the keyboard focus the arrow keys step through the moves. A new board that accepts a move and then shows a result must offer this; that was an explicit request of the owner.
- **Several right answers.** An unexpected move is never called wrong without an engine check (`judgeMove`). In lessons a move within the step's tolerance is accepted as "also sound"; in practice a move within 40 centipawns, or still clearly winning, counts as solved.
- **Engine hidden while solving.** In a `move` step the engine panel and the coach's answers are held back until the step is solved.
- **Layout.** One stylesheet, `src/styles/app.css`, with CSS variables for the light and dark themes. Breakpoints at 1180, 900, 860 and 720 pixels. No page may scroll sideways at 390 pixels wide; the browser tests assert it (`noOverflow`). Buttons are at least 38 pixels high on phones.
- **Text.** Plain sentences. The house style avoids exclamation marks and praise words; feedback says what the move did. Rich text supports `**bold**` and inline SAN.
- **The app shell** (`src/App.tsx`). `pageTitle(pathname)` names the browser tab from the menu's own labels (a lesson's tab carries the lesson title); add a route's label there when you add a route outside the menu. A change of path that is not a Back or Forward step scrolls the window to the top; a change of the query string alone does not, so tabs and filters kept in the query do not jump. Every page renders inside `<ErrorBoundary resetKey={pathname}>` (`src/ui/ErrorBoundary.tsx`), which shows a recovery panel for a render error and clears itself when the path changes.
- **Finding things on long pages.** The practice page's finder (`HubFinder.tsx`) reads the page as rendered: every `.tile` is a drill and every `h2` directly under `.page` starts a section, so a new section or drill needs no registration. It hides with a `data-drill-hidden` attribute, because `.tile` sets `display` and the `hidden` attribute would lose to it.
- **Backups.** `exportState()` adds `exportedAt`; `importState` goes through `readBackup` (shape checks, no change on refusal), drops `exportedAt`, and sets `backupAt`. Settings never imports on file choice: it shows the summary and waits for the second click. `backupAdvice` decides when the home page reminds. A new top-level field of the store needs a default in `initial()` only; a new field inside `settings` or `profile` is absent for existing learners until a version bump, so read it with a fallback.
- **Accessibility.** The board is operable from the keyboard; feedback areas have `role="status"`; icons that are the only content of a button have an `aria-label`.

## 10. Tests

### Unit (`tests/unit`, vitest)

By purpose: rules and helpers (`chess-core`, `tree`, `annotations`, `keyboard`, `engine-parse`, `engine-node`, `replay`); content (`content` checks every lesson's structure and that it is in `validation.json`; `game-scores` replays published games; `openings-reference` compares opening lines); the learner model (`mastery`, `recommend`, `store`, `coaching`); one file per family of drills, each replaying the stored positions against the builder's rules (`*-drills`, `*-practice`); the server (`tutor`, `game-import`, `lichess-import`); review (`analysis-ladder`).

A test that expects a count (lessons in a module, positions in a set) is right to fail when content is added. Change the expectation in the same commit, never the rule.

### Browser (`tests/e2e/run.ts`, playwright-core)

One script, one `test(name, viewport, seeded, fn)` per test, run in order against the production build. `fn` receives the page and the list of console and page errors collected so far; a test fails if that list is not empty at its end, so a test that causes an error on purpose (the recovery panel's) checks the list and then empties it. Helpers at the top: `move(page, from, to)`, `squareXY`, `seedProfile` (skips onboarding), `noOverflow`, `drillFen`, and helpers that read the bank so a test knows the stored answer. Viewports: `desktop` 1440×900, `phone` 390×844. A test fails on any page error or console error.

Write a browser test for every new screen or interaction, in two sizes when layout is involved, and look at the screenshot it saves.

### Content validation

Section 6.2. It is a test in every sense except that it takes 23 minutes, so it is run on demand and its result is committed.

## 11. Recipes

### Add or change a lesson

1. Get the facts: `npx tsx scripts/authoring/scout.ts --d 16 --n 4 "<fen> | <moves to judge>"`, `line.ts` for a line.
2. Write `src/content/lessons/<id>.ts` (copy a neighbour). Tie it to its chapter in `bands.ts` if it is new.
3. `node scripts/gen-lesson-index.mjs >/dev/null && npm run -s validate:content -- --lesson <id>` until 0 errors, 0 warnings.
4. Read every sentence against the numbers once more.
5. If it uses a book position: `npm run check:openings -- --write`. If it follows a published game: add the score to `published.json` and rows to `FOLLOWS` in `game-scores.test.ts`.
6. Full `npm run validate:content`, then `npm test`, then the browser tests that open that stage.
7. Update the counts in README and STATUS.

### Add a published game

Fetch the score from a source you can cite. Enter it in `tests/fixtures/games/published.json` exactly as printed, with the source. In the lesson, build every position from the game's moves. Add `FOLLOWS` rows. Say nothing about the game that the source does not say.

### Add a drill

Section 7.2, all nine steps. If it needs new positions, write the builder first with its thresholds exported, and the unit test that applies the same thresholds to the stored set.

### Add a board that takes moves

Render a `ReplayBar` (or pass `replay` in a lesson view) once a move has been made, as section 9 describes, and add a browser test that steps back to the position before the move.

### Change the saved state

Section 8, last paragraph.

### Prepare a merge

`npm run typecheck`, `npm test`, full validation if content changed, `npm run build`, the browser tests (all of them before a merge to `main`), documents updated, credential scan, commit, push the branch, ask the owner.

## 12. Traps that have already cost time

- **`page.evaluate` in the browser tests** runs its function in the page. The test runner (tsx) rewrites named inner functions in a way that needs a helper the page does not have, and the call fails with `__name is not defined`. Do not define named arrow functions inside `page.evaluate`; build the data in Node and pass it as the argument.
- **The same rewrite hits `page.addInitScript`.** A named function expression inside it (`function patched() {…}`) makes the whole init script fail silently in the page, and whatever it was meant to install is simply absent. Assign an anonymous function.
- **Two engines in one Node process do not work.** The second `createNodeEngine()` fails to find its `.wasm` file, because the first changed how files are fetched. Use one engine and call `newGame()` to clear its memory between searches that must not share it (`scripts/check-opponents.ts` does).
- **The full unit run under load.** Two content tests have five-second limits and time out when other heavy processes share the machine. Re-run the named files on their own before reading anything into it.
- **`misconceptions` take `{ myth, reality }`**, not `{ wrong, right }`.
- **A scratch script outside the repository cannot import chess.js.** Put temporary scripts under `scripts/authoring/` and delete them afterwards.
- **The validator prints at the end.** A silent log for twenty minutes is normal.
- **Engine numbers move with depth.** A margin measured at depth 14 can halve at depth 18. Quote the depth, and where a claim depends on it, set the step's `depth` to the depth you measured at.
- **A search remembers earlier searches** unless the engine is told a new game has begun. Every measurement quoted in a lesson and every builder search starts from an empty memory; keep that when changing builders.
- **Timers in items.** Some decision items play a short line by timer after the answer. If you add state that the timer writes, guard it so that a learner who has started stepping through the line is not moved by the timer.
- **Hooks and early returns.** Several item components return early for one case. A new hook must go above the early return.
- **Network in hosted build environments.** `lichess.org`, `api.chess.com` and `database.lichess.org` were not reachable from the environment the app was built in. That is why game import and the puzzle import are tested against stand-ins only. On the owner's machine they are reachable.
- **Bundle size.** The lesson content and the practice bank are bundled into one JavaScript file of 8.2 MB (2.1 MB gzipped). Served from the same machine the home page was ready in about 0.4 seconds in headless Chromium, so splitting it was looked at and left alone; it is listed under known limits.

## 13. Open items and what to do next

### Waiting on the owner

1. **Their own testing of the app.** They said they would test and report. Fix what they report before adding anything.
2. **A live test of the AI coach.** `ant auth login` or `ANTHROPIC_API_KEY` in `.env`, restart the server, open AI Coach, press "Test the connection", ask a question in a lesson. Then change the status line in `docs/AI-COACH.md` and STATUS from "not tested live" to what was observed.
3. **A live game import.** Analysis page, "Import my games", a real username on each site.
4. **The Lichess puzzle import**, if they want real-game puzzles for the second-stage tactical ideas: download the puzzle database and run the command in the README. It has been run on sample rows only.

### Worth doing, in rough order of value

1. **A review of the lessons by a strong player or coach.** The single most valuable step; no code can replace it. The Studio page previews any lesson for a reviewer.
2. **A guess-the-move viewer for the thirty published games** listed on the Model Games page (today only the three miniatures have one). The scores are in `tests/fixtures/games/published.json`; they would have to move into `src/content` and the notes would have to be written and engine-checked.
3. **Split the bundle** so that the practice bank and the lessons of later stages load on demand. Worth it only if the app is ever served over the internet; measured locally it starts in under half a second.
4. **Real-game positions for the second-stage tactical sets** (they are mostly constructed); the importer exists.
5. **Tablebase lookups** for the theoretical endings, so that "engine-backed" can become "tablebase-backed".
6. **Accounts and sync.** The store is one serialisable, versioned object, already exportable as JSON from Settings; that is the seam.
7. **An opening explorer** with statistics from a games database.
8. **More positions in the smallest sets** (STATUS names them in the limits of each row), so that stage checks can be repeated more often before positions recur.

### Not planned, and listed so nobody assumes otherwise

Playing against other people, translations, native mobile apps, voice or video.

## 14. History

The repository history is linear and each commit message describes a unit of work with its check results; `git log --format='%h %ad %s' --date=short` is the detailed record. In outline:

1. The application and the first stage (1000–1200): architecture for all seven stages, 28 lessons, the validator, the mastery model, practice, openings, endgames, play, analysis, the coach integration.
2. Stage 2 (1200–1400) in five modules; keyboard move entry on every board; game import by username.
3. Stage 3 (1400–1600) in five modules: calculation, strategy, attack, defence, endgames.
4. Stage 4 (1600–1800) in six modules; every opening line, book position and classical game score compared with published sources.
5. Stage 5 (1800–2000): expert strategy on eight published master games, expert calculation and defence, preparation and technique.
6. Stage 6 (2000–2200): calculation at depth, imbalance and transformation, analysis and preparation.
7. Stage 7 (2200–2400+): evaluation at the margin, working with the engine (with a depth ladder on the analysis board), coaching yourself (with the leanings table), and the final stage check.
8. After the course was complete: the replay bar on every board that takes moves, and this handover.
9. Six improvements across the app, chosen from a walk through every screen on a desktop and a phone, and then a deliberate stop: pages open at their top and the tab names them; a recovery panel for a broken screen; eight opponents in Play and Learn; a finder and section links on the practice page; backups that are shown, reminded about and confirmed before an import; the list of published games on the Model Games page. Looked at and left out on purpose: move sounds, a search across the whole app, a link from the replay bar to the analysis board, and splitting the bundle.

## 15. Glossary

- **Band**: a rating stage. "Stage" in the interface, `band` in the code.
- **Module, chapter**: a module groups chapters; a chapter is one lesson.
- **Step, beat**: a lesson is a list of steps; a step's text is shown as beats, each with its own annotations on the board.
- **Concept**: an idea that mastery is tracked for (`tactics.fork`, `endgame.lucena`, `self.biases`).
- **Theme**: the name of a practice drill or of a tactical idea in the bank.
- **Item**: one question in a practice session.
- **Evidence**: one recorded answer.
- **Transfer position**: a position the learner has not seen in the lesson, used to test whether an idea carries over.
- **Decision drill**: a drill answered by choosing (yes or no, one of several), as opposed to finding a move.
- **Ply**: one move by one side. The replay bar's entries are plies.
- **Stand-in**: a local replacement for an outside service in tests (the game sites, the Claude client).

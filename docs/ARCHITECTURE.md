# Architecture

## Shape

A single-page web app (Vite, React, TypeScript) plus a small Node server.

```
browser                                   server (Express)
┌───────────────────────────────────┐     ┌──────────────────────────────┐
│ React screens (src/features)      │     │ /api/health                  │
│ learner state, saved locally      │────▶│ /api/tutor        ──▶ Claude │
│ chess rules (chess.js)            │     │ /api/tutor/grade  ──▶ Claude │
│ Stockfish WASM in a Web Worker    │     │ Stockfish WASM (line checks) │
└───────────────────────────────────┘     └──────────────────────────────┘
```

Everything except the AI coach runs in the browser. The server exists for one reason: to keep the Claude API credentials out of the browser. In production it also serves the built app.

## Layers

**`src/chess`** wraps chess.js. All move legality goes through `tryMove` and `playLine`, which never throw. `insight.ts` computes facts from a position: attackers and defenders, exchange results, loose pieces, pins, threats, mobility, pawn structure, and `whatChanged`, which describes what a move altered. `tree.ts` is the variation tree used by analysis and by "explore alternatives". `motifs.ts` labels tactical themes.

**`src/board`** is the SVG board and the annotation language. Annotations are short strings in lesson data. They are resolved against the current position at render time, so a computed overlay cannot disagree with the board.

**`src/engine`** speaks UCI to Stockfish. `uci.ts` is transport-independent; `browser.ts` runs the engine in a Web Worker and `node.ts` runs the same build under Node for scripts and the server. Scores are always reported from White's point of view. `judge.ts` turns an engine comparison into a verdict, with the rule that moves the engine considers practically equal are both "best".

**`src/content`** is the curriculum as data. `schema.ts` defines the lesson format (schema version 1). `bands.ts` defines all seven bands, their modules and chapters. `compile.ts` turns a lesson into a list of concrete positions and reports rule errors. Lessons, openings, model games, the starting assessment and the practice bank are all plain data and all go through the same validator.

**`src/learning`** holds the learner. `store.ts` is one versioned, locally persisted store with a forward migration. Every answer anywhere in the app is recorded as one `Evidence` entry: concept, source, correct or not, first try or not, hints used, familiar or unfamiliar position. `mastery.ts` derives everything else from that list: mastery level per concept with a written reason, spaced-revision schedule, skill estimates with uncertainty, calibration. `recommend.ts` builds the daily plan from due revisions, weak concepts and course position.

**`src/features`** has one folder per screen. Screens read content and the store; they do not hold curriculum logic.

**`src/ui`** has the shared components. `Replay.tsx` is the bar that steps through the moves made on a board: a board that accepts a move and then shows the result gives its moves to a `ReplayBar`, so that the position before the move can always be shown again. Lesson steps pass their moves to the lesson player in the board view (`replay`); decision drills that show the end of a stored line use `useLineReplay`. `ErrorBoundary.tsx` wraps every page in `App.tsx`: a render error in one page shows a recovery panel in its place and leaves the menu, the store and the other pages alone. `App.tsx` also names the browser tab from the route and starts a newly opened page at its top.

**`server`** has six files. `gameImport.ts` and `net.ts` fetch a player's recent games from Lichess or Chess.com by username. `tutorCore.ts` is pure: it builds the position facts given to the model and checks what the model returns. `tutor.ts` runs the conversation with Claude, including the tool loop. `engine.ts` shares one Stockfish instance. `index.ts` is routing, rate limiting and static files.

## Design decisions

**Evidence, not completion.** Progress screens never show "lesson done" as understanding. Mastery needs unaided, first-try answers on unfamiliar positions on different days. This is why every exercise records hints and attempts, and why transfer positions exist.

**Several right answers.** An exercise lists accepted moves with explanations, and any other move is judged by the engine before it is called wrong. The validator enforces the same margins at authoring time.

**Content is checked like code.** Lesson claims are validated by the engine in a repeatable script, the result is committed, and a unit test fails when a lesson is unvalidated.

**The AI coach is grounded and fenced.** The model is given facts computed by code and a tool that plays lines with the real rules and evaluates them. Lines it returns are re-validated before display, hint levels are enforced by the server, and unverifiable move mentions are flagged to the learner. Without credentials the endpoint returns an error. There is no canned-answer mode.

**Honest labelling.** Lessons carry a `review` status. Practice positions carry a `source`. AI output is labelled in the interface.

## Scaling to the higher bands

The higher bands need content, not new machinery:

- The lesson schema already covers the step types later bands need: candidate comparison, calculation without moving pieces, play-outs with goals, written reasoning.
- Bands, modules, chapters and concepts are data. A chapter becomes playable when its lesson file exists.
- The mastery model, revision scheduling, recommendations and analytics work per concept and are independent of band.
- The practice bank accepts new sources (the Lichess importer is the example), filtered by rating.

Things that would need real work for advanced bands: deeper engine analysis than the lite WebAssembly build gives comfortably (a server-side or multi-threaded engine), endgame tablebases for theoretical endings, an opening database, and human expert review of positional and strategic content, where engine validation says much less than it does for tactics.

If accounts and sync are added, the store is the seam: it is one serialisable object with a version and a migration, already exportable as JSON.

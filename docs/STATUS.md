# Status: what is finished, what is partial, what is not built

This file is the honest inventory. If the app and this file disagree, treat it as a bug in one of them.

Last updated with the first-stage build. Numbers below come from the test and validation runs described at the end.

## Who wrote and checked the content

- **All lesson text, exercises and explanations were written by an AI model (Claude)**, not by a titled player or a professional coach.
- **Every move, line and evaluation claim was machine-checked**: the rules with chess.js, and the chess judgement ("this is best", "this loses a piece", "this is mate") with Stockfish 19 at search depth 14. The check is repeatable: `npm run validate:content`.
- **No human chess expert has reviewed the lessons.** Machine checking catches illegal moves and wrong tactical claims. It does not catch a clumsy explanation, a badly chosen example or a questionable teaching order. A review by a strong player or coach is the most valuable next step for the content.
- **Practice positions marked "from a practice game" or "simulated game" come from games the engine played against itself at reduced strength**, not from human games. The 700 "composed" positions were constructed around one pattern each. All solutions were verified by engine search; none were hand-reviewed.
- The three model games (Morphy's Opera Game, Réti–Tartakower, a Greco miniature) and the six opening lines are well-known public-domain material; the annotations are AI-written and engine-checked.

In the app, the same distinction is shown where it matters: practice positions state their source, the lesson "Transfer test" chip explains where the position came from, and anything the AI coach says is labelled as AI-generated.

## Finished

These work end to end and are covered by tests.

| Area | What is there |
|---|---|
| Onboarding and starting assessment | Profile form, optional 19-question adaptive assessment across tactics, board awareness, calculation, openings and endgames, with a per-area estimate and a stated margin of error. Skippable. |
| Personal dashboard | A daily session built from what is due for revision, recent misses and course position. Each item says why it was chosen. |
| **1000–1200 curriculum** | **28 lessons in 6 modules**: piece activity (5), board awareness and blunder prevention (4), tactical motifs (8), opening principles (5), endgames and mating technique (5), the six-question thinking routine (1). 558 engine checks, 0 errors. |
| Lesson player | Step types: explanation, guided observation, demonstration, move sequence, find the move, select squares or pieces, multiple choice, written reasoning, candidate comparison, calculation without moving pieces, play against the engine, review. Text and board annotations change together, sentence by sentence. Three explanation depths (quick, full, deep). |
| Move feedback | Every sound move is accepted. Listed alternatives get their own explanation; unlisted moves are judged by the engine and accepted if they are within a small margin. Wrong moves get the reason and, where it helps, the refuting line played on the board. |
| Hints | Four levels: attention, idea, piece or square, answer. Each hint used reduces the credit recorded. |
| Board | Click or drag to move, legal-move markers, promotion dialog, flip, coordinates. Annotations use five tones, each with its own icon as well as its colour. Computed overlays: mobility, attackers, defenders, controlled squares, loose pieces. |
| Exploring alternatives | From any lesson position, play your own moves on the board in a side line with engine evaluation, then return to the lesson. |
| Practice Arena | 1,683 tactical positions and 1,434 quiet positions. Modes: by theme, mixed (theme hidden), tactic or no tactic, blunder check, visualisation, opening principles, quiet positions, and spaced review of earlier misses. |
| Opening Academy | Three openings (Italian Game, Queen's Gambit Declined, London System) and three traps, each move with its reason, typical mistakes with the punishment, and a recall quiz from either side. |
| Middlegame Laboratory | Position X-ray (pawn structure, loose pieces, activity, control) for any position, and a guided evaluation worksheet. |
| Endgame Academy | Six play-it-out exercises against the engine: ladder mate, king and queen, king and rook, escorting a pawn, holding the draw, catching a passed pawn. |
| Play and Learn | Full games against four engine opponents of different strength, with optional guidance and a blunder guard that asks before a move that loses material. |
| Game Analysis | Paste a PGN, or a position as FEN. Step through with live engine lines, a full-game engine review that finds the turning points and tags mistake types, and a guided review that asks you to find the better move first. Games are saved. |
| Model Games | Three annotated classics with a guess-the-move mode. |
| Progress and Analytics | Mastery per idea with the reason for each level, skill estimates with uncertainty, mistakes by type, study time, confidence calibration, and a place to log your real rating. |
| Mastery model | Finishing a lesson is not mastery. A concept is "mastered" only after repeated unaided first-try success on unfamiliar positions on separate days. Hints and second attempts earn less. Spaced revision intervals grow only on unaided success. |
| Notebook | Sectioned personal notes with optional board position and tags, searchable, exportable as Markdown. |
| Saved progress | Everything is stored in the browser and survives reloads. Export and import as a JSON file from Settings. |
| Layout | Desktop and phone layouts. 22 browser tests run at 1440×900 and 390×844 and check that no page scrolls sideways. |
| Content Studio | Paste a lesson as JSON, see the rules check and a live preview. |

## Partial

These exist and work, with the limits stated.

| Area | State |
|---|---|
| **AI coach** | **Implemented, not tested live.** The server integration with the Claude API is complete: credentials stay on the server, the model receives facts computed from the board, it can check lines with the rules and Stockfish through a tool, and every line it returns is re-checked for legality before display. The build environment had no Claude API credentials, so **no real request to Claude has been made from this code**. What has been tested: the whole pipeline with a scripted stand-in client (unit tests), the error paths, and the "not configured" state in the browser. Expect to fix small things on first real use. See [AI-COACH.md](AI-COACH.md). |
| Written-answer assessment | Self-assessment against a model answer, with ticks pre-filled by keyword matching. When the coach is configured, a button asks Claude for a second opinion (labelled AI-generated; not recorded as the result). That button is also untested live. |
| Mistake classification in game review | Rule-based: it reports what can be observed (a piece left hanging, a missed capture, a missed mate). It does not infer strategic mistakes such as a wrong plan. |
| Opponent strength labels | "Roughly 1000–1200" and similar are approximations from engine settings, not measured ratings. |
| Internal skill estimates | An Elo-style number per area, shown with its uncertainty. It is not a rating and is not comparable to Chess.com, Lichess or FIDE numbers. |
| Endgame results | Engine-backed at modest depth, not looked up in an endgame tablebase. Correct for the elementary endings taught here. |
| Accessibility | Annotations never rely on colour alone, boards have a text description, controls are labelled, and the layout respects reduced motion. **Moves cannot be entered from the keyboard**; the board needs a pointer or touch. No screen-reader pass has been done. |
| Lichess puzzle import | The importer is written to the published file format and tested on sample rows. It has not been run on the full database here. No Lichess puzzles ship with the app. |
| Higher rating bands | Bands 2 to 7 (1200 up to 2400+) have objectives, modules and chapter titles, shown in the Learning Path as planned. **They contain no lessons.** |

## Not built

- Lessons for the 1200+ bands.
- Accounts, cloud sync, or any multi-device storage. Progress lives in one browser unless you export it.
- Importing games directly from Chess.com or Lichess accounts (paste PGN instead).
- Opening explorer or database statistics; endgame tablebases.
- Playing against other people.
- Translations. The interface is in English.
- Native mobile apps. The site works in a phone browser.
- Voice, video, or audio explanations.

## Known limits

- The engine is the lite single-threaded WebAssembly build of Stockfish. It is far stronger than any learner, but slower and shallower than a desktop engine. Deep analysis of sharp positions can take several seconds.
- The validator’s three remaining warnings are cases where two acceptable moves differ by more than the usual margin at depth 14 (for example two winning king moves). They are listed in the validator output and are not errors.
- The production JavaScript bundle is about 1.6 MB before compression because the lesson content and practice bank are bundled with the app.

## Evidence

Run these to reproduce the numbers above.

| Command | Result at the time of writing |
|---|---|
| `npm run validate:content` | 28 lessons and 10 other content sets, 558 engine checks at depth 14, 0 errors, 3 warnings |
| `npm test` | 101 unit tests passing |
| `npm run build && npm run test:e2e` | 22 browser tests passing |
| `npm run typecheck` | no errors |

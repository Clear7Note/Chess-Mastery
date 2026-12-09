# Status: what is finished, what is partial, what is not built

This file is the honest inventory. If the app and this file disagree, treat it as a bug in one of them.

Last updated when the second module of the second stage (1200–1400, positional foundations) and its practice sets were added. Numbers below come from the test and validation runs described at the end.

## Who wrote and checked the content

- **All lesson text, exercises and explanations were written by an AI model (Claude)**, not by a titled player or a professional coach.
- **Every move, line and evaluation claim was machine-checked**: the rules with chess.js, and the chess judgement ("this is best", "this loses a piece", "this is mate") with Stockfish 19 at search depth 14. The check is repeatable: `npm run validate:content`.
- **No human chess expert has reviewed the lessons.** Machine checking catches illegal moves and wrong tactical claims. It does not catch a clumsy explanation, a badly chosen example or a questionable teaching order. A review by a strong player or coach is the most valuable next step for the content.
- **Practice positions marked "from a practice game" or "simulated game" come from games the engine played against itself at reduced strength**, not from human games. The 848 "composed" positions were constructed around one pattern each. All solutions were verified by engine search; none were hand-reviewed.
- The second-stage lessons use three kinds of position: positions from the same engine-simulated practice games (where a lesson says "from a practice game" it means one of these, never a human game), a few well-known classical positions (the finish of Réti–Tartakower 1910, a position modelled on Bernstein–Capablanca 1914, Philidor's legacy, and standard opening traps), and positions composed to show one idea cleanly. The positional lessons also use standard opening structures (the French Advance, the Maroczy Bind, the Queen's Gambit Declined exchange structure, a King's Indian pawn chain). All of them went through the same engine check.
- The three model games (Morphy's Opera Game, Réti–Tartakower, a Greco miniature) and the six opening lines are well-known public-domain material; the annotations are AI-written and engine-checked.

In the app, the same distinction is shown where it matters: practice positions state their source, the lesson "Transfer test" chip explains where the position came from, and anything the AI coach says is labelled as AI-generated.

## Finished

These work end to end and are covered by tests.

| Area | What is there |
|---|---|
| Onboarding and starting assessment | Profile form, optional 19-question adaptive assessment across tactics, board awareness, calculation, openings and endgames, with a per-area estimate and a stated margin of error. Skippable. |
| Personal dashboard | A daily session built from what is due for revision, recent misses and course position. Each item says why it was chosen. |
| **1000–1200 curriculum** | **28 lessons in 6 modules**: piece activity (5), board awareness and blunder prevention (4), tactical motifs (8), opening principles (5), endgames and mating technique (5), the six-question thinking routine (1). 471 engine checks, 0 errors. |
| **1200–1400 curriculum, module 1 of 5** | **Tactical development, 10 lessons**: multi-move combinations, decoys, deflection, interference, clearance sacrifices, in-between moves, smothered mate, the Greek gift, exchange sacrifices, and seeing tactics before they appear. 163 steps, about five hours of study, 207 engine checks, 0 errors. Each lesson includes at least one case where the idea fails, so the conditions are taught and not only the pattern. The course continues into these lessons automatically after the first stage. |
| **1200–1400 curriculum, module 2 of 5** | **Positional foundations, 8 lessons**: open and half-open files, outposts and weak squares, weak pawns, passed pawns and pawn islands, pawn chains, good and bad bishops and the bishop pair, rooks on the seventh rank, space and restriction. 97 steps, about four hours of study, 97 engine checks, 0 errors. Positional judgement is hard to check by machine, because in a quiet position the engine often rates several moves about the same. So the exercises that ask for one move use positions where the thematic move also has a concrete payoff the engine can confirm, and the questions of pure judgement are asked as comparisons of candidate moves or as multiple choice, with wording that says when the difference is small. Each lesson shows at least one case where the tempting positional move is wrong. |
| Lesson player | Step types: explanation, guided observation, demonstration, move sequence, find the move, select squares or pieces, multiple choice, written reasoning, candidate comparison, calculation without moving pieces, play against the engine, review. Text and board annotations change together, sentence by sentence. Three explanation depths (quick, full, deep). |
| Move feedback | Every sound move is accepted. Listed alternatives get their own explanation; unlisted moves are judged by the engine and accepted if they are within a small margin. Wrong moves get the reason and, where it helps, the refuting line played on the board. |
| Hints | Four levels: attention, idea, piece or square, answer. Each hint used reduces the credit recorded. |
| Board | Click or drag to move, legal-move markers, promotion dialog, flip, coordinates. Annotations use five tones, each with its own icon as well as its colour. Computed overlays: mobility, attackers, defenders, controlled squares, loose pieces. |
| Exploring alternatives | From any lesson position, play your own moves on the board in a side line with engine evaluation, then return to the lesson. |
| Practice Arena | 1,831 tactical positions, 313 positional positions and 1,434 quiet positions. Modes: by theme (tactical, combination and positional themes), mixed (theme hidden), tactic or no tactic, blunder check, visualisation, opening principles, quiet positions, and spaced review of earlier misses. |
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
| Layout | Desktop and phone layouts. 26 browser tests run at 1440×900 and 390×844 and check that no page scrolls sideways. |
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
| Lichess puzzle import | The importer is written to the published file format and tested on sample rows, and it now maps the second-stage themes (Lichess's attraction, interference, clearance, intermezzo and smothered mate, plus Greek gift and exchange sacrifice found by our own detector). **It has not been run on the full database**: the build environment could not reach database.lichess.org. No Lichess puzzles ship with the app. To add them yourself, download the puzzle file and run the command shown at the top of `scripts/import-lichess-puzzles.ts`. |
| **1200–1400 stage** | **Two modules of five are written** (18 of 40 planned chapters): tactical development and positional foundations. Planning, opening education and endgames are outlines. The Learning Path marks the stage "partly written", marks each module as written or outline, and does not offer a stage check for it until the whole stage exists. |
| Practice for second-stage ideas | Every one of the ten new tactical ideas now has its own practice set, and a position counts as evidence for an idea only if it is tagged with that idea: decoy 29, interference 37, clearance 23, in-between move 19, smothered mate 41, Greek gift 49, exchange sacrifice 28; multi-move combinations and deflection use the existing sets; anticipation uses the "which of these two moves is safe?" drill built from 983 practice-game blunders. **Limits:** most of these positions (180 of 226) are composed around the pattern and not taken from games, so they are cleaner and more alike than real positions: the composed decoys are mostly a rook sacrifice followed by a knight fork, the exchange sacrifices mostly remove the guard of a forking square, and the Greek-gift set contains only positions where the sacrifice works (the cases where it fails are in the lesson). A Greek-gift solution shows the sacrifice and the first moves of the attack; the engine confirmed a winning position at the end of each line, but the line does not always run as far as mate or the win of material. The tags come from a rule-based detector (`src/chess/motifs2.ts`) that is deliberately strict, so it misses some genuine examples. Real-game positions for these themes are the next improvement: see the Lichess import below. |
| Practice for positional ideas | 313 quiet positions from engine-simulated games in which one move that is neither a capture nor a check is the engine's clear first choice (at least 0.6 of a pawn ahead of the second move at depth 16): rooks and open files 76, outposts 40, pressure on a weak pawn 80, passed pawns 54, pawn levers 53, activating a bishop 11, rook to the seventh rank 8 (plus 39 tactical positions that begin with a rook reaching the seventh), gaining space 16. Every one of the eight themes has at least eight positions and is offered as its own set. After the answer the app states what the move does on the board (for example "the rook takes the open d-file" or "the knight lands on e5, an outpost"); these sentences are computed from the position by the same code that filed the position under its theme (`src/chess/positional.ts`), and a test checks that the two agree for every position. **Limits:** the theme says what the move does geometrically, not why the engine prefers it, and the reason is often concrete (the rook on the open file also threatens something). The positions come from games the engine played against itself at reduced strength, so some are untidy in a way human games are not. Positions with a piece hanging, with unequal armies (for example a queen against two rooks) or more than a pawn apart were left out, as were "only moves" that are 2.5 pawns better than anything else. None were hand-reviewed. The sets are much smaller than the tactical ones, and a learner who drills one theme often will see repeats. |
| Higher rating bands | Bands 3 to 7 (1400 up to 2400+) have objectives, modules and chapter titles, shown in the Learning Path as planned. **They contain no lessons.** |

## Not built

- The other three modules of the 1200–1400 stage (planning, opening education, endgames), and all lessons for the 1400+ bands.
- Real-game practice positions for the second-stage tactical ideas (the current sets are mostly composed; see Partial).
- Accounts, cloud sync, or any multi-device storage. Progress lives in one browser unless you export it.
- Importing games directly from Chess.com or Lichess accounts (paste PGN instead).
- Opening explorer or database statistics; endgame tablebases.
- Playing against other people.
- Translations. The interface is in English.
- Native mobile apps. The site works in a phone browser.
- Voice, video, or audio explanations.

## Known limits

- The engine is the lite single-threaded WebAssembly build of Stockfish. It is far stronger than any learner, but slower and shallower than a desktop engine. Deep analysis of sharp positions can take several seconds.
- The validator’s four remaining warnings are cases where two acceptable moves differ by more than the usual margin at depth 14 (for example two winning king moves). They are listed in the validator output and are not errors.
- The production JavaScript bundle is about 1.6 MB before compression because the lesson content and practice bank are bundled with the app.

## Evidence

Run these to reproduce the numbers above.

| Command | Result at the time of writing |
|---|---|
| `npm run validate:content` | 46 lessons and 10 other content sets, 862 engine checks at depth 14, 0 errors, 4 warnings |
| `npm test` | 162 unit tests passing |
| `npm run build && npm run test:e2e` | 28 browser tests passing |
| `npm run typecheck` | no errors |

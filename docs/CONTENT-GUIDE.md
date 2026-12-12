# Writing lessons

A lesson is one TypeScript file in `src/content/lessons/`. It is data, not code: a list of steps, each with a position, text, and what the learner has to do. The lesson player, the validator, the mastery model and the progress screens all read the same file.

The fastest way to learn the format is to read a finished lesson next to this guide. `b1-m3-forks.ts` is a typical tactical lesson and `b1-m5-krk.ts` a typical technique lesson.

## The loop

1. **Find positions and get the facts first.** Do not write "this wins a piece" from memory. Check the position with the engine, then write the text to match what it found.

   ```bash
   # board, loose pieces, engine lines, and a verdict on the moves you name after the bar
   npx tsx scripts/authoring/scout.ts --d 16 --n 4 "r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4 | Ng5 d3"
   # positions from the practice bank by theme
   npx tsx scripts/authoring/scout.ts --mine fork --count 5
   # practice-game blunders by what the blunder changed, and quiet positions by what the good move does
   npx tsx scripts/authoring/minepre.ts abandoned 5
   npx tsx scripts/authoring/minequiet.ts worst 5
   # walk a line move by move and print the engine's top choices before every move (use it to check each sentence of a longer line)
   npx tsx scripts/authoring/line.ts --d 16 --n 3 "rnb1kb1r/pp3ppp/2p5/4q3/4n3/3Q4/PPPB1PPP/2KR1BNR w kq - 0 9 :: Qd8+ Kxd8 Bg5+"
   # positional ideas: quiet positions from simulated games where one quiet move stands out, labelled by what it does
   npx tsx scripts/authoring/minepos.ts --seed 1 --games 40 --out /tmp/pos-1.jsonl
   npx tsx scripts/authoring/minepos.ts --show /tmp/pos-1.jsonl --theme rook-open --count 8
   ```

   For positional lessons, expect the engine to rate several moves about the same in a quiet position. Ask for one move only where the thematic move has a concrete payoff the engine confirms; ask questions of judgement as candidate comparisons or multiple choice, and say so when the difference is small. Check the material count that `scout.ts` prints for every composed position.

   The positional practice set is built from the same miner output: `npx tsx scripts/add-positional-practice.ts --verify --shard 0/1 --out /tmp/v.json /tmp/pos-*.jsonl`, then `--merge /tmp/v*.json`. The header of that script lists the filters. The labels and the sentences shown after an answer both come from `src/chess/positional.ts`.

   The two decision drills of the planning module have their own builders. "Trade or keep?": mine with `npx tsx scripts/authoring/minetrade.ts --seed 1 --games 100 --out /tmp/trade/t-1.jsonl` (add `--odds` to start half the games a piece down), then `npx tsx scripts/add-trade-practice.ts --verify --shard 0/1 --out /tmp/tv.json /tmp/trade/*.jsonl` and `--merge /tmp/tv*.json`. "Is this pawn move safe?": `npx tsx scripts/add-pawn-practice.ts --mine --shard 0/1 --out /tmp/pawn/part-0.json`, then `--merge /tmp/pawn/part-*.json`; it searches the calm positions already in the bank. The header of each script lists its filters. The sentences shown after an answer come from `src/chess/tradefacts.ts` and `src/chess/pawnmove.ts`, and an unsafe pawn move is kept only when that code can name what the pawn gave up.

   The calculation drills of the third stage add no positions of their own, with one exception. They choose from the tactical set by the shape of each solution (a quiet first move, a line made only of checks and captures, a line that ends with nothing left to capture, and so on). The shape is read off the stored solution by `src/content/calcshape.ts` and saved in the bank by `npx tsx scripts/add-calc-tags.ts`; run that again whenever the tactical set changes, or a unit test fails. Which shapes each drill uses is in `pickCalc` in `src/content/practice.ts`. The exception is "find the only move": `npx tsx scripts/add-defence-practice.ts --mine --shard 0/4 --out /tmp/defence/part-0.json` for each of four shards (about six minutes together), then `--merge /tmp/defence/part-*.json`. The header of that script lists its filters. For calculation lessons, the miners in `scripts/authoring/` find positions of a given shape in the bank: `minetree.ts` and `minetree2.ts` (combinations with several real defences), `minetrap.ts` (a capture that loses to a move in between), `minedef.ts` (exactly one saving move) and `minecand.ts` (a quiet best move among forcing candidates).

   The strategy drills of the third stage have two sets of their own. **Judged positions** ("who stands better?") come from `npx tsx scripts/add-judge-practice.ts --mine --seed 1 --games 150 --out /tmp/judge/part-1.json` (one process per seed), then `--merge /tmp/judge/part-*.json`: material level, three searches of different depth agreeing on the verdict. **Structure positions** come from `npx tsx scripts/add-structure-practice.ts --mine --structure iqp --seed 1 --games 150 --out /tmp/struct/iqp-1.json` for each of `iqp`, `hanging`, `carlsbad`, `majority` and `colour-complex` (about ten minutes each; `--check` first shows that every opening line in the script is legal and reaches its structure), then `--merge /tmp/struct/*.json`. That merge adds more judged positions, tags every judged position with the structures it shows, and stores the "break now, or prepare?" decisions with the two answers in equal numbers. Run the structure merge after the judge merge, never the other way round, because the judge merge rewrites the judged set without the tags. What counts as each structure is defined in `src/chess/structures.ts`, and the rows of the imbalance sheet shown after a judgement in `src/chess/imbalances.ts`; both are plain counts with unit tests, and neither says who is better. Which positions each drill uses is in `pickStrategy` in `src/content/practice.ts`.

   The attack drills of the third stage have one builder for both of their sets: `npx tsx scripts/add-attack-practice.ts --mine --seed 1 --games 400 --out /tmp/attack/part-1.json` (one process per seed; the games start from sharp openings and are played by the engine against itself), then `--merge /tmp/attack/part-*.json`. Add `--build` to a mining run to collect only pawn levers, rook lifts and batteries, which are rare. `--check` shows that the opening lines in the script are legal. The kind of each attacking move is decided by `attackTheme` in `src/chess/attack.ts`, and the merge files every position again with the current version of that test, so a change to the test needs only a new merge. The merge also leaves out every position that a lesson teaches, so **run the merge again after writing or changing a lesson that uses a mined position**; a unit test fails if you forget. Sacrifice decisions are kept only when the piece can really be taken where it lands, and the two answers are balanced for each kind of piece. The sentence shown after a solved position comes from `describeAttackMove` in the same file.

   The defence drills of the third stage have their own builder: `npx tsx scripts/add-defending-practice.ts --mine --seed 21 --games 800 --out /tmp/defend/part-21.json` (one process per seed; add `--late` to keep positions with fewer pieces, which is where most perpetual checks are found), `--takes --shard 0/2 --out /tmp/defend/takes-0.json /tmp/attack/part-*.json` for the take-or-leave decisions (it reads the sacrifices the attack builder found, so the attack parts must exist), then `--merge /tmp/defend/part-*.json /tmp/defend/takes-*.json`. The method of each saving move is decided by `defenceMethod` in `src/chess/defence.ts` from the move, the engine's line and the move the opponent threatened; the merge files every position again with the current version of that test and leaves out every position a lesson teaches, so **run the merge again after writing or changing a lesson of the module**; a unit test fails if you forget. The opening lines both builders start from are in `scripts/sharp-starts.ts`. The sentence shown after a solved position comes from `describeDefence` in the same file as the test.

   The evaluation drills of the fourth stage have their own builder for two of their four sets: `npx tsx scripts/add-evaluation-practice.ts --mine --seed 1 --games 500 --out /tmp/evalp/part-1.json` (one process per seed; about forty minutes each; half of the games start from the gambit lines listed in the script and half from `scripts/sharp-starts.ts`), then `--merge /tmp/evalp/part-*.json`. The header of the script gives the exact tests for a compensation position ("enough" or "short", agreed at three depths) and for a one-move-keeps-it position. The merge keeps the two compensation answers equal in number, caps the set at 450 of each, and leaves out every position a lesson teaches, so **run the merge again after writing or changing a lesson of the module**; a unit test fails if you forget. The other two drills add no positions: "unlike pieces" filters the judged positions with `unlikePieces` in `src/chess/materialText.ts`, which also writes the sentence that names the pieces, and "what does the position ask for" draws on the positional set with its theme hidden. To check a strategic claim while writing a lesson, `npx tsx scripts/authoring/moves.ts --d 17 "<fen>" Nd3 f4 g4` prints the engine's score for each named move beside its own best; check at two depths before calling a quiet move inferior, because a judgement that holds at one depth and not at another is not one to teach.

   The pawn-structure drills of the fourth stage have one builder for all three of their sets: `npx tsx scripts/add-formation-practice.ts --mine --formation kid --seed 1 --games 400 --out /tmp/form/kid-1.json` for each of `carlsbad`, `maroczy`, `iqp`, `hanging`, `french`, `sicilian`, `kid` and `stonewall` (fifteen to twenty minutes for 400 games; `--check` first shows that each of the 51 opening lines in the script is legal and reaches its structure), then `--merge /tmp/form/*.json`. Each game gives up to three kinds of position: **plan moves** (one quiet move at least half a pawn better than the next at depths 12 and 16, winning nothing within six plies; the miner also stores `need`, how much worse passing would be than the second-best move, and the merge keeps only positions where that is 80 centipawns or less, so that the answer is a move of the plan and not the reply to a threat), **break decisions** (a thematic pawn advance of the structure that is either within 20 centipawns of the best move or at least 90 worse) and **centre positions** (closed, open or semi-open by the test in `centreType`). What counts as each structure, its thematic breaks and the plan sentence shown for each side are all in `src/chess/formations.ts`. The merge leaves out every position that a lesson shows or reaches by its own moves, so **run the merge again after writing or changing a lesson of this module**; a unit test fails if you forget. A formation with fewer than 40 plan positions fails a unit test: mine another seed for it.

   The advanced tactics drills of the fourth stage have one builder: `npx tsx scripts/add-advanced-tactics-practice.ts --mine --seed 1 --games 500 --out /tmp/adv/part-1.json` (one process per seed; about an hour each with four running side by side, because every candidate position is searched at three depths), then `--takebacks /tmp/adv/part-*.json --out /tmp/adv/takebacks.json` (a minute or two with the engine), then `--merge /tmp/adv/part-*.json /tmp/adv/takebacks.json`. The header of the script gives the exact test for each of the five kinds of position (quiet win, in-between move, refutation, long sacrifice, two only-moves) and for the two answers of the decision set. Three things happen at the merge and are worth knowing before you change it. A refutation whose answer is to take the piece that has just moved is no puzzle, so `--takebacks` turns it into an unsound decision one move earlier. A mined winning move is used as a sound decision only when it looks risky (`looksRisky`), and in-between moves beyond the cap of their own drill are used as sound decisions too, so that the two answers cannot be told apart by the look of the move. Positions within a few moves of each other in one game are thinned to the first (`thin`). The merge leaves out every position that a lesson shows or reaches and every position of another practice set, so **run the merge again after writing or changing a lesson of this module**; a unit test fails if you forget. Do not describe the second-best reply to an unsound move as the reply a player would expect: it is only the engine’s second choice, and the app says no more than that.

   The positional sacrifice drills of the fourth stage have one builder too, `scripts/add-sacrifice-practice.ts`, and three steps. `--mine --seed 1 --games 500 --out /tmp/psac/part-1.json` plays engine games from 57 openings and looks at every quiet position for three things: a first choice that gives a pawn or the exchange, a pawn or exchange offer to be judged sound or not, and a piece with no safe move (`src/chess/restricted.ts`). Sound exchange sacrifices that pass these rules are rare, about one in two hundred and fifty engine games, so there are two switches for a run that looks only for them: `--only exchange`, and `--starts 'c5.*O-O-O|O-O-O.*c5'` to play only from the openings whose text matches (here the Sicilians with castling on opposite sides, where the rate was several times higher). `--refine part-1.json --out fine-1.json` replays each sacrifice with the engine and keeps it only if it passes the final rules, storing the ten checked plies as the line. `--merge /tmp/psac/fine-*.json` writes the bank. The rules are in the header of the script and are repeated to the learner in the footnotes of the drills, so change both together: before the sacrifice material is level within a point; two moves into the engine’s line the material is gone; three, four and five moves in the giver is behind by exactly a pawn, or exactly the exchange (at most one pawn back); the best other move keeps the material; each side has three pieces or more; and no position repeats in the line. As with the other drills, the merge leaves out every position a lesson shows and every position of another practice set, so **run the merge again after changing a lesson of this module**.

   The practical decision drills of the fourth stage are built by `scripts/add-practical-practice.ts` in two steps. `--mine --seed 1 --games 300 --out /tmp/prac/part-1.json` plays engine games and looks at every quiet middlegame position for five things: one move or several, a quiet move that keeps a material advantage, a pawn to take or leave, two equal moves of which one leaves the opponent a single reply, and unlike material with one best move. `--only unbal,hold,cash` looks for those kinds alone and lets most positions go by without a search; `--only problems` looks only for “which move asks more” where the mover is worse, the scarcest kind. `--merge /tmp/prac/part-*.json` writes the bank: it drops positions that a lesson shows or another set uses, thins positions from the same game, balances the two decision sets half and half, and applies the fairness rules again (`cashFair`, `attacksPiece`), so a rule tightened in the script takes effect on positions already mined. The rules are in the header of the script, in the footnotes of the drills (`src/features/practice/practicalItems.tsx`, `PuzzlePlayer.tsx`) and in `tests/unit/practical-drills.test.ts`, which re-checks every stored position without the engine: change all three together.

   A band is marked `available` when every chapter has a lesson, `partial` when at least one whole module is written, and `outlined` otherwise (`src/content/bands.ts`). A module is either wholly written or wholly an outline; a unit test enforces both rules.
2. **Write the lesson file.**
3. **Validate:** `npm run -s validate:content -- --lesson <lesson-id>` (a few seconds).
4. **Fix the text to match the facts**, not the other way round. If the validator says your "mistake" loses nothing, the move is not a mistake.
5. **Play it** in the app (`npm run dev`), on a phone-sized window as well.
6. Before committing: `npm run validate:content` (all lessons, also rewrites `src/content/data/validation.json`) and `npm test`.

## A minimal lesson

```ts
import { b, defineLesson } from './_dsl';

export default defineLesson({
  id: 'b1-m3-forks',            // must match the chapter's lessonId in src/content/bands.ts
  band: 1, module: 'b1-m3', order: 1,
  title: 'Forks',
  summary: 'One or two sentences shown on the lesson card.',
  objectives: ['At least three things the learner will be able to do'],
  concepts: ['tactics.fork'],   // ids from src/content/concepts.ts; the first is the main one
  prerequisites: [],            // lesson ids
  minutes: 20, difficulty: 2,
  steps: [ /* see below */ ],
  misconceptions: [{ myth: '...', reality: '...' }],
  takeaways: ['Short lines for the summary card'],
  practice: { themes: ['fork', 'knight-fork'], count: 8 },   // follow-up drill from the practice bank
  related: ['b1-m3-pins'],
});
```

`defineLesson` marks the lesson `review: 'ai-authored-engine-verified'`. If a qualified person reviews a lesson, set `review: 'human-reviewed'` and name them in `source`.

## Positions

Every step may set `fen`. It can be a FEN string or a move list from the starting position (`'1.e4 e5 2.Nf3 Nc6'`).

**Write a book position as its moves, never as a diagram.** If a position comes from an opening, give `fen` as the move list from move one (`'1.d4 Nf6 2.c4 g6 3.Nc3 Bg7 ...'`). The openings check then compares it with the Lichess openings list (`tests/fixtures/openings`, 3,865 named lines) and records how far the list follows it and what it calls the opening. After adding or changing such a line, run `npm run check:openings` to read the result, then `npm run check:openings -- --write` to record it; `npm test` fails until that has been done, and it also fails if a diagram turns out to be a known opening position or if a step that speaks of a book line shows a diagram. Say in the lesson note how far the list reaches, because it stops early: moves beyond it are your recollection of theory, and the note has to say so.

**A position from a real game needs a published score.** Add the score and its source to `tests/fixtures/games/published.json` and the lesson steps to the table in `tests/unit/game-scores.test.ts`, which checks that every position those steps show occurs in the game.

**Practice from published games.** `scripts/add-master-practice.ts` reads the same file and keeps the positions in which the engine rates the move played with its best and few other moves are as good (the rules are at the top of the script). After adding a game, mine it and merge (`--mine`, then `--merge`); `--check` replays every stored position against the scores, and `tests/unit/master-practice.test.ts` does the same in the test run. To put a game under the drill of an idea, add its id to `MASTER_GAMES` in `src/content/practice.ts`. That grouping is a judgement, so the drill’s description must say what the games have in common in words that are true of every game listed. Nothing in this set explains a move: do not add hand-written reasons to it without checking each one against the engine’s lines.

**Preparation and technique.** The clock drill has no data of its own: `CLOCK` in `src/content/practice.ts` is built from the `crit` set of the practice bank, so adding positions to that set adds them to both drills, and `tests/unit/technique.test.ts` holds the rules (two equal halves, four or more equal moves in a routine position, a gap of 1.2 pawns in a critical one). The positions of the rook-against-pawn and rook-against-minor-piece lessons came from `scripts/authoring/minerp.ts` and `scripts/authoring/minerm.ts`, which generate random legal positions with that material and print those in which exactly one move keeps the result; each was then checked at depth 26 with `scripts/authoring/scout.ts` before it was used. Do not enter such positions from memory: several well-known ones written down that way turned out to be wrong when the engine looked at them. A book line that reaches a position by two routes is written as two move lists, and a unit test replays both to the same position.

**Practice for analysis and preparation (stage 6).** Four scripts, each with its rules and thresholds at the top and exported, so that `tests/unit/analysis-practice.test.ts` applies the same ones. `scripts/add-turning-practice.ts` (find the turning move), `scripts/add-resist-practice.ts` (the move that keeps you in the game) and `scripts/add-inferior-practice.ts` (worse: exchange or keep?) play new games between fallible engine players. Run one process per seed with a seed that has not been used, for example `npx tsx scripts/add-turning-practice.ts --mine --seed 7 --games 500 --out /tmp/turn/s7.json` (seeds 1 to 6 have been used for turning moves, 1 to 4 and 92 for the resist set, 1 to 8 for the exchange decisions), then `--merge /tmp/turn/s*.json`, which adds to the stored set (`--fresh` starts from nothing), and `--check`. For the exchange decisions add `--odds`, which removes one unmoved pawn of one side after the opening: without it the search finds almost nothing. Four processes on four cores find a turning move about every 30 games, a resist position about every 12 and an exchange decision about every 19. The merge of the turning moves keeps at most 30% of the set with the costly move in the same place, so adding stretches with the costly move last adds nothing until the other places grow. `scripts/add-transposition-practice.ts --write` rebuilds the transposition questions from the opening list in `tests/fixtures/openings` in a few seconds, with no engine, and `--check` replays them. None of the scripts says why an answer is right, so a lesson or a caption must not either unless the author has looked at the lines. Raise the `MIN` sizes in the unit test when a set grows.

**Practice for evaluation at the margin (stage 7).** One script, `scripts/add-margin-practice.ts`, finds the positions of both drills in the same games; its rules and thresholds are at the top and exported, and `tests/unit/margin-practice.test.ts` applies the same ones. A third of the games start from `QUEENLESS_STARTS` (openings in which the queens come off early), a third from `GAMBIT_STARTS` (a pawn given for a long time) and a third from the openings of the earlier searches; a unit test replays the two lists and checks that they are what they are called. Run one process per seed with a seed that has not been used (seeds 1 to 4 have been used), for example `npx tsx scripts/add-margin-practice.ts --mine --seed 5 --games 600 --out /tmp/mar/s5.json`, then `--merge /tmp/mar/s*.json`, which adds to the stored set (`--fresh` starts from nothing) and leaves out anything the current rules no longer allow, and `--check`. Four processes on four cores play about 33 games a minute and find a small-edge position about every 15 games and a compensation position about every 26. Three rules were added after looking at the first results and are worth keeping in any later change: each side must have enough pieces besides pawns (a rook or two minor pieces for the small edge, ten points for the compensation), because without that the compensation set fills with simple endings that are known draws a pawn down; in the compensation set none of the missing material may have come back at the end of the stored line, because a line that wins most of it back is a combination; and the stored line is cut where no capture has just been made and none comes next, so that the material count at its end means something. The drill texts quote the thresholds; if you change one, change the texts in `PracticePage.tsx`, `PuzzlePlayer.tsx`, `practice.ts` and the two lessons’ practice notes, and a unit test will tell you if the lesson note and the threshold disagree.

**Practice for coaching yourself (stage 7).** This module has no mined set and no script. `src/learning/leanings.ts` builds one table, `LEAN_TRUTH`, from the stored answers of eight earlier yes-or-no drills (position id, which of the eight questions, and whether the stored answer is yes), and `leanings()` reads a learner’s record against it, counting only the first answer to each position. A leaning is named only when both answers have been seen `LEAN_MIN_EACH` times and the two error rates differ by `LEAN_MARGIN`; both numbers are set by rule, and `tests/unit/coaching.test.ts` holds them to what the Progress page says. To add a ninth question, add its drill’s positions to `LEAN_TRUTH`, a row to `LEAN_AXES`, and its drill to `leanItems` in `PracticePage.tsx`, which builds the mixed drill. `MISTAKE_DRILL` in `src/learning/recommend.ts` pairs every mistake name with one drill; the test fails if a name has none or a drill does not exist.

**Practice for working with the engine (stage 7).** `scripts/add-short-practice.ts` finds the positions of “What the short search missed”; its rules and thresholds are at the top and exported, and `tests/unit/short-practice.test.ts` applies the same ones. Every search it makes starts with an empty memory (the engine is told a new game has begun), because a depth means nothing if the engine remembers an earlier, deeper search; keep that in any change. Run one process per seed with a seed that has not been used (seeds 1 to 4 have been used), for example `npx tsx scripts/add-short-practice.ts --mine --seed 5 --games 50 --out /tmp/short/s5.json`, then `--merge /tmp/short/s*.json`, which adds to the stored set (`--fresh` starts from nothing) and leaves out anything the current rules no longer allow, and `--check`. Four processes on four cores play 200 games in about eighteen minutes and keep a position about every two games. The same care applies when a lesson quotes an engine number: quote it with its depth, measure it with an empty memory, and where a number changes with depth say so (the validator found that the engine’s first choice at White’s 44th move in the rare-endings lesson is the move the lesson marks wrong at every depth up to 22; the step is now checked at depth 24 and tells the learner). Raise `MIN` in the unit test when the set grows.

**Practice for preventing plans (stage 6).** `scripts/add-prevent-practice.ts` plays new games between the same two fallible engine players and keeps positions for the drill “Stop his plan”; the rules and thresholds are at the top of the script and are exported, so that `tests/unit/prevent-practice.test.ts` applies the same ones. Run one process per seed, `npx tsx scripts/add-prevent-practice.ts --mine --seed 31 --games 600 --out /tmp/prevent/s31.json`, with a seed that has not been used (11 to 14 and 21 to 24 have), then `--merge /tmp/prevent/s*.json`, which adds to the stored set (`--fresh` starts from nothing), and `--check`. Four processes find about one position a minute on four cores. The script says nothing about how a move stops the plan, so a lesson or a caption must not either unless the author has looked at the lines. Raise `MIN_PREVENT` in the unit test when the set grows.

**Practice for calculation at depth (stage 6).** `scripts/add-deep-practice.ts` plays new games between two fallible engine players and keeps positions for two drills; the rules and thresholds are at the top of the script and are exported, so that `tests/unit/deep-practice.test.ts` applies the same ones. Mine with one process per seed: `npx tsx scripts/add-deep-practice.ts --mine --seed 1 --games 500 --out /tmp/deep/s1.json` (add `--only deep` or `--only first` to look for one kind; each process writes its file as it goes, so it can be stopped at any time). Deep lines are rare: four processes looking only for them found about fifty an hour, and move-order positions come about four times as fast. Then `--merge /tmp/deep/s*.json`, which leaves out plain forcing lines, positions that lie on the line of another, and more than three deep or two move-order positions from one game, and sets the rating by the rule in the script; and `--check`, which replays every stored position. The merge adds to what is already stored, because the part files of earlier runs are not kept in the repository; `--merge --fresh` starts from nothing, and should not be used without the old parts: the four positions of the deep-calculation lesson came from this search, the lesson says they are in the set, and a unit test fails if a merge loses them. The sentences shown after an answer are in `PuzzlePlayer.tsx` (`deep-why` and `first-why`) and say only what the script checked.

**Practice for expert calculation and defence.** `scripts/add-expert-practice.ts` searches the positions the practice bank already holds for four kinds of decision (the order of two moves, two captures on one square, a pawn that can take a pawn, and an exchange of equal pieces with a small advantage); the rules and thresholds are at the top of the script and are exported, so that `tests/unit/expert-practice.test.ts` applies the same ones. Mine in parts (`--mine --part 0/4 --out ...`, one process per part), then `--merge`, then `--check`. Two lessons quote how many positions of each answer the set holds; the unit test compares those sentences with the set, so after a new search change the sentences too. The “lost anyway” drill is a filter over the defending positions (`RESOURCE_DEFICIT` and `RESOURCE_FLOOR` in `src/content/practice.ts`) and needs no search.

**A step without `fen` continues from where the previous step ended**, after its accepted move and any reply. This is how a multi-move exercise is written. If a step needs to go back to an earlier position (for example a calculation step about a move that was just played), give it an explicit `fen`.

`orient: 'b'` shows the board from Black's side.

## Text and annotations

Text is written as beats. A beat is one sentence or short paragraph together with exactly the annotations that should be on the board while it is read:

```ts
b('The knight attacks the king and the rook at once.', 'R:d5>c7', 'R:c7>e8', 'R:c7>a8')
```

Annotation strings:

| String | Meaning |
|---|---|
| `G:g1>f3` | arrow from g1 to f3, tone G |
| `R:e5` | mark square e5 |
| `Y:d4,e4,d5,e5` | mark several squares |
| `P:f1>c4>f7` | a chained plan |
| `G@f3` | ring around the piece on f3 |
| `mob:c1` `ctrl:f3` | squares a piece can go to / controls (computed) |
| `atk:e5` `def:e5` | arrows from every attacker / defender of e5 (computed) |
| `hang:w` `loose:w` `pin:b` `esc:b` | pieces that can be won, undefended pieces, pins, king escape squares (computed) |
| `file:e` `rank:7` `pawns:w` | a file, a rank, a pawn skeleton |

Tones: **G** good, **R** danger, **B** control, **Y** key square, **P** plan. Each has its own icon in the app, so do not write text that depends on colour ("the red arrow"). Prefer the computed overlays where you can: they are derived from the position and cannot disagree with it.

## Step kinds

| `kind` | The learner… | Key fields |
|---|---|---|
| `explain`, `observe` | reads, beat by beat | `beats` |
| `demo` | watches one move and its consequences | `move`, `after`, `reply?`, `bad?` |
| `sequence` | watches several moves | `moves: [{ san, text, ann }]` |
| `move` | finds a move | `prompt`, `accept`, `wrong`, `otherwise`, `hints`, `ex`, `reply`, `check` |
| `squares` | taps squares or pieces | `what`, `answer`, `right`, `wrongText`, `revealAnn` |
| `choice` | answers a question | `options: [{ text, correct?, why }]` |
| `candidates` | compares listed moves | `moves: [{ san, verdict, text, line? }]` |
| `calc` | follows a line without seeing it played | `line`, `question`, `reveal` |
| `reason` | writes an explanation | `prompt`, `ideas`, `model` |
| `play` | plays the position out against the engine | `goal`, `tips`, `debrief` |
| `review` | sees the principle | `principle`, `points`, `exceptions` |

Add `transfer: true` to an exercise on a position the lesson has not shown before. Transfer exercises count more as evidence of mastery.

### The `move` step

```ts
{
  kind: 'move', title: 'Win the rook',
  fen: '…',
  prompt: 'White to play.',
  accept: [
    { san: 'Nc7+', text: 'Why it works, in terms of what the move attacks.', grade: 'best' },
    { san: 'Qd2',  text: 'Also fine, and why it is slightly less good.',    grade: 'good' },
  ],
  wrong: [
    { san: 'Nxf6+', text: 'Why it fails.', tag: 'tactical-oversight', line: 'Nxf6+ gxf6' },
    { san: 'h3',    text: 'Playable, but it misses the point.', tag: 'passive-play', soft: true },
  ],
  otherwise: 'Shown for any other move that is not sound.',
  hints: ['Where to look.', 'The idea.', 'The piece or square.'],   // at least three
  reply: { move: 'Kd8', beats: [b('The king must move.')] },         // the opponent's answer, played automatically
  check: 'top',
  ex: { quick: '…', purpose: '…', tactics: '…', alternatives: [...], pattern: '…', exceptions: '…', thinking: '…' },
}
```

Rules that keep exercises fair:

- **List every move you would accept from a student.** Chess rarely has one right answer. Moves you did not list are judged by the engine at run time and accepted when they are within 45 centipawns of the best (20 when `check` is `'unique'`), so a sound move is never rejected. The learner then sees a generic "also sound" message, which is why listing the likely ones with their own explanation is better.
- `check: 'unique'` means the accepted moves must clearly beat everything else. Use it for tactics with one solution. `check: 'top'` means they must be among the best. `check: 'none'` is for a judgement call you explain in the text, such as a first developing move; the engine fallback is then switched off, so list every move you accept.
- `depth: 18` (or more) on a move step or a candidates step checks that one step with a deeper search than the standard 14, from a clean engine. Use it only when the truth of the position needs it and you have looked at the position at that depth yourself: compensation for a pawn is the usual case, because a shallow search counts the pawn and sees little difference between the move that keeps the initiative and the moves that lose it. The Marshall Attack steps of `b4-m4-initiative` are the example; the lesson says in its text that its verdicts need a deep search. The other case is a claim that two or three moves are equal: the first candidates step of `b4-m5-plans` compares three moves that are within a fifth of a pawn at depth 18 and further apart at 14. A step never asks for a shallower search than the standard one.
- `wrong` entries must really be worse. Mark a move `soft: true` when it is a matter of principle and the engine barely objects.
- `mateIn: 1` asserts that the accepted move mates in that many moves.
- `ex` is the move explanation shown after solving. `quick` is always shown; the other fields appear at the "full" and "deep" settings. Fill in what is useful for this move and leave the rest out.

### `play` steps

`goal.type` is `mate`, `promote`, `win-material`, `draw` or `hold`, with `maxMoves`. The opponent is the engine. The validator checks that the goal is achievable from the starting position.

## What the validator checks

`scripts/validate-content.ts` compiles every lesson and then asks Stockfish about every claim:

| Claim | Error when | Warning when |
|---|---|---|
| accepted move graded `best` | it loses more than 90 centipawns | more than 45 |
| accepted move graded `good` | more than 140 | more than 90 |
| `wrong` move (not `soft`) | it loses less than 25 | |
| `check: 'unique'` | | another move is nearly as good, or also mates |
| `mateIn: n` | there is no mate in n | |
| candidate or alternative called `best` / `good` | | it loses more than 45 / 90 |
| candidate called `inferior` / `mistake` | | it loses less than 15 / 70 |
| `play` goal | the position is not winning (or not holdable) enough | |
| any move or line | it is illegal | |
| `move` step | | fewer than three hints |

It also validates the opening lines, the model games and the starting assessment. To check one opening study on its own, run `npm run -s validate:content -- --lesson opening:<id>` (for example `opening:french`): every move of the line must be within 1.1 pawns of the engine's first choice (a warning above 0.6), and every line under `mistakes` must reach the advantage given in `by` for the side named in `better`.

An opening lesson (module `b2-m4`) takes its practice from the study of the same opening: set `practice.themes` to `['opening-line:<study id>']`, and make the lesson's first concept the same as the study's first concept, so that a passed run of the line is credited to the lesson's opening. A study with `mainSide: 'b'` is practised from Black's side. Results are written to `src/content/data/validation.json`, and a unit test fails if any lesson is missing from that file or has errors.

An endgame lesson (modules `b2-m5`, `b3-m5` and `b4-m6`) takes its practice from an exercise in `src/content/endgames.ts`: set `practice.themes` to `['endgame-drill:<exercise id>']` and `practice.count` to the number of starting positions. An exercise lists `starts`, each with a position and, where it differs from the exercise, the side the learner plays, the goal (`win`, `draw`, `promote` or `mate`), the move limit and, for `win`, how much material must be gained (`gain`, in pawns; the default is 3). Use positions that differ from the lesson's own, so that the practice is transfer and not recall. The third stage is a partial exception: where the position itself is what has to be learned (Lucena, Philidor), the exercise starts from it and then adds starts that differ, such as another pawn, an earlier moment, or the defender's side. If the last phase of a win needs a technique from a later stage, give the start `pawnTo` (a rank counted from the learner's side) and `after` (one sentence on what comes next): the exercise then ends when a pawn stands on that rank with the win intact. After changing an exercise, run `npm run build && npm run test:endgames`, which plays every position of the second, third and fourth stages in the real app with the engine as the learner (`ENDGAME_BAND=4` or `ENDGAME_ONLY=<id>` to run part of it). A `draw` start needs the engine’s own count to be level or close to it, so a fortress that the engine scores as a large advantage cannot be an exercise, however well known it is; the fourth-stage lesson on fortresses says this in its text. If the engine at depth 18 cannot finish a `win` inside the limit there, a learner will not either: lower `gain` so that the attempt ends when the game is decided, or choose a clearer position. `npm run -s validate:content -- --lesson endgame:<id>` checks one exercise and prints the engine's own play: every start must be rated won (at least +3.0) or holdable (no worse than −0.9) at depth 20, the engine must reach the goal against itself, and the move limit should leave about a third more moves than the engine needed.

Positions with only kings and pawns are searched to depth 22 instead of 14, because a pawn ending is often a race that a shallow search cannot see to the end. Every lesson, study and exercise is checked from a clean engine, so a single-lesson run and the full run give the same result.

Two things the validator cannot do: it cannot tell whether your explanation of *why* is right, and it cannot tell whether the example teaches the idea well. Read your own text against the board. The most common mistake while writing this course was a confident sentence about a position that the engine line did not support.

## Style

- Explain in terms of purposes and consequences: what the move attacks, what it stops protecting, which line it opens, what the opponent wants.
- Short sentences. One idea per beat. Plain words; introduce a term with its meaning.
- Say when a rule has exceptions, and show one.
- Wrong-move text should say what the move overlooks, not that the learner was careless.
- Never promise a rating.

## Adding a band

`src/content/bands.ts` already lists bands 2 to 7 with modules and chapter titles. To make a chapter playable, give it a `lessonId` and add the lesson file. `npm run dev` regenerates the lesson index. The Learning Path, dashboard, prerequisites, mastery tracking and recommendations pick the lesson up without further changes. New ideas need an entry in `src/content/concepts.ts`.

## Practice bank

- `npm run generate:practice` regenerates the built-in bank by simulating games with the engine and composing pattern positions. It takes a long time and replaces `src/content/data/practice.generated.json`.
- `npm run import:lichess -- path/to/lichess_db_puzzle.csv --min 700 --max 1500 --count 3000` adds positions from real games from the free Lichess puzzle database. They are kept in a separate file and labelled with their source in the app.

import { b, defineLesson } from './_dsl';

// The stretch is from a game the engine played against itself (it is in the "find the turning move" drill) and stands
// in for one of the learner's own games. The advice on preparation is a set of rules of thumb, and the lesson says so.
const STRETCH = '4k3/4b3/p3p2r/8/4p1B1/1P2P3/P2RK1RP/2r5 w - - 0 40';
const BEFORE_ERROR = '4k3/4b3/p3p2r/8/3Rp1B1/1P2P3/P5RP/2r2K2 w - - 4 42';

export default defineLesson({
  id: 'b6-m3-self', band: 6, module: 'b6-m3', order: 4,
  title: 'Analysing your own games and preparing for an event',
  summary: 'Your own games are the only material written about your own mistakes. This lesson gives an order for going through them: by hand first, then the engine, then a name for each mistake and a count of the names. The count becomes a short plan for the weeks before a tournament, and a shorter one for the hours between rounds. The example game is from the engine’s own play and stands in for one of yours.',
  objectives: [
    'Go through your own game by hand before the engine, and write down what you were thinking at the moments that mattered',
    'Find the move that turned the game, and the move you should have played, before you are shown either',
    'Name each mistake in a sentence of your own that you could act on, and file it under a kind',
    'Count the kinds over many games and train the largest one',
    'Prepare for an event from that count, and keep the engine out of the time between rounds',
  ],
  concepts: ['analysis.self'],
  prerequisites: ['b6-m3-inferior'],
  minutes: 30, difficulty: 2,
  steps: [
    {
      kind: 'explain', title: 'The order of work',
      fen: STRETCH,
      beats: [
        b('A master game shows you what good play looks like. Your own games show you what you actually do. Most players look at them once, with the engine running, see a red mark and move on. Nothing changes.'),
        b('The order that changes something has four parts. First, the same day and by hand: at the three or four moments that mattered, write what you were thinking. Only you know that, and you will have forgotten it in a week.'),
        b('Second, still by hand: say where the game turned and what you should have played. Third, the engine: check both. Fourth, give the mistake a name you could act on, and add it to a count.'),
        b('We will do it once on a short stretch. It is from a game the engine played against itself. Imagine it is yours and you had White. The engine calls this position level.'),
      ],
    },
    {
      kind: 'sequence', title: 'Five moves of your game',
      fen: STRETCH,
      beats: [b('Play through White’s next five moves and Black’s replies. At the end, look at what has gone.')],
      moves: [
        { san: 'Rd4' },
        { san: 'Rc2+' },
        { san: 'Kf1' },
        { san: 'Rc1+' },
        { san: 'Bd1' },
        { san: 'Bf6' },
        { san: 'Rdd2' },
        { san: 'Bc3' },
        { san: 'Ke2' },
        { san: 'Bxd2', text: 'White has lost a rook for a bishop. The engine now gives Black about two and a half pawns.', ann: ['R:d2'] },
      ],
    },
    {
      kind: 'choice', title: 'By hand: where did it turn?',
      fen: STRETCH,
      prompt: 'No engine yet. Which of White’s five moves lost the exchange?',
      options: [
        { text: 'The first, the rook to d4: it left the second rank.', why: 'The engine rates that move level with its first choice. The rook check that followed could be answered safely.' },
        { text: 'The second, the king to f1: it walked into another check.', why: 'It did allow another check, and that check could still be answered safely in three ways. The engine rates the king move within a tenth of a pawn of its first choice.' },
        { text: 'The third, the bishop to d1: it blocked the check.', correct: true, why: 'Yes. Before it the count was level, and after it Black was two pawns better. On d1 the bishop cannot move while the black rook stands on c1, and only the rook on d4 guards it.' },
        { text: 'The fourth, the rook back to d2: it stepped into the bishop’s attack.', why: 'By then the damage was done. The rook had to keep guarding the bishop on d1, and every square from which it could do so was within reach of Black’s bishop. The engine rates this as White’s best move at that point.' },
      ],
    },
    {
      kind: 'move', title: 'By hand: what should you have played?',
      fen: BEFORE_ERROR,
      prompt: 'This is the position before the mistake. White is in check from the rook on c1. Find a way out of the check that leaves nothing pinned.',
      accept: [
        { san: 'Kf2', text: 'The king steps off the first rank and nothing is pinned. The engine calls it level.', grade: 'best' },
        { san: 'Ke2', text: 'Also level on the engine’s count. The rook checks again from c2 and White’s rook blocks on d2, where it is guarded by the king.', grade: 'good' },
        { san: 'Rd1', text: 'Also level. The rook blocks instead of the bishop, the bishop on g4 guards it, and if the rooks are exchanged nothing is left pinned.', grade: 'good' },
      ],
      wrong: [
        { san: 'Bd1', text: 'The move played. The bishop is pinned to the king by the rook on c1 and has one guard, the rook on d4. Black’s bishop attacks that rook from f6 and again from c3, and it runs out of squares.', tag: 'missed-threat', line: 'Bd1 Bf6 Rdd2 Bc3' },
      ],
      otherwise: 'There are four legal moves, and the engine rates three of them level. The fourth is the one that was played.',
      hints: ['White can move the king or put a piece in the way.', 'A piece that blocks a check on the first rank is pinned. The king is not.', 'Kf2.'],
      check: 'top',
    },
    {
      kind: 'choice', title: 'Give it a name',
      fen: BEFORE_ERROR,
      prompt: 'The engine has confirmed your two answers. Now the part it cannot do. Which of these is a useful name for the mistake?',
      options: [
        { text: '“A blunder.”', why: 'That is a grade. It tells you how much the move cost and nothing about what to do differently next time.' },
        { text: '“I answered a check by putting a piece in the way and did not ask what that piece could do afterwards.”', correct: true, why: 'Yes. It is a sentence about a habit, and a habit can be trained: before blocking a check, ask whether the blocker is now pinned and what guards it. The app’s own review would file this move under “Positional misjudgement”, its label for a move that loses ground without an immediate capture. That label is where sorting starts. Your sentence is what you take to the next game.' },
        { text: '“I was unlucky: the bishop manoeuvre was hard to see.”', why: 'Black needed two obvious attacking moves. And a name that puts the cause outside you leaves you nothing to train.' },
        { text: '“I should have calculated deeper.”', why: 'No depth was needed. One question at the first move would have done it: can the piece I am putting on d1 move again? Asking for more calculation in general is a wish. Asking one named question is a habit you can check.' },
      ],
    },
    {
      kind: 'explain', title: 'What only you can write',
      fen: BEFORE_ERROR,
      beats: [
        b('The board cannot tell you why you played the bishop there. Perhaps you wanted to keep the king near the centre. Perhaps you had two minutes left. Perhaps you saw the pin and thought the rook could hold it.'),
        b('Those are three different mistakes with the same move, and they need three different cures. This is why the hand pass comes first, on the day of the game. Write one line for each moment: what I was thinking, and how long I took.'),
        b('The app helps with the rest. On the Game Analysis page you can paste a game, have the engine review it, and start a guided review: at each of your costly moves it asks you for a better one before it shows its own, and it can save the moment to your Notebook under a label.'),
        b('The labels are sorted by what happened on the board: a threat allowed, a tactic missed, a piece left hanging, an unfavourable exchange and so on. The Progress page counts them under “Mistake patterns”. The count is the point of the whole exercise.'),
      ],
    },
    {
      kind: 'choice', title: 'From a count to a plan',
      fen: STRETCH,
      prompt: 'An example. You have reviewed your last twenty games, and the costly moves sort like this: allowed the opponent’s threat, nine; missed a tactic of your own, four; endgame technique, three; opening, two; unfavourable exchange, two. A tournament is two weeks away. Where does most of your training time go?',
      options: [
        { text: 'A new opening: a surprise is worth half a point.', why: 'Two of your twenty costly moves came from the opening. Even a perfect new opening leaves the other eighteen where they were, and a new opening two weeks before an event is itself a source of mistakes.' },
        { text: 'The largest kind: threats you allowed.', correct: true, why: 'Yes. Nine of twenty is nearly half. The cure is a habit, not knowledge: before every move, what does his last move threaten, and what will he threaten after mine? The drills for it are in the app from the first stage on, and you can also practise it in every training game by writing his threat down before you move.' },
        { text: 'Endgames, because endgames decide tournaments.', why: 'Three of twenty. Endgame work is never wasted, but your games are not being lost there. Train what your own count shows, not what a saying recommends.' },
        { text: 'Everything a little, to stay sharp.', why: 'Spreading the time evenly gives the kind that costs you nine games the same attention as the kind that costs you two. The count exists so that you do not have to.' },
      ],
    },
    {
      kind: 'explain', title: 'Before the event',
      fen: STRETCH,
      beats: [
        b('Preparation for a tournament is mostly a matter of not adding anything. What follows is a set of rules of thumb. They are common advice and they were not measured.'),
        b('Check the repertoire for holes, as in the lesson before last: for each of the opponent’s reasonable third moves, do I have a line? Fill the holes with something modest. Do not change the openings you know.'),
        b('Take the two largest kinds from your count and give them most of the time. One sentence each, written where you will see it before every game.'),
        b('Decide how you will use the clock. The fifth stage has a lesson on where the time should go. Decide it now, because a plan made at the board in time trouble is not a plan.'),
        b('In the last two days, nothing new. Solve easy positions quickly to feel sharp, and sleep.'),
      ],
    },
    {
      kind: 'choice', title: 'Between rounds',
      fen: STRETCH,
      prompt: 'You have lost the morning game and the next round starts in two hours. What do you do with the game you just lost?',
      options: [
        { text: 'Run the engine over all of it at once, to know the truth.', why: 'The engine will show you every move you missed, and you will carry the list into the next round. It cannot tell you what you were thinking, which is the one thing that will be gone by this evening.' },
        { text: 'Write the hand notes for two or three moments, then put it away until the event is over.', correct: true, why: 'Yes. What you were thinking and how long you took can only be written now. Everything the engine has to say will still be true next week. Then eat, walk and come to the board with one game to play, not two.' },
        { text: 'Prepare a new line against the next opponent in the time available.', why: 'Two hours is enough to half-learn something. Check that your existing lines cover what he plays, if you know it, and leave it there.' },
        { text: 'Nothing: forget it and never look at it again.', why: 'Forgetting it for the afternoon is right. Never looking at it is how the same mistake comes back in the next tournament. A lost game is the most useful one you have.' },
      ],
    },
    {
      kind: 'reason', title: 'Your own routine',
      fen: BEFORE_ERROR,
      prompt: 'Write the routine you will follow after your next serious game, in the order you will do it.',
      ideas: [
        { label: 'Same day, by hand: what I was thinking', keywords: ['same day', 'by hand', 'thinking', 'thought', 'notes', 'without the engine', 'no engine', 'before the engine'] },
        { label: 'Find the turning move and the better move myself', keywords: ['turning', 'turned', 'where', 'better move', 'should have', 'myself', 'guess', 'first'] },
        { label: 'Then the engine, to check', keywords: ['engine', 'check', 'compare', 'confirm', 'review'] },
        { label: 'Name the mistake in a sentence about a habit', keywords: ['name', 'sentence', 'habit', 'kind', 'label', 'why'] },
        { label: 'Count the kinds and train the largest', keywords: ['count', 'tally', 'largest', 'most common', 'pattern', 'train', 'plan'] },
      ],
      model: 'On the day of the game, before any engine, I write what I was thinking at the three or four moments that mattered and how long I took. Then I say where the game turned and what I should have played. Only then do I run the engine and compare. For each costly move I write one sentence about the habit behind it, and file it under a kind. Every twenty games or so I count the kinds, and the largest one gets most of my training time until it is no longer the largest.',
    },
    {
      kind: 'review', title: 'What to keep',
      fen: STRETCH,
      principle: 'Go through your own games by hand first and with the engine second, give every costly move a name you could act on, count the names, and train the largest. Before an event add nothing new; between rounds write your notes and leave the engine for later.',
      points: [
        'Only you know what you were thinking. Write it the same day.',
        'Find the turning move and the better move yourself before the engine shows them.',
        'A grade is not a name. “I blocked a check without asking what the blocker could do next” is a name.',
        'The app’s labels sort mistakes by what happened on the board. They start the sorting. Your sentence finishes it.',
        'Train what your own count shows. Nine of twenty outweighs any saying.',
        'Before an event: holes in the repertoire, the two largest kinds, a plan for the clock, and nothing new.',
        'Between rounds: notes, food, rest. The engine will say the same thing next week.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'Analysing a game means running the engine over it.', reality: 'The engine tells you which move was wrong and which was right. It cannot tell you what you were thinking, and the thought is what has to change. That part is done by hand, first.' },
    { myth: 'I lose because I do not know enough.', reality: 'Count before you decide. In the example tally nearly half the costly moves were threats allowed, which is a habit and not a gap in knowledge. Your own count may say something else; the point is to have one.' },
    { myth: 'The last days before a tournament are for learning something new.', reality: 'As a rule of thumb, they are for making what you already do more reliable: holes filled modestly, the two largest kinds of mistake in front of you, and sleep.' },
  ],
  takeaways: [
    'By hand first, engine second.',
    'Name the habit, not the grade.',
    'Count the kinds; train the largest.',
    'Before an event, nothing new.',
    'Between rounds: notes, then rest.',
  ],
  practice: { themes: ['turning-point'], count: 6, note: 'Six stretches from the “find the turning move” drill, the same drill as the first lesson of this module, used differently. After each answer, before you go on, give the mistake a name in one sentence about a habit. Then do the real exercise: paste one of your own games into the Game Analysis page and go through it in the order of this lesson.' },
  related: ['b6-m3-model', 'b5-m3-clock'],
});

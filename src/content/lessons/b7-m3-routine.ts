import { b, defineLesson } from './_dsl';

// The two positions are from games the engine played against itself: the first is in the drill "Ahead in material: the
// careful move" (b4-m5), the second in "Stop his plan" (b6-m2). The numbers quoted "at depth 18" were measured with this
// app's engine and an empty memory before each search.
// The counts in this lesson are invented and are called invented where they appear. The routine itself, how long to train
// one thing and how many games to wait before looking again, is rule of thumb, and the lesson says so.
const HOLD = '8/1rB3R1/2p5/2P3pk/PP3p2/2r2b1P/5K2/R7 w - - 4 42';
const PREVENT = '8/8/8/P4Rpk/3K4/5P2/8/5r2 b - - 4 57';

export default defineLesson({
  id: 'b7-m3-routine', band: 7, module: 'b7-m3', order: 5,
  title: 'Coaching yourself',
  summary: 'A coach does four things for a player: watches the games, names what goes wrong, sets the work, and looks again later. This lesson turns those into a cycle you can run alone with the tools of this app: play, go through the game by hand, check it, name each mistake, count the names, train the largest for a few weeks, and count again. It is the last lesson of the course, and it is about what to do when there are no more lessons.',
  objectives: [
    'Run a cycle of play, review, naming, counting, training and counting again without a coach',
    'Read the counts on the Progress page and choose one thing to train from them',
    'Use the drill that asks the question a kind of mistake got wrong',
    'Read your confidence against your results, and act on a difference',
    'Look again after a few weeks, and judge a change by the number of games behind it',
  ],
  concepts: ['self.coaching'],
  prerequisites: ['b7-m3-psychology'],
  minutes: 30, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'What a coach does',
      fen: HOLD,
      beats: [
        b('A coach does four things for a player. He watches the games. He names what goes wrong. He sets the work. And some weeks later he looks again.'),
        b('You can do all four yourself. This lesson puts them in a cycle: play, go through the game by hand, check it with the engine, give each mistake a name, count the names, train the largest, count again.'),
        b('The first four parts you met in the lesson on analysing your own games. This lesson is about the last three: reading the count, choosing the work, and looking again.'),
        b('The cycle is a way of working, not a fact about chess. How many weeks and how many games are rules of thumb. The tools named here are real parts of this app.'),
      ],
    },
    {
      kind: 'choice', title: 'Reading the count',
      fen: HOLD,
      prompt: 'An invented count, to practise reading one. After thirty reviewed games the Mistake patterns tab of the Progress page shows: Failed to convert 14, Missed the opponent’s threat 9, Calculation error 8, Opening principle 2. You have about four hours a week. What do you train for the next three weeks? This is a rule of thumb, not something an engine can check.',
      options: [
        { text: 'A little of each, in proportion to the counts.', why: 'Four hours spread over four subjects is an hour each, and after three weeks you will not be able to say what changed. One thing at a time lets you see whether the work did anything.' },
        { text: 'Converting, and little else: it is the largest count. Keep the reviews that fall due and leave the rest for the next round.', correct: true, why: 'Yes. The largest count is where the most games are being lost, and one subject for three weeks is enough work to show up in the next count.' },
        { text: 'Openings. Every game starts with one.', why: 'The count says two mistakes in thirty games. That is the smallest number on the list.' },
      ],
    },
    {
      kind: 'move', title: 'The drill for it',
      fen: HOLD,
      prompt: 'Under the chart, the tab now gives a drill for each of the three largest counts. For “Failed to convert” it is “Ahead in material: the careful move”. This is a position from that drill. White is a pawn up and to move. Find the careful move.',
      accept: [
        { san: 'Be5', text: 'The bishop stood between the two rooks on the seventh rank and could not leave it without exposing the rook on g7. From e5 it guards that rook and attacks the one on c3. In the engine’s line the rooks and the bishops are exchanged and White is left a pawn up in a rook ending, which it counts as about three pawns at depth 18.', grade: 'best' },
      ],
      wrong: [
        { san: 'Rh7+', text: 'The check looks active. The king steps to g6, the rook checks again, and nothing has changed. At depth 18 the engine calls it level: the extra pawn has been given away for two checks.', tag: 'conversion', line: 'Rh7+ Kg6 Rg7+' },
      ],
      otherwise: 'The bishop on c7 is attacked, and if it leaves the seventh rank the rook on g7 is attacked instead. One bishop move solves both. At depth 18 it is almost three pawns better than any other move.',
      hints: ['The bishop on c7 is attacked by the rook on b7.', 'Find a square from which the bishop guards g7.', 'Be5.'],
      check: 'unique', depth: 18,
    },
    {
      kind: 'choice', title: 'Confidence against results',
      fen: HOLD,
      prompt: 'Next to the mistake chart is “Confidence calibration”: how often you were right when you said you were certain, fairly sure, or unsure. Another invented reading: certain, right 62% of the time over 40 answers; unsure, right 58% over 35 answers. What does it say?',
      options: [
        { text: 'That you are accurate about your own play: certain and unsure come out about the same.', why: 'About the same is the problem. If being certain made you no more likely to be right, your certainty is not telling you anything.' },
        { text: 'That your feeling of certainty carries almost no information, so a move you feel sure of needs the same check as any other.', correct: true, why: 'Yes. Four points of difference between certain and unsure is close to none. Until the gap opens, the practical step is a short safety check before every move, sure or not.' },
        { text: 'That you should answer more slowly.', why: 'The reading says nothing about speed. It compares what you felt with what happened.' },
      ],
    },
    {
      kind: 'move', title: 'A second drill', orient: 'b',
      fen: PREVENT,
      prompt: 'The second largest count was “Missed the opponent’s threat”, and its drill is “Stop his plan”. This position is from that drill. Black is a pawn down. If it were White’s move he would push the a-pawn. Find Black’s move.',
      accept: [
        { san: 'Kg6', text: 'The pawn on g5 was pinned against the king. Now the king guards it and attacks the rook, which nothing defends. Wherever the rook goes, Black takes the pawn on f3, and at depth 18 the engine calls the ending level.', grade: 'best' },
      ],
      wrong: [
        { san: 'Rd1+', text: 'The check drives the king towards its a-pawn and leaves everything else as it was. White keeps both pawns and the engine gives him two and a half.', tag: 'missed-threat', line: 'Rd1+ Kc4 Kg6 Rb5' },
        { san: 'Kh6', text: 'This also leaves the pin, but it attacks nothing, and the a-pawn advances. The engine gives White more than three pawns.', tag: 'missed-threat', line: 'Kh6 a6' },
      ],
      otherwise: 'White’s rook is pinning the g-pawn and nothing guards it. One king move uses that. At depth 18 it is two and a half pawns better than any other move.',
      hints: ['What guards the white rook on f5?', 'Your king can attack it and step out of the pin in one move.', 'Kg6.'],
      check: 'unique', depth: 18,
    },
    {
      kind: 'explain', title: 'A third count',
      fen: PREVENT,
      beats: [
        b('The mistake chart counts what went wrong on the board. A second table on the same tab counts something else: on yes-or-no decisions, which way your wrong answers fall. You met it in the lesson on personal biases.'),
        b('The two answer different questions. The chart says what to train. The table says in which direction to distrust yourself while you play.'),
        b('Further up the Progress page, “Ideas and mastery” shows which ideas of the course are due for review. Reviews that fall due are the part of the week that keeps old work from fading. Do them before the new work, and keep them short.'),
      ],
    },
    {
      kind: 'choice', title: 'Looking again',
      fen: PREVENT,
      prompt: 'Three weeks have passed, and you have played and reviewed ten more games. Still invented numbers: “Failed to convert” was 14 in the first thirty games and is 2 in these ten. What now? A rule of thumb again.',
      options: [
        { text: 'The problem is solved. Drop the drill and never return to it.', why: 'Ten games are few. Two in ten is less than fourteen in thirty, and it could also be a quiet run.' },
        { text: 'It has probably improved. Move the main work to the next largest count, keep this drill among the reviews, and look at the number again after twenty more games.', correct: true, why: 'Yes. Fourteen in thirty is about one game in two, and two in ten is one game in five. That is a real difference on a small number of games: enough to move on, not enough to forget about.' },
        { text: 'Ten games prove nothing, so carry on exactly as before for another three weeks.', why: 'The count did fall by more than half per game. Waiting for certainty means never changing the work.' },
      ],
    },
    {
      kind: 'explain', title: 'A week, and the end of the course',
      fen: PREVENT,
      beats: [
        b('A week on four hours might look like this, as a rule of thumb to adjust to the time you have. Two slow games, each gone through by hand the same day and checked with the engine afterwards. One session on the drill for your largest count. The reviews that fell due. Half an hour on the file for one opening line.'),
        b('Every third or fourth week, read the Progress page before you plan the next weeks: the mistake chart, the table of leanings, the calibration. Change one thing at most.'),
        b('The stage check for this stage works the same way on the course itself. It mixes positions from the drills of all three modules and asks for 70% unaided over at least twelve questions, together with finished lessons and ideas confirmed after a delay.'),
        b('There is no stage after this one. A rating range in this course was always a milestone and never a promise, and what comes next is your own games, counted honestly.'),
      ],
    },
    {
      kind: 'reason', title: 'Your next three weeks',
      fen: HOLD,
      prompt: 'Describe your own next three weeks: what you will count, the one thing you will train, and when and how you will look again.',
      ideas: [
        { label: 'Play and review games, by hand first', keywords: ['games', 'play', 'review', 'by hand', 'analyse', 'analyze', 'go through'] },
        { label: 'Read a count and pick the largest', keywords: ['count', 'largest', 'most', 'biggest', 'chart', 'progress', 'tally'] },
        { label: 'One subject, with its drill', keywords: ['one', 'single', 'drill', 'train', 'focus', 'only'] },
        { label: 'Look again after a set time, and mind the number of games', keywords: ['again', 'weeks', 'after', 'compare', 'recount', 'games', 'check'] },
      ],
      model: 'Two slow games a week, each gone through by hand the same evening and then checked on the analysis board, with every mistake given a name. After the first week I read the mistake chart on the Progress page and take the largest count as the one subject for the three weeks; I do its drill twice a week and the reviews that fall due before it. At the end of the third week I read the chart, the table of leanings and the calibration again, compare the count per game with the earlier one, and remember that six games are few. Then I either move to the next largest count or stay one more round.',
    },
    {
      kind: 'review', title: 'What to keep',
      fen: HOLD,
      principle: 'Count what goes wrong, train the largest thing, and count again. Change one thing at a time.',
      points: [
        'The cycle: play, by hand, engine, name, count, train, count again.',
        'The mistake chart says what to train. The table of leanings says which way to distrust yourself.',
        'One subject for a few weeks shows up in the next count. Four subjects at once do not.',
        'If certain and unsure come out the same, check every move the same way.',
        'Judge a change by the number of games behind it.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'Improvement comes from studying whatever is most interesting.', reality: 'It comes soonest from the largest count, which is rarely the most interesting subject.' },
    { myth: 'A good week proves the training worked.', reality: 'A handful of games can go either way. Compare the count per game and look at how many games it rests on.' },
    { myth: 'Without a coach there is no one to set the work.', reality: 'The count sets the work. Your part is to keep it honest and to read it.' },
  ],
  takeaways: [
    'Count, train the largest, count again.',
    'One thing at a time.',
    'Rating ranges are milestones. Your own games are the measure.',
  ],
  practice: { themes: ['lean-check'], count: 16, note: 'This lesson has no drill of its own: its practice is the routine. The Mistake patterns tab of the Progress page gives a drill for each of your three largest counts once you have reviewed games. Until then, the mixed drill “Yes or no: eight kinds of decision” fills the table of leanings.' },
});

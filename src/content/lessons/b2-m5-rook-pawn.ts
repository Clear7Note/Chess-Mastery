import { b, defineLesson } from './_dsl';

export default defineLesson({
  id: 'b2-m5-rook-pawn', band: 2, module: 'b2-m5', order: 6,
  title: 'Rook and pawn against rook: where is the king?',
  summary: 'A rook and one pawn against a rook is the ending you will reach most often, and most of the time one question settles it: can the defending king get in front of the pawn? This chapter gives you the drawing method when it can, and shows why the game is lost when it is cut off.',
  objectives: [
    'As the defender, put the king in front of the pawn at the first opportunity',
    'Hold the draw with the rook on the third rank, and switch to checks from behind when the pawn advances',
    'Avoid the check from the front that drives the enemy king forward',
    'As the attacker, cut the defending king off along a file and keep it cut off',
    'Advance king first and pawn second, and walk towards a checking rook',
  ],
  concepts: ['endgame.rook-pawn', 'endgame.rook-activity', 'endgame.rook-behind'],
  prerequisites: ['b2-m5-rook-behind'],
  minutes: 28, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'One question',
      fen: '8/2k5/8/3KP3/8/8/r7/7R b - - 0 1',
      beats: [
        b('White has a rook and a pawn, Black only a rook. The pawn is on the fifth rank with its king beside it.', 'Y:e5'),
        b('In this ending material tells you very little. What matters is the square in front of the pawn where it wants to queen, and which king controls it.', 'Y:e8'),
        b('If the defending king stands in front of the pawn, the game is normally a draw. If it is cut off from the pawn, the game is normally lost.'),
        b('Here the black king is close, one file away, and it is Black’s move. He has one chance to get in front.', 'G:c7>d7>e8'),
      ],
    },
    {
      kind: 'move', title: 'Get in front',
      orient: 'b',
      prompt: 'You are Black. If you waste this move, White plays Rc1 or Ke6 and your king is shut out for good. Black to play.',
      accept: [
        { san: 'Kd7', text: 'Towards the pawn’s path. Next the king goes to e7 or e8 and stands in front of the pawn, and that position is a draw.', grade: 'best' },
        { san: 'Ra6', text: 'The rook takes the sixth rank, so the white king cannot come forward to e6, and next move your king steps to d7. This holds too, and you will see this rook move again in a moment.', grade: 'best' },
      ],
      wrong: [
        { san: 'Kb6', text: 'Away from the pawn. White’s rook takes the c-file, and your king can never cross it to get back.', tag: 'endgame-technique', line: 'Kb6 Rc1 Rd2+ Ke6' },
        { san: 'Rd2+', text: 'The check only helps White. His king goes forward to e6, where it wants to be, and your king is now shut out from the front of the pawn.', tag: 'endgame-technique', line: 'Rd2+ Ke6 Rd3 Ke7' },
        { san: 'Ra5+', text: 'The check only helps White. His king goes forward to e6, where it wants to be, and your king is now shut out from the front of the pawn.', tag: 'endgame-technique', line: 'Ra5+ Ke6 Kd8 Rh8+' },
      ],
      otherwise: 'You have one move before the door closes. Where does your king have to be?',
      hints: ['The pawn will queen on e8.', 'Your king is two steps from that square.', 'King to d7.'],
      check: 'top',
      ex: {
        quick: 'In rook and pawn against rook, the defender’s first duty is to get the king in front of the pawn.',
        opponent: 'White wants to cut your king off with the rook or with his own king. Checks from you help him do it.',
        thinking: 'Before any check, ask where the checked king will go. If it goes where it wanted to go, do not give the check.',
      },
    },
    {
      kind: 'explain', title: 'The third-rank defence',
      fen: '3k4/R7/8/3PK3/8/8/8/7r b - - 0 1',
      beats: [
        b('The black king is in front of the pawn. That is the first half of the defence. Now the white king wants to come to the sixth rank, where it would threaten mate on the back rank.', 'R:e5>e6', 'R:a7>a8'),
        b('The second half is a rook move. Black puts the rook on **his third rank**, the sixth rank of the board. The white king cannot cross a rank the rook controls.', 'G:h1>h6', 'Y:a6,b6,c6,d6,e6,f6,g6'),
        b('The rook then simply stays there. White’s only try is to push the pawn onto that rank.'),
        b('That push has a cost. As long as the pawn is on d5, the king could hide in front of it on d6, where a rook checking from behind on the d-file cannot reach it. Once the pawn itself stands on d6, that shelter is gone. Then the rook goes to the far end of the board and checks from behind.', 'Y:d6'),
      ],
    },
    {
      kind: 'move', title: 'Set it up',
      orient: 'b',
      prompt: 'Your king is in front of the pawn. Put the rook where it stops the white king from coming forward. Black to play.',
      accept: [{ san: 'Rh6', text: 'The third-rank defence. The white king cannot step onto the sixth rank, and the rook will stay here until the pawn itself comes to d6.', grade: 'best' }],
      wrong: [
        { san: 'Re1+', text: 'A check from the front drives the king exactly where it wants to go. On d6 it shelters behind nothing, but it threatens mate on a8, and your king has to give ground.', tag: 'endgame-technique', line: 'Re1+ Kd6 Kc8 Rc7+ Kb8 Re7' },
      ],
      otherwise: 'There may be other ways to hold this, but they need exact moves for a long time. Learn the simple method: one rook move takes the whole sixth rank away from the white king.',
      hints: ['Do not give check.', 'Which rank must the white king not reach?', 'Rook to h6.'],
      check: 'top',
      ex: {
        quick: 'King in front of the pawn, rook on the third rank: the attacking king cannot come forward.',
        pattern: 'The pawn has not yet reached your third rank.',
        exceptions: 'If the pawn is already on your third rank it is too late for this set-up, and the rook has to be active at once, from behind or from the side.',
      },
    },
    {
      kind: 'sequence', title: 'When the pawn advances',
      beats: [b('White has only one way to get the rook off the sixth rank.')],
      moves: [
        { san: 'd6', text: 'The pawn steps onto the sixth rank. It is the only way to try for more, and it takes away the king’s own shelter.', ann: ['Y:d6'] },
        { san: 'Rh1', text: 'This is the moment. The rook leaves the sixth rank and goes as far away as it can, ready to check from behind.', ann: ['G:h6>h1'] },
        { san: 'Ke6', text: 'The king can come forward now, and it threatens mate.', ann: ['R:a7>a8'] },
        { san: 'Re1+', text: 'Check from behind. The king looks for a square where its pawn would shield it from the rook. That square was d6, and its own pawn is standing on it.', ann: ['R:e1>e6'] },
        { san: 'Kd5', text: 'The king has to step away.' },
        { san: 'Rd1+', text: 'Another check. The king can go back and forth, but every square it reaches is open to a check from behind. If it walks down the board towards the rook, it leaves the pawn. The game is a draw.', ann: ['R:d1>d5'] },
      ],
    },
    {
      kind: 'choice', title: 'Why from far away?',
      prompt: 'When the pawn advanced, the rook went all the way to h1 before checking. Why not check from close by, from h5 for example?',
      options: [
        { text: 'It makes no difference where the checks come from.', why: 'It does. A rook next to the king it is checking can be attacked by that king, and then the checks stop.' },
        { text: 'A rook needs distance. From far away the king cannot approach it without leaving the pawn.', correct: true, why: 'Right. Checks from the far end of the board can go on for ever. Checks from close by end when the king steps next to the rook and gains a move.' },
        { text: 'Because on h1 the rook also guards the back rank.', why: 'From h1 it guards nothing on the eighth rank. Its value there is the long distance to the white king.' },
      ],
    },
    {
      kind: 'explain', title: 'The king cut off',
      fen: '8/2k5/8/3KP3/8/8/r7/3R4 w - - 0 1',
      beats: [
        b('Now look at it from the attacker’s side. It is the first position again, with two changes: White’s rook stands on d1, and it is White’s move.', 'Y:d1'),
        b('The rook is on the same file as its king. The moment the king steps off the d-file, the rook controls all of it, and the black king on the c-file cannot cross to reach e7 or e8.', 'Y:d6,d7,d8'),
        b('A king kept away from the pawn like this is **cut off**. The defender is playing without his king, and a rook alone cannot stop king, rook and pawn.'),
        b('White’s job is to keep the rook on the d-file and bring the pawn forward. The order matters: king first, pawn second.'),
      ],
    },
    {
      kind: 'move', title: 'King first',
      prompt: 'Black threatens to bring his king to d7 and e8. Shut it out, and lead the pawn with your king. White to play.',
      accept: [
        { san: 'Ke6', text: 'The king steps off the d-file, so the rook now controls all of it and the black king is cut off. And the king has gone ahead of its pawn, which will follow behind it.', grade: 'best' },
        { san: 'Ke4', text: 'This keeps the win, because the king has left the d-file and the rook now cuts the black king off. But there was no need to step back: Ke6 does the same and goes forward.', grade: 'best' },
      ],
      wrong: [
        { san: 'e6', text: 'The pawn has gone ahead of the king and taken its square, and your king still blocks the d-file for your own rook. The black king slips in front through d8, and the game is a draw.', tag: 'endgame-technique', line: 'e6 Kd8 Ke5+ Ke8' },
        { san: 'Rh1', text: 'The rook has left the d-file, the one line that could shut the black king out. The king crosses at once and gets in front of the pawn.', tag: 'endgame-technique', line: 'Rh1 Kd7 Rh7+ Ke8' },
      ],
      otherwise: 'Two things win this: the rook holds the d-file, with nothing of yours standing in its way, and the king leads the pawn.',
      hints: ['Do not move the rook. But what is standing in its way?', 'Which goes first, king or pawn?', 'King to e6.'],
      check: 'top',
      ex: {
        quick: 'With the enemy king cut off: keep the rook where it is, and advance king first, pawn second.',
        opponent: 'Black’s only resource is to check your king from the side or from behind.',
        thinking: 'Before every rook move in this ending, ask whether it lets the enemy king cross.',
      },
    },
    {
      kind: 'sequence', title: 'Walking into the checks',
      fen: '8/2k5/4K3/4P3/8/8/r7/3R4 b - - 0 1',
      beats: [b('The king is on e6. Black’s rook starts checking, and the king answers by walking towards it.')],
      moves: [
        { san: 'Rh2', text: 'The rook goes to the far side to give checks.' },
        { san: 'Kf7', text: 'The king makes room for the pawn and heads for the rook.' },
        { san: 'Rh7+', text: 'A check from the side.' },
        { san: 'Kg6', text: 'The king attacks the rook. The checks stop for a move.', ann: ['R:g6>h7'] },
        { san: 'Rh3', text: 'The rook has to retreat.' },
        { san: 'e6', text: 'And the pawn uses the free move to advance.', ann: ['G:e6>e8'] },
        { san: 'Rg3+', text: 'Another check.' },
        { san: 'Kf7', text: 'The king steps back next to its pawn. It will go on like this, a step for the pawn each time the checks run out, while the black king watches from the c-file. The exact finish has a name, Lucena’s position, and is the first chapter of the next stage.' },
      ],
    },
    {
      kind: 'choice', title: 'Read the position',
      fen: '8/8/1k6/8/4PK2/8/7r/3R4 w - - 0 1',
      prompt: 'White to move. The pawn is only on the fourth rank. Without calculating a single line, what do you expect?',
      options: [
        { text: 'A draw: the pawn has a long way to go.', why: 'The distance matters less than the king. Black’s is three files from the pawn with a rook between them.' },
        { text: 'A win for White: the black king is cut off far from the pawn.', correct: true, why: 'Right. The rook on d1 keeps the king on the queenside, so White plays with king, rook and pawn against a rook. In the practice you will escort this pawn to the seventh rank against the engine.' },
        { text: 'It depends on who has more checks.', why: 'Checks only delay. With the king cut off they run out, as you have just seen.' },
      ],
    },
    {
      kind: 'review', title: 'The principle',
      principle: 'In rook and pawn against rook, look at the defending king first. In front of the pawn: a draw. Cut off from it: a loss.',
      points: [
        '**Defender:** get the king in front of the pawn, at once.',
        '**Third-rank defence:** rook on your third rank until the pawn comes to that rank; then to the far end, and check from behind.',
        '**No checks from the front.** They push the attacking king forward.',
        '**Checks need distance.**',
        '**Attacker:** cut the king off along a file and keep it cut off. King first, pawn second. Walk towards a checking rook.',
      ],
      exceptions: [
        'A rook’s pawn is harder to win with, because the attacking king has only one side to step out to. Many positions with the king cut off are still drawn there.',
        'When the defending king is cut off by only one file and the pawn is not far advanced, the defender sometimes still holds. The closer the king and the further back the pawn, the better his chances.',
        'The drawing set-up shown here is known as Philidor’s position and the winning one as Lucena’s. The next stage treats both exactly.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'An extra pawn in a rook ending wins if you are careful.', reality: 'Rook and pawn against rook is a draw whenever the defending king is in front of the pawn and the defender knows the third-rank method.' },
    { myth: 'A check never hurts.', reality: 'A check from the front or from close by often pushes the enemy king to a better square. Give checks from behind and from far away.' },
    { myth: 'Push the passed pawn as fast as possible.', reality: 'A pawn that runs ahead of its king takes away the king’s shelter and lets the defending king in front.' },
  ],
  takeaways: [
    'First look: where is the defending king?',
    'Defending: king in front, rook on the third rank, then checks from behind.',
    'Attacking: cut the king off, keep it cut off, king before pawn.',
    'Checks from far away; never from the front.',
  ],
  practice: { themes: ['endgame-drill:rook-pawn'], count: 3, note: 'Three positions to play out against the engine: get the king in front, hold with the third-rank defence, and, with the enemy king cut off, escort your pawn to the seventh rank.' },
  related: ['b2-m5-rook-behind', 'b2-m5-rook-activity'],
});

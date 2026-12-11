import { b, defineLesson } from './_dsl';

// every position in this lesson is a constructed position, checked with the engine
const DIST = '7k/8/8/8/3N4/8/8/K7 w - - 0 1';
const B_PAWN = '7K/8/8/8/8/8/1pk5/1N6 w - - 0 1';
const A_SEVENTH = '7K/8/8/8/8/8/pk6/N7 w - - 0 1';
const A_SIXTH = '7K/8/8/8/8/pk6/N7/8 w - - 0 1';
const TEMPO = 'K7/8/8/1N1k4/8/6p1/8/8 w - - 0 1';
const ROUND = '8/8/K5k1/8/8/N5p1/8/8 w - - 0 1';
const PARITY_WIN = 'K7/P1k5/8/8/8/8/6N1/8 w - - 0 1';
const PARITY_DRAW = 'K7/P1k5/8/8/8/8/8/6N1 w - - 0 1';
const DEFLECT = '3N4/8/1P6/2n5/5k2/8/3K4/8 w - - 0 1';
const OUTSIDE = '8/8/2n1k1p1/P6p/7P/3N1KP1/8/8 w - - 0 1';

export default defineLesson({
  id: 'b4-m6-knight', band: 4, module: 'b4-m6', order: 3,
  title: 'Knight manoeuvres in the endgame',
  summary: 'The knight is the one piece that cannot hurry and cannot wait. This lesson is about what follows from that: how many moves a knight really needs, how a single knight stops a pawn on the seventh rank and why a rook’s pawn is different, the check that gains the one move it is short of, why a knight can never lose a move, the knight that gives itself up so a pawn queens, and why a knight ending is played like a pawn ending. Every position here is constructed, and every one has been checked with the engine.',
  objectives: [
    'Count a knight’s route before it sets off, and know which nearby squares are far away',
    'Hold a pawn on the seventh rank with the knight alone, and know the rook’s pawn exception',
    'Gain a move with a check when the knight is one move short',
    'Know that a knight cannot lose a move, and what that decides',
    'Give the knight up to deflect a defender from the queening square',
    'Treat a knight ending like a pawn ending: the outside passed pawn is a decoy',
  ],
  concepts: ['endgame.knight-routes'],
  prerequisites: ['b4-m6-bishop-pair'],
  minutes: 45, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'Near is not the same as close',
      fen: DIST,
      beats: [
        b('A knight on d4, and nothing else that matters. A bishop or a rook crosses the board in a move. The knight has to be counted.'),
        b('The eight squares it attacks take one move.', 'G:b3', 'G:b5', 'G:c2', 'G:c6', 'G:e2', 'G:e6', 'G:f3', 'G:f5'),
        b('The four squares next to it along the rank and the file take three moves each. A square the knight could touch is three moves away.', 'Y:d5', 'Y:d3', 'Y:c4', 'Y:e4'),
        b('And the four squares two steps away along the diagonals take four moves each. They are the furthest squares from the knight in this whole part of the board. A king that stands two squares from a knight on the diagonal is as safe from it as it can be.', 'R:b2', 'R:f2', 'R:b6', 'R:f6'),
        b('One more fact. Every knight move changes the colour of the square it stands on. From a dark square it can only reach light squares in an odd number of moves, and dark squares in an even number. It cannot change that by going a longer way round.'),
      ],
    },
    {
      kind: 'choice', title: 'Count it',
      prompt: 'The knight on d4 wants to give check to a king on h8 by landing on f7. How many moves does it need to reach f7?',
      options: [
        { text: 'Two', why: 'Two moves from a dark square end on a dark square, and f7 is light. Two moves reach f8 or b8, for example, and not f7.' },
        { text: 'Three', correct: true, why: 'For example d4, f5, d6, f7. The square f7 is light and d4 is dark, so the number has to be odd, and one move is not enough.' },
        { text: 'Four', why: 'Four moves would bring the knight back to a dark square, and f7 is light. The colour rule alone tells you the answer is odd.' },
      ],
      hints: ['d4 is a dark square. What colour is f7?', 'An odd number of moves, and more than one.'],
    },
    {
      kind: 'move', title: 'One knight against a pawn on the seventh',
      fen: B_PAWN,
      prompt: 'White’s king is as far away as it can be. The black pawn is one square from queening and the black king attacks your knight. Find the only move that draws.',
      accept: [{ san: 'Na3+', text: 'The knight leaves with check, so Black has no time to queen. From a3 it still watches b1.', grade: 'best' }],
      wrong: [
        { san: 'Nd2', text: 'The knight guards b1 from here as well, and the king simply takes it.', tag: 'hanging-piece', line: 'Nd2 Kxd2 Kg7 b1=Q' },
      ],
      otherwise: 'The knight is attacked and the pawn is about to queen. The knight has to move with a gain of time, to a square that still watches b1.',
      hints: ['Give a check.', 'Which squares watch b1? There are three: a3, c3 and d2.', 'Na3+.'],
      reply: { move: 'Kb3', beats: [b('The king attacks the knight again.', 'R:b3>a3')] },
      check: 'unique',
    },
    {
      kind: 'move', title: 'And back again',
      prompt: 'The knight is attacked and the pawn still wants to queen. Find the only move.',
      accept: [{ san: 'Nb1', text: 'Back in front of the pawn. If the king goes to c2, the check on a3 is there again. If it goes to a2, the knight goes to d2 and takes whatever arrives on b1. Black cannot make progress, and the engine gives the position as level.', grade: 'best' }],
      otherwise: 'The pawn queens if nothing stands on b1 or watches it. Only one knight move does either.',
      hints: ['Block the pawn.', 'Nb1.', 'The knight goes back to the square it came from.'],
      check: 'unique',
    },
    {
      kind: 'explain', title: 'The rook’s pawn is different',
      fen: A_SEVENTH,
      beats: [
        b('Move everything one file to the left. The knight stands in front of the pawn on a1, and it is attacked.'),
        b('On b1 the knight had three squares to go to: a3, c3 and d2. On a1 it has two, b3 and c2, and both are next to the black king. The edge of the board is where its other squares should be.', 'R:b3', 'R:c2'),
        b('This position is lost. A knight in front of a rook’s pawn on the seventh rank needs its own king close by, and here the king is on h8.'),
        b('**A knight alone holds any pawn on the seventh rank except a rook’s pawn.** Against a rook’s pawn it has to stop the pawn one rank earlier.'),
      ],
    },
    {
      kind: 'move', title: 'A rook’s pawn on the sixth',
      fen: A_SIXTH,
      prompt: 'The same pawn one rank further back. Your knight is attacked again. Find the only move that draws.',
      accept: [{ san: 'Nc1+', text: 'With check. The knight is going round the pawn in a circle: c1, d3, b4, and back.', grade: 'best' }],
      otherwise: 'The knight has to leave a2 without giving Black time to push the pawn.',
      hints: ['Give a check.', 'Only one knight move gives check.', 'Nc1+.'],
      reply: { move: 'Kb2', beats: [b('The king attacks the knight and makes room for the pawn.', 'R:b2>c1')] },
      check: 'unique',
    },
    {
      kind: 'move', title: 'Keep checking',
      prompt: 'The knight is attacked and the pawn is ready to run. Find the only move.',
      accept: [{ san: 'Nd3+', text: 'Another check, and from d3 the knight can come back to b4 or c1.', grade: 'best' }],
      otherwise: 'Only a check keeps the pawn where it is.',
      hints: ['Give a check.', 'Nd3+.', 'The knight goes to d3.'],
      reply: { move: 'Kc2', beats: [b('The king attacks the knight a third time.', 'R:c2>d3')] },
      check: 'unique',
    },
    {
      kind: 'sequence', title: 'The circle closes',
      beats: [b('Three more moves, and the pawn is caught.')],
      moves: [
        { san: 'Nb4+', text: 'A third check.' },
        { san: 'Kb3', text: 'The king attacks the knight once more.' },
        { san: 'Nd3', text: 'No check this time, and none is needed. The knight is safe from the king here.', ann: ['G:d3'] },
        { san: 'a2', text: 'The pawn reaches the seventh rank.' },
        { san: 'Nc1+', text: 'And the knight forks the king and the pawn. It takes on a2 next move and the game is drawn.', ann: ['R:c1>b3', 'R:c1>a2'] },
      ],
    },
    {
      kind: 'move', title: 'No move to spare',
      fen: TEMPO,
      prompt: 'A new position. The pawn needs three moves to queen. Your knight is two moves from e2, where it would attack the pawn and watch g1. Find the only move that draws.',
      accept: [{ san: 'Nc3+', text: 'The knight sets off at once, and with check, so Black cannot use his move to put his king in the knight’s way.', grade: 'best' }],
      wrong: [
        { san: 'Nd4', text: 'The knight heads for e2 by the other road, and the king takes it.', tag: 'hanging-piece', line: 'Nd4 Kxd4' },
        { san: 'Kb7', text: 'The king is too far away to matter, and the move it takes is the one the knight needed. Black’s king steps to e4, the knight checks, and the king goes to f3, where it guards e2. The knight never gets there.', tag: 'endgame-technique', line: 'Kb7 Ke4 Nc3+ Kf3' },
      ],
      otherwise: 'Count it. The king is too far away to help, so the knight has to do this alone, and it has no move to spare.',
      hints: ['Which two roads lead from b5 to e2?', 'One of them is guarded by the king. The other comes with a check.', 'Nc3+.'],
      reply: { move: 'Ke5', beats: [b('The king steps towards its pawn.', 'B:d5>e5')] },
      check: 'unique',
    },
    {
      kind: 'sequence', title: 'In time',
      beats: [b('The knight has arrived with a move in hand.')],
      moves: [
        { san: 'Ne2', text: 'The knight attacks the pawn and watches g1.', ann: ['R:e2>g3', 'G:g1'] },
        { san: 'g2' },
        { san: 'Ng1', text: 'The knight stands on the queening square. When the king comes to attack it, it checks from h3 and comes back. The engine gives the position as level.', ann: ['G:g1'] },
      ],
    },
    {
      kind: 'move', title: 'The long way round',
      fen: ROUND,
      prompt: 'Another race. The pawn needs three moves and your knight is on the far side of the board. Find the only first move that draws.',
      accept: [{ san: 'Nc4', text: 'Towards e5 and e3, the two squares from which the knight can reach the pawn with a check.', grade: 'best' }],
      wrong: [
        { san: 'Nc2', text: 'This looks more direct, because e3 and e1 are next. From e3 or e1 the knight watches g2, and the pawn is already past g2 by then. The knight needs to watch g1, and it cannot get to f3 or h3 in time from here.', tag: 'calculation', line: 'Nc2 g2 Ne3 g1=Q' },
      ],
      otherwise: 'Count the knight’s route to a square that watches g1: e2, f3 or h3. It needs a check on the way.',
      hints: ['Where can the knight give a check next move?', 'The check on e5 leads to f3.', 'Nc4.'],
      reply: { move: 'g2', beats: [b('The pawn is one move from queening, and the knight is still on c4.', 'B:g3>g2')] },
      check: 'unique',
    },
    {
      kind: 'move', title: 'The check on the way',
      prompt: 'The pawn queens next move. Find the only move.',
      accept: [{ san: 'Ne5+', text: 'Check. Black must move his king, and the knight goes to f3 on the next move, where it watches g1.', grade: 'best' }],
      otherwise: 'Nothing can stop the pawn in one move. Gain a move first.',
      hints: ['Give a check.', 'From which square can the knight go on to f3?', 'Ne5+.'],
      reply: { move: 'Kf5', beats: [b('The king attacks the knight.', 'R:f5>e5')] },
      check: 'unique',
    },
    {
      kind: 'move', title: 'Arrive',
      prompt: 'Finish the manoeuvre.',
      accept: [{ san: 'Nf3', text: 'The knight watches g1. If the pawn queens, the knight takes the queen. If the king comes to attack the knight, it steps to g1 and blocks. Three moves from a3, and it was in time only because one of them was a check.', grade: 'best' }],
      otherwise: 'The knight has to watch g1 now.',
      hints: ['Which squares watch g1?', 'Nf3.', 'The knight goes to f3.'],
      check: 'unique',
    },
    {
      kind: 'choice', title: 'The knight cannot lose a move',
      fen: PARITY_DRAW,
      prompt: 'White’s king is shut in the corner in front of his own pawn. Black will move his king between c7 and c8 for ever. White wins if his knight ever takes away the square the king is about to step to. The knight is on g1 and it is White’s move. Can White win?',
      options: [
        { text: 'Yes. The knight has all the time in the world to find the right square.', why: 'Time is what it does not have. The knight needs to guard c8 at a moment when the king stands on c7 and Black is to move, or to guard c7 when the king is on c8. Each time the knight moves it changes colour and the king changes square, so if the knight arrives at the wrong moment once, it arrives at the wrong moment every time.' },
        { text: 'No. The knight will always arrive at the wrong moment, and it can never lose a move to put that right.', correct: true, why: 'The squares that guard c8 are dark, and the knight on g1 can reach a dark square only after an even number of moves. After an even number of White moves it is the king’s turn on c8, not on c7. Whatever route the knight takes, it gives check and the king steps to the other square. The engine finds no win here.' },
        { text: 'It depends on which route the knight takes.', why: 'A longer route always costs two extra moves, never one, because every knight move changes the colour of its square. The route cannot change the timing.' },
      ],
      hints: ['What colour is the square g1? What colour are b6, d6 and e7, the squares that guard c8?', 'How many moves, odd or even, does a knight need to go from a dark square to a dark square?'],
    },
    {
      kind: 'sequence', title: 'One square to the side, and it wins',
      fen: PARITY_WIN,
      beats: [b('The same position with the knight on g2, a light square. Now the timing is right, and it stays right whatever route the knight takes.')],
      moves: [
        { san: 'Nh4' }, { san: 'Kc8' },
        { san: 'Nf5' }, { san: 'Kc7' },
        { san: 'Ne7', text: 'The knight guards c8 with the king on c7 and Black to move. The king has to step away from the corner, the white king comes out to b7, and the pawn queens.', ann: ['R:e7>c8'] },
      ],
    },
    {
      kind: 'explain', title: 'What that means in practice',
      beats: [
        b('A king can lose a move by walking round a triangle. A bishop or a rook can lose one by stepping back along its line. A knight cannot. If a knight ending comes down to who has to move, the knight will not help.'),
        b('So in positions like the last two, look at the colours before you calculate anything. With the side that has the knight to move, the knight needs to stand on the opposite colour from the square it has to reach an odd number of moves later.'),
      ],
    },
    {
      kind: 'move', title: 'The knight gives itself up',
      fen: DEFLECT,
      prompt: 'A new position. Black’s knight watches b7, so the pawn cannot advance yet, and the white king is too far away to help. Find the only move that wins.',
      accept: [{ san: 'Ne6+', text: 'The knight checks the king and attacks the knight. If Black takes it, his knight no longer watches b7 and the pawn goes through. If he moves his king, he loses his knight.', grade: 'best' }],
      wrong: [
        { san: 'b7', text: 'The pawn steps onto the square the black knight is watching and is taken. White takes the knight back and is left with a knight and nothing to queen.', tag: 'endgame-technique', line: 'b7 Nxb7 Nxb7' },
      ],
      otherwise: 'One black piece stops the pawn. Make it look somewhere else.',
      hints: ['Which black piece watches b7?', 'A knight that is given up with check must be taken at once.', 'Ne6+.'],
      reply: { move: 'Nxe6', beats: [b('The knight has been taken, and b7 and b8 are free.', 'B:c5>e6')] },
      check: 'unique',
    },
    {
      kind: 'move', title: 'A knight ending is a pawn ending',
      fen: OUTSIDE,
      prompt: 'A knight ending with an extra pawn far from the others. In a pawn ending you know what to do with an outside passed pawn. Do the same thing here.',
      accept: [
        { san: 'Kf4', text: 'The king goes to the kingside, and the a-pawn is left as a decoy. If the black knight takes it, the knight is as far from the kingside as a knight can be, and the white king walks in on g5.', grade: 'best' },
      ],
      wrong: [
        { san: 'a6', text: 'This still wins by the engine’s count, and it is the slower way. The pawn asks to be watched, and the black knight can watch it from a7 for a while. The engine prefers to send the king to the kingside at once.', soft: true, line: 'a6 Kf5 Nb4 Na7' },
      ],
      otherwise: 'The engine prefers another move. The a-pawn is a decoy. Which white piece should use the time it buys?',
      hints: ['The pawn does not have to queen.', 'Where are the black pawns? Which white piece can attack them?', 'Kf4.'],
      check: 'top',
    },
    {
      kind: 'reason', title: 'In your own words',
      fen: PARITY_DRAW,
      prompt: 'Explain why White cannot win this position with the knight on g1, and why he wins with the knight on g2.',
      ideas: [
        { label: 'Every knight move changes the colour of its square', keywords: ['colour', 'color', 'light', 'dark', 'changes'] },
        { label: 'The knight cannot lose a move', keywords: ['lose a move', 'tempo', 'triangle', 'wait', 'cannot wait'] },
        { label: 'It must guard the king’s next square with Black to move', keywords: ['guard', 'c8', 'c7', 'next square', 'black to move'] },
        { label: 'From g1 it always arrives at the wrong moment', keywords: ['wrong moment', 'timing', 'odd', 'even', 'always'] },
      ],
      model: 'White wins if the knight guards the square the black king is about to step to, with Black to move. Every knight move changes the colour of the knight’s square, so the number of moves it needs to reach a given square is always odd or always even, whatever the route. From g1 the knight always arrives one move out of step, gives a useless check, and the king steps to the other square. A knight cannot wait or lose a move to correct that. From g2 it is in step from the start, and it stays in step.',
    },
    {
      kind: 'review', title: 'What to keep',
      principle: 'Count the knight’s moves and look at the colours. A knight cannot hurry, except with a check, and it cannot wait at all.',
      points: [
        'The squares next to a knight take two or three moves. The squares two steps away on the diagonal take four.',
        'A knight alone holds any pawn on the seventh rank except a rook’s pawn, by standing in front of it and checking when it is attacked.',
        'Against a rook’s pawn the knight must stop it on the sixth rank.',
        'When the knight is one move short, look for a check on the way.',
        'A knight cannot lose a move. Look at the colours before you calculate.',
        'A knight given up with check can take a defender away from the queening square.',
        'In a knight ending an outside passed pawn is a decoy, as it is in a pawn ending.',
      ],
      exceptions: [
        'A knight in front of a rook’s pawn on the seventh can still draw when its own king is close enough to help. Alone, it loses.',
        'The check that gains a move has to lead somewhere. A check that takes the knight further from the pawn loses the move back.',
        'An extra pawn in a knight ending usually wins, and less surely when all the pawns are on one wing, because there is no decoy.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'A knight is close to the squares around it.', reality: 'It needs three moves to reach the square beside it, and four to reach a square two steps away on the diagonal.' },
    { myth: 'A knight with plenty of time can always get to the right square at the right moment.', reality: 'It can get to the right square. The moment is fixed by the colours, and no route changes it.' },
    { myth: 'A knight is helpless against a pawn on the seventh rank without its king.', reality: 'It holds every pawn but the rook’s pawn alone, by going back and forth with checks.' },
  ],
  takeaways: [
    'Count the knight’s moves.',
    'Look at the colours.',
    'A check gains a move.',
    'A knight cannot lose a move.',
    'Rook’s pawns are the knight’s enemy.',
  ],
  practice: { themes: ['endgame-drill:knight-routes'], count: 6, note: 'Six positions against the engine: four where a knight alone has to stop a pawn, one where the timing is right for the knight and you have to use it, and one where the knight gives itself up.' },
  related: ['b3-m5-knight-bishop', 'b3-m5-triangulation'],
});

import { b, defineLesson } from './_dsl';

// Both stretches are from games the engine played against itself and are in the drill "Find the turning move" (b6-m3).
// The numbers quoted "at depth 20" were measured with this app's engine and an empty memory before each search.
// Nothing here measures nerves. What the lesson says about the clock and about the time between games is rule of thumb,
// and each such passage says so.
const ENDING = '8/2b2k2/2n5/pP2p2p/2p1Nr2/P4P2/4K3/1R6 w - - 0 47';
const ROUTINE = '3k4/2b5/2P5/p3p3/2p1Nr1p/P4P2/4K3/1R6 w - - 0 50';
const AFTER = '3k4/2b5/2P5/p7/2p1pr1p/P1N2P2/4K3/1R6 w - - 0 51';
const SECOND = '1n1qk2r/4p3/2p2pp1/8/8/P5Q1/1P2BPPP/n4K1R w k - 0 27';
const SECOND_AFTER = '1n2k2r/4p3/2p2pp1/8/1P6/P5Q1/3qBPPP/n4K1R w k - 1 28';

export default defineLesson({
  id: 'b7-m3-psychology', band: 7, module: 'b7-m3', order: 4,
  title: 'Tournament psychology: the move after the mistake',
  summary: 'Every player makes mistakes. What differs is the next move. Right after a mistake the mind is on the move just played, and the board holds a new position with its own best move. This lesson follows two stretches of play in which a mistake is made, and asks each time for the best move in the position that is left. It shows a second mistake that cost more than the first, and a missed move that was still there a move later.',
  objectives: [
    'Treat the position after a mistake as a new position, with a best move that does not depend on how it arose',
    'Find that move in two positions, each a pawn or more worse than a move earlier',
    'See how a natural, active reply to your own mistake can cost more than the mistake did',
    'Notice when the move you missed is still the best move a move later',
    'Carry a short list of questions to ask at the board after a mistake, and a habit for the time between games',
  ],
  concepts: ['practical.composure'],
  prerequisites: ['b7-m3-biases'],
  minutes: 30, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'What differs is the next move',
      fen: ENDING,
      beats: [
        b('Every player makes mistakes. What differs is the next move.'),
        b('Right after a mistake the mind is on the move just played: how it happened, what it has cost. None of that is on the board. The board holds a new position, and that position has a best move of its own.'),
        b('This lesson cannot measure nerves. It can measure positions. It follows two stretches from games the engine played against itself, and each time asks one thing: after the mistake, what is the best move now?'),
        b('Where it gives advice about the clock or about the time between games, that advice is rule of thumb, and the lesson says so each time.'),
      ],
    },
    {
      kind: 'sequence', title: 'A level ending',
      fen: ENDING,
      beats: [b('Imagine this is your game and you have White. Play through three moves on each side.')],
      moves: [
        { san: 'bxc6' },
        { san: 'Ke8' },
        { san: 'Rb7' },
        { san: 'Kd8' },
        { san: 'Rb1' },
        { san: 'h4', text: 'Black has a pawn more. At depth 20 the engine calls the game level.' },
      ],
    },
    {
      kind: 'move', title: 'A routine position',
      fen: ROUTINE,
      prompt: 'White to move. Nothing is attacked that is not guarded. Find a move that keeps the game level.',
      accept: [
        { san: 'Rd1+', text: 'One of four rook moves that the engine, at depth 20, puts within three-tenths of a pawn of each other. The knight stays on e4, in front of the e-pawn.', grade: 'best' },
        { san: 'Rg1', text: 'One of four rook moves that the engine, at depth 20, puts within three-tenths of a pawn of each other. The knight stays on e4, in front of the e-pawn.', grade: 'good' },
        { san: 'Rb7', text: 'One of four rook moves that the engine, at depth 20, puts within three-tenths of a pawn of each other. The knight stays on e4, in front of the e-pawn.', grade: 'good' },
        { san: 'Rh1', text: 'One of four rook moves that the engine, at depth 20, puts within three-tenths of a pawn of each other. The knight stays on e4, in front of the e-pawn.', grade: 'good' },
      ],
      wrong: [
        { san: 'Nc3', text: 'This is the move that was played. The knight leaves the square in front of the e-pawn, and the pawn advances to attack f3.', tag: 'pawn-structure', line: 'Nc3 e4' },
      ],
      otherwise: 'The engine prefers a rook move here, with the knight left where it is. Four rook moves are within three-tenths of a pawn of each other.',
      hints: ['The knight on e4 is doing a job. What is behind it?', 'Leave the knight and move the rook.', 'Rd1+, Rg1, Rb7 or Rh1.'],
      check: 'top', depth: 18,
    },
    {
      kind: 'sequence', title: 'The mistake',
      fen: ROUTINE,
      beats: [b('In the game White moved the knight.')],
      moves: [
        { san: 'Nc3', text: 'The knight has left e4, where it stood in front of the e-pawn.', ann: ['R:e4'] },
        { san: 'e4', text: 'The pawn advances and attacks f3. A move ago the game was level. Now, at depth 20, White’s best move leaves him nine-tenths of a pawn down.', ann: ['G:e4>f3'] },
      ],
    },
    {
      kind: 'choice', title: 'What now?',
      fen: AFTER,
      prompt: 'You are White and you have just seen what the knight move allowed. What is the first thing to do? No engine can check this answer. It is a rule of thumb.',
      options: [
        { text: 'Work out exactly where the knight should have gone.', why: 'That is for after the game. It uses clock time and changes nothing on the board.' },
        { text: 'Look at the position as if you had just sat down at it: what is attacked, what can be taken, what the opponent threatens next.', correct: true, why: 'Yes. The position after a mistake is a new position. It has a best move, and that move has nothing to do with how the position arose.' },
        { text: 'Play something active at once, to get the initiative back.', why: 'A quick active move is how the second mistake is made. The next two steps show one.' },
      ],
    },
    {
      kind: 'move', title: 'The move after the mistake',
      fen: AFTER,
      prompt: 'White to move. The pawn on e4 attacks f3, and the black h-pawn is three squares from queening. Find the best move in this position.',
      accept: [
        { san: 'fxe4', text: 'The pawn is taken and material is level. At depth 20 the engine gives Black nine-tenths of a pawn: worse than a move ago, and a game.', grade: 'best' },
      ],
      wrong: [
        { san: 'Rd1+', text: 'This is the move that was played. The check sends the king to c8, in front of the c-pawn, and when White then takes on e4 the h-pawn has had time to reach h3. At depth 20 the engine gives Black 2.2 pawns after the check and 0.9 after taking the pawn at once.', tag: 'calculation', line: 'Rd1+ Kc8 fxe4 h3' },
        { san: 'Nxe4', text: 'The knight goes back and takes the pawn, and the h-pawn advances. The engine gives Black almost three pawns.', tag: 'calculation', line: 'Nxe4 h3' },
      ],
      otherwise: 'A pawn is attacking your pawn and can simply be taken. At depth 20 the engine puts one move 1.3 pawns ahead of every other.',
      hints: ['Start from what can be taken.', 'A check is not an answer to the pawn on e4.', 'fxe4.'],
      check: 'top', depth: 18,
    },
    {
      kind: 'sequence', title: 'The second mistake',
      fen: AFTER,
      beats: [b('In the game White gave a check first.')],
      moves: [
        { san: 'Rd1+', text: 'It looks active and it gains nothing.' },
        { san: 'Kc8', text: 'After Black’s reply to the knight move, White’s best move would have left him 0.9 of a pawn down. The check has left him 2.2 down. The second mistake cost more than the first.', ann: ['Y:c8'] },
      ],
    },
    {
      kind: 'sequence', title: 'A second stretch',
      fen: SECOND,
      beats: [b('Another game, another White. The engine’s first choice here was for the queen to take on g6 with check, and the search behind the drill, at depth 16, called the game level. White played something else.')],
      moves: [
        { san: 'b4', text: 'A pawn move on the other wing.' },
        { san: 'Qd2', text: 'The black queen comes in next to the king and attacks the bishop.', ann: ['R:e2'] },
      ],
    },
    {
      kind: 'move', title: 'The same move, a move later',
      fen: SECOND_AFTER,
      prompt: 'White to move. He missed his chance a move ago, and the black queen now stands next to his king. Find the best move in this position.',
      accept: [
        { san: 'Qxg6+', text: 'The move he missed is still there. A move ago it kept the game level. Now, at depth 20, it leaves White 1.6 pawns down, and it is still the best move by two pawns. In the engine’s line the queen then drops back to d3 and offers an exchange of queens.', grade: 'best' },
      ],
      wrong: [
        { san: 'Qd3', text: 'Offering the queens at once lets Black check on c1 first and bring the knight out of the corner. The engine gives Black 3.7 pawns.', tag: 'calculation', line: 'Qd3 Qc1+ Qd1 Nb3' },
      ],
      otherwise: 'At depth 20 one move is two pawns better than every other. It takes a pawn with check.',
      hints: ['What was the move White should have played a move ago?', 'Is it still possible?', 'Qxg6+.'],
      check: 'unique', depth: 18,
    },
    {
      kind: 'choice', title: 'The clock after a mistake',
      fen: SECOND_AFTER,
      prompt: 'In both stretches the best move after the mistake was more than a pawn better than the next best: by 1.3 pawns in the first and by 2.1 in the second. What does that suggest about the clock? Two stretches prove nothing in general, so the answer is a rule of thumb.',
      options: [
        { text: 'Move quickly. The damage is done and thinking will not undo it.', why: 'In both stretches there was more to lose, and a single move that avoided losing it. A quick move finds it only by luck.' },
        { text: 'Slow down. Until you have looked, treat the move after a mistake as one where a single move matters.', correct: true, why: 'Yes. In these two stretches it was exactly that. The time is spent on the new position, not on the old move.' },
        { text: 'Look for the sharpest move on the board, whatever it costs.', why: 'In the first stretch the sharp-looking move, the check, cost a pawn and a third. Complications are for when the quiet best move is not enough, and you only know that after you have found it.' },
      ],
    },
    {
      kind: 'explain', title: 'Between games',
      fen: SECOND_AFTER,
      beats: [
        b('What follows cannot be checked by an engine. It is common advice, given here as rule of thumb.'),
        b('After a loss, go through the game the same day by hand, and write down the move where it turned and what you were thinking. Leave the engine until the event is over. You met this order of work in the lesson on analysing your own games.'),
        b('Start the next game the way you start every game: the same opening you prepared, the same routine at the board. A loss is one game. It says nothing about the next position you will face.'),
        b('The same holds after a win. The position in front of you has a best move whether the last game went well or badly.'),
      ],
    },
    {
      kind: 'reason', title: 'Your questions for that moment',
      fen: AFTER,
      prompt: 'Write the short list of questions you will ask yourself at the board in the moment after you notice a mistake.',
      ideas: [
        { label: 'What is attacked, and what can be taken, right now', keywords: ['attack', 'threat', 'hanging', 'taken', 'capture', 'en prise'] },
        { label: 'Look at the position as a new one', keywords: ['new', 'fresh', 'sat down', 'now', 'present', 'forget', 'as if'] },
        { label: 'Compare the candidate moves before choosing', keywords: ['best', 'candidate', 'moves', 'options', 'compare', 'second'] },
        { label: 'Take time over this move', keywords: ['time', 'clock', 'slow', 'minute', 'breath', 'pause'] },
      ],
      model: 'First I take my hand off the clock and look away for a moment. Then three questions. What is attacked, and what can simply be taken? What does the opponent threaten next move? Which two or three moves are candidates, and what happens after each? I look at the position as if someone had set it up in front of me, and I give this move more time than an ordinary one. How the mistake happened is a question for the evening.',
    },
    {
      kind: 'review', title: 'What to keep',
      fen: AFTER,
      principle: 'After a mistake the position is a new one, with its own best move. Find that move before anything else.',
      points: [
        'The board does not know how the position arose.',
        'The natural active reply to your own mistake can cost more than the mistake did. In the first stretch it cost a pawn and a third.',
        'The move you missed may still be the best move a move later. Look for it.',
        'As a rule of thumb, treat the move after a mistake as a critical one and give it time.',
        'How the mistake happened is for after the game.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'After a mistake the game is decided, so the next move matters less.', reality: 'In both stretches of this lesson the next move was worth more than a pawn.' },
    { myth: 'After a mistake you must win the initiative back at once.', reality: 'First find the best move in the new position. In the first stretch that was a plain capture, and the active check lost a pawn and a third.' },
    { myth: 'A chance you missed is gone.', reality: 'Sometimes the same move is still best a move later, for a smaller reward. In the second stretch it was.' },
  ],
  takeaways: [
    'New position, new best move.',
    'The second mistake is the expensive one.',
    'Give the move after a mistake time.',
  ],
  practice: { themes: ['worse-resist'], count: 6, note: 'This lesson has no drill of its own. The drill “Worse: the move that keeps you in the game” gives positions in which you stand worse and one quiet move keeps the game playable. “Find the turning move”, among the drills of the 2000–2200 stage, gives stretches like the two of this lesson.' },
});

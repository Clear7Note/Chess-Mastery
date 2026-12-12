import { b, defineLesson } from './_dsl';

// The four positions are from games the engine played against itself, and each is in a yes-or-no drill of the third stage
// ("Does the sacrifice work?" and "Take it, or leave it?"). The numbers quoted "at depth 18" were measured with this app's engine and
// an empty memory before each search. The lesson makes no claim about any player's character: a lean, here, is a count.
const A = 'r1b2rk1/ppq2ppp/2nb4/3BN3/5B2/8/PP2QPPP/R2R2K1 w - - 1 15';
const B = '2rq1rk1/p2b1pp1/3b1n1p/n2P4/2P5/2NB1N2/P1PB2PP/R2Q1RK1 w - - 1 21';
const C = 'r1b3k1/p2npr1p/2p2pR1/q2p4/1p1PP1P1/1B6/PPPQ4/1NKR2N1 b - - 0 18';
const D = 'r2q2k1/2p2pp1/2p4p/p2p2n1/3P1B2/2P4b/P4PP1/R3QNK1 w - - 0 20';

export default defineLesson({
  id: 'b7-m3-biases', band: 7, module: 'b7-m3', order: 3,
  title: 'Personal biases',
  summary: 'A mistake is one wrong answer. A bias is the direction your wrong answers fall in when the same kind of question is asked many times: sacrifices you turn down, pieces you grab, exchanges you avoid. One game cannot show it and a count can. This lesson asks four yes-or-no questions, shows the two ways of being wrong on each, and points to where the app keeps the count for you.',
  objectives: [
    'Separate a single mistake from a lean: the direction of many wrong answers to the same kind of question',
    'Name the two ways of being wrong on a yes-or-no decision, and notice which one you have just made',
    'Read a count of the two error rates and say which way it points',
    'Correct a lean by aiming at its side, not by reversing it',
    'Use the count this app keeps of your own yes-or-no answers',
  ],
  concepts: ['self.biases'],
  prerequisites: ['b7-m3-opponent'],
  minutes: 30, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'A lean you can count',
      fen: A,
      beats: [
        b('A mistake is one wrong answer. A bias is the direction your wrong answers fall in when the same kind of question is asked many times.'),
        b('Take one question: a piece can be given up for an attack. Play it, or not? There are two ways to be wrong. You can play a sacrifice that does not work, or turn down one that does.'),
        b('A player who makes both mistakes equally often has no lean on this question, only an accuracy. A player who makes one of them far more than the other has a lean, and it will cost him in the same way again.'),
        b('You cannot see a lean in one game. You can count it over many answers. This lesson asks you four such questions and shows where the app keeps the count. It makes no guesses about character: everything in it is an answer on the board.'),
        b('The four positions are from games the engine played against itself. Decide each one as you would with the clock running, before you have calculated to the end.'),
      ],
    },
    {
      kind: 'choice', title: 'Decision 1: your sacrifice',
      fen: A,
      prompt: 'White to move, material level. The bishop can take the pawn on f7 with check. The pawn is guarded by the rook and by the king. Do you play it?',
      options: [
        { text: 'Yes. The bishop takes on f7.', correct: true, why: 'The engine agrees. At depth 18 it gives White almost three pawns after the capture and half a pawn after its best quiet move. The next step plays it out.' },
        { text: 'No. A quiet move.', why: 'At depth 18 the engine gives White almost three pawns after the capture and half a pawn after its best quiet move. Note which way this answer was wrong: you turned down a sacrifice that works. The next step plays it out.' },
      ],
    },
    {
      kind: 'move', title: 'Play it out',
      fen: A,
      prompt: 'Play the capture and look at Black’s replies.',
      accept: [
        { san: 'Bxf7+', text: 'If the rook takes the bishop, the knight takes the rook, and the bishop on d6 is then attacked three times and guarded once: the engine gives White more than five pawns. If the king steps into the corner, the engine’s line has the rook take the bishop on d6, and White comes out a pawn ahead with three pawns on its count.', grade: 'best' },
      ],
      wrong: [
        { san: 'Nxc6', text: 'A safe exchange. The engine gives White four-tenths of a pawn after it, and almost three pawns after the capture on f7.', tag: 'passive-play', line: 'Nxc6 Bxf4' },
      ],
      otherwise: 'This step asks for the capture on f7, so that you can see what follows it.',
      hints: ['The pawn on f7 is attacked by the bishop and the knight.', 'After the rook takes and the knight takes back, count what attacks the bishop on d6.', 'Bxf7+.'],
      check: 'unique', depth: 18,
    },
    {
      kind: 'choice', title: 'Decision 2: your sacrifice',
      fen: B,
      prompt: 'White to move, two pawns ahead. The bishop can take the pawn on h6. After the pawn takes back, the queen can come to c1 and attack h6 again. Do you play it?',
      options: [
        { text: 'Yes. The bishop takes on h6.', why: 'At depth 18 the engine gives Black almost three pawns after the capture, and its four best quiet moves are all within half a pawn of level. Note which way this answer was wrong: you played a sacrifice that does not work. The next step shows why.' },
        { text: 'No. A quiet move.', correct: true, why: 'The engine agrees. At depth 18 its four best quiet moves are all within half a pawn of level, and it gives Black almost three pawns after the capture. The next step shows why.' },
      ],
    },
    {
      kind: 'sequence', title: 'Why it fails',
      fen: B,
      beats: [b('Play the sacrifice through.')],
      moves: [
        { san: 'Bxh6' },
        { san: 'gxh6' },
        { san: 'Qc1', text: 'The queen attacks the pawn on h6.', ann: ['G:c1>h6'] },
        { san: 'Kg7', text: 'The king guards it. That is the whole attack. White has a pawn for the bishop, and the engine gives Black almost three pawns.', ann: ['Y:g7'] },
      ],
    },
    {
      kind: 'choice', title: 'Decision 3: the opponent’s offer', orient: 'b',
      fen: C,
      prompt: 'Black to move, and in check from the rook on g6. The h-pawn can take the rook, which opens the h-file in front of your king. Do you take it?',
      options: [
        { text: 'Yes. The pawn takes the rook.', correct: true, why: 'The engine agrees. At depth 18 it gives Black two pawns after the capture: White’s best reply in its line is a pawn move on the other wing. After the king steps into the corner it gives White more than five.' },
        { text: 'No. The king steps aside.', why: 'At depth 18 the engine gives Black two pawns after the capture, and gives White more than five pawns after the king steps into the corner. Note which way this answer was wrong: you left a piece that should have been taken.' },
      ],
    },
    {
      kind: 'move', title: 'Take it', orient: 'b',
      fen: C,
      prompt: 'Play the capture.',
      accept: [
        { san: 'hxg6', text: 'A rook is a rook. The h-file is open, and the engine finds nothing for White on it: in its line his best move is a pawn move on the other wing, and Black is two pawns ahead on its count.', grade: 'best' },
      ],
      wrong: [
        { san: 'Kh8', text: 'The rook stays on the board and goes to h6, attacking the pawn on h7 with the queen ready to join it. The engine gives White more than five pawns.', tag: 'calculation', line: 'Kh8 Rh6' },
      ],
      otherwise: 'This step asks for the capture of the rook.',
      hints: ['You are in check. There are few legal moves.', 'One of them wins a rook.', 'hxg6.'],
      check: 'unique', depth: 18,
    },
    {
      kind: 'choice', title: 'Decision 4: the opponent’s offer',
      fen: D,
      prompt: 'White to move, two pawns behind. Black’s bishop has just taken a pawn on h3, where the g-pawn can take it. Do you take it?',
      options: [
        { text: 'Yes. The pawn takes the bishop.', why: 'After the capture the knight has two forks, both with check: on h3, winning the bishop on f4, and on f3, winning the queen. At depth 18 the engine gives Black almost six pawns. Note which way this answer was wrong: you took a piece that should have been left.' },
        { text: 'No. Leave it.', correct: true, why: 'The engine agrees. After the capture the knight has two forks, both with check: on h3, winning the bishop on f4, and on f3, winning the queen. The next step asks what to play instead.' },
      ],
    },
    {
      kind: 'move', title: 'Leave it, and play what?',
      fen: D,
      prompt: 'White cannot take the bishop. Find the move the engine prefers instead.',
      accept: [
        { san: 'Qe5', text: 'The queen leaves the square where the knight could fork it and attacks the pawn on c7. In the engine’s line the bishop goes home, White takes on c7 and the queens come off. White is still a pawn down, and the engine gives Black 1.4 pawns: worse, and far from lost.', grade: 'best' },
      ],
      wrong: [
        { san: 'gxh3', text: 'The knight takes on h3 with check and then takes the bishop on f4. Black is three pawns ahead and the white king has nothing in front of it. The engine gives Black almost six pawns.', tag: 'tactical-oversight', line: 'gxh3 Nxh3+ Kh1 Nxf4' },
      ],
      otherwise: 'You left the bishop alone, which is the decision this step is about. At depth 18 the engine prefers one queen move to everything else by half a pawn or more.',
      hints: ['The queen on e1 is one of the two targets of the knight’s forks.', 'Move her to a square where she attacks something.', 'Qe5.'],
      check: 'top', depth: 18,
    },
    {
      kind: 'explain', title: 'Two columns',
      fen: D,
      beats: [
        b('Look back at your four answers. On decisions 1 and 3 the answer was yes. On decisions 2 and 4 it was no.'),
        b('If you were wrong on 1 or 3, you said no to something that worked. If you were wrong on 2 or 4, you said yes to something that did not. Those are different mistakes, and they need different training.'),
        b('Four answers show nothing. The app keeps the same two columns for every yes-or-no drill you have done. They are on the Progress page, under Mistake patterns, in the table “Which way your wrong answers fall”.'),
        b('The table covers eight questions: a sacrifice of your own, a piece the opponent offers, an exchange, a pawn move, a pawn break, compensation for material, a pawn to take when you are better, and whether one move matters. It counts your first answer to each position.'),
        b('It names a lean only when you have answered at least six positions of each kind and the two error rates differ by twenty points or more. That threshold is a rule of thumb, chosen so that two or three answers cannot name one.'),
      ],
    },
    {
      kind: 'choice', title: 'Reading a count',
      fen: A,
      prompt: 'An invented count, to practise reading one. On sacrifices of his own a player has answered 24 positions. Of the 12 that were sound he turned down 7. Of the 12 that were unsound he played 1. What does the count say?',
      options: [
        { text: 'He is weak at sacrifices and should study attacking play in general.', why: 'He got 16 of 24 right, and 7 of his 8 errors are on one side. General study does not aim at that side.' },
        { text: 'He turns down sacrifices that work. He should train on that, and in his games look once more at a sacrifice before he rejects it.', correct: true, why: 'Yes. 7 of 12 is 58%, and 1 of 12 is 8%. The difference is fifty points and it points one way.' },
        { text: 'He should sacrifice more often.', why: 'More accurately, not more often. If he simply says yes more, the other column fills up. He needs to calculate the sound ones far enough to believe them.' },
      ],
    },
    {
      kind: 'reason', title: 'Your own two columns',
      fen: B,
      prompt: 'Pick one decision you face often: exchange or keep, take the pawn or not, attack or wait. Without looking anything up, say which of the two mistakes you think you make more often, and how you would check that.',
      ideas: [
        { label: 'Name the two ways of being wrong', keywords: ['two', 'both', 'either', 'ways', 'kinds', 'yes', 'no', 'column'] },
        { label: 'Say which one you expect', keywords: ['think', 'expect', 'guess', 'suspect', 'believe', 'more often', 'tend', 'usually'] },
        { label: 'Check it against a count', keywords: ['count', 'table', 'progress', 'games', 'tally', 'drill', 'review', 'number'] },
        { label: 'Aim the training at that side', keywords: ['train', 'drill', 'practice', 'practise', 'work on', 'study', 'side'] },
      ],
      model: 'Exchanges. The two mistakes are exchanging when the pieces should stay on, and keeping them on when the exchange was right. I think I make the first more often: when I am a little worse I exchange to feel safer. To check it I would go through my last twenty losses and mark every exchange the engine counts as costing half a pawn or more, and I would do the drill “Trade or keep?” until the table on the Progress page has enough answers to say something. If the count agrees with me, I train on positions where the answer is to keep the pieces. If it says the opposite, I believe the count.',
    },
    {
      kind: 'review', title: 'What to keep',
      fen: A,
      principle: 'A lean is the direction of many wrong answers to one kind of question. It is found by counting, and corrected by aiming at its side.',
      points: [
        'Every yes-or-no decision has two ways of being wrong. Notice which one you made.',
        'One game shows a mistake. Only a count shows a lean.',
        'Compare the two error rates, not the total.',
        'Correcting a lean means getting that side right, not saying yes or no more often.',
        'When your own impression and the count disagree, believe the count and collect more answers.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'I know my style, so I know my biases.', reality: 'An impression of your own play is itself an answer that can be wrong. The count of your answers is the check on it.' },
    { myth: 'A cautious player should force himself to sacrifice more.', reality: 'That fills the other column. The aim is to get the sound ones right, which means calculating them far enough to believe them.' },
    { myth: 'A lean shows in the result of a game.', reality: 'It shows in which way the wrong decisions point, over many decisions of the same kind.' },
  ],
  takeaways: [
    'Two ways to be wrong on every yes-or-no decision.',
    'Count both, and compare the rates.',
    'Train the side the count points to.',
  ],
  practice: { themes: ['lean-check'], count: 16, note: 'The drill “Yes or no: eight kinds of decision” mixes positions from eight earlier drills, two of each question. Your first answer to every position goes into the table “Which way your wrong answers fall” on the Progress page. It needs at least six answers of each kind before it says anything about a question.' },
});

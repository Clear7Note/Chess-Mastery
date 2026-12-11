import { b, defineLesson } from './_dsl';

// from games the engine played against itself
const WORST = 'r4rk1/3qbpp1/p1b1pn1p/8/2BP4/N3R3/PB3PPP/2RQ2K1 b - - 2 19';
const MEND = 'r1br2k1/p4p1p/1qp1p1p1/3n4/2B5/2N2P2/PPPQ2PP/2KR3R w - - 0 16';
const FILE = '2r2rk1/4bppp/5n2/pN1p4/1p4PB/4P2P/PP3P2/2R2RK1 w - - 0 26';
const QUEENS = 'r3r1k1/pp3pp1/1n3q1p/2p5/3p1Q2/1P1P1NP1/P1P2P1P/R2R2K1 b - - 1 21';
const ENDING = '6k1/3b1p2/4p1p1/1N4p1/p1rP4/P4P1P/6PK/1R6 b - - 0 44';

export default defineLesson({
  id: 'b5-m2-small-edge', band: 5, module: 'b5-m2', order: 5,
  title: 'Converting small advantages: the exchange that keeps it',
  summary: 'A small advantage is not one big thing. It is two or three small ones that can be named: a pawn with no neighbours, a knight at the edge, a file, a better minor piece. Nothing can be won by force yet, so the advantage has to be kept until it grows, and the commonest way to lose it is an exchange that takes one of those things off the board. In five positions from engine games, with material level and the engine giving you about a pawn and a half, an exchange is on offer. Four times the engine rates it more than a pawn worse than leaving the pieces on. Once it is the move that nearly doubles the advantage.',
  objectives: [
    'Say what a small advantage is made of, piece by piece and pawn by pawn',
    'Before an exchange, ask whether the piece you remove is part of his problem or part of your advantage',
    'Leave his worst piece on the board and his damaged pawns unmended',
    'On an open file, make him take so that you take back',
    'Exchange when his recapture costs him, and check that the advantage survives into the position that is left',
  ],
  concepts: ['practical.small-edge', 'planning.trades', 'practical.maintain'],
  prerequisites: ['b5-m2-tension'],
  minutes: 40, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'What a small advantage is made of', orient: 'b',
      fen: WORST,
      beats: [
        b('From a game the engine played against itself. You are Black. Material is level, and the engine gives you a pawn and a half.'),
        b('An advantage of this size is not one big thing. It is a few small ones, and they can be named. White’s d-pawn has no pawn beside it, and the square in front of it is yours. His knight stands on a3, at the edge, and its only safe squares are behind it.', 'R:d4', 'G:d5', 'R:a3'),
        b('Nothing here can be won by force. The advantage has to be kept, move after move, until it grows. The commonest way to lose it is an exchange.'),
        b('Every exchange takes two pieces off the board. Before you make one, ask about the enemy piece you would remove: is it part of his problem, or is it part of my advantage?'),
      ],
    },
    {
      kind: 'move', title: 'His worst piece', orient: 'b',
      prompt: 'Your bishop on e7 can take the knight on a3. Decide whether it should, and play your move.',
      accept: [
        { san: 'Nd5', text: 'The knight takes the square in front of the isolated pawn, and the knight on a3 stays where it is, doing nothing. The engine keeps Black a pawn and a half ahead.', grade: 'best' },
        { san: 'Rfb8', text: 'A useful move that leaves the knight on a3 alone. The engine rates it almost as highly as the knight move.', grade: 'good' },
      ],
      wrong: [
        { san: 'Bxa3', text: 'You have exchanged a good bishop for the worst piece on the board. White takes back with his bishop, which now looks down an open diagonal at your rook on f8. Of the things your advantage was made of, only the pawn on d4 is left. The engine calls the game level.', tag: 'wrong-exchange', line: 'Bxa3 Bxa3' },
      ],
      otherwise: 'Leave the knight on a3 where it is. Now find the best square for one of your own pieces: what belongs in front of an isolated pawn?',
      hints: ['How many safe squares does the knight on a3 have, and where are they?', 'Which of your pieces can stand on d5?', 'Nd5.'],
      check: 'top',
    },
    {
      kind: 'explain', title: 'Part of his problem', orient: 'b',
      beats: [
        b('A badly placed piece is worth less than its count. The knight on a3 counted three points and was doing the work of none.'),
        b('To exchange it is to do White’s work for him: his problem leaves the board, and one of your working pieces leaves with it.'),
        b('So the first rule of exchanging with a small advantage: do not exchange his worst piece. If you must exchange something, exchange his best.'),
      ],
    },
    {
      kind: 'move', title: 'An exchange that mends',
      fen: MEND,
      prompt: 'From a game the engine played against itself. You are White, material is level, and the engine gives you more than a pawn. Black’s pawns on a7 and c6 have no neighbours. His knight on d5 can be taken by your bishop or by your knight. What do you play?',
      accept: [
        { san: 'Na4', text: 'The knight attacks the queen and is on its way to c5, the square in front of the isolated pawn. The pawns on a7 and c6 stay as they are. The engine keeps White more than a pawn ahead.', grade: 'best' },
        { san: 'Rhe1', text: 'The last piece comes into play and the knight on d5 is left alone. The engine rates this a little below the knight move.', grade: 'good' },
      ],
      wrong: [
        { san: 'Bxd5', text: 'Look at the recapture, as in the last lesson. The c-pawn takes back. It is no longer alone: it stands beside the e-pawn in the centre. One of the things your advantage was made of has been mended by your own move, and your bishop has gone to pay for it. The engine calls the game level.', tag: 'wrong-exchange', line: 'Bxd5 cxd5' },
        { san: 'Nxd5', text: 'Whichever pawn takes back, Black’s pawns are better than they were. The c-pawn joins the centre, or the e-pawn takes and opens the diagonal of his bishop on c8. The engine calls the game level.', tag: 'wrong-exchange', line: 'Nxd5 exd5' },
      ],
      otherwise: 'The knight on d5 is a good piece, but taking it mends Black’s pawns. Leave it. Which of your pieces can improve its square and make a threat as it goes?',
      hints: ['If you take on d5, which pawn takes back, and what does that do to the pawn on c6?', 'Which of your pieces can attack the queen?', 'Na4.'],
      check: 'top',
    },
    {
      kind: 'move', title: 'Who takes on the open file?',
      fen: FILE,
      prompt: 'From a game the engine played against itself. You are White with level material, and the engine gives you nearly a pawn and a half: Black’s d-pawn is isolated and his queenside pawns have advanced a long way. The rooks face each other on the only open file. Do you exchange them?',
      accept: [
        { san: 'Na7', text: 'The knight attacks the rook. If it takes on c1, you take back and the file is yours. If it leaves the file, the file is yours as well. And the knight is on its way to c6. The engine keeps White nearly a pawn and a half ahead.', grade: 'best' },
        { san: 'Nd4', text: 'The knight goes to a good square and you have not given up the file. The engine rates this a little below the move to a7, which makes the rook decide at once.', grade: 'good' },
      ],
      wrong: [
        { san: 'Rxc8', text: 'His rook takes back, and now it is his rook that stands alone on the open file. The same pair of rooks leaves the board as in the best line, but the file has changed hands. The engine calls the game level.', tag: 'wrong-exchange', line: 'Rxc8 Rxc8' },
        { san: 'Bxf6', text: 'His bishop takes back and looks down the long diagonal at your pawn on b2. The engine leaves White almost nothing.', tag: 'wrong-exchange', line: 'Bxf6 Bxf6' },
      ],
      otherwise: 'The open file is the thing to fight for. If you take his rook he takes back and has it. Can you make his rook take yours?',
      hints: ['After an exchange of rooks, whose rook is left on the c-file?', 'Which of your pieces can attack the rook on c8?', 'Na7.'],
      check: 'top',
    },
    {
      kind: 'explain', title: 'The file goes to the side that takes back',
      beats: [
        b('When rooks face each other on an open file, the side that takes gives the file away, and the side that takes back gets it.'),
        b('So do not take. Make him take, by attacking his rook, or bring a second rook behind the first and wait.'),
        b('It is the rule from the last lesson in another form. An exchange is two moves, and it is judged by the second.'),
      ],
    },
    {
      kind: 'move', title: 'The exchange to make', orient: 'b',
      fen: QUEENS,
      prompt: 'From a game the engine played against itself. You are Black with level material and a small advantage: more room in the centre, and a rook already on the open e-file. The queens face each other. Do you exchange them, and if so, where?',
      accept: [{ san: 'Qxf4', text: 'This time you take, because of how he has to take back. The g-pawn recaptures, and White has two f-pawns on one file and an h-pawn with no neighbour. Your knight comes to d5 and attacks the front f-pawn, and your rook goes to e2. The engine puts Black nearly two pawns ahead.', grade: 'best' }],
      wrong: [
        { san: 'Nd5', text: 'Now the choice is his. He takes on f6, your knight takes back, and nothing in his position has been damaged. The same queens are off, and the engine calls the game level.', tag: 'wrong-exchange', line: 'Nd5 Qxf6 Nxf6' },
      ],
      otherwise: 'The queens are going to be exchanged on one square or the other. On which square does the recapture cost White something?',
      hints: ['If you take on f4, which white piece or pawn has to take back?', 'What do White’s kingside pawns look like after that?', 'Qxf4.'],
      reply: { move: 'gxf4', beats: [b('The pawn has to take, or White is a queen down. Two f-pawns on one file, and the h-pawn alone.', 'R:f4', 'R:f2', 'R:h2')] },
      check: 'top',
    },
    {
      kind: 'explain', title: 'One exchange, two squares', orient: 'b',
      beats: [
        b('Queens for queens, on f4 or on f6. On f4 a pawn had to recapture and his kingside was broken. On f6 a knight would have recaptured and nothing would have changed.'),
        b('So this is when to exchange with a small advantage: when his recapture costs him something that lasts.'),
        b('And when an exchange is coming whatever you do, be the one who chooses the square.'),
      ],
    },
    {
      kind: 'move', title: 'Will the advantage survive?', orient: 'b',
      fen: ENDING,
      prompt: 'From a game the engine played against itself. You are Black. Material is level, and the engine gives you a pawn and a half: your bishop is better than his knight, which is tied to guarding the pawns on d4 and a3, and your rook is active. Your bishop can take the knight, and then your rook wins the pawn on d4. Do you?',
      accept: [
        { san: 'f5', text: 'You keep the bishop. The pawn on f5 closes the fifth rank, so the pawn on g5 cannot be attacked along it, and your king has a path to f6. The knight is still tied to its two pawns. The engine keeps Black a pawn and a half ahead.', grade: 'best' },
        { san: 'Bc6', text: 'You keep the bishop and give it a safe square on the long diagonal. The engine rates this a little below the pawn move.', grade: 'good' },
      ],
      wrong: [
        { san: 'Bxb5', text: 'The rook takes back, you take on d4, and his rook takes on g5. Pawns are level again. The bishop that made your advantage is gone, and what is left is a rook ending with four pawns each. The engine gives Black a third of a pawn.', tag: 'wrong-exchange', line: 'Bxb5 Rxb5 Rxd4 Rxg5' },
      ],
      otherwise: 'The knight on b5 is tied to two pawns and your bishop can take it whenever you like. So there is no hurry. What can you improve first, so that nothing of yours is loose?',
      hints: ['After the bishop takes and the rook takes back, what does the white rook attack along the fifth rank?', 'Which pawn move closes that rank?', 'f5.'],
      check: 'top',
    },
    {
      kind: 'explain', title: 'What is left afterwards', orient: 'b',
      beats: [
        b('A better minor piece is an advantage only while the minor pieces are on the board. Exchange them, and the advantage has to be found somewhere else in the position.'),
        b('Here there was nowhere else. The pawn you won was paid for with a pawn, and a rook ending with level pawns was all that remained.'),
        b('Before an exchange, picture the position that will be left and name your advantage in it. If you cannot name one, the exchange has spent it.'),
      ],
    },
    {
      kind: 'choice', title: 'Before any exchange',
      prompt: 'You are a little better, and an exchange of pieces is on offer. Which question comes first?',
      options: [
        { text: 'Is the piece I would remove part of his problem or part of my advantage, and what does the recapture change?', correct: true, why: 'Those two questions decided all five positions. The knight on a3 was his problem. Taking the knight on d5 would have mended his pawns. The rook exchange was decided by who took back, and so was the queen exchange.' },
        { text: 'Does the exchange bring me closer to an ending?', why: 'It does, and that is good only if the advantage is still there when you arrive. In the last position the ending was level.' },
        { text: 'Is my piece worth more or less than his?', why: 'On the count they were equal every time. A knight at the edge and a bishop on an open diagonal are both worth three points, and they are not worth the same.' },
      ],
      hints: ['What was different about the piece on a3 and the piece that could take it?'],
    },
    {
      kind: 'reason', title: 'In your own words',
      fen: FILE,
      prompt: 'This is the third position. Explain why White should not take the rook on c8, and what he should play.',
      ideas: [
        { label: 'If White takes, the black rook takes back and holds the file', keywords: ['takes back', 'recapture', 'his rook', 'black rook', 'holds the file', 'has the file'] },
        { label: 'The open file is the thing being fought for', keywords: ['open file', 'c-file', 'only file'] },
        { label: 'The knight goes to a7 and attacks the rook', keywords: ['a7', 'knight', 'attack'] },
        { label: 'If Black takes on c1, White takes back and has the file', keywords: ['c1', 'white takes back', 'file is white', 'gets the file', 'file is yours', 'file is his'] },
        { label: 'An exchange is judged by the recapture', keywords: ['second move', 'who takes back', 'judged', 'side that takes back'] },
      ],
      model: 'The c-file is the only open file, and both sides have one rook on it. If White takes on c8, Black’s rook takes back and is left alone on the file. So White plays the knight to a7, attacking the rook. If Black takes on c1, White takes back and has the file; if the rook moves away, White has it too. The same rooks are exchanged either way, and the file goes to the side that takes back.',
    },
    {
      kind: 'review', title: 'What to keep',
      principle: 'A small advantage is made of a few things you can name. An exchange takes pieces off the board, and with them it can take one of those things. Exchange only when the piece you remove was helping him, or when his recapture costs him something that lasts.',
      points: [
        'Name what your advantage is made of before you touch anything.',
        'Do not exchange his worst piece, and do not mend his pawns for him.',
        'On an open file, make him take, so that you take back.',
        'Exchange where his recapture damages him, and choose the square yourself.',
        'Picture the position after the exchange and name your advantage in it.',
      ],
      exceptions: [
        'In four of these five positions the right move was to avoid the exchange. That reflects what was found: of forty positions of this kind in the first set of engine games searched, thirty favoured avoiding the exchange and ten favoured making it.',
        'With a large advantage in material the rule turns round, and exchanging pieces is the simplest way to win. This lesson is about advantages too small for that.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'When you are better, exchanging pieces brings the win closer.', reality: 'That is for a material advantage. In four of these positions the exchange cost more than a pawn by the engine’s count, because it removed the thing the advantage was made of.' },
    { myth: 'A bishop for a knight is an even exchange.', reality: 'On the count. In the first position the knight had two safe squares, both backwards, and the bishop that could take it was a working piece. The engine rated the exchange a pawn and a half down.' },
    { myth: 'It does not matter who takes first when the same pieces come off.', reality: 'In the third position the same rooks were exchanged in both lines and the open file went to whoever took back. In the fourth the same queens came off, and only on f4 did a pawn have to recapture.' },
  ],
  takeaways: [
    'Name the advantage.',
    'Leave his worst piece on.',
    'Do not mend his pawns.',
    'Make him take; you take back.',
    'Exchange where the recapture hurts.',
  ],
  practice: { themes: ['expert-swap'], count: 6, note: 'Positions with level material in which you are a little better and an exchange of equal pieces is on offer. The two answers come in turn as far as the bank allows: avoid it, or make it. Not explained by hand: after your answer you see the line after the exchange and the line without it.' },
  related: ['b2-m3-trades', 'b4-m5-maintain', 'b5-m2-tension'],
});

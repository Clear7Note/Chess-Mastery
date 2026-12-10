import { b, defineLesson } from './_dsl';

// The Benko Gambit, before Black's third move
const BG = '1.d4 Nf6 2.c4 c5 3.d5';
// a standard line of the Benko Gambit, up to White's twelfth move
const LINE = `${BG} b5 4.cxb5 a6 5.bxa6 g6 6.Nc3 Bxa6 7.e4 Bxf1 8.Kxf1 d6 9.Nf3 Bg7 10.g3 O-O 11.Kg2 Nbd7 12.Re1`;

export default defineLesson({
  id: 'b4-m4-lasting', band: 4, module: 'b4-m4', order: 4,
  title: 'Long-term compensation',
  summary: 'Some compensation needs threats and is gone when they stop. Some needs nothing: open files against weak pawns, a sound structure against a broken one, better pieces. This lesson gives one test that tells the two apart, taking the queens off the board in your head, and tries it with the engine on the Benko Gambit and on the Marshall Attack of the last lesson. Then you judge two queenless positions from engine games.',
  objectives: [
    'Tell compensation that lasts from compensation that has to be used at once',
    'Apply the queens-off test: would the compensation survive an exchange of queens?',
    'Name the lasting kinds: files against weak pawns, structure, better pieces, a better king in the ending',
    'Welcome exchanges a pawn down when the compensation is of the lasting kind',
    'Judge whether compensation in a queenless position is enough or falls short',
  ],
  concepts: ['sacrifice.long-term', 'evaluation.lasting', 'evaluation.compensation'],
  prerequisites: ['b4-m4-initiative'],
  minutes: 40, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'Two kinds of compensation', orient: 'b',
      fen: BG,
      beats: [
        b('In the last lesson Black was a pawn down and had to make a threat with every move. One quiet move, or an exchange of queens, and he was a pawn down for nothing. That is compensation of the passing kind.'),
        b('There is another kind, which needs no threats at all. It consists of things that stay where they are: a file that is open for good, a pawn that is weak for good, a piece that stands better than its opposite number and will go on standing better.'),
        b('The side with this kind of compensation is in no hurry, and does not mind exchanges. That gives a simple test, which this lesson tries out with the engine.'),
        b('The example is the Benko Gambit. Black is to play his third move.'),
      ],
    },
    {
      kind: 'sequence', title: 'A pawn for two files', orient: 'b',
      moves: [
        { san: 'b5', text: 'Black offers the b-pawn.', ann: ['Y:b5'] },
        { san: 'cxb5' },
        { san: 'a6', text: 'And then the a-pawn, so that both files will be cleared of black pawns.' },
        { san: 'bxa6' }, { san: 'g6' }, { san: 'Nc3' },
        { san: 'Bxa6', text: 'Black takes one pawn back. He is a pawn down, and he will not try to win it back for a long time.' },
        { san: 'e4' },
        { san: 'Bxf1', text: 'The bishops are exchanged on f1, where the king has to take back.' },
        { san: 'Kxf1', text: 'White can no longer castle.' },
        { san: 'd6' }, { san: 'Nf3' }, { san: 'Bg7' },
        { san: 'g3' }, { san: 'O-O' },
        { san: 'Kg2', text: 'White has castled by hand, at the cost of an extra move.' },
        { san: 'Nbd7' }, { san: 'Re1' },
      ],
    },
    {
      kind: 'squares', title: 'The targets', orient: 'b',
      prompt: 'Black’s rooks have two files with no black pawn on them. Tap the two white pawns that stand at the end of those files.',
      what: 'pieces', answer: ['a2', 'b2'],
      right: 'The pawns on a2 and b2. A black rook will stand on the a-file and another on the b-file, and the bishop on g7 looks down the long diagonal towards b2 as well. One of these two pawns is White’s extra pawn, and to make use of it he has to advance it under fire.',
      wrongText: 'Look for the files on which Black has no pawn of his own. Which white pawns stand on them?',
      revealAnn: ['R:a2', 'R:b2', 'G:a8>a2', 'G:b8>b2', 'G:g7>b2'],
      hints: ['Black gave his a-pawn and his b-pawn.', 'The white pawns on those files have not moved.', 'a2 and b2.'],
    },
    {
      kind: 'explain', title: 'What Black has', orient: 'b',
      beats: [
        b('**Two files.** The a-file and the b-file are open for Black’s rooks for the rest of the game, and each ends at a white pawn.', 'G:a8>a2', 'G:f8>b8', 'R:a2', 'R:b2'),
        b('**A sound structure.** Black’s six pawns stand in one group, each of them protected or easily protected. White has nothing to attack.', 'G:c5', 'G:d6', 'G:e7', 'G:f7', 'G:g6', 'G:h7'),
        b('**No hurry.** None of this is a threat, and none of it depends on the white king. Nothing here has to be used on the next move.'),
        b('The engine has White a little over half a pawn better, with its own choice of move for Black. That is the same number it gave White at move three, before the pawn was offered. By its count the pawn has cost Black nothing.'),
      ],
    },
    {
      kind: 'sequence', title: 'An offer to exchange queens', orient: 'b',
      moves: [
        { san: 'Qb6', text: 'One of several moves here. The engine prefers a knight move to g4 by about a third of a pawn.' },
        { san: 'Qe2', text: 'A possible reply. Now Black can offer the exchange of queens.' },
      ],
    },
    {
      kind: 'candidates', title: 'A pawn down, and offering the queens',
      prompt: 'Black is a pawn down. Compare three moves.',
      moves: [
        { san: 'Qa6', verdict: 'best', text: 'Black offers to exchange queens, a pawn down. In the Marshall Attack the same offer cost Black more than a pawn of the engine’s score. Here it is one of the engine’s two first choices: without queens the rooks press on a2 and b2 exactly as before.', ann: ['G:b6>a6', 'Y:a6>e2'] },
        { san: 'Rfb8', verdict: 'best', text: 'The second rook comes to its file. The engine rates this level with the queen move: Black can exchange queens or not, as he likes.', ann: ['G:f8>b8'] },
        { san: 'Qb7', verdict: 'good', text: 'The queen steps back on the file to make room for the rook. A little slower, and the engine puts it a little behind.', ann: ['Y:b6>b7'] },
      ],
    },
    {
      kind: 'choice', title: 'The queens-off test: Benko',
      fen: 'r4rk1/3nppbp/3p1np1/2pP4/4P3/2N2NP1/PP3PKP/R1B1R3 b - - 0 12',
      prompt: 'A constructed position: the Benko position after White’s twelfth move, with both queens lifted off the board. With the queens on, the engine had White a little over half a pawn better. What does it say now?',
      options: [
        { text: 'White is clearly better: without queens Black has no attack, and he is a pawn down.', why: 'Black had no attack to lose. His compensation was two files and a sound structure, and they are still there.' },
        { text: 'About level. Black is no worse off without the queens, and if anything better.', correct: true, why: 'The engine has the game level, with Black fractionally ahead. The rooks, the bishop and the knights press on a2 and b2 as before, and White’s extra pawn is no easier to use. This compensation does not need the queens.' },
        { text: 'Black is winning.', why: 'No. The engine has the game about level: full value for the pawn, and no more.' },
      ],
      hints: ['What was Black’s compensation made of?', 'Did any of it need a queen?'],
    },
    {
      kind: 'choice', title: 'The queens-off test: Marshall',
      fen: 'r1b2rk1/5ppp/p1pb4/1p1n4/3P4/1BP3P1/PP3P1P/RNB1R1K1 w - - 0 15',
      prompt: 'Another constructed position: the Marshall position from the last lesson after Black’s 14th move, with both queens lifted off the board. With the queens on, the engine had the game level. What does it say now?',
      options: [
        { text: 'Still level: Black’s pieces are as active as before.', why: 'They are active, and they have nothing to aim at. The threats were against the king, and the queen was making them.' },
        { text: 'White is about a pawn and a half better.', correct: true, why: 'That is the engine’s score. White is a pawn ahead, the weak squares round his king no longer matter, and he has time to develop. Black’s compensation was the initiative, and it left the board with the queen.' },
        { text: 'Black is better: he is ahead in development.', why: 'He is ahead in development, and without the queen there is nothing for that lead to do before White catches up.' },
      ],
      hints: ['What was Black’s compensation in the Marshall?', 'Which piece was making the threats?'],
    },
    {
      kind: 'explain', title: 'The test',
      beats: [
        b('Before you give a pawn, and when you are judging a position a pawn down, take the queens off the board in your head.'),
        b('If the compensation is still there, it is the lasting kind. You may play slowly, and you may exchange pieces. Usually it is one or more of these: files that end at weak pawns, a sound structure against a broken one, a better minor piece, a king that will be nearer the action in the ending.'),
        b('If it has gone, it was the initiative. Then the last lesson applies: every move a threat, and keep the queens on.'),
        b('The test says what kind of compensation you have. It does not say whether there is enough of it. For that you still have to count what the opponent can attack and what you can.'),
      ],
    },
    {
      kind: 'choice', title: 'Enough or short? First position',
      fen: '5r2/8/1k3bp1/2p2b2/PpP4p/4RB1P/P2B2P1/2K5 w - - 0 38',
      prompt: 'From a game the engine played against itself. There are no queens, and White is a pawn ahead: Black has just given one. Is Black’s compensation enough?',
      options: [
        { text: 'Enough: the engine has the game level.', correct: true, why: 'White’s extra pawn is one of two a-pawns that stand on the same file and cannot protect each other, and his c-pawn stands alone as well. The black king is next to them, and in the engine’s line it walks to a5 and attacks the pawn on a4. Black’s pawns on b4 and c5 protect each other and hold the queenside. White has more pawns, and Black has better ones.' },
        { text: 'Short: White is simply a pawn up in an ending.', why: 'Count what each side can attack. All three white queenside pawns stand alone, and the black king is beside them. The engine has the game level.' },
      ],
      hints: ['Look at White’s pawns on the queenside. Which of them is protected by another pawn?', 'Where is the black king?'],
    },
    {
      kind: 'choice', title: 'Enough or short? Second position',
      fen: '2br4/p1r2pk1/2n1pp1p/1B6/3P4/2P1N1PP/P4P2/2RR2K1 b - - 0 31',
      prompt: 'From another engine game. There are no queens, and White is a pawn ahead: Black pushed his b-pawn to b5 and the bishop took it. Is Black’s compensation enough?',
      options: [
        { text: 'Enough: the b-file is open for Black’s rooks.', why: 'The file is open, and it leads nowhere: there is no white pawn on it to attack, and White’s bishop stands on it. An open file is compensation when it ends at a target.' },
        { text: 'Short: the engine has White about a pawn and a half better.', correct: true, why: 'Go through the list. Files: one, with nothing at the end of it. Structure: it is Black who has the broken pawns, alone on a7 and doubled on the f-file, while White’s c-pawn and d-pawn hold each other. Pieces: Black’s are no better placed than White’s. The pawn bought nothing that lasts, and the engine counts it in full.' },
      ],
      hints: ['Which white pawn could a black rook attack?', 'Compare the two pawn structures.'],
    },
    {
      kind: 'reason', title: 'In your own words',
      fen: LINE, orient: 'b',
      prompt: 'The Benko position after White’s twelfth move. Black is a pawn down. Explain why he does not mind an exchange of queens here, when in the Marshall Attack it would have lost him the game.',
      ideas: [
        { label: 'Two open files that end at a2 and b2', keywords: ['a-file', 'b-file', 'files', 'a2', 'b2', 'rooks'] },
        { label: 'A sound structure with nothing to attack', keywords: ['structure', 'sound', 'one group', 'no weakness', 'nothing to attack', 'island'] },
        { label: 'None of it depends on the king or on threats', keywords: ['no attack', 'king', 'threat', 'lasting', 'stays', 'long'] },
        { label: 'In the Marshall the compensation was the initiative', keywords: ['marshall', 'initiative', 'time', 'queen', 'threats'] },
      ],
      model: 'Black’s compensation is two files that are open for good and end at the pawns on a2 and b2, the bishop that looks at b2 as well, and a pawn structure with nothing in it for White to attack. None of that is a threat to the king, so none of it needs the queen: with the queens off, the engine rates the position no worse for Black. In the Marshall the compensation was the initiative, a series of threats to the king made mostly by the queen. When the queens came off there, the threats ended and Black was just a pawn down.',
    },
    {
      kind: 'review', title: 'What to keep',
      principle: 'Take the queens off in your head. Compensation that is still there lasts, and may be played slowly. Compensation that has gone was the initiative, and must be used now.',
      points: [
        'Lasting compensation is made of things that stay: files that end at weak pawns, a sound structure against a broken one, better pieces, a better king for the ending.',
        'With lasting compensation you may exchange pieces, queens included.',
        'An open file is worth something when there is a target at the end of it.',
        'The test tells you the kind of compensation, not the amount. Count the targets on both sides for that.',
        'The defender’s remedy is the same as ever: give the material back to get rid of the pressure.',
      ],
      exceptions: [
        'The engine’s verdict on the Benko depends on the line. In the position of this lesson it rates the pawn as costing nothing. After other twelfth moves for Black in the same position it has White about a pawn better.',
        'Lasting does not mean permanent. If White manages to advance the a-pawn and the b-pawn safely, the files close and the extra pawn becomes a passed pawn.',
        'With very few pieces left, even good pressure may not be enough to win the pawn back, and then a pawn is a pawn.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'A pawn down, avoid exchanges.', reality: 'That holds for the initiative. With lasting compensation, exchanges often help: in the Benko position the engine rated Black no worse with the queens off than with them on.' },
    { myth: 'Compensation means an attack.', reality: 'In the Benko, Black attacks two pawns on the far side of the board from the king, slowly, with no threat to the king at all.' },
    { myth: 'An open file is always worth something.', reality: 'It is worth what stands at the end of it. In the second engine position the open file led to nothing, and the pawn was simply lost.' },
  ],
  takeaways: [
    'Take the queens off in your head.',
    'Still there? It lasts. Play slowly.',
    'Gone? It was the initiative. Use it now.',
    'A file needs a target.',
    'The test gives the kind, not the amount.',
  ],
  practice: { themes: ['psac-lasting'], count: 8 },
  related: ['b4-m1-compensation', 'b4-m1-lasting'],
});

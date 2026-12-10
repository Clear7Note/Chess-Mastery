import { b, defineLesson } from './_dsl';

export default defineLesson({
  id: 'b3-m1-evaluate', band: 3, module: 'b3-m1', order: 4,
  title: 'The end of the line: giving a verdict',
  summary: 'A calculated line is worth exactly what its last position is worth. Learn to judge that position in a fixed order: count everything that was exchanged, look at the kings, then at the pieces, and use what you already know about endgames to stop calculating early.',
  objectives: [
    'Count a line as a balance of everything given and everything taken',
    'Judge the common uneven trades: rook and pawn for two pieces, queen for rook and piece',
    'Look at king safety before trusting a material count',
    'Stop calculating when the line reaches an ending whose result you know',
  ],
  concepts: ['calc.evaluate', 'awareness.counting'],
  prerequisites: ['b3-m1-forcing'],
  minutes: 30, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'A line needs a verdict',
      fen: '4r1k1/5p2/3qr1pp/p1nN4/P1RQ4/3R3P/6P1/7K w - - 2 45',
      beats: [
        b('You can calculate a line perfectly and still choose the wrong move, if you misjudge the position at the end of it. The last two chapters were about getting to the end of a line. This one is about what to do when you are there.'),
        b('Ask three questions, always in this order. **One: what has been exchanged?** Count everything that left the board, on both sides, and not only the last capture.'),
        b('**Two: are the kings safe?** A material count means nothing if one king is about to be mated.'),
        b('**Three: whose pieces are better?** Only when material and kings are settled does activity decide.'),
        b('Then put the answer in words: winning, better, level, worse, lost. In this position from a practice game White has a forcing line. Calculate it, and then we will count.'),
      ],
    },
    {
      kind: 'calc', title: 'Count the whole line',
      prompt: 'Follow this without moving the pieces. The knight checks on f6, and the rook from e6 takes it. Then White takes the queen on d6, the rook takes back, and White’s rook takes that rook.',
      line: 'Nf6+ Rxf6 Qxd6 Rxd6 Rxd6',
      question: {
        type: 'choice', prompt: 'Five captures and a check. Compared with the starting position, what has White won?',
        options: [
          { text: 'A queen.', why: 'White took a queen, and gave his own queen for it. Count both columns.' },
          { text: 'A rook.', why: 'White took a rook at the end, but the line began by giving up a knight. The knight belongs in the count.' },
          { text: 'A rook for a knight.', correct: true, why: 'Right. White gave a knight and a queen, and took a queen and a rook. The queens cancel, and what is left is a rook for a knight: two points.' },
          { text: 'Nothing. It is an even exchange.', why: 'The queens cancel, but a rook for a knight is left over.' },
        ],
      },
      reveal: [
        b('Write it as two columns. **Given:** knight, queen. **Taken:** queen, rook. Cross out what appears in both, and a rook for a knight remains. Players call that winning the exchange.', 'R:d5>f6', 'R:d4>d6'),
        b('Now the full verdict. Material: White has two rooks against rook and knight, and Black has one pawn more. Kings: both safe. Pieces: White’s rooks are active and the pawn on a5 is weak. In words: **White is clearly better and should win**.'),
        b('The knight check worked because it uncovered the white queen’s attack along the d-file, and because the rook on e6 was the only defender of the black queen. When that rook took the knight, the queen was left hanging.'),
      ],
    },
    {
      kind: 'move', title: 'Play the first move',
      fen: '4r1k1/5p2/3qr1pp/p1nN4/P1RQ4/3R3P/6P1/7K w - - 2 45',
      prompt: 'You have the verdict. Start the line.',
      accept: [{ san: 'Nf6+', text: 'The knight leaves the d-file with check and uncovers your queen’s attack on the black queen. If the rook takes the knight, the black queen has lost her defender. If the king moves instead, you take the queen and come out further ahead still.', grade: 'best' }],
      wrong: [
        { san: 'Nc3', text: 'The knight uncovers your queen, but without check, so Black has a free move. He trades queens on d4 and nothing has been won. The knight had to leave with check.', tag: 'calculation', line: 'Nc3 Qxd4' },
        { san: 'Ne7+', text: 'A check, but the queen simply takes the knight.', tag: 'hanging-piece', line: 'Ne7+ Qxe7' },
      ],
      otherwise: 'Your queen and rook are lined up on the d-file, and your own knight stands between them and the black queen. Move the knight away with check.',
      hints: ['Which black piece defends the queen on d6?', 'A knight check that this defender has to answer would leave the queen alone.', 'Nf6+.'],
      check: 'unique',
    },
    {
      kind: 'explain', title: 'When the points are equal',
      fen: 'r1bq1rk1/pppp1ppp/2n2n2/2b1p1N1/2B1P3/3P4/PPP2PPP/RNBQ1RK1 w - - 1 7',
      beats: [
        b('The point values are a first estimate: pawn one, knight and bishop three, rook five, queen nine. Some trades are equal on points and unequal on the board.'),
        b('This position comes up in the Italian Game. White’s knight and bishop both attack f7, and f7 is defended twice. White can take twice there and come out with a rook and a pawn for a bishop and a knight. Six points for six.', 'R:g5>f7', 'R:c4>f7'),
        b('In the middlegame **two minor pieces are usually worth more than a rook and a pawn**. Two pieces can attack one square twice. A rook needs open files, and early in the game there are none.'),
        b('The other common uneven trades: a queen is worth about a rook, a minor piece and a pawn. Two rooks are a little more than a queen if they work together. Three minor pieces usually beat a queen.'),
      ],
    },
    {
      kind: 'candidates', title: 'Six points for six',
      prompt: 'You are White. Compare the double capture on f7 with two quiet moves.',
      moves: [
        { san: 'Nxf7', verdict: 'mistake', text: 'After the rook takes, the bishop takes with check and the king takes, the count is level and the position is not. White has given up his only two developed pieces. Black has three minor pieces in play and White has none, and the black king walks back to g8 in one move.', line: 'Nxf7 Rxf7 Bxf7+ Kxf7', ann: ['R:g5>f7'] },
        { san: 'c3', verdict: 'best', text: 'A quiet move that prepares to advance in the centre. The pieces stay on, and the position is level.', ann: ['G:c2>c3'] },
        { san: 'Nf3', verdict: 'good', text: 'The knight admits it had nothing to do on g5 and goes back. That costs a move, and it is still far better than the trade.', ann: ['G:g5>f3'] },
      ],
    },
    {
      kind: 'choice', title: 'A quick count',
      prompt: 'You calculate a line in which you give up your queen and take a rook, a bishop and a pawn. Both kings are safe at the end. What is the right verdict on material?',
      options: [
        { text: 'I am winning: three things for one.', why: 'Count points, not pieces. A queen is nine, and rook, bishop and pawn are nine.' },
        { text: 'I am losing: a queen is the strongest piece.', why: 'She is, and she is also outnumbered. Nine points have been traded for nine.' },
        { text: 'About level. What decides it is whose pieces work together better.', correct: true, why: 'Right. Nine for nine. With material this unusual, the third question decides: an active queen against scattered pieces is strong, and a rook and bishop that defend each other and attack one target are just as strong.' },
        { text: 'It cannot be judged without calculating further.', why: 'If both kings are safe and nothing is hanging, the position is quiet and can be judged. More calculation would not change the count.' },
      ],
      hints: ['Add up the points on each side.', 'Nine against nine.'],
    },
    {
      kind: 'explain', title: 'Kings before counting',
      fen: 'r3k2r/1p3pp1/p1n1p3/2pP1bN1/8/1PNP2bP/P1P2qB1/1RBQ3K w kq - 0 18',
      beats: [
        b('This position is from a practice game, with White to move. White is under heavy pressure. The black queen and bishop stand right in front of his king, and the rook on h8 looks down the h-file at the pawn on h3.', 'R:f2>g2', 'R:g3>h2', 'R:h8>h3'),
        b('One line is very easy to calculate. The pawn on d5 takes the knight on c6. One move deep, and White has won a knight for a pawn at most.', 'G:d5>c6'),
        b('Question one says: plus three. Do not stop there. Question two comes before any verdict.'),
      ],
    },
    {
      kind: 'candidates', title: 'Plus three, and mated',
      prompt: 'You are White. Compare winning the knight with offering a queen trade. For each move ask the three questions in order.',
      moves: [
        { san: 'dxc6', verdict: 'mistake', text: 'Material: a knight up. Kings: Black gives up his bishop on h3, the rook comes down the h-file with check, and the queen mates on h2. The count was right and the verdict is mate in three.', line: 'dxc6 Bxh3 Nxh3 Rxh3+ Bxh3 Qh2#', ann: ['R:f5>h3', 'R:h8>h3', 'R:f2>h2'] },
        { san: 'Qe2', verdict: 'best', text: 'Material: White will be a pawn or two down after the queens come off. Kings: with the queens gone there is no mate. In words: worse, and still playing. That is a far better verdict than the first one.', line: 'Qe2 Nb4 Qxf2 Bxf2', ann: ['G:d1>e2'] },
      ],
    },
    {
      kind: 'explain', title: 'Stop where you know the answer',
      fen: '4r3/3k4/8/1PK5/8/8/8/4R3 w - - 0 1',
      beats: [
        b('The third way to end a line is the cheapest: reach a position whose result you already know. Then there is nothing left to calculate.'),
        b('This is a constructed position. White has an extra pawn in a rook ending, and Black’s rook is offering an exchange. White can take, or move his rook away.', 'R:e8>e1'),
        b('If the rooks stay on, Black’s king slips in front of the pawn and the ending is a draw. So the whole decision rests on one question: after the rooks are exchanged, is the **pawn ending** won?', 'Y:d7'),
        b('You know this one from the endgame chapters. After the exchange the black king stands on e8. It cannot get in front of the pawn in time, and the white king reaches a square in front of its own pawn. That is a win, and you can say so without calculating a single move of it.', 'G:b6', 'G:c6'),
      ],
    },
    {
      kind: 'move', title: 'Trade into what you know',
      prompt: 'White to play. One move wins and every other move draws.',
      accept: [{ san: 'Rxe8', text: 'The king has to take back on e8, two files from the pawn. The pawn ending is won, and you knew that before you made the exchange.', grade: 'best' }],
      wrong: [
        { san: 'Rd1+', text: 'The check drives the black king to c7, in front of your pawn. With the rooks on and his king there, Black holds the draw.', tag: 'endgame-technique', line: 'Rd1+ Kc7' },
        { san: 'Rh1', text: 'The rook avoids the exchange, and Black’s king steps to c7 in front of the pawn. The rook ending is a draw.', tag: 'endgame-technique', line: 'Rh1 Kc7' },
        { san: 'b6', text: 'Your rook was attacked. Black takes it.', tag: 'hanging-piece', line: 'b6 Rxe1' },
      ],
      otherwise: 'Black is offering to exchange rooks. Judge the pawn ending that follows.',
      hints: ['After an exchange on e8, where is the black king?', 'Can it reach b8 or c8 before your king reaches b6 or c6?', 'Rxe8. The pawn ending is won.'],
      check: 'unique',
      reply: { move: 'Kxe8', beats: [b('The pawn ending. The black king is on e8 and it is your move.', 'Y:e8')] },
    },
    {
      kind: 'play', title: 'Prove the verdict',
      prompt: 'Play it out against the engine. Bring the pawn to b8. Remember what wins these: the king goes in front of the pawn or beside it, and the pawn follows.',
      goal: { type: 'promote', maxMoves: 12 },
      tips: [
        'The king can go to c6 or b6 at once. From there it guards the squares the pawn has to cross.',
        'When your king stands on b7 or c7, the pawn can walk to b8 without help.',
        'Do not push the pawn to b7 while the black king can reach b8 and your king cannot guard the square.',
      ],
      debrief: 'The verdict held. You never needed to calculate this ending when you made the exchange. You needed to recognise it. Every ending you know by heart is a place where a calculation can stop.',
    },
    {
      kind: 'reason', title: 'A verdict in words',
      fen: 'r3k2r/1p3pp1/p1n1p3/2pP1bN1/8/1PNP2bP/P1P2qB1/1RBQ3K w kq - 0 18',
      prompt: 'Back to the position where the pawn could take a knight. Write the verdict for that capture as you should say it to yourself at the board: the three questions, and the conclusion.',
      ideas: [
        { label: 'Material: a knight ahead', keywords: ['knight', 'piece up', 'piece ahead', 'plus three', 'three points', 'material'] },
        { label: 'King: White is mated', keywords: ['mate', 'mated', 'king', 'h3', 'h2', 'h-file'] },
        { label: 'Conclusion: the capture loses', keywords: ['loses', 'lost', 'losing', 'bad', 'mistake', 'cannot', 'must not', 'do not', "don't", 'reject'] },
      ],
      model: 'Material: I win a knight. King: mine is not safe. His bishop takes on h3, the rook follows with check and the queen mates on h2. Pieces: it no longer matters. Verdict: the capture loses, so I look for a move that deals with the attack first.',
    },
    {
      kind: 'review', title: 'The principle',
      principle: 'A line is worth what its last position is worth. Judge it in order: what was exchanged, are the kings safe, whose pieces are better. Then say the verdict in words.',
      points: [
        'Count two columns, given and taken, and cross out what appears in both.',
        'Two minor pieces usually beat a rook and a pawn in the middlegame.',
        'A queen is about a rook, a minor piece and a pawn.',
        'Look at both kings before you trust the count.',
        'A line can stop at any position whose result you know for certain.',
      ],
      exceptions: [
        'In the endgame a rook and a pawn are often better than two minor pieces, because the files are open and the pawn can become a queen.',
        'A verdict is always a comparison. A line that loses a pawn is the right choice if every other move loses a piece.',
        'Do not give a verdict in the middle of an exchange. If a capture or a check is still waiting, the line is not finished. The next chapter is about that.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'I took more pieces than he did, so I am ahead.', reality: 'Count points and count both sides.' },
    { myth: 'Six points for six is an even trade.', reality: 'Rook and pawn for two pieces usually favours the pieces while the queens are on.' },
    { myth: 'Material comes first.', reality: 'It comes first in the order of counting and second in importance, behind the kings.' },
  ],
  takeaways: [
    'Given, taken, and what is left.',
    'Kings before the final verdict.',
    'Two pieces beat rook and pawn in the middlegame.',
    'Known endings end the calculation.',
  ],
  practice: { themes: ['evaluate'], count: 8, note: 'A line is given in writing and the pieces do not move. Follow it in your head and say what has been won by the end of it.' },
});

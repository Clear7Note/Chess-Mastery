import { b, defineLesson } from './_dsl';

export default defineLesson({
  id: 'b1-m1-values', band: 1, module: 'b1-m1', order: 1,
  title: 'What pieces are really worth',
  summary: 'The point values are a quick estimate that lets you judge exchanges. They are also only an estimate: a piece is worth what it can do in the position in front of you.',
  objectives: [
    'Use the point scale to judge whether an exchange gains or loses material',
    'Count a whole sequence of captures, not just the first one',
    'Explain why rook and pawn for two minor pieces is usually a poor trade in the middlegame',
    'Recognise positions where activity or mate outweighs the point count',
  ],
  concepts: ['activity.values', 'activity.material-vs-position'],
  prerequisites: [],
  minutes: 22, difficulty: 1,
  steps: [
    {
      kind: 'explain', title: 'The point scale',
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      beats: [
        b('Players measure material in pawns. A **pawn** is one point.', 'Y:e2'),
        b('A **knight** and a **bishop** are each worth about three. They are called the minor pieces.', 'Y:g1,f1'),
        b('A **rook** is worth about five, and the **queen** about nine.', 'Y:h1,d1'),
        b('The **king** has no number. It cannot be exchanged, and losing it loses the game.', 'B:e1'),
        b('The scale answers one practical question quickly: if these pieces are exchanged for those, who gains? Three for three is even. Five for three loses two. Giving a rook for a minor piece is common enough to have a name: losing **the exchange**.'),
      ],
    },
    {
      kind: 'choice', title: 'Count the points',
      fen: '2r2rk1/pp3ppp/4p3/8/8/2B2N2/PP3PPP/5RK1 w - - 0 1',
      prompt: 'White has a rook, a bishop, a knight and five pawns. Black has two rooks and six pawns. Who is ahead on points?',
      options: [
        { text: 'White, by one point.', why: 'Count again. White: 5 + 3 + 3 + 5 = 16. Black: 5 + 5 + 6 = 16.' },
        { text: 'Nobody. It is 16 points each.', correct: true, why: 'Right. A bishop and a knight (six points) balance a rook and a pawn (six points) on the scale. The next step asks whether the scale tells the whole truth.' },
        { text: 'Black, by one point.', why: 'Count again. Black: 5 + 5 + 6 = 16. White: 5 + 3 + 3 + 5 = 16.' },
      ],
    },
    {
      kind: 'demo', title: 'Six points for six points',
      fen: '1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.O-O Nf6 5.Ng5 O-O',
      beats: [
        b('One of the most common exchanges in club chess. White’s knight and bishop both attack f7, which is defended by the rook and the king.', 'R:g5>f7', 'R:c4>f7', 'G:f8>f7'),
        b('White can take twice on f7 and Black will take twice. White gives a knight and a bishop, six points, and gets a rook and a pawn, six points. On the scale it is even. Watch.'),
      ],
      move: 'Nxf7', bad: true,
      after: [
        b('The rook takes the knight, the bishop takes the rook with check, and the king takes the bishop.', 'Y:f8>f7'),
        b('Now count what is left on the board, not what came off. Black has two minor pieces ready to play. White’s extra rook stands on f1 behind a pawn, with no open file to use.'),
        b('In the middlegame, two minor pieces are two attackers. A rook needs open files, and those come later. The engine rates this exchange as a loss of about two pawns for White.'),
      ],
      reply: { move: 'Rxf7', beats: [b('After Bxf7+ Kxf7 Black’s king is slightly exposed, but White has no pieces left near it to make use of that. The two developed attackers have been traded away.')] },
      ex: {
        quick: 'Bishop and knight for rook and pawn is level on points and usually bad in the middlegame.',
        purpose: 'White wanted to “win” a rook and a pawn and expose the king.',
        changes: 'White’s two active minor pieces are gone. Black keeps three developed minor pieces against two of White’s that have not moved.',
        alternatives: [
          { san: 'd3', verdict: 'best', text: 'Develops and keeps both attackers on the board.' },
          { san: 'Nc3', verdict: 'best', text: 'Brings another piece out. There is nothing to cash in yet.' },
        ],
        exceptions: 'In an endgame with open files, the rook and pawn often do as well as the two pieces, or better. The scale leans one way early and the other way late.',
        thinking: 'Before an exchange that is “even”, ask which pieces are doing more work right now: the ones you give, or the ones you get.',
      },
    },
    {
      kind: 'choice', title: 'A rook for a knight',
      prompt: 'Your rook can capture a knight that is protected by a pawn. Nothing else is happening. Should you take it?',
      options: [
        { text: 'Yes. A capture is a capture.', why: 'The pawn recaptures. You have given five points for three.' },
        { text: 'No. I would lose the exchange: five points for three.', correct: true, why: 'Right. Unless the capture leads to something concrete, such as mate or winning more material afterwards, a rook for a minor piece is a loss of two points.' },
        { text: 'Yes, because knights are tricky and worth removing.', why: 'A knight can be dangerous, but that has to be shown in the position. As a general rule it is worth three and the rook five.' },
      ],
    },
    {
      kind: 'move', title: 'Count the whole transaction',
      fen: '4rrk1/pb1n2pp/2p3p1/q2p4/3P4/5N2/2P1QPPP/R4RK1 w - - 0 20',
      prompt: 'White to play. Both queens are attacked: yours by the rook on e8, Black’s by your rook on a1. Find the sequence that comes out ahead, and count it to the end before you move.',
      accept: [{ san: 'Qxe8', text: 'The queen sells herself for a rook. After the recapture, your rook takes the black queen. You gave nine and took five plus nine.', grade: 'best' }],
      wrong: [
        { san: 'Rxa5', text: 'You took a queen, and Black takes yours with the rook. Queen for queen, and nothing gained. There was more.', tag: 'calculation', line: 'Rxa5 Rxe2' },
        { san: 'Qd2', text: 'The queens are exchanged on d2 and the chance has gone.', tag: 'calculation', line: 'Qd2 Qxd2 Nxd2' },
      ],
      otherwise: 'Your queen is going to be lost whatever happens. Can she take something with her first?',
      hints: ['Your queen is attacked and so is theirs. If you just take their queen, they take yours.', 'A piece that is about to be lost anyway can capture something first.', 'Take the rook on e8 with the queen, then count what follows.'],
      check: 'unique',
      ex: {
        quick: 'The queen takes a rook first, and then the rook takes the queen: a clear rook ahead.',
        tactics: 'Qxe8 Rxe8 Rxa5. White has given a queen (9) and taken a rook and a queen (14).',
        alternatives: [{ san: 'Rxa5', verdict: 'mistake', text: 'Only exchanges queens, and Black’s rook lands on your second rank.', line: 'Rxa5 Rxe2' }],
        pattern: 'Two pieces of equal value attacking each other. The side to move can often capture something else first with the piece that is going to be lost.',
        thinking: 'Write the sequence as a bill: what I give, what I take, line by line. The total at the end is what matters.',
      },
    },
    {
      kind: 'move', title: 'Four points behind',
      fen: '6k1/5ppp/8/8/8/1q6/5PPP/3R2K1 w - - 0 1',
      prompt: 'White has a rook against a queen: four points behind, and the queen is attacking the rook. White to play.',
      accept: [{ san: 'Rd8#', text: 'Mate. The scale said Black was winning. The scale does not count the king.', grade: 'best' }],
      otherwise: 'Before you save the rook, look at the black king. Where can it go?',
      hints: ['Start with checks.', 'The black king is shut in behind its own pawns.', 'A rook on the eighth rank gives a check that cannot be answered.'],
      check: 'unique', mateIn: 1,
      ex: {
        quick: 'Material is a means to an end. Checkmate ends the game whatever the count.',
        pattern: 'A king with no escape square on the back rank. You will study it in the tactics module.',
      },
    },
    {
      kind: 'choice', title: 'Three points and three points',
      fen: 'r4rk1/pp3pbp/3p2p1/3Np3/2P1P3/8/PP3PPP/R4RK1 w - - 0 1',
      prompt: 'Material is exactly equal here: each side has two rooks, one minor piece and seven pawns. Which minor piece would you rather have?',
      options: [
        { text: 'The bishop. Bishops are long-range pieces.', why: 'A bishop is long-range when its diagonals are open. Look at where this one can actually move.' },
        { text: 'The knight. It stands in the centre on a square no pawn can attack, while the bishop is shut in by its own pawns.', correct: true, why: 'Yes. Both are “worth three”, but the knight reaches into Black’s position in every direction and the bishop has almost no moves. The engine puts White more than a pawn ahead with level material.' },
        { text: 'It makes no difference; both are worth three points.', why: 'The scale gives them the same number. The position does not treat them the same.' },
      ],
      beats: [
        b('Compare what each piece can do. The knight on d5:', 'mob:d5'),
        b('And the bishop on g7:', 'mob:g7'),
      ],
    },
    {
      kind: 'explain', title: 'What changes a piece’s value',
      beats: [
        b('The knight is worth more than three here, and the bishop less, for reasons you can see on the board.', 'G:d5', 'R:g7'),
        b('The knight stands on a square that no black pawn can ever attack, so it can stay there for the rest of the game.', 'G:d5', 'B:c6,e6'),
        b('The bishop is blocked by its own pawn on e5, which is fixed in place by White’s pawn on e4. A piece that cannot move is not doing three points’ worth of work.', 'R:g7>e5', 'Y:e5'),
        b('This whole module is about that idea. Points tell you what you have. **Activity** tells you what it is worth.'),
      ],
    },
    {
      kind: 'choice', title: 'When you are ahead',
      prompt: 'You have won a knight for nothing and are three points ahead. Your opponent offers to exchange queens. As a general rule, what should you do?',
      options: [
        { text: 'Refuse. I need my queen to attack.', why: 'You are already winning on material. Keeping the pieces on gives your opponent chances to complicate.' },
        { text: 'Accept. With fewer pieces on the board my extra piece matters more, and there is less that can go wrong.', correct: true, why: 'Yes. Three points is a small share of a full board and a large share of an almost empty one. When ahead, exchange pieces. Keep pawns, though: you will need them to make a new queen.' },
        { text: 'It does not matter either way.', why: 'It matters a good deal. Each fair exchange makes a material lead larger in proportion.' },
      ],
    },
    {
      kind: 'reason', title: 'In your own words',
      prompt: 'A friend says: “I traded my bishop and knight for a rook and a pawn. That is six for six, so it was fine.” What do you tell them?',
      ideas: [
        { label: 'On points it is even', keywords: ['even', 'equal', 'six', 'points', 'same'] },
        { label: 'Two pieces do more than a rook in the middlegame', keywords: ['two pieces', 'minor', 'attack', 'active', 'middlegame', 'develop', 'work'] },
        { label: 'Rooks need open files / it depends on the position', keywords: ['open file', 'files', 'endgame', 'depends', 'position', 'later'] },
      ],
      model: 'On the point scale it is even. In practice, early in the game, two minor pieces are usually stronger than a rook and a pawn: they are two units that can attack and defend, while the rook has no open files to work on yet. The trade can be fine in an endgame. The points are where I start, and then I ask what the pieces can actually do.',
    },
    {
      kind: 'review', title: 'The principle',
      principle: 'Count the points to judge an exchange, then ask what each piece can do in this position.',
      points: [
        'Pawn 1, knight 3, bishop 3, rook 5, queen 9. The king is beyond price.',
        'Count a **whole sequence** before starting it: what you give and what you take, to the end.',
        'Bishop and knight for rook and pawn is level on points and usually **bad in the middlegame**.',
        'A piece that is blocked or shut out is worth less than its number; a piece on a strong square is worth more.',
        'When ahead in material, **exchange pieces**. When behind, avoid exchanges.',
      ],
      exceptions: [
        'Mate, or a forced win of more material, overrides the count. That is what a sacrifice is.',
        'In endgames rooks grow stronger and passed pawns can be worth more than a piece.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'The side with more points is winning.', reality: 'Usually. But the king’s safety and the activity of the pieces can outweigh a point or two, and mate outweighs everything.' },
    { myth: 'An even trade never hurts.', reality: 'An exchange changes who has the active pieces. Six for six can cost the equivalent of two pawns.' },
    { myth: 'Bishops are better than knights.', reality: 'Each is better in the right position: bishops with open diagonals, knights on protected squares in the centre.' },
  ],
  takeaways: [
    '1, 3, 3, 5, 9.',
    'Count the whole sequence.',
    'Two minor pieces usually beat rook and pawn early on.',
    'Points say what you have; activity says what it is worth.',
  ],
  practice: { themes: ['material', 'hanging-piece'], count: 8, note: 'Positions where material can be won. Count each sequence to the end.' },
  related: ['b1-m1-activity', 'b1-m2-hanging', 'b1-m1-minor'],
});

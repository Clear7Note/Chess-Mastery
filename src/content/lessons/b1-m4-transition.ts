import { b, defineLesson } from './_dsl';

export default defineLesson({
  id: 'b1-m4-transition', band: 1, module: 'b1-m4', order: 5,
  title: 'From opening to middlegame',
  summary: 'The pieces are out, the king is castled, and no principle tells you what to do next. This lesson gives you an order of priorities for that moment: tactics, unfinished development, a pawn break, and rooks on the files that will open.',
  objectives: [
    'Recognise when the opening is over and a plan is needed',
    'Find a pawn break: the pawn move that opens lines for your pieces',
    'Prepare a break so that you can recapture with a pawn',
    'Place rooks on files that are open or about to open, and avoid attacking with one or two pieces',
  ],
  concepts: ['opening.transition'],
  prerequisites: ['b1-m4-development', 'b1-m4-king-safety', 'b1-m1-worst-piece'],
  minutes: 24, difficulty: 2,
  steps: [
    {
      kind: 'explain', title: 'What now?',
      fen: 'r1b1k2r/1ppq1ppp/1bnp1n2/p2Bp3/4P3/2P2N1P/PP1P1PP1/RNBQR1K1 w kq - 2 9',
      beats: [
        b('Opening principles tell you how to get your pieces out. They stop there. Many games are lost in the next five moves, by players who have developed sensibly and then have no idea what to do.'),
        b('Use this order. **One:** is there a tactic, for either side? **Two:** is development really finished? **Three:** which pawn move would open lines for my pieces? **Four:** where do my rooks belong?'),
        b('Look at the centre. Your e-pawn and Black’s e-pawn face each other and neither can move. While the centre stays like this, your rooks and bishops have no way through.', 'Y:e4,e5'),
        b('A **pawn break** is a pawn move that attacks an enemy pawn, offering an exchange that opens a file or a diagonal. Here the natural break is with the d-pawn against e5.', 'G:d2>d4', 'R:d4>e5'),
      ],
    },
    {
      kind: 'move', title: 'Make the break',
      prompt: 'White to play. You have already played c3 and brought the rook to e1. Use the preparation.',
      accept: [
        { san: 'd4', text: 'The pawn challenges e5. If Black exchanges, you recapture with the c-pawn and own the centre with two pawns side by side; the e-file and the c-file begin to open for your rooks.', grade: 'best' },
        { san: 'Na3', text: 'A developing move, heading for c4. Reasonable, but the centre was ready to be challenged at once.', grade: 'good' },
        { san: 'a4', text: 'A useful space-gaining move on the wing. The central break was available and stronger.', grade: 'good' },
      ],
      otherwise: 'Which pawn move attacks Black’s central pawn?',
      hints: ['Your pawn on c3 was put there for a reason.', 'Which black pawn holds the centre, and which of your pawns can attack it?', 'Advance the d-pawn two squares.'],
      check: 'top',
      ex: {
        quick: 'The d-pawn break, prepared by c3, opens the centre for the better-developed side.',
        purpose: 'Challenge e5 and open lines.',
        strategic: 'If Black takes on d4, cxd4 gives you pawns on d4 and e4 and attacks the bishop’s diagonal. If Black holds firm, you may capture on e5 yourself and open the d-file.',
        opponent: 'Black’s king is still in the centre. Opening the position is exactly what Black does not want.',
        pattern: 'Locked e-pawns. The break comes from the neighbouring pawn: the d-pawn, or sometimes the f-pawn.',
        thinking: 'Ask of any quiet position: which of my pawns can attack one of theirs? Those moves are your candidate breaks.',
      },
    },
    {
      kind: 'choice', title: 'Why prepare a break?',
      prompt: 'White played c3 several moves before d4. What did that preparation achieve?',
      options: [
        { text: 'It developed a piece.', why: 'It is a pawn move, and it even takes the c3 square from the knight. It was played for another reason.' },
        { text: 'It means that when Black captures on d4, White can recapture with a pawn and keep a pawn in the centre.', correct: true, why: 'Yes. Without c3, an exchange on d4 would leave a piece there and the centre would dissolve. With it, a new pawn arrives on d4. A break is strongest when a pawn can recapture.' },
        { text: 'It stopped Black from castling.', why: 'It has no effect on castling.' },
      ],
    },
    {
      kind: 'candidates', title: 'The attack that is not ready',
      fen: '1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.O-O Nf6 5.d3 O-O',
      prompt: 'White to play. Both sides have castled and four of White’s pieces are still at home. Compare three ideas.',
      moves: [
        { san: 'Ng5', verdict: 'inferior', text: 'An attack on f7 with two pieces, against a square defended by rook and king. Black ignores it and strikes in the centre with the d-pawn; the knight has to go back, and White has lost time.', line: 'Ng5 d5 exd5 Nxd5', ann: ['Y:f3>g5', 'R:g5>f7', 'G:f8>f7', 'R:d7>d5'] },
        { san: 'c3', verdict: 'best', text: 'It prepares the d4 break and gives the bishop a retreat. A move that builds towards opening the centre.', ann: ['G:c2>c3', 'Y:d4'] },
        { san: 'Nc3', verdict: 'best', text: 'Another piece developed, with an eye on d5. Finishing development is always a plan.', ann: ['G:b1>c3'] },
      ],
    },
    {
      kind: 'choice', title: 'How many attackers?',
      prompt: 'Before starting an attack on the castled king, what should you check first?',
      options: [
        { text: 'Whether I can give a check.', why: 'A check by itself achieves nothing if the king simply steps aside or the checking piece is driven off.' },
        { text: 'Whether I can bring more pieces to that side of the board than my opponent has defenders there, and whether my own development is complete.', correct: true, why: 'Yes. It is the counting rule from the lesson on hanging pieces, applied to a whole wing. One or two pieces against a castled king with its pawns intact are not an attack; they are pieces out of play.' },
        { text: 'Whether my opponent looks nervous.', why: 'The board decides. Count pieces.' },
      ],
    },
    {
      kind: 'explain', title: 'Rooks follow the pawn exchanges',
      fen: 'r2qr1k1/3nbppp/p1p2nb1/1p1p4/3P2PN/P1N1B2P/1PPQ1PB1/R4RK1 w - - 2 14',
      beats: [
        b('A file opens when the pawns on it are exchanged. In this position the e-pawns have gone: the e-file is completely open.', 'file:e'),
        b('Black has already put a rook on it. White’s rooks are still on a1 and f1, and they are connected, which means either can move freely.', 'G:e8', 'Y:a1,f1'),
        b('This is step four of the list: with development complete, rooks go to the open file. If you leave it to the opponent, their rook will use it to enter your position.'),
      ],
    },
    {
      kind: 'move', title: 'Contest the file',
      prompt: 'White to play. Put a rook where it belongs.',
      accept: [
        { san: 'Rfe1', text: 'The rook faces Black’s rook on the open file. Your other rook can come to d1 or double behind it.', grade: 'best' },
        { san: 'Rae1', text: 'The rook from the corner takes the open file, leaving the f1 rook to support an advance of the f-pawn.', grade: 'best' },
      ],
      otherwise: 'The e-file is open and a black rook already stands on it.',
      hints: ['Which file has no pawns?', 'Either rook can reach e1.', 'Play a rook to e1.'],
      check: 'top',
      ex: {
        quick: 'An open file belongs to whoever puts rooks on it. Do not give it away.',
        thinking: 'After every pawn exchange, look at the file it opened and ask whose rook will get there first.',
      },
    },
    {
      kind: 'move', title: 'From a practice game', transfer: true, bare: true,
      fen: 'rn1q1rk1/pp2bpp1/2p1bn1p/P2pN3/3P1B2/3B3P/1PPN1PP1/R2QK2R b KQ - 0 11', orient: 'b',
      prompt: 'Black to play. Your pieces are developed and your king is castled, but your position is cramped. Find the pawn break.',
      accept: [{ san: 'c5', text: 'The c-pawn attacks White’s d-pawn. After an exchange, your knight gets the c6 square and your pieces have room.', grade: 'best' }],
      otherwise: 'Which of your pawns can attack White’s pawn on d4?',
      hints: ['White’s centre rests on the d4 pawn.', 'A pawn break attacks an enemy pawn with a pawn.', 'Advance the c-pawn.'],
      check: 'top',
      ex: {
        quick: 'Against a pawn on d4, the standard break is …c5.',
        purpose: 'Challenge d4 and free the queen’s knight.',
        pattern: 'Your d-pawn is fixed against theirs. The break comes from the c-pawn or the e-pawn.',
      },
    },
    {
      kind: 'move', title: 'From a practice game', transfer: true, bare: true,
      fen: 'r1bqk2r/1p1n1pp1/2pb1n1p/p2pp3/8/NP1P1NP1/PBP1PPBP/R2Q1RK1 w kq - 0 9',
      prompt: 'White to play. You have developed quietly and Black has taken the whole centre with pawns. What do you do about it?',
      accept: [
        { san: 'c4', text: 'The c-pawn attacks d5. Black’s centre must now be defended, exchanged or advanced, and each choice gives your bishops something to aim at.', grade: 'best' },
        { san: 'e4', text: 'The e-pawn attacks d5 and challenges the centre directly. Your bishop on b2 is already pressing on e5.', grade: 'best' },
      ],
      otherwise: 'Black’s pawns on d5 and e5 are unchallenged. Which of your pawns can attack one of them?',
      hints: ['A centre that is not attacked only gets stronger.', 'Two of your pawns can strike at d5.', 'Play c4 or e4.'],
      check: 'top',
      ex: {
        quick: 'If you let the opponent build a pawn centre, you must then attack it with pawn breaks.',
        strategic: 'Your bishops on b2 and g2 already point at the centre. A pawn break gives them targets.',
      },
    },
    {
      kind: 'reason', title: 'In your own words',
      prompt: 'Your pieces are developed and you have castled. Describe how you look for a plan.',
      ideas: [
        { label: 'Tactics and unfinished development first', keywords: ['tactic', 'scan', 'checks', 'hanging', 'develop', 'finish', 'worst piece'] },
        { label: 'A pawn break to open lines', keywords: ['break', 'pawn', 'open', 'centre', 'center', 'challenge', 'lines'] },
        { label: 'Rooks to open files', keywords: ['rook', 'file', 'open', 'double'] },
      ],
      model: 'First I check for tactics on both sides. Then I make sure development is really complete, and improve any piece that is still badly placed. Next I look for a pawn break, a pawn move that attacks one of their pawns and would open lines for my pieces, and I prepare it so I can recapture with a pawn. Finally I put my rooks on the files that are open or will open. I do not start an attack with one or two pieces.',
    },
    {
      kind: 'review', title: 'The principle',
      principle: 'When development is complete, open lines for your pieces with a pawn break and put your rooks on the files that open.',
      points: [
        'Order of priorities: **tactics; finish development; pawn break; rooks**.',
        'A **pawn break** attacks an enemy pawn with a pawn to open a file or diagonal.',
        '**Prepare** the break so that a pawn can recapture.',
        'After any pawn exchange, look at the file it opened.',
        'Do not attack with fewer pieces than the opponent has defenders.',
      ],
      exceptions: [
        'If your king is less safe than your opponent’s, opening the centre helps them. Fix the king first.',
        'Sometimes no break is ready. Then improve your worst piece and prepare one.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'After the opening I should start attacking the king.', reality: 'Only if you have more pieces there than the defender does. Usually the right first step is to open the centre or improve a piece.' },
    { myth: 'Pawn moves in the centre weaken my position.', reality: 'A well-prepared pawn break is how rooks and bishops get into the game. A centre that never changes keeps them shut in.' },
    { myth: 'A plan needs to be ten moves long.', reality: 'A plan can be two moves: play c3, then d4. Then look again.' },
  ],
  takeaways: [
    'Tactics, development, break, rooks.',
    'Which of my pawns can attack theirs?',
    'Prepare the break.',
    'Rooks to the files that open.',
  ],
  practice: { themes: ['quiet'], count: 6, note: 'Quiet positions from just after the opening. Look for breaks, open files and pieces to improve.' },
  related: ['b1-m1-worst-piece', 'b1-m4-king-safety', 'b1-m6-routine'],
});

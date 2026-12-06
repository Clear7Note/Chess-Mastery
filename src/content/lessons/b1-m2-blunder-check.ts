import { b, defineLesson } from './_dsl';

export default defineLesson({
  id: 'b1-m2-blunder-check', band: 1, module: 'b1-m2', order: 4,
  title: 'The blunder check',
  summary: 'Most lost pieces are lost in one move, by a move that looked fine until it was on the board. A ten-second check between choosing a move and playing it removes most of them.',
  objectives: [
    'Run three questions on your intended move before you play it',
    'Check that the piece is safe on the square it is going to',
    'Check what the piece leaves behind: defenders removed and lines opened',
    'Check the opponent’s checks, captures and threats in the new position',
  ],
  concepts: ['awareness.blunder-check'],
  prerequisites: ['b1-m2-hanging', 'b1-m2-what-changed', 'b1-m2-forcing'],
  minutes: 25, difficulty: 2,
  steps: [
    {
      kind: 'explain', title: 'The last ten seconds',
      fen: 'r4rk1/1p4pp/p2qbb2/2p5/4P1n1/1PPP1NP1/1P2B2P/R1BQ1RK1 w - - 0 17',
      beats: [
        b('You have looked at the position and chosen a move. This is the most dangerous moment of your turn: your mind is on your own idea, and the move is about to become permanent.'),
        b('Before you play it, picture the move already made. Then ask three questions, each of which you have met in this module.'),
        b('**One: is the piece safe where it lands?** Is that square attacked, and by what?'),
        b('**Two: what does it leave behind?** Did it guard something from its old square, or block a line?'),
        b('**Three: what are their checks, captures and threats now?** Look at the new position from the other side of the board.'),
        b('White, to move here, is thinking about developing the bishop from c1. We will test three ideas against the questions.', 'Y:c1'),
      ],
    },
    {
      kind: 'candidates', title: 'Three moves, three questions',
      prompt: 'White to play. Picture each move on the board and run the check.',
      moves: [
        { san: 'Be3', verdict: 'mistake', text: 'Question one fails. The square e3 is attacked by the knight on g4. The knight takes the bishop and, from e3, attacks your queen and your rook at once.', line: 'Be3 Nxe3', ann: ['Y:c1>e3', 'R:g4>e3', 'R:e3>d1', 'R:e3>f1'] },
        { san: 'h3', verdict: 'mistake', text: 'Chasing the knight looks natural. Question two fails: on h2 the pawn protected g3. Once it moves, the black queen takes on g3 with check and the attack cannot be stopped.', line: 'h3 Qxg3+ Kh1 Qxh3+', ann: ['Y:h2>h3', 'B:h2>g3', 'R:d6>g3'] },
        { san: 'Bf4', verdict: 'best', text: 'The square is protected by the g-pawn, nothing is left undefended, and the bishop attacks the black queen. All three questions pass, and the move gains time as well.', ann: ['G:c1>f4', 'G:g3>f4', 'G:f4>d6'] },
      ],
    },
    {
      kind: 'move', title: 'Which recapture?',
      fen: 'r1bq1rk1/pp2bpp1/3p2np/2p1N3/2P1P3/2N1B1PP/PPQ1BP2/2KR3R b - - 0 13', orient: 'b',
      prompt: 'You are Black. A white knight has just captured on e5 and you can take it back in two ways. Run the check on each before you choose.',
      accept: [{ san: 'Nxe5', text: 'The knight recaptures and the pawn stays on d6, keeping the d-file closed between the white rook and your queen.', grade: 'best' }],
      wrong: [{ san: 'dxe5', text: 'Question two: what did the pawn leave behind? It was the only thing standing between the rook on d1 and your queen. The rook takes her.', tag: 'missed-threat', line: 'dxe5 Rxd8' }],
      otherwise: 'The knight on e5 can simply be taken. Choose the recapture that leaves nothing behind.',
      hints: ['Both recaptures win the knight back. The difference is in what each capturing unit leaves.', 'Look at the d-file: what stands on d1, and what stands on d8?', 'Keep the pawn on d6 and take with the knight.'],
      check: 'unique',
      ex: {
        quick: 'Take with the knight. The d-pawn is shielding your queen from the rook and must stay where it is.',
        opponent: 'White is hoping for the automatic pawn recapture. It was played in the game this position comes from.',
        alternatives: [{ san: 'dxe5', verdict: 'mistake', text: 'Opens the d-file and loses the queen for a rook.', line: 'dxe5 Rxd8 Rxd8' }],
        pattern: 'Any time one of your pawns or pieces stands between an enemy rook, bishop or queen and something valuable, moving it is a decision, not a detail.',
      },
    },
    {
      kind: 'move', title: 'Move the queen safely',
      fen: '1r3rk1/p1qn1p1p/p2b1np1/3p4/8/1N1BBP2/1P3PKP/2RQR3 b - - 3 17', orient: 'b',
      prompt: 'You are Black. Your queen is attacked by the rook on c1. A rook is worth less than a queen, so being defended is not enough: she must move. Check the square before you choose it.',
      accept: [
        { san: 'Qb7', text: 'Safe: no white piece attacks b7, and the bishop on d6 has not had to move.', grade: 'best' },
        { san: 'Qd8', text: 'Safe. The queen is a little passive at home, but nothing can be captured.', grade: 'good' },
      ],
      wrong: [
        { san: 'Qb6', text: 'Question one: is the square safe? The white bishop on e3 attacks b6. It takes the queen.', tag: 'hanging-piece', line: 'Qb6 Bxb6' },
        { san: 'Be7', text: 'You moved the queen’s only defender and left the queen where she was. The rook takes her for nothing.', tag: 'hanging-piece', line: 'Be7 Rxc7' },
        { san: 'Qxc1', text: 'Giving the queen for a rook loses four points.', tag: 'wrong-exchange', line: 'Qxc1 Qxc1' },
      ],
      otherwise: 'The queen is still in danger. Find a square for her that no white piece attacks.',
      hints: ['Look at every square the queen can reach, and for each, ask which white pieces attack it.', 'The bishop on e3 controls a long diagonal towards a7.', 'One step sideways along the seventh rank is safe.'],
      check: 'top',
      ex: {
        quick: 'The queen steps to b7, out of the rook’s file and out of reach of the bishops.',
        alternatives: [
          { san: 'Qb6', verdict: 'mistake', text: 'Walks onto the bishop’s diagonal.', line: 'Qb6 Bxb6' },
          { san: 'Be7', verdict: 'mistake', text: 'Removes the queen’s only guard.', line: 'Be7 Rxc7' },
        ],
        thinking: 'When a piece has to move, the danger is relief: you find a square, feel the problem is solved, and play it. The check is for that moment.',
      },
    },
    {
      kind: 'calc', title: 'The greedy capture',
      fen: 'r1b2rk1/3qbpp1/p1n2n1p/1P6/3p1B2/1BN2N2/1P3PPP/R1Q1R1K1 b - - 0 17', orient: 'b',
      prompt: 'You are Black. White’s pawn on b5 attacks your knight, and you could simply take it with the a-pawn. Picture that capture made, without moving the pieces.',
      line: 'axb5',
      question: { type: 'move', prompt: 'The a-pawn now stands on b5. Look at the position as White: what do you play?', accept: ['Rxa8'], why: 'The pawn was the only thing on the a-file between the two rooks, and the rook on a8 has no defender.' },
      reveal: [
        b('Before the capture the a-file was closed by the pawn on a6.', 'Y:a6'),
        b('After it, the white rook looks straight at the rook on a8. Nothing protects that rook: the bishop on c8 stands between it and the other rook.', 'R:a1>a8', 'R:a8'),
        b('Capturing a pawn feels safe because you are gaining something. Question two applies to captures like any other move: what did the capturing piece leave behind?'),
      ],
    },
    {
      kind: 'candidates', title: 'Their checks after your move',
      fen: 'r3k2r/p1p2pp1/2pbbn1p/3pN3/1q6/1P1P2B1/P1P2PPP/RN1Q1RK1 b kq - 0 13', orient: 'b',
      prompt: 'You are Black. The knight on e5 is annoying and attacks your pawn on c6. Test each candidate with question three: what are White’s checks and captures afterwards?',
      moves: [
        { san: 'Ke7', verdict: 'mistake', text: 'The king steps up to connect the rooks and defend. But now the capture on c6 comes with check, and the same knight attacks the queen on b4. King and queen are forked.', line: 'Ke7 Nxc6+ Kd7 Nxb4', ann: ['Y:e8>e7', 'R:e5>c6', 'R:c6>e7', 'R:c6>b4'] },
        { san: 'c5', verdict: 'best', text: 'The pawn moves off the attacked square, so there is no capture on c6 at all, and it is protected by the bishop. White has no check and no good capture.', ann: ['G:c6>c5', 'G:d6>c5'] },
        { san: 'Qb7', verdict: 'best', text: 'The queen protects c6 and leaves b4, so a knight on c6 would fork nothing. Also safe.', ann: ['G:b4>b7', 'G:b7>c6'] },
      ],
    },
    {
      kind: 'choice', title: 'When to run it',
      prompt: 'When should you run the blunder check?',
      options: [
        { text: 'When the position looks dangerous.', why: 'Blunders mostly happen in positions that look calm. If you wait for a feeling of danger, you will miss them.' },
        { text: 'On every move, after choosing it and before playing it, including recaptures and “obvious” moves.', correct: true, why: 'Yes. The moves that are played without thought are the ones that go wrong: the automatic recapture, the natural developing move, the piece that simply had to move.' },
        { text: 'Only in long games, when there is time.', why: 'It takes about ten seconds once it is a habit. In fast games it saves more time than it costs, because lost pieces lose games.' },
      ],
    },
    {
      kind: 'move', title: 'From a practice game', transfer: true, bare: true,
      fen: 'r1b1kb1r/pp1pppp1/2n5/q5Bp/3Nn3/2N5/PPPQ1PPP/R3KB1R w KQkq - 0 8',
      prompt: 'You are White. Black’s knight has just landed on e4, attacking your queen. Find a safe answer, and run the check before you play it.',
      accept: [
        { san: 'Nxe4', text: 'The attacker is simply captured. The queens come off and the material stays level. You checked what a queen move would leave behind and found a better idea.', grade: 'best' },
        { san: 'Nxc6', text: 'This also holds the balance: it removes the knight that supported Black’s play and the exchanges that follow come out even.', grade: 'good' },
      ],
      wrong: [
        { san: 'Qe3', text: 'The queen is safe here, and the bishop she was guarding is not: the knight takes on g5.', tag: 'hanging-piece', line: 'Qe3 Nxg5' },
        { san: 'Qd3', text: 'The queen steps away from the bishop on g5, which the knight now takes.', tag: 'hanging-piece', line: 'Qd3 Nxg5' },
        { san: 'Qf4', text: 'The queen still watches g5, but the knight takes the bishop anyway: it is protected by the black queen on a5, and you cannot afford to recapture with a queen.', tag: 'hanging-piece', line: 'Qf4 Nxg5' },
      ],
      otherwise: 'Your queen is attacked, and your bishop on g5 is attacked by the black queen with only your queen to defend it. Find a move that handles both.',
      hints: ['Before moving the queen, ask what she is defending.', 'The bishop on g5 is attacked by the queen on a5 and by the knight.', 'Does the attacking knight have a defender? Can you capture it?'],
      check: 'top',
      ex: {
        quick: 'Do not run from the attacker when you can take it.',
        tactics: 'Nxe4 Qxd2+ Bxd2: queens are exchanged and nothing is lost. Any queen retreat leaves the bishop on g5 to the knight.',
        thinking: 'An attacked piece has four possible answers: move it, defend it, block the attack, or capture the attacker. Check all four before choosing the first.',
      },
    },
    {
      kind: 'move', title: 'From a practice game', transfer: true, bare: true,
      fen: 'r1b1kb1r/2qn1ppp/pp2pn2/1Bpp4/3P4/P3PN1P/1PPB1PP1/RN1Q1RK1 w kq - 0 9',
      prompt: 'You are White. Black has just played …a6, attacking your bishop on b5. Decide what to do with it, and run the check.',
      accept: [
        { san: 'Bxd7+', text: 'The bishop is exchanged for a knight with check. Nothing is lost.', grade: 'best' },
        { san: 'Be2', text: 'A safe retreat to a square nothing attacks.', grade: 'good' },
        { san: 'Bd3', text: 'A safe retreat, and the bishop stays on an active diagonal.', grade: 'good' },
      ],
      wrong: [
        { san: 'a4', text: 'You defended the bishop. But its attacker is a pawn, and a pawn is happy to take a bishop however well it is defended.', tag: 'hanging-piece', line: 'a4 axb5 axb5' },
        { san: 'Ba4', text: 'The bishop is safe for one move only. The b-pawn attacks it again and then the c-pawn shuts it in: on b3 and a2 it has almost no squares left.', tag: 'missed-threat', line: 'Ba4 b5 Bb3 c4 Ba2' },
      ],
      otherwise: 'The bishop is attacked by a pawn. It must be exchanged or moved to a square where it stays safe.',
      hints: ['Remember the lesson on counting: what kind of attacker is this?', 'Defending the bishop does not help against a pawn.', 'Exchange it with check, or retreat along the diagonal towards e2.'],
      check: 'top',
      ex: {
        quick: 'Against a pawn attack, exchange the piece or retreat it. Defending it is not an answer.',
        alternatives: [
          { san: 'a4', verdict: 'mistake', text: 'Loses a bishop for a pawn.', line: 'a4 axb5 axb5' },
          { san: 'Ba4', verdict: 'inferior', text: 'Runs into …b5 and …c4, when the bishop is nearly trapped.', line: 'Ba4 b5 Bb3 c4 Ba2' },
        ],
        thinking: 'Question three, their threats after your move, is what separates the retreats: after Ba4 Black has a pawn move that attacks the bishop again.',
      },
    },
    {
      kind: 'reason', title: 'In your own words',
      prompt: 'Describe your blunder check: when you do it and what you ask.',
      ideas: [
        { label: 'Before playing, after choosing', keywords: ['before', 'every move', 'each move', 'chosen', 'play it', 'picture', 'imagine'] },
        { label: 'Is the piece safe on its new square', keywords: ['safe', 'square', 'attacked', 'lands', 'captured', 'take it'] },
        { label: 'What it leaves behind', keywords: ['leave', 'behind', 'defend', 'guard', 'line', 'open', 'undefended'] },
        { label: 'Their checks, captures and threats', keywords: ['check', 'capture', 'threat', 'opponent', 'their', 'reply'] },
      ],
      model: 'On every move, after I have chosen what to play and before I play it, I picture the move on the board. I ask whether the piece is safe on its new square, what it has stopped defending or blocking on its old one, and what checks, captures and threats my opponent has in the new position. If any answer worries me, I look for another move.',
    },
    {
      kind: 'review', title: 'The principle',
      principle: 'Choose your move, picture it played, and look at the board through your opponent’s eyes before your hand moves.',
      points: [
        '**Safe square?** Is the piece attacked where it lands, and by something cheaper?',
        '**Left behind?** What did it defend, and which line did it block?',
        '**Their forcing moves?** Checks, captures and threats in the new position.',
        'Run it on **every** move: recaptures, retreats and developing moves are where the accidents happen.',
        'An attacked piece can move, be defended, be shielded, or the attacker can be captured. Look at all four.',
      ],
      exceptions: [
        'The check catches one-move mistakes. It does not replace calculating a forcing line you intend to enter.',
        'With seconds on the clock, shorten it to one question: what can they take or check after this?',
      ],
    },
  ],
  misconceptions: [
    { myth: 'I blunder because I cannot calculate.', reality: 'Most blunders at this level are one move deep. They are missed because nobody looked, not because the line was hard.' },
    { myth: 'Obvious moves do not need checking.', reality: 'The automatic recapture and the natural developing move account for a large share of lost pieces.' },
    { myth: 'A blunder check slows me down.', reality: 'It takes seconds once it is routine, and it prevents the mistakes that cost whole games.' },
  ],
  takeaways: [
    'Picture the move played.',
    'Safe where it lands?',
    'What did it leave behind?',
    'Their checks, captures, threats?',
  ],
  practice: { themes: ['hanging-piece', 'fork', 'pin', 'back-rank-mate'], count: 10, note: 'Each of these positions followed a one-move mistake. After solving, look at the move that allowed it and ask which question would have caught it.' },
  related: ['b1-m2-forcing', 'b1-m2-what-changed', 'b1-m6-routine'],
});

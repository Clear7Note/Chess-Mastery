import { b, defineLesson } from './_dsl';

export default defineLesson({
  id: 'b4-m2-transformations', band: 4, module: 'b4-m2', order: 10,
  title: 'Changing the structure, and timing the break',
  summary: 'A pawn structure lasts until someone changes it. One pawn advance or one recapture turns the Carlsbad into hanging pawns, hanging pawns into a passed pawn, a bind into an open file. The player who makes the change chooses the moment, and the moment is most of the decision: the same break that wins in one position loses a pawn in the next.',
  objectives: [
    'See which structure a pawn break or a recapture will produce before playing it',
    'Ask three questions of every change: what do I get, what do I give, and whose pieces suit the new structure',
    'Tell a break that is ready from one that needs another move of preparation',
    'Choose between recaptures by the structure each one leaves',
    'Check the tactics on the lines that the change opens',
  ],
  concepts: ['structure.transformation', 'strategy.central-breaks', 'strategy.hanging-pawns'],
  prerequisites: ['b4-m2-centres'],
  minutes: 30, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'Structures change',
      fen: '2bqr1k1/2rn1p2/1pp2bpp/p2p4/N2P4/P2BPN1P/1PQ2PP1/3RR1K1 b - - 0 20',
      beats: [
        b('This module has treated each structure as a fixed thing with its own plans. In a real game the structures turn into one another, and the turning points are where games are decided.'),
        b('You have already seen several. The isolated pawn became hanging pawns when a knight was exchanged on c3. The Sicilian hole on d5 became a contest of pawn majorities when a knight was exchanged there. The Stonewall dissolved when White released the tension and Black’s e-pawn advanced.'),
        b('Here is a Carlsbad structure from an engine game, with Black to move. He has prepared the advance of his c-pawn. Before playing a move like that, a strong player sees the new structure in his mind and asks three questions.', 'Y:c6', 'Y:d5', 'Y:d4', 'B:c6>c5'),
        b('**What do I get? What do I give? Whose pieces are better placed for what comes next?**'),
      ],
    },
    {
      kind: 'choice', title: 'See it before you play it',
      prompt: 'Suppose Black plays c5, White takes on c5, and Black recaptures with the b-pawn. Which structure is on the board?',
      options: [
        { text: 'An isolated queen’s pawn for Black.', why: 'That would arise if a piece recaptured on c5. With the b-pawn recapturing, the d-pawn has a neighbour.' },
        { text: 'Hanging pawns for Black on c5 and d5.', correct: true, why: 'Right. Two pawns side by side on the fifth rank, with no pawns on the files next to them. Black gets space and open lines for the bishops on c8 and f6, and gives White two targets and the half-open c-file and d-file to aim at them. The engine rates c5 among its first choices here, level with the quiet moves: Black’s pieces are ready for the new structure.' },
        { text: 'The Carlsbad structure, unchanged.', why: 'The pawn on c6 has left, and White’s d-pawn with it. Nothing of the Carlsbad is left but the pawn on d5.' },
      ],
      hints: ['Which black pawns would be left in the centre?', 'Would they have neighbours on the b-file or the e-file?'],
    },
    {
      kind: 'choice', title: 'The same break, too soon',
      fen: 'r1bqrnk1/1p2bppp/2p2n2/p2p2B1/3P4/2NBPP2/PPQ1N1PP/R4R1K b - - 1 12',
      prompt: 'Another Carlsbad from an engine game, earlier in the opening. Black to move. Is c5 right here?',
      options: [
        { text: 'Yes. The break is Black’s plan in this structure, and the sooner the better.', why: 'The engine rates c5 here a pawn and a half below its best move. Look at which black unit could recapture on c5.' },
        { text: 'Not yet. Only the bishop can recapture on c5, so Black is left with an isolated d-pawn, and White’s pieces are better placed to attack it than Black’s are to defend it.', correct: true, why: 'Right. The b-pawn is still on b7, so the new structure is the isolated pawn and not the hanging pair. White’s rook comes to d1 at once, his knights and bishops all bear on d5, and Black’s bishop on c8 has not moved. All three questions go against Black. In the first position he had played b6 and developed first.' },
        { text: 'Never. Black should keep the pawn on c6 for the whole game.', why: 'Then White carries out the minority attack undisturbed. The break is the right idea, and you have just seen a position where it worked.' },
      ],
      hints: ['After c5 and dxc5, what recaptures?', 'Compare the two sides’ development.'],
    },
    {
      kind: 'move', title: 'Hanging pawns: the advance in time',
      fen: '2rq2k1/pbr2ppp/1p2pb2/n3N3/2PP4/P2B4/1B2QPPP/3R1RK1 w - - 4 20',
      prompt: 'An engine game with White’s pawns hanging on c4 and d4. Black’s knight attacks c4 and his rooks are doubled against it. You are White. Defend, or change the structure?',
      accept: [
        { san: 'd5', text: 'The advance changes everything at once. If Black takes, the c-pawn recaptures and White has a passed pawn on d5, the pressure on c4 has vanished, and the bishops on b2 and d3 look straight at the black king. The engine rates this the best move.', grade: 'best' },
        { san: 'Rfe1', text: 'Bringing the last piece up first is the engine’s second choice, and d5 follows. Here the advance is already strong without it.', grade: 'good' },
      ],
      wrong: [
        { san: 'h3', text: 'A quiet move, and the hanging pawns do not allow quiet moves under this much pressure. Black exchanges the knight on e5 and takes on c4, and White is a pawn down.', tag: 'pawn-break', line: 'h3 Bxe5 Qxe5 Nxc4' },
        { san: 'h4', text: 'An attacking gesture that leaves c4 to its fate. Black removes the knight on e5 and wins the pawn.', tag: 'pawn-break', line: 'h4 Bxe5 Qxe5 Nxc4' },
      ],
      otherwise: 'That leaves the pawn on c4 under attack three times. The hanging pawns have one way to answer pressure. What is it?',
      hints: ['How many times is c4 attacked?', 'Which pawn advance takes the c-pawn off the menu and opens the bishops?', 'd5.'],
      check: 'top',
      ex: {
        quick: 'd5 turns the hanging pawns into a passed pawn and open diagonals.',
        purpose: 'To change a structure that is under pressure into one where White’s pieces are the better placed.',
        opponent: 'Black wanted Bxe5 and Nxc4, winning a pawn.',
        pattern: 'The d5 advance from the hanging pawns.',
        thinking: 'What do I get: a passed pawn and two open bishops. What do I give: the square c5 and the pawn duo. Whose pieces suit it: mine, with a knight on e5 and both bishops aimed at the king. Three answers in favour, so the break is ready.',
        exceptions: 'If Black’s pieces could blockade the passed pawn on d6 at once and attack it, the advance would only fix a weakness. Here the queen is the only blockader, and a queen is a poor one.',
      },
    },
    {
      kind: 'choice', title: 'The same advance, one detail different',
      fen: 'r2qrbk1/pb3ppp/1pn1pn2/8/2PP4/3B1N2/PB1NQPPP/2R2RK1 w - - 3 14',
      prompt: 'Hanging pawns again, from another engine game. White to move. Is d5 right here?',
      options: [
        { text: 'Yes. The pawns are under no pressure yet, so the advance comes with full force.', why: 'The engine rates d5 here two pawns below the quiet moves. Follow the e-file after Black takes on d5.' },
        { text: 'Not yet. After exd5 the e-file is open, and Black’s rook on e8 attacks the white queen on e2.', correct: true, why: 'Right. The queen must move, the c-pawn has no time to recapture, and White has lost a pawn. A break opens lines, and the first thing to check is who stands on them. The engine’s first choices are quiet moves, the rook to d1 or the bishop to c2, and the advance stays in reserve until the e-file is safe.' },
        { text: 'No. With hanging pawns White should always play c5 instead.', why: 'The advance c5 gives up the d5-square for good and leaves the d-pawn backward. It is occasionally right, and it is not the standard plan.' },
      ],
      hints: ['Which file does d5 and exd5 open?', 'Which pieces stand on it?'],
    },
    {
      kind: 'move', title: 'Three recaptures, three structures',
      fen: '1.e4 c5 2.Nf3 Nc6 3.d4 cxd4 4.Nxd4 g6 5.c4 Bg7 6.Be3 Nf6 7.Nc3 O-O 8.Be2 d6 9.O-O Bd7 10.Qd2 Nxd4 11.Bxd4 Bc6 12.f3 a5 13.b3 Nd7 14.Be3 Nc5 15.Rab1 Qb6 16.Rfc1 Rfc8 17.Nd5 Bxd5',
      prompt: 'The Maróczy Bind position from earlier in the module. White’s knight went to d5 and Black has just taken it with his bishop. You are White, and three pieces can recapture. Each leaves a different structure.',
      accept: [
        { san: 'cxd5', text: 'The engine’s choice. The c-file opens for the rook on c1, and the pawn on d5 keeps Black’s e-pawn at home. White gives up the bind and gets an open file and the bishop pair.', grade: 'best' },
        { san: 'exd5', text: 'This keeps the pawn on c4 and opens the e-file against e7. It is playable, and the engine rates it about half a pawn lower: the e7-pawn is easily defended, and White’s own e-pawn has gone from the centre.', grade: 'good' },
      ],
      wrong: [
        { san: 'Qxd5', text: 'This keeps both pawns of the bind and puts the queen where she will be chased. Black offers the exchange of queens, and with them off his knight and bishop are comfortable on the dark squares. The engine’s score falls by nearly a pawn.', tag: 'pawn-structure', line: 'Qxd5 Qb4 Qd2 Qxd2' },
      ],
      otherwise: 'A piece has just been taken on d5. Compare the three recaptures by what each does to the pawns.',
      hints: ['Which recapture opens a file your rook already stands on?', 'Which pawn of Black’s would a pawn on d5 hold back?', 'cxd5.'],
      check: 'top',
      ex: {
        quick: 'cxd5 trades the bind for an open c-file and a cramping pawn.',
        purpose: 'To get a new advantage in exchange for the old one.',
        opponent: 'Black hoped the exchange on d5 would ease his position.',
        pattern: 'Recapturing towards the file your rooks are on.',
        thinking: 'When more than one unit can recapture, do not take back by reflex. Picture the structure after each, and ask the three questions of each one.',
        exceptions: 'With the rooks on the e-file and Black’s pawn on e7 hard to defend, the other pawn recapture would be the right one. The pieces decide which structure is better.',
      },
    },
    {
      kind: 'reason', title: 'The three questions',
      fen: '2rq2k1/pbr2ppp/1p2pb2/n3N3/2PP4/P2B4/1B2QPPP/3R1RK1 w - - 4 20',
      prompt: 'Back to the hanging pawns where d5 was right. In two or three sentences, answer the three questions for White’s advance: what he gets, what he gives, and why his pieces suit the new structure.',
      ideas: [
        { label: 'Gets: a passed d-pawn', keywords: ['passed', 'd-pawn', 'd5', 'd6'] },
        { label: 'Gets: open diagonals for the bishops', keywords: ['bishop', 'diagonal', 'b2', 'd3', 'open'] },
        { label: 'Gets: the pressure on c4 is gone', keywords: ['c4', 'pressure', 'attack'] },
        { label: 'Gives: the pawn pair and the c5-square', keywords: ['c5', 'duo', 'pair', 'blockade', 'square'] },
        { label: 'Pieces: knight on e5, bishops at the king', keywords: ['knight', 'e5', 'king', 'active', 'pieces'] },
      ],
      model: 'White gets a passed pawn on d5, open diagonals for both bishops, and an end to the pressure on c4. He gives up the pawn pair and the c5-square, and the passed pawn can be blockaded. His pieces suit the change: the knight on e5 and the bishops on b2 and d3 all point at the black king, while Black’s knight on a5 and doubled rooks were placed to attack a pawn that is no longer there.',
    },
    {
      kind: 'review', title: 'Changing the structure',
      principle: 'Every pawn break and every recapture is a choice between two structures. See the new one before you play, ask what you get, what you give and whose pieces suit it, and check the tactics on the lines that open. If the answers are not yet in your favour, the right move is usually the one that prepares the change.',
      points: [
        'Carlsbad with b6 played: c5 leads to hanging pawns. Without it: an isolated pawn.',
        'Hanging pawns answer pressure by advancing, when the lines that open are theirs.',
        'A break opens files and diagonals. Check who stands on them before, not after.',
        'With several recaptures, picture each structure. Do not take back by reflex.',
        '“Not yet” is not “no”. One preparing move often turns a losing break into a winning one.',
      ],
      exceptions: [
        'The positions are from games the engine played against itself, apart from the Maróczy Bind position, which comes at the end of the line shown in that lesson; that line is deeper than the openings list the course was checked against and is given as the AI author recalls it. In the first, c5 was one of several moves the engine rated equal. The lesson has not been reviewed by a titled player.',
        'The practice set mixes breaks that are ready with breaks that fail. In each, the engine’s judgement is the answer, and it is shown with the line.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'A thematic break is always right in its structure.', reality: 'The structure tells you which break to look at. The pieces and the tactics tell you whether it works on this move.' },
    { myth: 'Recapture towards the centre.', reality: 'Often, and not always. The right recapture is the one that leaves the structure your pieces are placed for.' },
    { myth: 'If the break is wrong now, the plan is wrong.', reality: 'Usually the plan is right and one preparing move is missing: a pawn on b6, a queen off the open file, a rook behind the pawn.' },
  ],
  takeaways: [
    'See the next structure before you make it.',
    'What do I get, what do I give, whose pieces suit it?',
    'Check the lines that open.',
    'Not yet is not no.',
  ],
  practice: { themes: ['break-timing'], count: 10, note: 'Positions from games the engine played against itself, in all eight structures. In each you are shown a thematic pawn break and decide whether it is ready now or needs preparing. The engine’s line is shown afterwards.' },
});

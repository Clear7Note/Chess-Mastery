import { b, defineLesson } from './_dsl';

// Book lines, written as their moves so that the openings check can compare them with the published list.
const PANOV = '1.e4 c6 2.d4 d5 3.exd5 cxd5 4.c4 Nf6 5.Nc3 e6 6.Nf3 Be7 7.cxd5 Nxd5 8.Bd3 Nc6 9.O-O O-O';
const SEMI_TARRASCH = '1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.Nf3 c5 5.cxd5 Nxd5 6.e3 Nc6 7.Bd3 cxd4 8.exd4 Be7 9.O-O O-O';
const SEMI_TARRASCH_7 = '1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.Nf3 c5 5.cxd5 Nxd5 6.e3 Nc6 7.Bd3';
const SEMI_TARRASCH_5 = '1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.Nf3 c5 5.cxd5 Nxd5';
const ACCEPTED = '1.d4 d5 2.c4 dxc4 3.Nf3 Nf6 4.e3 e6 5.Bxc4 c5 6.O-O cxd4 7.exd4 Nc6 8.Nc3 Be7 9.Re1 O-O';
const TABIYA = `${PANOV} 10.Re1`;
const QGD_3 = '1.d4 d5 2.c4 e6 3.Nc3 Nf6';

export default defineLesson({
  id: 'b5-m3-preparation', band: 5, module: 'b5-m3', order: 1,
  title: 'Opening preparation: start from the middlegame',
  summary: 'At this level you know your lines for eight or ten moves, and then the opponent plays something else, or the line simply ends. What you do next depends on whether you prepared moves or a position. This lesson is a way of preparing positions: choose the middlegame, find every opening that reaches it, write down what both sides want there, and learn the points where the road divides. The example is a position you already know from two earlier stages, reached here from two different openings.',
  objectives: [
    'Show that two openings from different first moves reach the same position, and say what that is worth',
    'Write the six-question card for a middlegame structure',
    'Find a good move in a position where the book has ended, from the card',
    'Punish a natural move that the card says is wrong',
    'Find the points in an opening where the structure is decided, and prepare those first',
  ],
  concepts: ['opening.preparation', 'structure.iqp-play'],
  prerequisites: ['b5-m2-small-edge'],
  minutes: 45, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'Where the book ends',
      fen: PANOV,
      beats: [
        b('You have seen this position before. White has an isolated queen’s pawn on d4, Black has a knight in front of it on d5, and both sides have castled. The third stage taught you to play against that pawn and the fourth to play with it.', 'Y:d4', 'B:d5'),
        b('A player who prepares by moves knows that this is move nine of the Panov Attack against the Caro-Kann, and knows a move or two more. A player who prepares by positions knows something different: what the pawn is for, where each piece belongs, which exchanges help which side, and what the ending looks like.'),
        b('The second kind of knowledge does not stop when the opponent leaves the book. It also has a property that the first kind lacks, and the next two steps show it.'),
      ],
    },
    {
      kind: 'sequence', title: 'By way of the Caro-Kann',
      fen: '1.e4 c6 2.d4 d5',
      beats: [b('This is the road you know. Follow it to the end.')],
      moves: [
        { san: 'exd5', text: 'White exchanges in the centre.' },
        { san: 'cxd5' },
        { san: 'c4', text: 'The Panov Attack. White attacks d5 with a wing pawn and accepts that his d-pawn may be left alone.', ann: ['G:c2>c4'] },
        { san: 'Nf6' },
        { san: 'Nc3' },
        { san: 'e6' },
        { san: 'Nf3' },
        { san: 'Be7' },
        { san: 'cxd5', text: 'This is the moment the structure is decided. After the recapture White’s d-pawn has no pawn on either side of it.' },
        { san: 'Nxd5', ann: ['Y:d4'] },
        { san: 'Bd3' },
        { san: 'Nc6' },
        { san: 'O-O' },
        { san: 'O-O', text: 'The position of the first step.' },
      ],
    },
    {
      kind: 'sequence', title: 'By way of the Queen’s Gambit',
      fen: '1.d4 d5 2.c4 e6',
      beats: [b('Now a different first move, and a different opening: the Queen’s Gambit Declined. Watch where it goes.')],
      moves: [
        { san: 'Nc3' },
        { san: 'Nf6' },
        { san: 'Nf3' },
        { san: 'c5', text: 'Black strikes at the centre at once. This is the Semi-Tarrasch Defence.', ann: ['G:c7>c5'] },
        { san: 'cxd5' },
        { san: 'Nxd5', text: 'With the knight, so that Black gets no isolated pawn of his own.' },
        { san: 'e3' },
        { san: 'Nc6' },
        { san: 'Bd3' },
        { san: 'cxd4' },
        { san: 'exd4', text: 'And now it is White who has the isolated pawn.', ann: ['Y:d4'] },
        { san: 'Be7' },
        { san: 'O-O' },
        { san: 'O-O', text: 'Look at the board. It is the same position as before, piece for piece, with the same side to move. A unit test in this course compares the two.' },
      ],
    },
    {
      kind: 'explain', title: 'What that is worth',
      fen: SEMI_TARRASCH,
      beats: [
        b('One position, two openings. Whoever has studied this middlegame has prepared a line against the Caro-Kann and a line of the Queen’s Gambit with the same work, and with either colour.'),
        b('It goes further than exact copies. The same pawns arise from the Queen’s Gambit Accepted, from the Nimzo-Indian and from the Sicilian with 2.c3, with a piece or two on different squares, and from the Tarrasch Defence with the colours reversed. Those are not the same position. They are the same family, and most of what you know carries over.'),
        b('So the unit of preparation is not the opening. It is the structure, and an opening is one of the roads to it.'),
      ],
    },
    {
      kind: 'move', title: 'Find your way home', orient: 'b',
      fen: SEMI_TARRASCH_7,
      prompt: 'You are Black. You prepared the position of this lesson against the Panov Attack, and today your opponent opened with the queen’s pawn. You have reached this position after his seventh move. Play a move that takes the game towards the position you know.',
      accept: [
        { san: 'cxd4', text: 'After the pawn takes back, White has the isolated pawn, and two developing moves later you are in the position you prepared.', grade: 'best' },
        { san: 'Be7', text: 'A developing move that keeps the same road open: the exchange on d4 can follow next move, and the position you know is still within reach.', grade: 'best' },
      ],
      otherwise: 'Compare the board with the position of the first step. What is still different, and which move removes the biggest difference?',
      hints: ['In the position you know, White has an isolated pawn on d4. Here he still has a pawn on e3.', 'An exchange of pawns changes that.', 'cxd4.'],
      check: 'top',
    },
    {
      kind: 'explain', title: 'A cousin',
      fen: ACCEPTED,
      beats: [
        b('This is the Queen’s Gambit Accepted after nine moves, the position the fourth stage used. The pawns are the same as in the position of this lesson.', 'Y:d4'),
        b('Two pieces are not. Black’s knight is on f6 and has not yet gone to d5, and White’s bishop is on c4, not on d3. So White is nearer to the advance of the d-pawn and further from an attack on h7, and Black still has to decide whether d5 is for the knight.', 'B:f6', 'G:c4'),
        b('A card written for the family tells you what to look at. The exact piece placement tells you which of its entries matters first.'),
      ],
    },
    {
      kind: 'explain', title: 'The card',
      fen: TABIYA,
      beats: [
        b('Preparation by position means writing six things down for a structure. They are the same six for every structure.'),
        b('One: the pawns. Who has the weakness, who has the space, which squares are fixed. Here: White’s d-pawn is isolated and cannot be defended by a pawn, the square d5 in front of it belongs to Black, and White has the half-open e-file and more room for his pieces.', 'Y:d4', 'B:d5', 'G:e1>e6'),
        b('Two: the pieces. Where each one belongs. Here: White’s knight on e5, his bishop aimed at h7, his rooks on e1 and d1 or c1. Black’s knight on d5, his other bishop on the long diagonal after b6, or on d7 and c6.'),
        b('Three: the pawn moves that change things. Here: the advance of the d-pawn to d5 for White, and for Black the moment when a capture on c3 gives White a pawn on c3 beside the d-pawn.'),
        b('Four: the exchanges. Here: every exchange of minor pieces helps Black, because the attack needs pieces and the weak pawn does not go away. Five: the ending. Here: good for Black. Six: one model game from each side. In this course, Botvinnik against Zagoriansky from the expert strategy module is the model for the side playing against the pawn.'),
      ],
    },
    {
      kind: 'candidates', title: 'The book has ended', orient: 'b',
      fen: TABIYA,
      prompt: 'You are Black, and White has just played his rook to e1. Suppose you remember nothing beyond this point. Sort these four moves with the card.',
      moves: [
        { san: 'Bf6', verdict: 'best', text: 'The bishop attacks the isolated pawn and covers the king. The knight on d5 stays where it is, in front of the pawn. Everything on the card agrees with this move, and it is the engine’s first choice.', line: 'Bf6 Be4 Bd7', ann: ['G:e7>f6', 'R:f6>d4'] },
        { san: 'Nf6', verdict: 'good', text: 'The knight goes back to guard the king. It gives up the square in front of the pawn, which the card says is yours, but it is a sound move and the engine rates it within a tenth of a pawn of the best.', line: 'Nf6 a3 b6' },
        { san: 'b6', verdict: 'inferior', text: 'The right plan, one move too early. The bishop wants the long diagonal, but for the moment the knight on c6 has lost the pawn that guarded it, and the knight on d5 can be exchanged. The next step shows what White does with that. The engine has White about a pawn better.', line: 'b6 Nxd5 exd5 Qc2' },
        { san: 'Nxc3', verdict: 'mistake', text: 'An exchange of minor pieces, which the card says helps Black. Look at the recapture, though: the b-pawn takes back, and the d-pawn is not isolated any more. Black has also removed the piece that stood in front of it and the piece that could return to f6. The engine has White a pawn and a half better.', line: 'Nxc3 bxc3 b6 h4', ann: ['R:d5>c3'] },
      ],
    },
    {
      kind: 'move', title: 'He left the book first',
      fen: `${TABIYA} b6`,
      prompt: 'Now you are White. Your opponent has played the pawn to b6 at once, which is the right idea a move too early. The card says the knight on d5 is the best black piece. White to play.',
      accept: [{ san: 'Nxd5', text: 'The knight that held the position together is exchanged, and both recaptures have something wrong with them. If the pawn takes, Black has an isolated pawn too and the knight on c6 is loose. If the queen takes, it stands on a diagonal where a bishop can attack it with the knight on c6 behind it.', grade: 'best' }],
      wrong: [
        { san: 'a3', text: 'A useful move in this structure, and it gives Black the move he needed. The bishop comes to b7 and everything is defended.', tag: 'missed-plan', line: 'a3 Bb7' },
        { san: 'Qc2', text: 'This attacks h7 while the knight on d5 is still there. The knight simply goes back to f6, and it covers h7 and attacks nothing less than before.', tag: 'premature-attack', line: 'Qc2 Nf6' },
      ],
      otherwise: 'Black’s last move took the pawn’s protection from the knight on c6. Which exchange makes that matter?',
      hints: ['Which black piece holds the centre, and what stands behind it?', 'After an exchange on d5 Black has to take back with the pawn or with the queen. Look at both.', 'Nxd5.'],
      reply: { move: 'exd5', beats: [b('Black takes back with the pawn. Now he has an isolated pawn as well, the long diagonal he wanted is closed by it, and the knight on c6 has no pawn to guard it.', 'Y:d5', 'R:c6')] },
      check: 'unique', depth: 18,
    },
    {
      kind: 'move', title: 'Two targets',
      prompt: 'White to play. The knight on c6 is loose, and the black king has no knight on f6.',
      accept: [
        { san: 'Qc2', text: 'The queen attacks the knight on c6 and, with the bishop, the pawn on h7. Black cannot guard both. If the knight moves away with an attack on the queen, the bishop takes on h7 with check and the queen steps back to guard it: White has won a pawn, and the black king has lost its cover. The engine has White well over a pawn better.', grade: 'best' },
      ],
      wrong: [
        { san: 'Bxh7+', text: 'The same two targets in the other order. After the king takes the bishop, the queen checks on c2 and wins the knight on c6, and White is a pawn ahead. It works, but it gives a bishop for a knight to do it, and the engine rates the queen move about a pawn higher.', tag: 'wrong-exchange', line: 'Bxh7+ Kxh7 Qc2+ Kg8 Qxc6', soft: true },
        { san: 'Ne5', text: 'The square the card gives to your knight, at the wrong moment. Black exchanges it, and the two targets are gone.', tag: 'missed-threat', line: 'Ne5 Nxe5 dxe5' },
      ],
      otherwise: 'Two things are undefended or nearly so. Find one move that attacks both.',
      hints: ['Name the two weak points: one is a piece, one is a pawn next to the king.', 'Which square lets the queen look at both?', 'Qc2.'],
      check: 'top', depth: 18,
    },
    {
      kind: 'sequence', title: 'The other recapture',
      fen: `${TABIYA} b6 11.Nxd5`,
      beats: [b('Black could have taken back with the queen and kept his pawns intact. Watch.')],
      moves: [
        { san: 'Qxd5' },
        { san: 'Be4', text: 'The bishop attacks the queen, and the knight on c6 stands behind it on the same diagonal.', ann: ['R:e4>d5', 'R:e4>c6'] },
        { san: 'Qd7' },
        { san: 'Ne5', text: 'Now the knight on c6 is attacked twice and the queen as well.', ann: ['G:f3>e5'] },
        { san: 'Nxe5' },
        { san: 'Bxa8', text: 'The bishop takes the rook in the corner. The engine has White two and a half pawns better. None of this was in a book you had to remember: the card said which black piece mattered, and one early pawn move had left the pieces around it loose.' },
      ],
    },
    {
      kind: 'sequence', title: 'The exchange that mends the pawn', orient: 'b',
      fen: TABIYA,
      beats: [b('Back to the position where the book ended, and to the move the engine called a mistake.')],
      moves: [
        { san: 'Nxc3', text: 'A minor piece comes off, as the card advises.' },
        { san: 'bxc3', text: 'And this is what the card’s third entry warned about. The d-pawn has a pawn beside it now and is not weak. The square d5 has no knight on it.', ann: ['G:c3', 'G:d4'] },
        { san: 'b6' },
        { san: 'h4', text: 'With the centre safe, White turns to the king. There is no black knight near it any more.', ann: ['G:h2>h4'] },
        { san: 'Bb7' },
        { san: 'Ng5', text: 'The knight and the bishop look at h7, and the queen comes to h5 next. The engine has White a pawn and a half better. An entry on the card is not a rule: exchanges help the side playing against the isolated pawn only while the pawn stays isolated.', ann: ['R:g5>h7', 'R:d3>h7'] },
      ],
    },
    {
      kind: 'candidates', title: 'One opening, several middlegames',
      fen: QGD_3,
      prompt: 'The second half of preparation is knowing where the road divides. This is the Queen’s Gambit Declined after three moves, with White to play. The engine was asked about four moves.',
      moves: [
        { san: 'cxd5', verdict: 'good', text: 'The exchange. If Black takes back with the pawn, the structure is fixed for the rest of the game: it is the Carlsbad structure of the fourth stage, with its minority attack. If he takes with the knight, White builds a pawn centre.', line: 'cxd5 exd5 Bg5' },
        { san: 'Bg5', verdict: 'good', text: 'The tension stays. Depending on what Black does with his c-pawn, the game can still become a Carlsbad structure, an isolated pawn for either side, or hanging pawns.', line: 'Bg5 Be7 e3' },
        { san: 'Nf3', verdict: 'good', text: 'Development, and it allows the Semi-Tarrasch you saw earlier, which led to the isolated pawn.', line: 'Nf3 c5 cxd5 Nxd5' },
        { san: 'e3', verdict: 'good', text: 'A quiet move that shuts the bishop in on c1 and leaves the structure to be decided later.', line: 'e3 Be7 Nf3' },
      ],
    },
    {
      kind: 'explain', title: 'The engine cannot choose for you',
      fen: QGD_3,
      beats: [
        b('The engine rates all four within two tenths of a pawn of each other. It has no reason to prefer one, and at this point neither has a book.'),
        b('You have a reason. One of these moves leads to a middlegame for which you have a card, and the others lead to middlegames for which you may not. That is how an opening is chosen at this level: among the sound moves, the one whose middlegame you have prepared.'),
        b('It also tells you what to study first. Not the longest line. The points like this one, where a single move by either side decides which card you will need.'),
      ],
    },
    {
      kind: 'candidates', title: 'His choice too',
      fen: SEMI_TARRASCH_5,
      prompt: 'The opponent has forks in the road as well. This is the Semi-Tarrasch after Black’s fifth move, with White to play. You are Black and you are hoping for the isolated pawn. Before you look at the verdicts, say which structure each of these three moves leads to.',
      moves: [
        { san: 'e3', verdict: 'good', text: 'The quiet move. The bishop comes to d3, the pawns are exchanged on d4, and White has the isolated pawn: the position of this lesson.', line: 'e3 Nc6 Bd3 cxd4 exd4' },
        { san: 'e4', verdict: 'good', text: 'The pawn attacks the knight, which takes on c3. White gets a broad pawn centre and Black a queenside majority. This is a different structure with a different card, and a Semi-Tarrasch player has to have prepared it.', line: 'e4 Nxc3 bxc3 cxd4 cxd4' },
        { san: 'g3', verdict: 'good', text: 'The bishop goes to g2 and the game is about the long diagonal and the d-file. A third structure.', line: 'g3 Nxc3 bxc3' },
      ],
    },
    {
      kind: 'choice', title: 'What to prepare first',
      prompt: 'You have decided to play the Semi-Tarrasch as Black, and you have one evening before the game. What do you do with it?',
      options: [
        { text: 'Write the card for each structure the opponent can choose on move six, and look at one model game for each', correct: true, why: 'On move six White decides between three middlegames, and you cannot stop him. A card for each one means that whichever he picks, you know what your pieces are for. The lines can be added later, one fork at a time.' },
        { text: 'Learn the main line with 6.e3 as far as move twenty', why: 'It is one of three roads, and the opponent chooses the road. Fifteen more moves of one line are worth nothing on the other two.' },
        { text: 'Look for a rare sixth move for White and prepare a trap against it', why: 'A trap works once, against one move. The structure comes up in every game.' },
      ],
      hints: ['Who decides which middlegame is reached after the fifth move?'],
    },
    {
      kind: 'reason', title: 'In your own words',
      fen: TABIYA,
      prompt: 'Explain why the exchange of knights on c3 is a mistake for Black in this position, although exchanges of minor pieces usually help the side playing against an isolated pawn.',
      ideas: [
        { label: 'The b-pawn takes back and the d-pawn is no longer isolated', keywords: ['bxc3', 'b-pawn', 'no longer isolated', 'not isolated', 'pawn beside', 'supported'] },
        { label: 'Black gives up the knight on d5, the square in front of the pawn', keywords: ['d5', 'blockade', 'in front of', 'best piece'] },
        { label: 'No knight can return to f6 to defend the king', keywords: ['f6', 'defend the king', 'king', 'h7', 'attack'] },
        { label: 'The reason behind the rule has gone, so the rule does not apply', keywords: ['reason', 'only while', 'rule', 'no longer applies', 'stays isolated'] },
      ],
      model: 'Exchanges help the side playing against an isolated pawn because the pawn stays weak while the attacking pieces disappear. Here the recapture is made by the b-pawn, so the d-pawn gets a pawn beside it and is not weak any more. Black has also given up the knight on d5, which stood on the square in front of the pawn and could go back to f6 to defend the king. White is left with a safe centre and an attack on h7, and the engine has him a pawn and a half better. The entry on the card was true only while the pawn stayed isolated.',
    },
    {
      kind: 'review', title: 'What to keep',
      principle: 'Prepare the middlegame and treat the opening as a road to it. One structure studied properly covers several openings with both colours, and it goes on working after the opponent leaves the book.',
      points: [
        'Choose the structure first. Then collect the openings and move orders that reach it, for White and for Black.',
        'Write the card: the pawns, the squares for the pieces, the pawn moves that change the structure, the exchanges, the ending, and one model game from each side.',
        'When the book ends, read the card before you calculate. It tells you which pieces and squares the calculation is about.',
        'An entry on the card has a reason. When the reason goes, as it did after the capture on c3, the entry goes with it.',
        'Find the forks: the moves, yours and the opponent’s, that decide which structure arises. Prepare those before you make any line longer.',
        'Among moves the engine cannot separate, play the one whose middlegame you have prepared.',
      ],
      exceptions: [
        'The opening lines in this lesson were compared with the Lichess openings list, which is short: it follows the Panov line as far as White’s sixth move, the Semi-Tarrasch line as far as White’s seventh, the Queen’s Gambit Accepted line as far as Black’s sixth, and the three moves of the Queen’s Gambit Declined in full. Each line here runs to move nine or ten. The moves beyond the list are the author’s recollection of theory, checked for soundness with the engine and not against a database of games.',
        'The verdicts on the four moves after the rook comes to e1 are the engine’s at depth 14 to 18. A book or a stronger search may rate the retreat of the knight to f6 or the advance of the b-pawn differently.',
        'Sharp openings with long forced lines cannot be played from a card alone. There the moves have to be known as well, and the card tells you what they are for.',
        'This course has cards, in the form of lessons, for eight structures in its fourth stage. It does not contain a repertoire, and it cannot tell you which lines are fashionable.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'Preparing an opening means learning its main line as deeply as possible.', reality: 'The opponent chooses half the moves. Depth in one line is worth less than knowing what to do in each structure the opening can lead to.' },
    { myth: 'Each opening has to be learned separately.', reality: 'The Panov Attack and the Semi-Tarrasch reach the same position after nine moves, and several more openings reach its close relatives.' },
    { myth: 'When the engine rates several moves the same, it does not matter which you play.', reality: 'It matters to you. They lead to different middlegames, and you have prepared some of them and not others.' },
  ],
  takeaways: [
    'The unit of preparation is the structure.',
    'One structure, many roads: collect them.',
    'Six entries on the card.',
    'Read the card when the book ends.',
    'Every entry has a reason. Check that it still holds.',
    'Prepare the forks first.',
  ],
  practice: { themes: ['plan-iqp'], count: 8, note: 'The last part of preparing a structure is playing it. These are positions with an isolated queen’s pawn from games the engine played against itself, the drill of the fourth-stage lesson. Sometimes you own the pawn and sometimes you play against it. Before each move, ask which entry on the card it belongs to.' },
  related: ['b4-m2-iqp', 'b3-m2-iqp', 'b5-m1-second-front', 'b4-m2-carlsbad'],
});

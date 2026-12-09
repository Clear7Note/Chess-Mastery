import { b, defineLesson } from './_dsl';

export default defineLesson({
  id: 'b2-m3-trades', band: 2, module: 'b2-m3', order: 4,
  title: 'Trading intelligently',
  summary: 'An exchange of equal pieces is never neutral: it changes which pieces are left, and often the recapture improves one side’s position. Learn three questions to ask before every exchange, and the standard reasons for making one and for refusing one.',
  objectives: [
    'Compare the two pieces that would leave the board, not their names',
    'Check who recaptures and what the recapture does for them',
    'Exchange a bad piece for a good one, and refuse the reverse',
    'Exchange into an ending only when you can say why it is better for you',
  ],
  concepts: ['planning.trades', 'activity.material-vs-position', 'pieces.bishops'],
  prerequisites: ['b2-m3-worst-piece', 'b2-m2-bishops', 'b1-m1-values'],
  minutes: 30, difficulty: 2,
  steps: [
    {
      kind: 'explain', title: 'Never neutral',
      fen: 'rnbqk2r/pp3ppp/4pn2/2pp4/1bPP1B2/2N1P3/PP3PPP/R2QKBNR w KQkq - 0 6',
      beats: [
        b('Three points for three points. On the scoresheet an exchange of a bishop for a knight changes nothing, and that is why players make exchanges without thinking: it feels like a move that cannot be wrong.'),
        b('It can. In the second lesson of this module you saw a knight take a bad bishop and throw away an advantage. An exchange removes two pieces and leaves all the others, and the position that is left may suit one side much better than the other.'),
        b('Before any exchange, ask three questions.'),
        b('**1. Which piece is better, mine or theirs?** Not which is worth more points. Which is doing more, here.'),
        b('**2. Who recaptures, and what does the recapture do for them?** A recapture is a free move for the other side. Sometimes it develops a piece or opens a file.'),
        b('**3. What is left afterwards, and whom does it suit?** Fewer pieces, a different pawn structure, perhaps an ending.'),
        b('Here White can take the knight on b8 with the bishop. Ask the questions.', 'P:f4>b8'),
      ],
    },
    {
      kind: 'candidates', title: 'A developed piece for one at home',
      prompt: 'You are White, six moves into a Queen’s Gambit. Compare taking the knight with two developing moves.',
      moves: [
        { san: 'Bxb8', verdict: 'mistake', text: 'Question one: your bishop is developed and active, and it has taken two moves to get where it is. The knight has not moved. Question two: the rook recaptures and is developed by it, for free. You have exchanged a piece that was in the game for one that was not, and helped Black’s rook out as well. An engine puts this about a pawn below the developing moves.', line: 'Bxb8 Rxb8', ann: ['R:f4>b8', 'G:a8>b8'] },
        { san: 'Nf3', verdict: 'best', text: 'Develops a piece and keeps every piece on the board. No questions need asking.', ann: ['G:g1>f3'] },
        { san: 'Rc1', verdict: 'good', text: 'Also sound: the rook supports the knight that Black’s bishop is pinning.', ann: ['G:a1>c1'] },
      ],
    },
    {
      kind: 'candidates', title: 'The pin is worth more than the knight',
      fen: 'r1bq1rk1/p4ppp/2p2n2/3p2B1/1b6/2NB4/PPP2PPP/R2Q1RK1 w - - 0 11',
      prompt: 'You are White. Your bishop pins the knight on f6 to the queen. You can cash the pin in by taking the knight, or keep it. Compare.',
      moves: [
        { san: 'Bxf6', verdict: 'mistake', text: 'Question two again: the queen recaptures, and now it stands on an active square, the pin has gone, and Black has two bishops against your bishop and knight in an open position. The pin was a problem for Black. You have solved it for him.', line: 'Bxf6 Qxf6', ann: ['R:g5>f6', 'G:d8>f6'] },
        { san: 'Qf3', verdict: 'best', text: 'The queen adds a second attacker to the pinned knight. Now taking on f6 really is a threat, because Black would have to recapture with the g-pawn and wreck his king’s cover. Keeping the tension has made the exchange stronger.', ann: ['G:d1>f3', 'R:f3>f6'] },
        { san: 'Re1', verdict: 'best', text: 'A calm developing move that leaves the pin where it is. Black still has to live with it.', ann: ['G:f1>e1'] },
      ],
    },
    {
      kind: 'explain', title: 'Reasons to exchange, and reasons not to',
      beats: [
        b('From the three questions come the standard reasons. None is a law; each is a short way of saying whom the position after the exchange will suit.'),
        b('**Exchange when** your piece is the worse of the two; when the piece you remove is their best one, or the key defender or attacker; when you are short of space and need room; when you are ahead in material; or when you can see that the ending suits you.'),
        b('**Do not exchange when** your piece is the better of the two; when the recapture develops or improves their position; when you have more space, or are attacking and need your attackers; when you are behind in material; or simply because the capture is there.'),
        b('The last one is the commonest mistake at this level. A capture that is available is not a reason. It is a question.'),
      ],
    },
    {
      kind: 'move', title: 'A bad piece for a good one',
      fen: 'r1b2rk1/pp2b1pp/2n1p3/q1npP3/2p2P1P/P1P1BN2/1P1QN1P1/R3KB1R w KQ - 2 14',
      prompt: 'White to move, in a French Defence structure from a practice game. Look at your bishop on e3 and at Black’s knight on c5. Which is the better piece, and what follows?',
      accept: [{ san: 'Bxc5', text: 'Your pawns on c3, e5, f4 and h4 all stand on dark squares, so the dark-squared bishop on e3 is the bad bishop of the last module. Black’s knight on c5 is his best piece: it looks at b3, d3 and e4, three squares inside your position. Question one answers itself. You give your worst piece for his best.', grade: 'best' }],
      wrong: [
        { san: 'Ned4', text: 'A good square for the knight, but it leaves Black’s knight alone to choose between b3, d3 and e4. An engine prefers Black after this.', tag: 'wrong-exchange', line: 'Ned4 Nxd4' },
        { san: 'g3', text: 'A quiet move that forgets what the knight on c5 can do: it jumps to b3 and attacks the queen and the rook together.', tag: 'missed-threat', line: 'g3 Nb3' },
        { san: 'Bf2', text: 'Keeping the bishop out of the exchange costs the queen: the knight checks on d3, and the best White can do is give the queen for it.', tag: 'missed-threat', line: 'Bf2 Nd3+ Qxd3 cxd3' },
      ],
      otherwise: 'On which colour do most of your pawns stand? Which of your bishops does that make the bad one?',
      hints: ['Your pawns on c3, e5 and f4 are on dark squares, and so is the bishop on e3.', 'The knight on c5 can go to b3, d3 or e4. All three hurt.', 'Bxc5.'],
      check: 'top',
      reply: { move: 'Bxc5', beats: [b('Black recaptures and has the two bishops. Even so an engine now slightly prefers White: the piece that was threatening everything has gone, and the bishop that leaves the board was doing very little.')] },
      ex: {
        quick: 'The bad bishop takes the strong knight.',
        purpose: 'To remove Black’s most dangerous piece at the cost of your least useful one.',
        opponent: 'Black gets the bishop pair. In a position this closed, with your knights heading for d4, that matters less than it would in an open one.',
        pattern: 'Your pawns fixed on one colour, an enemy knight on a strong square: the bad bishop is the piece to exchange for it.',
      },
    },
    {
      kind: 'explain', title: 'Exchanging into an ending',
      fen: '8/6p1/2pk2p1/p3r3/P3R1P1/1pPK4/1P5P/8 w - - 4 55',
      beats: [
        b('The third question, what is left afterwards, matters most when the exchange removes the last pieces. A pawn ending cannot be undone, and it is usually either won or drawn with nothing in between.'),
        b('Rook and five pawns each. The rooks face each other on the e-file, and it is White’s move. White can take, or wait and let Black take.'),
        b('Look at what the capture does to the kings. If White takes, Black’s king has to recapture on e5 and is pulled a file further from the queenside. If White waits and Black takes, it is White’s king that is pulled away, to e4.', 'P:d6>e5', 'P:d3>e4'),
        b('On the queenside Black’s pawn on b3 is deep in White’s position. It is a target if White’s king gets to it, and a danger to the pawn on b2 if Black’s king gets there first.', 'Y:b3,b2'),
      ],
    },
    {
      kind: 'move', title: 'Who takes first?',
      prompt: 'White to move. Decide whether to exchange rooks, and be ready to say what your king does next.',
      accept: [{ san: 'Rxe5', text: 'Black’s king must recapture, and now it stands on e5 while yours goes to c4. Your king wins the pawn on b3, and Black’s king is a move too far away to punish you for it. An engine rates the pawn ending, with White a pawn up, as winning.', grade: 'best' }],
      wrong: [
        { san: 'h4', text: 'A waiting move, and it gives the choice to Black. He takes on e4, your king has to recapture, and his king walks to c4. The position is now a draw.', tag: 'endgame-technique', line: 'h4 Rxe4 Kxe4 Kc5' },
        { san: 'Rd4+', text: 'The check keeps the rooks on, but Black’s king steps to c5 and you have nothing better than to repeat. The winning idea was in the exchange.', tag: 'endgame-technique', line: 'Rd4+ Kc5' },
      ],
      otherwise: 'After each capture on the e-file, where do the two kings stand, and which is nearer the pawns on the b-file?',
      hints: ['If you take, his king lands on e5. If he takes, your king lands on e4.', 'After Rxe5 Kxe5 your king reaches c4 in one move.', 'Rxe5.'],
      check: 'top',
      reply: { move: 'Kxe5', beats: [b('The king recaptures and is now three files from the pawn on b3. Yours is one move from attacking it.', 'G:d3>c4')] },
      ex: {
        quick: 'White exchanges rooks because the recapture drags Black’s king away from the queenside.',
        purpose: 'To reach a pawn ending in which your king is nearer the pawns that matter.',
        opponent: 'Black’s king comes round towards your pawn on b2, but you have already taken on b3 and your king steps back to guard it. You are a pawn up with the safer pawns.',
        pattern: 'Rooks facing each other before a pawn ending: the side that captures decides where the other king ends up.',
        deep: { lines: [{ name: 'The king walks in', moves: 'Rxe5 Kxe5 Kc4 Ke4 Kxb3 Kd3 Ka2', verdict: 'White has won a pawn and guards b2. An engine rates this as winning.' }] },
      },
    },
    {
      kind: 'choice', title: 'The recapture',
      prompt: 'You are thinking of taking a knight with your bishop. The knight is defended twice: by a pawn, and by a rook that has not moved yet. Which fact should make you hesitate most?',
      options: [
        { text: 'That the knight is defended twice.', why: 'It only needs to be defended once for the exchange to be equal. The number of defenders matters when you are trying to win a piece, not when you are exchanging one.' },
        { text: 'That if the rook recaptures, the exchange will have developed it.', correct: true, why: 'Yes. Question two. A recapture is a free move, and if that free move brings a new piece into the game, the exchange has cost you time. If the pawn has to recapture instead and its pawn structure is damaged, the same exchange may be good for you. You have to look at which recapture your opponent will choose.' },
        { text: 'That bishops are worth slightly more than knights.', why: 'That is an average over all positions. In this one the two pieces have to be compared as they stand.' },
      ],
    },
    {
      kind: 'choice', title: 'Space and exchanges',
      prompt: 'You remember from the lesson on space that exchanges help one side and not the other. Your opponent has more space and offers an exchange of knights that nothing forces you to accept. Other things being equal, do you take?',
      options: [
        { text: 'Yes. With less space I want fewer pieces, so each one has more room.', correct: true, why: 'Right. The cramped side is the one that gains from exchanges, and an opponent with more space who offers one is usually making a mistake, or has a concrete reason you should look for before you take.' },
        { text: 'No. I should keep the pieces on and wait.', why: 'That is the right policy for the side with more space. With less, every piece that leaves gives the others room to breathe.' },
        { text: 'It does not matter.', why: 'This lesson’s first sentence: an exchange is never neutral.' },
      ],
    },
    {
      kind: 'reason', title: 'In your own words',
      fen: 'r1bq1rk1/p4ppp/2p2n2/3p2B1/1b6/2NB4/PPP2PPP/R2Q1RK1 w - - 0 11',
      prompt: 'Back to the pinned knight. Explain why taking it at once was wrong, and what the queen move to f3 changed.',
      ideas: [
        { label: 'The queen recaptures and is better placed; the pin is gone', keywords: ['queen recaptures', 'qxf6', 'queen takes', 'pin is gone', 'unpins', 'pin has gone', 'active queen'] },
        { label: 'Black is left with the two bishops', keywords: ['two bishops', 'bishop pair', 'both bishops'] },
        { label: 'After Qf3 a capture on f6 would force the g-pawn to recapture', keywords: ['g-pawn', 'gxf6', 'pawn recapture', 'wreck', 'doubled', 'king’s cover', 'kingside pawns'] },
        { label: 'Keeping the tension made the exchange a real threat', keywords: ['tension', 'threat', 'second attacker', 'attacked twice', 'keep the pin', 'kept the pin'] },
      ],
      model: 'If White takes on f6 at once the queen recaptures. That brings the queen to an active square, ends the pin, and leaves Black with two bishops in an open position. The pin was the valuable thing, and the exchange gave it away. After Qf3 the knight is attacked twice, so if White takes on f6 later Black must recapture with the g-pawn and open his king. By keeping the tension White turned a harmless exchange into a threat.',
    },
    {
      kind: 'review', title: 'The principle',
      principle: 'An exchange is judged by what stays on the board. Before one, compare the two pieces as they stand, look at who recaptures and what that does, and picture the position that is left.',
      points: [
        '**Which piece is better?** Give your bad piece for their good one; never the reverse.',
        '**Who recaptures?** A recapture is a free move. If it develops a piece or brings a queen to a strong square, the exchange has cost you time.',
        '**What is left?** Fewer pieces suit the side that is ahead, cramped or defending. More pieces suit the side with space or an attack.',
        'A **pin or a threat to exchange** is often worth more than the exchange. Keeping the tension leaves the problem with your opponent.',
        'Before a **pawn ending**, check where each king will stand after the last exchange. The side that captures decides where the other king recaptures.',
        '"It was there" is **not a reason** to capture.',
      ],
      exceptions: [
        'A concrete gain overrides all of this: if an exchange wins a pawn or removes the one defender of something, make it.',
        'When several of these reasons point in different directions, as they often do, the pieces’ activity after the exchange counts for most.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'An equal exchange cannot be a mistake.', reality: 'It can cost a pawn’s worth of position: a developed piece for an undeveloped one, a pin given up for nothing, your best piece for their worst.' },
    { myth: 'A bishop for a knight is always a small gain.', reality: 'Compare the actual bishop with the actual knight. A bad bishop for a knight on a strong square is a good exchange for the bishop’s owner.' },
    { myth: 'When in doubt, simplify.', reality: 'Simplifying helps the side that is ahead or cramped. If you are neither, it usually helps your opponent.' },
  ],
  takeaways: [
    'Which piece is better, as they stand?',
    'Who recaptures, and what does it do for them?',
    'What is left, and whom does it suit?',
    'A capture being possible is a question, not a reason.',
  ],
  practice: { themes: ['trade-decision'], count: 8, note: 'Positions from practice games with one equal exchange on offer. You decide whether to make it or keep the pieces on, and then see how an engine rates each choice and the line that follows. In those games the engine declined far more exchanges than it made; each set is mixed about evenly, so that neither answer is a safe guess.' },
  related: ['b2-m3-worst-piece', 'b2-m2-bishops', 'b2-m2-space', 'b1-m1-values'],
});

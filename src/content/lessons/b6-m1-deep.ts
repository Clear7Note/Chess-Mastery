import { b, defineLesson } from './_dsl';

// All four positions are from new games the engine played against itself, found by scripts/add-deep-practice.ts, and
// they are in the practice set of this lesson as well. In each, one move stands out at depths 18 and 20, the mover has
// one good move at each turn for three moves, and no material is won before the third.
const BLOCK = 'r4rk1/pp2b1pp/1n2p3/7q/bn1PB3/P4N2/1P1BNPPP/2RQK2R w K - 1 17';
const COUNTER = 'r4rk1/1pbb2pp/p1nq1p2/2p1pP2/P2p4/3P1Q1P/1PPB1RP1/R1N1NBK1 b - - 0 20';
const BETWEEN = 'r1bqk2r/p3bppp/2p5/3p2B1/3N2n1/2N5/PPPQ1P1P/R3K2R w KQkq - 0 12';
const SCREEN = '7k/6p1/5r1p/R4N2/4q3/1Pn1P2P/7K/5Q2 b - - 13 56';

export default defineLesson({
  id: 'b6-m1-deep', band: 6, module: 'b6-m1', order: 1,
  title: 'Deep calculation: see the line to its end',
  summary: 'Up to here a combination paid at once: a check, a capture, and something was won. At this level the positions that decide games are the ones where nothing is won for two moves, and the first move makes sense only to someone who has seen the third. This lesson is about the three habits that get you there: an order for your candidates, the reply you would least like at each of his turns, and a rule for where a line may stop.',
  objectives: [
    'Put candidates in an order: checks and captures first, then threats, then the quiet move that makes a threat possible',
    'When the forcing candidates fail, ask what stops them and whether one move removes it',
    'At each of the opponent’s turns in a line, look for the reply you would least like, and go one move past it',
    'Look for a check or a threat in between before making the capture that seems forced',
    'Stop a line only where no check, capture or threat remains, and count what has changed',
  ],
  concepts: ['calc.deep', 'calc.candidates'],
  prerequisites: ['b5-m3-clock'],
  minutes: 45, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'Nothing for two moves',
      fen: BLOCK,
      beats: [
        b('The combinations of the earlier stages paid quickly. You gave a check or made a capture, and by the second move something was won. By now you find those.'),
        b('The ones he misses look different. The first move wins nothing. Often it is not even a check or a capture. The second move wins nothing either. The point arrives at the third move or later, and until then the line can go wrong at every turn.'),
        b('All the positions in this lesson are of that kind. They come from games the engine played against itself, and each was chosen by a rule: one move is clearly best, for three moves running there is exactly one good move, and the side to move is not ahead in material before its third move.'),
        b('Three habits find such lines. An order for your candidates. At each of his turns, the reply you would least like. And a rule for where a line may stop.'),
      ],
    },
    {
      kind: 'candidates', title: 'An order for the candidates',
      fen: BLOCK,
      prompt: 'You are White. Your queen is attacked by the bishop on a4, and your pawn attacks the knight on b4. Start with the moves that force most: the captures, then the move that attacks his queen. Judge each of the four.',
      moves: [
        { san: 'axb4', verdict: 'mistake', text: 'The first capture you see. It takes a knight and leaves the queen where the bishop can take it.', line: 'axb4 Bxd1 Rxd1', ann: ['R:a4>d1'] },
        { san: 'Qxa4', verdict: 'mistake', text: 'The queen takes the piece that attacks it, and the knight on b6 takes the queen. A queen for a bishop and a knight is not enough here.', line: 'Qxa4 Nxa4 axb4' },
        { san: 'Ng3', verdict: 'mistake', text: 'The best of the forcing moves, and the one that shows the idea: the knight attacks the queen on h5. But his bishop takes your queen first, with nothing lost for him, and the queens are simply exchanged. White keeps a small advantage where there was a winning one.', line: 'Ng3 Bxd1 Nxh5 Bxf3 gxf3', ann: ['G:e2>g3', 'R:a4>d1'] },
        { san: 'b3', verdict: 'best', text: 'A pawn move that takes nothing and gives no check. It closes the diagonal from a4 to d1, so the queen is no longer attacked, and it attacks the bishop. Now two black pieces are attacked, and the knight’s move to g3 is a threat that his bishop can no longer answer by taking the queen.', line: 'b3 Bc6 Ng3 Bxe4 Nxh5', ann: ['G:b2>b3', 'Y:b3', 'R:b3>a4', 'R:a3>b4'] },
      ],
    },
    {
      kind: 'explain', title: 'What the order is for',
      beats: [
        b('Look at how the quiet move was found. Not by looking at quiet moves: there are dozens of them. It was found by taking the forcing candidates in order, and asking of the best one why it failed.'),
        b('The knight’s attack on the queen failed for one reason: his bishop could take your queen first. So the question became narrow. Is there a move that stops that one reply? There was, and it came with an attack on the bishop.'),
        b('That is the order. Checks and captures first, because if one of them works the search is over. Then threats. And when a forcing move nearly works, name the single thing that stops it and look for the move that removes it. The quiet first move of a deep line is almost always found this way: as the preparation of a forcing move you have already looked at.'),
      ],
    },
    {
      kind: 'sequence', title: 'The line, to its end',
      fen: BLOCK,
      beats: [b('Now the line itself. Follow it, and notice where material is first won.')],
      moves: [
        { san: 'b3', text: 'The diagonal is closed and the bishop is attacked. Nothing has been won.', ann: ['G:b2>b3'] },
        { san: 'Bc6', text: 'The bishop moves away and attacks your bishop on e4. The knight on b4 is still attacked by your pawn. He hopes to exchange bishops and then save the knight.', ann: ['R:c6>e4'] },
        { san: 'Ng3', text: 'The move that failed a moment ago. The queen on h5 is attacked, and this time there is no capture of your queen to answer it with. Still nothing has been won.', ann: ['G:e2>g3', 'R:g3>h5'] },
        { san: 'Bxe4', text: 'He takes a bishop, since the queen cannot be saved and keep everything else.' },
        { san: 'Nxh5', text: 'The third move takes the queen. White has a queen for a bishop, and the knight on b4 is still attacked.', ann: ['G:g3>h5'] },
      ],
    },
    {
      kind: 'move', title: 'The reply you would least like', orient: 'b',
      fen: COUNTER,
      prompt: 'You are Black. The pawn on e5 stands between your queen and the square h2, where the bishop on c7 would support her. Find the move, and before you play it, find White’s most annoying reply and what you do then.',
      accept: [{ san: 'e4', text: 'The pawn attacks the queen on f3 and opens the diagonal: the threat is mate on h2 as well. The pawn cannot be taken by the pawn or by the queen, because then the queen mates on h2.', grade: 'best' }],
      wrong: [
        { san: 'g6', text: 'A sensible move against the pawn on f5, and it misses what the position holds. By the engine’s count White is better after it.', tag: 'calculation', line: 'g6 g4' },
        { san: 'Ne7', text: 'The knight goes after the pawn on f5. The pawn on e5 is the piece that wants to move.', tag: 'calculation', line: 'Ne7 g4' },
      ],
      otherwise: 'Look at the diagonal from d6 to h2, and at what a pawn on e4 would attack.',
      hints: ['If the pawn on e5 were not there, what would your queen threaten?', 'The pawn can move with an attack on his queen.', 'e4.'],
      reply: { move: 'Bf4', beats: [b('This is the reply to look for before playing the pawn move. The bishop blocks the diagonal and attacks your queen. If you stop calculating here, the pawn move looks like a mistake: your queen is attacked and his is still on the board.', 'R:f4>d6', 'Y:f4')] },
      check: 'unique', depth: 18,
    },
    {
      kind: 'move', title: 'One move past it', orient: 'b',
      prompt: 'Your queen is attacked, and so is his. It is your move.',
      accept: [{ san: 'exf3', text: 'You take first. He takes your queen, your bishop takes his bishop, and when the smoke has gone the queens are off and Black is a piece ahead for a pawn. The line was five half-moves long, and for the first four of them Black had won nothing.', grade: 'best' }],
      wrong: [
        { san: 'Qxf4', text: 'The queen takes the bishop that attacks her. His queen takes back, your bishop takes his queen, and his rook takes your bishop: everything has been exchanged, and the pawn’s move has won nothing.', tag: 'calculation', line: 'Qxf4 Qxf4 Bxf4 Rxf4' },
        { san: 'Qd5', text: 'The queen steps away, and now his queen takes the pawn on e4. The two threats are gone and nothing has been won.', tag: 'calculation', line: 'Qd5 Qxe4' },
      ],
      otherwise: 'Both queens are attacked. Who takes first?',
      hints: ['Count what each side takes if you capture first.', 'Your pawn takes a queen. Then he takes a queen, and you take the piece that took it.', 'exf3.'],
      reply: { move: 'Bxd6', beats: [b('Queen for queen. Now your bishop takes the bishop on d6, and Black has won a piece.', 'G:c7>d6')] },
      check: 'unique', depth: 16,
    },
    {
      kind: 'explain', title: 'His turn is part of your line',
      beats: [
        b('In a short combination the opponent’s moves are forced, and you hardly look at them. In a long one he has a choice at every turn, and a line is only as good as its weakest reply.'),
        b('So at each of his turns ask one question: which reply would I least like to see? Not the reply that loses most simply. The one that attacks something of yours, blocks your line, or gives a check. Then go one move past it. In the position you have just played, the annoying reply was the bishop to f4, and the answer to it was already there: your pawn took first.'),
        b('If you cannot find an answer to the annoying reply, the first move is wrong, however good it looked. That is the most useful result a calculation can have, and it costs nothing if it happens in your head.'),
      ],
    },
    {
      kind: 'move', title: 'A move in between',
      fen: BETWEEN,
      prompt: 'You are White. The knight on d4 can take a pawn with an attack on the queen and on the bishop on e7. Black will answer by taking your bishop on g5, with an attack on your queen. Decide what you play then, and only then make the first move.',
      accept: [{ san: 'Nxc6', text: 'The knight attacks the queen and the bishop on e7. If the queen moves away, the knight takes the bishop. So Black takes your bishop on g5 and attacks your queen.', grade: 'best' }],
      wrong: [
        { san: 'Bxe7', text: 'The exchange of bishops. The queen takes back with check and Black is comfortable: by the engine’s count he is better.', tag: 'calculation', line: 'Bxe7 Qxe7+ Qe2' },
        { san: 'Qe2', text: 'The pin on the bishop is a real idea, and after it the game is level by the engine’s count. The knight’s capture is worth two pawns more.', tag: 'calculation', line: 'Qe2 Bd7' },
      ],
      otherwise: 'Which of your pieces can attack two things at once, and what does it take on the way?',
      hints: ['The knight on d4 has a capture that attacks the queen.', 'After his bishop takes yours on g5, both queens are attacked. Look for a check.', 'Nxc6.'],
      reply: { move: 'Bxg5', beats: [b('He has taken a bishop and attacks your queen. Your knight attacks his queen. You are a piece down for a pawn at this moment, and it is your move.', 'R:g5>d2', 'G:c6>d8')] },
      check: 'unique', depth: 18,
    },
    {
      kind: 'move', title: 'Before the capture that seems forced',
      prompt: 'Both queens are attacked. Two captures suggest themselves. Look for something better than either.',
      accept: [{ san: 'Qe2+', text: 'A check in between. The queen leaves the attack with a gain of time, and the knight still attacks his queen. Whatever he does about the check, the knight takes the queen next move. The line is not over there, as the next step shows.', grade: 'best' }],
      wrong: [
        { san: 'Nxd8', text: 'The knight takes the queen, and the bishop takes yours with check. When the captures are over, White is a piece down for a pawn.', tag: 'calculation', line: 'Nxd8 Bxd2+ Kxd2 Kxd8' },
        { san: 'Qxg5', text: 'The queen takes the bishop, and his queen takes yours.', tag: 'calculation', line: 'Qxg5 Qxg5' },
      ],
      otherwise: 'Your queen has to move, and his king is still on e8.',
      hints: ['A capture is not the only forcing move. What else is there?', 'There is a check that also takes your queen out of the attack.', 'Qe2+.'],
      reply: { move: 'Kd7', beats: [b('The king steps aside and guards the queen. The knight takes it all the same.', 'G:c6>d8')] },
      check: 'unique', depth: 16,
    },
    {
      kind: 'sequence', title: 'Not over yet',
      beats: [b('Follow the rest. This is the part of a line that is most often left out.')],
      moves: [
        { san: 'Nxd8', text: 'The knight takes the queen. If you stop here, you count a queen won for a bishop.', ann: ['G:c6>d8'] },
        { san: 'Re8', text: 'He does not take the knight. The rook pins your queen to your king: it cannot leave the file, and it will be taken.', ann: ['R:e8>e2', 'Y:e1'] },
        { san: 'Nxf7', text: 'The queen is lost, so the knight uses the move to take a pawn and step out of danger.', ann: ['G:d8>f7'] },
        { san: 'Rxe2+', text: 'The rook takes the queen.' },
        { san: 'Kxe2', text: 'And the king takes the rook. Now nothing is attacked and nobody is in check, so now you count. White has two rooks and two knights against a rook, two bishops and a knight, with five pawns against four: the exchange and a pawn ahead. That is what the first move was worth, and the engine’s count agrees: about two pawns.' },
      ],
    },
    {
      kind: 'move', title: 'A quiet move again', orient: 'b',
      fen: SCREEN,
      prompt: 'You are Black. The knight on f5 is attacked by your queen and your rook, and defended by the queen on f1 and, along the rank, by the rook on a5. Taking it now loses the exchange. Take the candidates in order, and ask what stops the capture.',
      accept: [{ san: 'Nd5', text: 'The knight steps between the rook and the knight it defended. Now the knight on f5 has one defender against two attackers. White offers the queens, and after the exchange the rook takes the knight: at the third move.', grade: 'best' }],
      wrong: [
        { san: 'Rxf5', text: 'The capture you looked at first. The rook on a5 takes back, and Black has given a rook for a knight.', tag: 'calculation', line: 'Rxf5 Rxf5' },
        { san: 'Qxf5', text: 'The queen takes, and the queen on f1 takes the queen.', tag: 'calculation', line: 'Qxf5 Qxf5 Rxf5 Rxf5' },
        { san: 'Rg6', text: 'A threat against the king, and White meets it. The knight on f5 stays where it is.', tag: 'calculation', line: 'Rg6 Qf2' },
      ],
      otherwise: 'The capture on f5 fails because of one defender. Which move takes that defender away?',
      hints: ['Count attackers and defenders of the knight on f5. Which defender is far away?', 'The rook on a5 defends along the fifth rank. A piece of yours can stand on that rank.', 'Nd5.'],
      reply: { move: 'Qg2', beats: [b('White offers the exchange of queens. You exchange, the king takes back, and the rook takes the knight.', 'Y:g2')] },
      check: 'unique', depth: 18,
    },
    {
      kind: 'choice', title: 'Where a line may stop',
      prompt: 'You are calculating a line and have reached a position, four moves from now, in which you have won a pawn. Your opponent has a check there, and after it a capture. May you stop and count?',
      options: [
        { text: 'No. A line stops only where neither side has a check, a capture or a threat that must be answered. Go on until there is none, then count', correct: true, why: 'A count taken in the middle of an exchange is a count of nothing. The lines of this lesson would have been judged wrongly one move before their end: a queen attacked and nothing won, a piece down, a queen won that was about to be lost again. Stop where the position is quiet.' },
        { text: 'Yes. Four moves is as far as anyone can see reliably', why: 'How far you can see is a fact about you, not about the position. If the line is not quiet where your sight ends, the honest result is “I do not know”, and that is a reason to choose another move or to look again, not to count.' },
        { text: 'Yes, if the pawn is safely won', why: 'Whether it is safely won is what the check and the capture will decide. That is the part of the line you have not looked at.' },
      ],
      hints: ['What would the count have been in this lesson’s lines one move before their end?'],
    },
    {
      kind: 'reason', title: 'In your own words',
      prompt: 'Explain how the quiet first move of a long line is found, and how you know when the line is finished.',
      ideas: [
        { label: 'Forcing candidates are looked at first', keywords: ['checks', 'captures', 'forcing', 'threats first', 'in order'] },
        { label: 'When one nearly works, name what stops it', keywords: ['what stops', 'why it fails', 'one reply', 'the reason', 'nearly works'] },
        { label: 'The quiet move removes that obstacle', keywords: ['removes', 'prepares', 'preparation', 'takes away', 'blocks'] },
        { label: 'At his turns, the reply you would least like', keywords: ['least like', 'annoying', 'best reply', 'strongest reply', 'best defence'] },
        { label: 'A line ends where the position is quiet', keywords: ['quiet', 'no check', 'no capture', 'nothing forcing', 'then count'] },
      ],
      model: 'I look at the forcing candidates first, checks and captures and then threats. When one of them nearly works I name the one reply that stops it, and look for a move that removes that reply: that move is usually quiet, and it is the first move of the line. At each of the opponent’s turns I look for the reply I would least like and go one move past it, and if I find no answer the first move is wrong. The line is finished only where neither side has a check, a capture or a threat left, and that is where I count.',
    },
    {
      kind: 'review', title: 'What to keep',
      principle: 'A deep line is a short line that needed one move of preparation, calculated against the reply you would least like, and counted only where it is quiet.',
      points: [
        'Candidates in order: checks, captures, threats. Then the move that makes one of them work.',
        'When a forcing move nearly works, name the single reply that stops it.',
        'At each of his turns: which reply would I least like? Go one move past it.',
        'Before a capture that seems forced, look for a check or a threat in between.',
        'If both queens are attacked, ask who takes first, and with what.',
        'Stop only where the position is quiet. Then count.',
        'No answer to the annoying reply means the first move is wrong. Finding that out in your head is a success.',
      ],
      exceptions: [
        'The positions here were chosen by a rule, and the rule makes them clean: one good move at each turn. In a game the line usually branches, and there are two replies to look at, not one.',
        'A program found these positions and the engine’s lines are shown as they are. The explanations of why each move works are the author’s reading of the lines, checked against the engine’s count at each step.',
        'Nothing here says how long this takes. A line of five half-moves with a quiet start is a decision for the critical part of your clock budget, not for half a minute.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'Deep calculation means looking at more moves.', reality: 'It means looking at fewer moves further. The order of candidates is what keeps the number small.' },
    { myth: 'A quiet winning move is found by inspiration.', reality: 'It is usually found as the preparation of a forcing move that failed for one nameable reason.' },
    { myth: 'If I am a piece down in the middle of my line, the line is bad.', reality: 'The middle of a line is not a place to count. Count where it is quiet.' },
  ],
  takeaways: [
    'Checks, captures, threats, then the preparing move.',
    'Name what stops the move that nearly works.',
    'His most annoying reply, and one move past it.',
    'Look for the move in between.',
    'Count only in a quiet position.',
  ],
  practice: { themes: ['deep'], count: 6, note: 'Six positions from new games the engine played against itself. In each, one move is clearly best, you have one right move at every turn for three moves or more, and you are not ahead in material before your third move. The opponent’s replies are the engine’s. The four positions of this lesson are in the set as well. The positions are not explained by hand: after each, you see the engine’s line, its second choice and the two scores.' },
  related: ['b3-m1-candidates', 'b4-m3-quiet', 'b4-m3-between', 'b5-m2-order'],
});

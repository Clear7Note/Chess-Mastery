import { b, defineLesson } from './_dsl';

// Karpov–Unzicker, Olympiad, Nice 1974 (the published score is in tests/fixtures/games/published.json)
const GAME = '1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.Ba4 Nf6 5.O-O Be7 6.Re1 b5 7.Bb3 d6 8.c3 O-O 9.h3 Na5 10.Bc2 c5 11.d4 Qc7 12.Nbd2 Nc6 13.d5 Nd8 14.a4 Rb8 15.axb5 axb5 16.b4 Nb7 17.Nf1 Bd7 18.Be3 Ra8 19.Qd2 Rfc8 20.Bd3 g6 21.Ng3 Bf8 22.Ra2 c4 23.Bb1 Qd8 24.Ba7 Ne8 25.Bc2 Nc7 26.Rea1 Qe7 27.Bb1 Be8 28.Ne2 Nd8 29.Nh2 Bg7 30.f4 f6 31.f5 g5 32.Bc2 Bf7 33.Ng3 Nb7 34.Bd1 h6 35.Bh5 Qe8 36.Qd1 Nd8 37.Ra3 Kf8 38.R1a2 Kg8 39.Ng4 Kf8 40.Ne3 Kg8 41.Bxf7+ Nxf7 42.Qh5 Nd8 43.Qg6 Kf8 44.Nh5';
const TOKENS = GAME.split(' ');
/** the game as a move list up to the position before the given move of the given side */
const before = (move: number, side: 'w' | 'b') => TOKENS.slice(0, 2 * (move - 1) + (side === 'b' ? 1 : 0)).join(' ');

export default defineLesson({
  id: 'b5-m1-stages', band: 5, module: 'b5-m1', order: 1,
  title: 'A plan in stages',
  summary: 'In the earlier stages a plan was one idea: a break, a target, an exchange. Against a player who defends well, one idea is not enough, because he sees it and meets it. This lesson follows one whole game, Karpov against Unzicker in 1974, in which White’s plan has three stages on two sides of the board, and the first stage is a move that looks as if it blocks his own best line. The engine’s count is given at each stage, including the places where it disagrees with Karpov.',
  objectives: [
    'Divide a plan into stages, each with one aim that can be reached',
    'Stop the opponent’s freeing exchange before starting your own play',
    'Hold the opponent’s pieces on one wing and open the game on the other',
    'Find the exchange that removes the one defender of a group of squares',
    'Finish one stage before starting the next, and do not hurry when the opponent has no play',
  ],
  concepts: ['strategy.stages', 'strategy.two-weaknesses'],
  prerequisites: ['b4-m6-transition'],
  minutes: 45, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'More room, and nothing to attack',
      fen: before(22, 'w'),
      beats: [
        b('Karpov against Unzicker, at the Olympiad in Nice in 1974. It is a closed Spanish game after 21 moves. One pair of pawns has been exchanged and every piece is still on the board.'),
        b('The pawn on d5 gives White more room. His pieces can cross from one wing to the other behind it. Black’s pieces have three ranks to share. The engine has White about a pawn better, with material level.', 'G:d5'),
        b('The a-file is the only open file, and each side has a rook on it.', 'Y:a1', 'Y:a8'),
        b('Look for something to attack. There is no weak pawn, no open king and no square to land on. This is the usual problem at this level: the position is better, and there is no single plan that turns it into anything.'),
        b('Karpov’s answer has three stages. Each one has an aim small enough to reach, and each makes the next one possible. Watch for the moment one stage ends and the next begins.'),
      ],
    },
    {
      kind: 'sequence', title: 'What Black wants',
      beats: [b('The next two moves.')],
      moves: [
        { san: 'Ra2', text: 'The rook makes room for its partner on a1.', ann: ['G:a1>a2'] },
        { san: 'c4', text: 'Black closes the queenside. The a-file is now the only open line on the whole board, and it will stay the only one for a long time.', ann: ['B:c5>c4'] },
        { san: 'Bb1' },
        { san: 'Qd8', text: 'Black is ready to exchange rooks on a2 and bring his other rook to a8. Then all four rooks come off. The side with less room wants exactly that: every pair of pieces that leaves the board gives the others more space.', ann: ['R:a8>a2', 'B:c8>a8'] },
      ],
    },
    {
      kind: 'move', title: 'Stage one: the file',
      prompt: 'Black is about to exchange the rooks on the a-file, and with fewer pieces his cramped position gets easier. Find the move that stops the exchange and keeps the file for White.',
      accept: [{ san: 'Ba7', text: 'The bishop stands in front of Black’s rook and shuts the file. Black cannot take on a2 any more, and he cannot take the bishop, because the rook guards it. Behind the bishop White can double his rooks in his own time. It looks like a move that blocks White’s own file, and it is the engine’s first choice.', grade: 'best' }],
      wrong: [
        { san: 'Rxa8', text: 'One pair of rooks has gone, and Black’s other rook holds the file as well as White’s does. The engine’s count falls from about four fifths of a pawn to about a third. This is the exchange Black was hoping for.', tag: 'wrong-exchange', line: 'Rxa8 Rxa8', soft: true },
      ],
      otherwise: 'That lets Black play …Rxa2 and …Ra8, and the rooks come off. By the engine’s count White then has half a pawn at best. Stop the exchange first.',
      hints: ['Which square on the a-file can a white piece occupy, so that the rook on a8 no longer sees a2?', 'The piece has to be guarded there, and only one white piece can reach the square.', 'The bishop on e3 goes to a7.'],
      reply: { move: 'Ne8', beats: [b('Unzicker starts to regroup. The knight is going to c7.', 'B:f6>e8')] },
      check: 'top',
    },
    {
      kind: 'sequence', title: 'Doubling behind the bishop',
      beats: [b('Two more moves complete the stage.')],
      moves: [
        { san: 'Bc2', text: 'The bishop leaves b1 so that the rook on e1 can cross.' },
        { san: 'Nc7' },
        { san: 'Rea1', text: 'Both rooks stand behind the bishop. Stage one is finished.', ann: ['G:a1', 'G:a2', 'G:a7'] },
      ],
    },
    {
      kind: 'explain', title: 'What the first stage bought',
      beats: [
        b('White now decides when the a-file opens. Whenever the bishop steps aside, two rooks are behind it. Black cannot do the same, because there is only one square behind the bishop, and his rook is on it.', 'G:a1>a7', 'R:a8'),
        b('Black’s two rooks and two knights are all on the queenside, and they have to watch that file.', 'B:a8', 'B:c8', 'B:b7', 'B:c7'),
        b('But there is still nothing on the a-file to take. If the bishop moved now, Black would exchange a pair of rooks at once. The engine has White nearly a pawn and a half better, and no way to cash it on this wing.'),
        b('So stage one was not an attack. It was a way of holding Black’s pieces in one place. Stage two is to open the game somewhere else, where those pieces are not. That is the kingside, and the pawn that opens it is the f-pawn.', 'Y:f2'),
      ],
    },
    {
      kind: 'sequence', title: 'Clearing the f-pawn’s path',
      beats: [b('The knights on f3 and g3 are in the way. Karpov moves them both.')],
      moves: [
        { san: 'Qe7' },
        { san: 'Bb1', text: 'The engine prefers Bd1 here, by nearly half a pawn: the bishop has more to do on the kingside. Karpov finds that route seven moves later.' },
        { san: 'Be8' },
        { san: 'Ne2', ann: ['G:g3>e2'] },
        { san: 'Nd8' },
        { san: 'Nh2', text: 'Both knights have stepped aside.', ann: ['G:f3>h2', 'Y:f2'] },
        { san: 'Bg7' },
      ],
    },
    {
      kind: 'move', title: 'Stage two: the second front',
      prompt: 'Black’s rooks and one of his knights are a long way from the kingside. Open the second front.',
      accept: [{ san: 'f4', text: 'The pawn attacks e5 and is ready to go on to f5. Whatever Black does, the kingside changes, and most of his pieces are on the other wing. It is the engine’s first choice.', grade: 'best' }],
      otherwise: 'The knights left f3 and g3 to free one pawn. Find its move.',
      hints: ['Which pawn were the knights standing in front of?', 'It attacks the pawn on e5.', 'f4.'],
      reply: { move: 'f6', beats: [b('Unzicker holds e5 and keeps the centre closed. The engine wanted him to take on f4 and get the square e5 for a knight, with White about a pawn better. After …f6 its count is nearly two pawns.', 'B:f7>f6')] },
      check: 'top',
    },
    {
      kind: 'move', title: 'Exchange, wait or advance',
      prompt: 'The f-pawn can take on e5, stay where it is, or go on. Which is it?',
      accept: [{ san: 'f5', text: 'The pawn takes space next to the black king and attacks g6, and the position stays closed, so Black’s pieces stay cramped. The engine has this nearly a pawn better than any other move.', grade: 'best' }],
      wrong: [
        { san: 'fxe5', text: 'This opens the f-file and the diagonals for Black as much as for White. His bishops and the knight on d8 get moves they did not have. The engine’s count drops by a pawn and a half.', tag: 'pawn-structure', line: 'fxe5 fxe5' },
      ],
      otherwise: 'That keeps a little. The engine has the right move nearly a pawn better: Black’s position is cramped, and one pawn move makes it more so.',
      hints: ['The side with more room avoids exchanges and takes more room.', 'Which pawn move attacks g6?', 'f5.'],
      reply: { move: 'g5', beats: [b('Black closes the kingside completely, and it costs him more than any move in the game so far. The engine wanted the pawn left on g6, with White nearly two pawns better. After …g5 its count is three.', 'B:g6>g5')] },
      check: 'top',
    },
    {
      kind: 'explain', title: 'What the pawn on g5 gave away',
      beats: [
        b('Black’s pawns from d6 to g5 are all on dark squares. His bishop on g7 stands behind them with nothing to do.', 'R:g7', 'B:d6', 'B:e5', 'B:f6', 'B:g5'),
        b('The square h5 can never be guarded by a black pawn again. Beyond it is g6, next to the king.', 'Y:h5', 'Y:g6'),
        b('One black piece guards those light squares: the bishop on e8. If it disappears, White’s queen and knights can walk in.', 'B:e8'),
        b('White’s own light-squared bishop is his worst piece. His pawns on d5, e4 and f5 are on its colour and it has no diagonal.', 'G:b1'),
        b('So stage three names itself: exchange White’s worst piece for Black’s most important defender. The bishop has to travel from b1 to h5 to do it.'),
      ],
    },
    {
      kind: 'choice', title: 'Which exchange?',
      prompt: 'White wants to come in on the light squares round Black’s king. Which exchange helps him most?',
      options: [
        { text: 'The light-squared bishops: the one on b1 for the one on e8.', correct: true, why: 'White gives his worst piece and takes the only guard of h5 and g6. After that exchange Black has one bishop left, and it is the one shut in behind its own pawns.' },
        { text: 'The dark-squared bishops: the one on a7 for the one on g7.', why: 'That helps Black twice. The bishop on a7 is the piece that holds the whole queenside still, and the bishop on g7 is the worst piece Black has.' },
        { text: 'A pair of rooks on the a-file.', why: 'That is what Black has wanted since move 23. Every exchange of rooks gives his pieces more room.' },
      ],
      hints: ['Which black piece guards h5?'],
    },
    {
      kind: 'sequence', title: 'The bishop sets off',
      beats: [b('The next two moves.')],
      moves: [
        { san: 'Bc2' },
        { san: 'Bf7', text: 'From f7 the bishop still covers h5 and g6.', ann: ['B:f7>h5'] },
        { san: 'Ng3', text: 'The knight comes back, now that the f-pawn has gone past.' },
        { san: 'Nb7' },
      ],
    },
    {
      kind: 'move', title: 'Stage three: the light squares',
      prompt: 'The bishop on c2 is going to h5. Find its next move.',
      accept: [{ san: 'Bd1', text: 'One more move and the bishop is on h5, offering the exchange. This is the engine’s first choice, and the route it suggested at move 27.', grade: 'best' }],
      wrong: [
        { san: 'Nh5', text: 'The knight is simply taken, because the bishop on f7 guards h5. That is the whole reason for the stage: nothing can use the light squares until that bishop has gone.', tag: 'hanging-piece', line: 'Nh5 Bxh5' },
      ],
      otherwise: 'White is far ahead by the engine’s count whatever he plays here. The stage has one aim, though: get the bishop to h5.',
      hints: ['From which square does the bishop see h5?', 'It is one step away, on the back rank.', 'Bd1.'],
      reply: { move: 'h6', beats: [b('Another pawn move, and now no black pawn guards g6 either.', 'B:h7>h6', 'Y:g6')] },
      check: 'top',
    },
    {
      kind: 'sequence', title: 'No hurry',
      beats: [b('Watch how long Karpov takes over the exchange.')],
      moves: [
        { san: 'Bh5', text: 'The bishop offers itself.', ann: ['G:d1>h5'] },
        { san: 'Qe8' },
        { san: 'Qd1', text: 'The queen lines up behind the bishop.' },
        { san: 'Nd8' },
        { san: 'Ra3' },
        { san: 'Kf8' },
        { san: 'R1a2' },
        { san: 'Kg8' },
        { san: 'Ng4' },
        { san: 'Kf8' },
        { san: 'Ne3' },
        { san: 'Kg8', text: 'Black has spent his last four moves taking his king to and fro. He has nothing else. The engine wanted him to take on h5 himself throughout, and had him more than four pawns behind by its count whatever he did. It also wanted White to go in with Bg6 at once, and rates that between half a pawn and a pawn higher than the quiet moves. Karpov put his rooks, queen and knight on better squares first, and the position was just as won afterwards.' },
      ],
    },
    {
      kind: 'sequence', title: 'The exchange, and the queen comes in',
      beats: [b('Now the exchange.')],
      moves: [
        { san: 'Bxf7+', ann: ['G:h5>f7'] },
        { san: 'Nxf7' },
        { san: 'Qh5', text: 'The queen stands on the square no black pawn can cover.', ann: ['G:d1>h5'] },
        { san: 'Nd8', text: 'Black’s queen now offers an exchange.', ann: ['B:e8>h5'] },
      ],
    },
    {
      kind: 'move', title: 'Where does the queen go?',
      prompt: 'Black offers to exchange queens. Take, go back, or go forward?',
      accept: [
        { san: 'Qg6', text: 'The queen steps into the hole next to the king. If Black exchanges there, a white pawn arrives on g6 and the knights get f5 and h5. If he does not, the knight comes to h5. The engine’s first choice.', grade: 'best' },
        { san: 'Qxe8+', text: 'The engine rates this almost as highly as the game move, and for an instructive reason. With the queens off, the rook goes to a5 and takes the pawn on b5. The a-file, closed since move 24, opens at the moment Black’s pieces are busy on the other wing. Karpov went forward with the queen instead.', grade: 'good' },
      ],
      otherwise: 'White is still winning by the engine’s count. But the queen has been offered an exchange and a square. Choose one of them.',
      hints: ['Which square next to Black’s king is guarded by no pawn and no bishop?', 'If Black takes the queen there, what comes to g6, and which squares does that free for the knights?', 'Qg6.'],
      reply: { move: 'Kf8', beats: [b('The king steps up to guard the bishop on g7.', 'B:g8>f8')] },
      check: 'top',
    },
    {
      kind: 'sequence', title: 'The last move',
      beats: [b('One more move ended the game.')],
      moves: [
        { san: 'Nh5', text: 'Black resigned. The bishop on g7 is attacked twice and guarded once, the pawn on f6 is attacked as well, and the other knight is coming to g4. The engine has White more than six pawns ahead. Count the material: it is still level.', ann: ['G:g3>h5', 'R:g7', 'R:f6'] },
      ],
    },
    {
      kind: 'explain', title: 'Three stages, and a file that was never used',
      fen: before(45, 'w'),
      beats: [
        b('Go through the stages again. One: the a-file, moves 22 to 26. Two: the f-pawn, moves 27 to 31. Three: the light-squared bishops and the squares h5 and g6, moves 32 to 44.'),
        b('Each stage had an aim White could reach whatever Black did. None of them won anything by itself.'),
        b('Now look at the a-file in the final position. White’s rooks never moved up it. The bishop is still on a7. Black’s two rooks and a knight are still next to it, and none of them can reach the king in time.', 'G:a7', 'B:a8', 'B:c8', 'B:c7'),
        b('That is what the first stage was for. A file, a weak pawn or a strong square does not have to be used to be worth having. It is enough that the opponent has to keep pieces there.'),
        b('The engine’s count tells the same story from the other side. White’s advantage stayed near a pawn through the first two stages. It went up when Black, with nothing to do, made pawn moves next to his own king: …f6 and then …g5.'),
      ],
    },
    {
      kind: 'reason', title: 'In your own words',
      fen: before(24, 'w'),
      prompt: 'This is the position before White’s 24th move again. Explain why Karpov put his bishop on a7 instead of exchanging rooks, and what the move had to do with a game that was decided on the kingside.',
      ideas: [
        { label: 'Exchanges help the side with less room', keywords: ['exchange', 'cramped', 'less room', 'less space', 'trade', 'swap'] },
        { label: 'The bishop shuts the file, and White can open it when he likes', keywords: ['block', 'shut', 'close', 'open it', 'when he', 'decides'] },
        { label: 'The rooks double behind the bishop', keywords: ['double', 'behind', 'both rooks', 'two rooks'] },
        { label: 'Black’s pieces are held on the queenside', keywords: ['tied', 'held', 'watch', 'queenside', 'cannot leave', 'stuck'] },
        { label: 'So the second front is opened where they are not', keywords: ['kingside', 'second front', 'other wing', 'f4', 'f-pawn', 'other side'] },
      ],
      model: 'Black had less room, so he wanted to exchange the rooks on the only open file. The bishop on a7 shut the file in front of his rook and stopped that. White could double his rooks behind the bishop and open the file whenever he chose, so Black’s rooks and knights had to stay on the queenside and watch it. That left Black short of pieces on the kingside, where White opened a second front with the f-pawn and then came in on the light squares.',
    },
    {
      kind: 'review', title: 'What to keep',
      principle: 'A better position with nothing to attack needs a plan in stages. Each stage has one aim that can be reached, and each makes the next one possible.',
      points: [
        'Before your own play, stop the exchange or the break that would free the opponent.',
        'An open file, a square or a target is worth having even if it is never used, as long as the opponent must keep pieces near it.',
        'Open the second front on the wing those pieces cannot reach.',
        'Look for the one defender of a group of squares, and exchange it, with your worst piece if you can.',
        'When the opponent has no play, finish each stage before starting the next.',
      ],
      exceptions: [
        'A plan in stages needs an opponent without counterplay. If he has a break or an attack of his own, the stages have to be counted against his moves, and the first stage is to stop them.',
        'The engine went its own way twice in this game, at move 27 and from move 36 to move 40, and was never worse off than Karpov. A plan is one good way through a position, not the only one.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'An open file is for doubling the rooks and going in.', reality: 'Here the rooks were doubled and never went in. The file held three black pieces on the queenside for twenty moves while the game was decided on the other wing.' },
    { myth: 'A move that blocks your own file must be wrong.', reality: '24.Ba7 blocked the a-file and was the engine’s first choice. What mattered was that Black could no longer exchange rooks, and that White alone could open the file again.' },
    { myth: 'When the plan is clear, carry it out as fast as possible.', reality: 'Karpov spent six moves between putting the bishop on h5 and taking with it. Black could do nothing with the time, and White’s pieces all stood better afterwards.' },
  ],
  takeaways: [
    'Stop the freeing exchange first.',
    'Hold his pieces on one wing.',
    'Open the other wing.',
    'Exchange the one defender.',
    'One stage at a time.',
  ],
  practice: { themes: ['master-stages'], count: 6, note: 'Positions from three published games won by a plan in stages: this one, Fischer against Spassky (1972, game 6) and Capablanca against Tartakower (1924). In each position the engine rates the move played as its best or as good as its best, and at most three moves are that good. The positions are not explained by hand: after your answer you see the engine’s line and its best other move.' },
  related: ['b3-m2-two-weaknesses', 'b4-m1-plan', 'b4-m4-restricted'],
});

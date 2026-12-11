import { b, defineLesson } from './_dsl';

// Sämisch–Nimzowitsch, Copenhagen 1923 (the published score is in tests/fixtures/games/published.json)
const GAME = '1.d4 Nf6 2.c4 e6 3.Nf3 b6 4.g3 Bb7 5.Bg2 Be7 6.Nc3 O-O 7.O-O d5 8.Ne5 c6 9.cxd5 cxd5 10.Bf4 a6 11.Rc1 b5 12.Qb3 Nc6 13.Nxc6 Bxc6 14.h3 Qd7 15.Kh2 Nh5 16.Bd2 f5 17.Qd1 b4 18.Nb1 Bb5 19.Rg1 Bd6 20.e4 fxe4 21.Qxh5 Rxf2 22.Qg5 Raf8 23.Kh1 R8f5 24.Qe3 Bd3 25.Rce1 h6';
const TOKENS = GAME.split(' ');
/** the game as a move list up to the position before the given move of the given side */
const before = (move: number, side: 'w' | 'b') => TOKENS.slice(0, 2 * (move - 1) + (side === 'b' ? 1 : 0)).join(' ');

export default defineLesson({
  id: 'b5-m1-domination', band: 5, module: 'b5-m1', order: 4,
  title: 'Domination',
  summary: 'A piece is dominated when it has moves and none of them is safe. A whole position can be dominated in the same way. This lesson follows the best known example, Sämisch against Nimzowitsch in 1923, from a level middlegame to a final position in which White is a piece ahead, has almost every piece still on the board, and cannot move one of them without losing something. The method is always the same: take squares away first, and material second or not at all. The engine’s verdict on the famous last move is given too.',
  objectives: [
    'Tell a piece that is badly placed from a piece that is dominated: count its safe moves',
    'Take squares from a piece with a pawn move before attacking anything',
    'Judge a sacrifice by the moves it takes from the opponent, not by the material',
    'Keep the opponent’s pieces shut in rather than winning them back',
    'Recognise the moment when a waiting move is the strongest move',
  ],
  concepts: ['strategy.domination', 'sacrifice.restricted'],
  prerequisites: ['b5-m1-initiative'],
  minutes: 40, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'A level position',
      fen: before(15, 'b'), orient: 'b',
      beats: [
        b('Sämisch against Nimzowitsch, Copenhagen 1923. You are Black. Material is level, the pawns are symmetrical apart from Black’s extra space on the queenside, and two moves ago the engine had the game dead level.'),
        b('White has just spent two moves on h3 and Kh2. Neither does any harm. Neither does anything else, and the engine now has Black nearly a pawn better.', 'R:h3', 'R:h2'),
        b('Nothing in this position can be attacked and won. What Nimzowitsch sees instead is that several white pieces have very few squares. The bishop on f4 can be driven off. The knight on c3 has a pawn coming towards it.', 'Y:f4', 'Y:c3'),
        b('A piece is dominated when every square it can go to is guarded, so that it has moves and no safe ones. Watch how many white pieces end up like that, and notice that no white piece is captured for a long time.'),
      ],
    },
    {
      kind: 'move', title: 'The first square', orient: 'b',
      prompt: 'Start with the bishop on f4. Find the move that drives it off its diagonal.',
      accept: [{ san: 'Nh5', text: 'The knight attacks the bishop, and the bishop has to leave the diagonal towards b8 or be exchanged. A knight on the edge looks wrong, and here it is the engine’s first choice. It will stand on h5 for five moves and White will get into trouble trying to trap it.', grade: 'best' }],
      otherwise: 'The engine prefers a move that gains time on the bishop on f4. Which black piece can attack it?',
      hints: ['Which black piece can attack f4 in one move?', 'It goes to the edge of the board.', 'Nh5.'],
      reply: { move: 'Bd2', beats: [b('The bishop goes back. It now stands on the one square its own knight might have needed.', 'R:d2')] },
      check: 'top',
    },
    {
      kind: 'sequence', title: 'The knight on c3', orient: 'b',
      beats: [b('The next two moves.')],
      moves: [
        { san: 'f5', text: 'Black takes e4 from White’s pieces. The engine would have pushed the b-pawn first and thinks this gives White a move he did not have to get. White does not use it.', ann: ['B:f7>f5', 'Y:e4'] },
        { san: 'Qd1', text: 'The queen goes back. If the e-pawn moves, it will be looking at the knight on h5.', ann: ['G:d1>h5'] },
        { san: 'b4', text: 'The engine’s first choice. The knight is attacked and has to choose a square.', ann: ['B:b5>b4', 'R:c3'] },
        { san: 'Nb1', text: 'The only square that does not lose something. Taking on d5 costs a piece.' },
        { san: 'Bb5', text: 'The bishop looks down the diagonal at e2.', ann: ['B:c6>b5'] },
      ],
    },
    {
      kind: 'squares', title: 'Count its safe moves', orient: 'b',
      prompt: 'One white piece now has no safe move at all. Tap it.',
      what: 'pieces', answer: ['b1'],
      right: 'The knight on b1. It can go to a3 or c3, and the pawn on b4 takes it on either. Its third square, d2, has its own bishop on it. This knight never moves again.',
      wrongText: 'Go through White’s knight, bishops and rooks one at a time. Which of them has no square to go to that is both empty and unguarded?',
      revealAnn: ['R:b1', 'B:b4>a3', 'B:b4>c3', 'R:d2'],
      hints: ['Look at the queenside.', 'Which squares can a knight on b1 reach, and what guards them?', 'The knight on b1.'],
    },
    {
      kind: 'sequence', title: 'White tries to break out', orient: 'b',
      beats: [b('One move each, and then White’s attempt.')],
      moves: [
        { san: 'Rg1' },
        { san: 'Bd6', text: 'The bishop pins the pawn on g3 against the king.', ann: ['B:d6>h2', 'R:g3'] },
        { san: 'e4', text: 'Sämisch tries to open the game and win the knight on h5, which the queen now attacks through the e2 square. The engine has this move losing two pawns’ worth at once. It preferred to sit still with Bf3.', ann: ['G:e2>e4', 'G:d1>h5'] },
      ],
    },
    {
      kind: 'move', title: 'The knight is attacked', orient: 'b',
      prompt: 'The knight on h5 is attacked by the queen and the pawn on e4 attacks two pawns. Save the knight, or do something else?',
      accept: [{ san: 'fxe4', text: 'Black lets the knight go. For it he gets two pawns, the f-file, and a rook on f2 next move. More than that, he gets a white position with nothing left to do: the pawn on e4 shuts in the bishop on g2 and the queen will have no way back. The engine has this as its first choice, with Black more than two and a half pawns ahead after giving a piece.', grade: 'best' }],
      wrong: [
        { san: 'Nf6', text: 'The natural retreat loses a piece anyway: the pawn goes on to e5 and forks the bishop and the knight. The engine has White four pawns ahead.', tag: 'tactical-oversight', line: 'Nf6 e5' },
        { san: 'g6', text: 'This guards the knight and gives White what he wanted. The pawn goes to e5, the game closes, and the white pieces have squares again. The engine has White slightly better.', tag: 'passive-play', line: 'g6 e5 Be7' },
      ],
      otherwise: 'That either loses the knight for nothing or lets White play e5. Look at what Black gets on the f-file if he ignores the knight.',
      hints: ['If the knight goes back to f6, where does the white e-pawn go?', 'Which file opens if Black takes the pawn?', 'fxe4.'],
      reply: { move: 'Qxh5', beats: [b('White has won the knight.')] },
      check: 'top',
    },
    {
      kind: 'move', title: 'The second rank', orient: 'b',
      prompt: 'The f-file is open. Where does the rook go?',
      accept: [{ san: 'Rxf2', text: 'The rook lands on the second rank, pins the bishop on g2 against the king and attacks the bishop on d2. White is a knight for two pawns ahead and the engine has him nearly three pawns behind.', grade: 'best' }],
      otherwise: 'The f-file was opened for a reason. One square on it holds a white pawn.',
      hints: ['Which white pawn is on the f-file?', 'What does a rook on f2 pin?', 'Rxf2.'],
      reply: { move: 'Qg5', beats: [b('The queen stays near her king. The engine preferred Kh1 and says this costs another pawn’s worth.')] },
      check: 'top',
    },
    {
      kind: 'sequence', title: 'Shutting the doors', orient: 'b',
      beats: [b('Black does not hurry to win anything back. Watch what each move takes away.')],
      moves: [
        { san: 'Raf8', text: 'The second rook. The f-file belongs to Black from f8 to f2.', ann: ['B:a8>f8'] },
        { san: 'Kh1' },
        { san: 'R8f5', text: 'The rook drives the queen from g5 and can swing to h5 or f3.', ann: ['B:f8>f5', 'R:g5'] },
        { san: 'Qe3' },
        { san: 'Bd3', text: 'The bishop takes e2 and f1 from White’s pieces.', ann: ['B:b5>d3', 'R:e2', 'R:f1'] },
        { san: 'Rce1', text: 'White guards e2 so that a rook cannot land there and trap the queen.' },
      ],
    },
    {
      kind: 'explain', title: 'Before Black’s last move', orient: 'b',
      beats: [
        b('Count the material. White has a knight for two pawns: he is a point ahead. Now count safe moves, piece by piece.'),
        b('The knight on b1 has none. The bishop on d2 has one retreat, c1, and there it cuts the rook off from the knight, which is taken.', 'R:b1', 'R:d2'),
        b('The bishop on g2 can go to f1 or f3 and is taken on either. The rook on g1 has one square, f1, where it is taken too.', 'R:g2', 'R:g1'),
        b('The rook on e1 guards e2. If it leaves, a black rook goes to e2 and the queen is trapped in the middle of the board.', 'R:e1', 'Y:e2'),
        b('The queen in the middle of the board has no safe square either. That leaves the king and the pawns. Nimzowitsch could put a rook on f3 at once, which wins the queen for two rooks. He found something he liked better.', 'B:f5>f3'),
      ],
    },
    {
      kind: 'sequence', title: 'The last move', orient: 'b',
      beats: [b('One move, and White resigned.')],
      moves: [
        { san: 'h6', text: 'A pawn move on the edge of the board. It threatens nothing. It takes g5 from the queen, and it passes the move to White.', ann: ['B:h7>h6', 'R:g5'] },
      ],
    },
    {
      kind: 'choice', title: 'Find a move for White', orient: 'b',
      prompt: 'White is to move, a knight for two pawns ahead. Which of these is true?',
      options: [
        { text: 'Every move with a piece loses material at once, and the pawn moves run out in two or three turns.', correct: true, why: 'King to h2 or pawn to g4 allows …R5f3, and the queen is lost. If the rook leaves e1, a black rook goes to e2 and traps the queen. Bishop to c1 loses the knight on b1. The rook on g1 can only go to f1, where it is taken. White has a few moves with his a-pawn and h-pawn, and then one of these has to be played. The engine has him about six pawns behind whatever he chooses.' },
        { text: 'White can give the piece back with Bxb4 and reach a level game.', why: 'The engine has that at six and a half pawns behind. After the exchange on b4 the knight comes out to c3, and a black rook goes to f3 all the same.' },
        { text: 'White can exchange queens with Qxf2 and hold the ending.', why: 'That gives the queen for a rook. The engine has White more than eight pawns behind.' },
      ],
      hints: ['Try each white piece in turn. What happens when it moves?'],
    },
    {
      kind: 'explain', title: 'Is it really zugzwang?', orient: 'b',
      beats: [
        b('This is known as the Immortal Zugzwang Game. Zugzwang means that the side to move would be all right if he could pass, and is lost because he cannot.'),
        b('The engine’s answer is: not quite. Give Black the move here instead of White, and it still has Black six pawns ahead, because …R5f3 is a threat in any case. So White is not lost only because he has to move.'),
        b('What the name gets right is more useful than the definition. White has six pieces besides his king, and none of them can move safely. Black had time for a pawn move on the edge of the board, and a piece down it was as good as anything else. By the engine’s count two other quiet moves were slightly better still.'),
        b('That is the mark of a dominated position. The side that dominates has spare moves and the other side has none.'),
      ],
    },
    {
      kind: 'explain', title: 'How it was built', orient: 'b',
      fen: before(19, 'w'),
      beats: [
        b('Go back to move 18. No white piece had been taken, and the game was already decided in outline.'),
        b('…Nh5 sent the bishop to d2, the knight’s only free square. …b4 sent the knight to b1. Those two moves together shut two pieces in for the rest of the game.', 'R:b1', 'R:d2'),
        b('…f5 took e4, and when White tried to take it back with a pawn, Black gave a knight to keep it. The pawn on e4 then shut the bishop on g2 in as well.', 'Y:e4', 'R:g2'),
        b('Each of these was a move that took squares away. None won material, and one gave some up. Material was counted only at the end, when the queen had no squares left either.'),
      ],
    },
    {
      kind: 'reason', title: 'In your own words', orient: 'b',
      fen: before(20, 'b'),
      prompt: 'This is the position before Black’s 20th move. Explain why giving the knight on h5 for two pawns was better than saving it.',
      ideas: [
        { label: 'The retreat loses a piece to the pawn fork on e5', keywords: ['fork', 'e5', 'loses a piece', 'retreat'] },
        { label: 'Black gets the f-file and a rook on f2', keywords: ['f-file', 'f2', 'second rank', 'seventh', 'rook'] },
        { label: 'The pawn on e4 shuts in the bishop on g2', keywords: ['e4', 'g2', 'bishop', 'shut', 'blocked'] },
        { label: 'White’s queenside pieces cannot get out', keywords: ['b1', 'knight', 'd2', 'cannot move', 'no moves', 'stuck', 'shut in'] },
        { label: 'So the extra piece does not take part', keywords: ['extra piece', 'does not', 'useless', 'not playing', 'no use', 'out of play'] },
      ],
      model: 'The knight could not go back safely, because after …Nf6 the pawn goes to e5 and forks it with the bishop. By taking on e4 instead Black opened the f-file and put a rook on f2, and the pawn on e4 shut in the bishop on g2. White’s knight on b1 and bishop on d2 were already shut in. So White was a piece ahead in a position where three or four of his pieces could not move, and the extra piece was of no use to him.',
    },
    {
      kind: 'review', title: 'What to keep',
      principle: 'Count safe moves before you count material. A piece with no safe move is not worth its points, and a position full of such pieces can be lost with extra material on the board.',
      points: [
        'To see whether a piece is dominated, go through every square it can reach and ask what guards it.',
        'Pawn moves dominate best: a pawn takes two squares from a knight for good.',
        'Drive a piece on to the square that another of his pieces needed.',
        'When the opponent’s pieces are shut in, keep them shut in. Winning one of them back lets the others out.',
        'When he has no safe move and you have no immediate win, make a useful waiting move and give him the turn.',
      ],
      exceptions: [
        'Domination has to be complete to be worth material. A knight for two pawns against pieces that are only badly placed is just a knight for two pawns. Here the engine agreed with the sacrifice because White had no way at all to free himself.',
        'White helped. The engine has him about a pawn worse from move 15 to move 19, which is a bad position and not a lost one. It was the attempt to break out with 20.e4 that lost the game.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'A knight on the rim is always badly placed.', reality: '15…Nh5 was the engine’s first choice. The knight drove a bishop on to a square White’s own knight needed, and White lost the game trying to win it.' },
    { myth: 'A piece ahead is a won game.', reality: 'In the final position White is a knight for two pawns ahead, and the engine has him about six pawns behind. Four of his pieces have no safe move.' },
    { myth: 'A waiting move means you have run out of ideas.', reality: 'The last move of this game was a pawn to h6 that threatened nothing. Black could afford it because every white move made White’s position worse.' },
  ],
  takeaways: [
    'Count safe moves, then material.',
    'Take squares with pawns.',
    'Shut pieces in and keep them in.',
    'Give a piece to keep a bind, if the bind is complete.',
    'No safe moves for him: wait.',
  ],
  practice: { themes: ['master-domination'], count: 6, note: 'Positions from three published games won by taking the opponent’s moves away: this one, Winter against Capablanca (1919) and Karpov against Kasparov (1985, game 16). The set is small: nine positions, one of them from this lesson’s own game. In each position the engine rates the move played as its best or as good as its best, and at most three moves are that good. The positions are not explained by hand: after your answer you see the engine’s line and its best other move.' },
  related: ['b4-m4-restricted', 'b5-m1-restraint', 'b4-m6-fortress'],
});

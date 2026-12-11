import { b, defineLesson } from './_dsl';

// Flohr–Botvinnik, match, game 6, Leningrad 1933 (the published score is in tests/fixtures/games/published.json)
const GAME = '1.d4 Nf6 2.c4 e6 3.Nc3 Bb4 4.Qc2 c5 5.dxc5 Na6 6.a3 Bxc3+ 7.Qxc3 Nxc5 8.f3 d6 9.e4 e5 10.Be3 Qc7 11.Ne2 Be6 12.Qc2 O-O 13.Nc3 Rfc8 14.Be2 a6 15.Rc1 Ncd7 16.Qd2 Qb8 17.Nd5 Bxd5 18.cxd5 Rxc1+ 19.Qxc1 Qd8 20.O-O Rc8 21.Qd2 Qc7 22.Rc1 Qxc1+ 23.Qxc1 Rxc1+ 24.Bxc1 Kf8 25.Kf2 Ke7 26.Be3 Kd8 27.Ke1 Kc7 28.Kd2 Nc5 29.b4 Ncd7 30.g3 Nb6 31.Kc2 Nbd7 32.a4 Nb6 33.a5 Nbd7 34.Bc1 Kd8 35.Bb2 Ne8 36.Kd2 Nc7 37.Ke3 Ke7 38.Bf1 Nb5 39.h4 Nc7 40.Bh3 Ne8 41.f4 f6 42.Bf5 g6 43.Bh3 h6 44.Bc1 Ng7 45.fxe5 dxe5 46.Kf3 h5 47.Be3 Kd6 48.Bh6 Ne8 49.g4 hxg4+ 50.Bxg4 Nc7 51.Be3 Nb5 52.Ke2 Nc7 53.Kd3 f5 54.exf5 gxf5 55.Bxf5 Nxd5 56.Bd2 N7f6 57.Kc4 Kc6 58.Bg6 b5+ 59.Kd3 Ne7 60.Be4+ Ned5 61.Bg5 Nh5 62.Bf3 Ng3 63.Bd2 Kd6 64.Bg4 Nf6 65.Bc8 Kc6 66.Be1 e4+ 67.Kd4 Ngh5 68.Bf5 Kd6 69.Bd2';
const TOKENS = GAME.split(' ');
/** the game as a move list up to the position before the given move of the given side */
const before = (move: number, side: 'w' | 'b') => TOKENS.slice(0, 2 * (move - 1) + (side === 'b' ? 1 : 0)).join(' ');

export default defineLesson({
  id: 'b4-m6-bishop-pair', band: 4, module: 'b4-m6', order: 2,
  title: 'The two bishops in the endgame',
  summary: 'Two bishops against two knights, with pawns on both wings, is the best known small advantage in chess. This lesson follows the game that every textbook uses for it, Flohr against Botvinnik in 1933, from the exchange of queens to the end, with the engine’s count at each stage. The method has four parts: the king comes first, the knights lose their squares, the position is opened, and the bishops attack on the wing the knights have left. The engine’s count also says something the textbooks often leave out.',
  objectives: [
    'Say what two bishops need: open lines, pawns on both wings, and time',
    'Take squares away from the knights with pawn moves before opening the position',
    'Open the position with a pawn break when everything else is ready',
    'Keep the pair: see why exchanging a bishop for a knight gives the advantage up',
    'Attack on the wing the knights have just left, where pawns were fixed long before',
  ],
  concepts: ['endgame.bishop-pair', 'endgame.knight-bishop'],
  prerequisites: ['b4-m6-rook'],
  minutes: 45, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'Two bishops against two knights',
      fen: before(25, 'w'),
      beats: [
        b('Flohr against Botvinnik, the sixth game of their match in 1933. The queens and rooks have just been exchanged. White has two bishops and Black has two knights, and each side has six pawns.', 'G:c1', 'G:e2', 'B:d7', 'B:f6'),
        b('Nothing is attacked. The pawns are nearly the same on both sides. The engine has White about four fifths of a pawn better, and that is for the bishops alone.'),
        b('Knights need squares in the middle of the board that no pawn can drive them from. Look for one here: there is none. Bishops need open lines, and something to attack on both sides of the board, because a bishop crosses the board in one move and a knight needs three or four.'),
        b('The lines are not open yet, and Flohr is in no hurry to open them. Watch what he does first.'),
      ],
    },
    {
      kind: 'sequence', title: 'The king, and the first square',
      beats: [b('The next five moves.')],
      moves: [
        { san: 'Kf2' }, { san: 'Ke7', text: 'Both kings walk to the centre, as in every ending.' },
        { san: 'Be3' }, { san: 'Kd8' },
        { san: 'Ke1' }, { san: 'Kc7' },
        { san: 'Kd2' }, { san: 'Nc5', text: 'The knight takes the one good square it has.', ann: ['B:d7>c5'] },
        { san: 'b4', text: 'And a pawn takes it away. This is the first half of the method: a knight’s square is taken by a pawn, and it does not come back.', ann: ['G:b2>b4', 'R:c5'] },
        { san: 'Ncd7' },
      ],
    },
    {
      kind: 'sequence', title: 'Space on the queenside',
      fen: before(32, 'w'),
      beats: [b('Two moves later the knights have tried b6. Flohr takes that square as well.')],
      moves: [
        { san: 'a4' }, { san: 'Nb6' },
        { san: 'a5', text: 'The pawn drives the knight back and stays. It takes b6 from the knights for the rest of the game, and it fixes the black pawns on a6 and b7. Remember those two pawns. Nothing attacks them now, and they will decide the game thirty moves from here.', ann: ['G:a4>a5', 'R:b6', 'Y:a6', 'Y:b7'] },
        { san: 'Nbd7' },
      ],
    },
    {
      kind: 'explain', title: 'Sixteen moves, and the count has not moved',
      fen: before(41, 'w'),
      beats: [
        b('This is the position after Black’s 40th move. Flohr has spent sixteen moves on his king, his queenside pawns and the placing of his bishops. The engine’s count was four fifths of a pawn when he started, and it is four fifths of a pawn now.'),
        b('That is worth knowing, because this ending is usually shown as a forced win. By the engine’s count it is not one. White is better and Black can hold.'),
        b('What has changed is how hard holding is. Black’s knights have gone from d7 and f6 to d7 and e8. He has no pawn break and no square to aim at. All he can do is wait, and every one of his waiting moves has to be right. White risks nothing and can choose his moment.'),
        b('The moment has come. Everything is in place for the second half of the method.'),
      ],
    },
    {
      kind: 'move', title: 'Open the position',
      prompt: 'White’s king and bishops are as well placed as they can be. Bishops need open lines. Find the move that begins to open them.',
      accept: [{ san: 'f4', text: 'The break. If Black takes, the long diagonal opens for the bishop on b2. If he supports the pawn, as he did, the tension stays and White chooses when to exchange. This is the engine’s first choice too.', grade: 'best' }],
      wrong: [
        { san: 'Bxd7', text: 'This gives the advantage away in one move. A bishop for a knight leaves bishop against knight with level pawns, and the engine’s count drops from about a pawn to nearly nothing. The pair was the advantage.', tag: 'wrong-exchange', line: 'Bxd7 Kxd7' },
      ],
      otherwise: 'That keeps what White has, and the engine does not object. It does not open anything. Look for a pawn break.',
      hints: ['Which pawn move attacks the pawn on e5?', 'The bishop on b2 is looking at e5 from behind its own pawns.', 'f4.'],
      reply: { move: 'f6', beats: [b('Botvinnik holds the pawn on e5. The engine agrees with him.', 'B:f7>f6')] },
      check: 'top',
    },
    {
      kind: 'sequence', title: 'Each pawn move is a new target',
      beats: [b('The bishop now goes looking for pawn moves.')],
      moves: [
        { san: 'Bf5', text: 'The bishop attacks h7.', ann: ['R:f5>h7'] },
        { san: 'g6', text: 'The pawn steps out of the attack. The pawn on f6 has lost the pawn that guarded it.', ann: ['Y:f6'] },
        { san: 'Bh3' },
        { san: 'h6', text: 'The engine does not like this one: it puts White at a pawn and a half. Another pawn has stepped onto a square where a bishop can attack it.', ann: ['Y:h6', 'Y:g6'] },
        { san: 'Bc1', text: 'And the other bishop turns round to face it. Its own king and pawn are in the way for now.', ann: ['R:c1>h6'] },
        { san: 'Ng7' },
        { san: 'fxe5', text: 'Flohr exchanges. Black has three ways to take back.', ann: ['G:f4>e5'] },
      ],
    },
    {
      kind: 'move', title: 'Botvinnik’s choice', orient: 'b',
      prompt: 'You are Black. Three pieces can take on e5. Two of the recaptures lose a pawn at once. Find the one that does not.',
      accept: [{ san: 'dxe5', text: 'The pawn. The knights stay where they guard things, and the engine has White a pawn and a half better, which is no worse than before. Botvinnik played this.', grade: 'best' }],
      wrong: [
        { san: 'Nxe5', text: 'A knight in the centre at last, and it has left the pawn on b7. The bishop comes to c8, and the pawn that was fixed on move 33 falls.', tag: 'missed-threat', line: 'Nxe5 Bc8' },
        { san: 'fxe5', text: 'The pawn has left f6, so nothing guards g5 and h6 any more. White’s king steps off the diagonal of the bishop on c1, and the pawn on h6 is lost. Advancing it does not help, because the bishop then checks on g5.', tag: 'missed-threat', line: 'fxe5 Kf3 Ne8 Bxh6' },
      ],
      otherwise: 'Take back on e5. Before you choose the piece, look at what each one stops guarding.',
      hints: ['Which black pawn has been fixed on a light square since move 33?', 'The knight on d7 stands between the bishop on h3 and the square c8.', 'dxe5.'],
      check: 'unique',
    },
    {
      kind: 'sequence', title: 'The kingside is opened again',
      beats: [b('Five more moves.')],
      moves: [
        { san: 'Kf3', text: 'The king steps off the bishop’s diagonal, and the pawn on h6 is attacked.', ann: ['R:c1>h6'] },
        { san: 'h5', text: 'The only move, by the engine’s count. The pawn is safe here because the pawn on f6 keeps the bishop out of g5.' },
        { san: 'Be3' }, { san: 'Kd6' },
        { san: 'Bh6', text: 'The bishop attacks the knight, which has one square to go to.', ann: ['R:h6>g7'] },
        { san: 'Ne8' },
        { san: 'g4', text: 'The second break.', ann: ['G:g3>g4'] },
        { san: 'hxg4+' },
        { san: 'Bxg4', text: 'White has an h-pawn with no black pawn in front of it, and only the pawn on g6 can still stop it. Black has weaknesses to watch on the kingside now, on the opposite side of the board from the pawns on a6 and b7.', ann: ['G:h4', 'Y:g6', 'Y:a6', 'Y:b7'] },
      ],
    },
    {
      kind: 'sequence', title: 'Botvinnik breaks out',
      fen: before(53, 'w'),
      beats: [b('Three moves later. Black is tired of waiting, and he opens the position himself.')],
      moves: [
        { san: 'Kd3' },
        { san: 'f5', text: 'A pawn offered to free the knights. The engine thinks it is the best try.', ann: ['B:f6>f5'] },
        { san: 'exf5' }, { san: 'gxf5' },
        { san: 'Bxf5', text: 'The h-pawn is passed now.', ann: ['G:h4'] },
        { san: 'Nxd5', text: 'Black has his pawn back and a knight in the centre. And the board is open, with three pawns each on two wings and a passed h-pawn. That is the ending two bishops want, and the engine’s count has gone to about two and a half pawns.', ann: ['B:c7>d5'] },
      ],
    },
    {
      kind: 'move', title: 'Keep the pair',
      fen: before(62, 'w'),
      prompt: 'Six moves later, after Black’s 61st move. Black has pushed his pawn to b5, and the knight on d5 is pinned to his king. A bishop can take that knight with check. Another bishop move attacks the other knight and keeps both bishops. Which do you play?',
      accept: [{ san: 'Bf3', text: 'The bishop attacks the knight on h5 and keeps the knight on d5 pinned. Both bishops stay on, and the engine has White nearly three pawns better. Flohr played this.', grade: 'best' }],
      wrong: [
        { san: 'Bxd5+', text: 'The engine’s count goes from nearly three pawns to nothing. With one bishop left, Black’s king and knight hold everything. The win was in the pair.', tag: 'wrong-exchange', line: 'Bxd5+ Kxd5' },
      ],
      otherwise: 'That keeps both bishops, and the engine rates another move higher. Look for the bishop move that attacks a knight.',
      hints: ['Do not exchange a bishop.', 'The knight on h5 is on the edge. Which bishop can attack it?', 'Bf3.'],
      reply: { move: 'Ng3', beats: [b('The knight goes forward into White’s half of the board, where it has very few squares.', 'B:h5>g3')] },
      check: 'top',
    },
    {
      kind: 'move', title: 'The other wing',
      fen: before(65, 'w'),
      prompt: 'After Black’s 64th move. Both black knights are on the kingside, watching the h-pawn and the centre. Find White’s move.',
      accept: [{ san: 'Bc8', text: 'One move, and the bishop is on the other side of the board attacking the pawn on a6. It has stood there since move 33, when the pawn on a5 fixed it. No knight can get back in time. The engine has White more than four pawns better.', grade: 'best' }],
      wrong: [
        { san: 'Bf3', text: 'The bishop steps onto a square where a pawn forks it and the king: the pawn checks on e4, and the bishop is lost.', tag: 'tactical-oversight', line: 'Bf3 e4+ Bxe4 Nfxe4' },
        { san: 'Bd1', text: 'A safe retreat that attacks nothing. The pawn checks on e4, the black king comes forward, and the engine has White not much more than a pawn better, where the right move keeps more than four.', tag: 'passive-play', line: 'Bd1 e4+ Kc2 Ke6' },
      ],
      otherwise: 'The knights are both on the kingside. What have they left behind?',
      hints: ['Which black pawns were fixed on light squares at move 33?', 'A bishop on g4 can reach the other wing in one move.', 'Bc8.'],
      check: 'top',
    },
    {
      kind: 'sequence', title: 'The end',
      beats: [b('The last five moves of the game.')],
      moves: [
        { san: 'Kc6', text: 'The king comes across, and it does not guard the pawn from here. Nothing can.' },
        { san: 'Be1', text: 'The engine would take on a6 at once. Flohr improves his other bishop first, and the engine still has him about three pawns better.' },
        { san: 'e4+' },
        { san: 'Kd4', text: 'The white king walks in.' },
        { san: 'Ngh5' },
        { san: 'Bf5' }, { san: 'Kd6' },
        { san: 'Bd2', text: 'Botvinnik resigned here. The pawn on e4 is lost whatever he plays, the pawn on a6 will follow, and the engine has White about five pawns better.', ann: ['R:e4', 'R:a6'] },
      ],
    },
    {
      kind: 'explain', title: 'What the engine says about this ending',
      fen: before(25, 'w'),
      beats: [
        b('Go back to where the ending began. By the engine’s count White’s advantage was about the same at move 24 and at move 40. It grew to a pawn and a half after Black’s 43rd move, to about two and a half pawns once the position was opened at move 53, and to more than four after his 64th.'),
        b('So the engine does not call this a won ending. It calls it an ending in which White can try for as long as he likes without risk and Black has to find the right move every time. Botvinnik, one of the best defenders of his day, did not manage it.'),
        b('The engine also thinks Flohr missed quicker ways more than once in the last fifteen moves. That takes nothing away from the method, which is what you are here for.'),
        b('**King first. Take the knights’ squares with pawns. Fix pawns on both wings. Open the position. Keep the pair. Switch wings.**'),
      ],
    },
    {
      kind: 'reason', title: 'In your own words',
      fen: before(65, 'w'),
      prompt: 'Explain how White’s 33rd move, the pawn to a5, and his 65th move, the bishop to c8, belong together, and why two knights could not defend against the second.',
      ideas: [
        { label: 'The pawn on a5 fixed the pawns on a6 and b7 on light squares', keywords: ['a5', 'fixed', 'a6', 'b7', 'light'] },
        { label: 'The passed h-pawn drew the knights to the kingside', keywords: ['h-pawn', 'passed', 'kingside', 'knights', 'drawn away'] },
        { label: 'A bishop crosses the board in one move and a knight needs several', keywords: ['one move', 'slow', 'three', 'four', 'cross'] },
        { label: 'Two wings: the knights cannot be on both', keywords: ['both wings', 'two wings', 'two places', 'second front'] },
      ],
      model: 'The pawn on a5 fixed Black’s pawns on a6 and b7, on light squares, thirty moves before anything attacked them. Later White opened the kingside and made a passed h-pawn, and the knights had to go there to watch it. Then the bishop went from g4 to c8 in one move and attacked a6. A knight needs three or four moves to cross the board, so the knights could guard the kingside or the queenside and not both. Two bishops with pawns on both wings win by being in two places at once.',
    },
    {
      kind: 'review', title: 'What to keep',
      principle: 'Two bishops need open lines, targets on both wings, and time. Take the knights’ squares first, open the position second, and keep the pair.',
      points: [
        'The king goes to the centre before anything else.',
        'A pawn that takes a square from a knight takes it for good.',
        'Fix enemy pawns on both wings early, on the colour of one of your bishops.',
        'Open the position with a pawn break when the pieces are ready, and not before.',
        'Do not exchange a bishop for a knight unless you get something for it.',
        'Attack on the wing the knights have just left.',
      ],
      exceptions: [
        'By the engine’s count this ending was better for White and not won. The pair gives lasting pressure, and the defender can hold with exact play.',
        'In a blocked position with pawns on one wing only, two knights can be as good as two bishops, or better. The method begins with a position that can be opened.',
        'Exchanging one bishop is right when it wins a pawn or leads to an ending you have checked. In the practice positions the engine does it once the material is won.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'Two bishops against two knights in an open ending is a forced win.', reality: 'The engine had Flohr’s ending at four fifths of a pawn for sixteen moves. It was won because the defence had to be exact for forty moves, and it was not.' },
    { myth: 'With the two bishops you should open the position at once.', reality: 'Flohr spent sixteen moves on his king and his queenside pawns first. The break came when the knights had no squares and the pawns on a6 and b7 were fixed.' },
    { myth: 'A bishop for a knight is always an even exchange.', reality: 'Twice in this game the exchange would have cost White nearly all of his advantage, by the engine’s count: at move 41, and at move 62 with check.' },
  ],
  takeaways: [
    'King first.',
    'Pawns take the knights’ squares.',
    'Fix pawns on both wings.',
    'Then open the position.',
    'Keep the pair. Switch wings.',
  ],
  practice: { themes: ['endgame-drill:bishop-pair'], count: 2, note: 'Two positions from the end of the game, against the engine: the move where the bishop changed wings, and the position two moves before Botvinnik resigned. Earlier positions are not used, because by the engine’s count they are better for White and not yet won.' },
  related: ['b3-m5-knight-bishop', 'b4-m1-lasting'],
});

import { b, defineLesson } from './_dsl';

// Positions with a rook against a bishop or a knight and no pawns. The corner positions are the ones in the endgame
// books; the others were found by a search of random positions (scripts/authoring/minerm.ts). All were checked with
// the engine at depth 26 (not with a tablebase).
const WRONG_CORNER = '6k1/8/6K1/2b5/8/8/8/1R6 w - - 0 1';
const RIGHT_CORNER = '7k/8/6K1/8/2b5/8/8/1R6 w - - 0 1';
const RIGHT_CORNER_THREAT = '6bk/8/6K1/8/8/8/1R6/8 b - - 0 1';
const LEAVE = 'k1b5/8/8/K7/8/8/8/7R b - - 0 1';
const KNIGHT_EDGE = '6k1/7n/6K1/2R5/8/8/8/8 b - - 0 1';
const KNIGHT_CORNER = '5k1n/8/7K/8/4R3/8/8/8 b - - 0 1';
const KNIGHT_CORNER_WIN = 'nk6/4K3/8/4R3/8/8/8/8 w - - 0 1';
const KNIGHT_APART = '8/8/8/8/4R3/6k1/8/3n2K1 w - - 0 1';
const OWN = '8/8/8/5K1k/8/6R1/5n2/8 b - - 0 1';

export default defineLesson({
  id: 'b5-m3-rook-minor', band: 5, module: 'b5-m3', order: 3,
  title: 'Rook against bishop, rook against knight',
  summary: 'A rook is worth two points more than a bishop or a knight, and with no pawns on the board those two points are usually not enough to win. Usually: each of these endings has a short list of positions that lose, and the defender walks into them by himself. With a bishop, the list is one corner out of two. With a knight, it is the corner and the knight that has left its king. This lesson is that list, from both sides. The verdicts are the engine’s at depth 26.',
  objectives: [
    'Name the safe corners for a bishop of either colour, and say why the other two lose',
    'Hold the safe corner against the one threat it contains',
    'Leave the wrong corner while there is still time',
    'Keep a knight beside its king on the edge, and get it out of a corner with check',
    'Win a knight that has left its king, with an attack that it cannot answer from any square',
  ],
  concepts: ['endgame.rook-v-minor', 'endgame.rook-v-pawn'],
  prerequisites: ['b5-m3-rook-pawn'],
  minutes: 40, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'Two points that do not win',
      fen: WRONG_CORNER,
      beats: [
        b('You reach these endings in two ways. A pawn promotes to a knight to avoid mate, as in the last lesson. Or the last pawns are exchanged in an ending where one side was the exchange ahead. Either way there is a rook against one minor piece, and nothing else.'),
        b('In general it is a draw. A king and rook cannot drive the other king to the edge and mate it while a minor piece is there to help, and the engine rates such positions as level unless something particular is wrong.'),
        b('The exceptions are few, and they are all on the edge of the board. You need them from both sides: to avoid them with the piece, and to steer for them with the rook.'),
      ],
    },
    {
      kind: 'sequence', title: 'The bishop in the wrong corner',
      fen: WRONG_CORNER,
      beats: [b('Black has a bishop on the dark squares, and his king has gone to the corner whose corner square, h8, is dark too. Watch what the rook does.', 'Y:h8', 'B:c5')],
      moves: [
        { san: 'Rb8+', text: 'A check on the back rank.' },
        { san: 'Bf8', text: 'The bishop has to come between. Now it is pinned.', ann: ['R:b8>g8'] },
        { san: 'Ra8', text: 'A waiting move. The rook stays on the eighth rank and passes the move to Black.', ann: ['G:b8>a8'] },
        { san: 'Kh8', text: 'The only legal move: the bishop cannot move, and h7, g7 and f7 are covered by the white king.' },
        { san: 'Rxf8#', text: 'Mate. The king had a square to step to, and that was what lost: it used the square and left the bishop.' },
      ],
    },
    {
      kind: 'sequence', title: 'The same thing in the right corner',
      fen: RIGHT_CORNER,
      beats: [b('Everything is the same, except that the bishop is on the light squares and the king is already on h8. The corner square is dark, the bishop light.', 'Y:h8', 'B:c4')],
      moves: [
        { san: 'Rb8+', text: 'The same check.' },
        { san: 'Bg8', text: 'The bishop comes between again, on g8 this time, next to its king. It is pinned, and the king has no square at all: g7 and h7 are covered. A waiting move by the rook along the eighth rank would now be stalemate. The engine rates the position exactly level.', ann: ['R:g7', 'R:h7'] },
      ],
    },
    {
      kind: 'explain', title: 'Which corner is which',
      fen: RIGHT_CORNER,
      beats: [
        b('That is the whole difference. In the safe corner the bishop blocks the check on the square next to the king, and the king is left with no move, so that White can never pass. In the wrong corner the bishop blocks on the far side of the king, and the king is left with exactly one move, which loses the bishop.'),
        b('The safe corners are the two whose corner square the bishop cannot stand on. For a light-squared bishop they are h8 and a1, which are dark. For a dark-squared bishop they are a8 and h1.', 'G:h8', 'G:a1'),
        b('So the defender heads for a corner of the other colour from his bishop, and the attacker tries to drive him towards one of the same colour.'),
      ],
    },
    {
      kind: 'move', title: 'The one threat in the safe corner', orient: 'b',
      fen: RIGHT_CORNER_THREAT,
      prompt: 'You are Black, in the safe corner. White has put the rook on b2 and threatens a check on the h-file: the bishop would have to block on h7, and it would be taken. Black to play.',
      accept: [
        { san: 'Bd5', text: 'The bishop steps off g8, to a safe square on the long diagonal. Now the king has g8 for the check on the h-file, and if the rook checks on b8 the bishop goes back to g8. The engine rates this level.', grade: 'best' },
        { san: 'Bc4', text: 'The bishop steps off g8. The king has g8 for the check on the h-file, and if the rook checks on b8 the bishop goes back. Level.', grade: 'best' },
        { san: 'Be6', text: 'The bishop steps off g8. The king has g8 for the check on the h-file, and if the rook checks on the eighth rank the bishop goes back. Level.', grade: 'best' },
        { san: 'Bh7+', text: 'A check that also frees g8 for the king. It holds, by the engine’s count, and it is harder to play afterwards than a quiet bishop move down the long diagonal.', grade: 'good' },
      ],
      wrong: [
        { san: 'Bf7+', text: 'The bishop gives itself up for nothing. The king takes it, and the rook mates on the h-file.', tag: 'hanging-piece', line: 'Bf7+ Kxf7 Kh7 Rh2#' },
        { san: 'Bb3', text: 'This is a square the rook attacks. It takes the bishop and mates on the back rank.', tag: 'hanging-piece', line: 'Bb3 Rxb3 Kg8 Rb8#' },
      ],
      otherwise: 'The threat is a check on h2. Give the king the square g8 without losing the bishop.',
      hints: ['After a check on h2 the king has nowhere to go while the bishop stands on g8.', 'The bishop has to leave g8, and it has to be safe where it lands.', 'Bd5, or any safe square on that diagonal.'],
      check: 'top', depth: 20,
    },
    {
      kind: 'move', title: 'Leave while you can', orient: 'b',
      fen: LEAVE,
      prompt: 'You are Black with a light-squared bishop, and your king is on a8, a light corner square. The white king is one step from b6. Black to play: one move draws.',
      accept: [{ san: 'Kb7', text: 'Out of the corner at once, towards the middle of the board. The white king cannot get in front of it, and the engine rates the position level. From here the king is free to head for a dark corner if it is driven to the edge again.', grade: 'best' }],
      wrong: [
        { san: 'Ka7', text: 'The king stays on the edge beside the wrong corner. The rook checks on the seventh rank, the bishop has to block on b7, and the white king comes to b6. The engine gives mate in thirteen.', tag: 'endgame-technique', line: 'Ka7 Rh7+ Bb7 Re7 Kb8 Kb6' },
        { san: 'Bb7', text: 'The bishop shuts its own king into the corner. The rook checks on the back rank, and the white king arrives on b6.', tag: 'endgame-technique', line: 'Bb7 Rh8+ Ka7 Rh7 Kb8 Kb6' },
      ],
      otherwise: 'This is the wrong corner for your bishop. Do not defend it. Leave it.',
      hints: ['What colour is your bishop, and what colour is a8?', 'The white king needs one more move to shut you in. You have that move.', 'Kb7.'],
      check: 'unique', depth: 22,
    },
    {
      kind: 'explain', title: 'The knight stays with its king', orient: 'b',
      fen: KNIGHT_EDGE,
      beats: [
        b('A knight has no corners of its own colour. It has a different rule: it is safe next to its king and in danger everywhere else.'),
        b('Beside the king it guards the squares the rook wants to check on, and the king guards it. Away from the king it can be attacked by a rook from a distance, and a knight attacked by a rook on an open board often has no safe square to go to: every square it can reach is on a line the rook can reach first.'),
        b('The edge makes this worse, because a knight on the edge has only four moves, and in the corner two. Here the black king is on g8 and the knight on h7, with the white king opposite.', 'R:h7'),
      ],
    },
    {
      kind: 'move', title: 'The set-up on the edge', orient: 'b',
      fen: KNIGHT_EDGE,
      prompt: 'You are Black. The rook threatens a check on c8. Black to play: one move draws, and three natural moves lose.',
      accept: [{ san: 'Nf8+', text: 'The knight comes to f8 with check, beside its king, and it closes the back rank to the rook. King on g8 and knight on f8 is the set-up to remember on the edge: the engine rates it level.', grade: 'best' }],
      wrong: [
        { san: 'Kf8', text: 'The king walks away from the knight, and the rook takes the seventh rank. The knight on h7 has two squares, f6 and g5, and the white king covers both. It is lost.', tag: 'endgame-technique', line: 'Kf8 Rc7 Ng5 Kxg5' },
        { san: 'Kh8', text: 'Into the corner, and the back rank is open. The knight can block the check for one move.', tag: 'missed-threat', line: 'Kh8 Rc8+ Nf8+ Rxf8#' },
        { san: 'Nf6', text: 'The knight leaves the back rank unguarded, and it is mate in two.', tag: 'missed-threat', line: 'Nf6 Rc8+ Ne8 Rxe8#' },
      ],
      otherwise: 'The check on c8 has to be met, and the knight has to end up next to the king.',
      hints: ['Which square does the rook check from, and which square would block that check?', 'The knight can go there with check.', 'Nf8+.'],
      check: 'unique', depth: 22,
    },
    {
      kind: 'move', title: 'Out of the corner', orient: 'b',
      fen: KNIGHT_CORNER,
      prompt: 'You are Black, and your knight is in the corner. It has two moves. Black to play and draw.',
      accept: [{ san: 'Nf7+', text: 'Out with check, and next move the knight goes on to d6, away from the edge. The check is what makes it work: White has to spend his move on the king. Level, by the engine’s count.', grade: 'best' }],
      wrong: [
        { san: 'Kf7', text: 'The king stands on the knight’s way out. The rook checks, the king has to step off again, and by the engine’s count the knight comes out a move too late: White wins.', tag: 'endgame-technique', line: 'Kf7 Rf4+ Kg8 Rd4' },
        { san: 'Kg8', text: 'Next to the knight, on the back rank. The rook checks there and takes the knight.', tag: 'missed-threat', line: 'Kg8 Re8+ Kf7 Rxh8' },
        { san: 'Ng6', text: 'The other square, and the king takes the knight.', tag: 'hanging-piece', line: 'Ng6 Kxg6' },
      ],
      otherwise: 'A knight in the corner gets out now or not at all. One of its two moves is a check.',
      hints: ['The knight has two squares. Look at what the white king attacks.', 'A check gains the move you need.', 'Nf7+.'],
      check: 'unique', depth: 22,
    },
    {
      kind: 'move', title: 'The corner, with the rook',
      fen: KNIGHT_CORNER_WIN,
      prompt: 'Now you have the rook. The black knight is in the corner with its king beside it. It has two squares, b6 and c7. White to play and win.',
      accept: [{ san: 'Kd6', text: 'The king takes c7 away. The knight has only b6 left, and there the rook pins it against its king from b5. The engine has White winning: the knight is lost within a few moves.', grade: 'best' }],
      wrong: [
        { san: 'Kd7', text: 'This covers c7 as well, but on d7 the king is a move further from c6, and the knight could come to b6 with check. The black king steps out to b7, the knight follows to b6, and the two stand together. The engine rates it level.', tag: 'endgame-technique', line: 'Kd7 Kb7 Kd6 Nb6' },
        { san: 'Rb5+', text: 'A check drives the king out of the corner, which is where you wanted it to stay.', tag: 'endgame-technique', line: 'Rb5+ Kc7' },
      ],
      otherwise: 'The knight has two squares. Take one away with the king, and keep the black king where it is.',
      hints: ['Which of the knight’s two squares can your king cover?', 'There are two king moves that cover it. From one of them the king is nearer to c6 and cannot be checked from b6.', 'Kd6.'],
      check: 'unique', depth: 22,
    },
    {
      kind: 'move', title: 'A knight that has left its king',
      fen: KNIGHT_APART,
      prompt: 'The black knight is on d1, a long way from its king. White to play and win it.',
      accept: [{ san: 'Re1', text: 'The rook attacks the knight, and each of its four squares has an answer. On e3 it is taken with check. On c3 or f2 a check on e3 wins it. On b2 the rook attacks it again from b1, and whichever square it tries next, the rook reaches the third or fourth rank with a pin or a check that wins it.', grade: 'best' }],
      wrong: [
        { san: 'Rd4', text: 'This attacks the knight too, from a square that gives it time. It comes back to e3, next to its king, and the position is level.', tag: 'endgame-technique', line: 'Rd4 Ne3' },
        { san: 'Kf1', text: 'The king comes closer and attacks nothing. Black’s king steps to f3 and the knight has all the time it needs.', tag: 'endgame-technique', line: 'Kf1 Kf3' },
      ],
      otherwise: 'Attack the knight from a square that also takes its best squares away.',
      hints: ['The knight wants to come back towards its king by way of e3.', 'One rook move attacks the knight and guards e3.', 'Re1.'],
      check: 'unique', depth: 22,
    },
    {
      kind: 'sequence', title: 'Every square has an answer',
      beats: [b('Watch the longest of the four defences.')],
      moves: [
        { san: 'Nb2', text: 'The only square where the knight is not lost in one move.' },
        { san: 'Rb1', text: 'The rook attacks it again.', ann: ['R:b1>b2'] },
        { san: 'Na4', text: 'On d3 the rook would pin it from b3. On c4 a check on b3 and then the rook on b4 would pin it. So it goes to the edge.' },
        { san: 'Rb3+', text: 'A check first.', ann: ['G:b1>b3'] },
        { san: 'Kf4' },
        { san: 'Rb4+', text: 'The rook checks the king and attacks the knight along the same rank. The knight is taken next move.', ann: ['R:b4>a4', 'R:b4>f4'] },
      ],
    },
    {
      kind: 'choice', title: 'Before you exchange the last pawn',
      prompt: 'You are the exchange down in an ending with one pawn each, and you can exchange the pawns. You have a dark-squared bishop. What do you check before you do it?',
      options: [
        { text: 'Whether my king can reach a8 or h1, or at least stay off the edge', correct: true, why: 'A dark-squared bishop is safe in the light corners, a8 and h1, and in the middle of the board. If your king is being driven towards h8 or a1, the exchange leads to the one position that loses.' },
        { text: 'Whether my bishop can attack the rook', why: 'It cannot matter for long. The rook moves away, and the question of the corner is still there.' },
        { text: 'Nothing: rook against bishop is a draw', why: 'It is a draw from most positions and a loss from a few, and the few are easy to walk into. The corner has to be checked first.' },
      ],
      hints: ['Which two corner squares can a dark-squared bishop never stand on?'],
    },
    {
      kind: 'move', title: 'On your own', orient: 'b',
      fen: OWN,
      prompt: 'You are Black. Black to play and draw.',
      accept: [{ san: 'Kh4', text: 'The king attacks the rook and stays within reach of the knight. The rook has to move, and the knight comes to h3 beside the king. Level, by the engine’s count.', grade: 'best' }],
      wrong: [
        { san: 'Kh6', text: 'The king steps away from the knight. The rook attacks it from f3, and it is chased across the board with no king to come back to. The engine has White winning.', tag: 'endgame-technique', line: 'Kh6 Rf3 Nd1 Rd3 Nb2 Rd4' },
        { san: 'Ne4', text: 'The knight moves and the king is mated on the edge.', tag: 'missed-threat', line: 'Ne4 Rh3#' },
      ],
      otherwise: 'Your king and knight are two squares apart. Bring them together, with a move that also gains time.',
      hints: ['The knight guards h3, where the rook would give mate. So the knight cannot move.', 'A king move can attack something and stay near the knight.', 'Kh4.'],
      check: 'unique', depth: 22, bare: true,
    },
    {
      kind: 'reason', title: 'In your own words',
      fen: RIGHT_CORNER,
      prompt: 'Explain why a light-squared bishop holds the corner h8 and loses the corner a8 against a rook, when the white king stands a knight’s move from the corner.',
      ideas: [
        { label: 'In the safe corner the bishop blocks the check next to the king', keywords: ['g8', 'next to the king', 'blocks', 'between', 'interpose'] },
        { label: 'The king then has no move, so a waiting move is stalemate', keywords: ['stalemate', 'no move', 'no square', 'cannot pass', 'waiting'] },
        { label: 'In the wrong corner the king has one move, and it loses the bishop', keywords: ['one move', 'only move', 'pinned', 'loses the bishop', 'leaves the bishop', 'mate'] },
        { label: 'The safe corner is the one whose corner square the bishop cannot stand on', keywords: ['other colour', 'opposite colour', 'dark', 'cannot stand', 'different colour'] },
      ],
      model: 'When the rook checks along the back rank, the bishop has to block. In the corner h8, which is dark, a light-squared bishop blocks on g8, next to its king. The king then has no move at all, so White cannot make a waiting move without giving stalemate, and he cannot win the pinned bishop. In the corner a8, which is light, the king stands on b8 and the bishop blocks on the other side of it. The king has one move, into the corner, and after a waiting move it has to make it, leaving the bishop to be taken with mate. So the safe corners are the two whose corner square the bishop cannot stand on.',
    },
    {
      kind: 'review', title: 'What to keep',
      principle: 'Rook against a minor piece without pawns is a draw from most positions and a loss from a few on the edge. With a bishop the question is which corner. With a knight it is how far the knight is from its king.',
      points: [
        'Bishop: the safe corners are the two of the other colour from the bishop. Light-squared bishop, h8 and a1. Dark-squared bishop, a8 and h1.',
        'In the safe corner the bishop blocks next to the king and the king has no move. Watch for one threat: a check on the file of the corner while the bishop still stands beside the king.',
        'In the wrong corner, leave before the enemy king is a knight’s move away.',
        'Knight: beside the king. On the edge, king on g8 and knight on f8, or the same on any other side.',
        'A knight in the corner gets out with check, or it does not get out.',
        'With the rook against a knight that has left its king: attack it from the square that also guards its way back.',
      ],
      exceptions: [
        'These verdicts are the engine’s at depth 26, and the corner rule for the bishop is the one in the endgame books. Nothing here was checked with a tablebase.',
        'Rook against knight has losing positions on the edge even when the knight stands beside its king. They are rare and they take many exact moves to win, and they are outside this lesson.',
        'With pawns on the board everything changes: a rook usually beats a minor piece when there are pawns on both wings. This lesson is about the moment when the last pawn has gone, or is about to.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'With a bishop against a rook, any corner will do.', reality: 'Two corners draw and two lose. The safe ones are the corners whose corner square the bishop cannot stand on.' },
    { myth: 'In the safe corner there is nothing left to think about.', reality: 'There is one threat: a check on the file of the corner while the bishop is still on the square next to the king. The bishop has to step away in time.' },
    { myth: 'A knight is safest far from the rook.', reality: 'It is safest next to its own king. A knight alone on an open board can be attacked from a distance on every square it can reach.' },
  ],
  takeaways: [
    'Bishop: the corner of the other colour.',
    'Safe corner: bishop next to the king, and watch the file.',
    'Wrong corner: leave at once.',
    'Knight: beside the king, never in the corner.',
    'A knight leaves the corner with check.',
    'Attack a lone knight from the square that guards its way home.',
  ],
  practice: { themes: ['endgame-drill:rook-v-minor'], count: 6, note: 'Six positions against the engine. In four you have the piece and must hold: the safe corner with a bishop, the wrong corner that has to be left, a knight on the edge, and a knight two squares from its king. In two you have the rook and must win a knight, one in the corner and one that has left its king.' },
  related: ['b5-m3-rook-pawn', 'b4-m6-fortress'],
});

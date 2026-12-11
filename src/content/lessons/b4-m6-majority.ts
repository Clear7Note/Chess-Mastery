import { b, defineLesson } from './_dsl';

// constructed positions, checked with the engine
const TWO_ONE = '8/1p6/p3k1p1/8/P4PP1/4K3/8/8 w - - 0 1';
const TWO_ONE_B = '8/1p6/p3k1p1/8/P4PP1/4K3/8/8 b - - 0 1';
const CRIPPLED = '8/1pp2ppp/p1p1k3/8/4P3/4K3/PPP2PPP/8 w - - 0 1';
// Marshall–Capablanca, match, New York 1909 (the published score is in tests/fixtures/games/published.json)
const GAME = '1.d4 d5 2.c4 e6 3.Nc3 c5 4.cxd5 exd5 5.Nf3 Nc6 6.g3 Be6 7.Bg2 Be7 8.O-O Nf6 9.Bg5 Ne4 10.Bxe7 Qxe7 11.Ne5 Nxd4 12.Nxe4 dxe4 13.e3 Nf3+ 14.Nxf3 exf3 15.Qxf3 O-O 16.Rfc1 Rab8 17.Qe4 Qc7 18.Rc3 b5 19.a3 c4 20.Bf3 Rfd8 21.Rd1 Rxd1+ 22.Bxd1 Rd8 23.Bf3 g6 24.Qc6 Qe5 25.Qe4 Qxe4 26.Bxe4 Rd1+ 27.Kg2 a5 28.Rc2 b4 29.axb4 axb4 30.Bf3 Rb1 31.Be2 b3 32.Rd2 Rc1 33.Bd1 c3 34.bxc3 b2 35.Rxb2 Rxd1 36.Rc2';
const TOKENS = GAME.split(' ');
/** the game as a move list up to the position before the given move of the given side */
const before = (move: number, side: 'w' | 'b') => TOKENS.slice(0, 2 * (move - 1) + (side === 'b' ? 1 : 0)).join(' ');

export default defineLesson({
  id: 'b4-m6-majority', band: 4, module: 'b4-m6', order: 4,
  title: 'Majorities in the endgame',
  summary: 'You know that a pawn majority makes a passed pawn. In an ending the questions are sharper: can the smaller number stop it, is every majority worth the same, and what does a majority look like when pieces are still on the board? This lesson has three parts. One pawn that holds two. The doubled pawn that turns four against three into nothing. And a whole game, Marshall against Capablanca in 1909, in which three pawns against two on the queenside win a piece.',
  objectives: [
    'Hold a majority back with fewer pawns: one pawn that holds two',
    'With the majority, move the pawn that has no enemy pawn in front of it first',
    'See why a majority with a doubled pawn may not be a majority at all',
    'Value a majority by its distance from the kings',
    'Advance a majority with pieces on the board: exchange, then push, and let the pawns win material',
  ],
  concepts: ['endgame.majorities', 'strategy.majorities'],
  prerequisites: ['b4-m6-knight'],
  minutes: 45, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'Two majorities',
      fen: TWO_ONE,
      beats: [
        b('A constructed pawn ending with level material. Count each wing by itself.'),
        b('On the kingside White has two pawns against one.', 'G:f4', 'G:g4', 'R:g6'),
        b('On the queenside Black has two pawns against one.', 'R:a6', 'R:b7', 'G:a4'),
        b('Each side can make a passed pawn, and the kings are in the middle. It looks like a race. With the right first move it is not a race at all, and that is true whichever side moves first.'),
      ],
    },
    {
      kind: 'move', title: 'One pawn holds two',
      prompt: 'White to move. One move stops Black’s majority from ever making a passed pawn. Find it.',
      accept: [{ san: 'a5', text: 'Now look at Black’s two pawns. If the b-pawn moves one square, the a-pawn takes it. If it moves two, the a-pawn takes it in passing. The a-pawn cannot move at all. One white pawn holds both, and Black is in effect a pawn down.', grade: 'best' }],
      wrong: [
        { san: 'f5+', text: 'White’s majority goes first, with the king behind it, and it only exchanges itself. Black takes twice and is a pawn ahead. White’s king is just in time to reach the queenside and hold the draw, and the win is gone.', tag: 'endgame-technique', line: 'f5+ gxf5 gxf5+ Kxf5 Kd4' },
        { san: 'Kd4', text: 'A natural king move, and it gives Black the move he needs: the b-pawn goes to b6 or b5, the majority is free, and the engine gives the position as level.', tag: 'endgame-technique', line: 'Kd4 b6' },
      ],
      otherwise: 'That lets Black move his b-pawn, and then his majority works. Stop it first.',
      hints: ['Which black pawn has no white pawn in front of it?', 'Stop the b-pawn from advancing safely, without touching it.', 'a5.'],
      check: 'unique',
    },
    {
      kind: 'sequence', title: 'The other majority does the rest',
      beats: [b('Black’s queenside pawns cannot move without being lost. So he has no spare moves, and his king has to give way every time.')],
      moves: [
        { san: 'Kd6' }, { san: 'Kd4', text: 'The king goes in front of its pawns.' },
        { san: 'Ke6' }, { san: 'Ke4' },
        { san: 'Ke7' }, { san: 'Ke5', text: 'The king leads and the two pawns follow. This is two pawns against one with the king in front, which you already know how to win. The engine’s count is more than ten pawns.', ann: ['G:e5', 'G:f4', 'G:g4'] },
      ],
    },
    {
      kind: 'move', title: 'The same position, Black to move', orient: 'b',
      fen: TWO_ONE_B,
      prompt: 'Now it is Black’s move in the starting position. You are Black. Find a move that saves the majority.',
      accept: [
        { san: 'b5', text: 'The pawn with no enemy in front of it goes first. If White takes, Black takes back and the pawns are level on that wing. If he does not, Black takes on a4 and has a passed pawn of his own. The engine gives the position as level.', grade: 'best' },
        { san: 'b6', text: 'One square is enough. The pawn on a4 can no longer hold both, because a5 is now met by the b-pawn stepping past or taking. The engine gives the position as level.', grade: 'best' },
      ],
      wrong: [
        { san: 'a5', text: 'The wrong pawn. Now the pawn on a4 holds both of yours without moving: the b-pawn can never get past b5 safely, and the a-pawn is blocked. This loses.', tag: 'pawn-structure', line: 'a5 Kd4 Kd6 Kc4' },
        { san: 'Kd6', text: 'A king move gives White the time to play his pawn to a5, and then one pawn holds two.', tag: 'endgame-technique', line: 'Kd6 a5' },
      ],
      otherwise: 'That gives White time for the pawn to a5. Free the majority first.',
      hints: ['Which of your queenside pawns has no white pawn in front of it?', 'That pawn goes first.', 'b5 or b6.'],
      check: 'top',
    },
    {
      kind: 'explain', title: 'The rule for both sides',
      beats: [
        b('**With the majority, the pawn with no enemy pawn in front of it goes first.** You met this in the middlegame chapter on majorities. In an ending it can be the whole game.'),
        b('**Against the majority, put your pawn opposite the one that must not lead.** A pawn on a5 against pawns on a6 and b7, or on h5 against pawns on h6 and g7, holds two.'),
        b('The move that mattered here was a pawn move on the wing where the player was outnumbered. That is the place most players look last.'),
      ],
    },
    {
      kind: 'explain', title: 'Four against three, and no passed pawn',
      fen: CRIPPLED,
      beats: [
        b('A constructed pawn ending with level material again. It is the pawn structure of the Exchange Variation of the Spanish, with every piece gone.'),
        b('On the kingside White has four pawns against three, and nothing is wrong with them. They will make a passed pawn.', 'G:e4', 'G:f2', 'G:g2', 'G:h2'),
        b('On the queenside Black has four pawns against three. Two of his are on the same file. Against careful play they cannot make a passed pawn without help, because the doubled pawn has no file of its own to pass on.', 'R:c7', 'R:c6', 'Y:a6', 'Y:b7'),
        b('So White plays this ending with a majority and Black plays it without one. Most endgame books give it as won for White. The engine, searching twenty-four moves deep, has White a pawn and a half better with level material. That is a large advantage and it is not proof of a win.'),
        b('This is why exchanging pieces helps White in that opening and hurts Black, and why a doubled pawn that looks harmless in the middlegame is counted again when the queens come off.'),
      ],
    },
    {
      kind: 'choice', title: 'Which majority?',
      prompt: 'In this position each side has four pawns against three on one wing. Why is White’s majority worth more?',
      options: [
        { text: 'Because it is on the kingside.', why: 'The wing does not decide it here. Put Black’s pawns on a7, b7 and c7 with a fourth on the d-file, and his majority would be worth as much as White’s.' },
        { text: 'Because White’s four pawns stand on four files and Black’s four stand on three.', correct: true, why: 'A majority makes a passed pawn on the file where it has a pawn and the other side has none. White has the e-file. Black’s extra pawn stands behind another one, so he has no such file.' },
        { text: 'Because White’s pawns are further advanced.', why: 'Only the pawn on e4 has moved far. The difference is the doubled pawn.' },
      ],
      hints: ['Count the files, not the pawns.'],
    },
    {
      kind: 'explain', title: 'A majority with pieces on the board', orient: 'b',
      fen: before(16, 'w'),
      beats: [
        b('Marshall against Capablanca, from their match in New York in 1909, after Black’s 15th move. You are looking from Black’s side.'),
        b('Count the wings. On the queenside Black has three pawns against two.', 'G:a7', 'G:b7', 'G:c5', 'R:a2', 'R:b2'),
        b('On the kingside White has four against three.', 'Y:e3', 'Y:f2', 'Y:g3', 'Y:h2'),
        b('Both kings are on the kingside. So Black’s majority is far from the kings: he can advance it without exposing his own king, and the passed pawn it makes will be far from the white king. White’s majority stands in front of his own king, and every step it takes uncovers him.'),
        b('The engine gives this position as level. What follows is how the game was lost from a level position, and how the majority was used.'),
      ],
    },
    {
      kind: 'sequence', title: 'The majority sets off', orient: 'b',
      beats: [b('The next four moves.')],
      moves: [
        { san: 'Rfc1' }, { san: 'Rab8', text: 'The rook stands behind the pawn that is going to advance.', ann: ['B:b8>b5'] },
        { san: 'Qe4' }, { san: 'Qc7' },
        { san: 'Rc3' }, { san: 'b5', text: 'The pawn next to the one with no enemy in front of it. The c-pawn is the one that will pass, and it needs this pawn beside it.', ann: ['G:b7>b5'] },
        { san: 'a3', text: 'A pawn move on the wing where White is outnumbered. The engine prefers the pawn to b3 and gives Black about half a pawn more after this.' },
        { san: 'c4', text: 'The majority has taken a step, and White’s two pawns are fixed where the next advance, the pawn to b4, will reach them.', ann: ['G:c5>c4', 'R:a3', 'R:b2'] },
      ],
    },
    {
      kind: 'sequence', title: 'Exchange, and the majority grows', orient: 'b',
      beats: [b('Capablanca now takes the open file and offers exchanges. Each piece that comes off leaves less to hold the pawns back.')],
      moves: [
        { san: 'Bf3' }, { san: 'Rfd8', text: 'The only open file.', ann: ['G:d8'] },
        { san: 'Rd1' }, { san: 'Rxd1+' },
        { san: 'Bxd1' }, { san: 'Rd8', text: 'One pair of rooks is gone and Black has the file again.' },
        { san: 'Bf3' }, { san: 'g6', text: 'A square for the king, so that no check on the back rank disturbs him later.' },
        { san: 'Qc6', text: 'The engine marks this as the move that costs White most: it has Black a pawn more to the good than a move earlier.' },
        { san: 'Qe5' },
        { san: 'Qe4' }, { san: 'Qxe4' },
        { san: 'Bxe4' }, { san: 'Rd1+', text: 'The queens are gone. The rook goes behind White’s queenside pawns.' },
        { san: 'Kg2', text: 'Material is level and it is an ending. The engine has Black more than three pawns better.' },
      ],
    },
    {
      kind: 'move', title: 'Bring up the last pawn', orient: 'b',
      prompt: 'You are Black. The majority is on b5 and c4, and one pawn has not moved yet. Find Capablanca’s move.',
      accept: [{ san: 'a5', text: 'The third pawn comes up beside the others so that the b-pawn can advance. A majority moves as a group.', grade: 'best' }],
      wrong: [
        { san: 'a6', text: 'This guards the b-pawn and does nothing else. The pawn is needed on a5, where it supports the advance to b4 and can take back there. The engine prefers it on a5.', soft: true, line: 'a6 Rc2' },
      ],
      otherwise: 'The engine prefers a pawn move. Which pawn of the majority is still at home?',
      hints: ['The b-pawn wants to go to b4. What does it need?', 'A pawn beside it.', 'a5.'],
      reply: { move: 'Rc2', beats: [b('The rook steps back to defend the pawn on b2.', 'B:c3>c2')] },
      check: 'top',
    },
    {
      kind: 'move', title: 'Push', orient: 'b',
      prompt: 'Everything is ready. Play the advance.',
      accept: [{ san: 'b4', text: 'The pawns meet. After the exchange Black will have two pawns on b4 and c4 against one on b2, and both of his can advance.', grade: 'best' }],
      otherwise: 'The engine prefers the pawn advance that the last move prepared.',
      hints: ['The pawn on a5 was played for this.', 'b4.', 'The b-pawn advances.'],
      reply: { move: 'axb4', beats: [b('White exchanges.', 'B:a3>b4')] },
      check: 'top',
    },
    {
      kind: 'sequence', title: 'Two against one', orient: 'b',
      beats: [b('Watch how the rook and the pawns work together.')],
      moves: [
        { san: 'axb4' },
        { san: 'Bf3' }, { san: 'Rb1', text: 'The rook attacks the last white pawn on that wing and ties the white rook to it.', ann: ['R:b1>b2'] },
        { san: 'Be2' }, { san: 'b3', text: 'The pawn drives the rook off the second rank file by file.', ann: ['G:b4>b3'] },
        { san: 'Rd2' }, { san: 'Rc1', text: 'The rook stands behind the pawn that will pass. The threat is to bring it to c2.', ann: ['B:c1>c2'] },
        { san: 'Bd1', text: 'The bishop covers c2.' },
        { san: 'c3', text: 'The engine would have made a quiet pawn move on the other wing first. Capablanca’s way is direct, and it wins too.', ann: ['G:c4>c3'] },
        { san: 'bxc3' },
      ],
    },
    {
      kind: 'move', title: 'What the majority was for', orient: 'b',
      prompt: 'White has taken one of the pawns. Find the move that wins a piece.',
      accept: [{ san: 'b2', text: 'The pawn cannot be allowed to queen, so the rook has to take it. That leaves the bishop on d1 without its defender.', grade: 'best' }],
      wrong: [
        { san: 'Rxc3', text: 'This takes a pawn back and lets the win go. The rook has left the first rank, so the bishop is no longer attacked, and it comes out to take the pawn on b3. The engine gives the position as level.', tag: 'conversion', line: 'Rxc3 Bxb3' },
      ],
      otherwise: 'The pawn on b3 has one more step to take, and the rook on d2 has two jobs.',
      hints: ['What does the rook on d2 defend?', 'Make it leave the d-file.', 'b2.'],
      reply: { move: 'Rxb2', beats: [b('The rook takes the pawn and leaves the bishop.', 'B:d2>b2')] },
      check: 'top',
    },
    {
      kind: 'sequence', title: 'A piece ahead', orient: 'b',
      beats: [b('One move finishes it.')],
      moves: [
        { san: 'Rxd1', text: 'Black is a bishop ahead for a pawn. Capablanca went on to win. The majority never made a queen. It made a passed pawn that cost White a piece to stop, and that is the usual way.', ann: ['G:d1'] },
        { san: 'Rc2' },
      ],
    },
    {
      kind: 'reason', title: 'In your own words', orient: 'b',
      fen: before(16, 'w'),
      prompt: 'Explain why Black’s three pawns against two on the queenside were worth more in this game than White’s four against three on the kingside.',
      ideas: [
        { label: 'Both kings were on the kingside', keywords: ['kings', 'king', 'kingside', 'castled'] },
        { label: 'Black could advance without exposing his king', keywords: ['expos', 'safe', 'without weakening', 'shelter'] },
        { label: 'The passed pawn would be far from the white king', keywords: ['far', 'distant', 'outside', 'away from'] },
        { label: 'Exchanges made the pawns stronger', keywords: ['exchange', 'traded', 'queens off', 'ending', 'fewer pieces'] },
      ],
      model: 'Both kings were on the kingside. Black’s queenside pawns could advance without uncovering his king, and the passed pawn they made was far from the white king, so White’s pieces had to stop it by themselves. White’s kingside pawns stood in front of his own king and could not advance safely while the queens were on. Each exchange left fewer pieces to hold the pawns back, and in the end stopping them cost a bishop.',
    },
    {
      kind: 'review', title: 'What to keep',
      principle: 'Count each wing by itself. A majority is worth what it can do: make a passed pawn, far from the kings, with pawns that are free to move.',
      points: [
        'With the majority, the pawn with no enemy in front of it leads, and the others come up beside it.',
        'Against the majority, a pawn placed opposite the wrong pawn can hold two.',
        'A doubled pawn can turn four against three into no majority at all.',
        'A majority far from the kings is the better one. It advances safely and its passed pawn is an outside one.',
        'With pieces on: take the open file, exchange, and then push.',
        'The majority does not have to queen. A passed pawn that costs a piece to stop has done its work.',
      ],
      exceptions: [
        'The engine had the game position level at move 15. A majority on the far wing is a long-term asset, and it wins only if the other side lets it advance.',
        'The pawn ending with the doubled c-pawns is given as won in most books and as clearly better, not decided, by the engine at the depth used here.',
        'A pawn that holds two holds them only while it cannot be attacked. If the enemy king can reach it, the two are free again.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'Two pawns against one always make a passed pawn.', reality: 'Not when the one stands opposite the wrong pawn. A pawn on a5 holds pawns on a6 and b7 for ever.' },
    { myth: 'Four pawns against three is a majority.', reality: 'Count files. Four pawns on three files, against three pawns on the same three files, cannot make a passed pawn by themselves.' },
    { myth: 'A majority has to produce a queen to matter.', reality: 'Capablanca’s made a passed pawn that cost a bishop to stop. Most majorities win that way.' },
  ],
  takeaways: [
    'Count each wing.',
    'The free pawn leads.',
    'One pawn can hold two.',
    'Doubled pawns: count files.',
    'Far from the kings is best.',
  ],
  practice: { themes: ['endgame-drill:majorities'], count: 4, note: 'Four positions against the engine: the pawn ending from both sides, and two moments from the end of Capablanca’s game where you have to make the two pawns count. Earlier positions from the game are not used, because at the depth the trainer searches they are better for Black and not yet won.' },
  related: ['b3-m2-majorities', 'b2-m5-passed-pawns'],
});

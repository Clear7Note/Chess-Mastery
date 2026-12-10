import { b, defineLesson } from './_dsl';

// Karpov–Kasparov, World Championship 1985, game 16, up to White's eighth move
const KK = '1.e4 c5 2.Nf3 e6 3.d4 cxd4 4.Nxd4 Nc6 5.Nb5 d6 6.c4 Nf6 7.N1c3 a6 8.Na3';

export default defineLesson({
  id: 'b4-m4-pawn', band: 4, module: 'b4-m4', order: 1,
  title: 'Pawn sacrifices for activity',
  summary: 'A positional pawn sacrifice is a purchase: the pawn does not come back, and the game goes on a pawn down. This lesson gives the four things a pawn can buy, lines, squares, time and damage, and one rule: name what you are buying before you pay. It follows Kasparov’s pawn sacrifice against Karpov in 1985 with the engine’s verdict at each step, then puts the rule to two more pawn sacrifices, one sound and one not.',
  objectives: [
    'Tell a pawn that is lent, and comes back by force, from a pawn that is spent',
    'Name what a pawn sacrifice buys: lines, squares, time, or damage to pawns or king',
    'Leave a pawn that could be won back when the pieces have better things to do',
    'Read the engine’s verdict on a sacrifice: sound means it loses little or nothing, not that it wins',
    'Reject a pawn sacrifice that buys nothing you can name',
  ],
  concepts: ['sacrifice.pawn-activity', 'sacrifice.judgement', 'evaluation.compensation'],
  prerequisites: ['b4-m3-best-defence'],
  minutes: 40, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'A pawn that does not come back', orient: 'b',
      fen: KK,
      beats: [
        b('Most of the sacrifices you have met so far were loans. The material came back by force within a few moves, with interest. A positional pawn sacrifice is a purchase: the pawn stays gone, and the giver plays on a pawn down.'),
        b('What a pawn can buy comes in four kinds. **Lines**: files and diagonals for your pieces. **Squares**: a square that is yours for good. **Time**: your pieces come out while the opponent’s stand still. **Damage**: to the opponent’s pawns, or to the shelter of his king.'),
        b('The rule of this lesson is short. Before you give the pawn, say which of these you are buying. If you cannot name it, you are not sacrificing a pawn. You are losing one.'),
        b('The game is Karpov against Kasparov, World Championship 1985, game 16. Black is to play his eighth move.'),
      ],
    },
    {
      kind: 'explain', title: 'The bind', orient: 'b',
      beats: [
        b('White’s pawns on c4 and e4 both attack d5. Black’s d-pawn is held on d6, and with it his whole position: this pawn formation is called a bind.', 'R:c4>d5', 'R:e4>d5', 'Y:d6'),
        b('White has paid for it with one thing. His knight has been driven to a3, on the edge, and it needs two moves to come back.', 'Y:a3'),
        b('If Black plays quietly, White finishes his development, the knight returns by c2, and the bind stays. Kasparov had prepared something else: to play the d-pawn forward anyway, and let it go.'),
      ],
    },
    {
      kind: 'sequence', title: 'The pawn is given', orient: 'b',
      moves: [
        { san: 'd5', text: 'The pawn goes to a square that is attacked four times and defended three times.', ann: ['Y:d5'] },
        { san: 'cxd5' }, { san: 'exd5' },
        { san: 'exd5', text: 'White has won a pawn, and both pawns of the bind have left the board to do it. The pawn on d5 attacks the knight on c6.', ann: ['Y:d5', 'R:d5>c6'] },
      ],
    },
    {
      kind: 'move', title: 'Not yet', orient: 'b',
      prompt: 'You are Black, a pawn down. The pawn on d5 is attacked twice and defended twice, so a knight that takes it is lost. And the knight on c6 is attacked. Where does it go?',
      accept: [{ san: 'Nb4', text: 'The knight attacks the pawn a third time, so that Black now threatens to take it back. From b4 it also looks at d3, deep in White’s position, a square that no white pawn can ever guard again: the c-pawn and the e-pawn are gone.', grade: 'best' }],
      wrong: [
        { san: 'Nxd5', text: 'The pawn is defended twice. The white queen takes the knight, and when the black queen takes back, the knight on c3 takes her: Black has lost a knight for a pawn.', tag: 'hanging-piece', line: 'Nxd5 Qxd5 Qxd5 Nxd5' },
        { san: 'Ne7', text: 'The knight attacks the pawn from here as well, but it stands in the way of the bishop on f8, and the pawn simply advances with an attack on it.', tag: 'passive-play', line: 'Ne7 d6' },
      ],
      otherwise: 'The knight has a square from which it attacks the pawn on d5 again and eyes d3.',
      hints: ['Count the attackers and defenders of the pawn on d5.', 'One more attacker would make it three against two.', 'Nb4.'],
      reply: { move: 'Be2', beats: [b('Karpov develops. He does not defend the pawn a third time: Black can take it back now.')] },
      check: 'top',
    },
    {
      kind: 'candidates', title: 'Take it back, or not?',
      prompt: 'The pawn on d5 is attacked three times and defended twice. Compare three moves for Black.',
      moves: [
        { san: 'Nbxd5', verdict: 'best', text: 'Black has his pawn back, and the engine has White better by about a third of a pawn, the usual advantage of the first move. There is nothing wrong with this. The loan has been repaid, and the bind is gone.', ann: ['G:b4>d5'] },
        { san: 'Bc5', verdict: 'best', text: 'Kasparov’s move. He leaves the pawn where it is and brings the bishop to its best diagonal. The engine rates this within a fifth of a pawn of taking. With this move the pawn stops being a loan: Black chooses to stay a pawn down, because the knight on b4 has more to do than take a pawn.', ann: ['G:f8>c5', 'Y:d5'] },
        { san: 'Be7', verdict: 'good', text: 'Also a developing move that leaves the pawn. The bishop is less active here, and the engine puts it a little behind the other two.', ann: ['Y:f8>e7'] },
      ],
    },
    {
      kind: 'sequence', title: 'What the pawn is spent on', orient: 'b',
      moves: [
        { san: 'Bc5' },
        { san: 'O-O', text: 'The engine rates castling and the offer to exchange bishops on e3 about the same.' },
        { san: 'O-O' },
        { san: 'Bf3', text: 'Now the pawn is defended three times.', ann: ['G:f3>d5'] },
        { san: 'Bf5', text: 'Black does not mind. The bishop comes out to a diagonal that his own e-pawn used to close, and looks at d3 and c2.', ann: ['G:f5>d3'] },
        { san: 'Bg5' },
        { san: 'Re8', text: 'The rook takes the file that the same exchange opened.', ann: ['G:e8>e1'] },
        { san: 'Qd2' },
        { san: 'b5', text: 'This takes c4 from the knight on a3.', ann: ['R:b5>c4', 'Y:a3'] },
        { san: 'Rad1' },
        { san: 'Nd3', text: 'The knight arrives on d3, protected by the bishop.', ann: ['G:d3', 'G:f5>d3'] },
      ],
    },
    {
      kind: 'choice', title: 'Name what it bought', multi: true,
      prompt: 'White still has his extra pawn, on d5. Which of these has Black got for it? Choose every one that is true.',
      options: [
        { text: 'A square for good: the knight on d3 cannot be attacked by a pawn.', correct: true, why: 'White’s c-pawn and e-pawn were exchanged when the pawn was given. Nothing smaller than a piece can ever attack d3 again.' },
        { text: 'Lines: a diagonal for each bishop and a file for the rook.', correct: true, why: 'The exchange of pawns on d5 opened the e-file and the diagonals from c5 and f5.' },
        { text: 'A white piece out of play: the knight on a3.', correct: true, why: 'It was driven to the edge before the sacrifice, and the pawn on b5 keeps it from c4. This is the “time” in the purchase: Black’s pieces are all out and one of White’s is not.' },
        { text: 'A mating attack on the white king.', why: 'Nothing threatens the king, and Black is not trying to mate. What he has is positional, and it will still be there in ten moves.' },
        { text: 'The pawn back.', why: 'The pawn on d5 is still White’s extra pawn.' },
      ],
      hints: ['Go through the four kinds: lines, squares, time, damage.', 'Three of the five are true.'],
    },
    {
      kind: 'explain', title: 'The engine’s account',
      beats: [
        b('The engine did not choose the sacrifice on move 8. It rated a quiet developing move about a third of a pawn higher. It did not object much either: that is a sound sacrifice by its numbers, one that costs little or nothing, not one that wins.'),
        b('Three moves ago it had White slightly better. Here, after three natural white moves, it has Black slightly better, and Black is the one who is a pawn down.', 'G:d3'),
        b('That is how a positional sacrifice usually pays. The compensation does not show on the scoreboard at once. It makes the opponent’s natural moves a little worse than they look, move after move.'),
        b('What White should have done here, and what happened when he did not, is the subject of the last lesson of this module.'),
      ],
    },
    {
      kind: 'move', title: 'A pawn for damage', transfer: true,
      fen: 'r3kb1r/ppqn1p1p/2p1p3/P4p2/3Pb3/2P2NP1/1P3PBP/R1BQK2R w KQkq - 0 12',
      prompt: 'From a game the engine played against itself. Material is level. Black’s kingside pawns are broken, so his king would like to castle on the queenside. White has a pawn move that gives up a pawn and spoils that home as well. Find it.',
      accept: [{ san: 'a6', text: 'The pawn goes to a6 to be taken. If the b-pawn takes it, Black’s queenside pawns stand on a7, a6 and c6, none of them protected by another pawn, the a-file is open towards them, and a king that castles there has little in front of it. If Black does not take, the pawn stays on a6 as a wedge. The engine has White a pawn and a half better either way, and rates the sacrifice above every move that keeps the pawn.', grade: 'best' }],
      wrong: [
        { san: 'O-O', text: 'A good move in itself: the engine has White about a pawn better. But Black answers with his own pawn to a6, the queenside holds together, and the chance has gone.', tag: 'missed-plan', line: 'O-O a6', soft: true },
        { san: 'Qe2', text: 'A good developing move, and the engine has White about a pawn better after it. Black plays his pawn to a6 and keeps his queenside in one piece.', tag: 'missed-plan', line: 'Qe2 a6', soft: true },
      ],
      otherwise: 'The engine’s move is with the pawn that is already on the fifth rank.',
      hints: ['Where does the black king want to live?', 'Which white pawn can reach the pawns in front of that home?', 'a6.'],
      check: 'top',
      ex: {
        quick: 'a6 gives a pawn to break up Black’s queenside, the only shelter his king had left.',
        purpose: 'Damage: after the capture every black pawn on the queenside stands alone.',
        strategic: 'A king without a safe home stays a target for the whole game, long after the pawn is forgotten.',
        opponent: 'Black wanted to play his own pawn to a6 and then castle long behind a sound wall.',
        pattern: 'An advanced rook’s pawn next to pawns that shelter, or will shelter, a king.',
        thinking: 'Ask where the opponent’s king is going, and whether a pawn can get there first.',
        exceptions: 'If the king were already safe on the other wing, the same pawn would buy weak pawns only, and that might not be worth it.',
      },
    },
    {
      kind: 'candidates', title: 'A pawn for nothing',
      fen: '1.d4 Nf6 2.c4 c5 3.d5 e6 4.Nc3 exd5 5.cxd5 d6 6.e4 g6 7.Nf3 Bg7 8.Be2 O-O 9.O-O Re8 10.Nd2 Nbd7',
      prompt: 'A book position this time: a main line of the Modern Benoni after ten moves. Material is level, and the engine has White nearly a pawn better. White can advance the e-pawn and give it up. Put the rule to it: what would the pawn buy?',
      moves: [
        { san: 'e5', verdict: 'mistake', text: 'Lines? The file that opens is used by Black’s rook on e8, which now looks at the bishop on e2. Squares? The knight that takes the pawn stands in the middle of the board, and White has gained none. Time? White’s pieces are where they were. Damage? None. The engine’s score goes from nearly a pawn for White to two pawns for Black.', line: 'e5 Nxe5', ann: ['R:e4>e5'] },
        { san: 'a4', verdict: 'best', text: 'A quiet move that holds back Black’s queenside pawns. The engine keeps White nearly a pawn better: in this structure White’s advantage is space, and it needs no sacrifice.', ann: ['G:a2>a4'] },
        { san: 'f4', verdict: 'good', text: 'This prepares the advance instead of giving it away: with the f-pawn beside it, the e-pawn could go forward without being lost. The engine prefers the slower moves, by about half a pawn.', ann: ['G:f2>f4'] },
      ],
    },
    {
      kind: 'reason', title: 'In your own words',
      fen: `${KK} d5 9.cxd5 exd5 10.exd5 Nb4 11.Be2 Bc5 12.O-O O-O 13.Bf3 Bf5 14.Bg5 Re8 15.Qd2 b5 16.Rad1 Nd3`, orient: 'b',
      prompt: 'Karpov–Kasparov after Black’s 16th move. Black is a pawn down and the engine has him slightly better. Say what the pawn bought, using the four kinds: lines, squares, time, damage.',
      ideas: [
        { label: 'A square: d3, which no pawn can attack', keywords: ['d3', 'square', 'outpost', 'no pawn'] },
        { label: 'Lines: the e-file and the bishops’ diagonals', keywords: ['e-file', 'file', 'diagonal', 'bishop', 'lines', 'open'] },
        { label: 'Time: the knight on a3 is out of play', keywords: ['a3', 'knight on the edge', 'out of play', 'time', 'develop'] },
        { label: 'No attack on the king is needed', keywords: ['no attack', 'not an attack', 'positional', 'lasting', 'long'] },
      ],
      model: 'The pawn bought a square, lines and time. The square is d3: White’s c-pawn and e-pawn were exchanged in the sacrifice, so no pawn can attack the knight there. The lines are the e-file for the rook and open diagonals for both bishops. The time is the knight on a3, which was out of play before the sacrifice and is kept there by the pawn on b5. None of it is an attack on the king, so none of it has to be used at once.',
    },
    {
      kind: 'review', title: 'What to keep',
      principle: 'A positional pawn sacrifice is a purchase. Name what it buys, lines, squares, time or damage, before you pay.',
      points: [
        'A lent pawn comes back by force. A spent pawn does not, and the game goes on a pawn down.',
        'Lines: files and diagonals opened for your pieces, not for the opponent’s.',
        'Squares: one that no enemy pawn can attack, for a piece that can reach it.',
        'Time: your pieces out, the opponent’s out of play.',
        'Damage: pawns left alone, or a king left without a home.',
        'When the pawn could be won back, ask whether the pieces have something better to do.',
      ],
      exceptions: [
        'Sound, in the engine’s terms, means that the sacrifice loses little or nothing. Kasparov’s cost about a third of a pawn by the engine’s count, and it won the game because the position it led to was harder for White to play.',
        'What a pawn buys can be taken away again. Lines can be closed, and a piece on a strong square can be exchanged. Look at what the opponent can undo.',
        'In an endgame, with few pieces left to use the lines and squares, a pawn is worth more and its price buys less.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'A sacrifice must lead to mate or win material back.', reality: 'That is a combination. A positional sacrifice gets neither. It gets a better position a pawn down, and the engine can rate that as equal or better.' },
    { myth: 'If the engine’s first choice keeps the pawn, the sacrifice is wrong.', reality: 'A sacrifice that the engine rates within a quarter of a pawn of its first choice is, for practical purposes, as good a move. The drills after this lesson call that sound.' },
    { myth: 'Activity is a feeling.', reality: 'It can be counted: which lines, which square, which enemy piece is out of play. If it cannot be named, it is not there.' },
  ],
  takeaways: [
    'Lent or spent: know which.',
    'Lines, squares, time, damage.',
    'Name it before you pay.',
    'A pawn that can be won back need not be.',
    'Sound means it costs little, not that it wins.',
  ],
  practice: { themes: ['psac-pawn'], count: 8 },
  related: ['b4-m1-compensation', 'b4-m4-restricted'],
});

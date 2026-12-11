import { b, defineLesson } from './_dsl';

// Fischer–Spassky, World Championship 1972, game 6, up to Black's thirteenth move
const START = '1.c4 e6 2.Nf3 d5 3.d4 Nf6 4.Nc3 Be7 5.Bg5 O-O 6.e3 h6 7.Bh4 b6 8.cxd5 Nxd5 9.Bxe7 Qxe7 10.Nxd5 exd5 11.Rc1 Be6 12.Qa4 c5 13.Qa3 Rc8';

export default defineLesson({
  id: 'b4-m5-critical', band: 4, module: 'b4-m5', order: 6,
  title: 'Critical moments',
  summary: 'Most moves in a game are routine: several are about as good as each other, and a long think buys nothing. A few moves decide the game. This lesson is about telling the two apart before you spend the time. It follows the sixth game of the 1972 world championship match up to the one move on which the engine’s count turns, names the signs that such a move has come, and then asks you to judge three positions from engine games.',
  objectives: [
    'Tell a routine position, with several moves of the same value, from one in which the choice decides the game',
    'Know the signs of a critical moment: tension, a threat, a decision that cannot be taken back',
    'Spend time where the choice matters and move on where it does not',
    'At a critical moment, list the candidates and the reply to each before choosing',
    'Treat a pawn move under attack as a decision for the rest of the game',
  ],
  concepts: ['practical.critical', 'practical.plans'],
  prerequisites: ['b4-m5-complicate'],
  minutes: 40, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'Two kinds of move',
      fen: START,
      beats: [
        b('A game of forty moves does not consist of forty equal decisions. On most moves two or three choices are about as good as each other, and it does not matter much which you play. On a few moves, often no more than three or four in a game, one choice is right and the natural alternative loses a pawn’s worth or more.'),
        b('A player who thinks for the same length of time on every move is wasting most of that time, and will not have it when it is needed. The skill is to notice which kind of move you are facing before you start to think.'),
        b('The example is the sixth game of the world championship match of 1972. Fischer is White and Spassky is Black. The position is level, and it will stay level for six more moves.'),
      ],
    },
    {
      kind: 'sequence', title: 'Six routine moves',
      beats: [b('Watch the next six moves by each side. At almost every turn the engine has two or three moves within a quarter of a pawn of each other.')],
      moves: [
        { san: 'Bb5', text: 'The engine rates three moves the same here, this one among them.' },
        { san: 'a6', text: 'One of three moves the engine rates within a twentieth of a pawn of each other.' },
        { san: 'dxc5' }, { san: 'bxc5', text: 'Black has the hanging pawns on c5 and d5. The engine calls the game level.', ann: ['Y:c5', 'Y:d5'] },
        { san: 'O-O' }, { san: 'Ra7' },
        { san: 'Be2' }, { san: 'Nd7' },
        { san: 'Nd4', text: 'The knight offers itself for the bishop. The c-pawn cannot take, because it is pinned to the queen on e7.', ann: ['G:f3>d4', 'R:a3>e7'] },
        { san: 'Qf8', text: 'The queen steps out of the pin.' },
        { san: 'Nxe6' },
        { san: 'fxe6', text: 'The only way to take back. Nothing so far has asked either player for a long think. The engine has White a fraction better.' },
        { san: 'e4', text: 'This changes the kind of position. A pawn attacks a pawn, and Black has to decide what to do about it.', ann: ['G:e3>e4', 'R:e4>d5'] },
      ],
    },
    {
      kind: 'candidates', title: 'The moment', orient: 'b',
      prompt: 'You are Black. The pawn on d5 is attacked. It can advance, it can take, or it can stay where it is. Compare three moves.',
      moves: [
        { san: 'd4', verdict: 'mistake', text: 'The move Spassky played. The pawn is safe and it is passed, and both of those things are true for the rest of the game. So is the rest: the pawn no longer guards c4 or e4, White’s bishop gets c4, and White’s e-pawn and f-pawn are free to advance on the side where the black king lives. The engine’s count goes from under half a pawn to well over a pawn with this one move.', ann: ['R:d5>d4', 'G:e2>c4', 'G:f2>f4'] },
        { san: 'dxe4', verdict: 'best', text: 'One of the engine’s first choices. The pawn disappears and so does the attack on it. Black is left with weak pawns on c5 and e6 and active pieces, and the engine has White only a little better.', ann: ['G:d5>e4'] },
        { san: 'Kh8', verdict: 'best', text: 'The pawn stays, defended by the pawn on e6, and the king leaves the diagonal that a white bishop on c4 would use. The engine rates this within a tenth of a pawn of taking. Black keeps all three choices for another move.', ann: ['G:g8>h8', 'B:e6>d5'] },
      ],
    },
    {
      kind: 'sequence', title: 'What was played', orient: 'w',
      moves: [
        { san: 'd4', text: 'Spassky advanced.', ann: ['R:d5>d4'] },
        { san: 'f4', text: 'Fischer’s reply is the engine’s first choice. The pawns on e4 and f4 will go forward together, and the bishop will go to c4. From here to the end of the game, twenty moves later, the engine never has Black closer than a pawn behind.', ann: ['G:f2>f4', 'P:e4>e5', 'P:e2>c4'] },
      ],
    },
    {
      kind: 'explain', title: 'What made it the moment',
      beats: [
        b('Black had half a dozen moves that kept the game close, and the engine could hardly choose between them. He also had one natural move that cost him the game. Nothing forced it. It looked safe, and it was a move that could not be taken back.'),
        b('**The signs were on the board.** A pawn had just attacked a pawn, so something had to be decided. One of the answers was a pawn move, and a pawn cannot go back. And White’s last move had changed what the position was about: until then nobody could open the centre, and now somebody would.', 'R:d4', 'Y:c4', 'Y:e4'),
        b('Compare the six moves before it. Nothing was attacked that was not already defended, no pawn was under pressure to move, and each player was choosing between developing moves. That is what a routine position looks like.'),
      ],
    },
    {
      kind: 'explain', title: 'The signs',
      beats: [
        b('Before you think about what to play, look for these. Any one of them means the next move deserves more of your time than the last.'),
        b('**Something is attacked and the answer is not a plain recapture.** A pawn attacks a pawn, a piece has to choose a square, a threat has to be met. There is more than one answer, and the answers lead to different games.'),
        b('**A move is on offer that cannot be undone.** A pawn advance, a pawn capture, an exchange of queens, castling on one side or the other. You will live with it, so it is worth getting right.'),
        b('**The last move changed something.** A new threat, a file about to open, a piece that has left its post. Ask what your opponent would do if it were his move again.'),
        b('**None of these.** Then several moves are probably about as good as each other. Pick one that improves a piece or fits your plan, check that it loses nothing, and play it.'),
      ],
    },
    {
      kind: 'choice', title: 'One move or several? First position', orient: 'b',
      fen: 'r1b1k2r/ppq1bpp1/2nppn1p/1N6/2B1P3/5N1P/PP2QPP1/R1BR2K1 b kq - 1 11',
      prompt: 'From a game the engine played against itself. Black is a pawn ahead and it is his move. White’s knight has just gone to b5. Is this a moment to stop and think?',
      options: [
        { text: 'No. The queen is attacked, so it moves away, and any safe square will do.', why: 'The queen has five safe squares, and on four of them Black is lost. Something is attacked, and there is more than one answer: that is the first sign.' },
        { text: 'Yes. The queen is attacked and has several squares, and they have to be compared.', correct: true, why: 'On the engine’s count one square keeps Black slightly better and every other square leaves him three pawns or more behind. The sign was there: a piece has to choose a square, and the last move made a threat.' },
        { text: 'No. Black is a pawn up and can simply castle.', why: 'Castling leaves the queen where the knight takes it.' },
      ],
      hints: ['What did White’s last move attack?', 'How many squares does the queen have? Are they all the same?'],
    },
    {
      kind: 'move', title: 'Find the square', orient: 'b',
      prompt: 'The queen has to move. On one square Black is fine. Find it, and before you play it ask what White does against each of the others.',
      accept: [{ san: 'Qb8', text: 'The only square. The queen still guards the pawn on d6, it cannot be attacked again by the b-pawn, and it is off the d-file, where the white rook stands. The engine has Black a little better after it.', grade: 'best' }],
      wrong: [
        { san: 'Qa5', text: 'The queen no longer guards the pawn on d6, and it can be hit again: the b-pawn advances with an attack on it, the queen has to go to d8, and White breaks through in the centre a move ahead. The engine has White more than three pawns better.', tag: 'missed-threat', line: 'Qa5 b4 Qd8 e5' },
        { san: 'Qd8', text: 'On d8 the queen stands on the same file as the white rook, and White opens that file at once by advancing the e-pawn. The engine has White more than four pawns better.', tag: 'missed-threat', line: 'Qd8 e5 Nxe5 Nxe5' },
        { san: 'Qd7', text: 'On d7 the queen is in the way of its own pieces and on the rook’s file. The e-pawn advances and the knight on f6 has to give way.', tag: 'missed-threat', line: 'Qd7 e5 Nh7 exd6' },
        { san: 'Qb6', text: 'The bishop comes to e3 with an attack on the queen, and the b-pawn is ready to attack it again. Black never gets time to castle.', tag: 'missed-threat', line: 'Qb6 Be3 Qa5 b4' },
      ],
      otherwise: 'The queen is attacked by the knight on b5 and has to move. Compare its squares.',
      hints: ['Which black pawn is the knight on b5 also attacking?', 'The queen should keep guarding d6, stay off the d-file, and stand where the b-pawn cannot attack it.', 'Qb8.'],
      check: 'unique',
    },
    {
      kind: 'choice', title: 'One move or several? Second position', orient: 'b',
      fen: 'rq3rk1/4b1pp/n1p1pp2/pp1n4/P2P4/1P1NP3/N3QPPP/R1B2RK1 b - - 3 19',
      prompt: 'From another engine game. Material is level and it is Black’s move. Is this a moment to stop and think?',
      options: [
        { text: 'Yes. The pawns on a4 and b5 are attacking each other, so everything depends on the right capture.', why: 'There is tension, and it is right to check it. Here the check comes out the same every way: taking, advancing and leaving the pawns alone are all within a quarter of a pawn of each other.' },
        { text: 'No. Nothing is threatened, and several moves are about as good as each other.', correct: true, why: 'The engine rates five moves within a fifth of a pawn: two pawn moves in the centre, an advance and a capture on the queenside, and a bishop move. White threatens nothing. Choose the one that fits what you want to do, and keep your time.' },
        { text: 'Yes. Black must find the one move that stops White’s attack.', why: 'White has no attack. If it were his move he would have nothing better than a quiet move himself.' },
      ],
      hints: ['If it were White’s move, what would he threaten?', 'Is any black piece or pawn attacked and not defended?'],
    },
    {
      kind: 'choice', title: 'One move or several? Third position', orient: 'b',
      fen: 'r3k2r/pp1nbp2/1qp1pnp1/4Nb1p/2BP1P2/P1N4P/1PPBQ1P1/1K1R3R b kq - 0 14',
      prompt: 'From a third engine game. Material is level and it is Black’s move. Neither king is in check and nothing is attacked that is not defended. Is this a moment to stop and think?',
      options: [
        { text: 'No. Black has not castled yet, so he castles on one side or the other.', why: 'Castling on either side loses on the spot, the engine says by five pawns or more. Ask what White would play if it were his move.' },
        { text: 'Yes. White threatens to advance the g-pawn against the bishop on f5, which has no square to go to.', correct: true, why: 'That is the threat. The bishop’s way back is blocked by its own pawns on e6 and g6, the square e4 is covered, and the pawn on h5 can be exchanged off. If it were White’s move the engine would have him three pawns better. So Black has one move to do something about it.' },
        { text: 'No. The knight on e5 should be exchanged, and after that any move will do.', why: 'Taking the knight opens the d-file or the f-file for White and does nothing for the bishop. The engine has White five pawns better.' },
      ],
      hints: ['Look at the bishop on f5. Where could it go if a pawn attacked it?', 'Which white pawn could attack it?'],
    },
    {
      kind: 'move', title: 'Meet the threat', orient: 'b',
      prompt: 'White threatens to push the g-pawn two squares and trap the bishop. One move makes that advance harmless. Find it.',
      accept: [{ san: 'h4', text: 'The pawn steps past. If the g-pawn now advances two squares, the h-pawn takes it in passing, and the bishop is safe. The engine has White a third of a pawn better after it, and well over a pawn better after anything else.', grade: 'best' }],
      wrong: [
        { san: 'O-O-O', text: 'The king is safe and the bishop is not. White can also take on f7 at once, forking the rooks.', tag: 'missed-threat', line: 'O-O-O Nxf7' },
        { san: 'O-O', text: 'This walks into the pawn advance: the knight on d7 is taken first, and then the g-pawn attacks the bishop, which has nowhere to go.', tag: 'missed-threat', line: 'O-O Nxd7 Nxd7 g4' },
        { san: 'Rf8', text: 'The rook guards f7, and the bishop still has no square. The engine has White nearly two pawns better: he has time to prepare the pawn advance.', tag: 'missed-threat', line: 'Rf8 g3 O-O-O Ba2' },
        { san: 'Nxe5', text: 'The exchange opens the d-file for White’s rook and leaves the bishop exactly where it was.', tag: 'wrong-exchange', line: 'Nxe5 dxe5 Nd5 g4' },
      ],
      otherwise: 'The threat is the g-pawn’s advance against the bishop on f5. Find the move after which that advance can be taken.',
      hints: ['The bishop cannot move anywhere useful. So stop the pawn instead.', 'A pawn that advances two squares past an enemy pawn can be taken in passing.', 'h4.'],
      check: 'unique',
    },
    {
      kind: 'explain', title: 'What to do with the time',
      beats: [
        b('When you have decided that the moment is critical, use the time in an orderly way.'),
        b('**List the candidates first.** Every sensible answer to the question the position asks: each capture, each square for the piece, each way to meet the threat. Spassky had three pawn decisions and several waiting moves. The mistake is to look at the first one, like it, and play it.'),
        b('**Find the reply to each.** One move for the opponent is enough to begin with: his most annoying answer. Most candidates fail at once, as four of the five queen moves did.'),
        b('**Compare what is left.** Where two candidates both survive, prefer the one that can be taken back to the one that cannot, unless you have seen clearly that the permanent move is good.'),
        b('And when the position is routine, do none of this. Check the move for a blunder and play it.'),
      ],
    },
    {
      kind: 'reason', title: 'In your own words',
      fen: `${START} 14.Bb5 a6 15.dxc5 bxc5 16.O-O Ra7 17.Be2 Nd7 18.Nd4 Qf8 19.Nxe6 fxe6 20.e4`, orient: 'b',
      prompt: 'Black to play his twentieth move in Fischer–Spassky. Explain how a player could have known, before calculating anything, that this move deserved more time than the six before it.',
      ideas: [
        { label: 'A pawn has just attacked a pawn', keywords: ['attack', 'e4', 'tension', 'd5', 'lever'] },
        { label: 'One of the answers is a pawn move, which cannot be taken back', keywords: ['pawn move', 'cannot', 'back', 'irreversible', 'permanent', 'undo', 'advance'] },
        { label: 'The last move changed what the position is about', keywords: ['changed', 'last move', 'centre', 'open', 'new'] },
        { label: 'There are several answers and they lead to different games', keywords: ['several', 'choice', 'take', 'stay', 'candidates', 'different'] },
      ],
      model: 'White’s last move attacked the pawn on d5, so for the first time in several moves Black had to decide something: take, advance or hold. Two of those answers are pawn moves, and a pawn move cannot be taken back, so the choice would fix the structure for the rest of the game. And the move had changed the position, because the centre was about to open or close. Those are the signs of a critical moment. The six moves before it showed none of them: nothing was attacked, and both players were choosing between developing moves of the same value.',
    },
    {
      kind: 'review', title: 'What to keep',
      principle: 'Before you think about the move, decide what kind of move it is. Routine: check it and play. Critical: list the candidates, find the reply to each, and only then choose.',
      points: [
        'A few moves decide a game. The time belongs to them.',
        'The signs: something is attacked and there is more than one answer; a move is on offer that cannot be undone; the last move changed something.',
        'Ask what the opponent would do with a free move. If the answer is “nothing much”, the position is probably routine.',
        'At a critical moment, the first move you like is a candidate. It is not yet the move.',
        'Between two moves that both survive, prefer the one you can take back.',
      ],
      exceptions: [
        'The signs tell you where to look. They do not tell you the answer: in the second position there was tension between the pawns, and every way of resolving it was as good as every other.',
        'The engine’s count measures how much the choice matters, not how hard the right move is to see. A recapture is the only move and takes no time at all.',
        'The verdict on Spassky’s move is the engine’s, at depth 20: about a pawn worse than the alternatives. Spassky defended for twenty more moves, and the game was still to be won.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'A careful player thinks hard about every move.', reality: 'A careful player has time left for the moves that need it. On most moves several choices are as good as each other, and the engine cannot separate them either.' },
    { myth: 'A critical moment is one where there is a combination.', reality: 'Spassky’s twentieth move had no tactics in it. It was a quiet choice between three things a pawn could do, and one of them could not be put right afterwards.' },
    { myth: 'If nothing is hanging, any developing move will do.', reality: 'In the third position nothing was hanging and castling lost a piece. The question to ask is what the opponent would do with a free move.' },
  ],
  takeaways: [
    'First decide what kind of move it is.',
    'Tension, a threat, a move that cannot be undone: stop.',
    'None of them: check for a blunder and play.',
    'List the candidates before you fall for one.',
    'Prefer the move you can take back.',
  ],
  practice: { themes: ['prac-critical'], count: 8 },
  related: ['b2-m3-irreversible', 'b3-m2-hanging-pawns'],
});

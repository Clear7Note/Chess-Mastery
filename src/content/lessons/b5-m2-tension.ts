import { b, defineLesson } from './_dsl';

// from games the engine played against itself
const BISHOP = '3r1rk1/1b2ppbp/pqp2np1/1p6/2PP4/1P3BBP/P2QNPP1/R2R2K1 w - - 1 19';
const FILE = '1rb2rk1/1pqn1p1p/p1pp2pQ/3Pp3/P2nP1P1/2NB3P/1PPN1P2/R3K2R w K - 1 18';
const JOB = '2r2rk1/pp3ppp/8/4Pb2/3npB1P/P4P2/R3P1P1/4KB1R b K - 0 18';
const PUSH = 'r1b1r3/pp1nqpk1/2pp1np1/4p2p/P2PP1P1/2N2P2/1PPQB2P/2KR2NR w - - 0 13';
const RELEASE = 'r3k2r/1p3pbp/1qp1p3/p2Pp2b/P7/2P2NP1/1P2QPBP/R2R2K1 w kq - 0 17';

export default defineLesson({
  id: 'b5-m2-tension', band: 5, module: 'b5-m2', order: 4,
  title: 'Critical transitions: keep the tension or release it',
  summary: 'When a pawn of yours and a pawn of his attack each other, the position is in tension, and the move that ends it cannot be taken back: files open, squares change hands, and shut-in pieces come out. That makes it one of the transitions a game turns on. An exchange of pawns is two moves, your capture and his recapture, and it is judged by the second. In five positions from engine games you will leave a tension alone because the recapture would free a bishop, open a file or develop a piece; push past because the pawn gains something on the way; and release once, when the recapture wrecks the other side’s pawns.',
  objectives: [
    'See a pawn tension as a decision with three answers: take, push past, or keep',
    'Judge an exchange of pawns by what the recapture does, not by the capture',
    'Run the exchange both ways: what does his recapture give him, and what would mine give me',
    'Keep the tension while your pieces are the better placed for it',
    'Know the three reasons to release: the recapture hurts him, the tension cannot be held, or the open line is yours to use at once',
  ],
  concepts: ['practical.tension', 'structure.transformation', 'practical.critical'],
  prerequisites: ['b5-m2-unclear'],
  minutes: 40, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'Two pawns that can take each other',
      fen: BISHOP,
      beats: [
        b('From a game the engine played against itself. You are White, and the engine puts you a pawn and a half ahead with material level: your bishops are active, and Black’s bishop on b7 is shut in behind its own pawn on c6.', 'R:b7', 'R:c6'),
        b('Your pawn on c4 and his pawn on b5 attack each other. Either side can take. Until someone does, the position is in tension.', 'Y:c4', 'Y:b5'),
        b('An exchange of pawns cannot be taken back. It changes the structure for the rest of the game: files open, squares change hands, shut-in pieces come out. So the move that ends a tension is a transition, and it deserves the care you would give a sacrifice.'),
        b('You have three choices: take, push past, or leave it alone. Think about each before you go on.'),
      ],
    },
    {
      kind: 'candidates', title: 'Take, push or keep',
      prompt: 'White to move. For each of the three, ask what Black’s pieces gain or lose by it.',
      moves: [
        { san: 'cxb5', verdict: 'mistake', text: 'The natural move, and it gives the advantage away. Do not look at your capture. Look at his recapture: the c-pawn takes back, and the diagonal of the bishop on b7 is open. It faces your bishop on f3 and exchanges it. Your d-pawn is left with no pawn beside it, and the square in front of it belongs to his knight. The engine goes from a pawn and a half for White to level.', line: 'cxb5 cxb5 Qe3 Bxf3 Qxf3 Nd5', ann: ['R:b7>f3'] },
        { san: 'c5', verdict: 'good', text: 'The pawn goes past and attacks the queen. The tension is over, but on your terms: the pawn on c6 is fixed where it stands, and the bishop behind it stays shut in. The engine keeps White a pawn and a half ahead.', line: 'c5 Qa7 a4', ann: ['G:c4>c5', 'R:b7'] },
        { san: 'a4', verdict: 'best', text: 'Leave the tension and add to it: a second pawn attacks b5. If Black takes either pawn, you take back with the b-pawn and the b-file opens in front of his queen and bishop. If he does nothing, the choice of moment stays with you. The engine keeps White a pawn and a half ahead, and more if Black takes.', line: 'a4 bxc4 bxc4', ann: ['G:a2>a4', 'Y:b5'] },
      ],
    },
    {
      kind: 'explain', title: 'Look at the recapture',
      beats: [
        b('An exchange is two moves: your capture and his recapture. The mistake is to judge it by the first.'),
        b('Ask what his recapture does for him. Here it opened the diagonal of his worst piece. In other positions it opens a file for a rook, or brings a pawn toward the centre, or develops a piece.'),
        b('Then run the exchange the other way round. If he takes, what does my recapture do for me? When the answer is something good, he will not take, and the tension can stand for as long as you like.'),
        b('A tension is seldom equal. Usually one side’s recapture is the useful one, and that side wants the other to take first.'),
      ],
    },
    {
      kind: 'move', title: 'His recapture',
      fen: FILE,
      prompt: 'From a game the engine played against itself. You are White and material is level. Your pawn on d5 and his pawn on c6 can take each other, and your king is still in the centre. Before you move, ask what each recapture would do.',
      accept: [
        { san: 'O-O', text: 'You castle and leave the pawns alone. If Black takes on d5 himself, the engine has White more than a pawn ahead, so he is not going to. You lose nothing by waiting.', grade: 'best' },
        { san: 'Rd1', text: 'A useful move that leaves the pawns alone. The engine rates castling slightly higher, but the decision that mattered was not to take.', grade: 'good' },
      ],
      wrong: [
        { san: 'dxc6', text: 'Look at his recapture. The b-pawn takes back, and two things have changed in his favour. His rook on b8 now looks down an open file at your pawn on b2. And his new pawn on c6 guards d5, so your knight cannot use the square your pawn has just left. The engine goes from slightly better for White to nearly two pawns for Black.', tag: 'pawn-structure', line: 'dxc6 bxc6' },
      ],
      otherwise: 'The pawns on d5 and c6 can stay as they are. Find a useful move that leaves them alone. Which of your pieces is not yet where it belongs?',
      hints: ['If you take on c6, which pawn takes back, and what opens behind it?', 'Your king is still on e1.', 'O-O.'],
      check: 'top',
    },
    {
      kind: 'move', title: 'A pawn that is doing a job', orient: 'b',
      fen: JOB,
      prompt: 'From a game the engine played against itself. You are Black and material is level. Your pawn on e4 and his pawn on f3 can take each other. Look at White’s bishop on f1 before you decide.',
      accept: [
        { san: 'b5', text: 'You leave the pawn where it is. White’s bishop on f1 has no move at all, shut in by its own pawns on e2 and g2, and you have done nothing to help it. Next the knight goes to c2, where it attacks the pawn on a3. The engine puts Black about two pawns ahead.', grade: 'best' },
        { san: 'Nc2+', text: 'The knight checks and attacks the pawn on a3, and the pawn on e4 stays where it is. The engine rates this as highly as any move.', grade: 'best' },
        { san: 'Be6', text: 'The bishop attacks the rook on a2, and the pawn on e4 stays where it is. The engine rates this about as highly as the pawn move.', grade: 'good' },
      ],
      wrong: [
        { san: 'exf3', text: 'You have spent a move solving White’s problem. Whichever pawn takes back, his bishop comes to life: if the g-pawn takes it has h3, and if the e-pawn takes it has the whole diagonal to a6. The engine goes from two pawns for Black to level.', tag: 'pawn-structure', line: 'exf3 gxf3' },
      ],
      otherwise: 'The pawn on e4 should stay where it is. Now find work for your other pieces: the knight has a check, and the queenside pawns can advance.',
      hints: ['How many moves does the bishop on f1 have?', 'What would it have after an exchange on f3?', 'Leave the pawn. b5, or the knight check on c2.'],
      check: 'top',
    },
    {
      kind: 'explain', title: 'If he takes instead', orient: 'b',
      fen: JOB,
      beats: [
        b('Run the exchange the other way. If White takes on e4, your bishop takes back and stands in the middle of the board, and his bishop on f1 is still shut in.', 'G:f5>e4', 'R:f1'),
        b('So his capture helps you, and your capture helps him. Neither side should take, and it is White who suffers while nobody does.'),
        b('That is the test for keeping a tension: whose pieces are better placed while it lasts? If they are yours, every move it lasts is in your favour.'),
      ],
    },
    {
      kind: 'candidates', title: 'Two tensions and a third way',
      fen: PUSH,
      prompt: 'From a game the engine played against itself. You are White, material is level, and the kings are on opposite sides. Two of your pawns are in contact with his: g4 with h5, and d4 with e5. Look at both exchanges, and at the push.',
      moves: [
        { san: 'gxh5', verdict: 'mistake', text: 'The knight takes back and stands on h5, on its way to f4. You have exchanged one of your attacking pawns for a move that improved his knight. The engine calls it level.', line: 'gxh5 Nxh5', ann: ['R:f6>h5'] },
        { san: 'dxe5', verdict: 'mistake', text: 'The d-pawn takes back. The centre is fixed, and his knight on d7 has the square c5. The engine calls it level.', line: 'dxe5 dxe5 h4 Nc5', ann: ['R:d7>c5'] },
        { san: 'g5', verdict: 'best', text: 'The pawn goes past and attacks the knight, which has to go back to h7 or g8. His pieces have less room, your pawns stand two ranks further up, and the tension in the centre is still there for later. The engine puts White nearly a pawn and a half ahead.', line: 'g5 Nh7 h4', ann: ['G:g4>g5', 'R:f6'] },
      ],
    },
    {
      kind: 'explain', title: 'When pushing past is right',
      beats: [
        b('Pushing past ends a tension without an exchange. Nothing opens. What changes is space, and often a piece has to move.'),
        b('Push when the pawn gains something as it goes. Here it drove a knight to the edge. In the first position it attacked the queen and fixed the pawn in front of a bishop.'),
        b('Be slower with it when a closed position would suit the other side. A push cannot be taken back any more than a capture can.'),
      ],
    },
    {
      kind: 'move', title: 'Now release',
      fen: RELEASE,
      prompt: 'From a game the engine played against itself. You are White, material is level, and Black has not castled. Your pawn on d5 is attacked by two pawns and guarded once. You can take on e6, take on c6, push to d6, or support the pawn. Compare the recaptures.',
      accept: [{ san: 'dxe6', text: 'You take the e-pawn, so that it is the f-pawn that has to take back. Then Black has two e-pawns on one file with no pawn on either side of them, the pawn on f7 has left his king, and the d-file is open for your rook. The engine puts White nearly two pawns ahead.', grade: 'best' }],
      wrong: [
        { san: 'dxc6', text: 'Look at the recapture: his b-pawn comes to c6, toward the centre, where it guards d5. His f-pawn stays at home in front of the king. You have ended the tension and damaged nothing. The engine gives White less than half a pawn.', tag: 'pawn-structure', line: 'dxc6 bxc6' },
        { san: 'd6', text: 'The pawn goes past and is cut off from your other pawns. Black castles and brings his rooks to the d-file, and the pawn is a worry to you, not to him. The engine calls it about level.', tag: 'pawn-structure', line: 'd6 O-O' },
      ],
      otherwise: 'The pawn on d5 is attacked twice and guarded once, and the engine finds nothing better than about level for any move that leaves the tension standing. This is the moment to end it. By which capture?',
      hints: ['If you take on e6, which pawn takes back, and what do his pawns look like then?', 'If you take on c6, which pawn takes back?', 'dxe6.'],
      reply: { move: 'fxe6', beats: [b('Black takes back. His pawns on e6 and e5 stand one behind the other with no neighbours, and there is no pawn left on f7.', 'R:e6', 'R:e5')] },
      check: 'unique',
    },
    {
      kind: 'explain', title: 'When to release',
      beats: [
        b('Here releasing was right, because one of the two recaptures hurt Black.'),
        b('**Release when his recapture damages him.** It doubles or isolates his pawns, or takes a pawn away from his king.'),
        b('**Release when the tension cannot be held.** Your pawn is attacked more often than it is guarded, or his capture would be good for him and you cannot prevent it.'),
        b('**Release when the open line is yours to use at once.** Your rooks are already on the file and there is something on it to attack.'),
        b('Without one of these, the side that takes first usually gives something away.'),
      ],
    },
    {
      kind: 'choice', title: 'The test',
      prompt: 'Your pawn and his attack each other, and nothing forces you to decide yet. What is the first thing to work out?',
      options: [
        { text: 'What his recapture would do for him, and what mine would do for me if he took.', correct: true, why: 'An exchange is judged by its second move. If his recapture helps him, do not take. If your recapture would help you, he will not take either, and you can wait.' },
        { text: 'Whether my capture wins a move.', why: 'Sometimes it does, and that goes on the list. In the first position the capture won nothing and gave Black his bishop.' },
        { text: 'Which of the two pawns is worth more.', why: 'They are both pawns. What differs is what stands behind each of them and what the recapture opens.' },
      ],
      hints: ['An exchange of pawns is two moves. Which of them decides?'],
    },
    {
      kind: 'reason', title: 'In your own words',
      fen: BISHOP,
      prompt: 'This is the first position again. Explain why White should not take on b5, and name a better move.',
      ideas: [
        { label: 'Black takes back with the c-pawn', keywords: ['c-pawn', 'cxb5', 'recapture', 'takes back', 'take back'] },
        { label: 'That opens the diagonal of the bishop on b7', keywords: ['b7', 'bishop', 'diagonal', 'opens', 'frees'] },
        { label: 'The bishops are exchanged and the d-pawn is left alone', keywords: ['exchange', 'isolated', 'd-pawn', 'd4', 'd5', 'alone'] },
        { label: 'Better is to keep the tension with the a-pawn', keywords: ['a4', 'a-pawn', 'keep', 'second'] },
        { label: 'Or to push past and fix the pawn on c6', keywords: ['c5', 'push', 'past', 'shut', 'fixed', 'c6'] },
      ],
      model: 'If White takes on b5, Black takes back with the c-pawn, and that opens the long diagonal for his bishop on b7, which was shut in behind the pawn on c6. The bishop exchanges itself for the one on f3, and White’s d-pawn is left alone with a knight in front of it. White should keep the tension and add to it with the a-pawn, or push the c-pawn past, which attacks the queen and keeps the bishop shut in.',
    },
    {
      kind: 'review', title: 'What to keep',
      principle: 'An exchange of pawns is two moves, yours and his, and it cannot be taken back. Judge it by the recapture. Keep the tension while your pieces are the better placed for it, push past when the pawn gains something on the way, and release when his recapture hurts him or the tension cannot be held.',
      points: [
        'Three answers to every tension: take, push past, keep.',
        'Ask what his recapture does for him: a diagonal, a file, a centre pawn, a developing move.',
        'Run it the other way: if my recapture would be good for me, he will not take, and I can wait.',
        'Whose pieces are better while the tension lasts? If yours, keep it, or add to it.',
        'Release when the recapture damages him, when the tension cannot be held, or when the open line is yours at once.',
      ],
      exceptions: [
        'In four of these five positions the right move was not to take. That reflects what was found: in the engine games searched for the practice set of this lesson, positions where it was clearly right not to exchange the pawns (to keep the tension or to push past) outnumbered those where exchanging them was clearly right by more than seven to one (82 against 11).',
        'The positions were chosen because the engine rates the right choice at least a pawn above the wrong one. Often the difference is small, and then the case for keeping the tension is only that it keeps the choice.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'When pawns attack each other, taking first is the active move.', reality: 'In the first three positions the capture cost between one and a half and two pawns by the engine’s count. The side that took had opened a bishop, a file or a diagonal for the other.' },
    { myth: 'An exchange of pawns is an even trade, so it cannot matter much.', reality: 'The pawns are equal. The recaptures are not. In the last position one recapture left Black with a sound centre and the other with two isolated pawns on one file.' },
    { myth: 'Tension is uncomfortable and should be resolved.', reality: 'It is uncomfortable for the side whose pieces are worse while it lasts. If that is the other side, every move it lasts is a move in your favour.' },
  ],
  takeaways: [
    'Take, push past, or keep.',
    'Judge the recapture, not the capture.',
    'Run the exchange both ways.',
    'Keep it while your pieces are better.',
    'Release when the recapture hurts him.',
  ],
  practice: { themes: ['expert-tension'], count: 6, note: 'Positions with a pawn of each side attacking the other. The two answers come in turn as far as the bank allows: do not exchange the pawns (keep the tension or push past), or exchange them now. The bank holds many more of the first kind. Not explained by hand: after your answer you see the line after the exchange and the line without it.' },
  related: ['b4-m2-transformations', 'b4-m5-critical', 'b5-m2-unclear'],
});

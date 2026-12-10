import { b, defineLesson } from './_dsl';

export default defineLesson({
  id: 'b3-m2-prophylaxis', band: 3, module: 'b3-m2', order: 9,
  title: 'Prophylaxis: stopping the idea before it is a threat',
  summary: 'In the first two stages you learned to ask what your opponent is threatening. Strong players ask a wider question: what does he want? A prophylactic move stops a plan, a pawn break or a sacrifice one move before it exists, and it is how good positions are kept good. Learn to find the opponent’s best idea, and to decide whether to prevent it or to get on with your own.',
  objectives: [
    'Before choosing a move, work out what the opponent would play if it were his turn',
    'Stop a sacrifice you recognise one move before it works, with a move that also helps your own position',
    'Prevent the pawn break that would free the opponent’s game',
    'With a lasting advantage, remove the opponent’s counterplay first and collect afterwards',
    'Tell a real idea from an imaginary one, so that prevention does not turn into passivity',
  ],
  concepts: ['strategy.prophylaxis', 'thinking.opponent-plan', 'planning.threats'],
  prerequisites: ['b3-m2-colour-complex'],
  minutes: 30, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'A wider question', orient: 'b',
      fen: 'rnbq1rk1/pppn1ppp/4p3/3pP3/1b1P4/2NB1N2/PPP2PPP/R1BQK2R b KQ - 0 1',
      beats: [
        b('You have seen this position before, in the second stage, with White to move. It was the model position for the bishop sacrifice on h7: the bishop takes with check, the knight comes to g5 with check, the queen follows to h5, and Black is mated or loses his queen.', 'R:d3>h7', 'R:f3>g5', 'R:d1>h5'),
        b('This time it is **Black** to move. Nothing is attacked. No black piece is hanging. If you ask only “what is he threatening to take?”, the answer is nothing, and you will play the natural move of the opening and lose.'),
        b('The right question is wider: **if it were his move, what would he do?** Here the answer is the sacrifice. Once you have seen that, your move has to do something about it.'),
        b('A move that stops the opponent’s idea before it has become a threat is called **prophylaxis**. The word means prevention. It is the same habit as the blunder check, pointed one move further ahead.'),
      ],
    },
    {
      kind: 'candidates', title: 'One move early', orient: 'b',
      prompt: 'You are Black. You know what White wants. Compare three moves.',
      moves: [
        { san: 'f6', verdict: 'best', text: 'The pawn attacks e5, the pawn that drove your knight away from f6 and made the sacrifice possible. It also frees the f7 square, so that the rook can defend h7 along the second rank and the king has somewhere to go. The sacrifice no longer works, and Black has started his own play in the centre with the same move.', line: 'f6 h4 fxe5 dxe5', ann: ['G:f7>f6', 'R:f6>e5'] },
        { san: 'h6', verdict: 'good', text: 'Simple and solid. The sacrifice needs the knight to reach g5 with check, and now that square is guarded. The cost is a small weakness in front of the king, and the move does nothing else for Black’s position, which is why the engine prefers the other pawn move.', ann: ['G:h7>h6', 'R:g5'] },
        { san: 'c5', verdict: 'mistake', text: 'The natural break in this opening, and the move most players would make without thinking. White sacrifices on h7 at once and everything works exactly as it did in the second stage.', line: 'c5 Bxh7+ Kxh7 Ng5+ Kg8 Qh5', ann: ['R:d3>h7'] },
      ],
    },
    {
      kind: 'explain', title: 'What a good preventive move looks like',
      beats: [
        b('Look again at the two moves that stopped the sacrifice. Both were prophylaxis. One of them only prevented. The other prevented **and** did something for Black: it attacked the centre and gave his pieces room.'),
        b('That is the mark of the best prophylactic moves. They are not purely defensive. They stop the opponent’s idea with a move you were glad to play anyway.'),
        b('So the routine for a quiet position gets one more line. Make your list of imbalances, find your plan, and then, before you play the first move of it, ask: what does he want? If the answer is dangerous, look first for a move that stops it and helps your plan as well.'),
      ],
    },
    {
      kind: 'explain', title: 'Stopping a pawn break',
      fen: '1.d4 Nf6 2.c4 c5 3.d5 e6 4.Nc3 exd5 5.cxd5 d6 6.e4 g6 7.Nf3 Bg7 8.Be2 O-O 9.O-O a6',
      beats: [
        b('Prophylaxis is not only about sacrifices. More often what the opponent wants is a pawn break, and you learned in this module how much a break can change.'),
        b('This is a Modern Benoni. White has more space in the centre and a pawn on d5 that cramps Black. Black has a majority on the queenside: three pawns against two.', 'G:d5', 'B:a6', 'B:b7', 'B:c5'),
        b('Black’s last move was the a-pawn to a6. Ask the question: what does he want? He wants to play the b-pawn to b5. His majority starts to roll, his bishop and rook get the squares behind it, and your knight on c3 is going to be chased by a pawn.', 'P:b7>b5', 'R:b5>b4'),
      ],
    },
    {
      kind: 'candidates', title: 'Before it happens',
      prompt: 'You are White. Black is ready to push his b-pawn. Compare three moves.',
      moves: [
        { san: 'a4', verdict: 'best', text: 'The pawn guards b5, and Black’s break is off for the foreseeable future. His queenside majority has been stopped by one move, and White can turn to his own plans in the centre with nothing to worry about on that wing.', line: 'a4 Bg4 Bf4', ann: ['G:a2>a4', 'R:b5'] },
        { san: 'Qc2', verdict: 'inferior', text: 'A normal developing move that ignores the question. Black plays the break, and from now on White has to reckon with the b-pawn in everything he does.', line: 'Qc2 b5 Be3 Nbd7', ann: ['R:b7>b5'] },
        { san: 'Nd2', verdict: 'mistake', text: 'A standard regrouping in this opening, a move too early. Black breaks at once, the pawn goes on to b4 and chases the knight home, and it is Black who has the initiative.', line: 'Nd2 b5 a4 b4', ann: ['R:b7>b5', 'R:b5>b4'] },
      ],
    },
    {
      kind: 'explain', title: 'Do not hurry', orient: 'b',
      fen: '3q2k1/pp1r1ppp/4p3/3r4/3P4/4Q3/PP1R1PPP/3R2K1 b - - 0 1',
      beats: [
        b('Here is a constructed position very like one you met in the lesson on the isolated pawn. Black has all three heavy pieces on the weak pawn, and White has all three defending it. The engine gives Black about a pawn and a half.', 'R:d4'),
        b('In that lesson the e-pawn advanced to attack the pinned pawn a fourth time, and won it. The same move is here. But one thing is different: the white queen stands on the e-file. And Black’s king has no square to go to if a heavy piece arrives on his back rank.', 'Y:e3', 'R:g8', 'R:e8'),
        b('When you have a lasting advantage, the opponent is not going to out-play you by force. All he has is counterplay: a trick, a check, a break. So before collecting anything, ask the question. What would White do if he had a free move? And what does my winning move allow?'),
      ],
    },
    {
      kind: 'candidates', title: 'First the king, then the pawn', orient: 'b',
      prompt: 'You are Black, with all the pressure. Compare three moves.',
      moves: [
        { san: 'g6', verdict: 'best', text: 'A square for the king. It wins nothing and attacks nothing, and it is the engine’s first choice, because it takes away the only thing White had: tricks on the back rank. The pawn on d4 is as weak as it was a move ago and can be collected later.', ann: ['G:g7>g6', 'G:g7'] },
        { san: 'e5', verdict: 'inferior', text: 'The right idea, played before the position was ready for it. White moves a rook to the e-file, and now taking on d4 with the pawn would be a disaster: the white queen checks on e8 and it is mate on the back rank. Black has to waste time covering that, and half his advantage has gone.', line: 'e5 Re2 f6 Qb3', ann: ['R:e6>e5', 'R:e3>e8'] },
        { san: 'Rxd4', verdict: 'mistake', text: 'Three attackers against three defenders. You counted this one in the earlier lesson: the side that starts the captures loses the last piece.', line: 'Rxd4 Rxd4 Rxd4 Qxd4', ann: ['R:d5>d4'] },
      ],
    },
    {
      kind: 'sequence', title: 'The trick that was waiting', orient: 'b',
      fen: '3q2k1/pp1r1ppp/4p3/3r4/3P4/4Q3/PP1R1PPP/3R2K1 b - - 0 1',
      beats: [b('This is what the quiet king move was for. Watch what happens if Black pushes the e-pawn at once and then takes the pawn he came for.')],
      moves: [
        { san: 'e5', text: 'The fourth attacker.', ann: ['R:e5>d4'] },
        { san: 'Re2', text: 'The rook steps onto the e-file behind the queen.', ann: ['G:d2>e2'] },
        { san: 'exd4', text: 'Black takes the pawn, and opens the e-file.', ann: ['R:e5>d4'] },
        { san: 'Qe8+', text: 'The queen gives check on the back rank.', ann: ['R:e3>e8'] },
        { san: 'Qxe8', text: 'The queen must take.' },
        { san: 'Rxe8#', text: 'Checkmate. With the king already able to step to g7, none of this would have existed.', ann: ['R:e8>g8'] },
      ],
    },
    {
      kind: 'explain', title: 'Why did he allow that?', orient: 'b',
      fen: '2kr1b1r/1p1b1pq1/p1n4p/1Np1p1p1/Q1P5/3PP1PP/PP1N2B1/R3R1K1 b - - 1 16',
      beats: [
        b('This position is from a practice game, with Black to move. Black stands well: he has the two bishops and his pawns are advancing on the kingside. And White has just put a knight on b5, where the a-pawn can take it.', 'Y:b5', 'B:a6>b5'),
        b('When the opponent leaves something to be taken, the prophylactic question has a special form: **why could he afford that?** Look at what his pieces are aiming at before you look at what yours can capture.'),
        b('The white queen stands on the a-file, behind that knight. The white bishop on g2 looks all the way down the long diagonal to b7. And your king is on c8, next to both.', 'R:a4>a8', 'R:g2>b7', 'Y:c8'),
      ],
    },
    {
      kind: 'move', title: 'Make the capture safe', orient: 'b',
      prompt: 'You are Black. The knight on b5 cannot be taken yet. Find the quiet move that changes that.',
      accept: [{ san: 'Kb8', text: 'The king steps off the square where everything was aimed. It now guards a8 and b7 itself, so the open a-file leads nowhere, and next move the knight really is attacked. One quiet king move, and White’s whole idea has gone.', grade: 'best' }],
      wrong: [
        { san: 'axb5', text: 'This is what White was hoping for. He takes back with the c-pawn, which attacks your knight on c6, and the knight cannot move without letting the white queen in at a7 or a8, next to your king. The file you have just opened leads straight to it.', tag: 'missed-threat', line: 'axb5 cxb5 Nb8 Qa7' },
        { san: 'f5', text: 'Getting on with your own attack without asking what the knight is doing on b5. White exchanges on c6 and the knight jumps into a7 with check.', tag: 'missed-threat', line: 'f5 Bxc6 Bxc6 Na7+' },
      ],
      otherwise: 'That does not deal with what White is aiming at. Your king stands on the same lines as his queen and bishop. Is there a safer square for it one step away?',
      hints: ['If you take the knight, the a-file opens. What stands at the end of it?', 'The squares a8 and b7 need a defender. Which black piece could guard both?', 'Kb8.'],
      check: 'top',
      ex: {
        quick: 'The king steps aside to guard a8 and b7, and now the knight on b5 really is attacked.',
        purpose: 'To take the point out of White’s idea before accepting what he offers.',
        opponent: 'White wanted the a-file opened with his queen on it and his bishop aimed at b7.',
        pattern: 'King castled long, enemy queen on the a-file and bishop on the long diagonal: Kb8 before anything else.',
        thinking: 'When something is left to be taken, ask why. Then look for the move that removes the reason. Very often it is a small move by the king.',
        exceptions: 'If the free piece really is free, take it. The question is asked in order to be answered, not in order to be afraid.',
      },
    },
    {
      kind: 'choice', title: 'How much is enough?',
      prompt: 'Which of these is the right attitude to preventive moves?',
      options: [
        { text: 'Make them whenever possible. A move that stops something can never be bad.', why: 'A move that stops something the opponent was never going to do is a wasted move, and a position full of wasted moves is a passive one. Each preventive move has to answer a real idea.' },
        { text: 'Find the opponent’s best idea first. If it is dangerous, stop it, if possible with a move that also helps me. If it is not, carry on with my own plan.', correct: true, why: 'Right. Prophylaxis starts with a concrete answer to “what does he want?”. Sometimes the answer is “nothing much”, and then your own plan is the best prevention there is.' },
        { text: 'Never make them. The best defence is attack.', why: 'In this lesson the attacking move lost to a sacrifice, allowed a pawn break, walked into a back-rank mate and opened a file onto its own king. The attack has to still be there after his reply.' },
        { text: 'Only when I am worse and have to defend.', why: 'It matters most when you are better. A lasting advantage is lost through the one bit of counterplay you allowed, far more often than through bad attacking moves.' },
      ],
      hints: ['What question did every example in this lesson start with?'],
    },
    {
      kind: 'review', title: 'Prophylaxis',
      principle: 'Before every quiet move, ask what the opponent would do if it were his turn. If his idea is dangerous, stop it before it becomes a threat, and prefer the move that also improves your own position.',
      points: [
        'The question is wider than “what is attacked?”. It is “what does he want?”',
        'Patterns you know, such as the sacrifice on h7, should be seen one move before they work.',
        'A pawn break is the most common thing to prevent. One pawn move on the wing can stop a whole plan.',
        'With a lasting advantage, remove the counterplay first. The weak pawn will wait.',
        'When something is left to be taken, ask why he could afford it.',
        'The best preventive moves do two jobs.',
      ],
      exceptions: [
        'Do not prevent what is not there. If his best idea is harmless, play your own.',
        'If you can carry out your plan faster than he can carry out his, calculate the race. Sometimes the direct move is right.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'Prophylaxis means playing defensively.', reality: 'It means taking away the opponent’s best idea so that you can carry out your own without interruption. The strongest attacking players do it constantly.' },
    { myth: 'If nothing is attacked, I can play whatever I like.', reality: 'Sacrifices and pawn breaks come from positions in which nothing is attacked yet. That is exactly when the question has to be asked.' },
    { myth: 'A quiet move like a king step or a pawn to g6 loses time.', reality: 'If it removes the only counterplay the opponent has, it gains more time than it costs: every move after it can be played without calculating his tricks.' },
  ],
  takeaways: [
    'What would he do if it were his move?',
    'Stop it one move early, with a useful move if you can.',
    'When you are better: counterplay first, collecting second.',
    'When something is offered, ask why.',
  ],
  practice: { themes: ['defence'], count: 8, note: 'In each position your opponent threatens something, and only one move meets it. Work out what he wants before you look for your reply.' },
});

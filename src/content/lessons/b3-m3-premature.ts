import { b, defineLesson } from './_dsl';

export default defineLesson({
  id: 'b3-m3-premature', band: 3, module: 'b3-m3', order: 7,
  title: 'When an attack is premature',
  summary: 'Most lost attacks were not bad ideas. They were good ideas played a move or two too early: before the defender had been removed, before enough pieces had arrived, or before the centre was secure. Learn the signs, learn what a failed attack costs, and learn the short list of questions that tells you whether to strike now or to prepare for one more move.',
  objectives: [
    'Check a sacrifice in front of the king for the defender that simply takes the piece',
    'Ask what follows the sacrifice, and whether the next piece arrives with a threat',
    'Look at the centre before advancing pawns on the wing, and expect a counter-blow there',
    'Name what a failed attack leaves behind: lost material, misplaced pieces, advanced pawns',
    'Choose the preparing move when one of the answers is “not yet”',
  ],
  concepts: ['attack.premature', 'attack.count', 'strategy.central-breaks'],
  prerequisites: ['b3-m3-batteries'],
  minutes: 28, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'The right idea, too soon',
      fen: 'r1bqr1k1/p2nbppp/2p2n2/1p1p2B1/3P4/2NBP3/PPQ1NPPP/2KR3R w - - 0 11',
      beats: [
        b('This position is from a practice game. The kings have castled on opposite wings, so White means to attack on the kingside. Everything in the last six chapters says that he should.'),
        b('And he has a battery already: queen and bishop on the diagonal to h7. The bishop could take on h7 with check this very move.', 'G:c2>h7', 'G:d3>h7'),
        b('Before any sacrifice in front of the king, you have learned to ask who defends the square. Look at h7. The king defends it. So does the knight on f6.', 'B:f6>h7', 'B:g8>h7'),
        b('In the second stage you learned the conditions for the bishop sacrifice on h7, and the first of them was that no knight could take on h7 or come back to f6. That condition is not met. The idea is right for this kind of position. It is not right yet.'),
      ],
    },
    {
      kind: 'candidates', title: 'Strike or prepare?',
      prompt: 'You are White. Compare three moves.',
      moves: [
        { san: 'h4', verdict: 'best', text: 'The storm begins. The h-pawn supports the bishop on g5, so that if Black ever takes the bishop with a pawn, the h-file opens for the rook. The other rook will come to the g-file behind the pawns. Nothing has been given up, and the sacrifice on h7 is still there for later, when the knight on f6 has been driven off or exchanged.', line: 'h4 h6 f3 Nb6', ann: ['G:h2>h4', 'G:d1>g1'] },
        { san: 'Kb1', verdict: 'good', text: 'A quiet move that takes the king off the c-file before Black’s pawns open it. The engine rates it level with the pawn move. In an opposite-castling race, one move like this is often well spent before the pawns go.', line: 'Kb1 h6 h4', ann: ['G:c1>b1'] },
        { san: 'Bxh7+', verdict: 'mistake', text: 'The knight takes the bishop, and that is all. There is no check on g5 to follow, no queen on the h-file, and the other bishop is now attacked twice. White has given a piece for a pawn, and the engine puts him more than five pawns behind.', line: 'Bxh7+ Nxh7 Bxe7 Qxe7', ann: ['R:d3>h7', 'B:f6>h7'] },
      ],
    },
    {
      kind: 'choice', title: 'What was missing',
      prompt: 'Queen and bishop were both aimed at h7. Why did the sacrifice fail?',
      options: [
        { text: 'White did not have enough pieces on the kingside.', why: 'He had few, which is a reason to wait. But the direct reason is simpler: one defender could take the bishop and stay exactly where it was.' },
        { text: 'A defender could take the sacrificing piece without being drawn away from anything. The knight took on h7, and the shield was as good as before.', correct: true, why: 'Right. A sacrifice on the shield is meant to drag the king out or to remove a guard. If a knight can make the capture instead of the king, neither happens. First drive the knight off, with a pawn or an exchange, and then look at the sacrifice again.' },
        { text: 'Sacrifices on h7 only work for the side that castled kingside.', why: 'Where your own king lives has nothing to do with it. Count the attackers and defenders of the square.' },
      ],
      hints: ['Which black piece took the bishop?'],
    },
    {
      kind: 'explain', title: 'Three pieces, and still no', orient: 'b',
      fen: 'r3r1k1/5pp1/2pb1q1p/p4b2/8/1PP1BQ2/1P2BPPP/R4RK1 b - - 1 21',
      beats: [
        b('Another practice game. You are Black, a pawn down, with two fine bishops and a queen on the side of the board where the white king lives. Three pieces: the rule of thumb from the first chapter says that is enough to think about an attack.', 'G:d6>h2', 'G:f5', 'G:f6'),
        b('The bishop can take on h2 with check. The pawn is defended only by the king, so this time no knight can spoil it.', 'R:d6>h2'),
        b('Now ask the question from the chapter on the pawn shield: **what follows, and does it come with check?** After the king takes, your queen can check on h4, and the king steps back to g1. And then?', 'Y:h4', 'Y:g1'),
        b('Then nothing. You have no knight to bring to g4, and a rook would need two more moves to reach the h-file, which is two moves for White to defend. Your queen and one bishop are facing White’s queen and two bishops, all of them standing next to their king. The sacrifice removes a pawn, and the count after it is two against three.', 'B:f3', 'B:e2', 'B:e3'),
      ],
    },
    {
      kind: 'candidates', title: 'Count after the sacrifice', orient: 'b',
      prompt: 'You are Black. Compare three moves.',
      moves: [
        { san: 'Qg6', verdict: 'best', text: 'The queen steps out of the line of White’s queen and takes up a post on the g-file, aimed at g2. No piece has been given up, the bishops keep their diagonals, and Black can bring a rook into the game next. The engine says White’s extra pawn is worth a little less than a pawn.', line: 'Qg6 Rfe1 Be4', ann: ['G:f6>g6', 'G:g6>g2'] },
        { san: 'Bxh2+', verdict: 'mistake', text: 'One check, one more check, and the attack is over. The king goes back to g1 behind his three pieces, and Black is a bishop down. The engine’s verdict moves by more than four pawns.', line: 'Bxh2+ Kxh2 Qh4+ Kg1', ann: ['R:d6>h2'] },
        { san: 'Be4', verdict: 'mistake', text: 'This attacks the queen and forgets that she can simply take yours. After the exchange your pawns in front of the king are broken, your attacking pieces have been reduced to bishops, and White is a pawn up in an ending.', line: 'Be4 Qxf6 gxf6', ann: ['R:f3>f6'] },
      ],
    },
    {
      kind: 'explain', title: 'What a failed attack costs',
      beats: [
        b('It is tempting to think that an attack which fails has at least done no harm. It nearly always has.'),
        b('**The material.** A piece given up is still given up after the attack has stopped. In both games above, the sacrifice lost the game on the spot.'),
        b('**The pieces.** Pieces that went to the kingside to attack are on the kingside when the game moves elsewhere. A queen on h6 or a rook on h3 can take three moves to come back.'),
        b('**The pawns.** Pawns do not move backwards. The g-pawn and h-pawn that went forward to open lines have left holes behind them, and if they were in front of your own king, the holes are in your own shelter.'),
        b('So the question before an attack is not only whether it might work. It is what the position will look like if it does not.'),
      ],
    },
    {
      kind: 'explain', title: 'The centre comes first',
      fen: '1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 e6 6.Be2 Be7 7.O-O O-O 8.f4 Nc6 9.Be3 a6',
      beats: [
        b('This is a well-known position from the Sicilian Defence. Both sides have castled on the kingside. White has more space, and his f-pawn has already advanced. Many players here want to throw the g-pawn forward as well and drive the knight from f6.', 'G:g2>g4', 'Y:f6'),
        b('Look at the centre first. Black has two pawns side by side on d6 and e6, and neither is fixed. Either of them can advance and strike at White’s centre in one move.', 'B:d6', 'B:e6'),
        b('There is an old rule about this: **an attack on the wing is best answered by a blow in the centre.** A wing attack takes several moves, and it takes pieces and pawns away from the middle. If the centre can be opened while they are away, the lines that open lead to the attacker’s own king.'),
      ],
    },
    {
      kind: 'candidates', title: 'Is the centre secure?',
      prompt: 'You are White. Both kings are on the kingside, and Black’s centre pawns are free to move. Compare three moves.',
      moves: [
        { san: 'Qe1', verdict: 'best', text: 'The queen heads for g3, where she will look at the black king from behind White’s own pawns. Nothing has been loosened. This is how the attack is usually prepared in this opening.', line: 'Qe1 Nxd4 Bxd4 b5', ann: ['G:d1>e1', 'G:e1>g3'] },
        { san: 'Kh1', verdict: 'good', text: 'The king steps off the diagonal that Black’s pieces might use later. A small, careful move that keeps every option. The engine sees nothing between this and the queen move.', line: 'Kh1 Nxd4 Qxd4', ann: ['G:g1>h1'] },
        { san: 'g4', verdict: 'inferior', text: 'The pawn leaves the king’s side with the centre still open to a counter-blow, and Black gives it at once: he exchanges knights and pushes his e-pawn at the queen and the f-pawn together. The engine’s verdict swings by about a pawn, from a little better for White to a little better for Black, and the pawn on g4 can never go back.', line: 'g4 Nxd4 Qxd4 e5', ann: ['R:g2>g4', 'B:e6>e5'] },
      ],
    },
    {
      kind: 'sequence', title: 'The blow in the centre',
      beats: [b('Watch what happens after the pawn goes to g4.')],
      moves: [
        { san: 'g4', text: 'The wing attack starts.', ann: ['R:g2>g4'] },
        { san: 'Nxd4', text: 'Black exchanges the knight that was watching the centre.', ann: ['B:c6>d4'] },
        { san: 'Qxd4', text: 'The queen takes back, and now she is standing where a pawn can hit her.', ann: ['Y:d4'] },
        { san: 'e5', text: 'The counter-blow. The pawn attacks the queen and the f-pawn at once, and behind it the bishop on c8 is suddenly looking at the pawn on g4. White has to stop attacking and start defending, with his king’s cover already loosened.', ann: ['G:e6>e5', 'G:c8>g4', 'R:g4'] },
      ],
    },
    {
      kind: 'explain', title: 'Five questions',
      beats: [
        b('Put the seven chapters together and you have a short list to run through before you commit to an attack. It takes less time than it sounds.'),
        b('**1. Is his king a target?** In the centre, short of defenders, or with its pawns already moved.'),
        b('**2. Do I have the numbers?** Count attackers and defenders on the square where I mean to break in. Count again as it will stand after any sacrifice.'),
        b('**3. Are there lines, or can I open them?** A hook for a lever, a file for a rook lift, a diagonal for a battery.'),
        b('**4. Is the centre secure?** Closed, or firmly under my control. If he can open it, he will, and my pieces will be on the wing.'),
        b('**5. What does he do next move?** The knight that takes the bishop, the pawn that pushes past, the queen that offers an exchange.'),
        b('If every answer is good, attack, and do not hesitate. If one is not, that answer tells you what the next move should be: bring a piece, drive off the defender, secure the centre. An attack that waits one move is usually still there. A piece given up one move early is not.'),
      ],
    },
    {
      kind: 'choice', title: 'One answer is “not yet”',
      prompt: 'You have a bishop sacrifice on h7 available. Your queen can follow with check, and you have counted three attackers. But his knight can return to f6 after the sacrifice and cover h7. What do you do?',
      options: [
        { text: 'Sacrifice anyway. Three attackers is the rule.', why: 'Three attackers is a rule for when to start looking. The knight coming back to f6 is a concrete defence, and a concrete defence beats a rule of thumb.' },
        { text: 'Give up the idea of attacking and play on the other wing.', why: 'That throws away everything you have built. Only one thing is wrong with the attack, and it can be put right.' },
        { text: 'Find the move that deals with the knight first: a pawn that takes f6 away from it, or a piece that will exchange it. Then look at the sacrifice again.', correct: true, why: 'Right. The list of questions does more than say yes or no. The question that fails tells you what to prepare.' },
      ],
      hints: ['Which of the five questions got the answer “not yet”?'],
    },
    {
      kind: 'review', title: 'Too early',
      principle: 'An attack is premature when the count, the lines or the centre are not ready for it. Preparing costs one move. Attacking too early costs a piece, or leaves pawns and pieces where they can never get back.',
      points: [
        'Before a sacrifice on the shield, look for the defender that can simply take the piece.',
        'Count again as the position will stand after the sacrifice. Three pieces before can be two against three after.',
        'After the sacrifice, the next piece must arrive with check or a threat.',
        'With an open or fluid centre, expect a wing attack to be answered there.',
        'A failed attack leaves lost material, stranded pieces and pawns that cannot retreat.',
        'When one answer is “not yet”, play the move that changes that answer.',
      ],
      exceptions: [
        'When you are clearly losing by quiet means, an attack that probably fails may still be the best practical chance. That is a decision about the game, not about the position.',
        'Preparing has a limit. If he is about to castle, to close the centre, or to bring a defender across, the attack may have to come now or not at all. Count his moves as well as yours.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'If the attack fails, I can always go back to normal play.', reality: 'The piece is gone, the pawns are forward, and the pieces are on the wrong side of the board. A failed attack is usually a lost game.' },
    { myth: 'A good attacker does not hesitate.', reality: 'A good attacker prepares until every answer is yes, and does not hesitate after that.' },
    { myth: 'Three attackers means the sacrifice works.', reality: 'Three attackers means it is worth calculating. The line still has to be checked, starting with the defender’s best reply.' },
  ],
  takeaways: [
    'Who can simply take the piece?',
    'Count again after the sacrifice.',
    'Look at the centre before pushing wing pawns.',
    'One “not yet” tells you what to prepare.',
  ],
  practice: { themes: ['sac-or-not'], count: 10, note: 'Positions from practice games in which a piece can take a pawn in front of the king and be taken back. You are shown the sacrifice and asked whether it works. Half of them do and half do not, by the engine’s verdict at depth 16, and the two answers come equally often for each kind of piece. The feedback shows the count of pieces bearing on the king’s zone and the engine’s line.' },
});

import { b, defineLesson } from './_dsl';

// All four positions are from new games the engine played against itself, found by scripts/add-deep-practice.ts with
// the rules of the drill "Which move first?": the engine's first choice and its follow-up are both quiet moves, the
// follow-up could be played at once, and played at once it is 0.7 of a pawn or more worse.
const PREVENT = 'r1bqrbk1/1p1p1p1p/p3nnp1/2p5/2P1P3/P1NQ1N2/1P2BPPP/R1B2RK1 w - - 0 13';
const BLOCKADE = '8/1r3p1k/4p2p/RP1p4/P1r3Pp/4R2P/5PK1/8 b - - 0 45';
const COVER = 'r3r1k1/1pnq1pb1/6p1/7p/pB1P4/P2QPRP1/1P2N2P/3R2K1 b - - 11 29';
const DIAGONAL = 'r4rk1/1p2p2p/2p3pb/p7/P2P2q1/2B1P3/1PQN1PP1/5RK1 b - - 0 23';

export default defineLesson({
  id: 'b6-m1-first', band: 6, module: 'b6-m1', order: 2,
  title: 'Move-order subtleties: which move first?',
  summary: 'The fifth stage dealt with the order of two forcing moves in a combination. This lesson is about the quiet version, which costs more games: you have a plan of two moves, both good, neither a capture nor a check, and you play them in the wrong order. Between your two moves the opponent has one of his own. Two questions settle the order: which of my moves can he prevent, and which of my moves leaves something that the other would cover?',
  objectives: [
    'Notice when a plan consists of two quiet moves that could be played in either order',
    'Ask of each move whether the opponent can prevent it, and play first the one he can',
    'Ask of each move what it gives up, and play first the move that covers it',
    'Test an order by finding the opponent’s best move in between',
    'Know that the engine’s count is the judge here, and that the reasons are a reading of its lines',
  ],
  concepts: ['planning.move-order', 'calc.move-order'],
  prerequisites: ['b6-m1-deep'],
  minutes: 40, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'Two good moves',
      fen: PREVENT,
      beats: [
        b('You know what you want to do. It takes two moves, and both are good moves. Neither is a capture or a check, so nothing forces the order on you. It is easy to play the one that comes to mind first.'),
        b('But between your two moves the opponent plays one of his. In one order his move is harmless. In the other it stops your second move, or punishes your first. By the engine’s count the difference in the positions of this lesson is between 0.7 of a pawn and 3 pawns, from two moves that are both part of the right plan.'),
        b('Two questions decide almost every case. Which of my two moves can he prevent? And which of my two moves gives something up that the other would cover?'),
      ],
    },
    {
      kind: 'move', title: 'The move he can prevent',
      fen: PREVENT,
      prompt: 'You are White. Two moves belong to the plan here: the pawn to e5, and the knight to d5. Ask of each one: if I play the other move first, can Black stop this one? Then play the move that has to come first.',
      accept: [{ san: 'e5', text: 'The pawn goes first, because Black could stop it and cannot stop the knight. It attacks the knight on f6, which has to go to the edge, and then the knight comes to d5 with nothing in its way.', grade: 'best' }],
      wrong: [
        { san: 'Nd5', text: 'The right move at the wrong moment. Black answers with the pawn to d6, and the pawn on e4 never gets to e5. The engine had White two pawns better. After this it calls the game level.', tag: 'calculation', line: 'Nd5 d6' },
      ],
      otherwise: 'That is neither of the two moves. One of them can be stopped by a single pawn move of Black’s. Which?',
      hints: ['What would Black play to stop the pawn from reaching e5?', 'The pawn on d7 can go to d6. Can anything stop the knight from going to d5?', 'e5.'],
      reply: { move: 'Nh5', beats: [b('The knight has gone to the edge of the board. Now the second move.', 'Y:h5')] },
      check: 'unique', depth: 18,
    },
    {
      kind: 'move', title: 'And then the other',
      prompt: 'The pawn stands on e5. Play the second move of the plan.',
      accept: [{ san: 'Nd5', text: 'The knight stands in the middle of the board, and no black pawn can drive it away. The pawn on e5 keeps Black’s pieces from the squares d6 and f6, and the knight on h5 is short of squares. The engine has White about two pawns better.', grade: 'best' }],
      otherwise: 'The plan had two moves. The first has been played.',
      hints: ['The second move of the plan was a knight move.', 'The knight on c3 goes to the centre.', 'Nd5.'],
      check: 'top', depth: 18,
    },
    {
      kind: 'explain', title: 'The first question',
      beats: [
        b('Which of my two moves can he prevent? The knight’s move to d5 could not be prevented: no black pawn or piece could take the square away. The pawn’s move to e5 could be prevented by one pawn move. So the pawn went first.'),
        b('The rule is simple to say and easy to forget at the board, because the move that cannot be prevented is often the more attractive one. A piece arrives on a fine square at once. But the fine square will still be there a move later, and the other chance will not.'),
      ],
    },
    {
      kind: 'move', title: 'The same question in a rook ending', orient: 'b',
      fen: BLOCKADE,
      prompt: 'You are Black, and White has two passed pawns on the queenside. Two moves belong to your defence: the rook from c4 to b4, in front of the pawns, and the king to g6, on its way to the centre. One of them White can prevent. Play the one that has to come first.',
      accept: [{ san: 'Rb4', text: 'The rook stands in front of the pawns, attacks the one on a4, and takes the square b3 away from White’s rook. Now the king can walk. By the engine’s count the game is level.', grade: 'best' }],
      wrong: [
        { san: 'Kg6', text: 'The king can go to g6 on any move. The rook cannot go to b4 on any move: White’s rook comes to b3, behind the pawn, and the blockade is no longer possible. The engine has White more than a pawn and a half better.', tag: 'calculation', line: 'Kg6 Rb3' },
      ],
      otherwise: 'That is neither of the two moves. Which of them can White make impossible with one rook move?',
      hints: ['Where would the rook on e3 like to stand?', 'Behind the passed pawn, on b3. One of your moves takes that square away.', 'Rb4.'],
      check: 'top', depth: 18,
    },
    {
      kind: 'move', title: 'The move that covers', orient: 'b',
      fen: COVER,
      prompt: 'You are Black. Two moves belong to the plan: the knight to d5, and the pawn to f5. This time ask the second question. What does each move give up, and does the other move cover it? Play the one that has to come first.',
      accept: [{ san: 'Nd5', text: 'The knight goes first. From d5 it guards the square f4, and that is the square the pawn’s advance would hand to White’s knight. With the knight in place the pawn can go to f5 next move. The engine calls the game level.', grade: 'best' }],
      wrong: [
        { san: 'f5', text: 'The pawn no longer guards g6, and White’s knight jumps to f4, where it attacks g6 and h5 together. One of the pawns falls. The engine has White more than a pawn better.', tag: 'calculation', line: 'f5 Nf4 Kh7 Nxh5' },
      ],
      otherwise: 'That is neither of the two moves. Look at the square f4 after each of them.',
      hints: ['After the pawn goes to f5, which square does White’s knight want?', 'The square f4. Which of your two moves guards it?', 'Nd5.'],
      check: 'top', depth: 18,
    },
    {
      kind: 'explain', title: 'The second question',
      beats: [
        b('Which of my two moves gives something up that the other would cover? The pawn’s move to f5 gave up the guard of g6 and with it the square f4. The knight on d5 guards f4. So the knight went first, and then the pawn’s move gave up nothing.'),
        b('The two questions are one question asked from two sides. In both, you play your first move in your head and look for the opponent’s best move in between. In the first case his move stops your second move. In the second case his move punishes your first. Either way, the other order takes his move away.'),
      ],
    },
    {
      kind: 'move', title: 'A check in between', orient: 'b',
      fen: DIAGONAL,
      prompt: 'You are Black, the exchange ahead. Two moves belong to the plan: the queen to e6, and the rook from f8 to f5, on its way to the h-file. Play each first in your head and look for White’s best move in between. Then play the one that has to come first.',
      accept: [{ san: 'Qe6', text: 'The queen goes first. On e6 it stands on the diagonal from b3 to g8, so there is no check there, and it guards the pawn on c6. Then the rook goes to f5. The engine has Black more than a pawn and a half better.', grade: 'best' }],
      wrong: [
        { san: 'Rf5', text: 'The rook has left the back rank, and White’s queen gives check on b3 and takes the pawn on b7 next move, with an attack on the rook on a8. The engine’s count turns round: White is better.', tag: 'calculation', line: 'Rf5 Qb3+ Rf7 Qxb7' },
      ],
      otherwise: 'That is neither of the two moves. After the rook’s move, where can the white queen give check?',
      hints: ['Look at the diagonal from b3 to your king.', 'After the rook’s move the queen gives check on b3, and b7 is not defended. Which of your two moves closes that diagonal?', 'Qe6.'],
      check: 'top', depth: 18,
    },
    {
      kind: 'choice', title: 'At the board',
      prompt: 'You have found a plan of two quiet moves. Both look good, and you cannot see at once why the order should matter. What do you do?',
      options: [
        { text: 'Take each order in turn, play the first move in my head, and look for his best move in between', correct: true, why: 'That is the whole method, and it is short: two positions to look at, one move of his in each. If neither order gives him anything, the order does not matter and you can play either. If one does, you have found it before he did.' },
        { text: 'Play the more active move first', why: 'In two of the four positions of this lesson the more active move was the one that had to wait: the knight’s jump to d5 in the first, the rook’s swing in the last.' },
        { text: 'Play the move that keeps more options open', why: 'A good rule for one move, and it does not answer this question. Here both moves are going to be played. The only thing to decide is what he can do in between.' },
      ],
      hints: ['What is different about the two orders? Only the position in which he has to move.'],
    },
    {
      kind: 'reason', title: 'In your own words',
      prompt: 'Explain the two questions that decide the order of two quiet moves, with one example of each from this lesson.',
      ideas: [
        { label: 'Which of my moves can he prevent', keywords: ['prevent', 'stop', 'can be stopped', 'make impossible'] },
        { label: 'That move is played first', keywords: ['first', 'while it is still possible', 'before he'] },
        { label: 'Which move gives something up', keywords: ['gives up', 'weakens', 'leaves', 'unguarded', 'no longer guards'] },
        { label: 'The move that covers it goes first', keywords: ['covers', 'guards', 'protects', 'closes'] },
        { label: 'Both are tested by his move in between', keywords: ['in between', 'his best move', 'his reply', 'between my two moves'] },
      ],
      model: 'First, which of my two moves can he prevent? That one is played first, while it is still possible: the pawn went to e5 before the knight went to d5, because one pawn move of Black’s would have stopped it. Second, which of my moves gives something up that the other would cover? Then the covering move goes first: the knight went to d5 before the pawn went to f5, because the pawn’s move gave White’s knight the square f4 and the knight on d5 guards it. Both questions are answered the same way, by playing the first move in my head and looking for his best move in between.',
    },
    {
      kind: 'review', title: 'What to keep',
      principle: 'Two quiet moves of one plan are separated by one move of the opponent’s. Play first the move he could prevent, or the move that covers what the other gives up.',
      points: [
        'When a plan has two quiet moves, stop and ask about the order before playing either.',
        'First question: which of the two can he prevent? Play that one first.',
        'Second question: which of the two gives something up? Play the move that covers it first.',
        'The test for both: play the first move in your head and find his best move in between.',
        'The move that cannot be prevented will still be there next move.',
        'If neither order gives him anything, the order does not matter. Do not spend the clock on it.',
      ],
      exceptions: [
        'The positions here were chosen by a program: the engine wants both moves, and rates one order at least 0.7 of a pawn above the other. In most positions with two good moves the order matters less than that, or not at all.',
        'The reasons given are the author’s reading of the engine’s lines. The scores are the engine’s. Where a reason is not clear from the line, the practice drill gives the two lines and the two scores and no reason.',
        'Sometimes neither order is right because a third move should come before both. The drill of this lesson does not have such positions: one of the two moves named is always the engine’s first choice.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'If both moves are good, the order cannot matter much.', reality: 'In the positions of this lesson it matters by 0.7 of a pawn to 3 pawns, because the opponent gets a move between them.' },
    { myth: 'Play the strongest move first.', reality: 'Play first the move that would not be possible, or not be safe, a move later. The strongest move can often wait.' },
    { myth: 'Move order is an opening subject.', reality: 'One of the four positions here is a rook ending and two are middlegames long after the opening.' },
  ],
  takeaways: [
    'Two quiet moves: ask about the order.',
    'The one he can prevent goes first.',
    'The one that covers goes first.',
    'Find his move in between, for each order.',
    'What cannot be prevented can wait.',
  ],
  practice: { themes: ['first-move'], count: 8, note: 'Eight positions from new games the engine played against itself. The question names two quiet moves, in alphabetical order. The engine plays both, one after the other, and you play the one that comes first. Played in the other order, the first move is 0.7 of a pawn or more worse. After each position you see both lines and both scores. The reason is not given: find it in the opponent’s reply.' },
  related: ['b5-m2-order', 'b6-m1-deep', 'b5-m2-tension', 'b4-m5-plans'],
});

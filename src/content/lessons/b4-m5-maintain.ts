import { b, defineLesson } from './_dsl';

// from games the engine played against itself
const MATE = '5rk1/1q3ppp/1p6/r3P3/3Q4/2P1p1Pb/PP2BP1P/R3R1K1 w - - 0 20';
const FILE = 'r3qrk1/1pp4p/3p4/3P2p1/P1PBPP1b/P4B1b/2Q4P/R1R3K1 w - - 1 27';
const GREED = '2r3k1/1q3r1p/1n4pP/p2pP1N1/6P1/2pQ1R2/P1P5/1K1RN3 w - - 2 34';

export default defineLesson({
  id: 'b4-m5-maintain', band: 4, module: 'b4-m5', order: 4,
  title: 'Maintaining an advantage',
  summary: 'Being material ahead is not the same as having won. The side that is behind has one thing left, activity, and will use it. This lesson is about the move that comes before the winning plan: finding the opponent’s one active idea and stopping it. In three positions from engine games the side that is ahead has exactly one move that keeps the advantage, and in each of them it is a quiet one.',
  objectives: [
    'Before every move when ahead, ask what the opponent would play with a free move',
    'Stop his one active idea with the smallest move that does it',
    'Refuse more material when taking it opens a line towards your own king',
    'Keep files and diagonals closed when you are the one with more to lose',
    'Start the winning plan only after the counterplay has been dealt with',
  ],
  concepts: ['practical.maintain', 'strategy.prophylaxis'],
  prerequisites: ['b4-m5-convert'],
  minutes: 35, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'Ahead is not won',
      fen: MATE,
      beats: [
        b('When you are a pawn or a piece ahead, the game changes character. You no longer need anything. If nothing happens for twenty moves and the pieces are exchanged, you win the ending.'),
        b('Your opponent knows this. He needs something to happen, and he needs it soon. So he will put everything he has into one active idea: a threat to the king, an open file, a passed pawn.'),
        b('That gives the side that is ahead a simple order of work. First find his idea. Then stop it. Only then go back to your own plan. Most games that are lost from winning positions are lost by doing these in the wrong order.'),
        b('The position is from a game the engine played against itself. White is two pawns ahead, and it is his move.'),
      ],
    },
    {
      kind: 'choice', title: 'His idea',
      prompt: 'White is two pawns ahead. Before choosing a move, find Black’s idea. If it were Black’s move, what would he play?',
      options: [
        { text: 'The queen goes to g2, and it is mate.', correct: true, why: 'The queen on b7 and the bishop on h3 both aim at g2, and nothing defends it. Two extra pawns count for nothing on the move before a mate. Everything White does now has to start from this.' },
        { text: 'The pawn takes on f2 with check.', why: 'That wins a pawn back, and Black has something much better.' },
        { text: 'The rook takes the pawn on e5.', why: 'Black is not interested in a pawn. Look at the long diagonal from b7.' },
      ],
      hints: ['Where is the black queen aiming?', 'Which square next to the white king is attacked twice and defended by nothing?'],
    },
    {
      kind: 'move', title: 'Stop it',
      prompt: 'Black threatens mate on g2. Several moves stop the mate, and one of them keeps both extra pawns. Find it.',
      accept: [{ san: 'f3', text: 'The pawn closes the diagonal between the queen and g2. The mate is off, the queen and the bishop are looking at a wall, and the engine has White nearly two and a half pawns better.', grade: 'best' }],
      wrong: [
        { san: 'Bf1', text: 'This stops the mate and lets the attack go on: the e-pawn takes on f2 with check, the bishops are exchanged, and the white king has lost its cover. White is still two pawns ahead, and the engine has him only about one pawn better where he could have had more than two.', tag: 'conversion', line: 'Bf1 exf2+ Qxf2 Bxf1 Qxf1' },
        { san: 'fxe3', text: 'A third pawn, and mate in one.', tag: 'missed-threat', line: 'fxe3 Qg2#' },
        { san: 'Bf3', text: 'The bishop blocks the diagonal on a square where the queen simply takes it, and the mate is back.', tag: 'missed-threat', line: 'Bf3 Qxf3' },
        { san: 'Qe4', text: 'This stops the mate by giving up the queen.', tag: 'hanging-piece', line: 'Qe4 Qxe4' },
      ],
      otherwise: 'Black threatens to mate on g2 along the long diagonal. Put something in the way that cannot be taken.',
      hints: ['The mate comes along the diagonal from b7 to g2.', 'Block the diagonal with a pawn.', 'f3.'],
      check: 'unique',
    },
    {
      kind: 'explain', title: 'The smallest move that does it',
      beats: [
        b('Two moves stopped the mate without losing material. The engine values one of them at less than half of the other. The difference is worth looking at.'),
        b('The bishop move defended the square that was attacked. It left the attack itself in place: the queen still looked down the diagonal, and the pawn on e3 could still take on f2.'),
        b('The pawn move ended the attack. The diagonal is closed for good, and the queen on b7 has nothing left to look at. When you have the choice, close the line instead of guarding the square at the end of it.', 'G:f3', 'R:b7>f3'),
      ],
    },
    {
      kind: 'move', title: 'A third pawn',
      fen: FILE,
      prompt: 'Another engine game. White is two pawns ahead, and his king has very little cover. A third pawn can be taken on g5. Before you take it, ask what Black wants. Then find White’s move.',
      accept: [{ san: 'f5', text: 'The pawn steps past, and the f-file stays closed. Black’s rook has no way in, and the engine has White well over a pawn better. He is still two pawns ahead.', grade: 'best' }],
      wrong: [
        { san: 'fxg5', text: 'Three pawns ahead for one move. The capture opens the f-file, the rook takes the bishop on f3, and the white king has no defenders left. The engine has Black more than six pawns better.', tag: 'king-safety', line: 'fxg5 Rxf3' },
        { san: 'Be3', text: 'The bishop defends the pawn, and Black takes it anyway. The bishop cannot take back, because the rook would then take the bishop, so White is one pawn ahead instead of two and the g-file in front of his king is open. The engine calls the game about level.', tag: 'king-safety', line: 'Be3 gxf4 Bd4 Bf6' },
        { san: 'Kh1', text: 'The king steps into the corner and leaves the pawn to the rook, which comes into the game with a threat to the bishop on f3.', tag: 'missed-threat', line: 'Kh1 Rxf4' },
        { san: 'e5', text: 'An advance in the centre that leaves the pawn on f4 to the rook.', tag: 'missed-threat', line: 'e5 Rxf4' },
      ],
      otherwise: 'Black’s idea is to open the f-file for his rook. Find the move that keeps it shut.',
      hints: ['Which file does Black’s rook stand on, and what is in its way?', 'The pawn on f4 can be taken, defended or moved. One of these keeps the file closed.', 'f5.'],
      check: 'unique',
    },
    {
      kind: 'explain', title: 'You need nothing more',
      beats: [
        b('Two pawns ahead, White was offered a third. Taking it lost the game. That is the commonest way of all to spoil a winning position, and the reason is always the same: a capture opens a line.', 'R:f4>g5', 'R:f8>f3'),
        b('When you are ahead, the question to ask about any capture is what it opens, because you have more to lose from open lines than your opponent has. He has already lost his material. His pieces are all he has, and lines are what they need.'),
        b('The move that kept the advantage here gave nothing and took nothing. It closed a file. Moves like that are easy to overlook, because they do not look like winning moves. They are what a winning position mostly consists of.'),
      ],
    },
    {
      kind: 'move', title: 'A rook for the taking',
      fen: GREED,
      prompt: 'A third engine game. White is a knight ahead, and he can take a rook on f7 as well. The black queen and the white king stand on the same file, with a black knight between them. Find White’s move.',
      accept: [{ san: 'Ka1', text: 'The king leaves the file before the knight can move away with check. Nothing is taken and nothing is threatened, and the engine has White six pawns better: the knight can no longer move away with check, so Black’s one idea has gone, and his rook on f7 is still attacked.', grade: 'best' }],
      wrong: [
        { san: 'Nxf7', text: 'A rook, and mate in two. The knight on b6 moves to c4 and uncovers a check from the queen. The king has to move, and wherever it goes the queen mates on b2, protected by the pawn on c3.', tag: 'missed-threat', line: 'Nxf7 Nc4+ Ka1 Qb2#' },
        { san: 'Rxf7', text: 'The other way of taking the rook loses in the same way: the knight moves off the file with check.', tag: 'missed-threat', line: 'Rxf7 Nd7+ Qb5 Qxb5+ Ka1 Qb2#' },
        { san: 'Qb5', text: 'The queen blocks the file, which holds the position and no more: Black’s knight comes to c4 anyway, the queens come off, and the engine calls the game level. The winning advantage has gone.', tag: 'conversion', line: 'Qb5 Nc4 Rxd5 Qxb5+ Rxb5 Rxf3' },
        { san: 'Kc1', text: 'The king leaves the file in the wrong direction. The knight comes to a4, the rook to b8, and the king is caught in the middle.', tag: 'king-safety', line: 'Kc1 Na4' },
      ],
      otherwise: 'Ask what Black plays if it is his move. The knight on b6 is the only thing between his queen and your king.',
      hints: ['What happens when the knight on b6 moves?', 'Do not wait for the check. Step out of it first.', 'Ka1.'],
      check: 'unique',
    },
    {
      kind: 'explain', title: 'The order of work',
      beats: [
        b('In all three positions the side that was ahead had one move, and it was a pawn step or a king step. None of them won anything. Each of them took away the one thing the opponent had.'),
        b('**First: his idea.** Give him a free move in your head. If he does something you would not like, that is the idea. If he does nothing much, you are free.'),
        b('**Second: stop it, with the smallest move that does.** Close the line if you can. A blocked file stays blocked, and a guarded square has to stay guarded.'),
        b('**Third: your own plan.** Exchange pieces, keep your pawns, and walk towards the ending. This part you know already from the earlier stages. It works when the first two have been done.'),
      ],
    },
    {
      kind: 'reason', title: 'In your own words',
      fen: FILE,
      prompt: 'White is two pawns ahead and can take a third on g5. Explain why he advances the f-pawn instead, and what general rule about captures the position shows.',
      ideas: [
        { label: 'Black wants to open the f-file for his rook', keywords: ['f-file', 'open', 'rook', 'file'] },
        { label: 'Taking on g5 opens it, and the bishop on f3 falls', keywords: ['fxg5', 'takes', 'bishop', 'f3', 'rxf3'] },
        { label: 'The advance keeps the file closed', keywords: ['f5', 'closed', 'shut', 'advance', 'block'] },
        { label: 'When ahead, ask what a capture opens', keywords: ['opens', 'capture', 'lines', 'ahead', 'need nothing'] },
      ],
      model: 'Black’s only active idea is to open the f-file, where his rook stands opposite White’s bishop and exposed king. Taking on g5 opens it for him: the rook takes the bishop on f3 and the king has no defenders. Advancing the pawn to f5 keeps the file closed, and White is still two pawns ahead with nothing to fear. The rule is that the side with extra material needs nothing more, so before any capture it should ask what line the capture opens and for whom.',
    },
    {
      kind: 'review', title: 'What to keep',
      principle: 'When you are ahead you need nothing more. Find the opponent’s one active idea, stop it with the smallest move that does, and only then go on with your own plan.',
      points: [
        'Give him a free move in your head before every move of your own. What he would do with it is his idea.',
        'Close the line in preference to guarding the square at the end of it.',
        'Before a capture, ask what it opens. Lines are worth more to the side that is behind.',
        'The move that keeps a winning position is often a pawn step or a king step that wins nothing.',
        'Then exchange pieces and keep pawns, as before.',
      ],
      exceptions: [
        'Not every position has a threat in it. When the free move shows nothing, get on with exchanging pieces and do not invent dangers.',
        'Sometimes the best way to stop the counterplay is to give some of the material back. That was a lesson of the defence module, and it applies here too.',
        'The three positions were chosen because exactly one move kept the advantage. Usually there are several, and the habit of looking for the opponent’s idea finds one of them.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'When you are winning, the fastest way is to win more material.', reality: 'In two of the three positions the capture on offer lost the game at once. The side that is ahead has more to lose from an open line than from a pawn left on the board.' },
    { myth: 'Defensive moves are for the side that is worse.', reality: 'The pawn to f3, the pawn to f5 and the king to a1 were all played by the side that was winning, and each was the only move that kept it that way.' },
    { myth: 'A threat is met by defending the square.', reality: 'Defending g2 with the bishop left the attack running, and the engine valued it at less than half of the pawn move. Closing the diagonal ended the attack.' },
  ],
  takeaways: [
    'Ahead, you need nothing more.',
    'Give him a free move in your head.',
    'Stop his idea first. Close the line.',
    'What does this capture open?',
    'Then exchange pieces and keep pawns.',
  ],
  practice: { themes: ['prac-hold'], count: 8 },
  related: ['b2-m3-simplify', 'b3-m4-return'],
});

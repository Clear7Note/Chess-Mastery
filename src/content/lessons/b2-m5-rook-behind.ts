import { b, defineLesson } from './_dsl';

export default defineLesson({
  id: 'b2-m5-rook-behind', band: 2, module: 'b2-m5', order: 5,
  title: 'Rooks belong behind passed pawns',
  summary: 'One rule covers more rook endings than any other: put your rook behind a passed pawn, whether the pawn is yours or your opponent’s. This chapter shows why, and the two tricks with a pawn on the seventh rank that every player must know.',
  objectives: [
    'Place the rook behind your own passed pawn rather than in front of it or beside it',
    'Explain why the rook behind the pawn gains squares as the pawn advances',
    'Defend against a passed pawn by getting the rook behind it',
    'Win with the rook check that uncovers an attack along the seventh rank',
    'Know the two safe squares for the defending king when the pawn is on the seventh',
  ],
  concepts: ['endgame.rook-behind', 'endgame.rook-activity', 'structure.passed-pawns'],
  prerequisites: ['b2-m5-rook-activity'],
  minutes: 26, difficulty: 3,
  steps: [
    {
      kind: 'sequence', title: 'The same pawn, the other rook placement',
      fen: '8/1kp5/1p6/p6P/P7/1P6/1KP3r1/7R b - - 0 1',
      beats: [
        b('In the last lesson White had this extra h-pawn with his rook in front of it, and could not win. Here the rook is **behind** the pawn instead.', 'Y:h1', 'G:h1>h5'),
        b('Every step the pawn takes gives this rook one more square on the file. And the pawn is defended wherever it goes, so White’s king is free.'),
        b('Black has to stop the pawn with his own rook, and the only way is to stand in front of it.'),
      ],
      moves: [
        { san: 'Rg7', text: 'The rook comes back to stop the pawn.' },
        { san: 'h6', text: 'The pawn advances, defended from behind.', ann: ['G:h1>h6'] },
        { san: 'Rh7', text: 'Now the black rook is stuck in front of the pawn. You know this picture from the last lesson: White’s king walks up the board, and the rook in front can only wait. The engine counts this as a win for White, where the same pawns with the white rook in front were level.', ann: ['R:h7>h6', 'P:b2>c3>d4>e5'] },
      ],
    },
    {
      kind: 'choice', title: 'Why behind?',
      prompt: 'Both rooks stand on the h-file, one behind the pawn and one in front of it. What happens to each as the pawn moves up?',
      options: [
        { text: 'Nothing changes. A rook covers the whole file wherever it stands.', why: 'The pawn is in the way. Each rook only reaches as far as the pawn, from its own side.' },
        { text: 'The rook behind gains a square with every step. The rook in front loses one.', correct: true, why: 'Right. With the pawn on h6, the rook on h1 can move to four other squares on the file and the rook on h7 to one. With the pawn on h7, the blocker on h8 has none. This is the whole reason for the rule.' },
        { text: 'The rook in front becomes stronger, because it is nearer the queening square.', why: 'It is nearer, and more cramped with every step. A rook needs room; in front of an advancing pawn it has less and less.' },
      ],
    },
    {
      kind: 'move', title: 'Behind your own pawn',
      fen: '8/k7/6rP/8/3K4/8/8/4R3 w - - 0 1',
      prompt: 'Your passed pawn on h6 is attacked by the rook. There are several ways to deal with that. White to play: choose the one that follows the rule.',
      accept: [{ san: 'Rh1', text: 'Behind the pawn. It is defended now and on every square up to h8, and the black rook will have to go in front of it.', grade: 'best' }],
      wrong: [
        { san: 'Ke5', text: 'The king is too far away to defend the pawn. Black takes it, and rook against rook is a draw.', tag: 'hanging-piece', line: 'Ke5 Rxh6' },
        { san: 'Re6', text: 'This defends the pawn for a moment, but the rook itself has no protection there. It is simply taken, and the pawn falls next.', tag: 'hanging-piece', line: 'Re6 Rxe6' },
      ],
      otherwise: 'Find the square from which the rook defends the pawn now and will still defend it on h7.',
      hints: ['The pawn needs a defender.', 'A defender that keeps defending it as it advances.', 'Rook to h1.'],
      reply: { move: 'Rg8', beats: [b('The black rook hurries back to stop the pawn from the front.')] },
      check: 'top',
      ex: {
        quick: 'A rook behind its own passed pawn defends it all the way to the last rank.',
        purpose: 'Free the king from guard duty and force the enemy rook into the blockade.',
        tactics: 'Rh1 Rg8 h7 Rh8, and the white king walks up to g7.',
      },
    },
    {
      kind: 'sequence', title: 'The blocker runs out of room',
      beats: [b('Follow the pawn to the seventh rank.')],
      moves: [
        { san: 'h7', text: 'The pawn advances with the rook behind it.', ann: ['G:h1>h7'] },
        { san: 'Rh8', text: 'The black rook has one square left. It cannot move again without letting the pawn queen. White’s king now walks to g7 and wins the rook.', ann: ['Y:h8', 'P:d4>e5>f6>g7'] },
      ],
    },
    {
      kind: 'move', title: 'Behind the enemy pawn',
      fen: '1R6/1P3pk1/6p1/7p/7P/6P1/5PK1/r7 b - - 0 1', orient: 'b',
      prompt: 'Now you are defending. White’s pawn is one step from queening and his rook is in front of it. He threatens to move the rook away with a check and queen. Black to play: only one move holds.',
      accept: [{ san: 'Rb1', text: 'Behind the pawn. Now if White’s rook leaves b8, you take the pawn. His rook is stuck in front of its own pawn, and yours is free to move up and down the file.', grade: 'best' }],
      wrong: [
        { san: 'Ra7', text: 'Attacking the pawn from the side looks just as good, but the rook is on the same rank as your king. White gives up his rook with check to queen the pawn, and the new queen takes yours.', tag: 'missed-threat', line: 'Ra7 Rg8+ Kxg8 b8=Q+ Kg7 Qxa7' },
        { san: 'Ra2', text: 'This does not stop the threat. White’s rook steps aside and the pawn queens; you can only give your rook for it.', tag: 'missed-threat', line: 'Ra2 Rc8 Rb2 b8=Q Rxb8 Rxb8' },
        { san: 'Kf6', text: 'The king cannot help from here, and the pawn still has to be stopped. White’s rook steps aside and the pawn queens; you can only give your rook for it.', tag: 'missed-threat', line: 'Kf6 Rc8 Rb1 b8=Q Rxb8 Rxb8' },
      ],
      otherwise: 'The pawn must be attacked so that White’s rook cannot leave it. From which side is your rook safe?',
      hints: ['White’s rook wants to leave b8. Make that cost him the pawn.', 'Attack the pawn from a square where your rook cannot be hit by a check or by the new queen.', 'Rook to b1.'],
      check: 'unique',
      ex: {
        quick: 'Against a passed pawn, the defender’s rook belongs behind it too.',
        purpose: 'Tie White’s rook to b8 for good. A rook in front of its own pawn on the seventh has no moves that keep the pawn.',
        opponent: 'White can still bring his king to the pawn. Then you check it from behind, and it has no shelter.',
      },
    },
    {
      kind: 'move', title: 'The check along the rank',
      fen: '7R/2k4P/8/8/8/8/1K6/7r w - - 0 1',
      prompt: 'Black’s rook is behind your pawn, where it should be. But his king has stepped onto the wrong square. White to play and win.',
      accept: [{ san: 'Ra8', text: 'The rook leaves the corner and threatens to queen. If the black rook takes the pawn, a check on a7 wins it: king and rook stand on the same rank.', grade: 'best' }],
      wrong: [
        { san: 'Rg8', text: 'The rook leaves the corner, but with no threat behind it. Black just takes the pawn.', tag: 'tactical-oversight', line: 'Rg8 Rxh7' },
        { san: 'Kc3', text: 'The king is much too far away to help, and Black gets time to put his own king right.', tag: 'tactical-oversight', line: 'Kc3 Kb7 Kd4 Ka7' },
      ],
      otherwise: 'Your rook must leave h8 for the pawn to queen. Where can it go so that capturing the pawn loses the rook?',
      hints: ['Imagine the black rook on h7 after it captures. What else stands on that rank?', 'A check from the side would hit the king and the rook behind it.', 'Rook to a8.'],
      reply: { move: 'Rxh7', beats: [b('Black takes the pawn. Anything else lets it queen.')] },
      check: 'unique',
      ex: {
        quick: 'Pawn on the seventh, rook in front of it: move the rook away to the far side and meet the capture with a check along the seventh rank.',
        pattern: 'The defending king stands on the seventh rank, away from the corner.',
        tactics: 'Ra8 Rxh7 Ra7+, and the rook on h7 is lost.',
      },
    },
    {
      kind: 'sequence', title: 'A skewer',
      beats: [b('Finish it.')],
      moves: [
        { san: 'Ra7+', text: 'Check along the seventh rank. The king must move, and the rook behind it is taken.', ann: ['R:a7>c7', 'R:a7>h7'] },
        { san: 'Kd6', text: 'The king steps off the rank.' },
        { san: 'Rxh7', text: 'A whole rook ahead.' },
      ],
    },
    {
      kind: 'move', title: 'The two safe squares',
      fen: '7R/7P/2k5/8/8/8/1K6/7r b - - 0 1', orient: 'b',
      prompt: 'The same pawn and rooks, with your king on c6 and you to move. White threatens Ra8 again, and also a check on the c-file followed by queening. Your king must go where neither trick works. Black to play.',
      accept: [
        { san: 'Kb7', text: 'One of the two safe squares. On b7 or a7 the king is next to the square a8, so White’s rook cannot go there, and the only check the rook can give puts it right next to your king, where it is taken. The position is a draw.', grade: 'best' },
        { san: 'Rh2+', text: 'A check first changes nothing, and next move the king goes to b7. The position is a draw.', grade: 'best' },
      ],
      wrong: [
        { san: 'Kc7', text: 'This allows the trick you have just used yourself.', tag: 'missed-threat', line: 'Kc7 Ra8 Rxh7 Ra7+ Kb6 Rxh7' },
        { san: 'Kd7', text: 'On the seventh rank, away from the corner: the same trick works.', tag: 'missed-threat', line: 'Kd7 Ra8 Rxh7 Ra7+ Kc6 Rxh7' },
        { san: 'Kb6', text: 'Now the rook leaves the corner with check, and the pawn queens.', tag: 'missed-threat', line: 'Kb6 Rb8+ Kc7 h8=Q' },
        { san: 'Kc5', text: 'Now the rook leaves the corner with check, and the pawn queens.', tag: 'missed-threat', line: 'Kc5 Rc8+ Kd6 h8=Q' },
      ],
      otherwise: 'Two things must be impossible: a rook check that frees h8, and Ra8 followed by a check on the seventh rank.',
      hints: ['On the sixth rank or lower, the rook checks and the pawn queens.', 'On the seventh rank in the middle, Ra8 wins the rook. Which squares on the seventh are different?', 'King to b7.'],
      check: 'top',
      ex: {
        quick: 'Pawn on the seventh with the rook in front of it: the defending king is safe only on the two squares furthest from the pawn on its own second rank.',
        pattern: 'For a pawn on h7 those squares are a7 and b7. For a pawn on a7 they are g7 and h7.',
        opponent: 'With your king there and your rook behind the pawn, White cannot make progress. If his king comes to help, you check it from behind.',
      },
    },
    {
      kind: 'choice', title: 'One rule, both sides',
      prompt: 'A passed pawn has appeared in a rook ending, and your rook is free to go anywhere. Where does it go?',
      options: [
        { text: 'In front of the pawn if it is my opponent’s; beside the pawn if it is mine.', why: 'In front, the rook loses a square each time the pawn advances and ends up shut in. Beside the pawn it defends it now but not after it moves.' },
        { text: 'Behind the pawn, whether the pawn is mine or my opponent’s.', correct: true, why: 'Right. Behind your own pawn the rook pushes it and gains room. Behind the enemy’s it attacks the pawn, ties the enemy rook to it, and keeps its own freedom.' },
        { text: 'As far away from the pawn as possible, to attack other targets.', why: 'Sometimes a counterattack is right. But a passed pawn left alone with a rook behind it usually decides the game first.' },
      ],
    },
    {
      kind: 'review', title: 'The principle',
      principle: 'Rooks belong behind passed pawns: behind your own to push them, behind your opponent’s to hold them.',
      points: [
        '**Behind your own pawn** the rook defends it on every square and gains room as it advances.',
        '**In front of a pawn** a rook loses room with every step and ends up unable to move.',
        '**Defending:** get behind the pawn. From the side, your rook is exposed to checks and to the new queen.',
        '**Pawn on the seventh, rook in front:** the attacker moves the rook away with a threat and answers the capture with a check along the rank.',
        '**The defender’s king** then has two safe squares, on its own second rank at the far side from the pawn.',
      ],
      exceptions: [
        'If your rook cannot get behind the pawn in time, blocking it from the front may be the only move. Do it, and then look for the first chance to become active again.',
        'Very far-advanced pawns supported by the king can beat even a rook behind them. The rule tells you where to put the rook; you still have to count.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'A passed pawn should be stopped from the front.', reality: 'A king or a knight blocks well from the front. A rook does it badly: it needs open lines, and in front of a pawn it has fewer every move.' },
    { myth: 'Attacking a pawn from the side is as good as from behind.', reality: 'From the side the rook shares a rank with other pieces and can be hit by a check or a skewer. From behind it is out of reach.' },
  ],
  takeaways: [
    'Your passed pawn: rook behind it.',
    'Their passed pawn: rook behind it.',
    'Pawn on the seventh with the rook in front: look for the check along the rank.',
    'Defending that position: rook behind the pawn, king on one of the two far squares.',
  ],
  practice: { themes: ['endgame-drill:rook-behind'], count: 3, note: 'Three positions to play out against the engine: two wins with the rook behind your own pawn, and one draw to hold with your rook behind the enemy pawn.' },
  related: ['b2-m5-rook-activity', 'b2-m5-rook-pawn'],
});

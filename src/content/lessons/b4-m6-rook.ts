import { b, defineLesson } from './_dsl';

// well-known theoretical positions, set up here and checked with the engine at depth 24 (not with a tablebase)
const SEVENTH = 'R7/P5k1/8/8/8/1K6/8/r7 b - - 0 1';
const SKEWER = 'R7/P4k2/8/8/2K5/8/8/r7 w - - 0 1';
const VANCURA = 'R7/6k1/P4r2/8/3K4/8/8/8 w - - 0 1';
const VANCURA_B5 = 'R7/6k1/P4r2/1K6/8/8/8/8 b - - 0 1';
const VANCURA_A7 = 'R7/P5k1/5r2/8/3K4/8/8/8 b - - 0 1';
const VANCURA_F7 = 'R7/5k2/P4r2/8/3K4/8/8/8 w - - 0 1';
const FRONT = '4r3/8/8/6k1/4P3/3K4/8/5R2 w - - 0 1';
const FOUR_THREE = '8/R4pk1/6p1/7p/7P/4P1P1/1r3PK1/8 w - - 0 1';

export default defineLesson({
  id: 'b4-m6-rook', band: 4, module: 'b4-m6', order: 1,
  title: 'Complex rook endings: three more defences',
  summary: 'You know the third-rank defence, the short side and the back rank. This lesson adds the three defences that come up most often after those: the side attack against a rook’s pawn, which is called Vancura’s position, the checks from the front against a pawn on the fourth rank, and the set-up that holds three pawns against four on one wing. In each of them the defending rook attacks something. The verdicts are the engine’s at depth 24, and they agree with the endgame books.',
  objectives: [
    'Hold a rook’s pawn on the seventh with the rook behind it and the king on g7 or h7, and say why no other square will do',
    'Set up Vancura’s position against a rook’s pawn on the sixth and give the side checks at the right moment',
    'Answer the advance of the pawn to the seventh by putting the rook behind it at once',
    'Defend from the front against a pawn on the fourth rank',
    'Set up three pawns against four on one wing with the pawns on f7, g6 and h5',
  ],
  concepts: ['endgame.rook-defences', 'endgame.philidor'],
  prerequisites: ['b4-m5-critical'],
  minutes: 40, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'The rook in front of its pawn', orient: 'b',
      fen: SEVENTH,
      beats: [
        b('A rook’s pawn has reached the seventh rank, and the rook that brought it there stands in front of it. This happens in a great many games, and it is the worst place a rook can be: it cannot move without losing the pawn.', 'R:a8', 'Y:a7'),
        b('Black’s rook is behind the pawn, where the second-stage lesson on rooks put it. If the white king walks up to b6 or b7 to free its rook, the black rook checks it from behind, and there is nowhere to hide: the only shelter would be a7, and the pawn is standing on it.', 'G:a1', 'R:b3>b6'),
        b('So this is drawn, and the engine agrees: it rates every sensible move for Black at exactly level. There is one condition, and it is about the black king.'),
      ],
    },
    {
      kind: 'move', title: 'The wrong square',
      fen: SKEWER,
      prompt: 'Black’s king has just stepped from g7 to f7, towards the pawn. That loses. White to play and show why.',
      accept: [{ san: 'Rh8', text: 'The rook leaves the corner with a threat to queen. If the black rook takes the pawn, the check on h7 wins it: king and rook stand on the same rank. On g7 or h7 the king would have attacked the rook on h8, and that is why those are the only two squares for it.', grade: 'best' }],
      wrong: [
        { san: 'Kb4', text: 'The king can walk for as long as it likes. Black steps back to g7 and the position is the drawn one again.', tag: 'endgame-technique', line: 'Kb4 Kg7' },
        { san: 'Rb8', text: 'The rook gets out, and the pawn is simply taken. On b8 it threatens nothing along the seventh rank.', tag: 'endgame-technique', line: 'Rb8 Rxa7' },
      ],
      otherwise: 'The black king and the pawn are on the same rank. Find the rook move that uses that.',
      hints: ['What happens if the black rook takes on a7 while the black king is on f7?', 'You need a rook check along the seventh rank. From which square does the rook threaten to give it?', 'Rh8.'],
      check: 'unique',
    },
    {
      kind: 'explain', title: 'The pawn stays on the sixth',
      fen: VANCURA,
      beats: [
        b('A good player with White does not push the pawn to the seventh. He keeps it on a6, so that a7 stays free as a shelter for his king. Then the rook behind the pawn is no longer enough: the king walks to a7, the rook steps out, and the pawn goes through.', 'Y:a7', 'G:a6'),
        b('The defence against that was worked out by Josef Vancura in the 1920s, and this is his position. The black rook does not stand behind the pawn. It attacks it **from the side**.', 'G:f6', 'R:f6>a6'),
        b('That does three things. The white rook cannot leave a8, because the pawn would fall. When the white king comes to defend the pawn, the rook checks it from the side, and a7 is no shelter from a check along the rank. And if the pawn advances after all, the rook goes behind it and you have the drawn position you started with.'),
        b('The king stands on g7, for the reason you have just seen. The engine rates the position exactly level whichever of his king moves White tries.'),
      ],
    },
    {
      kind: 'move', title: 'The king defends the pawn', orient: 'b',
      fen: VANCURA_B5,
      prompt: 'The white king has reached b5 and defends the pawn, so the rook on a8 is free to move next move. Black to play. One move draws.',
      accept: [{ san: 'Rf5+', text: 'Check from the side, at once. The king has no shelter: on a7 it is not hidden from a rook on the seventh rank, and anywhere else it is checked again. The engine rates it level.', grade: 'best' }],
      wrong: [
        { san: 'Rf1', text: 'The rook goes behind the pawn a move too soon. The white rook leaves the corner, the king has a7 to hide on, and the pawn will queen.', tag: 'endgame-technique', line: 'Rf1 Rc8 Rb1+ Ka5 Ra1+ Kb6' },
        { san: 'Kh7', text: 'A waiting move, and White needs only one: the rook comes out of the corner and the pawn is defended by the king.', tag: 'endgame-technique', line: 'Kh7 Rc8' },
      ],
      otherwise: 'White threatens to free his rook. Do not give him the move for it.',
      hints: ['Next move the white rook leaves a8. You have one move to stop that.', 'A check keeps the king busy.', 'Rf5+.'],
      check: 'unique',
    },
    {
      kind: 'sequence', title: 'Nowhere to hide', orient: 'b',
      beats: [b('Watch the king try to get out of the checks.')],
      moves: [
        { san: 'Kb6', text: 'The king steps up, still next to its pawn.' },
        { san: 'Rf6+', text: 'Another check along the rank.', ann: ['G:f5>f6'] },
        { san: 'Kb7', text: 'On the seventh rank the king is in front of nothing.' },
        { san: 'Rf7+', text: 'And again. To get out of the checks the king has to walk back towards the rook, away from the pawn. Then the rook returns to f6 and attacks the pawn once more.', ann: ['G:f6>f7'] },
      ],
    },
    {
      kind: 'move', title: 'The pawn advances', orient: 'b',
      fen: VANCURA_A7,
      prompt: 'White has given up on the king walk and pushed the pawn to a7. He threatens to move the rook away with check and queen. Black to play.',
      accept: [{ san: 'Ra6', text: 'Behind the pawn, now that it stands on the seventh. The king has lost its shelter on a7, and this is the drawn position from the beginning of the lesson.', grade: 'best' }],
      wrong: [
        { san: 'Rf7', text: 'This attacks the pawn too, from the wrong place. The white rook checks on g8. If the king takes it the pawn queens with check, and if the king steps aside the pawn queens anyway.', tag: 'missed-threat', line: 'Rf7 Rg8+ Kxg8 a8=Q+' },
      ],
      otherwise: 'The pawn is on the seventh rank now. You know where the rook belongs against that.',
      hints: ['White threatens a check with the rook, followed by queening.', 'With the pawn on a7 the white king has no shelter from checks from behind.', 'Ra6.'],
      check: 'top',
    },
    {
      kind: 'move', title: 'The king’s square, once more',
      fen: VANCURA_F7,
      prompt: 'Vancura’s position with one difference: the black king is on f7. White to play and win.',
      accept: [{ san: 'a7', text: 'Now the advance works. The black rook must go behind the pawn, and then the white rook goes to h8: if the pawn is taken, the check on h7 wins the rook. The engine has White more than six pawns better.', grade: 'best' }],
      wrong: [
        { san: 'Kc5', text: 'This gives Black the move he needs. The king steps back to g7, and it is Vancura’s position again, which is drawn.', tag: 'endgame-technique', line: 'Kc5 Kg7' },
      ],
      otherwise: 'The black king is on the square it must never stand on. Use it before he corrects it.',
      hints: ['Remember the second position of the lesson.', 'If the pawn is on a7 and the black king on f7, the rook has a trick on h8.', 'a7.'],
      check: 'top',
    },
    {
      kind: 'explain', title: 'Checks from the front',
      fen: FRONT,
      beats: [
        b('A different position and a different pawn. White’s pawn is only on the fourth rank, and the black king is cut off from it by the rook on the f-file. The king cannot get in front of the pawn, so there is no third-rank defence.', 'R:f1>f8', 'Y:e4'),
        b('The black rook stands in front of the pawn, as far away as it can get. That distance is the defence. A rook needs three empty squares between itself and the pawn to check a king beside the pawn without being attacked by it.', 'G:e8', 'Y:e5,e6,e7'),
        b('The engine rates this level. Watch how the rook does it.'),
      ],
    },
    {
      kind: 'sequence', title: 'The king cannot get past',
      moves: [
        { san: 'Kd4', text: 'The king steps up beside its pawn, to escort it.' },
        { san: 'Rd8+', text: 'Check from the front.', ann: ['G:e8>d8'] },
        { san: 'Kc5', text: 'The king goes forward to get out of the checks.' },
        { san: 'Re8', text: 'And the rook attacks the pawn, which the king has just left. The king has to come back to defend it, and the checks begin again. With the pawn on the fourth rank White makes no progress.', ann: ['G:d8>e8', 'R:e8>e4'] },
      ],
    },
    {
      kind: 'explain', title: 'Three against four on one wing',
      fen: FOUR_THREE,
      beats: [
        b('The third defence is the one you will need most often, because this is how a great many rook endings a pawn down finish: all the pawns on one wing, four against three.', 'G:f7', 'G:g6', 'G:h5'),
        b('With no passed pawn and nothing on the other wing to run to, it is a draw with correct play, and the engine rates this position at a fifth of a pawn. The defender’s set-up is the one on the board: **pawns on f7, g6 and h5, and the rook active.**'),
        b('The pawn on h5 is the point. It stops White’s pawns from advancing together to g4 and h5, which would break up the black pawns or win space for the king. If White plays his pawn to g4, Black exchanges, and every exchange of pawns brings the draw nearer.', 'Y:h5', 'R:g3>g4'),
        b('The rook stays active: behind the white pawns or on the second rank, attacking something. A rook that sits on its own second rank to guard f7 lets the white king and pawns come forward for nothing.', 'G:b2'),
      ],
    },
    {
      kind: 'choice', title: 'What the three have in common',
      prompt: 'A rook behind the pawn on the seventh, a rook attacking the pawn from the side, a rook checking from the front, a rook on the second rank behind four pawns. What is the same in all four?',
      options: [
        { text: 'The defending rook is attacking something or is ready to check. None of them defends by guarding.', correct: true, why: 'This is the one rule of rook endings that has no exception worth learning at this level: the defender’s rook must be active. Each named position is a way of being active against a particular pawn.' },
        { text: 'The defending rook stays as close to its own king as it can.', why: 'In all four the rook is far from its king. Distance is what makes its checks safe.' },
        { text: 'The defending king stands in front of the pawn.', why: 'In none of them. These are the defences for when the king cannot get there.' },
      ],
    },
    {
      kind: 'reason', title: 'In your own words', orient: 'b',
      fen: VANCURA,
      prompt: 'Explain why the black rook stands on f6 and the black king on g7 in Vancura’s position, and what Black does when the white king defends the pawn and when the pawn advances to a7.',
      ideas: [
        { label: 'The rook attacks the pawn from the side, so the white rook cannot leave a8', keywords: ['side', 'attacks', 'a6', 'tied', 'cannot leave'] },
        { label: 'When the king defends the pawn, check from the side', keywords: ['check', 'rf5', 'side checks', 'no shelter'] },
        { label: 'When the pawn goes to a7, the rook goes behind it', keywords: ['behind', 'ra6', 'a7'] },
        { label: 'The king must be on g7 or h7 because of the check on the seventh rank', keywords: ['g7', 'h7', 'rh8', 'skewer', 'seventh'] },
      ],
      model: 'The rook on f6 attacks the pawn on a6 from the side, which ties the white rook to a8. When the white king comes to b5 to defend the pawn and free the rook, Black checks from the side at once, and the king has no shelter from checks along the rank. If the pawn advances to a7, the rook goes to a6 behind it, because the king has then lost its shelter on a7. The black king stays on g7 or h7: on any other square of the seventh rank White plays the pawn to a7 and the rook to h8, and taking the pawn loses the rook to a check on h7.',
    },
    {
      kind: 'review', title: 'What to keep',
      principle: 'In a rook ending the defender’s rook attacks. Behind the pawn on the seventh, from the side against a rook’s pawn on the sixth, from the front against a pawn on the fourth, and behind the pawns when they are all on one wing.',
      points: [
        'Rook’s pawn on the seventh with its rook in front: rook behind it, king on g7 or h7 and nowhere else.',
        'Rook’s pawn on the sixth: attack it from the side (Vancura). Check when the king defends it. Go behind it when it advances.',
        'Pawn on the fourth rank and your king cut off: rook in front of the pawn, at a distance, checking the king when it comes forward.',
        'Three against four on one wing: pawns on f7, g6 and h5, rook active, exchange pawns.',
        'A rook that only guards is a rook that loses.',
      ],
      exceptions: [
        'These verdicts come from the engine at depth 24 and agree with the endgame books. They were not checked with a tablebase.',
        'The defence from the front depends on the rank of the pawn and on how far the king is cut off. One rank further, or one file further, and the result can change. The position in the lesson is one that holds.',
        'Four against three is drawn with correct play, and it is not easy: strong players have lost it. The set-up makes it much easier, and it does not play itself.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'The rook always belongs behind the passed pawn.', reality: 'Behind a rook’s pawn on the sixth it loses, because the enemy king has a shelter on a7. There the rook belongs to the side of the pawn.' },
    { myth: 'In a drawn position the king can stand anywhere near its pawns.', reality: 'With the pawn on a7 the king draws on g7 and h7 and loses on f7, to one rook move.' },
    { myth: 'A pawn down with all the pawns on one wing is lost in the end.', reality: 'Three against four on one wing is a draw with the right set-up and an active rook.' },
  ],
  takeaways: [
    'The defender’s rook attacks.',
    'Pawn on a7: rook behind, king g7 or h7.',
    'Pawn on a6: rook to the side. Check when the king comes.',
    'Pawn on the fourth: checks from the front.',
    'Three against four: f7, g6, h5.',
  ],
  practice: { themes: ['endgame-drill:rook-defences'], count: 5, note: 'Five positions against the engine. You hold four of them as the defender: the rook’s pawn on the seventh, Vancura’s position, the checks from the front, and three pawns against four. In the fifth you have the pawn, and the defender’s king is on the wrong square.' },
  related: ['b3-m5-philidor', 'b2-m5-rook-behind'],
});

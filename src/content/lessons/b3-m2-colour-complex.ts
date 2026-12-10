import { b, defineLesson } from './_dsl';

export default defineLesson({
  id: 'b3-m2-colour-complex', band: 3, module: 'b3-m2', order: 8,
  title: 'Weak colour complexes: when one bishop takes half the board with it',
  summary: 'A chain of pawns guards squares of one colour. The squares of the other colour are left to a bishop. Exchange that bishop and a whole set of squares, all of one colour, is left with nobody to look after them. Learn to see which bishop is holding a position together, how to get rid of it, what to put on the squares it leaves, and how to keep your own.',
  objectives: [
    'Work out which colour of squares a pawn formation leaves unguarded, and which bishop covers them',
    'Exchange the bishop that guards the opponent’s weak squares, and bring queen and knight onto that colour',
    'Recognise the mating patterns on the dark squares around a fianchetto that has lost its bishop',
    'Keep your own key bishop: step it out of the exchange when you can',
    'Find the one pawn move that covers the weak squares once the bishop has gone',
  ],
  concepts: ['strategy.colour-complex', 'pieces.bishops', 'opening.king-safety'],
  prerequisites: ['b3-m2-outposts'],
  minutes: 30, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'A pawn’s partner',
      fen: '2rq1rk1/pp1bppbp/2np2p1/8/4P2P/2N1BN2/PPPQ1PP1/2KR3R w - - 0 1',
      beats: [
        b('This is a constructed position of a very common kind: Black has castled behind a fianchetto. Look at the three pawns in front of his king, on f7, g6 and h7.', 'Y:f7', 'Y:g6', 'Y:h7'),
        b('A pawn guards the two squares diagonally in front of it, and those are always the same colour as the square it stands on. All three of these pawns stand on light squares, so between them they guard light squares only. When the g-pawn stepped forward from g7, the dark squares it used to guard, f6 and h6, lost their guard.', 'R:f6', 'R:h6'),
        b('That would be a serious weakness, except for one piece. The bishop on g7 moves on dark squares and covers f6 and h6 from behind. The pawns hold the light squares; the bishop holds the dark ones. Together there are no holes.', 'G:g7', 'G:g7>f6', 'G:g7>h6'),
        b('So the bishop is not just a piece. It is half of the king’s cover. A set of squares of one colour that depend on a single bishop is called a **colour complex**, and the whole of this lesson is about what happens when that bishop disappears.'),
      ],
    },
    {
      kind: 'move', title: 'Offer the exchange',
      prompt: 'You are White. Your queen and bishop stand on the same diagonal, pointing at h6. Find the move that challenges the piece holding Black’s dark squares.',
      accept: [{ san: 'Bh6', text: 'The bishop offers itself for the one on g7. If Black takes, your queen recaptures and stands on h6, next to his king, on a square that nothing of his can attack any more.', grade: 'best' }],
      wrong: [
        { san: 'Ng5', text: 'The knight arrives before the dark squares have been weakened, and it has nothing to work with. Black counter-attacks on the other wing and the knight has left your own centre short of a defender.', tag: 'premature-attack', line: 'Ng5 Qa5 Kb1 Bxc3' },
        { san: 'Bd4', text: 'This also offers to exchange bishops, but on a square where Black can take with a knight instead, and then your own centre comes under fire.', tag: 'wrong-exchange', line: 'Bd4 Nxd4 Nxd4 Rc4' },
      ],
      otherwise: 'Which black piece guards f6 and h6? Offer to exchange it, with your queen behind to recapture.',
      hints: ['The bishop on g7 is the guard of the dark squares.', 'Your queen on d2 and bishop on e3 are lined up towards h6.', 'Bh6.'],
      reply: { move: 'Bxh6', beats: [b('Black takes. He could not step the bishop aside to h8, because then your bishop would take the rook on f8.', 'R:g7>h6', 'Y:f8')] },
      check: 'top',
      ex: {
        quick: 'The bishop offers to exchange itself for the guard of Black’s dark squares.',
        purpose: 'To leave f6, g7 and h6 with no defender, and to bring the queen next to the king.',
        opponent: 'Black would like to keep his bishop by retreating it to h8, but the rook on f8 is in the way of that plan.',
        pattern: 'Queen behind bishop on the diagonal to h6, against a fianchetto: Bh6.',
        thinking: 'Ask of the opponent’s king position: which colour of squares do the pawns not cover, and which piece covers them instead? That piece is the one to exchange.',
        exceptions: 'The exchange is only worth it if you have pieces ready to use the dark squares afterwards. Without a queen and a knight close by, you have simply exchanged bishops.',
      },
    },
    {
      kind: 'sequence', title: 'The queen arrives',
      beats: [b('One move.')],
      moves: [
        { san: 'Qxh6', text: 'The queen stands on h6. A knight on g5 would now threaten mate on h7, and Black has no dark-squared bishop to drive anything away.', ann: ['G:h6', 'P:f3>g5', 'R:h6>h7'] },
      ],
    },
    {
      kind: 'candidates', title: 'One move holds', orient: 'b',
      prompt: 'You are Black, and your dark squares have lost their bishop. The knight is coming to g5. Compare three moves.',
      moves: [
        { san: 'f6', verdict: 'best', text: 'The only move. A pawn takes over the bishop’s job: it guards g5, so the knight cannot come, and it clears the seventh rank so that the rook can defend h7 from f7. The engine calls the position about level after this, and lost after anything else.', line: 'f6 Qe3 Bg4', ann: ['G:f7>f6', 'G:f6>g5', 'B:f8>f7'] },
        { san: 'Qa5', verdict: 'mistake', text: 'A counter-attack on the other wing, which is what Black usually wants in these positions. Here it is a move too slow: the knight comes to g5 and the only way to stop mate on h7 is to give up the queen.', line: 'Qa5 Ng5 Qxg5+ hxg5', ann: ['R:f3>g5', 'R:h6>h7'] },
        { san: 'Re8', verdict: 'mistake', text: 'This makes a flight square for the king, and it is not enough: the knight comes to g5, the queen takes on h7 with check, and mates on the next move.', line: 'Re8 Ng5 e6 Qxh7+ Kf8 Qxf7#', ann: ['R:f3>g5'] },
      ],
    },
    {
      kind: 'move', title: 'The second piece on the dark squares',
      fen: '2r2rk1/pp1bpp1p/2np2pQ/q7/4P2P/2N2N2/PPP2PP1/2KR3R w - - 1 3',
      prompt: 'Black has played the queen move. You are White. Your queen is on h6. Bring the second piece.',
      accept: [{ san: 'Ng5', text: 'The knight lands on another dark square and the threat is mate on h7. Nothing can take the knight except the queen, and nothing can guard h7. Black has to give his queen for the knight, and he is mated a few moves later anyway.', grade: 'best' }],
      otherwise: 'Your queen attacks h7 already. Which piece can attack it a second time?',
      hints: ['Mate on h7 needs one more attacker.', 'A knight on a dark square next to the king would do it.', 'Ng5.'],
      check: 'top',
      ex: {
        quick: 'Queen on h6 and knight on g5: mate on h7 cannot be stopped without giving up the queen.',
        purpose: 'To use the squares the bishop used to guard.',
        opponent: 'Black’s remaining bishop moves on light squares. It can see h6 and g5 from across the board and can do nothing about either.',
        pattern: 'Fianchetto without its bishop: queen on h6, knight on g5.',
        thinking: 'Once a colour complex is weak, put your pieces on squares of that colour. The defender’s other bishop cannot touch them, and his pawns are all facing the wrong way.',
      },
    },
    {
      kind: 'explain', title: 'Keeping the bishop', orient: 'b',
      fen: '2rqr1k1/pp1bppbp/2np2pB/8/4P2P/2N2N2/PPPQ1PP1/2KR3R b - - 1 1',
      beats: [
        b('Go back to the moment the bishop arrived on h6, and make one change: Black’s rook stands on e8, not f8. He moved it there a move earlier, and not for the sake of the e-file.', 'B:e8'),
        b('In the first position Black had to take on h6, because the bishop behind g7 was attacking his rook. With the rook gone from f8, the square h8 is free and nothing is hanging. Black has a choice.', 'G:h8', 'Y:f8'),
      ],
    },
    {
      kind: 'candidates', title: 'Do not exchange it', orient: 'b',
      prompt: 'You are Black. White has just offered the exchange of bishops. Compare three moves.',
      moves: [
        { san: 'Bh8', verdict: 'best', text: 'The bishop steps into the corner and stays on the board. The dark squares are still guarded, the white bishop on h6 is looking at nothing, and it is Black who stands better.', ann: ['G:g7>h8'] },
        { san: 'Bxc3', verdict: 'good', text: 'A different idea: Black gives the bishop for a knight to wreck the pawns in front of White’s king. The engine calls it level. It can be right, but notice the price: the dark squares at home now depend on exact play.', line: 'Bxc3 Qxc3 Ne5', ann: ['B:g7>c3'] },
        { san: 'Bxh6', verdict: 'mistake', text: 'The exchange White wanted. The queen lands on h6, the knight follows to g5, and this time there is not even a rook on f8 to help. The engine gives White five pawns’ worth.', line: 'Bxh6 Qxh6 e6 Ng5', ann: ['R:g7>h6', 'R:d2>h6'] },
      ],
    },
    {
      kind: 'explain', title: 'A bishop on f6',
      fen: 'r4rk1/pp3p1p/1qnppBp1/8/4P3/2N5/PPPQ1PPP/2KR3R w - - 0 1',
      beats: [
        b('Here is the same weakness in its purest form, in a constructed position. Black’s dark-squared bishop has gone. White’s has not: it stands on f6, right in the middle of the weak squares.', 'G:f6'),
        b('Look at what it does there. It guards g7 and h8. No black pawn can attack it: the e-pawn has moved past and the g-pawn stands beside it. And Black has no dark-squared bishop to oppose it.', 'G:f6>g7', 'G:f6>h8'),
        b('A bishop like that is sometimes called a bone in the throat. Material is level, and the game is over, because the queen only has to reach h6.', 'P:d2>h6'),
      ],
    },
    {
      kind: 'move', title: 'Queen and bishop',
      prompt: 'Finish it.',
      accept: [{ san: 'Qh6', text: 'The queen threatens mate on g7, a square guarded by the bishop on f6 and attacked by nothing of Black’s. He can only put it off for one move by giving his queen away with check.', grade: 'best' }],
      otherwise: 'The bishop on f6 covers g7. Which white piece can get next to the king to use that?',
      hints: ['Your bishop guards g7.', 'The queen can reach a dark square beside the king in one move.', 'Qh6.'],
      check: 'top', mateIn: 3,
      ex: {
        quick: 'Queen to h6, and mate on g7 follows.',
        purpose: 'To show what the dark squares are worth when nothing defends them.',
        opponent: 'Black has a queen, two rooks and a knight, and none of them can guard g7.',
        pattern: 'Bishop on f6, queen on h6, mate on g7.',
        thinking: 'This is the picture to keep in your head whenever a fianchettoed bishop is about to be exchanged. If your bishop of that colour stays on and theirs goes, the pattern is two moves away.',
      },
    },
    {
      kind: 'explain', title: 'Not only around the king',
      fen: 'r1bqk2r/pp2nppp/2n1p3/3pP3/2pP4/P1P2N2/2P2PPP/R1BQKB1R w KQkq - 0 8',
      beats: [
        b('The same thing happens in the centre and on the queenside. This structure comes from the French Defence. Black has exchanged his dark-squared bishop for a knight on c3, and look at where his pawns stand: c4, d5, e6. Every one of them is on a light square.', 'Y:c4', 'Y:d5', 'Y:e6'),
        b('So those pawns guard light squares only, and the dark squares in the middle of his position, c5 and d6 above all, are guarded by no pawn and no bishop. That is a weak dark-square complex.', 'R:d6', 'R:c5'),
        b('White still has his dark-squared bishop, and it has a diagonal waiting for it: from a3 across to f8, once the a-pawn steps forward. Nothing Black has can oppose it there.', 'P:a3>a4', 'P:c1>a3', 'G:a3>f8'),
        b('Black’s remaining bishop, meanwhile, is shut in behind the very pawns that stand on its colour. One exchange has given him a bad bishop **and** a weak colour complex. The two nearly always come together.', 'R:c8'),
      ],
    },
    {
      kind: 'choice', title: 'Pawns and bishops',
      prompt: 'You have one bishop left, and it moves on light squares. Other things being equal, where do you want your central pawns?',
      options: [
        { text: 'On light squares, so that the bishop can defend them.', why: 'Then the pawns block the bishop and nobody guards the dark squares at all. You have a bad bishop and a weak colour complex at once.' },
        { text: 'On dark squares, so that pawns and bishop cover different colours between them.', correct: true, why: 'Right. Pawns on dark squares guard dark squares and leave the bishop’s diagonals open, and the bishop looks after the light squares. Between them every square is somebody’s job.' },
        { text: 'It makes no difference where the pawns stand.', why: 'It decides whether your bishop is good or bad, and whether half the board is guarded or not.' },
        { text: 'As far forward as possible, whatever the colour.', why: 'Advanced pawns leave squares behind them. Which squares they leave, and whether a bishop covers them, is exactly the question.' },
      ],
      hints: ['The pawns and the bishop should not be doing the same job.'],
    },
    {
      kind: 'review', title: 'Colour complexes',
      principle: 'Pawns cover one colour and a bishop covers the other. When the bishop that covers the gaps between the pawns is exchanged, all the squares of that colour become weak together.',
      points: [
        'Look at the pawns around a king: the colour they do not guard is the colour to attack.',
        'Find the bishop that guards that colour, and exchange it. Against a fianchetto, that means a bishop to h6 with the queen behind it.',
        'Then put your own pieces on that colour: queen, knight, and above all your own bishop of the same colour.',
        'The defender’s other bishop cannot help. It moves on the wrong squares.',
        'To defend: keep the bishop if you can, by leaving it a retreat square. If it is exchanged, cover the squares with a pawn move at once.',
        'Keep your pawns on the opposite colour to your remaining bishop.',
      ],
      exceptions: [
        'Exchanging the fianchettoed bishop is not an attack by itself. Without pieces ready to use the squares, nothing has been gained.',
        'Sometimes giving up the key bishop is right, for a wrecked pawn structure or a strong initiative. Count what you get for it.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'An exchange of bishops is always an equal exchange.', reality: 'If one of the bishops was guarding the squares around its king and the other was not, the exchange can decide the game.' },
    { myth: 'My other bishop can cover the squares the first one left.', reality: 'A bishop never changes colour. The squares the lost bishop guarded can now be covered only by pawns, knights and heavy pieces.' },
    { myth: 'Pawns should stand on the same colour as my bishop so that it protects them.', reality: 'That gives you a bad bishop and leaves the other colour unguarded. Pawns and bishop should cover different colours.' },
  ],
  takeaways: [
    'Pawns cover one colour, the bishop the other.',
    'Exchange the bishop that guards the gaps.',
    'Then occupy that colour with queen, knight and your own bishop.',
    'Keep your key bishop, or cover its squares with a pawn at once.',
  ],
  practice: { themes: ['structure-colour'], count: 8, note: 'In each position one king has lost the bishop that guarded the squares round it, and material is level. Judge whether the weak squares decide the game or whether nothing can reach them, then compare with the engine’s verdict.' },
});

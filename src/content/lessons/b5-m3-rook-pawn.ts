import { b, defineLesson } from './_dsl';

// Positions with king and rook against king and pawn, found by a search of random positions with these four pieces
// (scripts/authoring/minerp.ts) and checked with the engine at depth 26 (not with a tablebase).
const CUT = '1K6/8/3k4/8/4p3/7R/8/8 w - - 0 1';
const CROSS = 'K7/8/6k1/6p1/3R4/8/8/8 b - - 0 1';
const SHOULDER = '8/8/1k2K3/8/8/1p6/7R/8 b - - 0 1';
const SHOULDER_2 = '8/8/K7/4k3/8/3p4/8/7R b - - 0 1';
const AROUND = '4K3/8/8/3pk3/8/1R6/8/8 w - - 0 1';
const ALONE = '8/8/8/5k2/7p/K7/6R1/8 b - - 0 1';
const CHECK = '8/8/2R5/8/5p2/6k1/K7/8 w - - 0 1';
const CHECK_2 = '5R2/8/8/8/8/8/4p3/3k2K1 w - - 0 1';
const CORNER = '8/8/8/8/3K4/4R3/p7/k7 w - - 0 1';
const KNIGHT = '8/8/8/8/8/4K3/3p3R/4k3 b - - 0 1';
const KNIGHT_ROOK_PAWN = '8/8/8/8/8/6K1/R6p/6k1 b - - 0 1';
const OWN = '8/5K2/1k6/8/1p6/8/5R2/8 w - - 0 1';

export default defineLesson({
  id: 'b5-m3-rook-pawn', band: 5, module: 'b5-m3', order: 2,
  title: 'Rook against pawn: the race after the rook ending',
  summary: 'Many rook endings end in the same way. One side gives its rook for a passed pawn and runs with its own pawn, and what is left is a rook against a pawn. The rook wins if its king gets back in time and draws if it does not, and the difference is very often one move. This lesson is the five tools that decide that move: the cut along a rank, the king that crosses in time, the shoulder, the check that gains a move, and the two last resources of the pawn, stalemate and a knight. The verdicts are the engine’s at depth 26.',
  objectives: [
    'Cut the king off from its pawn along a rank, and show that the pawn is lost when it runs alone',
    'Cross the rank in time with the defending king, on the side the other king is coming from',
    'Use the king as a shoulder, with the pawn and with the rook',
    'Give the check that costs the defender a move before putting the rook behind the pawn',
    'Recognise the stalemate in the corner and the promotion to a knight, and know why a rook’s pawn spoils the second',
  ],
  concepts: ['endgame.rook-v-pawn', 'endgame.rook-defences'],
  prerequisites: ['b5-m3-preparation'],
  minutes: 40, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'What is left after the race',
      fen: CUT,
      beats: [
        b('Rook endings with passed pawns on both wings often end like this. One pawn has cost a rook, the other pawn is still on the board, and the kings are where the race left them. Here the white king is on b8, where it has just helped a pawn that is gone. Black has a pawn on e4 and his king beside it.', 'Y:b8', 'R:e4'),
        b('A rook alone does not stop a pawn that has its king with it: the king and pawn walk down the board together, and at the end the rook has to be given for the pawn. So the question is always about the kings. Either the white king gets back in time, or the black king is kept away from its pawn.'),
        b('These positions were found by a search of positions with these four pieces, and each was checked with the engine at depth 26. They were not checked with a tablebase. In every one of them a single move decides between a win and a draw.'),
      ],
    },
    {
      kind: 'move', title: 'The cut',
      fen: CUT,
      prompt: 'White to play. Your king is four files and five ranks from the pawn. One move wins, and every other move draws.',
      accept: [{ san: 'Rh5', text: 'The rook takes the fifth rank, and the black king cannot cross it. The pawn can still advance, but it advances alone. The engine has White six pawns better.', grade: 'best' }],
      wrong: [
        { san: 'Kb7', text: 'The king starts back, and it is too far. Black’s king steps to e5 and then to d4, in front of the white king, and the pawn goes down with it. The engine rates this level.', tag: 'endgame-technique', line: 'Kb7 Ke5 Kc6 Kd4' },
        { san: 'Rh4', text: 'This attacks the pawn and brings the black king to it, which is where he wanted to go. From d5 the king walks down with the pawn.', tag: 'endgame-technique', line: 'Rh4 Kd5' },
      ],
      otherwise: 'Your king cannot get back in time by walking. Find the rook move that keeps the black king away from its pawn.',
      hints: ['The black king wants to go to e5 and d4. Which rank does it have to cross?', 'A rook on a rank is a wall for a king.', 'Rh5.'],
      check: 'unique', depth: 22,
    },
    {
      kind: 'sequence', title: 'A pawn that runs alone',
      beats: [b('Black can try to run with the pawn. Watch what the rook does.')],
      moves: [
        { san: 'e3', text: 'One square.' },
        { san: 'Rh3', text: 'The rook goes behind it at once, from the side.', ann: ['G:h5>h3', 'R:h3>e3'] },
        { san: 'e2' },
        { san: 'Re3', text: 'The pawn is two squares from queening and nothing protects it. It is taken next move. If Black keeps the pawn at home instead, his king still cannot cross the fifth rank, and the white king walks back at its leisure.', ann: ['R:e2'] },
      ],
    },
    {
      kind: 'move', title: 'Across in time', orient: 'b',
      fen: CROSS,
      prompt: 'You are Black. The rook stands on the fourth rank and the white king is far away on a8. Your king has three moves forward or sideways. One of them draws.',
      accept: [{ san: 'Kf5', text: 'The king steps off the sixth rank before the rook can take the fifth, and it steps towards the centre. From f5 it goes to e4 if it has to, between the white king and the pawn. The engine rates this level.', grade: 'best' }],
      wrong: [
        { san: 'Kf6', text: 'The king stays on the sixth rank, and now the rook takes the fifth. This is the cut from the first position: the king cannot cross, and the pawn is lost if it advances alone.', tag: 'endgame-technique', line: 'Kf6 Rd5 Kg6 Kb7' },
        { san: 'Kh5', text: 'The king does cross the rank, on the wrong side. From the h-file it bars nothing, and the white king walks to d5 and e4 without meeting it. The engine has White winning.', tag: 'endgame-technique', line: 'Kh5 Kb7 g4 Kc6 Kg5 Kd5' },
      ],
      otherwise: 'Two things matter: the fifth rank, and the road of the white king. Find the move that deals with both.',
      hints: ['What does White play if your king is still on the sixth rank next move?', 'Your king can leave the sixth rank on two squares. From which side is the white king coming?', 'Kf5.'],
      check: 'unique', depth: 22,
    },
    {
      kind: 'explain', title: 'The shoulder', orient: 'b',
      fen: SHOULDER,
      beats: [
        b('The last position had a second idea in it. The black king did not only walk forward. It stood in the white king’s road.'),
        b('Two kings cannot stand next to each other. So a king takes away three squares in front of the other king, and a king that walks beside its pawn on the right side makes the enemy king go round. This is called shouldering, and in rook against pawn it is worth a whole move, often more.', 'R:d5', 'R:d6', 'R:d7'),
      ],
    },
    {
      kind: 'move', title: 'Which side of the pawn?', orient: 'b',
      fen: SHOULDER,
      prompt: 'You are Black. Your pawn is on b3 and your king must go down to help it. It can go by the a-file, the b-file or the c-file. Choose.',
      accept: [{ san: 'Kc5', text: 'By the c-file, nearest to the white king. The king on c5 takes d5 and d4 away, and the white king has to stay a file further off all the way down. The engine rates this level.', grade: 'best' }],
      wrong: [
        { san: 'Kb5', text: 'Straight down the file of the pawn, and the white king comes with it step for step: d5, d4 and c3. It arrives beside the pawn, and the pawn is lost.', tag: 'endgame-technique', line: 'Kb5 Kd5 Kb4 Kd4 Ka3 Kc3' },
        { san: 'b2', text: 'The pawn runs ahead of its king and is taken with check.', tag: 'hanging-piece', line: 'b2 Rxb2+' },
      ],
      otherwise: 'All three roads take the same number of moves. They are not the same road for the white king.',
      hints: ['Where does the white king want to go? Name the squares.', 'Your king can stand on a square that takes those squares away.', 'Kc5.'],
      check: 'unique', depth: 22,
    },
    {
      kind: 'move', title: 'The same idea, further down', orient: 'b',
      fen: SHOULDER_2,
      prompt: 'You are Black. The pawn is on d3 and the white king is coming from a6 by way of b5 and c4. Black to play and draw.',
      accept: [{ san: 'Kd4', text: 'The king takes c4 away from the white king before it gets there. Next it goes to c3, the pawn goes to d2, and the rook has to be given for it. Level, by the engine’s count.', grade: 'best' }],
      wrong: [
        { san: 'Ke4', text: 'This is a move towards the pawn too, on the side away from the white king. The white king comes to b5 and c4, then to c3, and the pawn falls.', tag: 'endgame-technique', line: 'Ke4 Kb5 Ke3 Kc4 d2 Kc3' },
        { san: 'd2', text: 'The pawn runs alone again. The rook goes to d1 and takes it.', tag: 'hanging-piece', line: 'd2 Rd1 Ke4 Rxd2' },
      ],
      otherwise: 'The white king needs the square c4. Take it away.',
      hints: ['Which square does the white king need on its way to the pawn?', 'Your king can guard that square and stay next to the pawn.', 'Kd4.'],
      check: 'unique', depth: 22,
    },
    {
      kind: 'move', title: 'The shoulder from the other side',
      fen: AROUND,
      prompt: 'Now you have the rook. The black king on e5 stands in front of your king and covers d6, e6 and f6. White to play and win.',
      accept: [{ san: 'Kd7', text: 'Round the side his king is not on. The king goes to c6 and then down the c-file, and it reaches c4 beside the pawn while the black king is on the other side of it. The engine has White winning.', grade: 'best' }],
      wrong: [
        { san: 'Ke7', text: 'The king stays in front of the black king, and it cannot pass it. The pawn advances to d4 and the kings go down the board face to face, which is a draw.', tag: 'endgame-technique', line: 'Ke7 d4' },
        { san: 'Kf7', text: 'Round the other side, which is the long way: the pawn is on the d-file, and the black king stays between. The engine rates this level.', tag: 'endgame-technique', line: 'Kf7 d4 Kg6 Ke4' },
      ],
      otherwise: 'His king is shouldering yours. Go round it, on the side where the pawn is.',
      hints: ['Your king cannot go to d6, e6 or f6. It has to go round.', 'Which way round brings it to the pawn: the d-file side or the f-file side?', 'Kd7.'],
      check: 'unique', depth: 22,
    },
    {
      kind: 'move', title: 'The king first', orient: 'b',
      fen: ALONE,
      prompt: 'You are Black. The white king is a long way off on a3, and your pawn is four squares from queening. Black to play and draw.',
      accept: [{ san: 'Kf4', text: 'The king goes first, to g3 next, and then the pawn. With the king beside it the pawn costs White his rook.', grade: 'best' }],
      wrong: [
        { san: 'h3', text: 'The pawn goes first and the rook attacks it from the side. It has to advance again, the rook steps behind it, and it is lost. You saw this in the first position.', tag: 'endgame-technique', line: 'h3 Rg3 h2 Rh3' },
        { san: 'Ke4', text: 'The king goes the wrong way. The rook attacks the pawn from h2, and the king is one move too far away to defend it.', tag: 'endgame-technique', line: 'Ke4 Rh2 Kf4 Rxh4+' },
      ],
      otherwise: 'The pawn cannot be supported from behind. Bring the king to where the pawn will need it.',
      hints: ['What does the rook do if the pawn advances to h3?', 'The pawn needs its king on g3 or g2.', 'Kf4.'],
      check: 'unique', depth: 22,
    },
    {
      kind: 'explain', title: 'A check that costs him a move',
      fen: CHECK,
      beats: [
        b('The third tool belongs to the rook. Here the black king is already next to its pawn, and the white king is on a2, five files away. A cut is no longer possible.', 'Y:a2', 'R:f4'),
        b('Count the plain way. The white king walks: b2, c2, d2. Black plays the pawn to f3, the king to g2, the pawn to f2. Black is in time, and the rook has to be given for the pawn.'),
        b('White needs one move from somewhere. A rook can sometimes take one from the other king, with a check at the right moment.'),
      ],
    },
    {
      kind: 'move', title: 'Check first',
      fen: CHECK,
      prompt: 'White to play and win. The king walk is one move too slow. Find the rook move that gains the move.',
      accept: [{ san: 'Rg6+', text: 'The king has to move, and every square is bad for it. On f3 or f2 it stands in front of its own pawn. On the h-file it has left the pawn, and the rook goes to f6 behind it, so the king has to come back. Either way Black has spent a move and the pawn has not advanced. The engine has White winning.', grade: 'best' }],
      wrong: [
        { san: 'Kb2', text: 'The plain way. The pawn advances, and when the check comes the king goes to h3 and then to g2, behind a pawn that is already on f3. Level, by the engine’s count.', tag: 'endgame-technique', line: 'Kb2 f3 Rg6+ Kh3 Rf6 Kg2' },
        { san: 'Rf6', text: 'The rook goes behind the pawn without the check, and the pawn simply advances, with the king beside it.', tag: 'endgame-technique', line: 'Rf6 f3' },
      ],
      otherwise: 'You need a move that makes Black spend one. What can a rook do to a king?',
      hints: ['Black wants to play the pawn to f3 next. Is there a move that does not let him?', 'A check has to be answered. Look at where the king can go.', 'Rg6+.'],
      check: 'unique', depth: 22,
    },
    {
      kind: 'move', title: 'The check that chooses the side',
      fen: CHECK_2,
      prompt: 'White to play. The pawn is one square from queening, and your king is next to it. One check wins and the other draws.',
      accept: [{ san: 'Rd8+', text: 'The check from behind. If the king goes to e1, it stands in front of its own pawn: the rook goes to e8 behind the pawn, the king has to step out again, and your king comes to f2. If the king goes to the c-file, it has left the pawn, and the rook goes to e8 just the same. The pawn is won in every line.', grade: 'best' }],
      wrong: [
        { san: 'Rf1+', text: 'The rook checks on a square the pawn attacks, and the pawn takes it. Your king takes the new queen, and two kings are left.', tag: 'calculation', line: 'Rf1+ exf1=Q+ Kxf1' },
        { san: 'Kf2', text: 'The king comes to the pawn and the pawn queens with check. Now Black has a queen against a rook.', tag: 'missed-threat', line: 'Kf2 e1=Q+' },
      ],
      otherwise: 'The pawn queens next move unless you check. There are two checks. Look at what the pawn attacks.',
      hints: ['If you do nothing, the pawn queens. So it has to be a check.', 'One check is on a square the pawn can capture on.', 'Rd8+.'],
      check: 'unique', depth: 22,
    },
    {
      kind: 'move', title: 'The corner',
      fen: CORNER,
      prompt: 'A rook’s pawn on the seventh, with its king in the corner in front of it. White to play. One move wins. Two natural moves draw, and one of those ends the game on the spot.',
      accept: [{ san: 'Kc3', text: 'The king lets the black king out. It has one move, to b1, and then the rook mates on e1. The win is there only because your king was close enough to cover b2 and c2.', grade: 'best' }],
      wrong: [
        { san: 'Rb3', text: 'This takes b1 and b2 from the king, and the pawn cannot move. Black has no move at all, and he is not in check: stalemate.', tag: 'endgame-technique' },
        { san: 'Kc4', text: 'One square too far. The black king comes out to b2, next to the pawn, and the pawn queens.', tag: 'endgame-technique', line: 'Kc4 Kb2' },
      ],
      otherwise: 'The black king has no move at the moment except b1. Do not take that move away. Use it.',
      hints: ['What happens if Black has no legal move and is not in check?', 'Let the king step to b1. What can the rook do then?', 'Kc3.'],
      check: 'unique', mateIn: 2,
    },
    {
      kind: 'move', title: 'The knight', orient: 'b',
      fen: KNIGHT,
      prompt: 'You are Black. If the pawn takes a queen, the rook mates on h1. If the king moves, the pawn is taken. Black to play and draw.',
      accept: [{ san: 'd1=N+', text: 'A knight, with check. White has to move the king, and the knight stays next to its own king. Rook against knight is a draw when the knight keeps close to the king, and the engine rates this level. The next lesson is about that ending.', grade: 'best' }],
      wrong: [
        { san: 'd1=Q', text: 'A queen, and mate in one.', tag: 'missed-threat', line: 'd1=Q Rh1#' },
        { san: 'Kf1', text: 'The king leaves the pawn and the rook takes it.', tag: 'hanging-piece', line: 'Kf1 Rxd2' },
      ],
      otherwise: 'The pawn has to promote, and a queen is mated. A pawn can become other things.',
      hints: ['After a queen appears on d1, what does the rook do?', 'You need a promotion that gives check.', 'd1=N+.'],
      check: 'unique', depth: 22,
    },
    {
      kind: 'sequence', title: 'A rook’s pawn spoils it', orient: 'b',
      fen: KNIGHT_ROOK_PAWN,
      beats: [b('The same position two files to the right. The pawn is on h2 now, a rook’s pawn. A queen is mated on a1 as before. Watch the knight.')],
      moves: [
        { san: 'h1=N+', text: 'The knight appears with check, in the corner.' },
        { san: 'Kf3', text: 'The king steps aside. Look at the knight’s squares: f2 and g3, and both are covered. Look at the king’s: its one move is to f1, and then the rook mates on a1.', ann: ['R:f2', 'R:g3', 'R:f1'] },
        { san: 'Ng3', text: 'So the knight has to go.' },
        { san: 'Kxg3', text: 'And it is taken. In the corner the knight has two squares and no king beside it. The engine gives mate in nine from the first position.' },
      ],
    },
    {
      kind: 'choice', title: 'Which tool?',
      prompt: 'You have the rook, your king is far away, and the enemy king stands on its third rank with its pawn two squares in front of it. Which tool do you look for first?',
      options: [
        { text: 'The cut: a rook move to the rank in front of the king', correct: true, why: 'The king has not crossed yet. If the rook takes the rank in front of it, the pawn has to run alone, and a pawn that runs alone is lost.' },
        { text: 'A check, to gain a move', why: 'A check helps when the king is already beside its pawn and you are one move short. Here a check would only push the king forward, across the rank you want to hold.' },
        { text: 'The king walk, by the shortest road', why: 'That is the plain way, and it is the one to count last. If the cut works, the king can take as long as it likes.' },
      ],
      hints: ['Think of the first position of the lesson.'],
    },
    {
      kind: 'move', title: 'On your own',
      fen: OWN,
      prompt: 'White to play and win.',
      accept: [{ san: 'Rf5', text: 'The cut. The black king is on its third rank, the rook takes the rank in front of it, and the pawn is alone: if it advances, the rook goes to f3 and b3.', grade: 'best' }],
      wrong: [
        { san: 'Ke6', text: 'The king walk. The black king crosses to c5 and shoulders yours on the way down. Level, by the engine’s count.', tag: 'endgame-technique', line: 'Ke6 Kc5' },
        { san: 'Rc2', text: 'This cuts the king off along a file, and it is the wrong wall: the king goes down the b-file with its pawn.', tag: 'endgame-technique', line: 'Rc2 Kb5' },
      ],
      otherwise: 'The black king has not crossed the middle of the board. Stop it there.',
      hints: ['Where is the black king, and where does it want to go?', 'Use the rook as a wall along a rank.', 'Rf5.'],
      check: 'unique', depth: 22, bare: true,
    },
    {
      kind: 'reason', title: 'In your own words', orient: 'b',
      fen: SHOULDER,
      prompt: 'This is the position with the pawn on b3. Explain why the black king goes to c5 and not to b5, and what would happen to the pawn if it advanced first.',
      ideas: [
        { label: 'On c5 the king takes squares from the white king', keywords: ['takes away', 'd5', 'd4', 'shoulder', 'in the way', 'blocks', 'road'] },
        { label: 'After Kb5 the white king comes down beside it and reaches the pawn', keywords: ['kd5', 'c3', 'reaches', 'beside', 'step for step', 'arrives'] },
        { label: 'Both roads take the same number of moves for Black', keywords: ['same number', 'same length', 'no slower', 'costs nothing'] },
        { label: 'A pawn that advances alone is taken', keywords: ['alone', 'rxb2', 'taken', 'lost', 'without the king'] },
      ],
      model: 'The black king needs the same number of moves by the b-file or the c-file, so it chooses by what the white king wants. The white king is coming by d5 and d4 to c3. On c5 the black king takes d5 and d4 away, and the white king has to stay one file further off, which is one move too many. After Kb5 the white king goes to d5, d4 and c3 and wins the pawn. If the pawn advances first, it is taken at once with check: a pawn in this ending never goes ahead of its king.',
    },
    {
      kind: 'review', title: 'What to keep',
      principle: 'Rook against pawn is a race between kings. The rook wins when it keeps the enemy king from its pawn or gains a move for its own king, and the pawn draws when its king walks beside it on the side the other king is coming from.',
      points: [
        'The cut: while the king with the pawn is still on its third rank, look for a rook move to the rank in front of it. A pawn that runs alone is attacked from the side, then from behind, and taken.',
        'The defender crosses that rank at the first chance, and towards the enemy king.',
        'The shoulder: of two roads of the same length, the king takes the one that stands in the other king’s way. The attacker goes round on the side of the pawn.',
        'The king goes before the pawn.',
        'A check before the rook goes behind the pawn can cost the defender a move. Check from a square the pawn does not attack.',
        'The pawn’s last resources: stalemate in the corner with a rook’s pawn, and promotion to a knight with check. A rook’s pawn has the first and not the second.',
      ],
      exceptions: [
        'These verdicts are the engine’s at depth 26. They were not checked with a tablebase, and the positions were found by a computer search, not taken from games.',
        'The cut in this lesson is made while the defending king is on its third rank and the pawn cannot queen by itself. With the king already on its fourth rank beside the pawn the same idea can fail, and then the kings have to be counted.',
        'The rules of thumb tell you which move to look at first. One file or one move of difference changes the result, so the line still has to be counted to the end.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'With a rook against a pawn, bring the king back as fast as possible.', reality: 'Look for the cut and for a check first. In the first position of the lesson the king walk draws and one rook move wins.' },
    { myth: 'The pawn should run as fast as it can.', reality: 'A pawn ahead of its king is attacked from the side and from behind and taken. The king goes first.' },
    { myth: 'A pawn on the seventh with the king next to it always costs the rook.', reality: 'Not when the king can be mated on the edge. Then only a knight promotion with check saves the game, and a rook’s pawn does not even have that.' },
  ],
  takeaways: [
    'King on its third rank: cut it off along the rank in front.',
    'Cross the rank towards the enemy king.',
    'Of two equal roads, take the one in his way.',
    'King before pawn.',
    'Check first, then behind the pawn.',
    'Corner: stalemate. Edge: a knight with check.',
  ],
  practice: { themes: ['endgame-drill:rook-v-pawn'], count: 6, note: 'Six positions against the engine. In three you have the rook and must win: by the cut, by the check, and by going round. In three you have the pawn and must draw: by crossing in time, by the shoulder, and by putting the king before the pawn.' },
  related: ['b4-m6-rook', 'b2-m5-kp-technique'],
});

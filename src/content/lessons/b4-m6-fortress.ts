import { b, defineLesson } from './_dsl';

// every position in this lesson is a constructed position, and in every one the engine's own count is level
const PERPETUAL = '6k1/2Q2pp1/7p/8/8/7P/1p2q1P1/7K w - - 0 1';
const MAD_ROOK = 'R7/8/8/6k1/8/7p/4rp1P/7K w - - 0 1';
const QUEEN_FORT = '6k1/6p1/5r2/8/8/8/4Q3/4K3 w - - 0 1';
const RIGHT_CORNER = 'k7/7R/1K6/8/8/6b1/8/8 w - - 0 1';
const WRONG_CORNER = '7k/8/6K1/8/8/8/1R1b4/8 b - - 0 1';

export default defineLesson({
  id: 'b4-m6-fortress', band: 4, module: 'b4-m6', order: 5,
  title: 'Fortresses and perpetual check',
  summary: 'A worse position is not a lost one until the other side can make progress. This lesson is about the three ways of stopping progress for good: a check that never ends, a king with no move left, and a wall that cannot be broken. You will give a perpetual check with a queen, play a rook that cannot be taken, hold a queen off with a rook and one pawn, and learn which corner saves a bishop against a rook. Every position is constructed, and every one is given as level by the engine itself.',
  objectives: [
    'Look for a perpetual check before giving up a bad position',
    'See a stalemated king as an asset: a piece that cannot be taken can check for ever',
    'Say what makes a fortress: no way in for the king, no pawn break, nothing to attack',
    'Hold a queen off with a rook and a pawn',
    'With a bishop against a rook, run to the corner the bishop cannot reach',
  ],
  concepts: ['endgame.fortress'],
  prerequisites: ['b4-m6-majority'],
  minutes: 40, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'Three ways to stop progress',
      fen: PERPETUAL,
      beats: [
        b('White is about to lose. The black pawn queens next move with check, and White has nothing on that side of the board.', 'R:b2>b1'),
        b('When your position is this bad, three things can still save it, and it is worth looking for each of them in turn.'),
        b('**A perpetual check.** If the enemy king can never get out of check, he can never use his extra move.'),
        b('**Stalemate.** If your king has no move, a piece that gives itself up cannot be taken.'),
        b('**A fortress.** If the other side has no way in, no pawn break and nothing to attack, extra material does nothing.'),
        b('A word about the engine. It counts what it can calculate, and some fortresses it scores as large advantages for a long time because it cannot calculate that nothing happens. In this lesson every position is one that the engine itself gives as level.'),
      ],
    },
    {
      kind: 'move', title: 'The first check',
      prompt: 'White to move. One check starts a perpetual. Every other move loses. Find it.',
      accept: [{ san: 'Qc8+', text: 'From c8 the queen can reach f5, and from f5 it can come back to c8. The king has only two squares and the queen has a check on each.', grade: 'best' }],
      wrong: [
        { san: 'Qb8+', text: 'This attacks the pawn and gives a check, and there is no second check that does not lose the queen. The king steps to h7 and the pawn cannot be held.', tag: 'calculation', line: 'Qb8+ Kh7 Kh2 Qc2' },
        { san: 'Qd8+', text: 'From d8 the only check on the diagonal to h7 is on d3, where the black queen takes it. So the checks stop after one move, and Black gives his own.', tag: 'calculation', line: 'Qd8+ Kh7 Qb6 Qf1+ Kh2 b1=Q' },
      ],
      otherwise: 'Black queens with check next move. Only a check that can be repeated saves the game.',
      hints: ['Give a check. Before you choose it, find the check you will give next move.', 'The king will go to h7. Which square checks it there?', 'Qc8+.'],
      reply: { move: 'Kh7', beats: [b('The king steps up.', 'B:g8>h7')] },
      check: 'unique',
    },
    {
      kind: 'move', title: 'The second check',
      prompt: 'Keep checking. There is only one way.',
      accept: [{ san: 'Qf5+', text: 'If the king goes back, the queen goes back to c8. If the pawn blocks on g6, the queen takes on f7 with check and checks on f8 and f7 for ever. Black cannot escape, and the game is drawn by repetition.', grade: 'best' }],
      otherwise: 'Without a check here Black queens. Find the check on the diagonal.',
      hints: ['Which square attacks h7 along the diagonal?', 'Qf5+.', 'The queen goes to f5.'],
      check: 'unique',
    },
    {
      kind: 'move', title: 'A king with no move',
      fen: MAD_ROOK,
      prompt: 'A new position. Black is about to queen with mate. Look at your own king first: how many moves does it have? Then find a move that draws.',
      accept: [
        { san: 'Rg8+', text: 'Your king has no move, and your pawn has no move. The rook is the only thing you can move. So if the rook is ever taken, it is stalemate, and the rook can check from anywhere, even from the square next to the king.', grade: 'best' },
        { san: 'Ra5+', text: 'This check works as well. Your king has no move, and your pawn has no move, so if the rook is ever taken it is stalemate. The rook can check from anywhere, even from the square next to the king.', grade: 'best' },
      ],
      wrong: [
        { san: 'Ra1', text: 'The rook goes back to stop the pawn, and it is mate in two: the black rook checks on e1.', tag: 'missed-threat', line: 'Ra1 Re1+ Rxe1 fxe1=Q#' },
      ],
      otherwise: 'Black mates next move unless he is in check. Any check will do, and it is worth seeing why.',
      hints: ['Can your king move? Can your pawn?', 'What happens if your rook is taken?', 'Give a check with the rook.'],
      check: 'top',
    },
    {
      kind: 'sequence', title: 'The rook that cannot be taken',
      fen: MAD_ROOK,
      beats: [b('Watch how far the rook can go.')],
      moves: [
        { san: 'Rg8+' }, { san: 'Kf6' },
        { san: 'Rf8+' }, { san: 'Ke7', text: 'The king attacks the rook, hoping it will have to leave the f-file.' },
        { san: 'Rf7+', text: 'It checks again from the square next to the king.', ann: ['R:f7>e7'] },
        { san: 'Kxf7', text: 'And this is stalemate. White’s king cannot go to g1 or g2, his pawn is blocked, and he has nothing else. If the king does not take, the rook goes on checking.', ann: ['R:g1', 'R:g2'] },
      ],
    },
    {
      kind: 'choice', title: 'Why it works',
      fen: MAD_ROOK,
      prompt: 'What has to be true of a position before a rook can do this?',
      options: [
        { text: 'The rook must be far from the enemy king.', why: 'Distance does not matter. The rook checked from the next square and could not be taken.' },
        { text: 'The side with the rook must have no other legal move at all: the king shut in, and every pawn blocked.', correct: true, why: 'Then taking the rook is stalemate. If White had one spare pawn move anywhere on the board, Black would take the rook and win.' },
        { text: 'The enemy king must be on an open board.', why: 'The king can hide behind its own pieces, and that does not help it here. What matters is that the checking side has nothing else to move.' },
      ],
      hints: ['What would happen here if White had a pawn on a2 as well?'],
    },
    {
      kind: 'explain', title: 'A fortress against a queen',
      fen: QUEEN_FORT,
      beats: [
        b('White has a queen against a rook and a pawn. On points that is nine against six, and in most positions the queen wins.'),
        b('Here the engine gives the position as level, and it is one of the best known fortresses there is. Look at what Black has built.'),
        b('The rook stands on f6, guarded by the pawn. It can also stand on h6, guarded by the same pawn. Those are its two squares.', 'G:f6', 'G:h6', 'B:g7>f6', 'B:g7>h6'),
        b('The rook shuts the white king out. The king cannot cross the sixth rank, so it can never get behind the pawn.', 'R:a6', 'R:b6', 'R:c6', 'R:d6', 'R:e6'),
        b('The black king stays next to the pawn, on g8, h7 or h8. The queen can check it as often as it likes. There is nothing for it to take, and no pawn for White to break with.', 'Y:g8', 'Y:h7', 'Y:h8'),
        b('**No way in for the king. No pawn break. Nothing to attack.** When all three are true, material does not count.'),
      ],
    },
    {
      kind: 'sequence', title: 'The queen tries',
      beats: [b('This is how the engine plays both sides.')],
      moves: [
        { san: 'Qc4+' }, { san: 'Kh7' },
        { san: 'Qc8', text: 'The queen gets behind the lines, and there is nothing there to attack.' },
        { san: 'Rh6', text: 'The rook’s other square.', ann: ['G:h6'] },
        { san: 'Qd7' }, { san: 'Rf6' },
        { san: 'Qe8' }, { san: 'Ra6', text: 'When the queen is not attacking it there, the rook can use the rest of the sixth rank for a move.' },
        { san: 'Kf2', text: 'The king sets off to help.' },
        { san: 'Rf6+' },
        { san: 'Ke3' }, { san: 'Rd6' },
        { san: 'Kf4' }, { san: 'Rf6+' },
        { san: 'Kg5', text: 'The king has come as far as it can.' },
        { san: 'Rh6', text: 'The rook is guarded here, next to the white king, and the king still cannot cross the sixth rank. Sixteen moves, and the engine’s count has been level throughout.', ann: ['G:h6', 'B:g7>h6'] },
      ],
    },
    {
      kind: 'choice', title: 'The rook’s squares',
      fen: QUEEN_FORT,
      prompt: 'The defender has to know which squares his rook belongs on. Which are they?',
      options: [
        { text: 'f6 and h6, the two squares the pawn guards.', correct: true, why: 'On either square the rook is guarded, it holds the sixth rank against the white king, and the queen cannot win it with a double attack. It may use another square on the sixth rank for one move when nothing attacks it there, and then it comes back.' },
        { text: 'Any square on the f-file.', why: 'On f1 or f2 the rook is unguarded, and a queen wins an unguarded rook with a check that attacks it as well. The rook needs the pawn’s protection.' },
        { text: 'The back rank, next to the king.', why: 'From the back rank the rook does not keep the white king out, and the fortress depends on that.' },
      ],
      hints: ['Which squares does the pawn on g7 guard?'],
    },
    {
      kind: 'explain', title: 'Bishop against rook: the right corner',
      fen: RIGHT_CORNER,
      beats: [
        b('A rook against a bishop with no pawns is a draw nearly everywhere on the board. The danger is at the edge, when the defending king is driven back. Then one thing decides it: which corner the king is in.'),
        b('Black’s bishop moves on dark squares. His king is in a light corner. That is the right corner: **the corner of the opposite colour from the bishop.**', 'G:a8', 'B:g3'),
        b('Watch why. The rook checks on the back rank.'),
      ],
    },
    {
      kind: 'sequence', title: 'The pin that is stalemate',
      beats: [b('White does his worst.')],
      moves: [
        { san: 'Rh8+', text: 'Check on the back rank.' },
        { san: 'Bb8', text: 'The bishop blocks on the square next to the king. It can do that because b8 is a dark square.', ann: ['G:b8'] },
        { san: 'Rg8', text: 'White keeps the pin, and it is stalemate. Black’s king has no square and his bishop cannot move. So White has to let go of the pin or move his king away, and then the bishop is free again. The engine gives this ending as level.', ann: ['R:g8>b8'] },
      ],
    },
    {
      kind: 'explain', title: 'The wrong corner',
      fen: WRONG_CORNER,
      beats: [
        b('The same pieces with the king in a dark corner. The bishop also moves on dark squares.', 'R:h8', 'B:d2'),
        b('Now the square next to the king on the back rank is g8, a light square. The bishop can never block there.', 'R:g8'),
        b('Black is to move, and the engine gives mate in three at most whatever he plays. The rook checks on the back rank and the bishop can only block on f8, where it is taken with mate.'),
        b('So with a bishop against a rook, if your king has to go to a corner, choose it early: the corner your bishop cannot reach.'),
      ],
    },
    {
      kind: 'choice', title: 'Which corner?',
      prompt: 'You have a bishop that moves on light squares, against a rook, and your king is being driven to the edge. Which corners are safe?',
      options: [
        { text: 'a8 and h1, the light corners, where the bishop can defend the king.', why: 'It is the other way round. In a light corner the square beside the king on the edge is dark, and a light-squared bishop cannot block there.' },
        { text: 'a1 and h8, the dark corners.', correct: true, why: 'The corner of the opposite colour from the bishop. In a dark corner the squares beside the king are light, so the bishop can block a check there, and a pinned bishop then means stalemate.' },
        { text: 'Any corner, as long as the bishop stays close.', why: 'In the wrong corner the bishop cannot block on the square beside the king, however close it stands, and the rook mates.' },
      ],
      hints: ['The bishop has to block on the square next to the king. What colour is that square in each corner?'],
    },
    {
      kind: 'reason', title: 'In your own words',
      fen: QUEEN_FORT,
      prompt: 'Explain why a queen cannot win this position against a rook and a pawn.',
      ideas: [
        { label: 'The rook is guarded by the pawn on f6 and on h6', keywords: ['guard', 'protect', 'defend', 'f6', 'h6'] },
        { label: 'The rook keeps the white king out', keywords: ['king', 'cut', 'cross', 'sixth rank', 'cannot come', 'shut'] },
        { label: 'There is nothing to attack and no pawn break', keywords: ['nothing to attack', 'no pawn', 'break', 'target', 'no weakness'] },
        { label: 'The black king stays beside the pawn', keywords: ['beside', 'next to', 'g8', 'h7', 'h8', 'stays'] },
      ],
      model: 'The rook stands on f6 or h6, where the pawn guards it, so the queen cannot win it. From there it holds the sixth rank and the f-file, so the white king cannot come near the pawn, and a queen without its king cannot win a guarded pawn. The black king stays beside the pawn on g8, h7 or h8. White has no pawn to break with and nothing to attack, so his extra material has nothing to do.',
    },
    {
      kind: 'review', title: 'What to keep',
      principle: 'A worse position is lost only when the other side can make progress. Before you give up, look for the check that never ends, the king with no move, and the wall.',
      points: [
        'Before the first check of a perpetual, find the second.',
        'When your king and pawns cannot move, your last piece cannot be taken. It can check from anywhere.',
        'A fortress needs three things: no way in for the king, no pawn break, nothing to attack.',
        'Rook and pawn against queen: the rook on the third rank from your side, guarded by the pawn, and the king beside the pawn.',
        'Bishop against rook: the corner of the opposite colour from your bishop.',
      ],
      exceptions: [
        'One spare pawn move anywhere on the board ends a stalemate defence. Count your legal moves before you rely on one.',
        'The queen fortress here is one exact arrangement. Move the pawn one rank up, or the pieces one file towards the edge, and it has to be checked again before you trust it.',
        'An engine’s count is not a reliable guide to a fortress. This lesson uses only positions it gives as level, and there are true fortresses it scores as winning for many moves.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'A queen always beats a rook and a pawn.', reality: 'Not when the rook is guarded by the pawn, keeps the king out, and there is nothing else to attack.' },
    { myth: 'A stalemated king is a weakness.', reality: 'When nothing else can move either, it makes your last piece untouchable.' },
    { myth: 'With a bishop, the king is safest in a corner the bishop can guard.', reality: 'It is safest in the corner the bishop cannot reach, because then the bishop can block on the square beside it.' },
  ],
  takeaways: [
    'Find the second check first.',
    'No legal moves: the last piece is immune.',
    'No way in, no break, no target.',
    'Rook on the third, guarded by the pawn.',
    'The corner your bishop cannot reach.',
  ],
  practice: { themes: ['endgame-drill:fortress'], count: 4, note: 'Four positions to hold against the engine: the queen’s perpetual, the rook that cannot be taken, the rook and pawn against the queen, and the bishop in the right corner.' },
  related: ['b3-m5-opposite-bishops', 'b3-m5-knight-bishop', 'b3-m5-pawn-races'],
});

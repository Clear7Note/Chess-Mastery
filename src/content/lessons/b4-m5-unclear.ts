import { b, defineLesson } from './_dsl';

// from games the engine played against itself
const ROOK = '8/1kp3p1/p3B2P/1p2P2P/8/PKQ2q2/1PP2P2/r7 b - - 6 34';
const PIECES = '3Q4/6bk/pp2p3/2pn1q2/P4PR1/7P/1PP5/1K6 b - - 1 35';
const PAWNS = 'r3r1k1/1pp2pp1/3p3p/pP1P3n/P3P3/R1Q2Nq1/1B1NRb2/7K b - - 3 24';

export default defineLesson({
  id: 'b4-m5-unclear', band: 4, module: 'b4-m5', order: 2,
  title: 'Playing unclear positions',
  summary: 'A position is unclear when counting stops working: a rook against a bishop and pawns, two pieces against a rook, a knight against three pawns. The points come out about level, and that tells you nothing about what to play. This lesson gives one question that does. In three positions from engine games the whole decision is whether the queens should stay on the board, and the answer comes from what each side’s material wants.',
  objectives: [
    'Name unlike material in words instead of adding up points',
    'Say what each side’s material wants: an ending, open lines, or an attack',
    'Ask the queen question: which side is better off with the queens exchanged?',
    'Answer it from the kings and the pawns, and then check one line',
    'Act on the answer at once, while the exchange is still on offer',
  ],
  concepts: ['practical.unclear', 'strategy.imbalances'],
  prerequisites: ['b4-m5-plans'],
  minutes: 35, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'When counting stops working', orient: 'b',
      fen: ROOK,
      beats: [
        b('Most of what you have learned about material assumes like against like: a pawn more, a piece more, the exchange more. Then you count, and the count tells you who should be exchanging pieces and who should be avoiding it.'),
        b('In this position, from a game the engine played against itself, Black has a rook and White has a bishop and three pawns for it. By the usual points that is five against six. Nobody can play a position from that.', 'Y:a1', 'Y:e6'),
        b('So do not add it up. **Say it in words:** a rook against a bishop and three pawns. Then ask what a rook wants, and what three pawns want. The two sides want different things, and the game is about which of them gets it.'),
      ],
    },
    {
      kind: 'choice', title: 'What does each side want?', orient: 'b',
      prompt: 'White has a bishop and three extra pawns for the rook, and his king stands out on b3. Black has the rook, and his queen and rook are both near that king. Which sentence describes the position?',
      options: [
        { text: 'White wants an ending, where his pawns can run. Black wants the queens on, because the white king is exposed.', correct: true, why: 'Pawns are worth most when there is nothing left to stop them or to attack their king. A rook and queen are worth most against a king in the open. Each side’s wish follows from what it has.' },
        { text: 'Black is the exchange ahead, so he wants to exchange pieces, as the side that is ahead always does.', why: 'He has a rook for a bishop, and he has paid three pawns for it. In an ending those pawns outweigh the exchange. The rule about exchanging when ahead is a rule for like material.' },
        { text: 'It is about level, so it does not matter much which pieces are exchanged.', why: 'In positions with unlike material it matters more than anywhere else. One exchange can move the engine’s count by two pawns, as the next step shows.' },
      ],
      hints: ['When are three extra pawns at their strongest?', 'Look at where the white king is standing.'],
    },
    {
      kind: 'move', title: 'The queens face each other', orient: 'b',
      prompt: 'Black to move. His queen is attacked by the white queen. He can exchange queens with check, or he can move his queen away. Find the move.',
      accept: [{ san: 'Qe4', text: 'The queen stays on the board and stays near the king. She threatens checks from a4, the pawns cannot move while the king is being chased, and the engine has White about a pawn better, which is the best Black can do.', grade: 'best' }],
      wrong: [
        { san: 'Qxc3+', text: 'The exchange gives White what his material wanted. His king is suddenly safe and in the centre, and three pawns with a bishop are too many for a rook. The engine’s count goes from one pawn to well over three.', tag: 'wrong-exchange', line: 'Qxc3+ Kxc3 gxh6 f4' },
        { san: 'Qxf2', text: 'A pawn, and the queen has left the long diagonal. The bishop checks from d5, and the h-pawn goes through.', tag: 'missed-threat', line: 'Qxf2 Bd5+ Kc8 h7' },
        { san: 'gxh6', text: 'The queen was attacked, and now she is taken with check.', tag: 'hanging-piece', line: 'gxh6 Qxf3+' },
      ],
      otherwise: 'Your queen is attacked. Decide first whether you want the queens exchanged, and then find the square.',
      hints: ['Does the side with the rook want an ending here?', 'Keep the queen, and keep her where she can check the king on b3.', 'Qe4.'],
      check: 'unique',
    },
    {
      kind: 'explain', title: 'The queen question', orient: 'b',
      beats: [
        b('One exchange was worth more than two pawns on the engine’s count, and no material changed hands. That is normal when the material is unlike.'),
        b('So in every such position, before anything else, ask the **queen question: which side is better off with the queens exchanged?** There is nearly always a clear answer, and it tells you what to do with half the moves on the board.'),
        b('Two things decide it. **The kings:** the side whose king is exposed wants the queens off, and the side attacking it wants them on. **The pawns:** the side whose compensation is pawns wants an ending, because that is where pawns are worth most.'),
        b('Here both pointed the same way. White had the exposed king and the pawns, so White wanted the exchange, and Black had to refuse it.'),
      ],
    },
    {
      kind: 'move', title: 'Two pieces against a rook', orient: 'b',
      fen: PIECES,
      prompt: 'Another engine game. Black has a bishop and a knight for White’s rook and pawn. Look at the two kings, ask the queen question, and find Black’s move.',
      accept: [{ san: 'Qf6', text: 'Black offers the exchange. His own king is the one in the open, and with the queens on White has checks without end. With them off there are no checks, and the bishop and knight go to work on the pawns. The engine has Black a pawn better, and it rates no other move higher than a draw.', grade: 'best' }],
      wrong: [
        { san: 'Qf7', text: 'The queen defends the king and keeps the queens on, which is what White wants. The rook checks on h4, the queen checks from d7, and the engine finds no way for Black to escape them. Level.', tag: 'king-safety', line: 'Qf7 Rh4+ Bh6 f5' },
        { san: 'Qf8', text: 'This also offers an exchange, on a square where White does not have to accept. He checks with the rook first and keeps the queens on. Level.', tag: 'king-safety', line: 'Qf8 Rh4+ Kg8 Qd7' },
        { san: 'Nxf4', text: 'A pawn, with the king still in the open. The queen checks on h4, the knight has to block, and the rook attacks it a second time.', tag: 'king-safety', line: 'Nxf4 Qh4+ Nh5 Rg5' },
      ],
      otherwise: 'Whose king is exposed here? That side wants the queens off.',
      hints: ['Black’s king has no pawns in front of it, and White’s queen and rook are both near it.', 'Offer the exchange of queens on a square where White can hardly refuse.', 'Qf6.'],
      check: 'unique',
    },
    {
      kind: 'explain', title: 'Same question, opposite answer', orient: 'b',
      beats: [
        b('In the first position the side with the rook kept the queens on. In the second the side against the rook took them off. The material did not decide it. The kings did.'),
        b('That is why the question has to be asked again in every position, and why there is no table to learn. “Rook against two pieces” does not have an answer. “Rook against two pieces, and it is my king that is being checked” does.', 'R:h7'),
        b('Notice also what the right move was worth. No other move in the position did better than a draw, on the engine’s count. The offer of an exchange was the only winning try, and it is a move that many players would not even look at, because it gives up the attack they do not have.'),
      ],
    },
    {
      kind: 'move', title: 'A knight against three pawns', orient: 'b',
      fen: PAWNS,
      prompt: 'A third engine game. Black has three pawns for a knight, his queen is in front of the white king, and his bishop on f2 is attacked by the rook. Ask the queen question, and find the move that gets Black what he wants.',
      accept: [{ san: 'Qh3+', text: 'Three pawns want an ending, and Black gets one. In the engine’s line the check drives the knight to h2, the queens come off on c3, and the bishop steps to d4 with an attack on the rook that took back. The engine has Black about a pawn and a half better.', grade: 'best' }],
      wrong: [
        { san: 'f5', text: 'A useful move at the wrong moment. The queens could have been exchanged this move, and now White’s queen leaves: she takes on c7, and the engine calls the game level.', tag: 'missed-plan', line: 'f5 Qxc7' },
        { san: 'Nf4', text: 'The knight joins the attack and leaves the bishop to be taken.', tag: 'hanging-piece', line: 'Nf4 Rxf2' },
        { san: 'Re7', text: 'The rook guards the pawn on c7, and White uses the move to bring a knight back to f1 and drive the queen off. The engine has White slightly better.', tag: 'missed-plan', line: 'Re7 Nf1 Qh3+ N3h2' },
      ],
      otherwise: 'Black’s compensation is pawns, and pawns want the queens off. The exchange is there now. Find the way to make it.',
      hints: ['Which side wants an ending when one has a piece and the other has three pawns?', 'The white queen on c3 can be taken by the black queen, if she gets to the third rank with check first.', 'Qh3+.'],
      check: 'unique',
    },
    {
      kind: 'explain', title: 'While it is on offer', orient: 'b',
      beats: [
        b('In this position the answer to the queen question was easy: Black has the pawns, so Black wants the ending. The hard part was to act on it at once.'),
        b('Black’s queen stood in front of the enemy king with a bishop and a knight beside her. It looked like an attack, and an attacker does not exchange queens. The engine’s other moves were all attacking or useful moves, and after each of them the chance had gone: the white queen got away, or White had time to bring a knight back to his king first.', 'Y:g3', 'Y:f2', 'Y:h5'),
        b('An exchange that you want is like a pawn that can be taken: it may not be there next move. When the queen question has a clear answer and the exchange is on the board, make it.'),
      ],
    },
    {
      kind: 'explain', title: 'The method',
      fen: ROOK, orient: 'b',
      beats: [
        b('**One: say the material in words.** A rook against a bishop and three pawns. Points are for like material.'),
        b('**Two: say what each side wants.** Pawns want an ending. A rook wants open lines and a king to aim at. Two minor pieces want targets they can attack together. An exposed king wants the queens off.'),
        b('**Three: ask the queen question,** and answer it from the kings first and the pawns second.'),
        b('**Four: check one line.** The answer tells you what kind of move to look for. It does not tell you that the move works. In all three positions the right move also had to be calculated two or three moves deep, and a general reason is no substitute for that.'),
      ],
    },
    {
      kind: 'reason', title: 'In your own words',
      fen: PIECES, orient: 'b',
      prompt: 'Black has a bishop and knight for a rook and pawn, and he offers the exchange of queens. In the first position of the lesson the side fighting against the pawns refused the exchange. Explain why the answers differ.',
      ideas: [
        { label: 'The queen question is decided by the kings first', keywords: ['king', 'exposed', 'open', 'safe'] },
        { label: 'Here Black’s own king is exposed to checks', keywords: ['checks', 'perpetual', 'h7', 'draw', 'own king'] },
        { label: 'With queens off the two pieces can attack the pawns', keywords: ['pieces', 'pawns', 'ending', 'bishop', 'knight'] },
        { label: 'In the first position the enemy king was exposed and the pawns wanted the ending', keywords: ['b3', 'three pawns', 'rook', 'white king', 'refuse'] },
      ],
      model: 'The queen question is answered from the kings first. In the second position it is Black’s own king that stands in the open, and with the queens on White has endless checks and the game is drawn. With them off the checks stop and the bishop and knight can attack White’s pawns together, so Black offers the exchange. In the first position it was the white king that was exposed, and White also had three extra pawns that would have decided an ending, so there the side with the rook had to keep the queens on.',
    },
    {
      kind: 'review', title: 'What to keep',
      principle: 'With unlike material, do not count. Say what each side has and what it wants, and ask which side is better off with the queens exchanged.',
      points: [
        'Say the material in words. Points are for like material.',
        'Pawns want an ending. Pieces and rooks want targets and an exposed king.',
        'The side whose king is exposed wants the queens off.',
        'One exchange can be worth two pawns with no material changing hands.',
        'When you want the exchange and it is on the board, make it now.',
      ],
      exceptions: [
        'The question gives the direction, not the move. Each of the three moves in this lesson also had to be checked for tactics.',
        'Sometimes the kings and the pawns point opposite ways: you have the pawns and also the attack. Then the question has no quick answer and you have to compare lines.',
        'The three positions were chosen because the engine finds exactly one good move. Most unclear positions are more forgiving.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'The side that has the rook for a minor piece is ahead, so it should exchange pieces.', reality: 'In the first position the side with the rook had paid three pawns for it, and the exchange of queens cost it more than two pawns on the engine’s count.' },
    { myth: 'With a queen near the enemy king you never exchange queens.', reality: 'In the third position the queen in front of the king was not an attack. Black’s compensation was three pawns, and the exchange was the only move that kept him better.' },
    { myth: 'If the points are level the position is level.', reality: 'Points say nothing about whose king is exposed or whose pawns will run. In all three positions one move was a pawn or more better than every other.' },
  ],
  takeaways: [
    'Unlike material: say it in words.',
    'What does each side want?',
    'Who is better off with the queens exchanged?',
    'Kings first, pawns second.',
    'Make the exchange while it is there.',
  ],
  practice: { themes: ['prac-unbal'], count: 8 },
  related: ['b4-m4-exchange', 'b2-m3-trades'],
});

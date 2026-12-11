import { b, defineLesson } from './_dsl';

// Kasparov–Andersson, Tilburg 1981 (the published score is in tests/fixtures/games/published.json)
const GAME = '1.d4 Nf6 2.c4 e6 3.Nf3 b6 4.a3 Bb7 5.Nc3 Ne4 6.Nxe4 Bxe4 7.Nd2 Bg6 8.g3 Nc6 9.e3 a6 10.b4 b5 11.cxb5 axb5 12.Bb2 Na7 13.h4 h6 14.d5 exd5 15.Bg2 c6 16.O-O f6 17.Re1 Be7 18.Qg4 Kf7 19.h5 Bh7 20.e4 dxe4 21.Bxe4 Bxe4 22.Nxe4 Nc8 23.Rad1 Ra7 24.Nxf6 gxf6 25.Qg6+ Kf8 26.Bc1 d5 27.Rd4 Nd6 28.Rg4 Nf7 29.Bxh6+ Ke8 30.Bg7';
const TOKENS = GAME.split(' ');
/** the game as a move list up to the position before the given move of the given side */
const before = (move: number, side: 'w' | 'b') => TOKENS.slice(0, 2 * (move - 1) + (side === 'b' ? 1 : 0)).join(' ');

export default defineLesson({
  id: 'b5-m1-initiative', band: 5, module: 'b5-m1', order: 3,
  title: 'The initiative against material',
  summary: 'A pawn given for the initiative is a loan, and the earlier lessons showed how to judge whether to take it out. This lesson is about the moves that come afterwards, because that is where the pawn is usually lost for nothing. It follows Kasparov against Andersson, Tilburg 1981: one pawn on move 14, and then sixteen moves in which White never takes it back. Some of those moves are threats. The important ones are quiet, and the lesson is about telling which kind the position needs.',
  objectives: [
    'Say what the initiative is: the opponent cannot make the moves his position needs',
    'Give a pawn to open the one line that stops him developing',
    'Keep the initiative with a quiet move when his freeing moves are already impossible',
    'Refuse to take the material back while it would let him finish his development',
    'Bring the last piece before the final blow',
  ],
  concepts: ['strategy.initiative-material', 'sacrifice.initiative'],
  prerequisites: ['b5-m1-restraint'],
  minutes: 45, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'Three moves from safety',
      fen: before(14, 'w'),
      beats: [
        b('Kasparov, aged eighteen, against Ulf Andersson, who was one of the hardest players in the world to beat. Tilburg 1981. Material is level.'),
        b('Black’s position looks odd and is nearly sound. He needs three moves: the bishop from f8 to e7, castles, and a pawn to d5 or c6. After those his position is sound.', 'B:f8>e7', 'B:e8>g8'),
        b('White has more of his pieces aimed at something. The bishop on b2 looks down the long diagonal at g7, and the h-pawn has been harrying the bishop on g6.', 'G:b2>g7', 'G:h4'),
        b('That is what the initiative means here: for the moment White can ask questions and Black has to answer them. It does not last. The engine has White a little over a pawn better before Black’s 13th move, and it thinks 13…h6 was a slip that doubles it.'),
        b('The question is how to use the next move. If White simply develops with Bg2, Black plays …d5, shuts the long diagonal, and makes his three moves. The engine then has White barely half a pawn better.'),
      ],
    },
    {
      kind: 'move', title: 'One pawn for one diagonal',
      prompt: 'Black is about to play …d5 and close the long diagonal. Find the move that keeps it open for good, at the cost of a pawn.',
      accept: [{ san: 'd5', text: 'The pawn gives itself up so that the diagonal from b2 to g7 can never be closed by a pawn on d5. Now the bishop on f8 is tied to g7: if it moves, the pawn falls. And while that bishop cannot move, Black cannot castle. This is the engine’s first choice by more than half a pawn.', grade: 'best' }],
      wrong: [
        { san: 'Bg2', text: 'A natural developing move, and Black answers …d5. The diagonal is shut, the bishop on f8 comes out, and Black castles. The engine’s count drops from over two pawns to about half a pawn.', tag: 'passive-play', line: 'Bg2 d5' },
        { san: 'e4', text: 'This takes the centre and leaves the long diagonal blocked by White’s own d-pawn. Black plays …d5 and develops. The engine has it a pawn and a half worse than the game move.', tag: 'missed-plan', line: 'e4 d5' },
      ],
      otherwise: 'That gives Black time for …d5 or …Be7. Which white piece is aimed at g7, and what stands in its way?',
      hints: ['Which white pawn blocks the bishop on b2?', 'Where can that pawn go so that it can never be replaced by a black one on d5?', 'd5.'],
      reply: { move: 'exd5', beats: [b('Andersson takes. The engine agrees: declining was no better.', 'B:e6>d5')] },
      check: 'top',
    },
    {
      kind: 'sequence', title: 'The pawn is not wanted back',
      beats: [b('One move each.')],
      moves: [
        { san: 'Bg2', text: 'The bishop attacks the pawn on d5.', ann: ['G:g2>d5'] },
        { san: 'c6', text: 'Black guards it. He is a pawn ahead, and his bishop on f8 still cannot move.', ann: ['B:c7>c6', 'R:f8'] },
      ],
    },
    {
      kind: 'move', title: 'A quiet move',
      prompt: 'White is a pawn down. He can chase the bishop with h5, open the centre with e4, bring the queen out, or do something slower. What does the position need?',
      accept: [{ san: 'O-O', text: 'Nothing is threatened, and it is the engine’s first choice by a pawn. The reason is that Black has no useful move to make with the time. If the bishop goes to e7, the bishop on b2 takes on g7. So White finishes his own development first and opens the centre when his rook is on e1.', grade: 'best' }],
      wrong: [
        { san: 'h5', text: 'The bishop is driven to a better square. From d3 it stops White castling, and the initiative changes hands for a moment. The engine has this more than a pawn worse than castling.', tag: 'premature-attack', line: 'h5 Bd3' },
        { san: 'Qg4', text: 'Black answers …h5 with gain of time, and the queen has to go back. The engine’s count falls to under half a pawn.', tag: 'premature-attack', line: 'Qg4 h5 Qd1' },
        { san: 'e4', text: 'The right idea, a move too soon. With the king still on e1, Black takes and plays …d5, and his bishop comes out. The engine has it a pawn worse than castling first.', tag: 'premature-attack', line: 'e4 dxe4 Nxe4 d5', soft: true },
      ],
      otherwise: 'Ask what Black would do with a free move. If the answer is nothing, White has time to bring every piece into play first.',
      hints: ['If Black plays …Be7, what does the bishop on b2 take?', 'So Black cannot free himself yet. Which white pieces are not yet in the game?', 'Castle.'],
      reply: { move: 'f6', beats: [b('Black shuts the diagonal with the only pawn that can. It costs him the squares e6 and g6, and the bishop on g6 has lost its guard.', 'B:f7>f6', 'Y:e6', 'Y:g6')] },
      check: 'top',
    },
    {
      kind: 'explain', title: 'What the pawn bought',
      beats: [
        b('Count the material: White is a pawn down. Now count the pieces that can do something.'),
        b('Black’s king is still on e8. His bishop on f8 has not moved. His knight on a7 is a long way from anything. His rooks do not see each other.', 'R:e8', 'R:f8', 'R:a7'),
        b('White has castled. Both bishops have diagonals, and the rook is ready to go to e1.', 'G:b2', 'G:g2', 'G:f1>e1'),
        b('The engine has White more than three pawns better. That number will not last on its own account. If Black gets …Be7, …O-O and …d6 in, most of it disappears.'),
        b('So from here every white move is measured against one thing: does it stop Black completing his development, or bring a new piece in before he does?'),
      ],
    },
    {
      kind: 'sequence', title: 'Rook to the open file',
      beats: [b('One move each.')],
      moves: [
        { san: 'Re1', text: 'The engine would have opened the centre at once with e4, and rates that a pawn higher. Kasparov brings the rook first.', ann: ['G:f1>e1'] },
        { san: 'Be7', text: 'At last the bishop moves. Black is one move from castling.', ann: ['B:f8>e7', 'B:e8>g8'] },
      ],
    },
    {
      kind: 'move', title: 'One move from castling',
      prompt: 'Black is ready to castle. Find the move that stops him.',
      accept: [{ san: 'Qg4', text: 'The queen attacks the bishop on g6, which the f-pawn no longer guards. If Black castles, the bishop is taken. If the bishop moves, g7 falls. The king has to guard it himself, and after that there is no castling. The engine’s first choice by a pawn and a half.', grade: 'best' }],
      otherwise: 'Black castles next move and his troubles are mostly over. Something in his position stopped being guarded when the f-pawn moved.',
      hints: ['Which black piece did the pawn on f7 guard?', 'Which white piece can attack it at once?', 'Qg4.'],
      reply: { move: 'Kf7', beats: [b('The only move that keeps material level. The king will stay in the middle for the rest of the game.', 'B:e8>f7')] },
      check: 'top',
    },
    {
      kind: 'sequence', title: 'The bishop is shut away',
      beats: [b('One move each.')],
      moves: [
        { san: 'h5', text: 'The pawn fixes g6 as a square for the queen.', ann: ['G:h4>h5', 'Y:g6'] },
        { san: 'Bh7', text: 'The bishop is safe here and sees nothing.', ann: ['R:h7'] },
      ],
    },
    {
      kind: 'move', title: 'Open the centre',
      prompt: 'Every white piece is developed and Black’s king is on f7. Now open the lines.',
      accept: [{ san: 'e4', text: 'The e-file and the long diagonal both open on to the king. Black is still a pawn ahead, and it does not matter: White has two rooks, two bishops, a knight and a queen to bring, and Black’s rook on h8 and knight on a7 are not there. The engine’s first choice.', grade: 'best' }],
      otherwise: 'White’s pieces are all on good squares already. What they lack is open lines towards f7.',
      hints: ['Which pawn move attacks d5?', 'Which file does it open for the rook on e1?', 'e4.'],
      reply: { move: 'dxe4', beats: [b('Black has little choice. The engine preferred to push past with …d4, and has him lost either way.')] },
      check: 'top',
    },
    {
      kind: 'sequence', title: 'The last piece',
      beats: [b('The next three moves.')],
      moves: [
        { san: 'Bxe4' },
        { san: 'Bxe4' },
        { san: 'Nxe4', text: 'The knight looks at f6, d6 and c5.', ann: ['G:e4>f6', 'G:e4>d6'] },
        { san: 'Nc8', text: 'The knight starts the long walk back from a7.' },
        { san: 'Rad1', text: 'Another quiet move. The last white piece comes to an open file before anything is forced. Kasparov is still a pawn down.', ann: ['G:a1>d1'] },
        { san: 'Ra7' },
      ],
    },
    {
      kind: 'sequence', title: 'Breaking in',
      beats: [b('Every white piece is in play. The pawn on f6 is guarded by a pawn and a bishop. Watch how Kasparov gets past it.')],
      moves: [
        { san: 'Nxf6', text: 'The knight gives itself for the pawns in front of the king. If the bishop takes, the queen checks on g6, the bishop on f6 falls, and the engine has White ten pawns ahead. So the pawn has to take.', ann: ['G:e4>f6'] },
        { san: 'gxf6' },
        { san: 'Qg6+', ann: ['G:g4>g6'] },
        { san: 'Kf8', text: 'White is a knight behind. The engine still has him more than four pawns ahead. It also says the sacrifice was not needed: the queen check on g6 a move earlier, or the bishop to d4, kept the knight and were worth about a pawn more by its count. Kasparov’s way was the direct one, and it wins as well.' },
      ],
    },
    {
      kind: 'move', title: 'Not a check',
      prompt: 'White is a piece down and has just one piece next to the king. Which piece is not yet in the attack, and where does it go?',
      accept: [
        { san: 'Bc1', text: 'The bishop that started the whole plan on b2 changes diagonals and aims at h6. A piece down, White plays a move that is not a check or a capture, because Black cannot use the time: his rook on h8 and his knight on c8 are too far away. The engine has White more than four pawns ahead.', grade: 'best' },
        { san: 'Rxe7', text: 'This wins too, by the engine’s count: the queen takes the rook, and the bishop takes on f6 with an attack on queen and rook. Kasparov chose the quieter move.', grade: 'good' },
      ],
      wrong: [
        { san: 'Bxf6', text: 'Too soon. The bishop is taken, and when the rook comes to e6 Black gives his queen for enough material. The engine has the position level.', tag: 'premature-attack', line: 'Bxf6 Bxf6 Re6 dxe6 Rxd8+ Bxd8' },
      ],
      otherwise: 'That gives Black a move to bring a piece back. One white piece is still pointing at a diagonal that Black closed on move 16.',
      hints: ['Which white piece is doing nothing where it stands?', 'Which black pawn next to the king is guarded only by the rook?', 'Bc1.'],
      reply: { move: 'd5', beats: [b('Black makes room for his knight on d6.')] },
      check: 'top',
    },
    {
      kind: 'move', title: 'One more piece',
      prompt: 'The bishop is ready to take on h6. Do it now, or bring another piece first?',
      accept: [{ san: 'Rd4', text: 'The rook is going to g4, next to the queen. Only then does the bishop take. The engine’s first choice by two pawns.', grade: 'best' }],
      wrong: [
        { san: 'Bxh6+', text: 'The rook takes, the queen takes the rook, and White has rook and two pawns for two pieces with the attack half spent. The engine has it more than two pawns worse than bringing the rook first.', tag: 'premature-attack', line: 'Bxh6+ Rxh6 Qxh6+ Kg8', soft: true },
      ],
      otherwise: 'The engine has one move well ahead of the rest here. Look for a way to bring a rook to the g-file.',
      hints: ['Which white pieces are not yet near the king?', 'Which rook can reach the g-file in two moves?', 'Rd4.'],
      reply: { move: 'Nd6', beats: [b('The knight has arrived at last.')] },
      check: 'top',
    },
    {
      kind: 'sequence', title: 'The end',
      beats: [b('The last three moves.')],
      moves: [
        { san: 'Rg4', ann: ['G:d4>g4'] },
        { san: 'Nf7' },
        { san: 'Bxh6+', text: 'Now, with the rook on g4.' },
        { san: 'Ke8' },
        { san: 'Bg7', text: 'Black resigned. The rook on h8 is attacked and the h-pawn is free to run. The engine has White about eight pawns ahead. On the board he is still a knight for a pawn behind.', ann: ['G:h6>g7', 'R:h8', 'G:h5>h8'] },
      ],
    },
    {
      kind: 'explain', title: 'Sixteen moves without taking it back',
      fen: before(31, 'w'),
      beats: [
        b('Follow the material through the game. Level at move 13. A pawn down from move 14 to move 23. A knight down from move 24. A knight for a pawn down at the end.'),
        b('At no point did White take anything back because it was there to be taken. On move 15 the bishop attacked the pawn on d5 and never took it.'),
        b('Now sort White’s moves into two kinds. Threats: Qg4, h5, e4. Quiet moves: castling, Re1, Rad1, Bc1, Rd4. There are more quiet ones.'),
        b('A quiet move keeps the initiative when the opponent’s freeing moves are already impossible. After 14.d5 the bishop on f8 could not move, so White had time to castle. After 18.Qg4 the king could not castle, so White had time for the last rook. After 25.Qg6+ the rook on h8 and the knight on c8 could not get back, so White had time for Bc1 and Rd4.'),
        b('A threat is needed at the moment the opponent is about to free himself. Black was one move from castling at move 18. That was the move for Qg4.'),
      ],
    },
    {
      kind: 'choice', title: 'Threat or quiet move?',
      fen: before(16, 'w'),
      prompt: 'This is the position before White’s 16th move again. White castled, and the engine agreed. What made a quiet move right here?',
      options: [
        { text: 'Black could not use the time: his bishop on f8 was tied to g7, so he could not castle.', correct: true, why: 'That is the test. Ask what the opponent does with a free move. Here every way of developing lost the pawn on g7, so White could afford to bring his own king to safety and his rook to the e-file.' },
        { text: 'A pawn down, White needed to be careful.', why: 'Caution had nothing to do with it. Castling was the most dangerous move on the board, because it prepared e4 with the rook behind it.' },
        { text: 'There were no threats available.', why: 'There were several: h5, Qg4 and e4 all attacked something. The engine has each of them at least a pawn worse than castling, because each lets Black improve a piece in reply.' },
      ],
      hints: ['What happens to g7 if the bishop on f8 moves?'],
    },
    {
      kind: 'reason', title: 'In your own words',
      fen: before(14, 'w'),
      prompt: 'This is the position before 14.d5 again. Explain what White got for the pawn, and why he did not take it back when he could.',
      ideas: [
        { label: 'The long diagonal stays open against g7', keywords: ['diagonal', 'g7', 'b2', 'long'] },
        { label: 'The bishop on f8 cannot move, so Black cannot castle', keywords: ['f8', 'castle', 'castling', 'develop', 'tied'] },
        { label: 'Black’s king stays in the centre', keywords: ['king', 'centre', 'center', 'middle', 'f7'] },
        { label: 'Taking the pawn back would give Black time to develop', keywords: ['time', 'tempo', 'free move', 'finish', 'catch up', 'develop'] },
        { label: 'White brings every piece before breaking in', keywords: ['every piece', 'all his pieces', 'last piece', 'rook', 'bring'] },
      ],
      model: 'The pawn kept the long diagonal open, so the bishop on b2 attacked g7 and Black’s bishop on f8 could not move without losing it. That meant Black could not castle, and his king stayed in the centre. White did not take the pawn back because the move spent on it would have let Black finish his development. He used the time to castle, bring both rooks to the centre files and open the position with e4, and only broke in on f6 when every piece was ready.',
    },
    {
      kind: 'review', title: 'What to keep',
      principle: 'The initiative is the opponent’s inability to make the moves he needs. Keep it by stopping those moves, and use the time to bring every piece. The material can wait.',
      points: [
        'Before giving a pawn, name the one thing it stops the opponent doing.',
        'Each move afterwards, ask what he would do with a free move. If the answer is nothing, play a quiet move and bring a new piece.',
        'When he is one move from freeing himself, that is the move for a threat.',
        'Do not take the material back while the move would let him finish his development.',
        'Bring the last piece before the final blow. A sacrifice with one rook still at home is a move too soon.',
      ],
      exceptions: [
        'This works against a king in the centre or a group of pieces that cannot get out. Against a sound, developed position a pawn is a pawn, and the engine will say so within a few moves.',
        'The engine went its own way twice here, with e4 a move earlier on move 17 and a rook instead of the knight on move 22, and on move 24 it preferred two calmer moves to the knight sacrifice by about a pawn. An initiative this strong can be kept in more than one way.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'Keeping the initiative means making a threat every move.', reality: 'Five of White’s moves after the sacrifice were quiet: castling, two rook moves to the centre, Bc1 and Rd4. Each was played when Black had no way to use the time.' },
    { myth: 'After a sacrifice, win the material back as soon as you can.', reality: 'White never won it back. He ended a knight for a pawn behind, with the engine giving him about eight pawns. The pawn on d5 was attacked on move 15 and never taken.' },
    { myth: 'When you are a piece down, give checks.', reality: 'On move 26, a piece down, Kasparov played Bc1 and then Rd4. The engine has the immediate check on h6 on move 27 more than two pawns worse.' },
  ],
  takeaways: [
    'A pawn for one open line.',
    'What does he do with a free move?',
    'Nothing: play quietly, bring a piece.',
    'One move from freedom: threaten.',
    'Last piece first, then break in.',
  ],
  practice: { themes: ['master-initiative'], count: 6, note: 'Positions from three published games in which material was given for time: this one, Karpov against Kasparov (1985, game 16) and Morphy’s game at the opera (1858). In each position the engine rates the move played as its best or as good as its best, and at most three moves are that good. The positions are not explained by hand: after your answer you see the engine’s line and its best other move.' },
  related: ['b4-m4-initiative', 'b4-m4-pawn', 'b4-m1-compensation'],
});

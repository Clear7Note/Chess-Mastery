import { b, defineLesson } from './_dsl';

// from games the engine played against itself
const NOW = 'r2qk2r/1p2bppp/1np5/p3p3/P1bPP3/6P1/1PQ1NPBP/R1B2RK1 b kq - 0 16';
const STORM = 'r1bq1rk1/p2nppbp/3p1np1/2p5/1p1PP1PP/4BP2/PPPQN3/2KR1BNR w - - 0 11';
const GRAB = '1k2r1r1/ppqn3p/2p1pp1Q/8/1P1P2b1/6P1/P2N1PBP/R3R1K1 w - - 7 25';
const LAST = '2kr1b1r/pp2qp2/1np1pp2/5b2/2PP1B1p/1Q3NP1/PP3PBP/R2R2K1 w - - 2 15';

export default defineLesson({
  id: 'b4-m5-convert', band: 4, module: 'b4-m5', order: 3,
  title: 'Converting pressure',
  summary: 'Better development, more active pieces and the initiative are advantages that do not last. Sooner or later they have to be turned into something that does: a pawn, a better structure, a won ending. This lesson is about the timing. Take too late and the chance has gone. Take too early and the pressure goes with the pawn. Four positions from engine games show both, with one question that tells them apart.',
  objectives: [
    'Know which advantages pass and which stay, and that the first kind has to be exchanged for the second',
    'Take material at the moment when the opponent is one move from defending it',
    'Refuse a pawn when taking it gives the opponent the time or the lines he lacks',
    'Ask before taking: what will he play if I wait, and what will he play if I take?',
    'Leave pawns alone on the side of the board where your own king stands, while your attack is running',
  ],
  concepts: ['practical.convert', 'evaluation.lasting'],
  prerequisites: ['b4-m5-unclear'],
  minutes: 40, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'Pressure does not keep', orient: 'b',
      fen: NOW,
      beats: [
        b('Some advantages stay on the board whatever happens: an extra pawn, a weak pawn in the enemy camp, the better minor piece. Others are there only for the moment: a lead in development, a pin, a piece that is tied to a defence, an attack. Give the opponent two quiet moves and they are gone.'),
        b('So the second kind has to be turned into the first, and there is a right moment for it. The two mistakes are opposite. One is to wait a move too long, when the opponent was a move from putting everything right. The other is to take the first thing on offer, when the pressure was worth more than what it won.'),
        b('The position is from a game the engine played against itself. Material is level and it is Black’s move. One of his bishops is doing something that will not last.'),
      ],
    },
    {
      kind: 'squares', title: 'What is temporary here?', orient: 'b',
      prompt: 'Black’s bishop on c4 attacks a white piece that cannot move without losing something behind it. Tap that piece and the piece behind it.',
      what: 'pieces', answer: ['e2', 'f1'],
      right: 'The knight on e2 and the rook on f1. If the knight moves, the bishop takes the rook. So for the moment the knight is not really defending the pawn on d4. One move by the rook, and it will be.',
      wrongText: 'Follow the bishop’s diagonal from c4 towards White’s king.',
      revealAnn: ['R:c4>e2', 'R:c4>f1', 'Y:d4'],
      hints: ['The bishop on c4 looks along a diagonal towards f1.', 'The first piece on that diagonal is a knight. What stands behind it?'],
    },
    {
      kind: 'move', title: 'Now', orient: 'b',
      prompt: 'You are Black. The knight on e2 is pinned to the rook, so the pawn on d4 has one defender fewer than it seems. You would also like to castle. What do you play?',
      accept: [{ san: 'exd4', text: 'The pawn is taken while the pin lasts. The knight cannot take back, because the queen would take the knight. The engine has Black nearly three pawns better: he has won a pawn, and the pawn threatens to go on to d3 and fork the queen and the knight.', grade: 'best' }],
      wrong: [
        { san: 'O-O', text: 'The natural move, and the moment has gone. White plays a rook to d1: the rook is out of the bishop’s line, the knight is free, and the pawn is defended. The engine calls the game level.', tag: 'conversion', line: 'O-O Rd1 Bxe2 Qxe2 exd4 Be3' },
        { san: 'Bxe2', text: 'This wins the pawn as well, at the price of the bishop and the pin: the queen takes back, a rook comes to d1, and White’s two bishops are worth the pawn. The engine calls the game about level.', tag: 'conversion', line: 'Bxe2 Qxe2 exd4 Rd1' },
        { san: 'Qxd4', text: 'The right pawn with the wrong piece: the knight takes the queen.', tag: 'hanging-piece', line: 'Qxd4 Nxd4' },
        { san: 'Bb4', text: 'A developing move that leaves the pawn alone, and White defends it with the rook.', tag: 'conversion', line: 'Bb4 Rd1' },
      ],
      otherwise: 'The pin on the knight is there now and will not be there after White’s next move. Use it.',
      hints: ['Count the defenders of the pawn on d4, leaving out the pinned knight.', 'Take the pawn with the piece you can best afford to lose.', 'exd4.'],
      check: 'unique',
    },
    {
      kind: 'explain', title: 'The question to ask',
      beats: [
        b('**What will he play if I wait?** That question would have settled it. White’s next move was obvious: a rook to d1. After it the pin is gone and the pawn is safe. Black’s advantage was the pin, the pin had one move left to live, and so it had to be spent at once.'),
        b('This is what the right moment looks like. The opponent has a problem, and he has a move that solves it. Your chance is the move before that one.'),
        b('Castling was a good move in itself. It could wait and the pawn could not. When a good move and a necessary move compete, the good move waits.'),
      ],
    },
    {
      kind: 'candidates', title: 'The other mistake',
      fen: STORM, depth: 18,
      prompt: 'Another engine game. The kings have castled on opposite sides, and White’s pawns are already advancing on the black king. A pawn can be taken on c5. Compare three moves for White.',
      moves: [
        { san: 'dxc5', verdict: 'mistake', text: 'A pawn is won for the moment, and the engine’s count drops from more than a pawn in White’s favour to nothing. The pawn that left d4 was guarding e5: a black knight lands there at once, the queen comes to a5 with threats against the white king, and Black takes the pawn back when he likes.', ann: ['R:d4>c5', 'Y:d7>e5', 'Y:d8>a5'] },
        { san: 'h5', verdict: 'best', text: 'The attack goes on. The h-pawn will open a file against the black king, and White has not spent a move on anything else.', ann: ['G:h4>h5'] },
        { san: 'Bh6', verdict: 'best', text: 'The bishop offers to exchange the best defender of the black king. The engine rates this almost as highly as the pawn advance.', ann: ['G:e3>h6', 'Y:g7'] },
      ],
    },
    {
      kind: 'explain', title: 'What the pawn would have cost',
      beats: [
        b('**What will he play if I take?** White’s advantage was a pawn storm that was a move or two ahead of Black’s. Taking on c5 spent one of those moves, on the wrong side of the board.', 'Y:g4', 'Y:h4'),
        b('It did worse than lose time. The pawn on d4 kept the black knight out of e5. Once it has gone, the knight arrives there and looks at c4, d3 and f3, deep in White’s position.', 'R:d4', 'Y:e5'),
        b('A useful rule for positions like this: while your attack is running, leave the pawns alone on the side where your own king lives. Every capture there opens a line, and the lines belong to the attacker.'),
      ],
    },
    {
      kind: 'move', title: 'A pawn on the far side',
      fen: GRAB,
      prompt: 'A third engine game. Material is level, and the engine has White more than three pawns better: his pawns are about to open the files in front of the black king. The queen can take a pawn on h7. Find a better move.',
      accept: [
        { san: 'b5', text: 'The file opens in front of the king, and the queen is still on h6, tying Black’s pieces to the pawn on f6. The engine’s first choice.', grade: 'best' },
        { san: 'Rac1', text: 'The rook takes the c-file before the pawn advances. The engine rates it level with the advance.', grade: 'best' },
        { san: 'a4', text: 'The pawn supports the advance of its neighbour. A little slower, and still far better than taking on h7.', grade: 'good' },
      ],
      wrong: [
        { san: 'Qxh7', text: 'A pawn, and the engine takes away nearly half of White’s advantage for it. The bishop attacks the queen, then a rook attacks it, and when the queen has got home Black has the h-file and two free moves.', tag: 'conversion', line: 'Qxh7 Bf5 Qh6 Rh8 Qe3' },
        { san: 'Qe3', text: 'The queen comes back of her own accord, and Black gets the same free moves without even losing a pawn. He advances in the centre.', tag: 'passive-play', line: 'Qe3 e5' },
      ],
      otherwise: 'White’s advantage is on the queenside, where the black king is. Find the move that opens it up.',
      hints: ['Where is the black king, and which white pawn can open a file in front of it?', 'The b-pawn can advance at once, or a rook can come to the c-file first.', 'b5.'],
      check: 'top',
    },
    {
      kind: 'explain', title: 'Why not the pawn?',
      beats: [
        b('Ask the second question again. **What will he play if I take?** The bishop comes to f5 with an attack on the queen, and then a rook comes to h8 with another. Two developing moves for nothing, and an open file towards the white king.', 'R:g4>f5', 'R:g8>h8'),
        b('Now ask the first. **What will he play if I wait?** Nothing that helps: the pawn on h7 is not going anywhere, and Black has no move that stops the b-pawn. So there is no hurry, and the pressure is worth more than the pawn.'),
        b('The two questions together are the whole test. Take when waiting lets him fix it. Wait when taking lets him out.'),
      ],
    },
    {
      kind: 'move', title: 'Try it',
      fen: LAST,
      prompt: 'A fourth engine game. Material is level and White has the better position. Black’s pawn on h4 can be taken, and it can also take on g3 itself. Take it, or keep building?',
      accept: [{ san: 'Nxh4', text: 'Now, because next move the pawn would have exchanged itself on g3. The rook cannot take the knight without being taken by the g-pawn. The engine has White two and a half pawns better, and after any quiet move less than one.', grade: 'best' }],
      wrong: [
        { san: 'a3', text: 'A quiet move, and the pawn is exchanged: Black takes on g3, and the pawn White could have won has been traded for one of his own.', tag: 'conversion', line: 'a3 hxg3 hxg3' },
        { san: 'gxh4', text: 'The pawn is won and the king’s cover is broken to win it. The engine has Black slightly better: his queen comes to b4, and the pawns in front of the white king are broken.', tag: 'king-safety', line: 'gxh4 Qb4' },
        { san: 'c5', text: 'This gains space and lets the pawn go. The knight comes to d5, and the engine has White less than a pawn better where he could have had two and a half.', tag: 'conversion', line: 'c5 Nd5' },
      ],
      otherwise: 'Ask what Black plays if you wait. The pawn on h4 has a capture of its own.',
      hints: ['What will the pawn on h4 do next move if it is still there?', 'Two pieces can take it. One of them leaves your king’s pawns as they are.', 'Nxh4.'],
      check: 'unique',
    },
    {
      kind: 'explain', title: 'What to convert into',
      beats: [
        b('A pawn is the commonest thing to turn pressure into, and the easiest to count. It is not the only one.'),
        b('**A structure.** Sometimes the pressure cannot win a pawn and can force a weakness: an isolated or doubled pawn, a hole in front of the king. That lasts as well as a pawn does.'),
        b('**An ending.** Sometimes the best use of active pieces is to exchange them for the opponent’s best defenders and reach an ending in which your rook or king is the more active.'),
        b('In each case ask the same two questions. What does he play if I wait? What does he play if I do it now?'),
      ],
    },
    {
      kind: 'reason', title: 'In your own words', orient: 'b',
      fen: NOW,
      prompt: 'Black can take on d4 now or castle first. Explain why the pawn has to be taken at once, using the question “what will he play if I wait?”',
      ideas: [
        { label: 'The knight on e2 is pinned to the rook on f1', keywords: ['pin', 'knight', 'e2', 'f1', 'rook'] },
        { label: 'So the pawn on d4 is short of a defender for the moment', keywords: ['defender', 'd4', 'loose', 'undefended', 'cannot take back', 'recapture'] },
        { label: 'If Black waits, a rook goes to d1 and the pin is gone', keywords: ['rd1', 'd1', 'rook moves', 'unpin', 'next move', 'wait'] },
        { label: 'Castling can be played later; the pawn cannot be won later', keywords: ['castl', 'later', 'wait', 'keep'] },
      ],
      model: 'The bishop on c4 pins the knight on e2 against the rook on f1, so the knight cannot take back on d4 and the pawn is a defender short. That lasts for one move. If Black castles, White moves the rook to d1: it leaves the bishop’s diagonal and defends the pawn, and the engine calls the game level. Castling will still be there next move and the pawn will not, so Black takes now and castles afterwards.',
    },
    {
      kind: 'review', title: 'What to keep',
      principle: 'Pressure has to be turned into something that lasts, at the right moment. Two questions find it: what will he play if I wait, and what will he play if I take?',
      points: [
        'Pins, a lead in development, the initiative and an attack are temporary. A pawn, a weakness and a better ending are not.',
        'Take when the opponent is one move from defending. That move of his is the one to get in front of.',
        'Leave a pawn alone when taking it gives him time, a file or a diagonal that he lacks.',
        'While your attack is running, do not open lines on the side where your own king lives.',
        'A good move can wait for a necessary one.',
      ],
      exceptions: [
        'The verdicts are the engine’s. In the first position it rated the capture nearly three pawns better than castling; in the second it rated the capture more than a pawn worse than going on with the attack.',
        'A pawn that can be taken safely and costs nothing should be taken. The second question usually has a dull answer, and then the pawn is simply a pawn.',
        'Sometimes neither question gives a clear answer. Then it is a matter of judgement, and the lesson on unclear positions applies.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'A pawn is a pawn: take it and think afterwards.', reality: 'On h7 and on c5 the pawn cost White about a pawn and a half of the engine’s count, because of what Black did with the moves and the lines the capture gave him.' },
    { myth: 'First finish development, then win material.', reality: 'In the first position castling first let the pawn be defended, and the game was level. The pin was only there for one move.' },
    { myth: 'Keeping the pressure on is always the stronger way to play.', reality: 'Pressure that is not converted passes. On h4 one quiet move would have let the pawn exchange itself.' },
  ],
  takeaways: [
    'Pressure passes. Turn it into something that stays.',
    'What will he play if I wait?',
    'What will he play if I take?',
    'Take when waiting lets him fix it.',
    'Wait when taking lets him out.',
  ],
  practice: { themes: ['prac-cash'], count: 8 },
  related: ['b4-m1-lasting', 'b2-m3-simplify'],
});

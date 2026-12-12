import { b, defineLesson } from './_dsl';

// Kasparov–Shirov, Horgen 1994 (the published score is in tests/fixtures/games/published.json)
const GAME = '1.e4 c5 2.Nf3 e6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 Nc6 6.Ndb5 d6 7.Bf4 e5 8.Bg5 a6 9.Na3 b5 10.Nd5 Be7 11.Bxf6 Bxf6 12.c3 Bb7 13.Nc2 Nb8 14.a4 bxa4 15.Rxa4 Nd7 16.Rb4 Nc5 17.Rxb7 Nxb7 18.b4 Bg5 19.Na3 O-O 20.Nc4 a5 21.Bd3 axb4 22.cxb4 Qb8 23.h4 Bh6 24.Ncb6 Ra2 25.O-O Rd2 26.Qf3 Qa7 27.Nd7 Nd8 28.Nxf8 Kxf8 29.b5 Qa3 30.Qf5 Ke8 31.Bc4 Rc2 32.Qxh7 Rxc4 33.Qg8+ Kd7 34.Nb6+ Ke7 35.Nxc4 Qc5 36.Ra1 Qd4 37.Ra3 Bc1 38.Ne3';
const TOKENS = GAME.split(' ');
/** the game as a move list up to the position before the given move of the given side */
const before = (move: number, side: 'w' | 'b') => TOKENS.slice(0, 2 * (move - 1) + (side === 'b' ? 1 : 0)).join(' ');

export default defineLesson({
  id: 'b6-m2-exchange', band: 6, module: 'b6-m2', order: 2,
  title: 'The strategic exchange sacrifice, and how it turns back into material',
  summary: 'In the fourth stage an exchange sacrifice bought something you could point to within a few moves. This one buys no attack and wins nothing for ten moves: a rook goes for a bishop so that one knight cannot be exchanged and two black pieces have nowhere to go. The lesson follows Kasparov against Shirov in 1994 through three changes of currency: material into squares, squares back into material, and then the attack. The engine’s count is given throughout, and it is more modest than the game’s reputation.',
  objectives: [
    'Name the enemy piece that can exchange itself for your best piece, and judge what removing it is worth',
    'After a sacrifice, take squares from the pieces that are left before doing anything else',
    'Keep the piece that the sacrifice was made for, and use the others',
    'Recognise the moment when squares can be turned back into material',
    'Read the engine’s count of such a sacrifice: level, with all the difficult moves on one side',
  ],
  concepts: ['sacrifice.strategic-exchange', 'sacrifice.exchange'],
  prerequisites: ['b6-m2-imbalance'],
  minutes: 45, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'One knight, and the piece that can remove it',
      fen: before(17, 'w'),
      beats: [
        b('Kasparov against Shirov, at Horgen in 1994. A Sicilian with …e5, sixteen moves in, White to move. Material is level.'),
        b('White’s knight stands on d5. No black pawn can ever attack it: the c-pawn has been exchanged and the e-pawn has gone past.', 'G:d5', 'Y:d6', 'Y:e5'),
        b('Black’s bishop on f6 runs on dark squares, so it can never touch d5 either. That leaves two black pieces that could: the bishop on b7, which looks straight at the knight, and the knight on c5, which needs two moves to reach a square that attacks d5.', 'B:b7', 'B:c5', 'Y:f6'),
        b('So the knight on d5 is as good as Black’s light-squared bishop allows it to be. While that bishop is on the board, Black can exchange it for the knight whenever he likes.', 'B:b7>d5'),
        b('White’s rook on b4 attacks the bishop, and the knight on c5 guards it.', 'G:b4>b7', 'B:c5>b7'),
      ],
    },
    {
      kind: 'move', title: 'A rook for the bishop',
      prompt: 'White to move. The rook attacks a bishop that is guarded once. If the rook goes back, Black is comfortable. What did Kasparov play?',
      accept: [{ san: 'Rxb7', text: 'The rook takes the piece that could remove the knight on d5 at any moment. There is no attack and nothing is won. By the engine’s count the position is the same before and after: about a third of a pawn for White. That is the point of the count. A rook has gone for a bishop and the engine sees no difference.', grade: 'best' }],
      wrong: [
        { san: 'Rc4', text: 'The rook steps aside and keeps the material level. Black castles, and by the engine’s count he is now the one who is a little better: his bishop is still there to take the knight whenever he likes.', tag: 'passive-play', line: 'Rc4 O-O' },
      ],
      otherwise: 'The engine rates two quiet moves level with the sacrifice, and in its line after each of them White takes on b7 a move later. The rook has no better use.',
      hints: ['Which black piece can exchange itself for the knight on d5?', 'The rook attacks it.', 'Rxb7.'],
      reply: { move: 'Nxb7', beats: [b('The knight takes back. Any other move leaves Black a piece down.', 'B:c5>b7')] },
      check: 'top',
    },
    {
      kind: 'explain', title: 'What the rook bought',
      beats: [
        b('Count the material. White has given a rook for a bishop. He has no extra pawn for it and no attack.'),
        b('Now count what each black piece can do. Nothing attacks the knight on d5 and nothing can soon: no pawn, no bishop of the right colour, and Black’s last knight is three moves from a square that attacks it.', 'G:d5'),
        b('Black’s bishop is shut behind its own pawns on d6 and e5.', 'Y:f6', 'Y:d6', 'Y:e5'),
        b('His knight has been pulled from c5, a fine square, to b7. From there it wants to go back to c5.', 'B:b7', 'Y:c5'),
        b('His rooks are the pieces he is ahead by, and rooks need open files. There is none on the board yet.', 'B:a8', 'B:h8'),
        b('A sacrifice of this kind is judged piece by piece: how many of the opponent’s pieces have something to do? If the answer is one or two, the rook he is ahead by is one of the pieces doing nothing.'),
      ],
    },
    {
      kind: 'move', title: 'Squares first',
      prompt: 'White is the exchange down and has not finished developing. Black’s knight wants to go back to c5. Find White’s move.',
      accept: [{ san: 'b4', text: 'The pawn takes c5 and a5 from the knight, which now has one square to go to: d8. The bishop on f1 is still at home and the king has not castled, and that can wait. After a sacrifice made for squares, the first job is to take the squares.', grade: 'best' },
        { san: 'Ncb4', text: 'The engine rates this almost as high. The knight attacks the a-pawn, and if Black’s knight comes back to c5 White wins the pawn with Nxa6 and a queen check on a4. That way White gets a pawn for the exchange. The game’s move asks for nothing back and keeps Black’s knight out for good.', grade: 'good' }],
      wrong: [
        { san: 'Bxa6', text: 'A pawn is not what the rook was given for, and this one costs the bishop: the rook takes it.', tag: 'hanging-piece', line: 'Bxa6 Rxa6' },
        { san: 'Nce3', text: 'A natural square for the knight, but Black’s knight comes straight back to c5 and attacks the e-pawn. The engine has the game level, about half a pawn below the game’s move, and White is still the exchange down.', tag: 'missed-plan', line: 'Nce3 Nc5', soft: true },
      ],
      otherwise: 'That lets the knight return to c5. The engine’s first choice stops it for good.',
      hints: ['Where does the knight on b7 want to go?', 'A pawn can guard that square and one more.', 'b4.'],
      reply: { move: 'Bg5', beats: [b('The bishop comes out and covers e3, the square White’s other knight was heading for.', 'B:f6>g5', 'Y:e3')] },
      check: 'top',
    },
    {
      kind: 'sequence', title: 'The second knight finds another road',
      beats: [b('White’s knight cannot use e3, so it goes round.')],
      moves: [
        { san: 'Na3', text: 'The knight is going to c4, and from there to b6.', ann: ['G:c2>a3', 'Y:c4'] },
        { san: 'O-O' },
        { san: 'Nc4', ann: ['G:a3>c4'] },
        { san: 'a5', text: 'Black offers a pawn exchange to open the a-file. It is the only file his rooks are going to get.', ann: ['B:a6>a5'] },
        { san: 'Bd3', text: 'The bishop develops and guards e4. The engine prefers to put the knight on b6 at once, by a little.' },
        { san: 'axb4' },
        { san: 'cxb4', text: 'The pawn takes back, and c5 stays covered. Taking with the knight would have given up d5 and let Black’s knight into c5 at last: the engine rates that two pawns worse.', ann: ['G:b4', 'Y:c5'] },
      ],
    },
    {
      kind: 'explain', title: 'Level, and not easy',
      beats: [
        b('Black has an open file and is still the exchange ahead. The engine has the position level: about a fifth of a pawn for White.'),
        b('“Level” here does not mean that both sides have the same task. White’s next moves are easy to find: castle, bring the knight to b6, push the b-pawn. Black has to find a job for a knight with one square and a bishop that attacks nothing.', 'B:b7', 'Y:g5'),
        b('That is how the engine’s count of a good positional sacrifice usually reads. It does not say the sacrifice wins. It says the material does not matter, and it leaves the difficult moves to the side that took the material.'),
        b('In the next three moves Shirov makes two that the engine marks down a little each, and the count goes to nearly a pawn.'),
      ],
    },
    {
      kind: 'sequence', title: 'Two small slips',
      beats: [b('Watch the count rise.')],
      moves: [
        { san: 'Qb8', text: 'The queen leaves d8, where it covered b6. The engine preferred a waiting move with the king or the rook.', ann: ['B:d8>b8', 'Y:b6'] },
        { san: 'h4', text: 'The pawn attacks the bishop and asks where it is going.', ann: ['G:h2>h4'] },
        { san: 'Bh6', text: 'The bishop stays on its diagonal. The engine wanted it back on d8, where it would cover b6.', ann: ['B:g5>h6', 'Y:b6'] },
      ],
    },
    {
      kind: 'move', title: 'Which knight?',
      prompt: 'The square b6 is open to a knight, and either knight can go there. From b6 a knight attacks the rook on a8. Which one goes?',
      accept: [{ san: 'Ncb6', text: 'The knight from c4 goes, and the knight on d5 stays where the rook was given for it to stand. By the engine’s count this is about half a pawn better than anything else.', grade: 'best' }],
      wrong: [
        { san: 'Ndb6', text: 'The knight that the whole sacrifice was made for has left d5, and it does the same job on b6 that the other knight could have done. The engine’s count falls from about a pawn to nothing.', tag: 'coordination', line: 'Ndb6 Ra2' },
      ],
      otherwise: 'The engine prefers to use the square b6 at once, while Black’s bishop is not covering it.',
      hints: ['One of the knights is already on the best square it will ever have.', 'So the other one moves.', 'Ncb6.'],
      reply: { move: 'Ra2', beats: [b('The rook uses the open file and goes to the second rank.', 'B:a8>a2')] },
      check: 'top',
    },
    {
      kind: 'sequence', title: 'A rook gets out, and the count stays',
      beats: [b('Black’s rook becomes active. See whether it changes anything.')],
      moves: [
        { san: 'O-O' },
        { san: 'Rd2', text: 'The rook attacks the queen. It looks like the activity Black has been waiting for. The engine prefers to bring the queen back to e8 instead.', ann: ['B:a2>d2'] },
        { san: 'Qf3', text: 'The queen steps aside and looks at f7. The engine rates Qb1 nearly a pawn higher.', ann: ['G:d1>f3'] },
        { san: 'Qa7', ann: ['B:b8>a7'] },
        { san: 'Nd7', text: 'The knight attacks the rook on f8.', ann: ['G:b6>d7', 'R:f8'] },
        { san: 'Nd8', text: 'Black defends f7 and lets the rook go. By the engine’s count this is the move that loses: moving the rook to a8 keeps White’s advantage under a pawn.', ann: ['B:b7>d8'] },
        { san: 'Nxf8' },
        { san: 'Kxf8', text: 'White has taken a rook for a knight. The exchange he gave on move 17 has come back on move 28.' },
      ],
    },
    {
      kind: 'explain', title: 'The same material, a different game',
      beats: [
        b('Count again. Queen, rook, bishop, knight and five pawns each. Material is exactly level, as it was before move 17.'),
        b('Compare the two positions. Then, Black had a good knight on c5 and a bishop that could take on d5. Now his knight is on d8, his bishop is on h6, his king is on f8 and has lost its rook, and White has a passed pawn.', 'B:d8', 'B:h6', 'R:f8', 'G:b4'),
        b('The knight on d5 has not moved since move 10.', 'G:d5'),
        b('This is the second change of currency. On move 17 material became squares. On move 28 squares became material again, and what was left over is everything else in the position. The engine has White about three pawns better, with nothing extra on the board.'),
      ],
    },
    {
      kind: 'sequence', title: 'The pawn starts',
      beats: [b('One move each.')],
      moves: [
        { san: 'b5', text: 'The passed pawn advances. The engine rates Bc4 a little higher and both moves as winning.', ann: ['G:b4>b5'] },
        { san: 'Qa3', text: 'The queen attacks the bishop on d3. The rook attacks it already, and only White’s queen defends it.', ann: ['B:a7>a3', 'R:d3'] },
      ],
    },
    {
      kind: 'move', title: 'The third change',
      prompt: 'Black threatens the bishop on d3. White can defend it or exchange queens. Or is there something better? Black’s king stands on f8 with no rook beside it.',
      accept: [{ san: 'Qf5', text: 'The queen ignores the bishop and goes for the king: it attacks h7 and threatens to come in on d7. If Black takes the bishop, the queen goes to d7 and takes the knight on d8 with check. The engine has no other move within a pawn and a half of this one.', grade: 'best' }],
      wrong: [
        { san: 'Rd1', text: 'This defends the bishop and offers an exchange of rooks. After the rooks and then the queens come off, White has a passed pawn and little else: the engine’s count drops from more than three to one and a half.', tag: 'wrong-exchange', line: 'Rd1 Rxd1+ Qxd1 Qc1 Qxc1 Bxc1' },
      ],
      otherwise: 'The engine has one move here that is clearly best, and it does not defend the bishop. Look at the squares around Black’s king.',
      hints: ['Black’s king has no rook next to it. Which white pieces can reach it?', 'The queen can attack h7 and d7 from one square.', 'Qf5.'],
      reply: { move: 'Ke8', beats: [b('The king steps towards the centre before the queen arrives.', 'B:f8>e8')] },
      check: 'unique',
    },
    {
      kind: 'sequence', title: 'The end',
      beats: [b('The rest is forced.')],
      moves: [
        { san: 'Bc4', text: 'The bishop moves out of the attack and looks at f7.' },
        { san: 'Rc2' },
        { san: 'Qxh7' },
        { san: 'Rxc4', text: 'Black takes the bishop, and his rook is now on a square a knight can reach.' },
        { san: 'Qg8+' },
        { san: 'Kd7' },
        { san: 'Nb6+', text: 'The knight leaves d5 for the first time in twenty-four moves, with check, to take the rook.', ann: ['G:d5>b6'] },
        { san: 'Ke7' },
        { san: 'Nxc4', text: 'White is the exchange and a pawn ahead.' },
        { san: 'Qc5' },
        { san: 'Ra1' },
        { san: 'Qd4' },
        { san: 'Ra3' },
        { san: 'Bc1' },
        { san: 'Ne3', text: 'Black resigned.' },
      ],
    },
    {
      kind: 'choice', title: 'When is it right?',
      fen: before(17, 'w'),
      prompt: 'This is the position before 17.Rxb7 again. Which of these is the best reason for the sacrifice?',
      options: [
        { text: 'It starts an attack on the black king.', why: 'There is no attack for thirteen moves. White has not even castled.' },
        { text: 'It removes the piece that can exchange itself for the knight on d5, and afterwards Black’s remaining minor pieces have almost no squares.', correct: true, why: 'Yes. The test is what Black’s pieces can do afterwards: a knight with one square, a bishop behind its own pawns, and rooks with no file.' },
        { text: 'The rook was attacked and had to move anyway.', why: 'It could have moved away safely. The engine rates the retreat more than half a pawn worse than the sacrifice.' },
        { text: 'The engine says it wins.', why: 'It does not. The engine rates the position after the sacrifice as level, and it stayed level until Black’s 22nd and 23rd moves.' },
      ],
    },
    {
      kind: 'reason', title: 'In your own words',
      fen: before(18, 'w'),
      prompt: 'White has just given a rook for a bishop, and it is his move. He has not castled and his bishop is still on f1. Explain why 18.b4 comes before development, and what it has to do with the sacrifice.',
      ideas: [
        { label: 'The knight on b7 wants c5', keywords: ['c5', 'knight', 'b7', 'back'] },
        { label: 'b4 takes c5 and a5 away, leaving it one square', keywords: ['a5', 'squares', 'take', 'one square', 'd8', 'restrict', 'no squares'] },
        { label: 'The sacrifice was made for squares, so the squares come first', keywords: ['squares', 'first', 'before', 'development', 'can wait', 'priority'] },
        { label: 'A piece with nothing to do makes the extra rook count for less', keywords: ['nothing to do', 'out of play', 'useless', 'rook', 'compensation', 'count'] },
      ],
      model: 'The sacrifice was made so that the knight on d5 could not be exchanged and Black’s pieces would have nothing to do. The knight on b7 wants to return to c5, where it would be a good piece again. The pawn on b4 takes c5 and a5 from it and leaves it only d8. Development can wait one move because Black has no open file and no threat; the knight’s way back cannot.',
    },
    {
      kind: 'review', title: 'What to keep',
      fen: before(29, 'w'),
      principle: 'An exchange sacrifice with no attack is judged by what the opponent’s pieces can do afterwards. If the rook he is ahead by has no file and his minor pieces have no squares, the material does not count.',
      points: [
        'Find the enemy piece that can exchange itself for your best piece. Removing it may be worth more than the piece you give for it.',
        'After the sacrifice, take squares first. Development and the king can wait a move if the opponent has no open line.',
        'Keep the piece the sacrifice was made for on its square, and do the work with the others.',
        'Material comes back when the opponent’s pieces are tied to bad squares: watch for the fork or the attack on a rook that he cannot answer comfortably.',
        'Three changes in one game: material into squares, squares into material, and the remaining advantage into an attack.',
        'The engine’s verdict on the sacrifice is “level”, not “winning”. What it cannot show in a number is that every difficult move was Black’s.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'An exchange sacrifice needs an attack, or a pawn or two, to be sound.', reality: 'This one had neither. It was sound because of what Black’s pieces could do afterwards: a knight with one square, a bishop behind its own pawns, and rooks without a file.' },
    { myth: 'If the engine calls a sacrifice level, it was not worth playing.', reality: 'Level means that the material does not matter. It does not say whose moves are easier to find, and in this game the difficult ones were Black’s.' },
    { myth: 'After a sacrifice you have to hurry.', reality: 'White’s next move was a pawn move that took two squares from a knight, and he castled eight moves after the sacrifice. Black had no open line to use in the meantime.' },
  ],
  takeaways: [
    'Which enemy piece can exchange itself for your best one?',
    'After the sacrifice: squares first.',
    'Keep the piece it was made for.',
    'Take the material back when his pieces are tied down.',
    '“Level” by the engine can still be hard for one side.',
  ],
  practice: { themes: ['psac-exchange'], count: 6, note: 'Six positions from the exchange-sacrifice drill of the fourth stage. In some you find the sacrifice: a rook goes for a bishop or a knight, and the engine prefers it to every move that keeps the exchange. In the others you are shown an exchange sacrifice and judge whether it is sound; half of those are not. No new positions were found for this lesson. In each, do what the lesson did: count what the opponent’s pieces can do afterwards.' },
  related: ['b4-m4-exchange', 'b4-m4-restricted'],
});

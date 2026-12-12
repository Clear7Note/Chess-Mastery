import { b, defineLesson } from './_dsl';

// All four positions are from games the engine played against itself: the first two were found by
// scripts/add-resist-practice.ts and the last two by scripts/add-inferior-practice.ts, and they are in the drills.
const FORK = 'r1b2rk1/bpp2ppp/2np1P2/pN1q4/P2p4/2P2N1P/1P3PP1/R1BQR1K1 b - - 1 14';
const NET = '2r5/1r1n1p2/2p1p3/2PpPp1k/3N1P1p/PPR5/5P2/6RK b - - 3 33';
const PAWN_DOWN = '4r3/6pk/3p3p/3P4/5R2/1p6/1P2qQP1/6K1 w - - 0 51';
const UNDER_FIRE = '5r2/pp3pk1/5qp1/2nP3p/2P1r2P/P6R/R4PK1/Q4B2 w - - 2 25';

export default defineLesson({
  id: 'b6-m3-inferior', band: 6, module: 'b6-m3', order: 3,
  title: 'Playing a worse position',
  summary: 'Half of your games reach a point where you stand worse, and most players play that half badly: they lash out, or they give up one move at a time. This lesson gives three questions to ask in a worse position and shows each on a position from a game the engine played against itself. What am I worse by? What is the one thing I must not allow? And does this exchange take away his advantage or my chances?',
  objectives: [
    'Name what you are worse by before choosing a move: material, the king, or the activity of the pieces',
    'Find the move that keeps a worse position from becoming a lost one, and accept that it wins nothing',
    'Decide an exchange by what it removes: his attack, or your counterplay',
    'Tell a worse position from a lost one on the engine’s count, and play the first as a game still to be won by the opponent',
  ],
  concepts: ['practical.inferior'],
  prerequisites: ['b6-m3-repertoire'],
  minutes: 35, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'A worse position is still a game',
      fen: FORK,
      beats: [
        b('When you stand better, you look for the best move. When you stand worse there is usually no good move to look for, and that is where players go wrong. Some attack with nothing behind it. Others make one small concession after another until there is nothing left to defend.'),
        b('The aim changes. You are no longer trying to win the position. You are trying to make the opponent win it, move by move, and to be still in the game when he slips.'),
        b('Three questions do the work. What am I worse by? What is the one thing I must not allow? And if an exchange is offered: does it take away his advantage, or my chances?'),
        b('Every position in this lesson is from a game the engine played against itself. In each the side to move is worse after the best move too. Nothing is to be won.'),
      ],
    },
    {
      kind: 'choice', title: 'What are you worse by?',
      fen: FORK,
      prompt: 'Black to move. Count the material first, then look at the two kings. What is Black worse by?',
      options: [
        { text: 'Material: he is a pawn down.', why: 'Count again. Black has eight pawns and White seven, and the pieces are equal. Black is a pawn up, and the engine still prefers White by most of a pawn.' },
        { text: 'His king: a white pawn has reached f6 and the pawns in front of the king are about to be broken.', correct: true, why: 'Yes. Whatever Black does, the pawn takes on g7 or is taken on f6, and either way the king’s cover is damaged. That is worth more than the extra pawn. Knowing this tells you what to hold on to: the pieces that can defend the king.' },
        { text: 'Nothing: he is a pawn up, so he is better.', why: 'The engine gives White most of a pawn after Black’s best move. Material is one of several things you can be ahead or behind in. Here the king matters more.' },
      ],
    },
    {
      kind: 'move', title: 'The one thing you must not allow', orient: 'b',
      fen: FORK,
      prompt: 'Black to move. The pawn on f6 can be taken, and the queen could go hunting on the kingside. Before either: what does White threaten? Find the move that stops it.',
      accept: [{ san: 'Bb6', text: 'The knight on b5 was aiming at c7, where it would attack the queen and the rook at once. The bishop guards that square. It wins nothing and attacks nothing. After it the engine gives White most of a pawn, and after any other move more than three.', grade: 'best' }],
      wrong: [
        { san: 'gxf6', text: 'The natural move, and it loses. The knight takes on c7 and attacks the queen and the rook. Black loses a rook for a knight, with his king’s pawns broken as well.', tag: 'missed-threat', line: 'gxf6 Nxc7' },
        { san: 'Qh5', text: 'An attack with nothing behind it. The knight takes on c7 and the rook in the corner falls. The engine’s count is two and a half pawns worse than after guarding the square.', tag: 'premature-attack', line: 'Qh5 Nxc7' },
      ],
      otherwise: 'Look at the knight on b5. One square it can jump to attacks two black pieces at once. Which black piece can guard that square?',
      hints: ['Where can the knight on b5 go with an attack on two pieces?', 'The square is c7. Which black piece can guard it without leaving something else to be taken?', 'Bb6.'],
      reply: { move: 'fxg7', beats: [b('White takes on g7 and the king will have to recapture. Black’s king is exposed and he is worse. He also has every one of his pieces, and White has to prove something.', 'R:g7')] },
      check: 'unique',
    },
    {
      kind: 'explain', title: 'What that move was for',
      fen: NET,
      beats: [
        b('That is the first lesson of worse positions. The move that matters is seldom dramatic. It stops one thing, and the difference between it and the next best move is the difference between worse and lost.'),
        b('A second example, with the same question. Material is level here: six pawns each, two rooks and a knight each.'),
        b('But look at Black’s king. It stands on h5, far from its own pieces, with two white rooks nearby.', 'R:h5', 'Y:g1', 'Y:c3'),
        b('If it were White’s move he would force mate: a rook check on g5 drives the king to h6, the other rook swings to h3, and the two rooks finish on the h-file.', 'R:g1>g5', 'R:c3>h3'),
      ],
    },
    {
      kind: 'move', title: 'Stay in the game', orient: 'b',
      fen: NET,
      prompt: 'Black to move. White threatens a forced mate, starting with a rook check on g5. Black cannot win anything. Find the one move after which he is only worse.',
      accept: [{ san: 'Nf8', text: 'The knight is heading for g6, where it stands between the rooks and the king. Black will lose the pawn on h4, and the engine gives White about two pawns. Every other move is more than three pawns worse than that.', grade: 'best' }],
      wrong: [
        { san: 'f6', text: 'It makes a square for the king, and the knight on d4 takes on e6, where nothing can remove it. The engine’s count is more than three pawns worse than after the knight move.', tag: 'king-safety', line: 'f6 Nxe6' },
        { san: 'Nxe5', text: 'A knight for a pawn to break the net. It does stop the mate, and Black is then simply a piece down.', tag: 'counterplay', line: 'Nxe5 fxe5' },
      ],
      otherwise: 'The king cannot run and nothing can be taken. A piece has to come between the white rooks and the king. Which black piece is doing nothing where it stands, and which square near the king can it reach in two moves?',
      hints: ['The mate comes down the g-file and the h-file. What could stand in the way?', 'The knight on d7 is two moves from g6.', 'Nf8.'],
      reply: { move: 'Rg8', beats: [b('White’s rook goes behind the king instead.', 'G:g1>g8')] },
      check: 'unique',
    },
    {
      kind: 'sequence', title: 'A pawn for the king',
      beats: [b('Follow the engine’s line. Watch where the knight ends up.')],
      moves: [
        { san: 'Kh6' },
        { san: 'Rh8+' },
        { san: 'Kg7', text: 'The king attacks the rook.', ann: ['R:h8'] },
        { san: 'Rxh4', text: 'The pawn is lost.' },
        { san: 'Ng6', text: 'And the knight arrives, with an attack on the rook. Black is a pawn down and has a king that can no longer be mated. That is what the knight move bought.', ann: ['B:f8>g6', 'R:h4'] },
      ],
    },
    {
      kind: 'explain', title: 'Exchanges when you are worse',
      fen: PAWN_DOWN,
      beats: [
        b('The third question is about exchanges, and the usual advice has two halves that pull in opposite directions.'),
        b('If you are worse because you are behind in material, exchanges of pieces bring the ending nearer, and in the ending the extra material decides. Keep pieces on. If anything is exchanged, let it be pawns.'),
        b('If you are worse because your king is in danger or his pieces are more active, the exchange of his most dangerous piece removes the reason you are worse. Offer it.'),
        b('So the first question answers the third. Here White is a pawn down, with queens and a pair of rooks left. The queens face each other.', 'Y:f2', 'Y:e2'),
      ],
    },
    {
      kind: 'choice', title: 'A pawn down: take the queens off?',
      fen: PAWN_DOWN,
      prompt: 'White to move, a pawn down. He can exchange queens on e2. Should he?',
      options: [
        { text: 'Yes: with the queens off his king is safe and rook endings are often drawn.', why: 'Look at where the black rook lands. It recaptures on e2, which is White’s second rank, and takes the pawn on b2 next. The engine’s count goes from about two and a half pawns to more than four and a half. “Rook endings are drawn” is a saying about level material and active rooks. This is neither.' },
        { text: 'No: keep the queens on and move the king or the queen away.', correct: true, why: 'Yes. White is worse by a pawn, and the exchange brings Black’s rook to the second rank with a second pawn to follow. With the queens on, the engine has three moves for White at about two and a half pawns worse, and Black still has to make progress with the queens on the board.' },
        { text: 'It makes no difference: a pawn down is a pawn down.', why: 'It makes two pawns’ difference on the engine’s count. Which pieces are left on the board when you are behind is most of what you can still decide.' },
      ],
    },
    {
      kind: 'move', title: 'Under fire: take the queens off?',
      fen: UNDER_FIRE,
      prompt: 'White to move. Material is level. Black’s queen and rooks are aimed at White’s king, and White’s own pieces are scattered. The queens face each other on the long diagonal. Decide, and play your move.',
      accept: [{ san: 'Qxf6+', text: 'Here the exchange is right. White is worse because of Black’s attack, and the queen is the heart of it. With the queens off the engine gives Black under two pawns; with them on, nearly three. It is also now or never: next move the black rook would step to d4, between the queens.', grade: 'best' }],
      wrong: [
        { san: 'Kh2', text: 'The king steps aside and the rook comes to d4, between the two queens. The exchange can now happen only when Black wants it, and the pawn on c4 falls first. The engine’s count is a pawn worse than after taking.', tag: 'wrong-exchange', line: 'Kh2 Rd4' },
        { san: 'Kg1', text: 'The rook checks on g4 and then goes to d4. White has lost the moment to exchange queens, and the engine’s count is a pawn worse.', tag: 'wrong-exchange', line: 'Kg1 Rg4+' },
      ],
      otherwise: 'Ask the first question. White is not behind in material. He is worse because of the pieces around his king. Which black piece is the most dangerous of them, and can it be exchanged?',
      hints: ['What is White worse by: material, or the attack?', 'Which black piece leads the attack, and what is it facing?', 'Qxf6+.'],
      reply: { move: 'Kxf6', beats: [b('The king recaptures. Black is still better: his rooks and knight are more active. But there is no attack left, and White can begin to bring his own pieces together.', 'B:g7>f6')] },
      check: 'top', depth: 18,
    },
    {
      kind: 'choice', title: 'The rule behind both',
      fen: UNDER_FIRE,
      prompt: 'In one position keeping the queens on was right, and in the other taking them off. What decides it?',
      options: [
        { text: 'Whether the exchange removes what you are worse by, or what you are still playing with.', correct: true, why: 'Yes. A pawn down, the queen was White’s chance of counterplay and the exchange gave Black’s rook the second rank. Under attack, the queen exchange removed the attack. In the drill’s exchange decisions keeping the pieces on is right in most positions, because most worse positions in it are worse by material. The others are the ones to study.' },
        { text: 'The side that is worse should always avoid exchanges.', why: 'That is half of the advice. It holds when you are behind in material. When you are worse because of an attack, exchanging the attacker is often the only good idea you have.' },
        { text: 'The side that is worse should always exchange queens, to be safe.', why: 'A pawn down with the queens off is usually a lost ending played slowly. The queen is the piece that gives perpetual checks and makes threats on its own. Give it up only when his queen is doing more than yours.' },
      ],
    },
    {
      kind: 'explain', title: 'After the position is held',
      fen: UNDER_FIRE,
      beats: [
        b('Once the one thing is stopped and the exchanges are decided, there are often several moves of the same value. The fourth stage has a lesson on choosing between them: prefer the move after which the opponent has exactly one good reply over the move after which he has several.'),
        b('Two more habits belong here. Do not release the tension for him: a capture or a pawn advance that settles the position is a decision he would have had to make, and you have made it for him.'),
        b('And keep an honest count. A worse position by a pawn or two is a game. A position four or five pawns down, with nothing to aim at, is lost, and the right use of the clock there is to set one last problem and save the energy for the next round.'),
        b('The engine’s numbers in this lesson are its own at depths 16 to 18. They say what happens with best play by both sides. Your opponent is not the engine, and neither are you: that is exactly why a worse position is worth playing well.'),
      ],
    },
    {
      kind: 'reason', title: 'In your own words',
      fen: PAWN_DOWN,
      prompt: 'You are worse. Write down the questions you will ask before you move, and what each one is for.',
      ideas: [
        { label: 'What am I worse by?', keywords: ['worse by', 'material', 'king', 'activity', 'pawn down', 'attack', 'name'] },
        { label: 'What must I not allow?', keywords: ['threat', 'allow', 'stop', 'prevent', 'one thing', 'must not', 'only move'] },
        { label: 'What does the exchange remove?', keywords: ['exchange', 'trade', 'queens', 'pieces on', 'keep', 'remove', 'counterplay', 'attacker'] },
        { label: 'Make him win it', keywords: ['prove', 'make him', 'work', 'problem', 'problems', 'still in the game', 'resist', 'longest', 'hardest'] },
      ],
      model: 'First I ask what I am worse by: material, my king, or the activity of the pieces. That tells me what to hold on to. Then I ask what the opponent would do with a free move, and look for the move that stops it, even if it wins nothing: it is usually the difference between worse and lost. If an exchange is on offer I ask whether it removes his advantage or my chances: behind in material I keep the pieces, under attack I exchange the attacker. After that my job is to make him win it, one accurate move at a time.',
    },
    {
      kind: 'review', title: 'What to keep',
      fen: FORK,
      principle: 'In a worse position ask three things in order: what am I worse by, what is the one thing I must not allow, and does this exchange remove his advantage or my chances. Then make the opponent win the game.',
      points: [
        'Worse is not the same as behind. In the first position Black was a pawn up and worse, because of his king.',
        'The move that keeps you in the game usually wins nothing and attacks nothing. A bishop guarded a square; a knight walked to g6.',
        'The natural move and the active move both lost in the first position. Ask what he threatens before you take or attack.',
        'Behind in material: keep the pieces on. An exchange of queens gave the opponent’s rook the second rank and cost two pawns on the count.',
        'Under attack: exchange the attacker, and do it while you can. One move later the chance was gone.',
        'A count of one or two pawns is a game. Play it as one.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'When you are worse you must complicate at any price.', reality: 'In the first position the active queen move was two and a half pawns worse than the quiet bishop move. Complications help when the moves are of equal value. They do not make up for missing the opponent’s threat.' },
    { myth: 'When you are worse, never exchange pieces.', reality: 'That holds when you are behind in material. When you are worse because of an attack, the exchange of the attacking queen was the engine’s first choice by a pawn.' },
    { myth: 'The engine says minus two, so the game is over.', reality: 'Minus two is what best play by both sides gives. In each of these positions one accurate move kept the count there and every other move made it much worse. The opponent has to keep finding his moves as well.' },
  ],
  takeaways: [
    'Name what you are worse by.',
    'Find the one thing you must not allow, and stop it.',
    'Behind in material: keep pieces. Under attack: exchange the attacker.',
    'Do not make his decisions for him.',
    'Worse is a game. Lost is something else.',
  ],
  practice: { themes: ['worse-resist'], count: 8, note: 'Eight positions from games the engine played against itself. In six you are worse, nothing is to be won, and one quiet move keeps the game going while every other move costs a pawn and a half or more. In two an equal exchange is on offer in a simplified position, and you decide whether to take it. The drill gives the engine’s lines and counts. It does not explain them: ask the three questions of this lesson.' },
  related: ['b4-m5-complicate', 'b5-m2-resource'],
});

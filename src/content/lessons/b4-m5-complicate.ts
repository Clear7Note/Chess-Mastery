import { b, defineLesson } from './_dsl';

// from games the engine played against itself
const DOWN = 'r4rk1/pb2bpp1/1q2pn1p/1pn5/2p5/P1N1P1B1/1PQNBPPP/2RR2K1 w - - 2 17';
const DOWN_A4 = 'r4rk1/pb2bpp1/1q2pn1p/1pn5/P1p5/2N1P1B1/1PQNBPPP/2RR2K1 b - - 0 17';
const SQUEEZED = 'r2r1bk1/1q1n1pp1/1nb1p2p/1N6/1pP5/4P3/2RN1PPP/BQ1R1BK1 w - - 8 28';
const SQUEEZED_ND4 = 'r2r1bk1/1q1n1pp1/1nb1p2p/8/1pPN4/4P3/2RN1PPP/BQ1R1BK1 b - - 9 28';

export default defineLesson({
  id: 'b4-m5-complicate', band: 4, module: 'b4-m5', order: 5,
  title: 'Complicating when worse',
  summary: 'A worse position is not a lost game, because the opponent still has to play it. This lesson is about what the side that is behind can honestly do. It cannot make its position better. It can choose, among its moves of the same value, the one that the opponent has to answer exactly. And it can refuse the other thing that is called complicating, which is giving up more material in the hope of a mistake. Two positions from engine games show both.',
  objectives: [
    'Tell a move that sets a problem from a move that gambles',
    'Among moves of the same value, find the one that leaves the opponent a single good reply',
    'See the position from the opponent’s side, and feel how hard the single reply is to find',
    'Keep the pieces on and the position tense when you are behind',
    'Accept that against the best reply you are still worse, and play on',
  ],
  concepts: ['practical.complicate', 'practical.plans'],
  prerequisites: ['b4-m5-maintain'],
  minutes: 35, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'Worse is not lost',
      fen: DOWN,
      beats: [
        b('In the last lesson you were ahead, and your work was to find the opponent’s one idea and stop it. Now change sides. You are behind, and your opponent is the one who has to find things.'),
        b('The position is from a game the engine played against itself. White is a pawn down, and it is a strong pawn: Black has three pawns against two on the queenside, and the front one has already reached c4. The engine has Black about two and a half pawns better.', 'R:c4', 'R:b5'),
        b('Nothing White plays here changes that number. Whatever he does, he will still be worse against the best reply. The question of this lesson is what he should play all the same.'),
      ],
    },
    {
      kind: 'candidates', title: 'Four ways to make something happen',
      prompt: 'White is to move and wants to make something happen. Compare four moves.',
      depth: 18,
      moves: [
        { san: 'a4', verdict: 'best', text: 'The pawn attacks b5, the pawn that holds c4. Black has to decide at once what to do about it.', ann: ['G:a3>a4', 'R:a4>b5'] },
        { san: 'Be5', verdict: 'best', text: 'The bishop comes to the middle of the board and looks at the knight on f6. Nothing is attacked that is not defended.', ann: ['G:g3>e5'] },
        { san: 'Nd5', verdict: 'mistake', text: 'A knight is put where a pawn can take it, to open lines. Black takes it, and the lines lead nowhere. White is now a piece and a pawn down, and the engine has Black seven pawns better.', ann: ['R:c3>d5', 'R:e6>d5'] },
        { san: 'Bxc4', verdict: 'mistake', text: 'A bishop for two pawns, to break up the queenside. After the recapture and the knight’s capture on c4 Black is a piece for a pawn ahead, and the engine has him five pawns better.', ann: ['R:e2>c4', 'R:b5>c4'] },
      ],
    },
    {
      kind: 'explain', title: 'Two things with one name',
      beats: [
        b('Players call both kinds of move “complicating”, and they are different things.'),
        b('The knight leap and the bishop sacrifice are **gambles**. Each costs a piece, and each works only if Black goes wrong. If he simply takes, White has turned a difficult game into a lost one. A gamble like that is a way of resigning.', 'R:c3>d5', 'R:e2>c4'),
        b('The pawn move and the bishop move cost nothing. Against the best reply the engine rates them the same as each other, and as well as anything White has. The difference between those two is what the rest of the lesson is about.', 'G:a3>a4', 'G:g3>e5'),
        b('So the first rule for the side that is behind: **do not pay for your complications.** Choose among the moves that keep what you have.'),
      ],
    },
    {
      kind: 'choice', title: 'What does each move ask?',
      prompt: 'The engine gives the pawn move to a4 and the bishop move to e5 the same value, because it assumes Black answers both correctly. After which of them is it harder for Black to answer correctly?',
      options: [
        { text: 'The pawn to a4. It attacks the pawn on b5, and the pawn on c4 depends on that one.', correct: true, why: 'After the pawn move Black has exactly one reply that keeps his advantage, and four natural moves that give nearly all of it back. After the bishop move the engine finds four different replies that keep everything.' },
        { text: 'The bishop to e5. A bishop in the centre is the more active move.', why: 'It is a good square, and it threatens nothing. Black can answer with a knight move, a queen move, a pawn move or a rook move, and the engine values all four the same.' },
        { text: 'It makes no difference. The engine’s number is the same.', why: 'The number is the value against the best reply. It says nothing about how many replies are good ones, and that is what the side that is behind should care about.' },
      ],
      hints: ['Which move attacks something?', 'What happens to the pawn on c4 if the pawn on b5 moves or is exchanged?'],
    },
    {
      kind: 'move', title: 'Now sit on the other side', orient: 'b',
      fen: DOWN_A4,
      prompt: 'White has played the pawn to a4. You are Black, a pawn ahead with a fine position, and your pawn on b5 is attacked twice and defended once. One move keeps your advantage. Find it.',
      accept: [{ san: 'a6', text: 'The pawn defends its neighbour. If White exchanges on b5 the a-pawn takes back, the pawns on b5 and c4 still stand side by side, and the rook has the a-file. The engine has Black about two and a half pawns better, as before.', grade: 'best' }],
      wrong: [
        { san: 'bxa4', text: 'The natural move, and nearly the whole advantage goes with it. The knight takes back with an attack on the queen and the knight, and the pawn on c4 has lost the neighbour that held it. The engine calls the game almost level.', tag: 'pawn-structure', line: 'bxa4 Nxa4 Nxa4 Qxa4' },
        { san: 'b4', text: 'The pawn steps out of the attack and attacks a knight, and it has stopped defending c4. The other knight takes that pawn with an attack on the queen, and Black has no time to take anything. The engine calls it level.', tag: 'pawn-structure', line: 'b4 Nxc4 Qc6' },
        { san: 'Nd3', text: 'An active move that gives the pawn back: White exchanges on d3 and wins the pawn that arrives there.', tag: 'wrong-exchange', line: 'Nd3 Bxd3 cxd3 Qxd3' },
        { san: 'Rfd8', text: 'A good developing move in most positions. Here White simply takes on b5, and the pawn on c4 is next. The engine has White slightly better.', tag: 'missed-threat', line: 'Rfd8 axb5' },
      ],
      otherwise: 'The pawn on b5 holds the pawn on c4. Keep it where it is, and give it another defender.',
      hints: ['The pawn on b5 must stay on b5, because it defends c4.', 'It is attacked twice. Defend it a second time, with the cheapest piece you have.', 'a6.'],
      check: 'unique',
    },
    {
      kind: 'explain', title: 'What the problem was made of', orient: 'b',
      beats: [
        b('Black was a pawn ahead with the better position, and four reasonable moves would have thrown that away: a capture, an advance, an active knight move and a rook to an open file.'),
        b('The one move that worked was a small pawn step on the edge of the board. It is not hard to understand afterwards. It was hard to choose, because the other four all looked like moves that a player with the advantage is entitled to play.', 'G:a7>a6'),
        b('That is what a good practical problem looks like from the inside. **The right reply is modest, and the wrong ones are natural.** When you are behind, look for the move after which that is true.'),
        b('And notice what White risked by setting it. Nothing. After the right reply he stands exactly as he stood before.'),
      ],
    },
    {
      kind: 'move', title: 'Squeezed, with level material',
      fen: SQUEEZED,
      prompt: 'A second engine game. Material is level, and White is worse: Black has a passed pawn on b4 and pressure against c4, and the engine has him well over a pawn better. Find the move that gives Black a problem to solve.',
      accept: [
        { san: 'Nd4', text: 'The knight attacks the bishop on c6. Black has one good answer, which is to put the bishop on a4. Every other reply the engine looks at gives the advantage away. After the two rook moves that defend the bishop, for instance, White exchanges on c6 and the engine calls the game level.', grade: 'best' },
        { san: 'Qb3', text: 'The engine values this the same as its first choice. It attacks nothing, though, and the engine finds six replies for Black that keep his whole advantage. The knight move to d4 is worth the same against the best reply, and against any other reply it is worth a pawn more.', grade: 'good' },
      ],
      wrong: [
        { san: 'h4', text: 'A pawn move on the other side while the pawn on c4 hangs to a small combination: the knight takes it, and when it is taken back the bishop takes the knight on b5.', tag: 'missed-threat', line: 'h4 Nxc4 Nxc4 Bxb5' },
      ],
      otherwise: 'That move asks Black nothing. Look for a move that attacks one of his pieces and that he cannot simply ignore.',
      hints: ['Which black piece can a white knight attack in one move?', 'The knight on b5 has a square in the centre from which it attacks the bishop.', 'Nd4.'],
      check: 'top',
    },
    {
      kind: 'sequence', title: 'The one reply', orient: 'b',
      fen: SQUEEZED_ND4,
      beats: [b('Black to move after the knight has come to d4. Watch the one reply that keeps his advantage.')],
      moves: [
        { san: 'Ba4', text: 'The bishop goes to the edge and attacks the rook on c2. This is the only move the engine finds that keeps Black more than a pawn better.', ann: ['G:c6>a4', 'Y:a4>c2'] },
      ],
    },
    {
      kind: 'explain', title: 'The replies that fail', orient: 'b',
      fen: SQUEEZED_ND4,
      beats: [
        b('Go back one move and look at what else Black might have played.'),
        b('**Defend the bishop with a rook.** White takes the bishop, and after the queen takes back he has the two bishops in an open position. Level, says the engine.', 'Y:d8>c8', 'R:d4>c6'),
        b('**The knight to a4,** to hold the queenside. White pushes the pawn that was his weakness on to c5. Level again.', 'Y:b6>a4', 'R:c4>c5'),
        b('**Take on g2,** to get something for the bishop. The bishop takes back and attacks the queen, and the rook on a8 falls behind her. That one loses.', 'R:c6>g2'),
        b('Five or six moves that a sensible player might choose, and one that works. With the queen move to b3 there were six that worked.'),
      ],
    },
    {
      kind: 'explain', title: 'How to look for the asking move',
      fen: SQUEEZED,
      beats: [
        b('You cannot count the opponent’s good replies at the board as an engine can. You can look for the signs.'),
        b('**It attacks something.** Both asking moves in this lesson attacked a piece or pawn that the opponent’s position depended on: the pawn that held c4, and the bishop that held the long diagonal.'),
        b('**The obvious replies have a flaw.** Try his first two or three natural answers. If each of them costs him something, you have found a problem. If the first one you try is simply fine, you have not.'),
        b('**It costs nothing.** If he finds the answer, you must stand no worse than you did. That is the difference from a gamble.'),
        b('And between such moves, keep the pieces on. Every exchange makes his game simpler, and it is the side that is ahead that wants a simple game.'),
      ],
    },
    {
      kind: 'reason', title: 'In your own words',
      fen: DOWN,
      prompt: 'White is a pawn down. Explain why he plays the pawn to a4 and not the knight to d5, and why he prefers it to the bishop move to e5 although the engine gives those two the same value.',
      ideas: [
        { label: 'The knight move gives up a piece and only works if Black blunders', keywords: ['gamble', 'piece', 'sacrifice', 'loses', 'takes'] },
        { label: 'The pawn move costs nothing against the best reply', keywords: ['nothing', 'same value', 'no risk', 'costs', 'best reply'] },
        { label: 'After a4 Black has one good reply', keywords: ['one', 'only', 'a6', 'single', 'exactly'] },
        { label: 'After Be5 Black has several', keywords: ['several', 'four', 'many', 'any', 'easy'] },
        { label: 'The natural replies are the wrong ones', keywords: ['natural', 'obvious', 'bxa4', 'b4', 'c4'] },
      ],
      model: 'The knight move to d5 gives up a piece for nothing and wins only if Black blunders, so against a sensible reply it turns a bad position into a lost one. The pawn move to a4 costs nothing: against the best reply White stands as he stood before. It is better than the bishop move in practice because it attacks the pawn on b5, on which the pawn on c4 depends, and Black has exactly one reply that keeps his advantage, the quiet a6. His natural moves, taking on a4, advancing to b4 or developing a rook, all give the pawn back. After the bishop move he has four equally good replies and nothing to solve.',
    },
    {
      kind: 'review', title: 'What to keep',
      principle: 'When you are worse, do not pay for complications. Among the moves that keep what you have, play the one the opponent must answer exactly, and make him find the answer.',
      points: [
        'A gamble costs material and needs a blunder. A problem costs nothing and needs only a natural move.',
        'The engine’s number is the value against the best reply. It does not say how many replies are good.',
        'Look for the move that attacks what his position depends on.',
        'Try his natural answers. If they are all flawed, you have set a problem.',
        'Keep the pieces on. Exchanges help the side that is ahead.',
      ],
      exceptions: [
        'Against the best reply you are still worse. A problem is a chance, and often the opponent solves it. Then set the next one.',
        'In a position that is lost whatever you do, a real gamble can be the right choice, because there is nothing left to lose. That is a different situation from being a pawn down.',
        'The two positions were chosen because the engine finds exactly one good reply. At the board you will usually only know that the replies are few.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'When you are worse you have to sacrifice something to get chances.', reality: 'The two sacrifices in the first position took the engine’s count from two and a half pawns behind to five and seven. The move that gave real chances was a pawn step that cost nothing.' },
    { myth: 'Two moves with the same engine score are the same move.', reality: 'The score assumes the best reply. After one of the two moves Black had four good replies, and after the other he had one.' },
    { myth: 'Setting problems is hoping for a mistake, and that is bad chess.', reality: 'It is choosing, among equal moves, the one that is hardest to meet. Nothing is risked. Strong players do it in every game.' },
  ],
  takeaways: [
    'Do not pay for complications.',
    'Same score, different question.',
    'Attack what his position depends on.',
    'The best problems have a modest answer and natural mistakes.',
    'Keep the pieces on.',
  ],
  practice: { themes: ['prac-problems'], count: 8 },
  related: ['b4-m5-plans', 'b3-m4-counter'],
});

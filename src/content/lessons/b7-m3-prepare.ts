import { b, defineLesson } from './_dsl';

// Kramnik–Leko, World Championship match, Brissago 2004, game 8 (the published score is in tests/fixtures/games/published.json).
// The lesson on investigating with the engine (b7-m2) follows the end of this game; this one follows its opening.
// The engine numbers quoted "at depth 18" were measured with this app's engine and an empty memory before each search.
// What to learn by heart and how to spend preparation time are rules of thumb, and the lesson says so.
const GAME = '1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.Ba4 Nf6 5.O-O Be7 6.Re1 b5 7.Bb3 O-O 8.c3 d5 9.exd5 Nxd5 10.Nxe5 Nxe5 11.Rxe5 c6 12.d4 Bd6 13.Re1 Qh4 14.g3 Qh3 15.Re4 g5 16.Qf1 Qh5 17.Nd2 Bf5 18.f3 Nf6 19.Re1 Rae8 20.Rxe8 Rxe8 21.a4 Qg6 22.axb5 Bd3 23.Qf2 Re2 24.Qxe2 Bxe2 25.bxa6 Qd3 26.Kf2 Bxf3 27.Nxf3 Ne4+ 28.Ke1 Nxc3 29.bxc3 Qxc3+ 30.Kf2 Qxa1 31.a7 h6 32.h4 g4';
const TOKENS = GAME.split(' ');
/** the game as a move list up to the position before the given move of the given side */
const before = (move: number, side: 'w' | 'b') => TOKENS.slice(0, 2 * (move - 1) + (side === 'b' ? 1 : 0)).join(' ');

export default defineLesson({
  id: 'b7-m3-prepare', band: 7, module: 'b7-m3', order: 1,
  title: 'Theoretical and practical preparation',
  summary: 'Opening preparation is two jobs. One is finding out what is true: which moves hold a position and which lose. The other is deciding what you will play and how much of it you will carry in your head. This lesson sorts one sharp line, from a world championship game, into the moves that are required, the ideas behind them, and the moments where several moves are level and the choice is yours.',
  objectives: [
    'Tell the two jobs apart: finding out which moves hold, and deciding which of them you will play',
    'Sort the moves of a line into those that are required, those that carry an idea, and those that are one choice among several',
    'Learn a required move together with the line that punishes the alternative, so that it can be found again at the board',
    'Recognise a moment where the engine cannot separate several moves, and treat it as a choice and not as a fact',
    'Write a preparation file for a line of your own in three lists',
  ],
  concepts: ['opening.theory-practice'],
  prerequisites: ['b7-m2-rare-endings'],
  minutes: 35, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'Two jobs',
      fen: before(8, 'b'),
      beats: [
        b('Opening preparation is two jobs, and they are easy to confuse. The first is finding out what is true: which moves hold the position and which lose. Call it theoretical preparation.'),
        b('The second is deciding what you will play: which of the sound moves you choose, how much you carry in your head, and what you do when the opponent leaves the line. Call it practical preparation.'),
        b('An engine does most of the first job in seconds. It does none of the second.'),
        b('We will sort one sharp line into its parts. It is the Marshall Attack as it was played in game 8 of the 2004 world championship match, Kramnik against Leko. You met the end of this game in the lesson on investigating with the engine. Here we look at its opening.'),
      ],
    },
    {
      kind: 'sequence', title: 'A pawn for the attack',
      fen: before(8, 'b'),
      beats: [b('Black gives a pawn in the centre and brings his pieces towards the white king. Play through it.')],
      moves: [
        { san: 'd5', text: 'The pawn is offered.' },
        { san: 'exd5' },
        { san: 'Nxd5' },
        { san: 'Nxe5' },
        { san: 'Nxe5' },
        { san: 'Rxe5', text: 'White has won a pawn.' },
        { san: 'c6' },
        { san: 'd4' },
        { san: 'Bd6', text: 'The bishop takes the diagonal that ends on h2, and gains a move on the rook.', ann: ['B:d6>h2'] },
        { san: 'Re1' },
        { san: 'Qh4', text: 'The queen and the bishop both aim at h2.', ann: ['R:h2'] },
      ],
    },
    {
      kind: 'move', title: 'A required move',
      fen: before(14, 'w'),
      prompt: 'Black threatens to take on h2 with check. White has exactly one move that keeps the game level. Find it.',
      accept: [
        { san: 'g3', text: 'The pawn blocks the bishop’s diagonal and attacks the queen. At depth 18 the engine calls the game level after it, and gives Black two pawns or more after every other move.', grade: 'best' },
      ],
      wrong: [
        { san: 'h3', text: 'The pawn steps out of the bishop’s line and into the other bishop’s. Black takes it, and if White takes back the queen arrives on h3 with nothing left in front of the king. The engine gives Black more than three pawns.', tag: 'king-safety', line: 'h3 Bxh3 gxh3 Qxh3' },
        { san: 'f4', text: 'This does shut the diagonal to h2. But the pawn has left f2, the bishop comes to g4 with gain of time on the queen, and White still has to play the pawn to g3. The engine gives Black two pawns.', tag: 'king-safety', line: 'f4 Bg4 g3 Qh5' },
        { san: 'Re5', text: 'The rook blocks the diagonal on a square where the bishop can take it. Black first brings his other bishop to g4 with gain of time on the queen, and then takes the rook. The engine gives Black almost three pawns.', tag: 'missed-threat', line: 'Re5 Bg4 Qe1 Bxe5' },
      ],
      otherwise: 'That does not meet the threat to h2. Only one move does so without a new weakness.',
      hints: ['Two black pieces aim at h2. One of them can be shut out.', 'A pawn move that blocks the bishop and attacks the queen at the same time.', 'g3.'],
      check: 'unique', depth: 18,
    },
    {
      kind: 'sequence', title: 'The queen stays close',
      fen: before(14, 'b'),
      beats: [b('Black has one move here too, though by a smaller margin.')],
      moves: [
        { san: 'Qh3', text: 'The queen stays next to the king. At depth 18 the engine prefers this to every other queen move by half a pawn.', ann: ['Y:h3'] },
      ],
    },
    {
      kind: 'choice', title: 'Several moves',
      fen: before(15, 'w'),
      prompt: 'White to play his 15th move. At depth 18 the engine’s first four choices are the queen to e2, the bishop to e3, the queen to d3 and the rook to e4, and it puts all four within two-tenths of a pawn of each other. What kind of moment is this for a player preparing the line as White?',
      options: [
        { text: 'A moment to memorise: take the engine’s first choice and learn it.', why: 'The first choice is ahead by a tenth of a pawn, which decides nothing. Learning one of the four is right. Believing that it is the only one is a mistake about the position.' },
        { text: 'A moment to choose: several moves hold, so the question is which position you want to play.', correct: true, why: 'Yes. The engine cannot separate them, so the decision is yours: which of the positions after them you understand best, and which your opponent is least likely to have looked at. Kramnik chose the rook move.' },
        { text: 'A moment to leave the line: four equal moves show that the opening is harmless.', why: 'Level on the engine’s count does not mean easy to play. Black is a pawn down and has to go on finding moves that justify it. The next steps show one of them.' },
      ],
    },
    {
      kind: 'sequence', title: 'Kramnik’s choice',
      fen: before(15, 'w'),
      beats: [b('The rook comes forward one square.')],
      moves: [
        { san: 'Re4', text: 'From e4 the rook can go to h4.', ann: ['G:e4>h4'] },
      ],
    },
    {
      kind: 'move', title: 'What the rook is for',
      fen: `${before(15, 'b')} Bf5`,
      prompt: 'Suppose Black now develops his bishop to f5, a natural move that attacks the rook. This did not happen in the game. What does White play?',
      accept: [
        { san: 'Rh4', text: 'The queen is attacked and has nowhere to go. The square g4 is covered by the rook and by the queen on d1, her own bishop stands on f5, and every capture gives her up for less. She takes the rook and the pawn takes her. The engine gives White more than four pawns.', grade: 'best' },
        { san: 'Bxd5', text: 'This works as well. In the engine’s line the pawn takes back, the rook goes to h4 and the queen is lost in the same way.', grade: 'good' },
      ],
      wrong: [
        { san: 'Nd2', text: 'The bishop takes the rook and the knight takes back: White has given a rook for a bishop when he could have won the queen.', tag: 'tactical-oversight', line: 'Nd2 Bxe4 Nxe4' },
      ],
      otherwise: 'The rook on e4 is attacked, and it has a move that attacks something bigger.',
      hints: ['Look at the squares the black queen can go to.', 'Her own bishop has just taken one of them.', 'Rh4.'],
      check: 'top', depth: 18,
    },
    {
      kind: 'move', title: 'An idea to remember', orient: 'b',
      fen: before(15, 'b'),
      prompt: 'Back to the game. White intends the rook to h4. Find Black’s move.',
      accept: [
        { san: 'g5', text: 'The pawn takes h4 away from the rook, and the queen stays where she is. At depth 18 the engine calls the game level and prefers this move by half a pawn.', grade: 'best' },
      ],
      wrong: [
        { san: 'Bf5', text: 'This is the move of the last step. The rook goes to h4 and the queen is lost.', tag: 'missed-threat', line: 'Bf5 Rh4' },
        { san: 'Qf5', text: 'The queen leaves before she is attacked. The bishop comes to c2 behind the rook, and now any move of the rook uncovers the bishop against the queen, so she has to move again. The pressure on the king is gone and the pawn is still missing. Half a pawn worse on the engine’s count.', tag: 'passive-play', line: 'Qf5 Bc2 Qg6', soft: true },
      ],
      otherwise: 'At depth 18 the engine prefers one pawn move to everything else by half a pawn or more.',
      hints: ['The rook needs the square h4.', 'A pawn can guard that square.', 'g5.'],
      check: 'top', depth: 18,
    },
    {
      kind: 'move', title: 'Why the pawn can stand there', orient: 'b',
      fen: `${before(16, 'w')} Bxg5`,
      prompt: 'The pawn on g5 is attacked by the bishop and guarded by nothing. Suppose White takes it. This did not happen in the game. What has Black prepared?',
      accept: [
        { san: 'Qf5', text: 'The queen attacks the rook on e4 and the bishop on g5 together, and White can save only one. In the engine’s line the knight guards the rook and the queen takes the bishop. Black has a piece for two pawns and the engine gives him three pawns.', grade: 'best' },
      ],
      otherwise: 'Only one move wins material here. After every other move White is two pawns up and the engine gives him four pawns or more.',
      hints: ['White’s rook and bishop are both on squares that nothing guards.', 'Find a queen move that attacks both.', 'Qf5.'],
      check: 'unique', depth: 18,
    },
    {
      kind: 'sequence', title: 'Two more choices',
      fen: before(16, 'w'),
      beats: [b('White did not take the pawn. Play through the next five moves and watch for the moments where White had a choice.')],
      moves: [
        { san: 'Qf1', text: 'At depth 18 the engine rates this move and the queen to e2 level, with the queen to e1 and the queen to f3 within two-tenths of a pawn. A choice again.' },
        { san: 'Qh5' },
        { san: 'Nd2', text: 'And again: the knight to d2, the queen back to d1 and the bishop to d1 are within two-tenths of a pawn of each other.' },
        { san: 'Bf5' },
        { san: 'f3' },
        { san: 'Nf6' },
        { san: 'Re1' },
        { san: 'Rae8' },
        { san: 'Rxe8' },
        { san: 'Rxe8', text: 'Twenty moves. From the 14th to the 17th White had one move that was required and, three times, a choice among moves the engine could not separate.' },
      ],
    },
    {
      kind: 'choice', title: 'The first list',
      fen: before(14, 'w'),
      prompt: 'You are writing down this line for yourself as White. One list holds the moves that must be known by heart, with the reason. Which of White’s moves belongs on it?',
      options: [
        { text: '14.g3', correct: true, why: 'Yes. Every other move loses two pawns or more on the engine’s count, and the reason fits in a line: the queen and the bishop aim at h2, and the pawn shuts the bishop out while attacking the queen.' },
        { text: '15.Re4', why: 'It was one of four moves within two-tenths of a pawn. It belongs on the list of choices, with a note of why you chose it.' },
        { text: '16.Qf1', why: 'The engine rates the queen to e2 level with it. A choice.' },
        { text: '17.Nd2', why: 'Two other moves were within two-tenths of a pawn. A choice.' },
      ],
    },
    {
      kind: 'choice', title: 'What to carry',
      fen: before(15, 'b'),
      prompt: 'Now you are preparing the same line as Black, and you have two evenings. Which use of them is better? This is a question of practice. The engine cannot check the answer, and what follows is a rule of thumb.',
      options: [
        { text: 'Learn the engine’s first line as far as move 30.', why: 'White had four moves at move 15, four at move 16 and three at move 17. A single line thirty moves long is left behind the first time he picks another of them, and nothing in it tells you what to do then.' },
        { text: 'Learn the required moves with their reasons, and for each of White’s choices one reply and the idea behind it.', correct: true, why: 'This is the usual advice. The pawn to g5 and the fork on f5 behind it are required and short. For the choices, an idea survives a move you have not seen. A memorised move does not.' },
        { text: 'Learn nothing by heart and rely on understanding the position.', why: 'On the 15th move the natural developing move loses the queen. Some moves in a sharp line have to be known.' },
      ],
    },
    {
      kind: 'reason', title: 'A line of your own',
      fen: before(15, 'w'),
      prompt: 'Take the sharpest line you play. Describe how you would write it down in three lists, and how you would find out which move goes on which list.',
      ideas: [
        { label: 'Required moves, each with the line that punishes the alternative', keywords: ['required', 'only move', 'must', 'by heart', 'forced', 'memor', 'punish', 'refut'] },
        { label: 'Ideas, one sentence each', keywords: ['idea', 'reason', 'why', 'sentence', 'plan', 'threat'] },
        { label: 'Choices, with the one you picked and why', keywords: ['choice', 'choose', 'several', 'equal', 'level', 'option', 'alternative'] },
        { label: 'Ask the engine for several moves, not one, and look at the gap between them', keywords: ['several', 'gap', 'second', 'lines', 'multi', 'compare', 'difference', 'margin'] },
      ],
      model: 'I would have the engine show its first three moves at every turn of the line, as the analysis board of this app does, and look at the gap between the first and the second. Where the gap is a pawn or more, the move is required: it goes on the first list with the line that punishes the natural alternative, because that line is what lets me find the move again at the board. Where a move stops a threat or sets one up, I write the idea in one sentence on the second list. Where three or four moves are within a few tenths, it is a choice: I pick one, write why, and note one sentence about each of the others in case the opponent goes there. Then I check the last position of the line by hand, as in the lesson on investigating with the engine.',
    },
    {
      kind: 'review', title: 'What to keep',
      fen: before(15, 'w'),
      principle: 'Finding out which moves hold a position is one job. Deciding which of them you will play is another, and no engine does it for you.',
      points: [
        'A move is required when every alternative is clearly worse. Learn it with the line that punishes the alternative.',
        'When the engine puts several moves within a few tenths of a pawn of each other, it has found a choice, not a fact.',
        'Write a line down in three lists: required moves, ideas, choices.',
        'An idea survives a move you have not seen. A memorised move does not.',
        'How much to memorise is a rule of thumb. Which moves are required can be measured.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'The engine’s first choice is the move to learn.', reality: 'Look at its second and third choices as well. If they are within a few tenths of a pawn, the first is one of several and the choice is yours.' },
    { myth: 'Preparation means memorising as far as possible.', reality: 'A long line is left behind the first time the opponent picks another equal move. Required moves and ideas are what remain.' },
    { myth: 'A level count means the line is easy to play.', reality: 'In this line the count is level and a natural developing move loses the queen.' },
  ],
  takeaways: [
    'Theoretical preparation asks what is true. Practical preparation asks what you will play.',
    'Required moves go with their reasons. Choices go with yours.',
    'Ask the engine for several moves and read the gap between them.',
  ],
  practice: { themes: ['prac-critical'], count: 6, note: 'This lesson has no drill of its own. The drill “One good move, or several?” asks its question of positions from games the engine played against itself: is one move required here, or are several level? For a line of your own, the analysis board shows the engine’s first choices side by side.' },
});

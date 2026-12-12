import { b, defineLesson } from './_dsl';

// Kasparov–Kramnik, World Championship match, London 2000, game 1 (the published score is in tests/fixtures/games/published.json).
// What is said about the match is quoted from two published accounts: the ChessBase article "25 years ago: Kramnik beats
// Kasparov" (2025) and the encyclopedia article on the match. Nothing is said about either player's thoughts beyond them.
// The engine numbers quoted "at depth 18" were measured with this app's engine and an empty memory before each search.
// The opponent's record in this lesson is invented and is called invented where it appears. How to prepare for an opponent
// is judgement and rule of thumb, and the lesson says so.
const GAME = '1.e4 e5 2.Nf3 Nc6 3.Bb5 Nf6 4.O-O Nxe4 5.d4 Nd6 6.Bxc6 dxc6 7.dxe5 Nf5 8.Qxd8+ Kxd8 9.Nc3 Bd7 10.b3 h6 11.Bb2 Kc8 12.h3 b6 13.Rad1 Ne7 14.Ne2 Ng6 15.Ne1 h5 16.Nd3 c5 17.c4 a5 18.a4 h4 19.Nc3 Be6 20.Nd5 Kb7 21.Ne3 Rh5 22.Bc3 Re8 23.Rd2 Kc8 24.f4 Ne7 25.Nf2 Nf5';
const TOKENS = GAME.split(' ');
/** the game as a move list up to the position before the given move of the given side */
const before = (move: number, side: 'w' | 'b') => TOKENS.slice(0, 2 * (move - 1) + (side === 'b' ? 1 : 0)).join(' ');

export default defineLesson({
  id: 'b7-m3-opponent', band: 7, module: 'b7-m3', order: 2,
  title: 'Preparing for one opponent',
  summary: 'The last lesson prepared a position. This one prepares for a person. The first question is not which move is best but which kind of game this opponent should be given. The example is the first game of the 2000 world championship match, in which the queens were off the board by move eight. Then the lesson turns to what an opponent’s recent games can and cannot tell you, with an invented record to practise on.',
  objectives: [
    'Choose the kind of position for an opponent before choosing the moves',
    'See on the board what a choice of opening removes from the game',
    'Tell a line that forcing preparation can grip from one in which no move is required',
    'Read an opponent’s recent games for what they firmly show, and distrust what a handful of games seems to show',
    'Look at your own record the way an opponent would',
  ],
  concepts: ['opening.opponent'],
  prerequisites: ['b7-m3-prepare'],
  minutes: 30, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'A person, not a position',
      fen: before(4, 'w'),
      beats: [
        b('The last lesson prepared a position. This one prepares for a person. The first question is not which move is best. It is which kind of game this opponent should be given.'),
        b('The best-known example is the 2000 world championship match in London. In game 1 Kramnik, with Black, met Kasparov’s first move with the Berlin Defence. An account written twenty-five years later calls the defence “long-forgotten” and “then rarely used”, and says that Kasparov “was surprised” by it.'),
        b('The same account judges that the choice “effectively neutralised two of Kasparov’s strengths: his direct attacking style and his deep computer-assisted preparation”.'),
        b('That is the writer’s judgement. This lesson looks at what on the board supports it, and then at what you can do before a game of your own.'),
      ],
    },
    {
      kind: 'sequence', title: 'Into the line',
      fen: before(4, 'w'),
      beats: [b('Play the next moves of the game.')],
      moves: [
        { san: 'O-O' },
        { san: 'Nxe4' },
        { san: 'd4' },
        { san: 'Nd6', text: 'The knight attacks the bishop.' },
        { san: 'Bxc6', text: 'Black has to take back, and he has two ways.' },
      ],
    },
    {
      kind: 'move', title: 'Which pawn takes?', orient: 'b',
      fen: before(6, 'b'),
      prompt: 'Black takes back on c6. One of the two captures leads to an exchange of queens. Play it.',
      accept: [
        { san: 'dxc6', text: 'The d-file is open, and the queens face each other along it. At depth 18 the engine prefers this capture by six-tenths of a pawn.', grade: 'best' },
      ],
      wrong: [
        { san: 'bxc6', text: 'The d-pawn stays in front of the queen, so the queens stay on. At depth 18 the engine gives White seven-tenths of a pawn after this capture and a tenth after the other.', tag: 'opening-principle', line: 'bxc6 dxe5 Nf5' },
      ],
      otherwise: 'The bishop on c6 has to be taken, and a pawn does it.',
      hints: ['Two pawns can take the bishop.', 'Which capture opens the file the queens stand on?', 'dxc6.'],
      check: 'top', depth: 18,
    },
    {
      kind: 'sequence', title: 'Queens off by move eight',
      fen: before(7, 'w'),
      beats: [b('White takes the pawn, and the queens come off.')],
      moves: [
        { san: 'dxe5' },
        { san: 'Nf5' },
        { san: 'Qxd8+' },
        { san: 'Kxd8', text: 'Eight moves, and there are no queens. Black cannot castle and has doubled pawns. He has both bishops.' },
      ],
    },
    {
      kind: 'choice', title: 'What the choice removed',
      fen: before(9, 'w'),
      prompt: 'What has this line taken out of the game, whoever has White?',
      options: [
        { text: 'The queens, and with them a quick attack on the king.', correct: true, why: 'It is on the board: no queens after move eight. An attack on a king without queens is a slower and different thing. The account names a “direct attacking style” as the first of the strengths the choice neutralised.' },
        { text: 'White’s extra pawn on the king’s side.', why: 'It is still there: four pawns against three on that wing. The lesson on strategic innovation, in the last module, was about why it is hard to use.' },
        { text: 'White’s castled king.', why: 'White has castled. It is Black who has lost the right to castle.' },
      ],
    },
    {
      kind: 'choice', title: 'Nothing to hold on to',
      fen: before(9, 'w'),
      prompt: 'White’s moves 9 to 13 in the game were the knight to c3, the pawn to b3, the bishop to b2, the pawn to h3 and a rook to d1. At each of those five turns the engine, at depth 18, put its first three choices within three-tenths of a pawn of each other. Compare that with the Marshall line of the last lesson, where one move was required. What does it mean for a player whose preparation consists of required moves and forcing lines?',
      options: [
        { text: 'There is nothing for such preparation to hold on to. No move is required, so no line can be forced.', correct: true, why: 'Yes. The account’s second point is the same: computer-assisted preparation, it says, “was less effective in such uncharted, long-term positions”. On the board: five turns, and at each one three moves the engine could not separate.' },
        { text: 'White is simply better, and any sensible move keeps the advantage.', why: 'At depth 18 the engine’s count stayed within four-tenths of a pawn of level for the whole game, which was drawn in 25 moves.' },
        { text: 'Black has refuted White’s first move.', why: 'A level count that takes understanding to hold is not a refutation. By the encyclopedia account of the match the same position came up in games 1, 3, 9 and 13, and all four were drawn.' },
      ],
    },
    {
      kind: 'explain', title: 'The rest of the match',
      fen: before(9, 'w'),
      beats: [
        b('The account follows the opening through the match. “Game three again featured the Berlin Defence.”'),
        b('In game five Kasparov “opened with 1.c4, signalling that he still lacked a solution to the Berlin”.'),
        b('In game nine he “again faced the Berlin but found nothing new”, and in game thirteen he “again found no recipe against the Berlin”.'),
        b('Our reading of this, which goes beyond the account: the choice was made at the level of the kind of position, it was aimed at one opponent, and it could be repeated because it did not hang on a single prepared move that the opponent could look up and repair.'),
      ],
    },
    {
      kind: 'choice', title: 'An invented record',
      fen: before(4, 'w'),
      prompt: 'An invented record, to practise reading one. You have Black against a club opponent next week. His last 20 games with White: the king’s pawn first in 18. Against the king’s pawn reply, nine games, he played the same sharp gambit line every time and scored 7½ out of 9. Against the Caro-Kann, four games, he scored 1½ out of 4, all four reaching quiet endings. You play the king’s pawn reply, and you know the Caro-Kann a little. What is the sound conclusion? This is judgement. An engine cannot check it.',
      options: [
        { text: 'Play the Caro-Kann. The record shows that he is weak against it.', why: 'Four games are too few to show a weakness, and you know the opening only a little. You would be giving up your own preparation for a small sample.' },
        { text: 'Keep your own reply, expect the gambit, and prepare that one line properly: required moves, ideas, choices.', correct: true, why: 'The firm fact in the record is what he plays: the same line nine times out of nine. That is the part you can use. Meeting it prepared, in an opening you know, is worth more than a guess from four games.' },
        { text: 'Play something he has never met, to surprise him.', why: 'A surprise that takes you out of what you understand surprises you as well. The Berlin was a surprise for Kasparov, not for Kramnik: by the same account, one of his seconds had “suggested reviving” it.' },
      ],
    },
    {
      kind: 'choice', title: 'Your record is public too',
      fen: before(4, 'w'),
      prompt: 'If you play online or in rated events, your last 20 games are as easy to find as his. What follows from that? Again this is judgement.',
      options: [
        { text: 'Change openings every game, so that nothing can be prepared against you.', why: 'Then you know none of them deeply, and you have done your opponent’s work for him.' },
        { text: 'Look at your own record the way an opponent would. Where are you predictable, and is the predictable line one you know deeply?', correct: true, why: 'Yes. Being predictable in a line you understand better than the opponent is not a weakness. Being predictable in a line you play from habit is one, and it is yours to find first.' },
        { text: 'Nothing. At club level nobody prepares.', why: 'You cannot know that, and looking at your own record costs ten minutes.' },
      ],
    },
    {
      kind: 'explain', title: 'What this app gives you',
      fen: before(9, 'w'),
      beats: [
        b('On the Game Analysis page you can enter a Lichess or Chess.com username and fetch that account’s recent public games. That works for an opponent’s account as it does for yours. This part of the app is built and has not yet been tested against the live sites.'),
        b('Three questions to put to twenty games, as a rule of thumb. What does he play against my first move, and how often? In the games he lost, what kind of position was it: queens on or off, open or closed? At which move do his games stop following one another?'),
        b('The first question usually has a firm answer. The second needs many games before it means anything. The third tells you how deep his own preparation goes.'),
      ],
    },
    {
      kind: 'reason', title: 'One page on an opponent',
      fen: before(9, 'w'),
      prompt: 'You play a known opponent in a week. Describe the one page you would write about him before the game.',
      ideas: [
        { label: 'What he plays against my first move, and how often', keywords: ['opening', 'plays', 'repertoire', 'first move', 'line', 'often', 'times'] },
        { label: 'The kind of position to aim for', keywords: ['kind', 'type', 'position', 'ending', 'queens', 'closed', 'open', 'quiet', 'sharp'] },
        { label: 'How many games the conclusion rests on', keywords: ['few', 'sample', 'enough', 'certain', 'likely', 'many', 'only'] },
        { label: 'Staying inside what I understand', keywords: ['my own', 'know', 'understand', 'prepared', 'repertoire', 'familiar'] },
      ],
      model: 'At the top, what he plays against my first move and how many times out of how many: that is the firm part. Under it, the one line I expect, written as in the last lesson: required moves, ideas, choices. Then one sentence on the kind of position I want, for instance queens off or a closed centre, with the number of games that idea rests on, so that I do not trust four games as if they were forty. Last, a line for each of his other main choices, in openings I already play. Nothing on the page takes me outside what I understand.',
    },
    {
      kind: 'review', title: 'What to keep',
      fen: before(9, 'w'),
      principle: 'Against one opponent, choose the kind of position first and the moves second, and stay inside what you understand.',
      points: [
        'A choice of opening can remove a whole kind of game. In this one the queens were gone by move eight.',
        'Where no move is required, preparation of forcing lines has nothing to hold on to.',
        'An opponent’s record firmly shows what he plays. What he is weak against needs many more games than you will usually have.',
        'A surprise is worth having only if it is not a surprise to you.',
        'Your own record is public. Read it before your opponent does.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'Preparing for an opponent means finding a refutation of his opening.', reality: 'More often it means choosing the kind of position, and knowing the line he is most likely to play as well as he does.' },
    { myth: 'He lost three games in this opening, so he is weak in it.', reality: 'Three or four games show almost nothing. What he plays is firm. Why he lost is not.' },
    { myth: 'The best surprise is something completely new.', reality: 'The Berlin was old, not new. It was a surprise to the opponent and prepared by the player.' },
  ],
  takeaways: [
    'Kind of position first, moves second.',
    'Use what the record firmly shows, and count the games behind every other conclusion.',
    'Read your own record as an opponent would.',
  ],
  practice: { themes: ['transposition'], count: 6, note: 'This lesson has no drill of its own. Against a prepared opponent the order of the moves is a tool, and the drill “Which opening is this now?” gives games that start as one opening and arrive in another. To prepare for a real opponent, use the game import on the Game Analysis page.' },
});

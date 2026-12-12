import { b, defineLesson } from './_dsl';

// All four positions are from games the engine played against itself. The first two are in the practice bank's set
// "one move, or several?" (cr6-5 and cr5-34), the last two are positions of the bank (g3-16 before its blunder, cr6-13).
const ROUTINE = 'r4rk1/p2nbpp1/1pbqp2p/2p5/2QP4/2N1PN2/PP2BPPP/2RR2K1 b - - 5 16';
const CRITICAL = '1r1r2k1/1pq1bpp1/2n1bn1p/p7/P1Pp1B2/2P2NP1/1P2QPBP/RN3RK1 b - - 2 17';
const SECONDS = 'r4rk1/1pp1qpbp/3p2p1/3Pn3/p1PB2b1/6P1/PP1QNPBP/3RK2R w K - 1 15';
const SECONDS_2 = '2rq1r1k/pb2nppB/4p3/2np4/8/P1Q1P3/1B2NPPP/3R1RK1 b - - 1 20';

export default defineLesson({
  id: 'b5-m3-clock', band: 5, module: 'b5-m3', order: 4,
  title: 'Time and decision quality: where the clock goes',
  summary: 'A game is about forty decisions and one clock. The fourth stage taught you to tell a routine position from a critical one. This lesson is about what to do with that: a budget that gives routine moves half a minute and keeps the time for the five or six decisions that cannot be taken back, a reserve for the end, and a routine of two questions for when the time has gone anyway. The times here are rules of thumb for a slow game. They are advice, not measurements.',
  objectives: [
    'Ask three questions that sort a position into routine or critical before any move is considered',
    'Give a routine decision about half a minute and one question, and move on',
    'Divide the time of a game into four parts and keep the fourth as a reserve',
    'With seconds left, ask two questions only: what does he threaten, and is my move safe',
    'Check the move you are about to play, not the line you spent the time on',
  ],
  concepts: ['practical.clock', 'practical.critical'],
  prerequisites: ['b5-m3-rook-minor'],
  minutes: 35, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'Forty decisions, one clock', orient: 'b',
      fen: ROUTINE,
      beats: [
        b('A game lasts about forty moves, and the clock gives you a fixed amount of time for all of them. If you divide it evenly, you spend as long on a move that changes nothing as on the move that decides the game. Most players do something worse: they spend the most where they feel least sure, which is often a position in which there is nothing to find.'),
        b('The fourth stage showed you how to tell the two kinds of position apart, and that the engine can measure the difference. This lesson is about the clock itself: how much each kind gets, what is kept back, and what to do when there is none left.'),
        b('One caution first. The numbers of seconds and minutes in this lesson are rules of thumb for a game with an hour or more on the clock. They are a coach’s advice, written by a program, and nobody measured them.'),
      ],
    },
    {
      kind: 'candidates', title: 'Three questions, three times no', orient: 'b',
      fen: ROUTINE,
      prompt: 'From a game the engine played against itself. You are Black. Before looking at any move, ask three things. Is anything of yours attacked that is not defended? Is there a capture or a pawn move that would change the structure, and that you have to decide about now? Is either king exposed? Then judge these four moves.',
      moves: [
        { san: 'Rad8', verdict: 'good', text: 'A rook behind the queen on the d-file. Sound, and the engine rates it with the best.', line: 'Rad8 dxc5 Qxc5' },
        { san: 'Rfd8', verdict: 'good', text: 'The other rook to the same file. The engine rates it within a tenth of a pawn of the first.', line: 'Rfd8 dxc5 Qxc5' },
        { san: 'Rac8', verdict: 'good', text: 'A rook to the file of the white queen. Within a tenth of a pawn again.', line: 'Rac8 dxc5 Qxc5' },
        { san: 'Bf6', verdict: 'good', text: 'The bishop to the long diagonal. Within a tenth of a pawn.', line: 'Bf6 dxc5 Qxc5' },
      ],
    },
    {
      kind: 'choice', title: 'What is this decision worth?', orient: 'b',
      fen: ROUTINE,
      prompt: 'The answer to all three questions was no, and four natural moves are within a tenth of a pawn of each other. You have fifty minutes left for twenty-five moves. How long does this move get?',
      options: [
        { text: 'About half a minute: one question to choose between them, a blunder check, and the move', correct: true, why: 'There is nothing here that more time can find. Ask which of your pieces is doing least, or which move you will want to play whatever happens, choose, check that it loses nothing, and play it. The minutes you do not spend here are the ones you will have when a position needs them.' },
        { text: 'As long as it takes to find the difference between the four', why: 'The engine, which sees further than either player, finds a tenth of a pawn. Ten minutes of your time cannot find what is not there, and they will be missing later.' },
        { text: 'No time at all: any move will do', why: 'Any of these four will do. Not any move: a routine position still has moves that lose a pawn, and the blunder check takes ten seconds.' },
      ],
      hints: ['How big is the difference between the best and the fourth-best of these moves?'],
    },
    {
      kind: 'candidates', title: 'Three questions, one yes', orient: 'b',
      fen: CRITICAL,
      prompt: 'From a game the engine played against itself. You are Black again. Ask the same three questions before you look at the moves. Then judge these three.',
      moves: [
        { san: 'Bd6', verdict: 'best', text: 'The first question had the answer yes: the bishop on f4 attacks your queen, and behind the queen stands the rook on b8. The bishop comes between. It offers an exchange and keeps everything defended, and the engine rates the game as level.', line: 'Bd6 Bxd6 Qxd6', ann: ['R:f4>c7', 'R:f4>b8', 'G:e7>d6'] },
        { san: 'Qb6', verdict: 'mistake', text: 'The queen steps out of the attack, and the attack was never only on the queen. The bishop takes the rook behind it. Black is the exchange down, and the engine has White more than two pawns better.', line: 'Qb6 Bxb8 Rxb8', ann: ['R:f4>b8'] },
        { san: 'Qd7', verdict: 'mistake', text: 'The same mistake on another square. The rook on b8 is taken.', line: 'Qd7 Bxb8 Rxb8' },
      ],
    },
    {
      kind: 'explain', title: 'A budget',
      beats: [
        b('Here is one way to divide ninety minutes over forty moves. It is an example to adjust, not a rule.'),
        b('The opening you prepared: ten moves at about half a minute, five minutes in all. If you are spending more, the preparation of the last lesson is where to look, not the clock.'),
        b('Routine decisions: two dozen of them at half a minute to a minute. Fifteen to twenty minutes in all.'),
        b('Critical decisions: five or six in a game. An exchange that changes the structure, a pawn move that cannot be taken back, a sacrifice offered or accepted, the choice of an ending. These get the bulk: fifty minutes between them, eight or ten minutes each.'),
        b('The reserve: what is left, about a fifth of the time you started with. It is not for thinking. It is there so that the last ten moves of the game are played with minutes and not with seconds.'),
      ],
    },
    {
      kind: 'move', title: 'Twenty seconds',
      fen: SECONDS,
      prompt: 'From a game the engine played against itself. You are White, and the budget has failed: you have twenty seconds for this move. There is time for two questions. What does he threaten, with the bishop on g4, the knight on e5 and the queen behind the knight? And is the move you want to play safe against it?',
      accept: [{ san: 'O-O', text: 'The black queen stands behind its own knight on the file of your king. When that knight moves away with a check, the queen and the bishop both attack the knight on e2, and a king in check cannot hold it. Castling takes the king off the file. White is still worse here, by about a pawn on the engine’s count, and that is not a twenty-second problem. The moves that lose at once have been avoided.', grade: 'best' }],
      wrong: [
        { san: 'Qg5', text: 'A natural idea when short of time: offer the queens. It fails the second question. The knight checks on d3, the king has to move, and the queen takes on e2 with check.', tag: 'time-management', line: 'Qg5 Nd3+ Kf1 Qxe2+' },
        { san: 'Nc3', text: 'The knight steps out of the bishop’s attack and leaves f3. The black knight checks there and wins the queen.', tag: 'missed-threat', line: 'Nc3 Nf3+ Kf1 Nxd2+' },
        { san: 'h3', text: 'This asks the bishop a question and does not answer the one that was put to you. The knight takes the pawn on c4 and attacks the queen, and the bishop takes on e2 next. The engine has Black more than four pawns better.', tag: 'missed-threat', line: 'h3 Nxc4 Qd3 Bxe2 Qxe2 Rfe8' },
        { san: 'Qc2', text: 'The queen steps away from the knight’s forks, and the king is still on the file of the black queen. The engine has this about a pawn worse than castling: it does not lose at once, and it leaves the question open for the next move, when there will be less time.', tag: 'time-management', line: 'Qc2 Rfe8 O-O Nxc4', soft: true },
      ],
      otherwise: 'Two questions. What can his knight and bishop do to a king on e1? Which move ends that?',
      hints: ['Look at the squares d3 and f3, and at who guards the knight on e2.', 'Your king is still in the middle. One move takes it away and brings a rook to the centre.', 'O-O.'],
      check: 'top', depth: 16,
    },
    {
      kind: 'explain', title: 'The two questions',
      beats: [
        b('When the time has gone, the routine has to be short enough to finish. Two questions fit into twenty seconds.'),
        b('One: his last move. What does it attack, and what check or capture does it make possible? This is the first question of the whole course, and it is the one that is dropped first under pressure.'),
        b('Two: my move. After it, does he have a check or a capture that wins something? If yes, another move. If no, play it.'),
        b('There is no third question. With twenty seconds you are not looking for the best move. You are looking for a sound move that passes the second question, and among those, for the one that needs the least calculation. A long line that you cannot finish is worth less than a short one that you can.'),
      ],
    },
    {
      kind: 'move', title: 'Twenty seconds again', orient: 'b',
      fen: SECONDS_2,
      prompt: 'From a game the engine played against itself. You are Black, with twenty seconds. A white bishop stands on h7, and your king can take it. Ask the first question before you take anything.',
      accept: [{ san: 'f6', text: 'The first question finds it: the queen on c3 and the bishop on b2 are aimed at g7, and the threat is mate there. The pawn closes the diagonal. The bishop on h7 is still attacked and has to go back, and the engine rates the game as level.', grade: 'best' }],
      wrong: [
        { san: 'Kxh7', text: 'The bishop was offered so that you would not ask the first question. The queen mates on g7.', tag: 'missed-threat', line: 'Kxh7 Qxg7#' },
        { san: 'd4', text: 'This blocks the diagonal with a pawn that can be taken. The rook takes it and attacks your queen. A pawn has gone for nothing, and the engine has White more than two pawns better.', tag: 'time-management', line: 'd4 Rxd4 Na4 Qb3' },
      ],
      otherwise: 'What does the white queen attack, and what stands behind it on the same diagonal?',
      hints: ['Follow the line from b2 through c3. Where does it end?', 'The threat is mate on g7. It has to be met before anything is taken.', 'f6.'],
      check: 'unique', depth: 16,
    },
    {
      kind: 'choice', title: 'After the long think',
      prompt: 'You have spent twelve minutes on a sacrifice and found, at the end of the line, that it does not work. You look at the board again, see a quiet developing move, and decide on it in a few seconds. What do you do before you play it?',
      options: [
        { text: 'Ask the two questions about the quiet move, as if you had just sat down', correct: true, why: 'All twelve minutes went into the other move. The one you are about to play has had a few seconds, at a moment when you are tired and relieved. This is where games are lost after a long think: not on the line that was calculated, but on the move that replaced it.' },
        { text: 'Play it at once: enough time has gone on this move already', why: 'The time went on a different move. The quiet one has not been checked at all, and “I have thought long enough” is a feeling about the clock, not a fact about the board.' },
        { text: 'Go through the sacrifice once more, in case the hole can be repaired', why: 'You found the hole. A third pass through the same line costs minutes and usually finds the same thing. If the line had to be repaired, that was the work of the first twelve minutes.' },
      ],
      hints: ['Which move have the twelve minutes been spent on, and which move is about to be played?'],
    },
    {
      kind: 'choice', title: 'His clock',
      prompt: 'Your opponent has one minute for his next twelve moves. You have twenty minutes. How do you play?',
      options: [
        { text: 'At my own pace, and where two moves are equal I choose the one that gives him something to solve', correct: true, why: 'Your advantage is the time, and you keep it only by using it: good moves, checked, at a normal speed. Where the choice is free, the move that asks him a question costs him seconds he does not have. The fourth stage called this choosing the move that asks more.' },
        { text: 'As fast as he does, so that he cannot think on my time', why: 'Then both of you are playing with a minute, and you have thrown away nineteen. He thinks on your time for a few seconds at most. You blunder on your own.' },
        { text: 'With a sacrifice, sound or not, to confuse him', why: 'A player with a minute left sees a capture faster than anything else. An unsound sacrifice is the one kind of move that is easy to answer quickly.' },
      ],
      hints: ['Which of you has something to lose by playing quickly?'],
    },
    {
      kind: 'reason', title: 'In your own words',
      prompt: 'Explain why spending half a minute on a routine position is not carelessness, and what the time saved is for.',
      ideas: [
        { label: 'In a routine position several moves are of the same value', keywords: ['same value', 'equal', 'tenth', 'no difference', 'as good as'] },
        { label: 'More time cannot find a difference that is not there', keywords: ['cannot find', 'nothing to find', 'not there', 'no amount'] },
        { label: 'The blunder check is still made', keywords: ['blunder check', 'safe', 'check that it loses nothing', 'two questions'] },
        { label: 'The time goes to the few decisions that cannot be taken back', keywords: ['critical', 'cannot be taken back', 'irreversible', 'five or six', 'decide the game'] },
        { label: 'A reserve is kept for the end of the game', keywords: ['reserve', 'last moves', 'end of the game', 'fifth'] },
      ],
      model: 'In a routine position the best moves are of the same value: the engine separates them by a tenth of a pawn, and a player cannot separate them at all. So long thought finds nothing, and half a minute is enough to choose one by a simple question and to check that it loses nothing. The minutes saved go to the five or six decisions in a game that cannot be taken back, where the best move and the next differ by a pawn or more, and a part of them is kept as a reserve so that the end of the game is not played in seconds.',
    },
    {
      kind: 'review', title: 'What to keep',
      principle: 'The clock is spent well where the moves differ and badly where they do not. Sort the position first, give routine decisions half a minute, keep the time for the few that cannot be taken back, and keep a reserve.',
      points: [
        'Three questions before any move: is something attacked, is there a capture or pawn move that changes the structure, is a king exposed? Three times no means routine.',
        'Routine: about half a minute. One question to choose, the blunder check, the move.',
        'Critical: this is what the time is for. List the candidates and the reply to each before choosing.',
        'Keep about a fifth of your time for the last part of the game.',
        'With seconds left, two questions: what does he threaten, and is my move safe? Then the simplest sound move.',
        'After a long think, check the move you are going to play. It is rarely the one you thought about.',
        'When he is short of time and you are not, play at your own pace.',
      ],
      exceptions: [
        'Every time in this lesson is a rule of thumb for a game with an hour or more on the clock. In a game of fifteen minutes the proportions stay and the numbers shrink.',
        'The three questions can all be answered no in a position where a quiet move is still clearly best. The practice drill of this lesson has such positions, and the engine found them: they are the ones where you were right to look a little longer.',
        'Which positions are routine was measured here by the engine: four moves within a quarter of a pawn. At the board you only have the signs, and the signs are sometimes wrong.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'A good player thinks hard about every move.', reality: 'A good player thinks hard about a few moves and has the time to do it because the others were played in half a minute.' },
    { myth: 'If I am unsure, I should think longer.', reality: 'Being unsure in a routine position usually means the moves are equal. Thinking longer finds nothing and costs the minutes a later move will need.' },
    { myth: 'When my opponent is in time trouble I should play fast too.', reality: 'That gives away the one advantage you have. Play at your own pace and let him be the one who has to hurry.' },
  ],
  takeaways: [
    'Sort the position before you look at moves.',
    'Routine: half a minute.',
    'Five or six decisions get most of the clock.',
    'Keep a fifth in reserve.',
    'Seconds left: what does he threaten, is my move safe.',
    'After a long think, check the move you play.',
  ],
  practice: { themes: ['clock'], count: 8, note: 'Eight positions with a clock running, half of them routine and half critical, in no fixed order. Play a move in each. The clock stops at your first move, and afterwards you are told which kind the position was and how your time compares with half a minute for a routine position and twenty seconds at least for a critical one. At the end you see your average time on each kind.' },
  related: ['b4-m5-critical', 'b4-m5-plans', 'b3-m1-intuition', 'b1-m2-blunder-check'],
});

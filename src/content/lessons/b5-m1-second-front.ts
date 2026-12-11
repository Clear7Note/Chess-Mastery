import { b, defineLesson } from './_dsl';

// Botvinnik–Zagoriansky, Sverdlovsk 1943 (the published score is in tests/fixtures/games/published.json)
const GAME = '1.Nf3 d5 2.c4 e6 3.b3 Nf6 4.Bb2 Be7 5.e3 O-O 6.Nc3 c5 7.cxd5 Nxd5 8.Nxd5 exd5 9.d4 cxd4 10.Qxd4 Bf6 11.Qd2 Nc6 12.Be2 Be6 13.O-O Bxb2 14.Qxb2 Qa5 15.Rfd1 Rfd8 16.Rd2 Rd7 17.Rad1 Rad8 18.h3 h6 19.Ne5 Nxe5 20.Qxe5 Qc5 21.Bf3 b6 22.Qb2 Re8 23.Qe5 Red8 24.Rd4 a5 25.g4 Qc6 26.g5 hxg5 27.Qxg5 f6 28.Qg6 Bf7 29.Qg3 f5 30.Qg5 Qe6 31.Kh1 Qe5 32.Rg1 Rf8 33.Qh6 Rb8 34.Rh4 Kf8 35.Qh8+ Bg8 36.Rf4 Rbb7 37.Rg5 Rf7 38.Qh5 Qa1+ 39.Kg2 g6 40.Qxg6 Bh7 41.Qd6+ Rbe7 42.Qd8+';
const TOKENS = GAME.split(' ');
/** the game as a move list up to the position before the given move of the given side */
const before = (move: number, side: 'w' | 'b') => TOKENS.slice(0, 2 * (move - 1) + (side === 'b' ? 1 : 0)).join(' ');

export default defineLesson({
  id: 'b5-m1-second-front', band: 5, module: 'b5-m1', order: 5,
  title: 'The second weakness, made to order',
  summary: 'The principle of two weaknesses was met in the 1400 to 1600 stage: one weakness can be held, two cannot. The hard part at this level is that the second weakness is usually not there. It has to be made, at a moment when the defenders are tied to the first one. This lesson follows Botvinnik against Zagoriansky, 1943: an isolated pawn attacked four times and defended four times, and then a pawn move on the other side of the board. The pawn was never won. The engine’s count shows how long the defence held and where it gave way.',
  objectives: [
    'Count attackers and defenders of a weakness, and see when it is fully held',
    'Exchange the pieces that give a weak pawn its compensation',
    'Check whether the direct attack wins before looking elsewhere',
    'Create a second weakness with a pawn advance against a hook',
    'Switch a piece from one target to the other faster than the defenders can follow',
  ],
  concepts: ['strategy.second-front', 'strategy.two-weaknesses'],
  prerequisites: ['b5-m1-domination'],
  minutes: 45, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'One weakness',
      fen: before(19, 'w'),
      beats: [
        b('Botvinnik against Zagoriansky, Sverdlovsk 1943. Black has an isolated pawn on d5. No pawn can guard it, so pieces must.', 'R:d5'),
        b('An isolated queen’s pawn pays for itself with active pieces: knights on e4 and c4, open lines for the bishops. Here two pairs of minor pieces have gone already, and the pawn has no such compensation.'),
        b('Both sides have doubled rooks on the d-file. White’s attack the pawn and Black’s defend it.', 'G:d1', 'G:d2', 'B:d7', 'B:d8'),
        b('The engine has White half a pawn better. That is what one fully defended weakness is worth, and it will stay near that number for a long time.'),
      ],
    },
    {
      kind: 'choice', title: 'Which pieces come off?',
      prompt: 'White has a queen, two rooks, a bishop and a knight. So has Black. Which exchange suits White best?',
      options: [
        { text: 'The knights.', correct: true, why: 'The knight on c6 is the piece that could still make the isolated pawn useful, by supporting …d4 or jumping to e5 or b4. Without knights Black has only a bishop that is tied to guarding the pawn, and White’s bishop can attack the pawn from f3.' },
        { text: 'The queens.', why: 'Not yet. White will need his queen to make threats on the other wing. With queens off, Black’s king can come to the centre and help hold the pawn.' },
        { text: 'A pair of rooks.', why: 'The rooks are what attack the pawn. Each pair that comes off makes the defence easier.' },
      ],
      hints: ['Which black piece could still give the pawn on d5 some life?'],
    },
    {
      kind: 'sequence', title: 'Everything aimed at d5',
      beats: [b('The next six moves.')],
      moves: [
        { san: 'Ne5', ann: ['G:f3>e5'] },
        { san: 'Nxe5' },
        { san: 'Qxe5', text: 'The knights are gone, and f3 is free for the bishop.' },
        { san: 'Qc5' },
        { san: 'Bf3', text: 'Another attacker.', ann: ['G:f3>d5'] },
        { san: 'b6' },
        { san: 'Qb2' },
        { san: 'Re8' },
        { san: 'Qe5', text: 'The queen comes back to its best square.' },
        { san: 'Red8' },
        { san: 'Rd4', text: 'The rook steps up. On the fourth rank it still attacks d5, and it can move sideways.', ann: ['G:d2>d4'] },
        { san: 'a5' },
      ],
    },
    {
      kind: 'squares', title: 'Count the defenders',
      prompt: 'White attacks the pawn on d5 with a bishop, a queen and two rooks. Tap every black piece that defends it.',
      what: 'pieces', answer: ['e6', 'd7', 'd8', 'c5'],
      right: 'Bishop, queen and two rooks. Four attackers, four defenders, and the pawn holds. Every black piece except the king is tied to one square.',
      wrongText: 'Look along the d-file, the fifth rank and the diagonal to d5. The rook on d8 counts: it defends through the rook in front of it.',
      revealAnn: ['B:e6>d5', 'B:d7>d5', 'B:d8>d7', 'B:c5>d5', 'R:d5'],
      hints: ['There are four.', 'Two of them are on the d-file, one behind the other.', 'The bishop on e6, the queen on c5 and both rooks.'],
    },
    {
      kind: 'choice', title: 'A fifth attacker?',
      prompt: 'Four against four. White can add a fifth attacker with e4. Does that win the pawn?',
      options: [
        { text: 'No. Black takes on e4, the queens and rooks come off, and the game is level.', correct: true, why: 'After e4 Black takes, the queens come off on c5 and all four rooks on d7, and White takes the pawn back on e4. What is left is a bishop each and level pawns, and the engine has it level. The direct attack has reached its limit, which is the moment the principle of two weaknesses is for.' },
        { text: 'Yes. The pawn on d5 is pinned on the d-file and falls.', why: 'The pin does not win anything. After e4 Black takes, the queens and all the rooks are exchanged, and a level bishop ending is left. The engine has it level.' },
        { text: 'It does not matter, White is winning anyway.', why: 'He is not. The engine has him about two thirds of a pawn better here, and it had him half a pawn better six moves ago. One defended weakness does not lose a game.' },
      ],
      hints: ['Follow the exchanges on c5 and d7 to the end. What is left on the board?'],
    },
    {
      kind: 'move', title: 'The second front',
      prompt: 'All four black pieces are tied to d5 and cannot leave. Black’s king has three pawns in front of it, and one of them has moved. Open a second front.',
      accept: [
        { san: 'g4', text: 'The pawn is going to g5, where it meets the pawn on h6 and opens a file towards the king. White’s own king is opened too, and it does not matter, because every black piece is busy on the d-file. The engine has this level with its first choice.', grade: 'best' },
        { san: 'h4', text: 'The engine’s first choice by a hair, with the same idea: a pawn advances on the kingside while Black’s pieces are tied to d5. Botvinnik used the g-pawn, which reaches the pawn on h6 a move sooner.', grade: 'good' },
      ],
      wrong: [
        { san: 'e4', text: 'This is the fifth attacker again. Black takes, the queens and rooks are exchanged, and the engine has the bishop ending level.', tag: 'wrong-exchange', line: 'e4 dxe4 Qxc5 bxc5 Rxd7 Rxd7 Rxd7 Bxd7 Bxe4' },
      ],
      otherwise: 'That keeps the pressure on d5 and changes nothing. Black is holding there. Where on the board does he have no pieces?',
      hints: ['Black’s pieces are all on the queenside and the d-file. Where is his king?', 'A pawn that has moved in front of a king is something for another pawn to attack.', 'g4.'],
      reply: { move: 'Qc6', beats: [b('The queen stays next to the pawn.')] },
      check: 'top',
    },
    {
      kind: 'sequence', title: 'The file opens',
      beats: [b('The next five moves.')],
      moves: [
        { san: 'g5', ann: ['G:g4>g5', 'R:h6'] },
        { san: 'hxg5' },
        { san: 'Qxg5', text: 'The g-file is open and the queen is on it. The threat is to bring a rook across to h4 or g4.', ann: ['G:d4>h4'] },
        { san: 'f6', text: 'Black drives the queen off. Each pawn move in front of the king leaves a new square behind it: now g6.', ann: ['Y:g6'] },
        { san: 'Qg6' },
        { san: 'Bf7' },
        { san: 'Qg3' },
        { san: 'f5', text: 'And another: now e5.', ann: ['Y:e5'] },
        { san: 'Qg5' },
        { san: 'Qe6' },
      ],
    },
    {
      kind: 'explain', title: 'Two weaknesses',
      beats: [
        b('Black now has two things to guard: the pawn on d5 and his king. The same four pieces have to do both.', 'R:d5', 'R:g8'),
        b('The bishop has left e6 for f7 to cover the king, and the queen has had to take its place next to the pawn.', 'B:f7', 'B:e6'),
        b('The engine’s count has hardly moved: it has White nine tenths of a pawn better. The second front has not won anything. What it has done is give Black two jobs, so that every move from here is a choice between them.'),
        b('White’s next two moves are quiet. His own king is on the open file, and a rook belongs there.'),
      ],
    },
    {
      kind: 'sequence', title: 'King aside, rook across',
      beats: [b('Two moves each.')],
      moves: [
        { san: 'Kh1', text: 'The king leaves the g-file to its rook.', ann: ['G:g1>h1'] },
        { san: 'Qe5' },
        { san: 'Rg1', text: 'Now queen and rook are both on the g-file, and the pawn on g7 is pinned against the king.', ann: ['G:g1>g7', 'R:g7'] },
        { san: 'Rf8' },
      ],
    },
    {
      kind: 'move', title: 'Use the pin',
      prompt: 'The pawn on g7 is pinned by the rook on g1. Find a queen move that uses it.',
      accept: [
        { san: 'Qh6', text: 'The queen cannot be taken, because the pawn is pinned. From h6 it threatens to bring the rook from d4 to h4. This is level with the engine’s first choice.', grade: 'best' },
        { san: 'Rf4', text: 'The engine rates this the same as the game move: the rook leaves d5 alone and attacks f5 instead, with the bishop coming to g4. Botvinnik moved the queen first.', grade: 'good' },
      ],
      otherwise: 'White keeps his advantage after most moves here. There is a square next to Black’s king where the queen looks as if it can be taken, and cannot.',
      hints: ['Which black pawn cannot move, and why?', 'Which square does that pawn appear to guard?', 'Qh6.'],
      reply: { move: 'Rb8', beats: [b('This is the move the engine marks as the losing one. It wanted the bishop back on e8 to cover g6 and h5, with White a pawn and a third better. After the rook move its count is over two pawns. Black had defended well on two fronts for eight moves, and the ninth was wrong.')] },
      check: 'top',
    },
    {
      kind: 'sequence', title: 'The rook that attacked d5',
      beats: [b('Watch the rook on d4.')],
      moves: [
        { san: 'Rh4', text: 'It has attacked the pawn on d5 for ten moves. Now it attacks the king, without leaving the fourth rank.', ann: ['G:d4>h4'] },
        { san: 'Kf8' },
        { san: 'Qh8+' },
        { san: 'Bg8' },
        { san: 'Rf4', text: 'And back to the f-file, to attack f5.', ann: ['G:h4>f4', 'R:f5'] },
        { san: 'Rbb7' },
        { san: 'Rg5', ann: ['G:g1>g5', 'R:f5'] },
        { san: 'Rf7' },
        { san: 'Qh5' },
        { san: 'Qa1+' },
        { san: 'Kg2' },
        { san: 'g6', text: 'Black blocks the g-file with his last pawn there.' },
      ],
    },
    {
      kind: 'move', title: 'Take it',
      prompt: 'The pawn on g6 is attacked by queen and rook. Which piece takes?',
      accept: [{ san: 'Qxg6', text: 'The queen, so that the rooks stay on to take on f5. The engine has White eight pawns ahead, and nearly three more than after taking with the rook.', grade: 'best' }],
      wrong: [
        { san: 'Rxg6', text: 'This wins too, but Black’s queen gets back to e5 and the game goes on. The engine has it nearly three pawns worse than taking with the queen.', tag: 'conversion', line: 'Rxg6 Qe5', soft: true },
      ],
      otherwise: 'The pawn on g6 is the last cover Black’s king has. Take it with the piece that keeps the most pieces attacking.',
      hints: ['Two pieces can take.', 'If the queen takes, which white pieces are still aimed at f5?', 'Qxg6.'],
      reply: { move: 'Bh7', beats: [b('The bishop attacks the queen.')] },
      check: 'top',
    },
    {
      kind: 'sequence', title: 'The end',
      beats: [b('Two checks.')],
      moves: [
        { san: 'Qd6+' },
        { san: 'Rbe7' },
        { san: 'Qd8+', text: 'Black resigned. His king is in the open, the pawn on f5 cannot be held, and the engine has White about eight pawns ahead.' },
      ],
    },
    {
      kind: 'explain', title: 'The pawn that was never taken',
      fen: before(43, 'b'),
      beats: [
        b('Look at d5 in the final position. The isolated pawn is still there. White attacked it for twenty moves and never took it.', 'Y:d5'),
        b('It did its work as a target all the same. Because of it, Black’s queen, rooks and bishop were on the d-file and the queenside when the g-pawn advanced.'),
        b('Now follow the white rook that stood on d4. It attacked d5 from move 24. On move 34 it went to h4, on move 36 to f4. It changed targets twice without changing rank. Black’s rooks, behind their pawn on d7 and d8, had no such road.', 'G:d4>h4', 'G:h4>f4'),
        b('That is the working part of the principle. Two weaknesses are not twice as bad as one because there are two of them. They are bad because the attacker can switch between them faster than the defender can.'),
        b('And remember the engine’s count. From move 19 until Black’s 32nd move it never had White as much as a pawn ahead. The position was not won by force. It was made so hard to defend that a strong player went wrong in the end.'),
      ],
    },
    {
      kind: 'reason', title: 'In your own words',
      fen: before(25, 'w'),
      prompt: 'This is the position before White’s 25th move. Explain why Botvinnik advanced his g-pawn here instead of attacking d5 again, and why it was safe to open his own king.',
      ideas: [
        { label: 'd5 is attacked four times and defended four times', keywords: ['four', 'defended', 'holds', 'enough defenders', 'cannot win the pawn'] },
        { label: 'e4 only leads to exchanges and a level game', keywords: ['e4', 'exchange', 'level', 'equal', 'trade'] },
        { label: 'Black’s pieces are tied to the pawn', keywords: ['tied', 'busy', 'cannot leave', 'stuck', 'all his pieces'] },
        { label: 'The g-pawn opens a file against the king, using the pawn on h6', keywords: ['g5', 'h6', 'g-file', 'open', 'king', 'hook'] },
        { label: 'White’s king is safe because Black has no pieces free to attack it', keywords: ['safe', 'no pieces', 'cannot attack', 'free', 'counterattack'] },
      ],
      model: 'The pawn on d5 was attacked four times and defended four times, and adding the e-pawn only led to exchanges and a level game. So the first weakness could not be won directly. But every black piece was tied to it. Botvinnik advanced the g-pawn to g5 to meet the pawn on h6 and open the g-file, which gave Black’s king a second weakness to look after. Opening his own king was safe because Black had no piece free to attack it.',
    },
    {
      kind: 'review', title: 'What to keep',
      principle: 'When one weakness is fully defended, the defenders are tied to it. Make a second weakness where they are not, and switch between the two faster than they can.',
      points: [
        'First exchange the pieces that give the weak pawn its compensation.',
        'Count attackers and defenders. If the numbers are equal, check the direct break once, and if it only exchanges pieces, stop attacking.',
        'The second weakness is usually made with a pawn: advance it against a pawn that has already moved.',
        'Keep a piece on a rank or file that serves both targets.',
        'You do not need to win the first weakness. It has done its work when the defenders cannot leave it.',
      ],
      exceptions: [
        'Opening your own king is safe only while the opponent’s pieces are tied down. If one of them can get free, count again before pushing the pawns.',
        'By the engine’s count Black could still hold at move 33. The principle makes a position difficult. It does not always make it lost.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'If a pawn is weak, keep attacking it until it falls.', reality: 'The pawn on d5 was attacked by four pieces for twenty moves and was still on the board at the end. The fifth attacker led only to exchanges and a level game.' },
    { myth: 'Pushing the pawns in front of your own king is too risky in a quiet position.', reality: '25.g4 was level with the engine’s first choice. Black’s pieces were all tied to d5, so nothing could attack the white king.' },
    { myth: 'A position that is only slightly better cannot be won against good defence.', reality: 'The engine had White under a pawn ahead until move 32. The second front did not change the count. It doubled the number of things Black had to get right each move.' },
  ],
  takeaways: [
    'Exchange the weak pawn’s compensation.',
    'Four against four: stop attacking.',
    'Make the second weakness with a pawn.',
    'One piece for both targets.',
    'The first weakness need not fall.',
  ],
  practice: { themes: ['master-second-front'], count: 6, note: 'Positions from four published games in which one weakness was not enough: this one, Fischer against Petrosian (1971, game 7), Flohr against Botvinnik (1933, game 6) and Rubinstein against Lasker (1909). In each position the engine rates the move played as its best or as good as its best, and at most three moves are that good. The positions are not explained by hand: after your answer you see the engine’s line and its best other move.' },
  related: ['b3-m2-two-weaknesses', 'b3-m2-iqp', 'b5-m1-stages'],
});

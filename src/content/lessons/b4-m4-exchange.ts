import { b, defineLesson } from './_dsl';

// Reshevsky–Petrosian, Candidates Tournament, Zurich 1953, up to White's 25th move
const RP = '1.d4 Nf6 2.c4 e6 3.Nc3 Bb4 4.e3 O-O 5.Bd3 d5 6.Nf3 c5 7.O-O Nc6 8.a3 Bxc3 9.bxc3 b6 10.cxd5 exd5 11.Bb2 c4 12.Bc2 Bg4 13.Qe1 Ne4 14.Nd2 Nxd2 15.Qxd2 Bh5 16.f3 Bg6 17.e4 Qd7 18.Rae1 dxe4 19.fxe4 Rfe8 20.Qf4 b5 21.Bd1 Re7 22.Bg4 Qe8 23.e5 a5 24.Re3 Rd8 25.Rfe1';

export default defineLesson({
  id: 'b4-m4-exchange', band: 4, module: 'b4-m4', order: 2,
  title: 'Exchange sacrifices',
  summary: 'A rook is worth five and a bishop or knight three, on the assumption that the rook has open files. Where it has none, a smaller piece on a square nobody can challenge may do more. This lesson follows the most famous positional exchange sacrifice, Petrosian’s rook to e6 against Reshevsky in 1953, with the engine’s verdict at each step, and then puts the same questions to three exchange sacrifices from engine games: two that work, for different reasons, and one that does not.',
  objectives: [
    'Say what a rook needs in order to be worth five points, and see when it does not have it',
    'Ask three questions before giving the exchange: where would the rooks work, does my piece get a square for good, and what else do I get',
    'Leave a rook where it can be taken when the square it clears is worth more',
    'Give the exchange back when keeping it costs more than it is worth',
    'Tell a positional exchange sacrifice from a rook given for nothing',
  ],
  concepts: ['sacrifice.exchange', 'sacrifice.judgement', 'evaluation.compensation'],
  prerequisites: ['b4-m4-pawn'],
  minutes: 40, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'The exchange', orient: 'b',
      fen: RP,
      beats: [
        b('“The exchange” is a rook for a bishop or a knight. By the usual count that is five points for three, so giving the exchange costs two points, about two pawns.'),
        b('The count assumes something: that the rook has open files to work on. On an open board a rook is much the strongest of the three. Behind pawns, with no file to use, it is the clumsiest.'),
        b('A positional exchange sacrifice gives the rook and asks for nothing back at once: no mate, no material won by force. What it buys is a square, a blockade, a better minor piece.'),
        b('Tigran Petrosian, World Champion from 1963 to 1969, was known for it. This position is his most famous example: Reshevsky against Petrosian, Candidates Tournament, Zurich 1953. Black is to play his 25th move.'),
      ],
    },
    {
      kind: 'explain', title: 'Black is in trouble', orient: 'b',
      beats: [
        b('Material is level. White’s centre pawns on d4 and e5 are ready to go forward. The e-pawn’s advance opens lines for both bishops and for the rooks behind it, and the d-pawn’s advance would hit the knight.', 'R:e5>e6', 'R:d4>d5'),
        b('Black’s knight on c6 attacks two pawns that are well defended, and does nothing else. It has one good square on the board: d5, in front of the d-pawn. No white pawn can attack it there, because White’s c-pawn is stuck on c3 behind the black pawn on c4.', 'G:d5', 'Y:c3', 'Y:c4'),
        b('The road to d5 goes through e7, and Black’s own rook stands on e7.', 'G:c6>e7', 'G:e7>d5', 'R:e7'),
        b('The engine tried the natural moves here, a pawn move on either wing or a retreat of the knight, and after each of them it has White between two and a half and four pawns ahead. Black needs something that is not ordinary.'),
      ],
    },
    {
      kind: 'move', title: 'Petrosian’s rook', orient: 'b',
      prompt: 'You are Black. The knight needs e7, and the pawn on e5 must not be allowed to advance. One move does both, at a price. Find it.',
      accept: [
        { san: 'Re6', text: 'The rook steps in front of the pawn, onto a square where the bishop on g4 can take it. That is the point: e7 is free for the knight, the e-pawn is blocked, and if the bishop takes, the f-pawn takes back and guards d5. The engine agrees that this is the best move on the board. It does not think Black has equalised: it has White about a pawn better if he takes the rook at once. Every other move is worse.', grade: 'best' },
        { san: 'Ra7', text: 'This frees e7 for the knight as well, and keeps the rook. The engine rates it about half a pawn worse than Petrosian’s move: nothing blocks the e-pawn, and it advances at once.', grade: 'good' },
      ],
      wrong: [
        { san: 'h6', text: 'A useful-looking move that does nothing about the centre. White’s bishop drops back to f3 with an attack on the knight, the d-pawn is ready to advance, and the engine has White nearly three pawns ahead.', tag: 'missed-threat', line: 'h6 Bf3 Nb8 d5' },
        { san: 'b4', text: 'Counterplay on the queenside, but the centre is faster. The engine has White four pawns ahead: the bishop attacks the knight from f3 and the d-pawn rolls.', tag: 'premature-attack', line: 'b4 Bf3 Ra7 d5' },
        { san: 'Nb8', text: 'The knight looks for another road, and the e-pawn goes through at once: when it is taken, the bishop takes on e6 with check.', tag: 'passive-play', line: 'Nb8 e6 fxe6 Bxe6+' },
      ],
      otherwise: 'That leaves the knight without a square and the e-pawn free to advance. The engine’s move puts a rook where it can be taken.',
      hints: ['Which square does the knight on c6 need, and what is standing on it?', 'The rook can leave e7 and block the e-pawn with the same move. Do not be put off by what attacks the square.', 'Re6.'],
      reply: { move: 'a4', beats: [b('Reshevsky does not take. The rook is not going anywhere, and he attacks Black’s queenside pawns first. The engine would have taken at once, and after this move it has White only slightly better.', 'Y:a4>b5')] },
      check: 'top',
      ex: {
        quick: 'Re6 frees e7 for the knight and blocks the e-pawn. The rook may be taken; the knight on d5 will be worth it.',
        purpose: 'To get the knight to d5 and stop the pawn on e5, with one move.',
        strategic: 'If the bishop takes on e6, White has given his light-squared bishop, the one piece that could have fought for d5 and the light squares.',
        opponent: 'White wanted to advance the e-pawn or the d-pawn and open the position for his bishops and rooks.',
        pattern: 'A piece in the way of another piece, and a pawn that must be blocked: look at the square in front of the pawn, whatever attacks it.',
        thinking: 'Ask what each of your pieces would do if it could go anywhere. When the answer for one of them is clear, ask what it would cost to get it there.',
        exceptions: 'The engine’s number says Black is still worse by about a pawn if White takes at once. The sacrifice was the best defence, not a way to win.',
      },
    },
    {
      kind: 'move', title: 'Leave it there', orient: 'b',
      prompt: 'The rook on e6 can still be taken, and now the pawn on b5 is attacked as well. What does Black play?',
      accept: [{ san: 'Ne7', text: 'The move the sacrifice was made for. Black leaves the rook where it is and the pawn to look after itself: the knight is on its way to d5. The engine has White slightly better here, and every other move at least half a pawn worse.', grade: 'best' }],
      wrong: [
        { san: 'Re7', text: 'The rook goes back, the knight has no square again, and now the pawn takes on b5 with an attack on it. The engine has White five pawns ahead.', tag: 'passive-play', line: 'Re7 axb5' },
        { san: 'b4', text: 'This keeps the pawn out of reach and lets the d-pawn advance with an attack on the knight and the rook together. The position opens for White’s bishops before the knight has reached d5.', tag: 'premature-attack', line: 'b4 d5 Rxd5 Bxe6 fxe6 Qxc4' },
        { san: 'bxa4', text: 'A pawn is won, and the square a3 is opened for the bishop on b2, the one white piece that had nothing to do. White takes the rook and the bishop comes out.', tag: 'positional-evaluation', line: 'bxa4 Bxe6 fxe6 Ba3' },
      ],
      otherwise: 'The rook went to e6 so that the knight could use e7. Use it.',
      hints: ['Why did the rook leave e7?', 'A pawn on b5 matters less than a knight on d5.', 'Ne7.'],
      reply: { move: 'Bxe6', beats: [b('Now Reshevsky takes the rook.')] },
      check: 'top',
    },
    {
      kind: 'sequence', title: 'The knight arrives', orient: 'b',
      moves: [
        { san: 'fxe6', text: 'The pawn takes back. It guards d5, and it blocks the e-pawn as the rook did.', ann: ['G:e6>d5'] },
        { san: 'Qf1', text: 'White takes the f-file, the one open file on the board.' },
        { san: 'Nd5', text: 'The knight is on d5. It attacks the rook on e3 and the pawn on c3, and no pawn can drive it away.', ann: ['G:d5', 'G:d5>e3', 'G:d5>c3'] },
      ],
    },
    {
      kind: 'choice', title: 'What the engine says',
      prompt: 'White has a rook for a knight, and each side has six pawns. What is the engine’s verdict on this position?',
      options: [
        { text: 'White is about two pawns better: that is what the exchange is worth.', why: 'That is the count. The engine does not agree with the count here.' },
        { text: 'The position is level.', correct: true, why: 'The engine’s score is zero. The knight on d5 cannot be driven away. White’s light-squared bishop, the piece that could have fought for the light squares, is the piece he gave for the rook. His other bishop is shut behind its own pawns on c3 and d4. And his rooks have one open file with nothing on it to attack.' },
        { text: 'Black is winning.', why: 'Not that either. Black has full value for the exchange and no more: the engine has the game level.' },
      ],
      hints: ['Look at what each white piece can attack.', 'Which bishop did White give for the rook, and which one has he kept?'],
    },
    {
      kind: 'sequence', title: 'The second light square', orient: 'b',
      moves: [
        { san: 'Rf3' },
        { san: 'Bd3', text: 'The bishop comes to d3 with an attack on the queen. The square is defended by the pawn on c4, and White has no bishop left that could challenge it.', ann: ['G:d3', 'R:d3>f1', 'G:c4>d3'] },
      ],
    },
    {
      kind: 'move', title: 'The other side of the board', orient: 'w',
      prompt: 'Now take White’s side. The bishop on d3 attacks your queen, and behind it Black is ready to advance his b-pawn. The engine sees one move that keeps the game level. Find it.',
      accept: [{ san: 'Rxd3', text: 'White gives the exchange back. The rook was doing little on the f-file and the bishop on d3 was doing a great deal, so the trade is a good one for White whatever the count says. The pawn takes the rook, the queen takes the pawn, and the engine has the game level.', grade: 'best' }],
      wrong: [
        { san: 'Qf2', text: 'The queen steps aside and White keeps the exchange. Black’s b-pawn advances, the queenside opens for his pieces, and the engine has Black more than a pawn ahead. White is the one with the extra rook.', tag: 'positional-evaluation', line: 'Qf2 b4' },
        { san: 'Qxd3', text: 'The pawn takes the queen. A rook, or a queen, for a bishop is only a good trade when it is a rook.', tag: 'wrong-exchange', line: 'Qxd3 cxd3 Rxd3' },
        { san: 'Re2', text: 'The rook blocks, and Black can take it whenever he likes and have his exchange back with the better position. First he takes a pawn.', tag: 'passive-play', line: 'Re2 bxa4' },
      ],
      otherwise: 'The engine’s move does not save the queen by moving her. It removes the bishop.',
      hints: ['Which black piece is doing the most?', 'What is your rook on f3 doing, compared with it?', 'Rxd3.'],
      check: 'unique',
      ex: {
        quick: 'Rxd3 gives the exchange back for the bishop that was running the light squares.',
        purpose: 'To get rid of Black’s best piece before the b-pawn opens the queenside.',
        opponent: 'Black wanted the bishop on d3 and the knight on d5 to stay for ever, with the b-pawn advancing behind them.',
        pattern: 'When the opponent has sacrificed the exchange for a bind, the simplest answer is often to sacrifice it back.',
        thinking: 'Do not ask what a piece is worth by the count. Ask what it is doing, and what the piece you would take is doing.',
        exceptions: 'Giving material back is right when the bind is real. If the compensation is only temporary, keep the material and wait.',
      },
    },
    {
      kind: 'sequence', title: 'Level', orient: 'w',
      moves: [
        { san: 'cxd3', text: 'The lesson follows the game to this point. The engine’s move for White now is to take the pawn on d3 with the queen, and it calls the position level. The game was drawn in 41 moves.' },
      ],
    },
    {
      kind: 'explain', title: 'Three questions',
      beats: [
        b('Before giving the exchange, ask three questions. The game answers each of them.'),
        b('**Where would the rooks work?** A rook needs an open file and something on it to attack. White had one open file, and nothing on it.'),
        b('**Does my piece get a square for good?** A knight or bishop that a pawn can chase away is worth three points. One that cannot be chased, in the middle of the board, is worth more. The knight on d5 could not be attacked by a pawn, and White had given the bishop that could have challenged it.'),
        b('**What else do I get?** Here: the e-pawn blocked, White’s remaining bishop shut in behind its own pawns, and pawns on the queenside ready to advance.'),
        b('“Nowhere”, “yes” and “something” make the two points a fair price. One answer out of three does not.'),
      ],
    },
    {
      kind: 'move', title: 'A square for good', transfer: true,
      fen: 'r1b2rk1/2q1bpp1/p4n1p/P1p1p3/4P3/2NQB3/1PP1B1PP/R4R1K w - - 0 16',
      prompt: 'From a game the engine played against itself. Material is level. There is a square in Black’s position that no black pawn can ever attack, and one black piece guards it. White has an exchange sacrifice that the engine rates as high as any move on the board. Find it.',
      accept: [{ san: 'Rxf6', text: 'The rook takes the knight that guarded d5. The bishop has to take back, because the pawn’s capture loses to the bishop’s capture on h6. Then the knight comes to d5 with an attack on the queen and on the bishop. No black pawn can attack it there: the c-pawn and the e-pawn have both gone past. Ask the three questions. The rooks: the one open file is the d-file, and the knight on d5 closes it. The square: d5, for good. What else: Black’s bishop on f6 looks at its own pawn on e5, and the pawn on c5 is weak and falls in the engine’s line. The engine has White most of a pawn better.', grade: 'best' }],
      otherwise: 'The engine has good quiet moves here too. The question asks for the exchange sacrifice: a rook takes the piece that guards d5.',
      hints: ['Which square can no black pawn attack?', 'Which black piece guards it?', 'Rxf6.'],
      reply: { move: 'Bxf6', beats: [b('The bishop takes. The knight’s move to d5 comes next, with an attack on the queen.', 'G:c3>d5')] },
      check: 'top',
    },
    {
      kind: 'move', title: 'The exchange for a king', orient: 'b', transfer: true,
      fen: 'r1r3k1/pp2ppbp/3pbnp1/q7/3BP1PP/2N2P2/PPPQ4/1K1R1B1R b - - 0 13',
      prompt: 'From another engine game: a Sicilian with the kings on opposite wings, and level material. Black’s queen and the bishop on e6 both aim at the pawn on a2, and apart from the king the knight on c3 is the only white piece that guards it. Find the exchange sacrifice.',
      accept: [{ san: 'Rxc3', text: 'The rook takes the guard of a2. If the pawn or the bishop takes back, the queen takes on a2 with check and mates on a1 next move, so the white queen has to take. Then the queen takes on a2 with check all the same, protected there by the bishop, checks again on a1, and the white king is driven to d2, into the middle of the board. Black has a pawn for the exchange and a king to play against. This is the other common kind of exchange sacrifice: not for a square, but for the pawn cover of a king. The engine has Black slightly better, and every other move it tried left White better.', grade: 'best' }],
      wrong: [
        { san: 'b5', text: 'A normal attacking move, and too slow here: the knight jumps to d5 and offers the exchange of queens, and with the queens gone White’s king has nothing to fear. The engine has White slightly better.', tag: 'missed-plan', line: 'b5 Nd5 Qxd2 Rxd2' },
      ],
      otherwise: 'Apart from the king, the pawn on a2 has one defender. A rook can take it.',
      hints: ['What defends the pawn on a2?', 'What happens on a2 and a1 when that defender is gone?', 'Rxc3.'],
      reply: { move: 'Qxc3', beats: [b('The queen has to take: after either of the other captures the black queen takes on a2 with check and mates on a1.', 'R:a5>a2')] },
      check: 'top',
    },
    {
      kind: 'choice', title: 'The same sacrifice, another position', orient: 'b',
      fen: '2rqnrk1/3nbpp1/p2pb3/1p4Pp/4Pp2/1NN5/PPPB1Q1P/1K1R1B1R b - - 1 16',
      prompt: 'From a third engine game: the same opening and the same idea. Black is a pawn ahead, and his bishop can take a second pawn on g5. Or his rook can take the knight on c3. Is the exchange sacrifice sound here?',
      options: [
        { text: 'Yes: taking on c3 is the standard sacrifice in this structure.', why: 'It is standard, and here it buys nothing. The bishop on d2 takes back, so no pawn in front of the king is broken, and the black queen is nowhere near a2. Ask the three questions: there is no square, no weakened king, nothing else. After it the engine has White slightly better. After the simple capture on g5 it has Black more than a pawn better.' },
        { text: 'No: nothing is broken and nothing is gained.', correct: true, why: 'The bishop on d2 takes back on c3, so White’s king keeps all its pawns, and the black queen is far from a2. Black gets no square and no attack for the rook. The engine has White slightly better after the sacrifice, and Black more than a pawn better after the plain capture on g5. A sacrifice that is usual in an opening still has to be checked on the board in front of you.' },
      ],
      hints: ['What takes back on c3?', 'Compare with the last position: where is the black queen, and what guards the white king?'],
    },
    {
      kind: 'reason', title: 'In your own words',
      fen: `${RP} Re6 26.a4 Ne7 27.Bxe6 fxe6 28.Qf1 Nd5`, orient: 'b',
      prompt: 'This is the position after Black’s 28th move. Black is the exchange down and the engine calls the game level. Explain what Black has for the rook.',
      ideas: [
        { label: 'The knight on d5 cannot be driven away', keywords: ['d5', 'knight', 'outpost', 'driven', 'attack it', 'chase'] },
        { label: 'White gave his light-squared bishop', keywords: ['light', 'bishop he gave', 'light-squared', 'white squares', 'd3'] },
        { label: 'White’s other bishop is shut in', keywords: ['b2', 'bad bishop', 'shut', 'blocked', 'behind', 'own pawns'] },
        { label: 'The rooks have nothing to attack', keywords: ['file', 'rook', 'nothing to attack', 'open'] },
        { label: 'The centre pawns are blocked; the queenside pawns can advance', keywords: ['block', 'e5', 'e-pawn', 'queenside', 'b4', 'b-pawn'] },
      ],
      model: 'Black has a knight on d5 that no pawn can attack, because the c-pawn is fixed on c3. White gave his light-squared bishop for the rook, so nothing of his can fight for d5 or d3, and his other bishop stands behind its own pawns on c3 and d4. The e-pawn that threatened to advance is blocked by the pawn on e6. White’s rooks have one open file and nothing on it to attack, while Black can advance on the queenside. The rook White won has less to do than the knight Black kept.',
    },
    {
      kind: 'review', title: 'What to keep',
      principle: 'A rook is worth five on open files. Before giving it for a bishop or knight, ask where the rooks would work, whether your piece gets a square for good, and what else you get.',
      points: [
        'The exchange is two points by the count. The count assumes open files.',
        'A knight or bishop that no pawn can attack, near the middle, is worth more than three.',
        'Notice which piece the opponent has to give for the rook. If it is the one that guards the squares you want, that is part of the payment.',
        'Having put the rook where it can be taken, leave it there and carry on with the plan.',
        'Facing an exchange sacrifice, look at giving the exchange back for the piece that holds the bind.',
      ],
      exceptions: [
        'The engine did not think Petrosian had equalised by the sacrifice alone: it has White about a pawn better if he takes the rook at once. The sacrifice was the best move in a difficult position, and it became fully sound when White delayed.',
        'In an open position, with files for the rooks, the same sacrifice usually just loses two points.',
        'A square “for good” depends on the pawns. If the pawn that could attack it is only blocked, see whether the block can be removed.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'An exchange sacrifice is an attacking move.', reality: 'The positional kind wants no attack. Petrosian’s was a defensive move: it stopped two pawns and found a square for a knight.' },
    { myth: 'A rook is always worth more than a knight.', reality: 'It is worth more where it has files. After the sacrifice the engine valued the knight on d5 and the rook that took its partner the same.' },
    { myth: 'If you are given the exchange, keep it.', reality: 'Reshevsky’s best move, and the only one that kept the game level, was to give it back.' },
  ],
  takeaways: [
    'Rooks need files.',
    'A square no pawn can attack is worth points.',
    'Count what the opponent gives for the rook.',
    'Leave the rook there and go on with the plan.',
    'Given the exchange? Consider giving it back.',
  ],
  practice: { themes: ['psac-exchange'], count: 8 },
  related: ['b4-m1-compensation', 'b4-m4-restricted'],
});

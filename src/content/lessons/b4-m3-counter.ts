import { b, defineLesson } from './_dsl';

export default defineLesson({
  id: 'b4-m3-counter', band: 4, module: 'b4-m3', order: 3,
  title: 'Counter-combinations: the hole in the script',
  summary: 'A combination is a script: I play this, he must play that. The weak point is the word "must". When the opponent starts a forcing line, do not follow it move by move. Look for the reply his script left out: a check, a different capture, an attack on the piece everything depends on. Then turn the same question on your own combinations.',
  objectives: [
    'Read the opponent’s forcing move as a script, and say what reply it expects',
    'Ask what his last move changed: which line it stepped onto, and which square it stopped guarding',
    'Look at every capture, not only the one he expects, and at which piece makes it',
    'Find the piece his idea depends on, and attack it',
    'Before your own combination, look for the one reply you would not want to see',
  ],
  concepts: ['calc.counter-combination', 'calc.one-more', 'calc.defence'],
  prerequisites: ['b4-m3-between'],
  minutes: 40, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'A script',
      fen: '2r1k2r/pp3ppp/1q1B1n2/n2B4/4P1b1/8/PP3PPP/R2RQ1K1 b k - 0 17',
      beats: [
        b('From a game the engine played against itself. Black is to move. He is a piece ahead for a pawn, and White’s bishop has just taken on d6.'),
        b('Black has three captures. His queen can take the bishop on d6. His knight can take the bishop on d5. His bishop can take the rook on d1.', 'R:b6>d6', 'R:f6>d5', 'R:g4>d1'),
        b('He chose the queen, and you can hear the reasoning. "I take a bishop for nothing. Then the other bishop is attacked twice, and the rook behind it is attacked by my bishop. He cannot hold everything." That is a script: a line in which the opponent’s moves have been written for him.'),
        b('A script is tested by the side it was written against. Watch the capture, then take White’s seat.'),
      ],
    },
    {
      kind: 'sequence', title: 'The queen takes',
      moves: [
        { san: 'Qxd6', text: 'The queen takes the bishop. She now stands on the d-file. So does White’s rook, with one white piece between them.', ann: ['Y:d6', 'Y:d1', 'B:d1>d6'] },
      ],
    },
    {
      kind: 'move', title: 'The reply that was not in the script',
      prompt: 'You are White, two pieces down for the moment, with a bishop and a rook attacked. Black’s script has you defending. Before you defend anything, ask what his last move changed.',
      accept: [{ san: 'Bxf7+', text: 'The bishop leaves the d-file with check. The king has to deal with the bishop, and the rook takes the queen. Black’s queen stepped onto a file with a rook on it, and the only thing in between was a piece that could move away with check.', grade: 'best' }],
      wrong: [
        { san: 'Qxa5', text: 'A knight for nothing, and it follows the script: the bishop takes the rook on d1, and Black is far ahead.', tag: 'missed-threat', line: 'Qxa5 Bxd1' },
        { san: 'f3', text: 'This blocks the bishop’s attack on the rook, and it gives Black the move he needed: the queen steps off the d-file with check, the bishop drops back to e6, and he keeps his extra pieces.', tag: 'passive-play', line: 'f3 Qb6+ Kh1 Be6' },
        { san: 'Bc6+', text: 'The right idea on the wrong square. The discovered attack is there, but the queen simply takes the bishop on c6 and is out of danger.', tag: 'calculation', line: 'Bc6+ Qxc6' },
      ],
      otherwise: 'That defends one thing and leaves the rest. Look at the d-file from d1 to d6. What stands between your rook and his queen, and can it move with check?',
      hints: ['His queen and your rook are on the same file.', 'A discovered attack: the bishop moves and the rook attacks the queen.', 'Bxf7+.'],
      reply: { move: 'Kxf7', beats: [b('The king takes the bishop. Any other move loses the queen just the same.')] },
      check: 'unique',
      ex: {
        quick: 'Bxf7+ uncovers the rook’s attack on the queen, with check.',
        purpose: 'To punish a capture that put the queen on a line with a rook.',
        opponent: 'Black expected White to save the bishop on d5 or the rook on d1, and to lose the other.',
        pattern: 'A discovered attack with check. The piece in between moves with a check, and the piece behind it wins the queen.',
        thinking: 'After any capture, look at where the capturing piece now stands, not only at what it took. Which lines is it on? What is on the other end of them?',
        exceptions: 'If the piece in between has no check and no strong threat, the queen simply steps off the line. The discovery needs a forcing move in front of it.',
      },
    },
    {
      kind: 'sequence', title: 'What the script cost',
      moves: [
        { san: 'Rxd6', text: 'The rook takes the queen, and the queen on e1 now attacks the knight on a5 as well. The engine rates White more than four pawns ahead.', ann: ['R:e1>a5'] },
      ],
    },
    {
      kind: 'explain', title: 'Where the holes are',
      fen: '2r1k2r/pp3ppp/1q1B1n2/n2B4/4P1b1/8/PP3PPP/R2RQ1K1 b k - 0 17',
      beats: [
        b('Go back to the position before the capture. The engine’s choice was the third capture, the bishop taking the rook on d1. It wins the exchange, keeps the extra piece, and puts nothing on a dangerous line. The engine rates Black nearly four pawns ahead after it.', 'G:g4>d1'),
        b('So the queen’s capture was not only refuted. It was one of three, and the other two were never properly compared. Scripts fail in a small number of ways, and they are worth knowing by name.'),
        b('**The piece that moved stands badly.** It has stepped onto a line with a rook, bishop or queen, or onto a square where a knight can fork it. Look at where it landed.'),
        b('**The piece that moved left a job.** It was guarding a square or blocking a line. Look at where it came from.'),
        b('**The script assumes one recapture.** There may be another capture, or the same capture with a different piece.'),
        b('**Everything depends on one piece.** If one of his pieces is holding the whole idea together, attack that piece.'),
      ],
    },
    {
      kind: 'move', title: 'Which piece takes?',
      fen: '3b4/p2r1p1k/2p5/4Np2/1PP1b2P/2p3P1/5P1K/3R4 w - - 0 44',
      prompt: 'From a game the engine played against itself. Black’s pawn has just taken a bishop on c3, leaving his rook on d7 to be taken. That was deliberate. His script reads: the rook takes the rook, the pawn goes to c2, and it cannot be stopped. Find the hole.',
      accept: [{ san: 'Nxd7', text: 'The knight takes, and the rook stays on the first rank. If the pawn goes to c2, the rook steps in front of it on c1. White has a rook and a knight against two bishops, and the engine rates him more than two pawns ahead.', grade: 'best' }],
      wrong: [
        { san: 'Rxd7', text: 'The script. The pawn goes to c2, the rook cannot get back to the first rank in time, and Black makes a queen. The engine puts Black nearly six pawns ahead.', tag: 'calculation', line: 'Rxd7 c2 Nxf7 c1=Q' },
      ],
      otherwise: 'That leaves a whole rook on d7 untaken. Black offered it for a reason. If you take it with the rook, what does the pawn on c3 do, and which of your pieces could have stopped it?',
      hints: ['Black wants your rook to leave the first rank.', 'Two of your pieces can take on d7.', 'Nxd7.'],
      reply: { move: 'c2', beats: [b('The pawn advances anyway.')] },
      check: 'unique',
    },
    {
      kind: 'sequence', title: 'Stopped',
      moves: [
        { san: 'Rc1', text: 'The rook stops the pawn. Black sacrificed a rook to make a queen, and has neither.', ann: ['G:d1>c1', 'Y:c2'] },
      ],
    },
    {
      kind: 'move', title: 'Everything depends on one piece',
      fen: 'r4rk1/pp1b2p1/1b2p2B/4qpQ1/3N4/2Pp3P/PP3PPN/R6K w - - 0 23',
      prompt: 'From a game the engine played against itself. You threatened mate on g7. Black’s queen has just taken a pawn on e5: from there she guards g7, and she attacks your knight on d4 a second time. His script says the attack is over and a piece is lost. Which black piece does that script depend on? Attack it.',
      accept: [{ san: 'Ng4', text: 'The knight attacks the queen, and she has nowhere to go: she is the only guard of g7, so any retreat off the long diagonal allows mate. And the knight cannot be taken, because the pawn on f5 is the only thing standing between the two queens. If it captures on g4, your queen takes his.', grade: 'best' }],
      wrong: [
        { san: 'Nhf3', text: 'This attacks the queen as well, but she has a good square: on f6 she offers an exchange of queens, the mate is gone, and Black stays ahead in material with a strong pawn on d3. The engine puts Black nearly four pawns ahead.', tag: 'calculation', line: 'Nhf3 Qf6 Qxf6 gxf6' },
        { san: 'Qxg7+', text: 'The queen takes the queen. The mate needed g7 unguarded.', tag: 'calculation', line: 'Qxg7+ Qxg7' },
        { san: 'Bxg7', text: 'The bishop takes a pawn and is taken by the queen. When the queens come off you are a piece down.', tag: 'calculation', line: 'Bxg7 Qxg7 Qxg7+ Kxg7' },
      ],
      otherwise: 'That lets the queen stay on e5, where she holds g7 and wins the knight on d4. She is doing two jobs. Find the move that attacks her from a square where it cannot safely be taken.',
      hints: ['If the queen leaves the diagonal from e5 to g7, you mate.', 'What stands between your queen on g5 and his on e5? What happens if it moves?', 'Ng4.'],
      reply: { move: 'Bxd4', beats: [b('Black takes a knight and lets the queen go. It is the best he has.')] },
      check: 'unique',
      ex: {
        quick: 'Ng4 attacks the queen that guards g7; the f-pawn cannot take, because that would uncover her to the queen on g5.',
        purpose: 'To win the queen by attacking the one piece that holds Black’s position together.',
        opponent: 'Black expected to take on d4 next move, a piece ahead with the mate covered.',
        pattern: 'An overloaded queen: she guards a mating square and cannot leave, so anything that attacks her wins her.',
        thinking: 'When the opponent meets your threat with a move that also attacks something, ask what that piece is now responsible for. A piece with two jobs can usually be made to drop one.',
        exceptions: 'If the queen could have taken the knight on g4 herself, or stepped to another square on the diagonal that still covered g7, there would be nothing here.',
      },
    },
    {
      kind: 'sequence', title: 'Queen for two pieces',
      moves: [
        { san: 'Nxe5', text: 'The knight takes the queen.' },
        { san: 'Bxe5', text: 'The bishop takes the knight. White has a queen for a bishop and a knight, and the engine rates him about three pawns ahead. A move ago Black thought he was winning a piece.' },
      ],
    },
    {
      kind: 'calc', title: 'Now your own script', orient: 'b',
      fen: 'r1b3k1/1p3pP1/p1n1p2p/8/2B1Nq2/Q7/PPP3PP/3K3R b - - 0 21',
      prompt: 'From a game the engine played against itself. You are Black, and the knight on e4 is unprotected. Your script: the queen takes it, and the pawn on g7 can be collected afterwards. Picture the capture, then sit in White’s chair and run his checks.',
      line: 'Qxe4',
      question: { type: 'move', prompt: 'The black queen stands on e4. What does White play?', accept: ['Qf8+'], why: 'The queen checks on f8, protected by the pawn on g7. The king cannot take her and has only h7, and then the pawn promotes on g8 with mate.' },
      reveal: [
        b('The queen checks on f8 with the pawn behind her, the king goes to h7, and the pawn queens with mate.', 'R:a3>f8', 'G:g7>f8', 'R:g7>g8'),
        b('Nothing about this needed deep calculation. White had one check that could not be captured, and it led to mate in two. Black’s script did not contain a single white move.'),
        b('The engine’s move was the quiet bishop to d7. It connects the rook on a8 with f8, so that the check there can be taken. After it the game is level, and the knight on e4 is still attacked.'),
      ],
    },
    {
      kind: 'candidates', title: 'Three ways to take on d5',
      fen: 'rnb2rk1/1p3ppp/p3p3/q2n1N2/1bB5/2N1BP2/PPPQ2PP/2KR3R w - - 4 13',
      prompt: 'From a game the engine played against itself. You are White. Your knight on f5 is attacked by the e-pawn, and Black’s knight on d5 is attacked three times. Compare three moves, and for each one ask what Black plays if he does not follow your script.',
      moves: [
        { san: 'Nxd5', verdict: 'mistake', text: 'The script: he takes back with the pawn, my knight checks on e7 and I win material. The hole: the knight on c3 was pinned against the queen by the bishop on b4. It has just moved, and the bishop takes the queen with check.', line: 'Nxd5 Bxd2+ Bxd2 Qc5', ann: ['R:b4>d2', 'Y:c3'] },
        { san: 'Bxd5', verdict: 'best', text: 'The bishop takes instead, and the knight on c3 stays where it is, pinned and doing its job. Black takes the knight on f5 and White keeps a small advantage. It wins less than the script promised, and it is what the position holds.', line: 'Bxd5 exf5 Bd4', ann: ['G:c4>d5'] },
        { san: 'Nh6+', verdict: 'inferior', text: 'A sacrifice to open the king. The pawn takes the knight, and when the smoke clears White has not enough for the piece. The engine rates it about two pawns worse than taking with the bishop.', line: 'Nh6+ gxh6 Bxd5 Bxc3 bxc3 Qxd5' },
      ],
    },
    {
      kind: 'reason', title: 'Finding the hole',
      fen: '3b4/p2r1p1k/2p5/4Np2/1PP1b2P/2p3P1/5P1K/3R4 w - - 0 44',
      prompt: 'This is the position in which Black gave up his rook to make a queen. Explain in your own words how you would look for the hole in an opponent’s combination, using this position as the example.',
      ideas: [
        { label: 'Say what his script expects from you', keywords: ['script', 'expects', 'expected', 'wants', 'assumes', 'idea', 'plan', 'rxd7', 'rook takes'] },
        { label: 'Look at every capture, and at which piece makes it', keywords: ['knight', 'nxd7', 'other piece', 'which piece', 'different', 'every capture', 'both captures', 'another'] },
        { label: 'Name what his idea depends on', keywords: ['first rank', 'back rank', 'pawn', 'c2', 'queen', 'promote', 'promotion', 'depends', 'stop'] },
        { label: 'Check the line to the end before trusting it', keywords: ['check', 'calculate', 'end', 'rc1', 'stops', 'verify', 'count'] },
      ],
      model: 'First I say what he expects: here, that my rook takes on d7, after which his pawn runs to c2 and queens because my rook has left the first rank. Then I look for the move he did not write down. I list every capture, including the same capture with another piece. The knight can take on d7 too, and then the rook stays at home and meets the pawn on c1. I check that line to the end, see that the pawn is stopped, and count: I am the exchange ahead.',
    },
    {
      kind: 'review', title: 'The principle',
      principle: 'A combination is a script, and it fails where the opponent has a move that is not in it. Find that move in his combinations, and look for it in your own before you play them.',
      points: [
        'When the opponent starts a forcing line, say what he expects you to play. Then look at everything else first.',
        'Look at where his piece landed: is it on a line with one of your rooks, bishops or queen?',
        'Look at where it came from: which square or line has it stopped guarding?',
        'List every capture, not only the recapture, and every piece that can make it.',
        'Find the piece his idea rests on. A piece with two jobs can be attacked.',
        'Before your own combination, sit in his chair and run his checks and captures. One reply you did not consider is enough to refute it.',
      ],
      exceptions: [
        'Often the script is simply right, and the expected reply is the best one. Looking for the hole costs a minute and tells you that too.',
        'Sometimes the refutation is only to accept what is offered. If you have looked at his follow-up to the end and found nothing, take the piece. The defence lessons of the third stage cover how to check that.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'When the opponent plays a forcing move, I have to answer the threat he made.', reality: 'You have to answer it only if you have nothing stronger. A check, or an attack on a bigger piece, comes first, and his threat may no longer exist afterwards.' },
    { myth: 'If my combination works against the natural reply, it works.', reality: 'It works when it works against every reply. The engine games searched for this module produced dozens of captures and checks that looked strong and that exactly one reply refuted.' },
    { myth: 'Refuting a combination needs deeper calculation than the combination did.', reality: 'Usually it needs wider calculation, one move deep. The refutations in this lesson were a check, a capture with a different piece, and an attack on a queen.' },
  ],
  takeaways: [
    'Read his forcing move as a script, and look for the reply it left out.',
    'Where did the piece land, and what did it leave?',
    'Every capture, with every piece.',
    'Your own combination must survive the reply you least want to see.',
  ],
  practice: { themes: ['adv-refute'], count: 8, note: 'In three positions out of four the opponent has just played a capture or a check that looks strong. One reply refutes it, every other reply is at least two pawns worse, and you are asked for that reply. The fourth asks the question from the other side: here is a forcing move, does it work against the best defence? All positions are from games the engine played against itself.' },
  related: ['b3-m4-return', 'b4-m3-best-defence'],
});

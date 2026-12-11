import { b, defineLesson } from './_dsl';

// from games the engine played against itself
const CAGE = 'r3r1k1/p4p1p/1p3q2/3p4/3P2pn/PR2PPnP/1P1B1RN1/3Q2K1 w - - 0 28';
const PAIR = '1nr5/3bkppp/1p2p3/r3p3/P2P4/1BP2N2/3K1PPP/R6R w - - 0 19';
const GUARD = 'r4rk1/pp1nppbp/2p3p1/4Pb2/P3NB2/6P1/1PPK1PBP/R3R3 b - - 2 14';
const QUEENS = 'r5k1/3bbppp/4pn2/p1P1N3/1qBQ4/7P/P2N1PP1/4K2R b K - 2 22';
const THREE = 'r2qk2r/1pn1bpp1/1Bpp2bp/8/2P2p2/PP1P2P1/2QNP1BP/R4RK1 w kq - 0 17';

export default defineLesson({
  id: 'b5-m2-unclear', band: 5, module: 'b5-m2', order: 3,
  title: 'Evaluating unclear positions: judge the difference',
  summary: 'Some positions are too complicated to put a number on, and you do not have to. A move is chosen by comparing, and two lines that begin almost alike can be compared by the one thing in which they differ. This lesson practises that on the plainest case: one enemy pawn that two of your pieces can take. In five positions from engine games the two captures win the same material, and the engine rates them one to two and a half pawns apart. Each time the reason is a single difference you can name: a square that stops being guarded, a pawn that ends up alone, a piece left without a guard, a pair of queens that comes off.',
  objectives: [
    'Stop asking who is better when the real question is which of two moves is better',
    'Leave out everything two lines have in common and list only what differs',
    'Know the usual differences between two captures: the line that opens, the square that loses its guard, the piece that leaves its post, the exchange that follows',
    'Ask what each difference is worth to the pieces actually on the board',
    'Distrust the capture that comes with a threat until the list is made',
  ],
  concepts: ['evaluation.difference', 'calc.evaluate', 'planning.trades'],
  prerequisites: ['b5-m2-resource'],
  minutes: 40, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'A position without a number',
      fen: CAGE,
      beats: [
        b('From a game the engine played against itself. You are White. Material is level: you have a bishop and a knight for two knights.'),
        b('Both black knights are inside your position, on g3 and h4, close to your king. His queen stands opposite your rook on the f-file. His pawn on g4 attacks two of your pawns.', 'R:g3', 'R:h4', 'R:g4>f3', 'R:g4>h3'),
        b('Is White better or worse? It is hard to say. The knights may be attackers, or they may be a long way from home.'),
        b('But you are not asked for a number. You are asked for a move, and there are only two worth looking at: the pawn on g4 has to be taken, by the h-pawn or by the f-pawn. So the question shrinks. In what do those two positions differ?', 'Y:g4'),
      ],
    },
    {
      kind: 'explain', title: 'List what is different',
      beats: [
        b('Everything else on the board is the same in both lines, so none of it can decide between them. Leave it out, and list only what the two captures change.'),
        b('**The f-pawn takes.** The f-file opens and your rook attacks his queen at once. That wins a move. The pawn has left f3.', 'G:f2>f6'),
        b('**The h-pawn takes.** The f-file stays closed and the pawn stays on f3. The h-file is open in front of your own king.', 'Y:f3'),
        b('In both lines your new pawn on g4 guards f5 and h5. So the difference comes down to this: an open f-file with a move gained, against a pawn that is still on f3. Now ask what the pawn on f3 does.', 'Y:f3'),
      ],
    },
    {
      kind: 'choice', title: 'What the pawn on f3 does',
      prompt: 'Look at the knight on g3 and at the squares it could move to. What is the pawn on f3 doing?',
      options: [
        { text: 'It guards e4, the last square the knight on g3 would have.', correct: true, why: 'After either capture the pawn on g4 guards f5 and h5, and the squares e2, f1 and h1 are covered by your queen, rook and king. That leaves e4. With the pawn on f3 the knight has no square at all. With the pawn gone it jumps to e4, into the middle of the board, where the pawn on d5 guards it.' },
        { text: 'It shelters the king from the queen on f6.', why: 'The rook on f2 stands in the queen’s way as well, and if the f-pawn takes it is the queen that has to move. The king is not what is at stake on the f-file.' },
        { text: 'It prepares the advance of the e-pawn.', why: 'It does support that advance, but that is a plan for later. Something on the board right now depends on this pawn.' },
      ],
      hints: ['Count the squares the knight on g3 can jump to, and who guards each one.'],
    },
    {
      kind: 'move', title: 'Which pawn?',
      prompt: 'Take on g4.',
      accept: [{ san: 'hxg4', text: 'The h-pawn. The knight on g3 now has no square: e4 is guarded by the pawn on f3, f5 and h5 by the pawn on g4, and the rest by your pieces. The engine puts White two and a half pawns ahead. After the other capture it calls the game about level.', grade: 'best' }],
      wrong: [
        { san: 'fxg4', text: 'This wins a move, because the rook attacks the queen. The queen steps aside, and then the knight on g3 has e4. You gained one move and opened the cage. The engine calls the position about level, where the other capture is worth two and a half pawns.', tag: 'positional-evaluation', line: 'fxg4 Qd8' },
        { san: 'Nxh4', text: 'The queen takes back, and the pawn on g4 is still there, attacking f3 and h3. The engine puts Black a pawn and a half ahead.', tag: 'calculation', line: 'Nxh4 Qxh4' },
      ],
      otherwise: 'The pawn on g4 attacks two of yours and has to be taken. Two pawns can take it. Which of them is doing a job where it stands?',
      hints: ['Which capture keeps a pawn on f3?', 'Which square does the knight on g3 need?', 'hxg4.'],
      reply: { move: 'Ng6', beats: [b('The knight on h4 was attacked by yours and goes back. The knight on g3 stays where it is, because it must.', 'R:g3')] },
      check: 'unique',
    },
    {
      kind: 'move', title: 'Attack what cannot move',
      prompt: 'The knight on g3 has no square. Which of your pieces can attack it?',
      accept: [{ san: 'Be1', text: 'The bishop attacks a knight that cannot move away. Black has to keep it guarded from now on, and the engine puts White more than three pawns ahead.', grade: 'best' }],
      otherwise: 'The knight on g3 cannot run. Find the piece that can attack it, and the square it attacks from.',
      hints: ['It is not guarded by anything at the moment.', 'Your bishop on d2 has a square on the diagonal that leads to g3.', 'Be1.'],
      check: 'top',
    },
    {
      kind: 'explain', title: 'The method',
      beats: [
        b('That is the whole method, and it works in positions far too complicated to evaluate.'),
        b('**Leave out what is the same.** Two lines that begin with a capture on the same square share nearly everything. None of that can decide between them.'),
        b('**List what is different.** Which line opens. Which square stops being guarded. Which piece has left its post. Which pieces will be exchanged next.'),
        b('**Ask what each difference is worth to the pieces on the board.** The open f-file was worth one move. The guard on e4 was worth a knight.'),
        b('And notice which capture was tempting. The wrong one came with a threat to the queen. A capture that wins a move is not, for that reason, the better capture.'),
      ],
    },
    {
      kind: 'move', title: 'One pawn, two captures',
      fen: PAIR,
      prompt: 'From a game the engine played against itself. You are White and material is level. The pawn on e5 is attacked twice, by your knight and by your d-pawn, and guarded once, by the rook on a5. You win it either way. List what each capture changes, then take.',
      accept: [{ san: 'Nxe5', text: 'The knight takes. Your d-pawn stays beside the c-pawn and now guards the knight, and the knight attacks the bishop on d7. The engine puts White more than a pawn ahead.', grade: 'best' }],
      wrong: [
        { san: 'dxe5', text: 'You have won the same pawn, and the engine now slightly prefers Black. Look at what this capture changed. The pawn left d4, where it stood beside the c-pawn, for e5, where no pawn can ever guard it: your pawns on a4, c3 and e5 all stand alone. And the d-file is open in front of your king.', tag: 'pawn-structure', line: 'dxe5 Bc6' },
      ],
      otherwise: 'The engine rates that more than a pawn behind the best move. The pawn on e5 can be taken for nothing. Which of your two pieces should stand on e5 afterwards?',
      hints: ['Where does your d-pawn stand after each capture, and what stands next to it?', 'Which file opens if the d-pawn leaves?', 'Nxe5.'],
      reply: { move: 'Nc6', beats: [b('Black attacks the knight a second time. In the engine’s line it takes the bishop on d7, the king takes back, and White is a pawn ahead with a bishop against a knight.', 'G:e5>d7')] },
      check: 'unique',
    },
    {
      kind: 'explain', title: 'A pawn ahead and worse',
      fen: PAIR,
      beats: [
        b('Both captures won the pawn. After one the engine has White better by more than a pawn. After the other it has him slightly worse. The material was the same.'),
        b('The difference was where one pawn stood afterwards. On d4 it was half of a pair and it held the knight up. On e5 it would have been a target, and the file it left led to the king.', 'G:d4', 'G:c3', 'R:e5'),
        b('Old advice says to take toward the centre and to keep your pawns together. Advice like that is a summary of lists like this one. Making the list yourself tells you why, and it still works on the day the advice does not apply.'),
      ],
    },
    {
      kind: 'calc', title: 'Which piece stays behind?', orient: 'b',
      fen: GUARD,
      prompt: 'From a game the engine played against itself. You are Black. The pawn on e5 is attacked by your knight and by your bishop on g7, and guarded only by the bishop on f4, so you can win it. Try the bishop first. Picture it: bishop takes, bishop takes back, knight takes.',
      line: 'Bxe5 Bxe5 Nxe5',
      question: { type: 'move', prompt: 'Your knight stands on e5 and both dark-squared bishops are gone. What does White play?', accept: ['Nc5'], why: 'The knight steps off the e-file, and the rook on e1 behind it attacks your knight, which nothing guards. From c5 the white knight also attacks the pawn on b7. You can save one of them.' },
      reveal: [
        b('The knight goes to c5.', 'R:e4>c5'),
        b('The rook attacks your knight and the knight on c5 attacks b7. You move the knight, and a pawn goes. The engine calls the game level: the extra pawn lasted two moves.', 'R:e1>e5', 'R:c5>b7'),
      ],
    },
    {
      kind: 'move', title: 'Take with the other one', orient: 'b',
      fen: GUARD,
      prompt: 'Now the other capture. What stays on the board that the first line gave away?',
      accept: [{ san: 'Nxe5', text: 'The knight takes, and the bishop on g7 stays behind it as its guard. If the white knight goes to c5 now, your knight leaves e5 with check on c4, and then your bishop takes on b2. The engine puts Black nearly two pawns ahead.', grade: 'best' }],
      wrong: [
        { san: 'Bxe5', text: 'Bishop for bishop, and then your knight stands on e5 with nothing guarding it. The knight on e4 goes to c5, the rook behind it attacks your knight, and you lose a pawn back. The engine calls it level.', tag: 'wrong-exchange', line: 'Bxe5 Bxe5 Nxe5 Nc5' },
      ],
      otherwise: 'The pawn on e5 can be taken, and it is worth taking now. The question is which piece should take it, and which should stay behind.',
      hints: ['After the capture, what guards the piece on e5?', 'Keep the bishop on g7 where it is.', 'Nxe5.'],
      check: 'top',
    },
    {
      kind: 'explain', title: 'The same list, a different entry', orient: 'b',
      beats: [
        b('Here both captures left the pawns exactly where they were. Nothing opened and no square lost its guard.'),
        b('The difference was in the pieces. One capture exchanged the bishop that guards e5 and left the knight standing there alone, in front of a rook. The other kept the guard.', 'G:g7>e5'),
        b('When two of your pieces can take, ask which of them the piece on that square will need behind it afterwards.'),
      ],
    },
    {
      kind: 'move', title: 'Queens on or off', orient: 'b',
      fen: QUEENS,
      prompt: 'From a game the engine played against itself. You are Black and material is level. The pawn on c5 is attacked by your queen and by your bishop on e7, and guarded by the white queen. Notice that your bishop on d7 is attacked by the knight on e5. Which piece takes on c5?',
      accept: [{ san: 'Bxc5', text: 'The bishop takes and attacks the white queen, so White has no time to take on d7. The queens stay on, and next move your bishop on d7 steps back to e8 and you have both bishops and an extra pawn. The engine puts Black three pawns ahead.', grade: 'best' }],
      wrong: [
        { san: 'Qxc5', text: 'This wins the pawn too, and Black stays better. But look at what follows: the queens are exchanged, and then the knight takes your bishop on d7. You are a pawn ahead with a bishop and a knight each, and the engine gives a little over one pawn where the other capture gave three.', tag: 'wrong-exchange', line: 'Qxc5 Qxc5 Bxc5 Nxd7 Nxd7' },
      ],
      otherwise: 'The pawn on c5 can be taken at once, by two pieces. Follow each capture two moves further: what gets exchanged?',
      hints: ['If your queen takes, what does the white queen do?', 'Which capture attacks something, so that White has no time to take on d7?', 'Bxc5.'],
      reply: { move: 'Qd3', beats: [b('The queen moves away and still guards her bishop and her knight. Your bishop on d7 now retreats to e8, and you have kept everything.', 'G:d7>e8')] },
      check: 'top',
    },
    {
      kind: 'candidates', title: 'Three ways to take',
      fen: THREE,
      prompt: 'From a game the engine played against itself. You are White. Black’s pawn on f4 can be taken by your g-pawn or by your rook, and your bishop on b6 can take the knight on c7 first. For each, say what it changes before you look at the verdict.',
      moves: [
        { san: 'gxf4', verdict: 'best', text: 'The pawn takes toward the centre, and the new pawn on f4 can go on to f5. In the engine’s line it does, and the bishop on g6 has to retreat to h7, where the pawn shuts it in. The rook stays on f1 behind the pawn. The engine puts White about a pawn and a half ahead.', line: 'gxf4 O-O f5 Bh7', ann: ['G:g3>f4', 'G:f4>f5'] },
        { san: 'Rxf4', verdict: 'inferior', text: 'The rook wins the same pawn and changes nothing else: no pawn of yours has moved forward, and the bishop on g6 is not troubled. The rook stands in front of its own pawns, and in the engine’s line it goes back to f1 next move. The engine gives White about half a pawn.', line: 'Rxf4 O-O Rff1', ann: ['Y:f1>f4'] },
        { san: 'Bxc7', verdict: 'inferior', text: 'This gives up the bishop that was pinning the knight to the queen, in order to take the pawn a move later. The pawn was not going anywhere. The engine gives White less than half a pawn.', line: 'Bxc7 Qxc7 gxf4', ann: ['Y:b6>c7'] },
      ],
    },
    {
      kind: 'choice', title: 'When the list is long',
      prompt: 'You have listed the differences between two captures and there are three or four of them, pulling in both directions. How do you weigh them?',
      options: [
        { text: 'Ask, for each difference, which piece on the board it matters to, and how soon.', correct: true, why: 'An open file matters if a rook can use it and there is something on it. A square that loses its guard matters if an enemy piece can reach it. In the first position the open f-file mattered for one move and the square e4 mattered for the rest of the game.' },
        { text: 'Count them: the capture with more points in its favour is better.', why: 'Differences are not of equal size. One of them is usually worth more than all the others together, and the work is to find which.' },
        { text: 'Choose the capture that makes a threat.', why: 'A threat is one entry on the list, worth one move. In the first position it was the wrong capture that made the threat.' },
      ],
      hints: ['Which pieces can actually use each thing that changed?'],
    },
    {
      kind: 'reason', title: 'In your own words',
      fen: CAGE,
      prompt: 'This is the first position again. Explain why the h-pawn was the right pawn to take with, although the f-pawn’s capture attacked the queen.',
      ideas: [
        { label: 'The two captures differ in the f-file and the pawn on f3', keywords: ['f-file', 'f3', 'difference', 'differ'] },
        { label: 'The pawn on f3 guards e4', keywords: ['e4', 'guards', 'covers', 'controls'] },
        { label: 'So the knight on g3 has no square', keywords: ['no square', 'trapped', 'cannot move', 'cage', 'stuck', 'no escape'] },
        { label: 'The bishop then attacks it from e1', keywords: ['e1', 'bishop', 'attack'] },
        { label: 'The attack on the queen only gained one move', keywords: ['one move', 'tempo', 'queen moves', 'queen steps', 'only a move'] },
      ],
      model: 'The two captures differ in one thing: the f-pawn’s capture opens the f-file and attacks the queen, and the h-pawn’s capture leaves the pawn on f3. That pawn guards e4, which is the last square the knight on g3 could go to. So after the h-pawn takes, the knight cannot move, and the bishop attacks it from e1. The attack on the queen would only have gained one move, and it would have let the knight out through e4.',
    },
    {
      kind: 'review', title: 'What to keep',
      principle: 'You rarely need to know how good an unclear position is. You need to know which of two moves is better, and when two lines differ in one thing, that one thing is all you have to judge.',
      points: [
        'Turn “who is better?” into “which of these two is better?”.',
        'Leave out everything the two lines share.',
        'List the differences: the line that opens, the square that loses its guard, the piece that leaves its post, the exchange that follows.',
        'Ask which piece on the board each difference matters to, and how soon.',
        'A capture that comes with a threat has gained one move. Weigh that like any other entry.',
      ],
      exceptions: [
        'The method compares two lines that are nearly alike. Two quite different plans cannot be compared this way, and there the questions from the lesson on unclear positions in the last stage apply.',
        'These five positions were chosen because the engine rates the two captures at least a pawn apart. Often two captures are equally good, and then it does not matter.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'To choose a move in a complicated position you must first work out who is better.', reality: 'In the first position that question is hard and the choice is not. The two captures differ in one square, e4, and that square decides.' },
    { myth: 'If both captures win the pawn, it does not matter which you play.', reality: 'In the second position both won the pawn. The engine rated one more than a pawn in White’s favour and the other slightly in Black’s.' },
    { myth: 'Take with the piece that makes a threat.', reality: 'Sometimes: in the fourth position the bishop’s capture attacked the queen and was right. In the first the pawn’s capture attacked the queen and was wrong. The threat is one difference among the others.' },
  ],
  takeaways: [
    'Compare, do not evaluate.',
    'Ignore what both lines share.',
    'Name the one difference.',
    'Ask which piece it matters to.',
    'A threat is worth one move.',
  ],
  practice: { themes: ['expert-retake'], count: 6, note: 'Positions in which two of your pieces can take on the same square. The material is the same either way and the engine rates the captures at least 0.8 of a pawn apart. The positions are not explained by hand: after your answer you see both lines, and naming the difference is your part.' },
  related: ['b4-m5-unclear', 'b2-m3-trades', 'b5-m2-order'],
});

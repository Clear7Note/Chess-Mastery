import { b, defineLesson } from './_dsl';

// Every position in this lesson is written as a move order and is compared with the openings reference
// (tests/fixtures/openings) by scripts/check-openings.ts. The opening names are that list's names.

export default defineLesson({
  id: 'b6-m3-repertoire', band: 6, module: 'b6-m3', order: 2,
  title: 'Building a repertoire: positions and the roads to them',
  summary: 'A repertoire is a list of positions you are willing to play, with a line ready for every reasonable way the opponent can reach or avoid them. This lesson takes one target position and shows two roads to it and what each costs, then shows how two openings can share a first move, and why one well-known defence is only half an answer to the queen’s pawn. It contains no repertoire. It teaches you to check your own.',
  objectives: [
    'Write a repertoire as positions, and name every road by which each position can be reached',
    'For each move order, say what it avoids and what it allows',
    'Choose openings that share positions, so that one first move covers two of White’s',
    'Find the holes: the third moves of the opponent after which your chosen opening no longer exists',
    'Recognise a transposition at the board: the same position by another order is the same opening',
  ],
  concepts: ['opening.repertoire'],
  prerequisites: ['b6-m3-model'],
  minutes: 35, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'A position, not a move',
      fen: '1.d4 d5 2.c4 c6 3.Nf3 Nf6 4.Nc3 e6',
      beats: [
        b('“I play the Semi-Slav” sounds like a statement about moves. It is a statement about this position: pawns on c6, d5 and e6, a knight on f6, White’s knights on c3 and f3.', 'Y:c6', 'Y:d5', 'Y:e6'),
        b('A repertoire is a list of positions like this one, each with the lines you have ready from it. The moves before it are only the road.'),
        b('The road matters, because the opponent is on it too. At every step he can turn off, and each turning is a position you also have to be ready for.'),
        b('There are two main roads to this position. We will walk both and count what each one costs. The opening names in this lesson are those of a public list of openings, the same list the drill at the end uses.'),
      ],
    },
    {
      kind: 'sequence', title: 'The first road',
      fen: '1.d4 d5',
      beats: [b('The Slav move order: the c-pawn first.')],
      moves: [
        { san: 'c4' },
        { san: 'c6', text: 'The list calls this the Slav Defence. The pawn on d5 is supported, and the bishop on c8 is still free to come out.', ann: ['B:c7>c6'] },
        { san: 'Nf3' },
        { san: 'Nf6' },
        { san: 'Nc3' },
        { san: 'e6', text: 'And now the list calls it the Semi-Slav Defence. Four moves each, and you are home.', ann: ['B:e7>e6'] },
      ],
    },
    {
      kind: 'explain', title: 'The toll on the first road',
      fen: '1.d4 d5 2.c4 c6 3.cxd5 cxd5',
      beats: [
        b('But White did not have to play 3.Nf3. He can take on d5 at once, and this is the result: the Exchange Variation of the Slav.', 'G:c4>d5'),
        b('The pawns are symmetrical and the c-file is open. Your Semi-Slav position can no longer be reached: there is no pawn left to put on c6.', 'Y:c1', 'Y:c8'),
        b('That is the toll. If your road starts with the c-pawn, the Exchange Slav is part of your repertoire whether you like it or not, and you need a line in it.'),
      ],
    },
    {
      kind: 'sequence', title: 'The second road',
      fen: '1.d4 d5 2.c4',
      beats: [b('The other order: the e-pawn first, then the c-pawn.')],
      moves: [
        { san: 'e6', text: 'The Queen’s Gambit Declined, says the list. If White takes on d5 now, Black takes back with the e-pawn and the position is not symmetrical.', ann: ['B:e7>e6'] },
        { san: 'Nc3' },
        { san: 'c6', text: 'The list has a name for this exact position: Semi-Slav Defence, Accelerated Move Order. Black’s king’s knight has not moved yet.', ann: ['B:c7>c6', 'Y:g8'] },
      ],
    },
    {
      kind: 'move', title: 'Finish the journey',
      fen: '1.d4 d5 2.c4 e6 3.Nc3 c6 4.Nf3',
      prompt: 'White has developed his knight. You set out for the Semi-Slav position of the first step. Play the move that reaches it.',
      accept: [{ san: 'Nf6', text: 'The same position as on the first road, down to the last pawn, so it is the same opening with the same theory. The list files it under one name whichever way it was reached.', grade: 'best' }],
      otherwise: 'That may be a perfectly good move. It does not reach the position you set out for: compare the board with the first step, and see which piece is not yet where it was.',
      hints: ['Compare this position with the one in the first step.', 'One black piece is still on its starting square that was developed there.', 'Nf6.'],
      check: 'none',
    },
    {
      kind: 'explain', title: 'The toll on the second road',
      fen: '1.d4 d5 2.c4 e6 3.Nc3 c6 4.e4',
      beats: [
        b('On this road White has a turning too. With Black’s knight still at home, nothing stops this pawn. The list calls it the Marshall Gambit.', 'G:e2>e4', 'Y:g8'),
        b('Black can win a pawn in the main line, and White gets fast development for it. It is a sharp opening with a great deal of theory, and you reach it without wanting to.'),
        b('You have seen it once already. The game of the last lesson began 1.c4 e6 2.d4 d5 3.Nc3 c6 4.e4: three opening names in four moves, and then this.'),
        b('On the first road this gambit does not exist: by the time Black’s e-pawn moves, his knight on f6 is watching e4.'),
      ],
    },
    {
      kind: 'choice', title: 'Which road?',
      fen: '1.d4 d5 2.c4 c6 3.Nf3 Nf6 4.Nc3 e6',
      prompt: 'Two roads lead to this position. Which should you take?',
      options: [
        { text: 'The first: it has the opening’s proper name from move two.', why: 'A name is a label. The position after four moves is identical either way, and the list files it under one name. What differs is what White can do on the way.' },
        { text: 'Whichever turning you would rather face, and then prepare that one.', correct: true, why: 'Yes. The c-pawn first allows the Exchange Slav and avoids the Marshall Gambit. The e-pawn first allows the gambit and avoids the symmetrical exchange. Neither road is free, so choose your toll and have a line ready for it.' },
        { text: 'The second: it keeps White guessing for a move longer.', why: 'It does, and it also gives him a sharp gambit he could not otherwise play. Keeping the opponent guessing is worth something only if you are ready for every answer to the question.' },
      ],
    },
    {
      kind: 'explain', title: 'Openings that share a first move',
      fen: '1.d4 e6',
      beats: [
        b('The same idea works across openings. Suppose you play the French Defence against the king’s pawn. Here White has opened with the queen’s pawn, and you have answered with the French player’s first move.', 'B:e7>e6'),
        b('If White now pushes his king’s pawn two squares, you are in your own opening. He has walked into your repertoire.', 'Y:e2', 'Y:e4'),
        b('So a French player loses nothing by this move, as long as he has a line ready for the other things White can do. That last clause is where repertoires go wrong.'),
      ],
    },
    {
      kind: 'move', title: 'Into your own opening',
      fen: '1.d4 e6 2.e4',
      prompt: 'White has played the king’s pawn after all. You are a French player. Play the move that makes this position one from your repertoire.',
      accept: [{ san: 'd5', text: 'The French Defence, exactly as after 1.e4 e6 2.d4 d5. The list gives it the same name.', grade: 'best' }],
      otherwise: 'The French Defence is a position with white pawns on d4 and e4 and black pawns on d5 and e6. One of those four is missing.',
      hints: ['What does the French Defence look like after two moves each?', 'White’s two centre pawns are in place. Black needs his second.', 'd5.'],
      check: 'none',
    },
    {
      kind: 'choice', title: 'The other turning',
      fen: '1.d4 e6 2.c4',
      prompt: 'This time White keeps his king’s pawn at home and plays the c-pawn. There will be no French Defence. What must the French player have ready here?',
      options: [
        { text: 'Nothing new: it will turn into a French sooner or later.', why: 'It will not. White has not put a pawn on e4 and does not need to. This is a queen’s pawn opening, and the French player who answered 1.d4 with the e-pawn has chosen to play one.' },
        { text: 'A defence to the queen’s pawn that starts with this pawn move: the Queen’s Gambit Declined, the Nimzo-Indian or the Dutch.', correct: true, why: 'Yes. The d-pawn two squares gives the Queen’s Gambit Declined. The knight to f6 and then the bishop to b4, if White’s knight comes to c3, gives the Nimzo-Indian. The f-pawn two squares gives a Dutch. The first move covered the king’s pawn for free; this half has to be learned.' },
        { text: 'The King’s Indian, since it can be played against anything.', why: 'The King’s Indian puts the bishop on g7 and a pawn on d6, and has no use for a pawn on e6. The first move has already ruled it out. Your earlier moves decide which openings are still open to you.' },
      ],
    },
    {
      kind: 'move', title: 'One first move, two openings',
      fen: '1.c4 c6 2.e4',
      prompt: 'You play the Caro-Kann against the king’s pawn and the Slav against the queen’s pawn. White opened with the c-pawn, you answered with yours, and White has now pushed his king’s pawn. Play the move that puts the game in your repertoire.',
      accept: [{ san: 'd5', text: 'The list files this position under the Caro-Kann Defence. Had White played the queen’s pawn instead, the same reply would have given the Slav. Two openings that share their first two moves cover each other’s move orders.', grade: 'best' }],
      otherwise: 'Both of your openings put the same pawn on the same square at move two.',
      hints: ['What is Black’s second move in the Caro-Kann? And in the Slav?', 'It is the same move.', 'd5.'],
      check: 'none',
    },
    {
      kind: 'explain', title: 'Half a repertoire',
      fen: '1.d4 Nf6 2.c4 e6 3.Nc3 Bb4',
      beats: [
        b('Now the holes. This is the Nimzo-Indian Defence, one of the most respected answers to the queen’s pawn.', 'B:f8>b4'),
        b('Look at what it needs. The bishop pins a knight on c3. Without a white knight on c3 the opening does not exist.', 'R:c3'),
        b('And White decides whether to put a knight there. A defence that needs the opponent’s co-operation is half a repertoire. The other half is whatever you play when he declines.'),
      ],
    },
    {
      kind: 'choice', title: 'He declines',
      fen: '1.d4 Nf6 2.c4 e6 3.Nf3',
      prompt: 'You play the Nimzo-Indian. White has developed the other knight, and the list calls his move the Anti-Nimzo-Indian. What does your repertoire need here?',
      options: [
        { text: 'Nothing: the bishop can still go to b4 with check, and that is the same opening.', why: 'The bishop can go there, and the list then calls the opening the Bogo-Indian Defence. White can block the check on d2 with his bishop or his other knight, and then there is nothing to pin: the positions and plans are different. Only if he blocks with the knight on c3 are you back in your own opening, and that is his choice. It is a perfectly good line, but it is a second opening and has to be learned as one.' },
        { text: 'A second opening for exactly this position: the Queen’s Indian, the Bogo-Indian or the Queen’s Gambit Declined.', correct: true, why: 'Yes. The b-pawn one square gives the Queen’s Indian, the bishop check the Bogo-Indian, and the d-pawn two squares a Queen’s Gambit Declined. Every Nimzo-Indian player has one of these as a partner, because White chooses at move three which half of the repertoire is played.' },
        { text: 'Nothing: White has avoided the main line, so he must be worse off for it.', why: 'A move that takes you out of your preparation is never harmless to you, whatever it is worth on the board. And this one is among White’s main choices: the list gives it a name of its own.' },
      ],
    },
    {
      kind: 'move', title: 'The same opening by another door',
      fen: '1.Nf3 Nf6 2.c4 e6 3.Nc3',
      prompt: 'White has started with a knight and the c-pawn, and has not moved his d-pawn at all. You are a Nimzo-Indian player. Find the move after which the d-pawn’s advance would put the game in your repertoire.',
      accept: [{ san: 'Bb4', text: 'The knight is on c3, so the pin is on. While the d-pawn stays at home the list calls this the Nimzo-English. Watch what happens to the name when it moves.', grade: 'best' }],
      otherwise: 'Your opening needs a white knight on c3 and a black bishop pinning it. The knight is there.',
      hints: ['What does the Nimzo-Indian need from White?', 'The knight is already on c3.', 'Bb4.'],
      reply: { move: 'd4', beats: [b('The list now calls the position Nimzo-Indian Defence, Three Knights Variation. It is identical to the one after 1.d4 Nf6 2.c4 e6 3.Nc3 Bb4 4.Nf3. White started with a different opening and ended in yours.', 'G:d2>d4')] },
      check: 'none',
    },
    {
      kind: 'explain', title: 'When there is no road at all',
      fen: '1.d4 Nf6 2.Nf3 e6 3.Bf4',
      beats: [
        b('One more kind of hole. Here White has not played his c-pawn and does not intend to. The list calls this the London System.', 'G:c1>f4'),
        b('Against a system like this neither your Nimzo-Indian nor its partner can be reached. The same is true when the bishop goes to g5 on the second move or the third.'),
        b('Each of these needs one line. It does not have to be ambitious. It has to exist, because a player who meets the London without one is out of his repertoire on move three.'),
        b('So the Nimzo-Indian player’s list against the queen’s pawn has at least four lines on it: the opening itself, its partner, something against the fianchetto with the g-pawn, and something against the systems. That is the real price of the opening, and you should know it before you choose.'),
      ],
    },
    {
      kind: 'reason', title: 'Check your own',
      fen: '1.d4 Nf6 2.c4 e6 3.Nf3',
      prompt: 'Take the defence you actually play against the queen’s pawn, or against the king’s pawn if you prefer. Write down what you have learned to look for: how would you find the holes in it?',
      ideas: [
        { label: 'Write the repertoire as positions', keywords: ['position', 'positions', 'target', 'reach'] },
        { label: 'List the opponent’s choices at moves two and three', keywords: ['second move', 'third move', 'move two', 'move three', 'every', 'each', 'alternatives', 'choices', 'options', 'turning'] },
        { label: 'For each one: do I have a line?', keywords: ['line ready', 'have a line', 'prepared', 'answer', 'no line', 'missing', 'hole', 'holes', 'gap'] },
        { label: 'Other first moves that can reach my positions', keywords: ['move order', 'transpos', 'c4', 'nf3', 'other first', 'different order', 'another order'] },
        { label: 'Systems that avoid everything', keywords: ['london', 'system', 'systems', 'torre', 'trompowsky', 'avoid'] },
      ],
      model: 'I would write down the positions I want to reach, and then go through the opponent’s reasonable choices at moves two and three one at a time. For each I need to know whether my position can still be reached, and if it cannot, which line I have instead. Then I would look at the other first moves, the c-pawn and the king’s knight, and ask which of my positions they can still reach and which they avoid. Last, the systems that never let me choose. Every line with nothing written next to it is a hole.',
    },
    {
      kind: 'review', title: 'What to keep',
      fen: '1.d4 d5 2.c4 c6 3.Nf3 Nf6 4.Nc3 e6',
      principle: 'A repertoire is a list of positions and a line from each. Every move order to a position avoids something and allows something, and every opening has turnings where the opponent decides. The work is to list the turnings and have one line for each.',
      points: [
        'The same position by another order is the same opening, with the same theory. Learn to recognise your positions, not your move orders.',
        'Each road has a toll: the c-pawn first allows the Exchange Slav, the e-pawn first allows the Marshall Gambit.',
        'Openings that share early moves cover each other: the French player’s first move against the queen’s pawn, the Caro-Kann and Slav player’s against the c-pawn.',
        'Some openings need the opponent’s co-operation. Find out what yours needs and what you play when he withholds it.',
        'Systems avoid everything. One modest line against each is enough, and none is too few.',
        'This course teaches twelve openings in its Opening Academy and does not give you a repertoire. The choice of positions is yours; the check is the one in this lesson.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'A repertoire is a set of moves to memorise.', reality: 'It is a set of positions to reach, each with a line from it. The moves change with the opponent’s order; the positions are what you know.' },
    { myth: 'If I play a main-line defence I am covered.', reality: 'The Nimzo-Indian exists only if White puts a knight on c3. Against his other third moves, and against the systems, it gives you nothing, and you need a line for each.' },
    { myth: 'The move order is a detail.', reality: 'Two orders to the same position allow different things on the way: one a symmetrical exchange, the other a pawn gambit. Choosing the order is choosing what you are willing to face.' },
  ],
  takeaways: [
    'Positions, not moves.',
    'Every road has a toll: name it.',
    'Same position, same opening.',
    'List the opponent’s turnings; one line for each.',
    'One line against each system.',
  ],
  practice: { themes: ['transposition'], count: 8, note: 'Eight questions from the drill “Which opening is this now?”. A game starts as one opening and reaches, a few moves later, a position that a public list of openings files under another. You name it. No engine is involved, and a name is only a label: the point is to recognise that you have arrived in a position you know, or one you do not.' },
  related: ['b5-m3-preparation', 'b6-m3-model'],
});

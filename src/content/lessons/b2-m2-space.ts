import { b, defineLesson } from './_dsl';

export default defineLesson({
  id: 'b2-m2-space', band: 2, module: 'b2-m2', order: 8,
  title: 'Space and restriction',
  summary: 'Pawns that have advanced give the pieces behind them room and take room from the opponent. Learn what a space advantage is, how each side should play when one exists, how to take the last squares from a single enemy piece, and what space costs.',
  objectives: [
    'Say which side has more space and where, by looking at the pawns',
    'With more space, keep the opponent cramped; with less, exchange pieces and prepare a freeing pawn break',
    'Count the squares available to an enemy piece and take the last ones away',
    'Recognise when advanced pawns have become targets instead of an advantage',
  ],
  concepts: ['strategy.space', 'structure.chains', 'tactics.trapped'],
  prerequisites: ['b2-m2-chains', 'b2-m2-bishops'],
  minutes: 30, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'Room to move',
      fen: 'r1bq1rk1/pp2ppbp/2np1np1/8/2PNP3/2N5/PP2BPPP/R1BQ1RK1 w - - 0 1',
      beats: [
        b('Material is equal here and nobody is attacking anything. But the two sides do not have the same amount of **room**.'),
        b('White’s pawns on c4 and e4 stand on the fourth rank. Between them they control b5, d5 and f5: three squares on Black’s side of the board that no black piece can safely use.', 'Y:b5,d5,f5', 'G:c4>d5', 'G:e4>d5'),
        b('Behind those pawns White’s pieces have the first three ranks and most of the fourth to move about in. Black’s most advanced centre pawn is on d6, and Black’s pieces have to share what is behind it.'),
        b('This is a **space advantage**. You measure it by the pawns, above all the centre pawns: the further forward yours stand, the more squares lie behind them for your pieces, and the fewer are left for the opponent’s.'),
      ],
    },
    {
      kind: 'explain', title: 'A crowded room',
      fen: 'r1bq1rk1/pp2ppbp/2np1np1/8/2PNP3/2N5/PP2BPPP/R1BQ1RK1 w - - 0 1',
      beats: [
        b('Think of the cramped side as several people in a small room. Nobody is hurt, but they are in each other’s way: one piece wants the square another is standing on, and moving one to the other side of the board takes a long time.'),
        b('Two rules of thumb follow, one for each side.'),
        b('**With more space, do not hurry to exchange pieces.** Each exchange takes one person out of the crowded room and makes life easier for those who remain.'),
        b('**With less space, look for exchanges, and prepare a pawn break.** Exchanges make room. A pawn break challenges the pawns that are taking the room away.'),
        b('These are tendencies, not laws, and a concrete reason always comes first. The next two positions show how far an engine agrees with them.'),
      ],
    },
    {
      kind: 'candidates', title: 'The side with space',
      prompt: 'You are White. Black’s knight on c6 is offering an exchange on d4. Compare three moves.',
      moves: [
        { san: 'Be3', verdict: 'best', text: 'A developing move that supports the knight. If Black exchanges on d4 you recapture with the bishop and keep a piece in the centre. One pair of knights comes off, but on your terms, and your pawns still hold d5.', ann: ['G:c1>e3'] },
        { san: 'Nc2', verdict: 'good', text: 'The classical recipe: the side with more space steps away from the exchange and keeps every piece on the board, so that Black stays crowded. The knight is a little passive on c2, and an engine rates this slightly behind developing the bishop, but the idea is sound.', ann: ['G:d4>c2'] },
        { san: 'Nxc6', verdict: 'inferior', text: 'You make the exchange yourself, and it is Black who gains from it: the pawn recaptures towards the centre, where it will guard d5, and the b-file opens for Black’s rook. You have used a move to solve the opponent’s problem.', line: 'Nxc6 bxc6', ann: ['R:d4>c6'] },
      ],
    },
    {
      kind: 'candidates', title: 'The side without space', orient: 'b',
      fen: 'r1bq1rk1/pp1nbppp/2p1pn2/3p4/2PP4/2N1PN2/PPQ1BPPP/R1B2RK1 b - - 0 1',
      prompt: 'You are Black, with a solid but cramped position. Your bishop on c8 has no move, and your pieces have the back three ranks. The pawn breaks that would free you are the e-pawn to e5 and the c-pawn to c5. Compare three moves.',
      moves: [
        { san: 'e5', verdict: 'mistake', text: 'The right idea at the wrong moment. The break is not yet supported well enough, and White simply wins a pawn. A freeing break has to be prepared, and checked move by move, like any other pawn advance.', line: 'e5 dxe5 Ng4 cxd5', ann: ['R:e6>e5'] },
        { san: 'b6', verdict: 'best', text: 'Quiet and useful. The bad bishop gets a diagonal from b7, the rooks will be connected, and the break with the c-pawn becomes possible with a bishop behind it. Cramped positions are freed one small step at a time.', ann: ['G:b7>b6', 'P:c8>b7'] },
        { san: 'dxc4', verdict: 'good', text: 'An exchange of pawns that gives your pieces the square d5 and clears the way for the c-pawn to advance next. You give up your foothold in the centre to get room. It is a fair trade when you follow it with the break.', line: 'dxc4 Bxc4 c5', ann: ['G:d5>c4'] },
      ],
    },
    {
      kind: 'explain', title: 'From space to restriction', orient: 'b',
      fen: 'r1bqkbnr/5ppp/p1np4/1pp5/4P3/1B3N2/PPP2PPP/RNBQK2R b KQkq - 0 1',
      beats: [
        b('Space is about the whole army. **Restriction** is the same idea aimed at one piece: you count the squares a particular enemy piece can go to, and you take them away.'),
        b('You have done this once already, when a bishop on d5 took all four squares from a knight on a5. Pawns are even better at it, because a piece cannot afford to be exchanged for a pawn. Every square a pawn guards is closed to every enemy piece.'),
        b('Here you are Black. Your queenside pawns have advanced with gain of time and now stand on a6, b5 and c5. Look at White’s bishop on b3, and count where it can go.', 'mob:b3'),
        b('It can retreat nowhere: its own pawns stand on a2 and c2. Forwards it has a4, which your b-pawn guards; c4, which your b-pawn guards; and d5, with squares beyond. One diagonal is all it has left.', 'R:a4,c4', 'Y:d5'),
      ],
    },
    {
      kind: 'move', title: 'Close the last door', orient: 'b',
      prompt: 'You are Black. The bishop on b3 has one diagonal left. Take it away.',
      accept: [{ san: 'c4', text: 'The pawn shuts the diagonal and attacks the bishop at the same time. It has no square to go to, and you win it for a pawn or two.', grade: 'best' }],
      wrong: [
        { san: 'Na5', text: 'A piece attacks the bishop instead of a pawn, and that leaves the diagonal open. The bishop uses it at once: it takes on f7 with check, and the queen follows to d5 with a double attack on your king and the rook in the corner.', tag: 'tactical-oversight', line: 'Na5 Bxf7+ Kxf7 Qd5+' },
      ],
      otherwise: 'The bishop still has its diagonal towards d5 and f7. Which pawn move closes that diagonal and attacks the bishop too?',
      hints: ['The bishop’s only open line runs from b3 through c4 to d5.', 'A pawn on c4 would block it, and your b-pawn protects that square.', 'c4.'],
      check: 'unique',
      ex: {
        quick: 'A pawn takes the bishop’s last diagonal, and the bishop is trapped.',
        purpose: 'To win a piece. White will get a pawn or two for it, by attacking your b-pawn with the a-pawn, but not more.',
        tactics: 'This is the “trapped piece” from the first stage, reached by a different road: your pawns gained space on the queenside move by move until the bishop had nowhere left.',
        opponent: 'White’s best is to hit the pawn chain with the a-pawn and give the bishop up for as much as possible.',
        pattern: 'An enemy bishop in front of your advancing pawns, with its own pawns behind it: count its squares before every pawn move.',
        thinking: 'When a pawn move gains space, ask which enemy piece has just lost a square, and how many it has left.',
        deep: { lines: [{ name: 'The bishop is lost', moves: 'c4 a4 cxb3 axb5 Ne5', verdict: 'Black has won a bishop for two pawns.' }] },
      },
    },
    {
      kind: 'move', title: 'The same idea on the other wing',
      fen: 'r2q1rk1/ppp1bppp/2n2nb1/3p4/3PpP2/2N1P1PN/PPP1B2P/R1BQ1RK1 w - - 0 1',
      prompt: 'White to move. Count the squares of Black’s bishop on g6. Then find the pawn move.',
      accept: [{ san: 'f5', text: 'The pawn attacks the bishop and takes its last free square. It cannot go to h5, where your bishop would capture it, and capturing the pawn costs it its life to the rook. Black will get a pawn or two for the piece, and no more.', grade: 'best' }],
      wrong: [
        { san: 'g4', text: 'The right side of the board, but one move too slow. Black uses the moment to push the h-pawn one square, and now the bishop has a retreat on h7.', tag: 'calculation', line: 'g4 h6 f5 Bh7' },
      ],
      otherwise: 'The bishop on g6 is hemmed in by its own pawns on f7 and h7, and by the pawn on e4 in front of it. Which squares does that leave?',
      hints: ['The bishop can go to f5 or h5, and nowhere else.', 'h5 is covered by your bishop on e2. What about f5?', 'f5.'],
      check: 'unique',
      ex: {
        quick: 'The f-pawn advances with an attack on a bishop that has no retreat.',
        purpose: 'To win a piece by taking away squares, not by a combination.',
        tactics: 'If the bishop takes the pawn, the rook takes the bishop. If it goes to h5, your bishop takes it, the knight recaptures, and the queen takes the knight.',
        strategic: 'Your kingside pawns on e3, f4 and g3 already controlled a great deal. One more step completed the net. Space on a wing often pays out exactly like this.',
        pattern: 'A bishop outside its own pawns, with those pawns still on their original squares behind it, can be short of retreats. Count them.',
        deep: { lines: [
          { name: 'The bishop runs to h5', moves: 'f5 Bh5 Bxh5 Nxh5 Qxh5', verdict: 'White has won a piece.' },
          { name: 'The bishop takes', moves: 'f5 Bxf5 Rxf5', verdict: 'White has won a bishop for a pawn.' },
        ] },
      },
    },
    {
      kind: 'choice', title: 'What space costs',
      fen: 'r1b1kb1r/pp3ppp/1qn1p3/3pPn2/3P4/5N2/PP2BPPP/RNBQK2R b KQkq - 0 1',
      prompt: 'You have seen this position before, in the lesson on chains. White’s pawns on d4 and e5 gave White more room on the kingside. Black then won the pawn on d4. What does that tell you about space?',
      options: [
        { text: 'Advanced pawns are an advantage only while they can be supported. The further they go, the harder they are to defend, and the squares behind them are left empty.', correct: true, why: 'Yes. Every pawn that advances to gain space leaves its home and the squares it used to guard. If the pieces keep up and the pawns stay protected, that is a space advantage. If the pawns outrun their support, they are targets, and the position is called **overextended**. Before you gain space, check that you can hold it.' },
        { text: 'Space is an illusion. Pawns are better left at home.', why: 'In most of this lesson the advanced pawns were worth a great deal. The point is narrower: they have to be defended, and here White had fewer defenders than Black had attackers.' },
        { text: 'Nothing. That was a tactic, and tactics have nothing to do with space.', why: 'The tactic existed because the pawn on d4 was far from home with too few defenders. Positional features are what tactics are made of.' },
      ],
    },
    {
      kind: 'reason', title: 'In your own words', orient: 'b',
      fen: 'r1bq1rk1/pp1nbppp/2p1pn2/3p4/2PP4/2N1PN2/PPQ1BPPP/R1B2RK1 b - - 0 1',
      prompt: 'You are Black in the cramped position from earlier. Describe your plan for getting more room, and say why you would not push the e-pawn to e5 immediately.',
      ideas: [
        { label: 'Black has less space: the pieces are confined behind the pawns on c6, d5 and e6', keywords: ['less space', 'cramped', 'no room', 'confined', 'behind'] },
        { label: 'Free the position step by step: develop the c8 bishop with b6 and Bb7', keywords: ['b6', 'bb7', 'bishop', 'develop', 'step by step', 'prepare'] },
        { label: 'Aim for a pawn break with c5 or e5, and exchange pieces when possible', keywords: ['c5', 'break', 'lever', 'exchange', 'trade', 'dxc4'] },
        { label: 'e5 at once loses a pawn because it is not yet supported', keywords: ['loses a pawn', 'not supported', 'not ready', 'premature', 'dxe5', 'too early'] },
      ],
      model: 'I have less space: my pieces are behind the pawns on c6, d5 and e6, and the bishop on c8 cannot move at all. I want to free myself gradually. First b6 and the bishop to b7, so that every piece is developed. Then a pawn break, most likely the c-pawn to c5, perhaps after exchanging on c4, and I am happy to exchange pieces along the way because that gives the rest more room. I would not play e5 now, because it is not supported well enough yet: White takes it, and after the knight moves White takes on d5 too and I am a pawn down.',
    },
    {
      kind: 'review', title: 'The principle',
      principle: 'Space is room for your pieces and a lack of room for theirs. Hold it with protected pawns, use it to restrict, and when you are the one who is cramped, free yourself by exchanges and a prepared pawn break.',
      points: [
        '**Measure space by the pawns**, above all the centre pawns: how far forward, and which enemy squares they control.',
        '**More space**: keep the opponent cramped. Do not make exchanges that help them, and do not rush. A cramped position does not improve unless you let it.',
        '**Less space**: exchange pieces, and **prepare** a pawn break. Check the break concretely before you play it.',
        '**Restriction** is space applied to one piece. Count that piece’s squares. Pawns take squares away for good.',
        'A piece with one square left is one pawn move from being **trapped**.',
        'Space has a **price**: advanced pawns need defenders, and the squares behind them are empty.',
      ],
      exceptions: [
        'The rule about avoiding exchanges is a tendency. An exchange that wins something, removes a key defender or gives you an outpost is right whatever the space count.',
        'A cramped position with no weaknesses can be very hard to break down. Less space is uncomfortable, not lost.',
        'In an ending, space matters less and the weaknesses left behind by advanced pawns matter more.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'More space means a winning position.', reality: 'It means an easier game. To win you still have to turn the room into something concrete: a trapped piece, a weak pawn, an attack.' },
    { myth: 'When I am cramped I must break out immediately.', reality: 'A break that is not ready loses a pawn. Develop, exchange where you can, and play the break when it works.' },
    { myth: 'Pushing pawns always gains space.', reality: 'It gains space if the pawns can be supported. Otherwise it creates targets and leaves holes behind.' },
  ],
  takeaways: [
    'Count space by the pawns.',
    'More space: keep them cramped. Less space: exchange and prepare a break.',
    'Count an enemy piece’s squares; pawns take them away for good.',
    'Advanced pawns must be defended.',
  ],
  practice: { themes: ['space', 'trapped-piece'], count: 8, note: 'Quiet positions from practice games in which the best move is a pawn advance that gains room, followed by trapped pieces, which is where restriction ends. Before each advance, check that the pawn can be held on its new square.' },
  related: ['b2-m2-chains', 'b2-m2-bishops', 'b2-m2-outposts'],
});

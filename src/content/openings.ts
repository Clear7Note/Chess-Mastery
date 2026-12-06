/**
 * Opening Academy content: openings taught through the purpose of each move, not as lines to memorise.
 * Every move list is checked for legality, and every "this loses" claim is checked against Stockfish,
 * by scripts/validate-content.ts. Written by AI; not yet reviewed by a human coach.
 */
export interface OpeningMove { san: string; why: string; ann?: string[] }
export interface OpeningStudy {
  id: string; name: string; kind: 'opening' | 'trap'; firstMoves: string; summary: string;
  /** the study line from the starting position, each move with its reason */
  moves: OpeningMove[];
  ideas?: { white: string[]; black: string[] };
  structure?: string;
  /** what to do when the opponent leaves the line */
  whenTheyDeviate?: string;
  /** a typical error and its punishment: full move text from the start, and who should be clearly better afterwards */
  mistakes?: { title: string; line: string; point: string; better: 'w' | 'b'; by: number }[];
  moral?: string;
  /** the side whose moves the learner should practise (traps); openings can be practised from both sides */
  learnSide?: 'w' | 'b';
  concepts: string[];
}

export const OPENINGS: OpeningStudy[] = [
  {
    id: 'italian', name: 'The Italian Game', kind: 'opening', firstMoves: '1.e4 e5 2.Nf3 Nc6 3.Bc4', concepts: ['opening.development', 'opening.center', 'opening.king-safety'],
    summary: 'The most natural opening there is: centre pawn, knight, bishop, castle. A complete education in opening principles for both colours.',
    moves: [
      { san: 'e4', why: 'Takes space in the centre and opens lines for the queen and the f1 bishop.', ann: ['B:d5,f5', 'G:f1>c4'] },
      { san: 'e5', why: 'Black takes an equal share of the centre and opens the same lines.', ann: ['B:d4,f4'] },
      { san: 'Nf3', why: 'Develops with a threat: the knight attacks e5 and watches d4. Black has to respond to it.', ann: ['R:f3>e5', 'B:d4'] },
      { san: 'Nc6', why: 'Defends e5 by developing a piece, and adds a second guard to d4.', ann: ['G:c6>e5', 'B:d4'] },
      { san: 'Bc4', why: 'The bishop takes the diagonal that points at f7, the one square near Black’s king that only the king defends. White is now ready to castle.', ann: ['P:c4>f7', 'Y:f7'] },
      { san: 'Bc5', why: 'Black answers in kind: the bishop looks at f2 and takes a share of d4.', ann: ['P:c5>f2', 'B:d4'] },
      { san: 'c3', why: 'Prepares d4. If White can play d4 with support, the bishop on c5 will be hit and must move again. The cost: the b1 knight loses its best square.', ann: ['P:d2>d4', 'Y:c3'] },
      { san: 'Nf6', why: 'Develops and attacks e4, so White has no time to push d4 carelessly.', ann: ['R:f6>e4'] },
      { san: 'd3', why: 'Defends e4 solidly. White chooses the slow build-up and keeps d4 for later.', ann: ['G:d3>e4'] },
      { san: 'd6', why: 'Supports e5 and opens the c8 bishop.', ann: ['G:d6>e5', 'P:c8>g4'] },
      { san: 'O-O', why: 'The king leaves the centre and the rook comes towards it.', ann: ['G@g1'] },
      { san: 'O-O', why: 'Black does the same. Both sides have followed the same plan: centre, pieces, king.', ann: ['G@g8'] },
      { san: 'Re1', why: 'Supports e4 and frees f1, so the b1 knight can travel d2–f1–g3 to the kingside.', ann: ['G:e1>e4', 'P:b1>d2>f1>g3'] },
      { san: 'a6', why: 'A useful small move: the bishop gets a retreat on a7, safe from b4 and d4.', ann: ['P:c5>a7'] },
    ],
    ideas: {
      white: ['Prepare d4 with c3 and play it when it gains time or opens the centre in your favour.', 'Bring the b1 knight to the kingside by d2, f1 and g3.', 'Keep the light-squared bishop on its diagonal: after …Na5, step back to b5 or b3 rather than give it up.'],
      black: ['Give the c5 bishop a retreat with …a6 and …Ba7.', 'Challenge the c4 bishop with …Be6.', 'When fully developed, look for the freeing break …d5.', 'Play …h6 if the pin Bg5 would be annoying.'],
    },
    structure: 'Pawns on e4 and e5 face each other and nothing is exchanged early. The position stays closed until one side plays d4 or …d5, so there is time to place every piece first.',
    whenTheyDeviate: 'If your opponent plays something else, do not search your memory. Ask the three opening questions: can I develop a piece, do I control the centre, is my king safe? Then check what their move threatens.',
    mistakes: [
      { title: 'Attacking before developing', line: '1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.Ng5 Qxg5', point: 'With the black knight still on g8, the queen on d8 guards g5. The knight is simply taken. An attack needs more than one piece.', better: 'b', by: 300 },
    ],
  },
  {
    id: 'qgd', name: "The Queen's Gambit Declined", kind: 'opening', firstMoves: '1.d4 d5 2.c4 e6', concepts: ['opening.center', 'opening.development', 'opening.exceptions'],
    summary: 'White offers a wing pawn to loosen Black’s centre; Black holds firm. A slower, more strategic kind of game than 1.e4 e5.',
    moves: [
      { san: 'd4', why: 'Takes the centre. Unlike the e-pawn after 1.e4, this pawn is already protected by the queen.', ann: ['B:c5,e5', 'G:d1>d4'] },
      { san: 'd5', why: 'Stops e4 and claims an equal share.', ann: ['B:c4,e4'] },
      { san: 'c4', why: 'The gambit: White attacks d5 from the side. If Black takes, the d5 pawn has left the centre, and White wins the c4 pawn back without trouble (for example by e3 and Bxc4).', ann: ['R:c4>d5', 'Y:d5'] },
      { san: 'e6', why: 'Declined. A pawn now supports d5, so Black’s centre stays. The price is that the c8 bishop is shut in behind the e6 pawn.', ann: ['G:e6>d5', 'R@c8'] },
      { san: 'Nc3', why: 'Develops and adds a second attacker to d5.', ann: ['R:c3>d5'] },
      { san: 'Nf6', why: 'Develops and adds a second defender.', ann: ['G:f6>d5'] },
      { san: 'Bg5', why: 'Pins the knight to the queen. The knight is one of d5’s defenders, so the pressure on the centre grows. Note the order: the bishop comes out before e3 closes its diagonal.', ann: ['R:g5>f6>d8', 'Y:d5'] },
      { san: 'Be7', why: 'Breaks the pin calmly and prepares to castle.', ann: ['G:e7>f6'] },
      { san: 'e3', why: 'Opens the f1 bishop and supports d4. The dark-squared bishop is already outside the pawns.', ann: ['G:e3>d4', 'P:f1>d3'] },
      { san: 'O-O', why: 'King safe, before anything opens.', ann: ['G@g8'] },
      { san: 'Nf3', why: 'Completes the kingside development.', ann: ['B:e5'] },
      { san: 'Nbd7', why: 'The knight goes to d7, not c6, so that the c-pawn stays free to advance. It supports f6 and prepares …c5.', ann: ['P:c7>c5', 'G:d7>f6'] },
    ],
    ideas: {
      white: ['Keep the pressure on d5 and bring a rook to c1.', 'Choose the moment for cxd5 or for letting Black take on c4.', 'In the long run, aim for the e4 break or play on the queenside.'],
      black: ['Free the position with …c5, often after …dxc4.', 'Solve the c8 bishop: …b6 and …Bb7, or exchange it.', 'Trade a pair of minor pieces with …Ne4 to ease the cramp.'],
    },
    structure: 'White’s c- and d-pawns face Black’s d- and e-pawns. The tension between c4 and d5 is the heart of the opening: whoever releases it changes the pawn structure, so neither side hurries.',
    whenTheyDeviate: 'If Black takes on c4 early, do not rush to win the pawn back with the queen. Develop with e3 or e4 and recapture with the bishop.',
    mistakes: [
      { title: 'The Elephant Trap: a pin is not always real', line: '1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.Bg5 Nbd7 5.cxd5 exd5 6.Nxd5 Nxd5 7.Bxd8 Bb4+ 8.Qd2 Bxd2+ 9.Kxd2 Kxd8', point: 'White thought the f6 knight was pinned to the queen and grabbed a pawn. But the knight could move after all: Black gives up the queen, wins White’s queen back with a bishop check, and ends up a piece ahead. A pin against the queen can be broken; only a pin against the king is absolute.', better: 'b', by: 250 },
    ],
  },
  {
    id: 'london', name: 'The London System', kind: 'opening', firstMoves: '1.d4 d5 2.Bf4', concepts: ['opening.development', 'opening.transition'],
    summary: 'A set-up rather than a sequence: the same piece placement against almost anything. Popular because the ideas matter more than the move order.',
    moves: [
      { san: 'd4', why: 'Centre first.', ann: ['B:c5,e5'] },
      { san: 'd5', why: 'Black matches it.', ann: ['B:c4,e4'] },
      { san: 'Bf4', why: 'The signature move. The bishop comes out before e3, so it will not be shut in behind its own pawns.', ann: ['G:c1>f4', 'B:e5'] },
      { san: 'Nf6', why: 'Natural development; the knight watches e4.', ann: ['B:e4'] },
      { san: 'e3', why: 'Supports d4 and opens the f1 bishop. White is building a small, solid triangle of pawns.', ann: ['G:e3>d4', 'P:f1>d3'] },
      { san: 'e6', why: 'Opens the f8 bishop.', ann: ['P:f8>d6'] },
      { san: 'Nf3', why: 'Develops, guards d4 and prepares to use e5 as an outpost.', ann: ['Y:e5'] },
      { san: 'c5', why: 'The standard way to fight a d-pawn centre: attack d4 from the side.', ann: ['R:c5>d4'] },
      { san: 'c3', why: 'Supports d4. If Black exchanges, White recaptures with a pawn and keeps a pawn on d4.', ann: ['G:c3>d4'] },
      { san: 'Nc6', why: 'More pressure on d4.', ann: ['R:c6>d4'] },
      { san: 'Nbd2', why: 'The knight cannot go to c3, which is taken by the pawn, so it develops to d2 where it supports f3 and the e4 square.', ann: ['G:d2>f3', 'B:e4'] },
      { san: 'Bd6', why: 'Black offers to exchange White’s best piece.', ann: ['R:d6>f4'] },
      { san: 'Bg3', why: 'White keeps the bishop. If Black takes on g3, hxg3 opens the h-file for the rook, so the exchange is not free.', ann: ['P:h2>g3', 'Y:h1'] },
      { san: 'O-O', why: 'Black completes development.', ann: ['G@g8'] },
      { san: 'Bd3', why: 'The bishop takes aim at h7. With Ne5 to follow, White has a ready-made attacking set-up.', ann: ['P:d3>h7', 'Y:e5'] },
    ],
    ideas: {
      white: ['Plant a knight on e5, supported by the d4 pawn.', 'Aim the d3 bishop and the queen at the kingside.', 'Play the e4 break when the pieces are ready.'],
      black: ['Hit d4 with …c5 and …Nc6.', 'Use …Qb6 to attack b2, the pawn the c1 bishop no longer defends.', 'Exchange the f4 bishop with …Bd6 when it costs nothing.'],
    },
    structure: 'White’s pawns on c3, d4 and e3 form a solid triangle. It is hard to break, but it is also slow: White must find active squares for the pieces or the position becomes passive.',
    whenTheyDeviate: 'Because the London is a set-up, small changes of move order rarely matter. The one thing to watch for is an early …Qb6 against b2.',
    mistakes: [
      { title: 'The poisoned b-pawn', line: '1.d4 d5 2.Bf4 c5 3.e3 Qb6 4.Nc3 Qxb2 5.Nxd5', point: 'Black spent three moves winning a pawn with the queen while no other piece was developed. After Nxd5 the threat of Nc7+, forking king and rook, wins material. Pawn-hunting with the queen in the opening usually costs more than it gains.', better: 'w', by: 250 },
    ],
  },
  {
    id: 'scholars-mate', name: "Scholar's Mate and how to stop it", kind: 'trap', learnSide: 'b', firstMoves: '1.e4 e5 2.Bc4 Nc6 3.Qh5', concepts: ['opening.danger', 'awareness.threats'],
    summary: 'The first trap everyone meets. Stopping it is easy once you ask what the queen move threatens.',
    moves: [
      { san: 'e4', why: 'A normal start.' },
      { san: 'e5', why: 'A normal reply.' },
      { san: 'Bc4', why: 'The bishop points at f7.', ann: ['P:c4>f7', 'Y:f7'] },
      { san: 'Nc6', why: 'Development. So far nothing is wrong.' },
      { san: 'Qh5', why: 'The queen joins the bishop against f7 and also attacks e5. The threat is Qxf7 mate. Every move in chess should start with the question: what does this threaten?', ann: ['R:h5>f7', 'R:c4>f7', 'R:h5>e5', 'Y:f7'] },
      { san: 'g6', why: 'Blocks the queen’s line to f7 and attacks the queen, so Black defends and gains time at once.', ann: ['G:g6>h5', 'G:f7'] },
      { san: 'Qf3', why: 'White renews the mate threat on f7.', ann: ['R:f3>f7', 'R:c4>f7'] },
      { san: 'Nf6', why: 'Blocks again, this time by developing a piece. Black is now ahead in development, and White’s queen stands on the square the g1 knight wanted.', ann: ['G@f6', 'R@f3'] },
    ],
    moral: 'The early queen attack only works against someone who does not look at threats. Met calmly, it loses time: Black develops with every defensive move.',
    mistakes: [
      { title: 'Developing without looking', line: '1.e4 e5 2.Bc4 Nc6 3.Qh5 Nf6 4.Qxf7#', point: 'A natural developing move, attacking the queen, and it loses on the spot. Two pieces attacked f7; only the king defended it.', better: 'w', by: 5000 },
    ],
  },
  {
    id: 'legal', name: "Légal's Mate", kind: 'trap', learnSide: 'w', firstMoves: '1.e4 e5 2.Nf3 d6 3.Bc4 Bg4', concepts: ['tactics.pin', 'opening.danger'],
    summary: 'A queen sacrifice that is not really a sacrifice. It shows why a pin against the queen is only as strong as what happens if the pinned piece moves anyway.',
    moves: [
      { san: 'e4', why: 'Centre.' },
      { san: 'e5', why: 'Centre.' },
      { san: 'Nf3', why: 'Develops with an attack on e5.', ann: ['R:f3>e5'] },
      { san: 'd6', why: 'Defends e5 with a pawn. Solid, but it shuts in the f8 bishop.', ann: ['G:d6>e5'] },
      { san: 'Bc4', why: 'The bishop aims at f7.', ann: ['P:c4>f7'] },
      { san: 'Bg4', why: 'Pins the knight to the queen: if the knight moves, the bishop can take the queen.', ann: ['R:g4>f3>d1'] },
      { san: 'Nc3', why: 'Development. White now has three pieces out to Black’s one.', ann: ['G@c3', 'G@f3', 'G@c4'] },
      { san: 'g6', why: 'A slow move. Black is behind in development and the king is still in the centre, the conditions under which tactics appear.', ann: ['R@e8'] },
      { san: 'Nxe5', why: 'The pinned knight moves anyway. If Black takes the queen, three white minor pieces deliver mate. If Black takes the knight instead, White’s queen takes the bishop on g4 and White has won a pawn.', ann: ['R:f3>e5', 'P:c4>f7', 'Y:f7,d5'] },
      { san: 'Bxd1', why: 'Black takes the queen and walks into it.', ann: ['R:g4>d1'] },
      { san: 'Bxf7+', why: 'Check. The king has only one square.', ann: ['R:c4>f7', 'Y:e7'] },
      { san: 'Ke7', why: 'Forced.' },
      { san: 'Nd5#', why: 'Mate. The knights and the bishop cover every square around the king.', ann: ['R:d5>e7', 'B:d6,f6,e6,d8,e8,f8,d7,f7'] },
    ],
    moral: 'Before relying on a pin against the queen, ask what happens if the pinned piece simply moves with a threat. And count development: White had three pieces in play against one.',
  },
  {
    id: 'fried-liver', name: 'The Fried Liver warning', kind: 'trap', learnSide: 'b', firstMoves: '1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.Ng5', concepts: ['opening.danger', 'opening.king-safety'],
    summary: 'When White attacks f7 twice on move four, one natural recapture lets the knight sacrifice itself to drag the black king into the open.',
    moves: [
      { san: 'e4', why: 'Centre.' },
      { san: 'e5', why: 'Centre.' },
      { san: 'Nf3', why: 'Attacks e5.' },
      { san: 'Nc6', why: 'Defends e5.' },
      { san: 'Bc4', why: 'Aims at f7.', ann: ['P:c4>f7'] },
      { san: 'Nf6', why: 'The Two Knights Defence. Active, but it allows White’s next move, because the queen no longer guards g5.', ann: ['R:f6>e4'] },
      { san: 'Ng5', why: 'A second attacker on f7. This breaks the rule about moving a piece twice, but it creates a threat Black must meet exactly.', ann: ['R:g5>f7', 'R:c4>f7', 'Y:f7'] },
      { san: 'd5', why: 'The only good defence: the pawn blocks the bishop’s diagonal.', ann: ['G:d5>c4'] },
      { san: 'exd5', why: 'White takes. Now Black must choose how to continue.', ann: ['R:d5>c6'] },
      { san: 'Na5', why: 'The main move. Black does not recapture; instead the knight attacks the bishop and Black gets active play for the pawn.', ann: ['G:a5>c4'] },
    ],
    moral: 'Know one safe answer to 4.Ng5: play …d5, and after exd5 play …Na5 rather than recapturing with the knight.',
    mistakes: [
      { title: 'The natural recapture', line: '1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.Ng5 d5 5.exd5 Nxd5 6.Nxf7 Kxf7 7.Qf3+ Ke6 8.Nc3', point: 'After 5…Nxd5 White can sacrifice the knight on f7. The black king is pulled to e6 in the middle of the board, defending a pinned knight, with White’s pieces arriving one by one. It is not a forced win, but it is very hard to defend in practice.', better: 'w', by: 30 },
    ],
  },
];

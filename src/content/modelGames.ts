/**
 * Model games: short classics annotated for the 1000–1200 player, with "what would you play?" moments.
 * Moves are checked for legality and the claims in the notes against Stockfish by scripts/validate-content.ts.
 * The games themselves are historical and in the public domain. The notes are written by AI and have not
 * yet been reviewed by a human coach.
 */
export interface GameNote {
  /** number of the half-move this note belongs to (1 = White's first move) */
  ply: number;
  text: string;
  ann?: string[];
  /** ask the learner to find this move before it is shown */
  guess?: { prompt: string; concept: string };
  /** a line that was not played, starting from the position BEFORE this move (kind 'instead') or AFTER it (kind 'then') */
  side?: { label: string; kind: 'instead' | 'then'; line: string; text: string; better?: 'w' | 'b'; by?: number };
}
export interface ModelGame {
  id: string; title: string; white: string; black: string; where: string; result: '1-0' | '0-1' | '1/2-1/2';
  theme: string; concepts: string[]; intro: string; moves: string; notes: GameNote[]; takeaways: string[];
}

export const MODEL_GAMES: ModelGame[] = [
  {
    id: 'opera', title: 'The Opera Game', white: 'Paul Morphy', black: 'Duke of Brunswick and Count Isouard', where: 'Paris, 1858', result: '1-0',
    theme: 'Development and open lines', concepts: ['opening.development', 'opening.king-safety', 'tactics.pin', 'activity.coordination'],
    intro: 'Played in a box at the Paris opera during a performance. In seventeen moves Morphy shows what development means: every one of his pieces takes part, while two of Black’s never move.',
    moves: '1.e4 e5 2.Nf3 d6 3.d4 Bg4 4.dxe5 Bxf3 5.Qxf3 dxe5 6.Bc4 Nf6 7.Qb3 Qe7 8.Nc3 c6 9.Bg5 b5 10.Nxb5 cxb5 11.Bxb5+ Nbd7 12.O-O-O Rd8 13.Rxd7 Rxd7 14.Rd1 Qe6 15.Bxd7+ Nxd7 16.Qb8+ Nxb8 17.Rd8#',
    notes: [
      { ply: 4, text: 'Black defends e5 with a pawn. It is solid, but the bishop on f8 is now shut in behind it.', ann: ['G:d6>e5', 'R@f8'] },
      { ply: 6, text: 'The pin looks active, but it costs time. After White’s next move Black has to give the bishop up for the knight, or lose a pawn.', ann: ['R:g4>f3'],
        side: { label: 'Why Black cannot simply recapture on e5', kind: 'then', line: 'dxe5 dxe5 Qxd8+ Kxd8 Nxe5', text: 'If Black takes back on e5 at once, the queens come off, the knight is no longer pinned, and it takes the e5 pawn.', better: 'w', by: 150 } },
      { ply: 8, text: 'So Black exchanges. A developed bishop has gone for a knight, and White’s queen recaptures with a developing move.' },
      { ply: 11, text: 'Development with a threat: Qxf7 would be mate. Two pieces are out and both aim at f7.', ann: ['R:c4>f7', 'R:f3>f7', 'Y:f7'] },
      { ply: 12, text: 'It blocks the queen and develops a piece, which looks ideal. But it overlooks White’s reply. The engine prefers 6…Qf6 or 6…Qd7, which keep f7 and b7 covered.' },
      { ply: 13, text: 'A double attack by one move of the queen. Together with the bishop it hits f7, and on its own it hits b7. Black cannot cover both comfortably.', ann: ['R:c4>f7', 'R:b3>b7', 'Y:f7,b7'],
        guess: { prompt: 'Black has just developed the knight to f6. Find the move that attacks two weak points at once.', concept: 'tactics.fork' } },
      { ply: 14, text: 'The queen defends f7 and prepares to meet Qxb7 with …Qb4+, trading queens. The cost is high: the queen now stands in front of the f8 bishop, so Black’s kingside cannot develop.', ann: ['G:e7>f7', 'R@f8'] },
      { ply: 15, text: 'The famous decision. Taking on b7 wins a pawn, and the engine even rates it slightly higher. But after 8…Qb4+ the queens come off and Black can breathe. Morphy keeps the queens on and brings another piece out: against a position this cramped, the attack is worth more than a pawn.', ann: ['G@c3'],
        side: { label: 'The pawn Morphy declined', kind: 'instead', line: 'Qxb7 Qb4+ Qxb4 Bxb4+', text: 'White is a clear pawn up with the bishop pair, but the queens are gone and Black has developed a piece with check. Winning, though a long game.', better: 'w', by: 150 } },
      { ply: 16, text: 'The pawn frees the queen to guard b7 along the rank and takes d5 and b5 away from the white knight.' },
      { ply: 17, text: 'The knight is pinned to the queen. Count the pieces in play: White has four and can castle on either side. Black has a queen and a knight, and the f8 bishop cannot move.', ann: ['R:g5>f6', 'Y:e7'] },
      { ply: 18, text: 'Black tries to drive the bishop away. But a pawn move develops nothing, and with the king in the centre it invites a sacrifice that opens lines. Developing with 9…Na6 was better.' },
      { ply: 19, text: 'A knight for two pawns and open lines to the king. Retreating the bishop would have let Black untangle; the engine sees almost nothing for White after 10.Be2.', ann: ['R:c3>b5', 'Y:e8'],
        guess: { prompt: 'The bishop is attacked. White is far ahead in development and the black king is still in the centre. What would you play?', concept: 'opening.development' } },
      { ply: 21, text: 'Check. Whichever piece blocks will be pinned.', ann: ['R:b5>e8'] },
      { ply: 22, text: 'Now one knight is pinned to the king and the other to the queen. Black’s pieces are tied to one another.', ann: ['R:b5>d7', 'R:g5>f6', 'Y:e8,e7'] },
      { ply: 23, text: 'One move, two jobs: the king is safe and the rook arrives on the d-file with an attack on the pinned knight.', ann: ['G:d1>d7', 'Y:d7'],
        guess: { prompt: 'The knight on d7 is pinned to the king. How does White bring another attacker against it while improving the king?', concept: 'opening.king-safety' } },
      { ply: 24, text: 'Black adds a defender to d7.' },
      { ply: 25, text: 'Removing the defender. White gives a rook for the knight because the other rook is ready to take its place, and the piece that recaptures becomes pinned in turn.', ann: ['R:d1>d7'],
        guess: { prompt: 'The pinned knight on d7 is attacked twice and Black has just defended it again. White still has a rook waiting on h1. How do you keep the attack going?', concept: 'tactics.remove-defender' } },
      { ply: 27, text: 'The last piece arrives. The rook on d7 is pinned to the king and attacked twice. Compare the armies: every white piece is working, while Black’s bishop on f8 and rook on h8 have not moved.', ann: ['R:d1>d7', 'R:b5>d7', 'R@f8,h8'] },
      { ply: 28, text: 'The queen steps aside so that the f6 knight is no longer pinned and can defend d7. It also offers an exchange of queens.' },
      { ply: 29, text: 'White takes with check, and the knight recaptures. That knight is now all that stands on the d-file between the white rook and d8.', ann: ['P:d1>d8', 'Y:d7'] },
      { ply: 31, text: 'The queen gives itself up to pull the knight off the d-file. The king has no square, so the knight must take.', ann: ['R:b3>b8', 'Y:d8'],
        guess: { prompt: 'The knight on d7 is all that blocks the d-file. Find the forcing move that makes it leave.', concept: 'tactics.back-rank' } },
      { ply: 33, text: 'Checkmate with the last two pieces. White is a queen and a knight down and it does not matter: everything that is left is in the attack.', ann: ['R:d8>e8', 'G:g5>d8'],
        guess: { prompt: 'Finish the game.', concept: 'endgame.mating-patterns' } },
    ],
    takeaways: [
      'Development is counted in pieces that are working. Morphy used all of his; Black’s f8 bishop and h8 rook never moved.',
      'When you are ahead in development and the enemy king is in the centre, open lines, even at the cost of material.',
      'The best developing moves do two things at once: 7.Qb3 made two threats; 12.O-O-O made the king safe and attacked d7.',
      'A pinned piece is a poor defender. Most of the combination works because Black’s knights could not move.',
    ],
  },
  {
    id: 'reti-tartakower', title: 'Mate in eleven moves', white: 'Richard Réti', black: 'Savielly Tartakower', where: 'Vienna, 1910', result: '1-0',
    theme: 'Double check', concepts: ['tactics.double-check', 'tactics.discovered', 'opening.danger', 'awareness.forcing-moves'],
    intro: 'A casual game between two of the strongest players of their time. Black opens the centre one move too early and takes a piece that seems to be free.',
    moves: '1.e4 c6 2.d4 d5 3.Nc3 dxe4 4.Nxe4 Nf6 5.Qd3 e5 6.dxe5 Qa5+ 7.Bd2 Qxe5 8.O-O-O Nxe4 9.Qd8+ Kxd8 10.Bg5+ Kc7 11.Bd8#',
    notes: [
      { ply: 2, text: 'The Caro-Kann Defence: Black prepares …d5 with a pawn behind it.' },
      { ply: 9, text: 'An unusual square for the queen so early. It supports the knight on e4 and clears the way for castling on the queenside.', ann: ['G:d3>e4', 'P:e1>c1'] },
      { ply: 10, text: 'Black opens the centre with the king still on e8 and only one piece developed. Quiet development, 5…Nxe4 or 5…Nbd7, was sounder.', ann: ['R@e8'] },
      { ply: 12, text: 'The point of Black’s play: a check that also attacks e5, so the pawn comes back.', ann: ['R:a5>e1', 'R:a5>e5'] },
      { ply: 14, text: 'Material is level again. But the black queen has moved twice while White developed, and it now stands on the same open file as its own king. The knight on e4 is attacked twice, defended once, and pinned to the white king.', ann: ['R:e5>e4', 'R:f6>e4', 'G:d3>e4', 'Y:e1'] },
      { ply: 15, text: 'The only good move, and a trap. Castling breaks the pin on the knight, puts the rook on the open d-file and leaves the knight looking free to take.', ann: ['G:d1>d8', 'Y:e4'],
        guess: { prompt: 'Your knight on e4 is attacked twice, defended once, and pinned to your king. What would you play?', concept: 'opening.king-safety' },
        side: { label: 'What if the queen takes the knight?', kind: 'then', line: 'Qxe4 Re1', text: 'The rook pins the queen to the king on the open e-file. Black gets only a rook for it.', better: 'w', by: 200 } },
      { ply: 16, text: 'Black counts attackers and defenders, finds two against one, and takes. The count was right and the move loses: counting does not see checks. 8…Be7 kept Black in the game.' },
      { ply: 17, text: 'A queen sacrifice that drags the king onto the d-file, where the rook is waiting behind the bishop.', ann: ['R:d3>d8', 'P:d1>d8'],
        guess: { prompt: 'Black has just taken your knight. Look at every check before anything else. What do you play?', concept: 'awareness.forcing-moves' } },
      { ply: 18, text: 'The only legal move.' },
      { ply: 19, text: 'Double check. The bishop checks from g5, and by leaving d2 it uncovers the rook on d1. Two checks at once cannot be blocked or captured away: the king has to move.', ann: ['R:g5>d8', 'R:d1>d8'],
        guess: { prompt: 'The king has been pulled to d8. Find the move that gives check with two pieces at once.', concept: 'tactics.double-check' },
        side: { label: 'The other king move', kind: 'then', line: 'Ke8 Rd8#', text: 'Stepping back to e8 is mate as well: the rook is protected by the bishop.', better: 'w', by: 5000 } },
      { ply: 21, text: 'Checkmate. The bishop is protected by the rook and covers b6; the rook covers the d-file; Black’s own pieces fill the remaining squares.', ann: ['R:d8>c7', 'G:d1>d8'],
        guess: { prompt: 'Finish it.', concept: 'endgame.mating-patterns' } },
    ],
    takeaways: [
      'Opening the centre helps the side that is better developed. Black did it with one piece out and the king on e8.',
      'Counting attackers and defenders is necessary, not sufficient. Before taking a “free” piece, look at every check the opponent has afterwards.',
      'A double check can only be answered by a king move, which is what makes it so strong.',
      'A piece that moves away with check gives the piece behind it a free move: that is the engine of every discovered attack.',
    ],
  },
  {
    id: 'greco', title: 'The price of an early f-pawn move', white: 'Gioachino Greco', black: 'Unknown opponent', where: 'Published by Greco in 1625', result: '1-0',
    theme: 'The exposed king', concepts: ['opening.danger', 'opening.king-safety', 'tactics.discovered', 'awareness.forcing-moves'],
    intro: 'Four centuries old and still the clearest warning there is. Black moves the f-pawn to win a pawn on the other side of the board, and is mated in eight moves by a bishop and a pawn.',
    moves: '1.e4 b6 2.d4 Bb7 3.Bd3 f5 4.exf5 Bxg2 5.Qh5+ g6 6.fxg6 Nf6 7.gxh7+ Nxh5 8.Bg6#',
    notes: [
      { ply: 4, text: 'The bishop looks down the long diagonal at e4 and, beyond it, g2.', ann: ['P:b7>g2', 'R:b7>e4'] },
      { ply: 5, text: 'White defends e4 by developing a piece.', ann: ['G:d3>e4'] },
      { ply: 6, text: 'Black attacks e4 a second time. If White takes, the bishop’s diagonal opens and g2 falls. But moving the f-pawn opens another diagonal: the one from h5 to the black king.', ann: ['R:f5>e4', 'Y:h5,g6,f7'] },
      { ply: 7, text: 'White accepts. The pawn that used to shelter the king from the h5 side has left f7 and has now been taken.', ann: ['Y:h5,g6,f7', 'R@e8'],
        guess: { prompt: 'Black has pushed the f-pawn to attack e4. What would you play?', concept: 'opening.danger' } },
      { ply: 8, text: 'Consistent, and the engine thinks nothing else is better: the rook on h1 is trapped. White, however, has a faster idea than saving a rook.', ann: ['R:g2>h1'] },
      { ply: 9, text: 'Check on the opened diagonal. The king cannot step to f7, so the only legal reply is to block with the g-pawn.', ann: ['R:h5>e8'],
        guess: { prompt: 'Your rook on h1 is attacked. Before you defend it, look at every check. What do you play?', concept: 'awareness.forcing-moves' } },
      { ply: 11, text: 'The pawn recaptures and now stands between the queen and the king. Whenever it moves, it will uncover a check.', ann: ['P:h5>e8', 'Y:g6'],
        guess: { prompt: 'The g-pawn has blocked the check. How do you keep the attack going?', concept: 'tactics.discovered' } },
      { ply: 12, text: 'Attacking the queen is a natural reflex, and it loses at once. The only defence was 6…Bg7, which gives the king the f8 square. White would still be clearly better, but there would be no mate.', ann: ['R:f6>h5'],
        side: { label: 'The defence Black missed', kind: 'instead', line: 'Bg7 gxh7+ Kf8', text: 'With the bishop on g7 the king has f8. White wins material and keeps a strong attack, but the game goes on.', better: 'w', by: 110 } },
      { ply: 13, text: 'Discovered check from the queen. Nothing can block and the king has no square, so Black has to take the queen.', ann: ['R:h5>e8', 'G:g6>h7'],
        guess: { prompt: 'Your queen is attacked by the knight. Is there anything stronger than moving it?', concept: 'tactics.discovered' } },
      { ply: 15, text: 'Checkmate by a bishop, with the king walled in by its own unmoved pieces. White is a queen down.', ann: ['R:g6>e8', 'R@d8,f8,d7,e7'],
        guess: { prompt: 'Black took the queen. Finish the game.', concept: 'endgame.mating-patterns' } },
    ],
    takeaways: [
      'The f-pawn is part of the king’s shelter. Moving it early opens the diagonal from h5 (or h4) to the king.',
      'Black’s real mistake was 3…f5, not the capture on g2: once the diagonal was open, every line was bad.',
      'Checks first. On move five White ignored the attacked rook because a check was available, and the check won the game.',
      'Material is a means, not the goal. White gave up a rook’s safety and then the queen, because mate ends the game.',
    ],
  },
];

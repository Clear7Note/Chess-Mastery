import { b, defineLesson } from './_dsl';

export default defineLesson({
  id: 'b3-m2-central-breaks', band: 3, module: 'b3-m2', order: 4,
  title: 'Central pawn breaks: opening the position on your terms',
  summary: 'Pawns that stand face to face cannot move, and pieces behind them have nowhere to go. A pawn break is the move that changes that: one pawn attacks an enemy pawn and offers an exchange. Learn to find the breaks in a structure, to prepare them, and to know whose pieces an open centre will help.',
  objectives: [
    'Find the pawn breaks available to each side in a fixed pawn structure',
    'Keep your own break pawn free: do not put a piece in front of it',
    'Use a break to create a target, and bring pieces to bear on it without falling for the tactics around it',
    'Free a cramped position with the break that lets your worst piece out',
    'Open the centre when you are ahead in development, and meet an early wing attack with a break in the centre',
  ],
  concepts: ['strategy.central-breaks', 'structure.chains', 'opening.center'],
  prerequisites: ['b3-m2-majorities'],
  minutes: 30, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'Locked pawns and the key', orient: 'b',
      fen: '1.e4 e6 2.d4 d5 3.e5',
      beats: [
        b('The Advance variation of the French Defence, after three moves. In the centre, a white pawn on e5 faces a black pawn on e6, and a white pawn on d4 stands beside a black one on d5. None of the four can move forward. This is a **locked centre**.', 'R:e5', 'R:e6', 'Y:d4', 'Y:d5'),
        b('White’s pawns reach further up the board, so White has more space, and Black’s pieces are short of room: look at the bishop on c8 behind its own pawn.', 'R:c8'),
        b('A position like this does not open by itself. It opens when a pawn from the next file attacks one of the locked pawns and offers an exchange. That move is called a **pawn break**, or a lever.'),
        b('Black has two of them here. The c-pawn can go to c5 and attack d4, the **base** of White’s chain. The f-pawn can go to f6 and attack e5, the **head**.', 'G:c7>c5', 'G:c5>d4', 'B:f7>f6', 'B:f6>e5'),
        b('Almost every plan in a closed position is the preparation of a break, or the prevention of one. If you cannot say what your break is, you do not have a plan yet.'),
      ],
    },
    {
      kind: 'candidates', title: 'Which pawn, and when', orient: 'b',
      prompt: 'You are Black. Compare three moves.',
      moves: [
        { san: 'c5', verdict: 'best', text: 'The break against the base of the chain, played at once. If White ever takes on c5 his centre falls apart; if he does not, the pawn on d4 becomes a target that Black’s queen and knights can attack.', line: 'c5 c3 Nc6 Nf3 Qb6', ann: ['G:c7>c5', 'R:d4'] },
        { san: 'Nc6', verdict: 'inferior', text: 'A developing move that looks natural and gets in the way. The knight now stands in front of the c-pawn, and the break against d4 cannot be played. A piece in front of your break pawn is one of the most common ways to spoil a French or a Queen’s Gambit.', line: 'Nc6 Nf3 f6 Bd3', ann: ['R:c6', 'Y:c7'] },
        { san: 'f6', verdict: 'inferior', text: 'The other break, at the wrong time. It attacks the head of the chain, where White is strongest, and it loosens the squares around Black’s king before a single piece is out. This break belongs later, after c5 and after development.', line: 'f6 Bd3 Qd7 Nf3', ann: ['R:f7>f6', 'Y:e8'] },
      ],
    },
    {
      kind: 'sequence', title: 'The target appears', orient: 'b',
      beats: [b('Watch what the break does over the next few moves. Count the black pieces that come to bear on d4.')],
      moves: [
        { san: 'c5', text: 'The lever.', ann: ['G:c5>d4'] },
        { san: 'c3', text: 'White supports the base with another pawn, so that he can take back on d4 with a pawn.', ann: ['G:c3>d4'] },
        { san: 'Nc6', text: 'Now the knight comes out, behind the pawn and not in front of it. Second attacker.', ann: ['G:c6>d4'] },
        { san: 'Nf3', text: 'A second defender.', ann: ['B:f3>d4'] },
        { san: 'Qb6', text: 'Third attacker, and the queen also looks at b2.', ann: ['G:b6>d4', 'G:b6>b2'] },
        { san: 'Bd3', text: 'A natural developing move, and a well-known inaccuracy: the bishop has just blocked the queen’s defence of d4.', ann: ['R:d3', 'Y:d1'] },
        { san: 'cxd4', text: 'Black exchanges.' },
        { san: 'cxd4', text: 'White takes back. Count now: the pawn on d4 is attacked by a knight and a queen, and defended by a knight and, behind the bishop, nothing.', ann: ['R:c6>d4', 'R:b6>d4', 'B:f3>d4'] },
      ],
    },
    {
      kind: 'move', title: 'Two attackers, one defender?', orient: 'b',
      prompt: 'You are Black. The pawn on d4 looks as if it can be taken. Calculate before you take, and then find the best move.',
      accept: [{ san: 'Bd7', text: 'A quiet developing move with a point. Taking on d4 at once failed to a bishop check on b5; now that square is covered, the capture is a real threat, and White has to spend a move on it.', grade: 'best' }],
      wrong: [
        { san: 'Nxd4', text: 'This is the trap. The knights are exchanged, the queen takes the pawn, and the bishop gives check from b5. The check has to be answered, and the white queen takes yours.', tag: 'tactical-oversight', line: 'Nxd4 Nxd4 Qxd4 Bb5+ Bd7 Bxd7+ Kxd7 Qxd4' },
        { san: 'Nge7', text: 'Development, but it does nothing about d4, and White uses the move to defend the pawn properly with his knight. The pressure the break created has been allowed to fade.', tag: 'missed-plan', line: 'Nge7 Nc3 Bd7 Bc2' },
      ],
      otherwise: 'First see why the pawn cannot be taken yet: after the exchanges on d4, which white piece gives check? Then find the developing move that covers that square.',
      hints: ['After the knights come off and the queen takes on d4, your queen and king stand on squares the white bishop can use.', 'The check comes on b5. Which developing move guards b5?', 'Bd7.'],
      check: 'unique',
      ex: {
        quick: 'The bishop covers b5, and now the capture on d4 is a real threat.',
        purpose: 'To keep the pressure the break has created, without walking into the tactic.',
        opponent: 'White would like one free move to defend d4 with his knight from c3. He must be made to use it on the threat.',
        pattern: 'Queen on b6, knight on c6 and a pawn exchange on d4 in the French: check for the bishop check on b5 before taking.',
        thinking: 'A break makes a target. Then count attackers and defenders, as you learned in the first stage, and before taking, run the one-move-further check from the last module.',
        tactics: 'Nxd4 Nxd4 Qxd4 Bb5+ wins the queen by discovered attack: the bishop moves away with check and uncovers the white queen.',
      },
    },
    {
      kind: 'explain', title: 'The freeing break', orient: 'b',
      fen: '1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.Bg5 Be7 5.e3 O-O 6.Nf3 Nbd7 7.Rc1 c6 8.Bd3 dxc4 9.Bxc4 Nd5 10.Bxe7 Qxe7 11.O-O Nxc3 12.Rxc3',
      beats: [
        b('A different opening, the Queen’s Gambit Declined, after a series of exchanges. Material is level. Black’s position is solid, and it has one problem.'),
        b('The bishop on c8 has no move that does anything. Its own pawns on e6 and c6 shut it in, and the knight on d7 stands in its way.', 'R:c8', 'Y:e6', 'Y:c6', 'Y:d7'),
        b('A cramped position is cured by a break. Black has two here: the e-pawn can go to e5, or the c-pawn to c5. Either one attacks the white pawn on d4 and, when pawns are exchanged, opens a diagonal for the bishop.', 'G:e6>e5', 'G:c6>c5'),
        b('This is called a **freeing break**. Capablanca made this particular one famous: he exchanged two pairs of minor pieces first, so that the break could not be stopped, and only then played it.'),
      ],
    },
    {
      kind: 'candidates', title: 'Let the bishop out', orient: 'b',
      prompt: 'You are Black. Your bishop on c8 is the worst piece on the board. Compare three pawn moves.',
      moves: [
        { san: 'e5', verdict: 'best', text: 'The freeing break. The pawn attacks d4 and, whichever way the pawns are exchanged, the diagonal from c8 opens and the knight gets a square. Black’s one problem is solved.', line: 'e5 Bb3 exd4 exd4', ann: ['G:e6>e5', 'G:c8>g4'] },
        { san: 'c5', verdict: 'good', text: 'The other break. It also challenges d4 and gives the bishop a future on b7 after the b-pawn moves. The engine sees very little between the two.', line: 'c5 Bb5 cxd4 Qxd4', ann: ['G:c6>c5'] },
        { san: 'f5', verdict: 'mistake', text: 'A pawn move in the centre that is not a break at all: it attacks nothing. It gives up the e5 square for ever, because no black pawn can now guard it, leaves the pawn on e6 backward, and shuts the bishop in more firmly than before.', line: 'f5 Qb3 Nf6 Rcc1', ann: ['R:f7>f5', 'Y:e5', 'R:e6'] },
      ],
    },
    {
      kind: 'explain', title: 'Whom does an open centre help?',
      fen: 'r1bq1rk1/p2pbppp/1pp2n2/n7/3PP3/2NB1N2/PP3PPP/R1BQ1RK1 w - - 0 11',
      beats: [
        b('A break opens lines. Open lines help the side whose pieces are ready to use them. So before any break, ask the question from the first lesson of this module: whose pieces are ready, and whose are not?'),
        b('This position is from a practice game. White has castled, has three pieces out, and has two pawns side by side in the centre. Black has castled and has three pieces out as well, but look at where they are, and at his queenside.', 'G:d4', 'G:e4'),
        b('His d-pawn has not moved, so the bishop on c8 is shut in and the rook on a8 behind it. His knight stands on the edge of the board. Three black pieces are taking no part in the game.', 'R:c8', 'R:a8', 'R:a5', 'Y:d7'),
        b('If Black gets one quiet move he plays his d-pawn two squares forward and catches up. White has the dynamic advantage, and you know what that means: use it now. Here the way to use it is a pawn break.'),
      ],
    },
    {
      kind: 'move', title: 'Break before he catches up',
      prompt: 'You are White. Your pieces are ready and three of Black’s are not, and you have two centre pawns ready to advance. Open the position before Black can play his d-pawn forward.',
      accept: [
        { san: 'd5', text: 'The pawn offers itself to stop Black’s own d-pawn in its tracks. If Black takes, the e-pawn goes to e5 with an attack on the knight, and then the knight on c3 takes back on d5 with every white piece in play and Black’s queenside still asleep.', grade: 'best' },
        { san: 'e5', text: 'This also gains space and drives the knight away, and the engine rates it nearly as highly. But it leaves Black the d5 square for his knight. The d-pawn first is more exact: it takes that square away.', grade: 'good' },
      ],
      wrong: [
        { san: 'Bg5', text: 'A developing move, but Black replies by pushing his d-pawn two squares, and his bishop and rook can breathe. The moment for the break has gone.', tag: 'pawn-break', line: 'Bg5 d5 e5 Ne8' },
        { san: 'Bf4', text: 'The same story: Black gets his d-pawn to d5 and the centre is closed with his pieces free to come out behind it.', tag: 'pawn-break', line: 'Bf4 d5 e5 Nh5' },
      ],
      otherwise: 'That gives Black the one quiet move he needs to push his d-pawn. Which of your centre pawns can advance now and stop it?',
      hints: ['Black wants to play his d-pawn to d5. Can you put something on that square first?', 'A pawn can go there. If it is taken, your e-pawn advances with an attack on the knight.', 'd5.'],
      reply: { move: 'cxd5', beats: [b('Black takes the pawn.', 'R:c6>d5')] },
      check: 'top',
      ex: {
        quick: 'The d-pawn advances to stop Black’s d-pawn and open lines while his queenside is undeveloped.',
        purpose: 'To open lines while three of Black’s pieces are out of play, before he can bring them in.',
        opponent: 'Black wants to play d5 himself, freeing the bishop on c8 and closing the centre.',
        pattern: 'Two centre pawns abreast, opponent’s d-pawn unmoved and his queenside undeveloped: advance and break through.',
        thinking: 'A break can be a pawn sacrifice. What you are buying is time and open lines, and that is a good bargain exactly when your pieces are out and his are not.',
        exceptions: 'With development level, the same advance would simply lose a pawn. The break is only as good as the pieces behind it.',
      },
    },
    {
      kind: 'sequence', title: 'What the pawn bought',
      beats: [b('Three more moves.')],
      moves: [
        { san: 'e5', text: 'The second pawn advances with an attack on the knight.', ann: ['R:e5>f6'] },
        { san: 'Ne8', text: 'The knight has to go back to the last rank.', ann: ['R:f6>e8'] },
        { san: 'Nxd5', text: 'White has his pawn back. His knight stands in the middle of the board, Black’s d-pawn is still at home, and the bishop on c8 is no nearer to getting out. The engine gives White about three pawns’ worth.', ann: ['G:d5', 'R:c8', 'R:d7'] },
      ],
    },
    {
      kind: 'candidates', title: 'An attack on the wing', orient: 'b',
      fen: '1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.d3 Nf6 5.Ng5 O-O 6.f4',
      prompt: 'An Italian Game. White has attacked early: a knight on g5, a bishop aimed at f7, and now the f-pawn. But his king is still in the middle and his queenside is at home. You are Black. Compare three moves.',
      moves: [
        { san: 'd5', verdict: 'best', text: 'The classical answer to a wing attack is a break in the centre. The pawn hits the bishop and opens the diagonal for Black’s own bishop. White’s attacking pieces are suddenly a long way from their king, which is the one standing on an open board.', line: 'd5 exd5 Bg4 Nf3 Bxf3 gxf3 Nxd5', ann: ['G:d7>d5', 'R:d5>c4', 'G:c8>g4'] },
        { san: 'exf4', verdict: 'best', text: 'Also very strong, for the same reason: it opens the centre files while the white king stands on one of them. The engine rates the two moves about equally.', line: 'exf4 Bxf4 d5', ann: ['G:e5>f4'] },
        { san: 'h6', verdict: 'mistake', text: 'This answers the attack on the wing where it is being made. White takes on f7 with the knight, gets a rook and a pawn for two pieces, and Black’s king is the exposed one. Black is still not worse, but most of what the central break would have given him has gone.', line: 'h6 Nxf7 Rxf7 Bxf7+ Kxf7 fxe5', ann: ['R:h7>h6', 'R:g5>f7'] },
      ],
    },
    {
      kind: 'choice', title: 'Before you break',
      prompt: 'You have a pawn break available in the centre. Which of these is a good reason NOT to play it yet?',
      options: [
        { text: 'My king is still in the middle and my opponent’s pieces are better developed than mine.', correct: true, why: 'Right. A break opens lines, and open lines go to whoever is ready to use them. Castle and develop first; the break will usually still be there.' },
        { text: 'It would exchange a pair of pawns.', why: 'That is what a break is for. Exchanging the pawns is how the lines get opened.' },
        { text: 'My opponent is attacking on the wing.', why: 'That is one of the best reasons to play it. A wing attack with the centre open usually fails, because the attacker’s own king is exposed.' },
        { text: 'My pieces are cramped.', why: 'A cramped position is exactly what a freeing break cures.' },
      ],
      hints: ['Think back to static and dynamic advantages: who gains when lines open?'],
    },
    {
      kind: 'review', title: 'Pawn breaks',
      principle: 'In a fixed pawn structure, find the pawn breaks for both sides before anything else. Your plan is to prepare and play yours at the right moment; your opponent’s plan is to play his.',
      points: [
        'A break is a pawn move that attacks an enemy pawn and offers an exchange, so that lines open.',
        'Against a pawn chain there is a break against the base and a break against the head. The base usually comes first.',
        'Never block your own break pawn with a piece unless you have a concrete reason.',
        'A break creates a target. Count attackers and defenders, and check the tactics before you collect.',
        'A cramped position is freed by a break that lets the worst piece out.',
        'Open the centre when you are ahead in development. Answer an early wing attack with a break in the centre.',
      ],
      exceptions: [
        'If the open lines would help your opponent’s pieces more than yours, keep the centre closed and prepare first.',
        'A pawn move in the centre that attacks nothing is not a break. It only leaves weak squares behind it.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'Develop the knights to their natural squares first and think about pawns later.', reality: 'In many openings the natural square is in front of your break pawn. Decide which pawn is your break, and develop around it.' },
    { myth: 'Pawn exchanges in the centre just simplify the game.', reality: 'They decide which files and diagonals open, and therefore whose pieces improve. A break is one of the most committal moves there is.' },
    { myth: 'If my opponent attacks my king’s side, I must defend there.', reality: 'Often the best defence is a break in the centre, which gives the attacker something more urgent to think about.' },
  ],
  takeaways: [
    'Locked pawns are opened by a pawn from the next file.',
    'Know your break, and keep its pawn free.',
    'A break makes a target: count, calculate, then collect.',
    'Open lines help the better-developed side.',
  ],
  practice: { themes: ['pawn-lever'], count: 8, note: 'In each position one pawn move opens the game in your favour. Find the break, and check what it attacks before you play it.' },
});

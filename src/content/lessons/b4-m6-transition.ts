import { b, defineLesson } from './_dsl';

// constructed positions, checked with the engine
const ROOKS = '8/6pp/4k3/3r4/8/4K3/3R1PPP/8 w - - 0 1';
const ROOKS_B = '8/6pp/4k3/3r4/8/4K3/3R1PPP/8 b - - 0 1';
const MINORS = '6k1/p3bpp1/5n1p/8/4N3/3B2P1/PP3PKP/8 w - - 0 1';
const MINORS_B = '6k1/p3bpp1/5n1p/8/4N3/3B2P1/PP3PKP/8 b - - 0 1';
// Marshall–Capablanca, match, New York 1909 (the published score is in tests/fixtures/games/published.json)
const GAME = '1.d4 d5 2.c4 e6 3.Nc3 c5 4.cxd5 exd5 5.Nf3 Nc6 6.g3 Be6 7.Bg2 Be7 8.O-O Nf6 9.Bg5 Ne4 10.Bxe7 Qxe7 11.Ne5 Nxd4 12.Nxe4 dxe4 13.e3 Nf3+ 14.Nxf3 exf3 15.Qxf3 O-O 16.Rfc1 Rab8 17.Qe4 Qc7 18.Rc3 b5 19.a3 c4 20.Bf3 Rfd8 21.Rd1 Rxd1+ 22.Bxd1 Rd8 23.Bf3 g6 24.Qc6';

export default defineLesson({
  id: 'b4-m6-transition', band: 4, module: 'b4-m6', order: 6,
  title: 'Transitions: choosing the ending you want',
  summary: 'Every exchange near the end of a game is a choice between two endings: the one you are in and the one you would be in. The same extra pawn wins one of them and draws the other. This lesson is about making that choice on purpose. You will exchange into a pawn ending that wins where the rook ending only draws, refuse the same exchange from the other side, keep the knights on to avoid opposite bishops and take them off to reach opposite bishops, and watch Capablanca choose where the queens come off.',
  objectives: [
    'Before an exchange, name the ending it leads to and ask whether you know its result',
    'A pawn ahead: exchange into pawn endings and knight endings, where the pawn keeps its value',
    'A pawn behind: keep the rooks, or reach opposite bishops, where the pawn loses its value',
    'Count the pawn ending before you enter it, because it cannot be taken back',
    'Choose the square of an exchange: the same pieces can come off on better or worse terms',
  ],
  concepts: ['endgame.transition', 'planning.trades'],
  prerequisites: ['b4-m6-fortress'],
  minutes: 40, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'Two endings in one position',
      fen: ROOKS,
      beats: [
        b('A constructed position. White is a pawn ahead, three against two on one wing, with a rook each.'),
        b('The rooks face each other on the d-file, and the black rook is guarded by its king. So there are two endings in this position: the rook ending White is in, and the pawn ending he can have by exchanging.', 'B:d2>d5', 'B:e6>d5'),
        b('They are not worth the same. With three pawns against two on one wing, a rook ending is a draw with correct defence, and the engine gives this one as level. The pawn ending has to be counted separately.'),
      ],
    },
    {
      kind: 'move', title: 'Choose the ending',
      prompt: 'White to move. One move wins, by the engine’s count. Every other move gives a level game. Find it.',
      accept: [{ san: 'Rxd5', text: 'The king takes back, and it is a pawn ending with three against two. White’s king goes to f4 and g5 in front of his pawns, and the engine’s count is more than six pawns. The extra pawn that could not win the rook ending wins this one.', grade: 'best' }],
      otherwise: 'That keeps the rook ending, which the engine gives as level. Look at the d-file.',
      hints: ['What happens if the rooks come off?', 'Is a pawn ending with three against two on one wing a win?', 'Rxd5.'],
      check: 'unique',
    },
    {
      kind: 'choice', title: 'The same position from the other side', orient: 'b',
      fen: ROOKS_B,
      prompt: 'Now it is Black’s move in the starting position. You are Black, a pawn behind. What do you do about the rooks?',
      options: [
        { text: 'Exchange them on d2. Fewer pieces means an easier defence.', why: 'It means the opposite here. After the king takes back it is the same pawn ending, three against two, and the engine has White more than five pawns ahead. The side that is behind keeps the rooks.' },
        { text: 'Leave the rook on d5, where the king guards it, and make a pawn move.', why: 'Then White exchanges on d5 himself and has the won pawn ending. A guarded rook is still a rook that can be exchanged.' },
        { text: 'Move the rook off the d-file, to a5 for example, and keep the rooks on.', correct: true, why: 'The rook ending with two pawns against three on one wing is a draw, and the engine gives it as level. The rook goes where it cannot be exchanged, and stays active.' },
      ],
      hints: ['Which ending is drawn: the one with rooks, or the one without?'],
    },
    {
      kind: 'explain', title: 'What an extra pawn is worth, ending by ending',
      beats: [
        b('This is the knowledge behind every such choice. The same extra pawn is worth different amounts in different endings.'),
        b('**Pawn endings:** the most. One clear extra pawn usually wins.'),
        b('**Knight endings:** nearly as much. They are played like pawn endings, as you saw two lessons ago.'),
        b('**Bishops of the same colour:** often enough to win, when there are pawns on both wings.'),
        b('**Rook endings:** much less. Many are drawn a pawn down, and all the pawns on one wing is the usual reason.'),
        b('**Queen endings:** uncertain. The defender has checks.'),
        b('**Bishops of opposite colours:** the least. A pawn ahead is very often a draw, and sometimes two are.'),
        b('So the side that is ahead steers up this list, and the side that is behind steers down it. These are tendencies and not laws, and the ending in front of you still has to be counted.'),
      ],
    },
    {
      kind: 'move', title: 'A pawn ahead: which pieces stay on?',
      fen: MINORS,
      prompt: 'A new position. White is a pawn ahead, with a bishop and a knight each. The bishops move on squares of different colours. The knights attack each other. White to move.',
      accept: [
        { san: 'Nd2', text: 'The knight steps away and stays on the board. With knights on, White has a pawn more and the engine counts it as worth more than a pawn. The knight will come to c4.', grade: 'best' },
        { san: 'Nc3', text: 'The knight steps away and stays on the board. With knights on, White’s extra pawn counts for a full pawn by the engine. The knight will support the queenside pawns.', grade: 'best' },
      ],
      wrong: [
        { san: 'Nxf6+', text: 'The knights are gone, and what is left is bishops of opposite colours. White is still a pawn ahead and the engine gives the position as level. The exchange cost the whole advantage.', tag: 'wrong-exchange', line: 'Nxf6+ Bxf6 b4 Bc3' },
      ],
      otherwise: 'That leaves the knights facing each other, and Black will exchange them himself. Then it is bishops of opposite colours. Move the knight away.',
      hints: ['What would be left if the knights came off?', 'Where in the list are bishops of opposite colours?', 'Nd2 or Nc3.'],
      check: 'top',
    },
    {
      kind: 'move', title: 'A pawn behind: which pieces come off?', orient: 'b',
      fen: MINORS_B,
      prompt: 'The same position with Black to move. You are Black, a pawn behind. Find the move that the engine gives as level.',
      accept: [{ san: 'Nxe4', text: 'The knights come off and the bishops that are left can never meet. White has an extra pawn on the queenside, and your bishop and king will stand in front of it on dark squares, where his bishop cannot touch them. The engine gives the position as level.', grade: 'best' }],
      wrong: [
        { san: 'Nd5', text: 'This keeps the knights on, which is what White wants. He moves his own knight away next move, and you are simply a pawn behind. The engine has White most of a pawn better.', tag: 'wrong-exchange', line: 'Nd5 a3' },
        { san: 'Nd7', text: 'This keeps the knights on, which is what White wants. He moves his own knight to c3, and you are simply a pawn behind.', tag: 'wrong-exchange', line: 'Nd7 Nc3' },
      ],
      otherwise: 'The engine has White most of a pawn better after that. You are behind, so look down the list: which ending is the hardest to win a pawn ahead?',
      hints: ['What is left if the knights come off?', 'Your bishop is on dark squares and his is on light squares.', 'Nxe4.'],
      check: 'top',
    },
    {
      kind: 'explain', title: 'One move decided it, for both sides',
      beats: [
        b('Look at what those two exercises had in common. In the same position, with the same pawn ahead, the result depended on who was to move and whether he knew which ending he wanted.'),
        b('White had to move his knight away. Black had to take it. Neither move wins or loses material, and neither is hard to see. They are hard to find only if you are not asking the question.'),
        b('**Before any exchange, name the ending it leads to.**'),
      ],
    },
    {
      kind: 'move', title: 'Where the queens come off', orient: 'b',
      fen: GAME,
      prompt: 'Marshall against Capablanca again, from the lesson on majorities, after White’s 24th move. You are Black. White offers an exchange of queens on c6. Black wants the queens off, because his queenside pawns will decide the ending. Find Capablanca’s move.',
      accept: [
        { san: 'Qe5', text: 'Capablanca refuses the exchange on c6 and offers one on e4. There the bishop has to take back, and the black rook comes to d1 with check. The engine prefers this to taking on c6, by a little.', grade: 'best' },
        { san: 'Qxc6', text: 'This exchanges the queens too, and the engine has Black about two pawns better after it. It brings the white bishop to c6, where it attacks the pawn on b5. Capablanca chose to exchange on e4, where the bishop takes back on a worse square and his rook comes in with check. The engine prefers his way by a little.', grade: 'good' },
      ],
      otherwise: 'Black wants the queens off. There are two squares where that can happen. Which one helps Black’s rook?',
      hints: ['After an exchange on c6, where does the white bishop stand?', 'Offer the exchange on another square.', 'Qe5.'],
      reply: { move: 'Qe4', beats: [b('Marshall offers the queens again, and this time it is on Black’s terms.', 'B:c6>e4')] },
      check: 'top',
    },
    {
      kind: 'sequence', title: 'On his terms', orient: 'b',
      beats: [b('Three moves.')],
      moves: [
        { san: 'Qxe4' },
        { san: 'Bxe4' },
        { san: 'Rd1+', text: 'The rook comes in with check and stands behind White’s queenside pawns. Material is level, and the engine has Black more than three pawns better. You saw the rest in the lesson on majorities.', ann: ['R:d1>g1'] },
      ],
    },
    {
      kind: 'choice', title: 'Count before you enter',
      fen: ROOKS,
      prompt: 'Go back to the first position. White exchanged rooks because the pawn ending wins. What is the one thing he had to do before playing that move?',
      options: [
        { text: 'Check that the pawn ending is really won, by counting it out.', correct: true, why: 'An exchange into a pawn ending cannot be taken back, and pawn endings are decided by single moves. Here the king reaches g5 in front of its pawns. If Black’s king were a square closer the answer could be different, and no general rule would have told you.' },
        { text: 'Nothing. A pawn ahead, exchange pieces: that is the rule.', why: 'The rule is a tendency. There are pawn endings a pawn ahead that are dead drawn, and you met several in the earlier stages. The exchange has to be counted each time.' },
        { text: 'Improve his king first.', why: 'Then Black moves his rook off the d-file and the chance is gone. The exchange was available for one move.' },
      ],
      hints: ['Can you take an exchange back?'],
    },
    {
      kind: 'reason', title: 'In your own words', orient: 'b',
      fen: MINORS_B,
      prompt: 'Explain why Black, a pawn behind, takes the knight on e4, and why White, with the move, would have moved his knight away.',
      ideas: [
        { label: 'Without knights it is bishops of opposite colours', keywords: ['opposite', 'colour', 'color', 'different squares'] },
        { label: 'An extra pawn is worth least in that ending', keywords: ['draw', 'least', 'cannot win', 'worth less', 'level'] },
        { label: 'The defender blocks the pawn on squares the other bishop cannot reach', keywords: ['block', 'dark squares', 'cannot touch', 'cannot attack', 'in front'] },
        { label: 'The side ahead keeps the knights on', keywords: ['keep', 'knights on', 'avoid', 'moves away', 'stays'] },
      ],
      model: 'If the knights come off, the bishops that remain move on squares of opposite colours. That is the ending in which an extra pawn is worth least: Black puts his king and bishop in front of the pawn on dark squares, and White’s light-squared bishop can never drive them off. So Black, who is behind, takes the knight at once, and the engine gives the result as level. White, who is ahead, wants the knights to stay on, so with the move he would have stepped his knight away.',
    },
    {
      kind: 'review', title: 'What to keep',
      principle: 'Before any exchange, name the ending it leads to. Ahead, steer towards the endings where a pawn is worth most. Behind, steer towards the ones where it is worth least.',
      points: [
        'An extra pawn is worth most in pawn and knight endings, and least with rooks or with bishops of opposite colours.',
        'A pawn ahead in a rook ending: look for the exchange of rooks, and count the pawn ending first.',
        'A pawn behind: keep the rooks on and off the file where they can be exchanged.',
        'Opposite bishops: the side ahead keeps another pair of pieces on, and the side behind takes them off.',
        'The square of the exchange matters. Choose the one where your pieces come forward and the other side’s take back badly.',
      ],
      exceptions: [
        'The list is a set of tendencies. A rook ending with an outside passed pawn and an active rook is often won, and a pawn ending a pawn ahead can be a dead draw.',
        'With other pieces still on the board, bishops of opposite colours favour the attacker. The drawing tendency belongs to the ending with nothing else left.',
        'Capablanca’s choice of square was worth less than half a pawn by the engine’s count. Both exchanges led to a winning ending.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'When you are ahead, every exchange brings the win nearer.', reality: 'An exchange of knights turned a pawn ahead into a level game here, by the engine’s count. Which pieces come off matters more than how many.' },
    { myth: 'When you are behind, exchanges only help the other side.', reality: 'The right exchange saves the game: into opposite bishops, or the last pair of pieces that could have won.' },
    { myth: 'A rook that is defended need not move.', reality: 'A defended rook can still be exchanged, and the exchange may be the whole point.' },
  ],
  takeaways: [
    'Name the ending first.',
    'Ahead: pawn and knight endings.',
    'Behind: rooks, opposite bishops.',
    'Count the pawn ending.',
    'Choose the square of the exchange.',
  ],
  practice: { themes: ['endgame-drill:transitions'], count: 5, note: 'Five positions against the engine. In three you are ahead and have to find the exchange that wins and then win the pawn ending. In two you are behind and have to reach, or keep, the ending that holds.' },
  related: ['b3-m5-conversion', 'b3-m5-opposite-bishops', 'b4-m1-lasting', 'b4-m6-majority'],
});

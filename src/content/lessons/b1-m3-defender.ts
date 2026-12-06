import { b, defineLesson } from './_dsl';

export default defineLesson({
  id: 'b1-m3-defender', band: 1, module: 'b1-m3', order: 6,
  title: 'Removing the defender',
  summary: 'Many pieces and squares are safe only because one piece guards them. Capture that guard, or give it a second job, and what it protected falls.',
  objectives: [
    'Ask of any target: what exactly is defending it?',
    'Win material or mate by capturing the defender',
    'Recognise an overloaded piece that has two jobs and can only do one',
    'Get the order of captures right when a defender is overloaded',
  ],
  concepts: ['tactics.remove-defender', 'tactics.overload'],
  prerequisites: ['b1-m2-hanging', 'b1-m3-back-rank'],
  minutes: 22, difficulty: 2,
  steps: [
    {
      kind: 'explain', title: 'One piece holds it together',
      fen: 'r4rk1/ppp2ppp/1q3n2/6B1/8/3Q4/PPB2PPP/4R1K1 w - - 0 1',
      beats: [
        b('White’s queen and bishop are lined up on the diagonal that ends at h7. If the queen could take there, protected by the bishop, it would be mate.', 'P:c2>d3>h7', 'Y:h7'),
        b('One black piece prevents it: the knight on f6 guards h7. The king guards it too, but the king cannot capture a protected queen.', 'G:f6>h7'),
        b('So the whole of Black’s defence rests on one knight. When a single piece is all that stands between you and something you want, ask: **can I get rid of it?**'),
      ],
    },
    {
      kind: 'move', title: 'Capture the guard',
      prompt: 'White to play. Remove the piece that defends h7.',
      accept: [{ san: 'Bxf6', text: 'The bishop takes the guard. Now Qxh7 mate is threatened, and if Black recaptures on f6 with the pawn or the queen, the mate follows at once. Black must give up the knight for nothing.', grade: 'best' }],
      wrong: [{ san: 'Qxh7+', text: 'Too soon: the knight is still there and simply takes the queen.', tag: 'tactical-oversight', line: 'Qxh7+ Nxh7' }],
      otherwise: 'That leaves the knight on f6 in place, so h7 is still guarded.',
      hints: ['Which black piece stops Qxh7 from being mate?', 'Can one of your pieces capture that knight?', 'After the capture, check both recaptures: does either of them guard h7?'],
      check: 'unique',
      ex: {
        quick: 'Capture the piece that guards the mating square. Recapturing costs Black the game, so the knight is lost for nothing.',
        purpose: 'Remove the only defender of h7.',
        tactics: 'After Bxf6 the threat is Qxh7 mate. Neither recapture on f6 guards h7. Black’s only defence is to block the diagonal with the g-pawn, and then the bishop steps away a clear piece ahead.',
        opponent: 'Black would like to recapture, but each recapture allows mate. That is the mark of this tactic: the exchange looks equal and is not.',
        pattern: 'A target (a piece or a mating square) with exactly one real defender, and a piece of yours that can capture that defender.',
        exceptions: 'If the recapturing piece takes over the defence, nothing is gained. Always check what the recapture guards.',
        deep: { lines: [
          { name: 'The pawn recaptures', moves: 'Bxf6 gxf6 Qxh7#', verdict: 'Mate.' },
          { name: 'The queen recaptures', moves: 'Bxf6 Qxf6 Qxh7#', verdict: 'Mate: from f6 the queen does not cover h7.' },
          { name: 'Black blocks', moves: 'Bxf6 g6 Bc3', verdict: 'White is a knight ahead.' },
        ] },
      },
    },
    {
      kind: 'explain', title: 'A defender with two jobs',
      fen: 'r2r2k1/5ppp/3b4/8/8/5N1P/5PP1/R2R2K1 w - - 0 1',
      beats: [
        b('Here the black rook on d8 protects two things: the bishop on d6, along the file, and the rook on a8, along the rank.', 'G:d8>d6', 'G:d8>a8'),
        b('Both of those pieces are attacked: the bishop by your rook on d1, the rook by your rook on a1.', 'R:d1>d6', 'R:a1>a8'),
        b('A piece can only be in one place. If the rook on d8 has to recapture on a8, it can no longer protect d6. It is **overloaded**.'),
      ],
    },
    {
      kind: 'move', title: 'Make it choose',
      prompt: 'White to play. Two captures are possible. The order matters: one wins a piece, the other loses a rook.',
      accept: [{ san: 'Rxa8', text: 'First the rook that can be exchanged evenly. The rook on d8 must recapture, and that drags it away from the bishop. Then Rxd6 wins a piece.', grade: 'best' }],
      wrong: [{ san: 'Rxd6', text: 'The wrong order. Black does not recapture: the rook on a8 takes on a1 with check, and after the king moves, the rook on d6 is taken as well.', tag: 'calculation', line: 'Rxd6 Rxa1+ Kh2 Rxd6' }],
      otherwise: 'Neither capture was made. The rook on d8 is defending two things; start with the capture it has to answer.',
      hints: ['After each capture, ask what Black’s best reply is. It may not be a recapture.', 'If you take the bishop first, look at what the rook on a8 can do.', 'Exchange rooks on a8 first. Where does the rook from d8 end up?'],
      check: 'unique',
      ex: {
        quick: 'Exchange on a8 to pull the overloaded rook away, then take the bishop it was guarding.',
        tactics: 'Rxa8 Rxa8 Rxd6. Black can give a check on a1, but your king has a square on h2.',
        alternatives: [{ san: 'Rxd6', verdict: 'mistake', text: 'Allows Rxa1+ and then the rook on d6 falls.', line: 'Rxd6 Rxa1+ Kh2 Rxd6' }],
        pattern: 'One defender, two attacked pieces. Take the one whose recapture pulls the defender away from the other.',
        thinking: 'When two captures are possible, calculate both orders to the end. In each line, ask what the opponent’s strongest reply is, not the most obvious one.',
      },
    },
    {
      kind: 'calc', title: 'Check the recapture',
      fen: 'r4rk1/ppp2ppp/1q3n2/6B1/8/3Q4/PPB2PPP/4R1K1 w - - 0 1',
      prompt: 'Back to the first position. Picture this line without moving the pieces: the bishop takes the knight, and Black takes back with the queen.',
      line: 'Bxf6 Qxf6',
      question: { type: 'move', prompt: 'The black queen now stands on f6. What does White play?', accept: ['Qxh7#'], why: 'From f6 the queen does not guard h7, so Qxh7 is mate, supported by the bishop on c2.' },
      reveal: [
        b('The queen on f6 looks along the sixth rank and its diagonals. None of them passes through h7.', 'ctrl:f6'),
        b('This is the check that makes the tactic work: after the defender is captured, does the piece that recaptures take over its job? Here it does not.', 'R:d3>h7', 'G:c2>d3'),
      ],
    },
    {
      kind: 'move', title: 'From a practice game', transfer: true, bare: true,
      fen: 'r3r1k1/2q2pbp/p1b1pnp1/1pQpn3/4PB2/1NN2P1P/PPP1B1P1/3R1RK1 w - - 3 20',
      prompt: 'Black has just moved the bishop to c6. White to play. Look at what the black queen is defending.',
      accept: [{ san: 'Bxe5', text: 'The black queen guards both the knight on e5 and the bishop on c6. When she recaptures on e5, she leaves c6, and your queen takes the bishop.', grade: 'best' }],
      otherwise: 'Find the black piece that has two things to protect.',
      hints: ['Which black pieces are attacked by your queen or your bishop?', 'The knight on e5 and the bishop on c6 share one defender.', 'Capture the knight. What happens to c6 when the queen recaptures?'],
      check: 'top',
      ex: {
        quick: 'The queen is overloaded: she cannot recapture on e5 and still guard c6.',
        tactics: 'Bxe5 Qxe5 Qxc6. If the queen declines to recapture, White has simply won a knight.',
        pattern: 'Two attacked pieces, one defender. The last black move, …Bc6, put a second piece on the queen’s shoulders.',
      },
    },
    {
      kind: 'choice', title: 'Before you rely on a defender',
      prompt: 'The same idea protects you. Before you leave a piece of your own “defended”, which question should you ask?',
      options: [
        { text: 'Is it defended at least once?', why: 'That is where the question starts, not where it ends. A single defender can be captured, pinned or pulled away.' },
        { text: 'Is its defender free to do the job: not pinned, not capturable with gain, and not needed elsewhere?', correct: true, why: 'Yes. A defender that is pinned, can be exchanged off, or already guards something else is a defender in name only.' },
        { text: 'Is it worth more than the piece attacking it?', why: 'Relative value matters for exchanges, but it does not tell you whether the defence will hold.' },
      ],
    },
    {
      kind: 'review', title: 'The principle',
      principle: 'A target is only as safe as its defender. Capture the defender, or make it do two jobs at once.',
      points: [
        'For every target ask: **what defends it**, and can that piece be captured or pulled away?',
        'After you capture a defender, check whether the **recapturing** piece takes over the defence.',
        'An **overloaded** piece guards two things. Take one; when it recaptures, take the other.',
        'With two captures available, calculate both orders. The opponent’s best reply may be a capture of their own, with check.',
      ],
      exceptions: [
        'If the recapture restores the defence, you have only exchanged pieces.',
        'An in-between check or capture by the opponent can ruin the right idea played in the wrong order.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'A piece that is defended is safe.', reality: 'It is safe only while its defender can stay where it is.' },
    { myth: 'Exchanging a bishop for a knight is an even trade.', reality: 'Not when the knight was the only thing preventing mate. Count what the piece was doing, not only what it was worth.' },
  ],
  takeaways: [
    'Find the defender before you look for a way through.',
    'Capture it, or overload it.',
    'Check what the recapture guards.',
    'Order matters: calculate both sequences.',
  ],
  practice: { themes: ['remove-defender', 'deflection'], count: 8, note: 'Removing the defender and deflection, from the practice bank.' },
  related: ['b1-m3-back-rank', 'b1-m3-combinations', 'b1-m2-hanging'],
});

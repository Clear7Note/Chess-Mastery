import { b, defineLesson } from './_dsl';

export default defineLesson({
  id: 'b3-m1-intuition', band: 3, module: 'b3-m1', order: 8,
  title: 'Intuition and calculation: when to do which',
  summary: 'You cannot calculate every move, and you cannot trust your first impulse on every move. Intuition proposes and calculation checks. Learn the alarm bells that tell you a position must be calculated, and learn to play quickly on principle when none of them is ringing.',
  objectives: [
    'Let intuition supply the first candidate, and check it before it is played',
    'Recognise the five alarm bells that call for real calculation',
    'Play a sound move quickly when the position is quiet, without burning the clock',
    'Distrust the automatic move: the natural recapture, the natural developing move',
  ],
  concepts: ['calc.intuition', 'calc.ghosts'],
  prerequisites: ['b3-m1-defence'],
  minutes: 25, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'Two ways of knowing',
      fen: '4k2r/1p1nbppp/r3p3/p1pPN3/Q2P1q2/8/PP1N1PPP/R4K1R b k - 1 15', orient: 'b',
      beats: [
        b('You have two ways of choosing a move. **Intuition** is fast: a move simply looks right, because you have seen a thousand positions like this one. **Calculation** is slow: if I go there, he goes there, and then I take.'),
        b('Each fails in its own way. Intuition plays the move that is right in most positions and wrong in this one. Calculation runs out of time, or is spent on a position that never needed it.'),
        b('Good players use both, in a fixed order. **Intuition proposes, calculation checks.** The first move that comes to mind is a candidate, often a good one. It is never played until it has been checked.'),
        b('Look at this position from a practice game. You are Black. The king is still in the middle, the rook on h8 is not yet in the game, and castling is legal. Every instinct you have says: castle.', 'G:e8>g8'),
      ],
    },
    {
      kind: 'candidates', title: 'The move that looks right',
      prompt: 'You are Black. Compare castling with the rook move to d6. Before you judge castling, look at the knight on d7: count what attacks it and what defends it.',
      moves: [
        { san: 'O-O', verdict: 'mistake', text: 'The knight on d7 is attacked by the queen and by the knight on e5, and its only defender is the king. Castling takes that defender away. The queen takes the knight, and after the queens have each taken a piece, White is a piece ahead.', line: 'O-O Qxd7 Qxd2 Qxe7', ann: ['R:a4>d7', 'R:e5>d7', 'Y:e8'] },
        { san: 'Rd6', verdict: 'best', text: 'The rook gives the knight a second defender. It is not a move that comes to mind by instinct, and it is the only one that keeps the material level.', ann: ['G:a6>d6', 'G:d6>d7'] },
      ],
    },
    {
      kind: 'explain', title: 'Five alarm bells',
      beats: [
        b('Castling was the right kind of move, played without the check. What should have stopped the hand? A piece attacked twice and defended once, and a white queen on the same diagonal as the king. Those are **alarm bells**.'),
        b('There are five worth learning. When any of them rings, stop and calculate properly: candidates, tree, verdict. **One:** either side has a check or a capture available next move.'),
        b('**Two:** a piece is undefended, pinned, or defended exactly as many times as it is attacked. **Three:** a king has open lines near it or few defenders.'),
        b('**Four:** the move cannot be taken back: a pawn move, an exchange, a sacrifice, or castling. **Five:** the move looks too good, or your opponent’s last move looks like a blunder. Free gifts are rare.'),
        b('And when no bell rings? Then the position is quiet, and deep calculation is a waste of your clock. Choose a move on principle: improve your worst piece, finish development, stop his plan. Check it for safety, and play it.'),
      ],
    },
    {
      kind: 'candidates', title: 'No bell is ringing',
      fen: 'rn2kb1r/1p3pp1/1pp1pn1p/3p1b2/P1PP4/4PN2/1P2BPPP/RNB1K2R w KQkq - 0 9',
      prompt: 'From a practice game, White to move. Run through the bells: there are no checks, the only capture is an even pawn trade, nothing is undefended and under attack, and neither king can be reached. Compare three ordinary moves.',
      moves: [
        { san: 'b3', verdict: 'best', text: 'It supports the pawn on c4 and gives the bishop a diagonal. The engine puts it first by less than a tenth of a pawn.', ann: ['G:b2>b3'] },
        { san: 'Nc3', verdict: 'good', text: 'A developing move towards the centre. Just as playable.', ann: ['G:b1>c3'] },
        { san: 'cxd5', verdict: 'good', text: 'The pawn trade settles the centre. Also sound.', ann: ['G:c4>d5'] },
      ],
    },
    {
      kind: 'choice', title: 'What the quiet position asks of you',
      prompt: 'In that position the engine separates three moves by a tenth of a pawn. You have fifteen minutes left for the game. How should you choose between them?',
      options: [
        { text: 'Calculate each one four moves deep to find the very best.', why: 'There is nothing forcing to calculate, so the lines would be guesses about his replies, and the difference you are hunting is too small to matter. The minutes will be needed later.' },
        { text: 'Pick the one that fits my plan, check that it hangs nothing, and play it within a minute.', correct: true, why: 'Right. In a quiet position several moves are good, and the skill is to play one of them quickly. The clock is for the moments when a bell rings.' },
        { text: 'Play the first move I see, at once, without looking.', why: 'Close, but one step is missing. Even in a quiet position the move gets a safety check: does it leave anything hanging, does it allow a check or a capture? That takes seconds.' },
        { text: 'Wait until I find a tactic.', why: 'There is none to find. A player who looks for combinations in quiet positions loses on time, or invents one that does not work.' },
      ],
      hints: ['Is there anything forcing to calculate here?', 'Where will the clock be needed more: now, or when the pieces come into contact?'],
    },
    {
      kind: 'explain', title: 'The automatic move',
      fen: 'r3kn2/1pp2p1r/p1b2P2/8/3p4/2BR2P1/PPPbB3/2K1R3 w q - 0 27',
      beats: [
        b('The most dangerous intuition is the one that does not feel like a decision at all. A piece is taken, and your hand takes back. A check comes, and the king steps aside.'),
        b('In this position from a practice game Black has just taken on d2 with his bishop, with check. White can take the bishop in three ways: with the king, with the bishop, or with the rook.', 'R:d2>c1', 'B:d2'),
        b('Before the hand moves: which bells are ringing? You are in check, so the first bell rings by definition. And look at the black pawn on d4. It attacks something.', 'R:d4>c3'),
      ],
    },
    {
      kind: 'move', title: 'Three ways to take back',
      prompt: 'White to play. Take the bishop on d2 with the right piece.',
      accept: [{ san: 'Bxd2', text: 'The bishop was attacked by the pawn on d4. By taking on d2 it answers the check and steps out of the attack in one move. Nothing is left hanging.', grade: 'best' }],
      wrong: [
        { san: 'Kxd2', text: 'The king takes, and the bishop on c3 is still standing in front of the pawn. The pawn takes it with check.', tag: 'missed-threat', line: 'Kxd2 dxc3+' },
        { san: 'Rxd2', text: 'The rook takes, and the bishop on c3 is still attacked by the pawn, which takes it.', tag: 'missed-threat', line: 'Rxd2 dxc3' },
        { san: 'Kb1', text: 'The king steps away and leaves two pieces attacked. The pawn takes the bishop on c3, and the bishop on d2 still attacks your rook.', tag: 'missed-threat', line: 'Kb1 dxc3' },
      ],
      otherwise: 'One of your pieces is attacked by the pawn on d4. Let that piece do the recapturing.',
      hints: ['What does the black pawn on d4 attack?', 'A recapture by that piece would save it and answer the check.', 'Bxd2.'],
      check: 'unique',
      ex: {
        quick: 'Recapture with the piece that was attacked.',
        purpose: 'To answer the check and save the bishop on c3 with the same move.',
        opponent: 'Black has no piece left attacking anything. He will probably castle, and the game goes on with White slightly better.',
        pattern: 'When there is more than one way to recapture, there is a decision to make. Look at what else is attacked before you choose the piece.',
        thinking: 'Taking with the king felt natural and was never a decision. The bell, a check on the board, was the signal to make it one.',
        exceptions: 'If the pawn on d4 were not there, taking with the king or the rook would be fine, and the choice would be about where the pieces stand best.',
      },
    },
    {
      kind: 'choice', title: 'Where the clock goes',
      prompt: 'You have ten minutes for the rest of the game. On which of these moves should you be ready to spend two or three of them?',
      options: [
        { text: 'Move 12: a quiet position, and I am choosing between two developing moves.', why: 'No bell is ringing. Thirty seconds, a safety check, and play.' },
        { text: 'Move 18: my opponent has just left a knight where I can take it for nothing.', correct: true, why: 'Right. The fifth bell: it looks too good. Either he has blundered or there is a point you have not seen, and the difference is the game. This is what the clock is for.' },
        { text: 'Move 25: I must recapture a piece and there is only one way to do it.', why: 'With one legal recapture there is nothing to decide. Play it and think on his time.' },
        { text: 'Every move the same amount.', why: 'That gives quiet moves too much and critical moves too little. Positions are not equally hard.' },
      ],
      hints: ['Which of these rings an alarm bell?', 'Free material is the fifth bell.'],
    },
    {
      kind: 'reason', title: 'Name the bells',
      fen: '4k2r/1p1nbppp/r3p3/p1pPN3/Q2P1q2/8/PP1N1PPP/R4K1R b k - 1 15', orient: 'b',
      prompt: 'Back to the first position, where castling lost a piece. Write down which alarm bells were ringing for Black before he castled. There are at least three.',
      ideas: [
        { label: 'A piece attacked twice and defended once', keywords: ['d7', 'knight', 'attacked twice', 'defended once', 'only defender', 'pinned', 'pin', 'under-defended', 'underdefended'] },
        { label: 'Captures and checks were available', keywords: ['capture', 'captures', 'check', 'checks', 'contact', 'takes', 'forcing'] },
        { label: 'Castling cannot be taken back, and it moves a defender', keywords: ['castl', 'cannot be taken back', 'irreversible', 'defender', 'king leaves', 'king moves away', 'king was defending'] },
        { label: 'The king is on an open diagonal from the queen', keywords: ['diagonal', 'queen on a4', 'a4', 'king', 'open line', 'exposed'] },
      ],
      model: 'Bell two: the knight on d7 is pinned, attacked twice and defended only by the king. Bell one: both sides have captures, so the pieces are in contact. Bell four: castling cannot be taken back, and here it moves the one defender. Bell three: my king is on an open diagonal from the white queen. Any one of them was a reason to check the move before playing it.',
    },
    {
      kind: 'review', title: 'The principle',
      principle: 'Intuition proposes, calculation checks. Calculate properly when an alarm bell rings, and play quickly on principle when none does.',
      points: [
        'Bell one: a check or capture is available to either side.',
        'Bell two: a piece is undefended, pinned, or defended only just enough.',
        'Bell three: a king has open lines near it.',
        'Bell four: the move cannot be taken back.',
        'Bell five: it looks too good to be true.',
      ],
      exceptions: [
        'Even with no bell ringing, every move gets a short safety check. Quick does not mean blind.',
        'When you are far behind on the clock, trust intuition more and check only for immediate losses. A reasonable move played in time beats the best move played with the flag down.',
        'Intuition is trained by study. The more patterns you know, the better the first move it offers, and the less there is for calculation to repair.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'Strong players calculate everything.', reality: 'They calculate less than club players, because they know when it is needed.' },
    { myth: 'My first idea is usually wrong.', reality: 'It is usually reasonable, and it becomes a blunder only when it is played without the check.' },
    { myth: 'Thinking longer always gives a better move.', reality: 'In a quiet position it gives the same move with less time on the clock.' },
  ],
  takeaways: [
    'Intuition proposes, calculation checks.',
    'Five bells: contact, loose piece, open king, no way back, too good.',
    'No bell: principle, safety check, play.',
    'Never recapture without looking.',
  ],
  practice: { themes: ['tactic-or-not'], count: 8, note: 'Half of these positions are quiet and half hold a tactic. Decide which kind you are looking at before you calculate anything. That decision is the skill.' },
});

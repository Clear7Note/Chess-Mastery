import { b, defineLesson } from './_dsl';

// from games the engine played against itself
const FIRST = 'r3k2r/pp3p2/2n3p1/6q1/2NPpb1p/2P4P/PP2BPP1/R2Q1RK1 w kq - 2 19';
const SECOND = 'r1bq1rk1/ppp1ppbp/1nn3p1/2Q1P3/3P4/2N2N2/PP2BPPP/R1B1K2R b KQ - 2 10';
const THIRD = 'rn1q1rk1/pb1p1ppp/4pn2/2p5/2P5/P1Q1PP2/1P2N1PP/R1B1KB1R b KQ - 1 10';

export default defineLesson({
  id: 'b4-m5-plans', band: 4, module: 'b4-m5', order: 1,
  title: 'Choosing between reasonable plans',
  summary: 'Often two or three moves are as good as each other, and no amount of thinking will find a difference that is not there. This lesson gives three ways to choose that do not depend on finding one: which move asks more of the opponent, which move keeps your other options open, and which you can play now. The examples come from engine games, where “as good as each other” can be measured.',
  objectives: [
    'Recognise when two moves are of the same value and stop looking for a difference',
    'Count the opponent’s good replies to each move, and prefer the move that leaves fewer',
    'Play first the move that fits every plan, and decide between the plans afterwards',
    'Prefer a move that can be taken back to one that cannot, when they are otherwise equal',
    'Choose and move on, so that the time is there when a move needs it',
  ],
  concepts: ['practical.plans', 'practical.critical'],
  prerequisites: ['b4-m4-restricted'],
  minutes: 40, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'When the moves are equal',
      fen: FIRST,
      beats: [
        b('In the earlier modules there was usually a best move to find. In your own games there often is not. Two or three moves fit the position, you cannot see anything wrong with any of them, and after ten minutes you still cannot.'),
        b('Very often that is because there is nothing to see. An engine looking at the same position rates the moves within a fraction of a pawn of each other.'),
        b('This lesson is about what to do then. There are three questions that help, and none of them needs deep calculation: what does each move ask of my opponent, what does each move keep open for me, and how much time is this worth?'),
        b('The position is from a game the engine played against itself. White is a pawn ahead, and Black’s pieces are active. White is to move.'),
      ],
    },
    {
      kind: 'candidates', title: 'Three moves of the same value',
      prompt: 'White is to move. Compare three moves. At depth 18 the engine rates them within a fifth of a pawn of each other.',
      depth: 18,
      moves: [
        { san: 'Qc2', verdict: 'best', text: 'The queen attacks the pawn on e4, and if she takes it, it will be with check.', ann: ['G:d1>c2', 'R:c2>e4'] },
        { san: 'Re1', verdict: 'best', text: 'The rook comes to the e-file behind the bishop. It also looks at the pawn on e4, from a distance.', ann: ['G:f1>e1', 'Y:e1>e4'] },
        { san: 'Qb3', verdict: 'best', text: 'The queen attacks the pawn on b7 and makes room for a rook on d1.', ann: ['G:d1>b3', 'Y:b3>b7'] },
      ],
    },
    {
      kind: 'choice', title: 'What does each move ask?',
      prompt: 'The engine cannot separate these moves. It assumes Black will answer each of them correctly. After which move does Black have the fewest correct answers?',
      options: [
        { text: 'Qc2: the pawn on e4 is attacked at once, and it would be taken with check.', correct: true, why: 'After the queen move Black has exactly one reply that holds, and every natural developing move loses a pawn. After the rook move he can castle, move the king or advance the f-pawn, and all three are fine. Against the best reply the two moves are equal. Against every other reply they are not.' },
        { text: 'Re1: a rook on the same file as the enemy king is always the most awkward.', why: 'There are two pieces between the rook and the king, and nothing is threatened yet. Black has three good replies, castling among them.' },
        { text: 'Qb3: the pawn on b7 cannot be defended.', why: 'Black castles on the queenside, the king guards b7, and the engine rates the game as it was.' },
      ],
      hints: ['Which of the three moves makes a threat that has to be met at once?', 'What happens to the pawn on e4 if Black castles?'],
    },
    {
      kind: 'sequence', title: 'The threat',
      moves: [{ san: 'Qc2', text: 'The queen is on c2. Now look at the position from Black’s side.', ann: ['R:c2>e4'] }],
    },
    {
      kind: 'move', title: 'The one reply', orient: 'b',
      prompt: 'You are Black. The pawn on e4 is attacked by the queen and would be taken with check. One move holds the position. Find it.',
      accept: [{ san: 'f5', text: 'The pawn is defended, and that is all Black needed. The engine has White a third of a pawn better, as before. It is not a hard move to find when you are looking for it. The trouble is everything else Black might have wanted to play instead.', grade: 'best' }],
      wrong: [
        { san: 'O-O', text: 'The natural move, and it loses the pawn: the queen takes on e4, and White is two pawns ahead.', tag: 'missed-threat', line: 'O-O Qxe4' },
        { san: 'O-O-O', text: 'The king is safe and the pawn is gone. The engine has White four pawns better.', tag: 'missed-threat', line: 'O-O-O Qxe4' },
        { san: 'Qe7', text: 'The queen defends the pawn and leaves the knight on c6 without support. The d-pawn advances against it and goes on to d6.', tag: 'missed-threat', line: 'Qe7 d5 Nd8 d6' },
        { san: 'Qd5', text: 'The queen defends the pawn from in front of the d-pawn, and the f-pawn attacks the pawn on e4 a second time.', tag: 'missed-threat', line: 'Qd5 f3' },
        { san: 'Kf8', text: 'The king steps aside so that the capture will not be check. The pawn is still lost.', tag: 'missed-threat', line: 'Kf8 Qxe4' },
      ],
      otherwise: 'The pawn on e4 is attacked and not defended. It needs a defender that does not leave something else loose.',
      hints: ['What attacks the pawn on e4?', 'Defend it with a pawn.', 'f5.'],
      check: 'unique',
    },
    {
      kind: 'explain', title: 'The first question',
      beats: [
        b('**What does the move ask?** When two moves are of the same value, count the opponent’s good replies to each. Prefer the move that leaves him fewer.'),
        b('Nothing is risked by this. Both moves were worth the same against the best reply. The move that asks more does better against all the others, and your opponent is a person with a clock running.'),
        b('The move that asks more is nearly always the one that makes a threat. Here both moves looked at the pawn on e4, and only one of them threatened to take it.'),
        b('A caution. This is a count of replies, and it does not say how hard the one reply is to find. The pawn move was easy. What made the question worth asking was that castling, the move Black most wanted to play, was among the losers.'),
      ],
    },
    {
      kind: 'choice', title: 'Again, from the other side', orient: 'b',
      fen: SECOND,
      prompt: 'From another engine game. Material is level and Black is to move. The engine rates four moves within a tenth of a pawn of each other. Which of them leaves White with only one good reply?',
      options: [
        { text: 'The a-pawn advances two squares, to gain space on the queenside.', why: 'A useful move that threatens nothing. White has five replies the engine rates about the same, castling among them.' },
        { text: 'The bishop goes to g4 and pins the knight on f3.', correct: true, why: 'The knight on f3 is one of the two defenders of the pawn on d4. Once it is pinned, Black threatens to exchange it and take the pawn with the queen. White has one move that meets this.' },
        { text: 'The bishop goes to f5.', why: 'A good square, and no threat. White castles.' },
        { text: 'The knight on b6 goes back to d7 to attack the queen.', why: 'The queen steps aside, and nothing else is threatened.' },
      ],
      hints: ['Which white pawn is defended only by pieces?', 'Which move attacks one of its defenders?'],
    },
    {
      kind: 'sequence', title: 'The pin', orient: 'b',
      moves: [{ san: 'Bg4', text: 'The bishop pins the knight. Now be White.', ann: ['G:c8>g4', 'R:g4>f3', 'Y:d4'] }],
    },
    {
      kind: 'move', title: 'White’s one reply', orient: 'w',
      prompt: 'You are White. Black threatens to take on f3 and then on d4. You would like to castle. What do you play?',
      accept: [{ san: 'Be3', text: 'The pawn on d4 gets another defender, and the engine has White about half a pawn better. Castling will have to wait a move.', grade: 'best' }],
      wrong: [
        { san: 'O-O', text: 'The move White wanted to play, and it costs a pawn: the knight is exchanged and the queen takes on d4.', tag: 'missed-threat', line: 'O-O Bxf3 Bxf3 Qxd4' },
        { san: 'Bg5', text: 'The bishop develops with an attack on e7, and the pawn on d4 goes all the same.', tag: 'missed-threat', line: 'Bg5 Bxf3 Bxf3 Qxd4' },
        { san: 'Bf4', text: 'The bishop defends e5, which is not the pawn that is in danger.', tag: 'missed-threat', line: 'Bf4 Bxf3 Bxf3 Qxd4' },
        { san: 'h3', text: 'The pawn asks the bishop what it wants, and the bishop shows it.', tag: 'missed-threat', line: 'h3 Bxf3 Bxf3 Qxd4' },
      ],
      otherwise: 'The pawn on d4 is defended by the knight on f3 and the queen on c5, and the knight is about to be exchanged. Count again.',
      hints: ['After the knight is exchanged, what defends d4?', 'Bring another defender to d4.', 'Be3.'],
      check: 'unique',
    },
    {
      kind: 'candidates', title: 'The second question: what does it keep?', orient: 'b',
      fen: THIRD,
      prompt: 'From a third engine game. Black is to move, and the engine rates three moves within a fifth of a pawn of each other. This time none of them makes a threat. Compare them.',
      moves: [
        { san: 'd5', verdict: 'best', text: 'The pawn takes its share of the centre and opens the game. After this there will be no pawn on d6, and the centre can be exchanged off.', ann: ['G:d7>d5'] },
        { san: 'd6', verdict: 'best', text: 'The pawn supports c5 and leaves the square e5 for the e-pawn. After this the centre stays closed, and the pawn will not get to d5 without losing a move.', ann: ['G:d7>d6'] },
        { san: 'Nc6', verdict: 'best', text: 'The knight develops to its natural square. It belongs there whether the d-pawn goes one square or two, and after it Black can still do either.', ann: ['G:b8>c6'] },
      ],
    },
    {
      kind: 'explain', title: 'Play the move you will play anyway', orient: 'b',
      beats: [
        b('**What does the move keep?** The two pawn moves are two different plans, and Black can only have one of them. A pawn that has gone to d5 cannot go back to d6.', 'Y:d7>d5', 'Y:d7>d6'),
        b('The knight move belongs to both plans. Black would play it next move in any case. Played first, it costs nothing and puts off the decision until White has shown one more move of his own.', 'G:b8>c6'),
        b('So when you cannot choose between two plans, look for the move they share and play that. Of two equal moves, prefer the one that can be taken back, or that takes nothing away from you.'),
        b('The engine sees no difference between the three moves here, so this is a way of choosing among equals, and no more than that. When one plan is clearly better, play it.'),
      ],
    },
    {
      kind: 'explain', title: 'The third question: what is it worth?',
      beats: [
        b('**How much time is this choice worth?** If two moves really are of the same value, every minute spent choosing between them is a minute lost. You cannot find a difference that is not there.'),
        b('Give yourself the three questions in order. Does one of them make a threat that the other does not? Does one of them keep more open? If the answer to both is no, play the one you understand better and press the clock.'),
        b('The time you save is for the positions of the last lesson of this module, where one move is right and the others lose.'),
      ],
    },
    {
      kind: 'reason', title: 'In your own words',
      fen: FIRST,
      prompt: 'White can play the queen to c2 or the rook to e1, and the engine rates them the same. Explain why a practical player chooses the queen move, and what he gives up by doing so.',
      ideas: [
        { label: 'The queen move threatens to take on e4 with check', keywords: ['threat', 'e4', 'check', 'attacks'] },
        { label: 'Black then has only one reply that holds', keywords: ['one reply', 'only', 'f5', 'single'] },
        { label: 'Natural moves such as castling lose a pawn', keywords: ['castl', 'natural', 'lose', 'pawn'] },
        { label: 'Against the best reply nothing is given up', keywords: ['nothing', 'same', 'equal', 'best reply', 'no risk'] },
      ],
      model: 'The queen move attacks the pawn on e4 and threatens to take it with check, so Black has to deal with it at once, and only the advance of the f-pawn does. Castling on either side, a queen move or a king move all lose a pawn or more. After the rook move Black has three good replies and can castle in peace. Against the best reply the two moves come to the same thing, so White gives up nothing by choosing the one that asks more. He only gains if Black answers anything else.',
    },
    {
      kind: 'review', title: 'What to keep',
      principle: 'When two moves are worth the same, do not look for a difference in their value. Ask what each asks of the opponent, what each keeps open for you, and how much time the choice deserves.',
      points: [
        'Count the opponent’s good replies. Prefer the move that leaves him one to the move that leaves him three.',
        'The move that asks more is usually the one that makes a threat.',
        'When two plans are equal, play the move they have in common and decide afterwards.',
        'Of two equal moves, prefer the one that can be taken back. Pawn moves cannot.',
        'If none of this separates them, choose and press the clock.',
      ],
      exceptions: [
        'This is for moves of equal value. A move that asks more and is worse against the best reply is a gamble, which is the subject of a later lesson and is right only when you are already in trouble.',
        'A count of replies is not a measure of difficulty. One reply that any player would find is no problem for the opponent at all.',
        'Keeping options open is not a plan. After the shared move has been played, the choice still has to be made.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'If I think long enough I will find which move is better.', reality: 'Often neither is. In all three positions of this lesson the engine rated the moves within a fifth of a pawn of each other.' },
    { myth: 'Setting problems means taking risks.', reality: 'Not among equal moves. The queen move and the rook move were worth the same against the best reply, and against five other replies the queen move left White two pawns or more better.' },
    { myth: 'A threat that can be parried is a wasted move.', reality: 'The parry took the one good reply Black had, and took castling away from him for that move. A threat that can be met only one way is worth making.' },
  ],
  takeaways: [
    'Equal moves: stop looking for a difference.',
    'What does it ask? Count his good replies.',
    'What does it keep? Play the shared move first.',
    'What is it worth? Choose and press the clock.',
  ],
  practice: { themes: ['prac-asks'], count: 8 },
  related: ['b2-m3-irreversible', 'b2-m3-threats'],
});

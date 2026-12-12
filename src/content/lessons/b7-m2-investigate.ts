import { b, defineLesson } from './_dsl';

// Kramnik–Leko, World Championship match, Brissago 2004, game 8 (the published score is in tests/fixtures/games/published.json).
// The engine numbers quoted "at depth N" were measured with this app's engine and an empty memory before each search.
const GAME = '1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.Ba4 Nf6 5.O-O Be7 6.Re1 b5 7.Bb3 O-O 8.c3 d5 9.exd5 Nxd5 10.Nxe5 Nxe5 11.Rxe5 c6 12.d4 Bd6 13.Re1 Qh4 14.g3 Qh3 15.Re4 g5 16.Qf1 Qh5 17.Nd2 Bf5 18.f3 Nf6 19.Re1 Rae8 20.Rxe8 Rxe8 21.a4 Qg6 22.axb5 Bd3 23.Qf2 Re2 24.Qxe2 Bxe2 25.bxa6 Qd3 26.Kf2 Bxf3 27.Nxf3 Ne4+ 28.Ke1 Nxc3 29.bxc3 Qxc3+ 30.Kf2 Qxa1 31.a7 h6 32.h4 g4';
const TOKENS = GAME.split(' ');
/** the game as a move list up to the position before the given move of the given side */
const before = (move: number, side: 'w' | 'b') => TOKENS.slice(0, 2 * (move - 1) + (side === 'b' ? 1 : 0)).join(' ');

export default defineLesson({
  id: 'b7-m2-investigate', band: 7, module: 'b7-m2', order: 1,
  title: 'Investigating with the engine',
  summary: 'An engine gives you a number and a line. Both are answers to a question you chose: this position, searched this deep. Change the question and the answer can change by four pawns. This lesson follows a world championship game in which a line prepared at home lost to moves found at the board, and uses this app’s own engine to show what a short search said about it, what a longer one said, and at which move the answer was different. The method is four habits: ask at more than one depth, walk down the forced moves and ask again at the end, play the move you do not understand, and walk back to find where the number changed.',
  objectives: [
    'Read an engine’s number as the answer to a question: which position, and how deep',
    'Ask the same position at more than one depth, and treat a first choice that changes as a sign that the number is not settled',
    'Walk down a forced line by hand and search again at its end, where the engine no longer has to see through the forced moves',
    'Walk back along a game to find the move at which the number changed, and compare that with what a published account says',
    'Use the depth record on the analysis board of this app to do all of this yourself',
  ],
  concepts: ['analysis.engine'],
  prerequisites: ['b7-m1-compare'],
  minutes: 45, difficulty: 3,
  steps: [
    {
      kind: 'explain', title: 'A number is an answer to a question',
      fen: before(21, 'w'),
      beats: [
        b('You have used the engine’s numbers through six stages. It is time to look at where a number comes from. The engine searched one position to one depth and reports its best line and what that line is worth. Change the position by one move, or the depth by two, and the report can change.'),
        b('So an engine does not tell you about “the line”. It answers a question, and you chose the question. Investigating means asking better ones.'),
        b('Four habits make up the method. Ask at more than one depth. Walk down the forced moves by hand and ask again at the end of them. Play the move you do not understand and look at the reply. And when a game was lost, walk back until you find the move where the number changed.'),
        b('The game is Kramnik against Leko, the eighth of their match at Brissago in 2004. It is a Marshall Attack: Black offered a pawn on move eight and has had the attack ever since. White is that pawn up, and Black’s queen, bishops and knight all point at his king.', 'Y:g1', 'B:d6>g3', 'B:f5>d3'),
        b('The published account says Kramnik “raced through a rare line in his preparation”. He resigned after his thirty-second move. White is about to play his twenty-first move.'),
      ],
    },
    {
      kind: 'sequence', title: 'Into the line',
      fen: before(21, 'w'),
      beats: [b('Two moves by each side. Watch what the black bishop and queen do together.')],
      moves: [
        { san: 'a4', text: 'White opens the a-file for the rook that has not moved. The engine agrees with this move.', ann: ['G:a2>a4'] },
        { san: 'Qg6', text: 'The queen steps behind the bishop, on the diagonal that leads to d3.', ann: ['B:g6>d3'] },
        { san: 'axb5', text: 'White is two pawns up now, and the a-file is open.' },
        { san: 'Bd3', text: 'The bishop attacks the queen, and the queen on g6 guards it. White has to move the queen.', ann: ['R:f1', 'B:g6>d3'] },
      ],
    },
    {
      kind: 'move', title: 'Where does the queen go?',
      fen: before(23, 'w'),
      prompt: 'White to move. The queen is attacked by the bishop. Find the square that keeps the game going.',
      accept: [
        { san: 'Qd1', text: 'Yes. From d1 the queen guards the back rank and the bishop cannot take it. At every depth from 12 to 22 the engine’s count after this move is level, and when you play on from here it stays within about two-thirds of a pawn. The published account gives this move too, with the mark for “interesting”.', grade: 'best' },
      ],
      wrong: [
        { san: 'Qf2', text: 'The move Kramnik played. It looks natural: the queen stays near the king and guards f3. The reply is a rook move onto the square next to the queen. You will see it in a moment, and you will see what the engine makes of it at different depths.', tag: 'calculation', line: 'Qf2 Re2' },
        { san: 'Qg2', text: 'The rook checks on e1, the king has to step to f2, the rook checks again from e2 and takes the queen on g2 next move: a queen for a rook.', tag: 'tactical-oversight', line: 'Qg2 Re1+ Kf2 Re2+ Kg1 Rxg2+' },
        { san: 'Bc2', text: 'This attacks the bishop with a piece that nothing guards. The bishop takes it, and a move later it is back on d3. At depth 18 the engine gives Black two and a half pawns.', tag: 'hanging-piece', line: 'Bc2 Bxc2 bxa6 Bd3' },
      ],
      otherwise: 'The queen needs a square where the bishop does not attack it and where a rook check on e1 does not hurt. There is one.',
      hints: ['The bishop on d3 attacks along the diagonal to f1. Which squares can the queen reach that are off that diagonal?', 'A rook check on e1 is coming. The queen should be able to answer it.', 'Qd1.'],
      check: 'top', depth: 18,
    },
    {
      kind: 'sequence', title: 'The rook next to the queen',
      fen: before(23, 'w'),
      beats: [b('The game went another way.')],
      moves: [
        { san: 'Qf2', text: 'Kramnik’s move.', ann: ['Y:f2'] },
        { san: 'Re2', text: 'The rook goes to the second rank, guarded by the bishop, and attacks the queen.', ann: ['R:f2', 'B:d3>e2'] },
      ],
    },
    {
      kind: 'choice', title: 'Two depths, two answers',
      fen: before(24, 'w'),
      prompt: 'White to move. Ask this app’s engine about this position twice. Searched to depth 14 it says: take the rook with the queen, and Black is better by about two-thirds of a pawn. Searched to depth 16 it says: White is three pawns down whatever he plays. What do you do with two answers?',
      options: [
        { text: 'Take the middle: Black is probably about two pawns better.', why: 'The two numbers are not two measurements of one thing with an error between them. The deeper search has seen something the shallower one has not. An average of “has seen it” and “has not seen it” describes nothing.' },
        { text: 'Believe the deeper search and stop there.', why: 'The deeper one is more likely to be right. But a number that moved by more than two pawns in two steps of depth may move again, and you still do not know what the search found. Stopping here leaves you with a verdict and no understanding.' },
        { text: 'Treat the number as unsettled. Play the forced moves by hand and search again at the end of them.', correct: true, why: 'Yes. A change like this means a search at depth 14 could not see to the end of something forced. So walk there yourself: the queen takes, the bishop takes back, the pawn takes on a6. Then ask again, with the forced moves already behind you. The engine now starts three moves closer to whatever it missed.' },
        { text: 'Conclude that engines cannot be trusted in sharp positions, and judge by eye.', why: 'By eye this position is a queen for a rook and three pawns with a passed pawn two steps from the eighth rank, which looks playable for White. The engine at depth 16 knows better than that. The task is to find out what it knows.' },
      ],
    },
    {
      kind: 'sequence', title: 'The forced moves',
      fen: before(24, 'w'),
      beats: [b('Three moves, each the only one that makes sense once the one before it has been played.')],
      moves: [
        { san: 'Qxe2', text: 'The queen takes the rook. The published account puts a question mark here and adds that the other try, taking on a6 at once, is “better (but still losing)”. So the account, too, has White lost before this move.' },
        { san: 'Bxe2' },
        { san: 'bxa6', text: 'White has a rook and three pawns for the queen, and a passed pawn on a6 with two squares to go. The account says that Kramnik’s preparation went as far as the next move and that he believed the passed pawn gave him compensation.', ann: ['G:a6>a8', 'Y:a6'] },
      ],
    },
    {
      kind: 'move', title: 'The position at the end of the line', orient: 'b',
      fen: before(25, 'b'),
      prompt: 'Black to move. This is the position to ask the engine about. Before you do, find the move yourself: a quiet queen move that sets up everything that follows.',
      accept: [
        { san: 'Qd3', text: 'Leko’s move. The queen attacks the knight and the pawn on f3, looks along the diagonal at the pawn on a6, and is one step from a check on e3. At depth 22 the engine gives Black four and a half pawns. Now the important part: searched from this position on a fresh page, this app’s engine does not have this move as its first choice until depth 11, drops it again at depth 12, and settles on it only from depth 13. Up to then it prefers to deal with the a-pawn.', grade: 'best' },
      ],
      wrong: [
        { san: 'Bxa6', text: 'The capture a search of depth 12 chooses. The rook takes the bishop, and Black has a queen for a rook, a bishop and two pawns: better, by about a pawn and a half at depth 22, and nothing like winning. The pawn was not the thing to worry about.', tag: 'missed-plan', line: 'Bxa6 Rxa6' },
        { san: 'Bb8', text: 'The retreat a search of depth 6 to 10 chooses: it stops the pawn on a7. White pushes anyway, the bishop takes, the rook takes back, and Black has given a bishop for the pawn. At depth 18 the engine gives Black about half a pawn. Compare that with four and a half.', tag: 'passive-play', line: 'Bb8 a7 Bxa7 Rxa7' },
        { san: 'Kg7', text: 'A useful move, since it takes the king off the back rank where the pawn would queen with check. But it gives White a move, and he uses it to offer the exchange of bishops on c4. At depth 22 the engine gives Black under two pawns.', tag: 'missed-plan', line: 'Kg7 Bc4' },
      ],
      otherwise: 'Leave the a-pawn alone for one move. Look for a queen move that attacks two things near the white king and prepares a check.',
      hints: ['The pawn on f3 is guarded only by the knight. Which black pieces can attack it?', 'The queen can reach a square from which it attacks the knight on d2 and the pawn on f3 at once.', 'Qd3.'],
      check: 'unique', depth: 18,
    },
    {
      kind: 'squares', title: 'Count the attackers of f3',
      fen: `${before(25, 'b')} Qd3`,
      prompt: 'Tap every black piece that attacks the pawn on f3.',
      what: 'squares', answer: ['d3', 'e2'],
      right: 'The queen and the bishop: two attackers. The pawn has one guard, the knight on d2, and the queen attacks that knight as well. If nothing changes, the bishop takes on f3. And if White pushes the a-pawn instead, the queen checks on e3 and the capture on f3 comes with check.',
      wrongText: 'The knight on f6 and the pawn on g5 do not attack f3. Look along the third rank and along the diagonal from e2.',
      revealAnn: ['B:d3>f3', 'B:e2>f3', 'R:f3', 'Y:d2'],
      hints: ['One of them attacks along the third rank.', 'The other stands next to the pawn, on a diagonal.', 'The queen on d3 and the bishop on e2.'],
    },
    {
      kind: 'sequence', title: 'A second guard',
      fen: `${before(25, 'b')} Qd3`,
      beats: [b('White brings a second guard to f3. Every move loses by now: after the best of them the engine gives Black more than four pawns.')],
      moves: [
        { san: 'Kf2', text: 'The king guards f3 and attacks the bishop. The account gives the push of the a-pawn instead and shows that it loses to the check on e3 followed by the capture on f3.', ann: ['G:f2>f3', 'R:e2'] },
      ],
    },
    {
      kind: 'move', title: 'Two guards are not enough', orient: 'b',
      fen: before(26, 'b'),
      prompt: 'Black to move. The pawn on f3 is attacked twice and guarded twice, and the bishop on e2 is attacked by the king. Find the move the account marks with two exclamation marks.',
      accept: [
        { san: 'Bxf3', text: 'The bishop takes anyway. The king cannot take back, because the queen guards f3. So the knight takes, and that was the knight that stood between the queen and the pawns on the other side. Black’s knight comes in with check and the white king is driven back to the first rank. At depth 22 the engine gives Black more than five pawns.', grade: 'best' },
        { san: 'Bf4', text: 'This wins as well, and it is a small lesson of its own. Searched from the position on the board to depth 22, this app’s engine listed this move third and gave Black under a pawn for it. Searched from the position after it, to the same depth, it gives Black more than five: the pawn takes the bishop, the knight checks on e4, and when the knight is taken the queen takes on f3 with check. The move was the same. The question was asked one move further down.', grade: 'good' },
      ],
      wrong: [
        { san: 'Bxg3+', text: 'Also a sacrifice, and the wrong one. The pawn takes, and after the same capture on f3 the engine’s count at depth 20 is 0.0.', tag: 'calculation', line: 'Bxg3+ hxg3 Bxf3 Nxf3' },
      ],
      otherwise: 'The bishop on e2 is attacked and will not be saved by retreating. Use it.',
      hints: ['The bishop is attacked. What can it take?', 'Count again who guards f3 for Black after the capture: can the king really take back?', 'Bxf3.'],
      check: 'top', depth: 18,
    },
    {
      kind: 'sequence', title: 'The king goes back',
      fen: `${before(26, 'b')} Bxf3`,
      beats: [b('Three moves, two of them checks.')],
      moves: [
        { san: 'Nxf3' },
        { san: 'Ne4+', text: 'Leko’s check. The engine prefers the check from g4 by about two pawns at depth 18. Both win.', ann: ['R:f2'] },
        { san: 'Ke1', text: 'The only square that does not lose at once.' },
      ],
    },
    {
      kind: 'move', title: 'Which pawn?', orient: 'b',
      fen: before(28, 'b'),
      prompt: 'Black to move. The knight on f3 can be taken by the queen. The account says that capture “leads only to a draw”. Find the move that wins.',
      accept: [
        { san: 'Nxc3', text: 'The knight takes the pawn on c3. The pawn takes back, the queen takes that pawn with check, and after the king moves it takes the rook on a1. At depth 18 the engine gives Black about five pawns.', grade: 'best' },
      ],
      wrong: [
        { san: 'Qxf3', text: 'The capture the account warns about. White pushes the pawn to a7, Black has to give checks, and the engine’s count at depth 20 is 0.0: a draw by repetition.', tag: 'calculation', line: 'Qxf3 a7 Qf2+ Kd1 Qf1+ Kc2 Qe2+' },
        { san: 'Nxg3', text: 'This wins a pawn on the wrong side. At depth 20 the engine gives Black about a pawn and a half: three pawns less than the capture on c3.', tag: 'calculation', line: 'Nxg3 Bd1' },
      ],
      otherwise: 'Do not take the knight. Look at the pawns around the white king on the queen’s side of it.',
      hints: ['The king on e1 can run to d1 and c2 if the queen takes on f3. What keeps those squares safe for it?', 'Remove the pawn on c3 and the queen comes in with check.', 'Nxc3.'],
      check: 'unique', depth: 18,
    },
    {
      kind: 'sequence', title: 'The end',
      fen: `${before(28, 'b')} Nxc3`,
      beats: [b('The rest is short.')],
      moves: [
        { san: 'bxc3' },
        { san: 'Qxc3+', ann: ['R:e1'] },
        { san: 'Kf2' },
        { san: 'Qxa1', text: 'Black has a queen and a bishop for two bishops and a knight, and the a-pawn will fall.' },
        { san: 'a7' },
        { san: 'h6' },
        { san: 'h4' },
        { san: 'g4', text: 'White resigned. The knight has to move, and the queen takes the pawn on a7.' },
      ],
    },
    {
      kind: 'explain', title: 'What each depth said',
      fen: before(25, 'b'),
      beats: [
        b('Go back to the position after White’s twenty-fifth move and look at it the way the engine did, depth by depth. The analysis board of this app keeps that record for you under the engine’s lines.', 'Y:a6'),
        b('On a fresh page the record reads: depths 6 to 10, the bishop retreat to b8; depth 11, the queen move; depth 12, the capture on a6; from depth 13 on, the queen move, with a count that grows from about a pawn to more than four. Your screen may differ a little, because the engine remembers what it has searched before.'),
        b('So a search stopped at depth 12 says: Black takes the a-pawn and is a little better. That is the picture of the position in which White’s passed pawn is the main fact. One step deeper the picture is the opposite: the pawn does not matter and the king does.', 'R:g1', 'R:f3'),
        b('Now walk back one move, to the position before the queen took the rook. Up to depth 14 the engine still recommends the capture and counts about two-thirds of a pawn for Black. By depth 16 from there it sees what it sees at depth 13 from here. The forced moves cost it about three steps of depth.'),
        b('Walk back once more, to the position where the queen was attacked. At every depth from 8 to 22 this app’s engine prefers the queen move to d1, and counts the move played as worse by more than half a pawn. The number changed there, at move 23.'),
        b('Two cautions. These are the numbers of the engine in this app, measured when the lesson was written. They say nothing about what any program showed in 2004. The account reports that a program of the time found the refutation in about twenty seconds, and it quotes one of that program’s authors, who suggests the analysis may have been stopped before the forced moves were played out, so that the refutation “was hidden in the sheer amount of preparation”. Nobody quoted there claims to know.'),
      ],
    },
    {
      kind: 'choice', title: 'Where did the number change?',
      fen: before(23, 'w'),
      prompt: 'The published account puts its question mark on White’s 24th move, the capture of the rook. Where does this app’s engine say the game was lost?',
      options: [
        { text: 'At move 21, when White opened the a-file.', why: 'The pawn move is the engine’s first choice at every depth from 16 to 22, with a count close to level.' },
        { text: 'At move 23, when the queen went to f2 and not to d1.', correct: true, why: 'Yes. With the queen on d1 the count is level at every depth from 12 up. After the move played it is more than three pawns for Black at depth 22. The account does not mark this move. It gives the move to d1 as an interesting alternative, and it does say that the other 24th move is “still losing”, so it agrees that White was lost by then.' },
        { text: 'At move 24, as the account marks it.', why: 'By move 24 every move loses: at depth 22 the engine gives Black more than three pawns after the best of them. The capture of the rook is about a pawn worse than that, so the question mark is fair, but the game was not lost there.' },
        { text: 'At move 26, when the king went to f2.', why: 'Every move lost by then: the engine gives Black more than four pawns after the best of them.' },
      ],
    },
    {
      kind: 'reason', title: 'Your questions',
      fen: before(25, 'b'),
      prompt: 'You have a sharp line prepared, and an engine has told you it is playable. Write down what you would do before you trust that verdict in a game.',
      ideas: [
        { label: 'Ask at more than one depth', keywords: ['depth', 'deeper', 'longer', 'more time', 'several depths', 'leave it running', 'shallow'] },
        { label: 'Play the forced moves by hand and search at the end', keywords: ['forced', 'end of the line', 'play out', 'play the moves', 'by hand', 'walk down', 'at the end', 'further down'] },
        { label: 'Watch for a first choice that changes', keywords: ['changes', 'changed', 'first choice', 'not settled', 'unsettled', 'jumps', 'moves about', 'unstable'] },
        { label: 'Try the opponent’s forcing moves yourself', keywords: ['sacrifice', 'check', 'capture', 'forcing', 'opponent', 'his best', 'refut', 'try', 'why not'] },
        { label: 'Walk back to where the number changed', keywords: ['walk back', 'go back', 'where', 'which move', 'earlier', 'changed', 'first move'] },
        { label: 'Know the idea, not only the verdict', keywords: ['understand', 'idea', 'why', 'reason', 'remember', 'verdict', 'explain'] },
      ],
      model: 'I would not trust one number. First I would let the engine search the starting position to at least two depths and look at whether its first choice stays the same; if it changes, the number is not settled. Then I would play the forced moves on the board myself and search again at the end of them, because the engine sees much further from there. In each position I would try the opponent’s checks, captures and sacrifices by hand and look at the replies. If the line turns out bad, I would walk back move by move to find where the number changed, so that I know which of my moves to replace. And I would write down the idea that makes the line work or fail, so that at the board I remember a reason and not a verdict.',
    },
    {
      kind: 'review', title: 'What to keep',
      fen: before(25, 'b'),
      principle: 'An engine’s number answers a question you chose: this position, this deep. Investigating means changing the question: more depth, a position further down the forced line, a move you want explained, and the move before, until you know where the number changed and why.',
      points: [
        'One position, one engine: at depth 12 its first choice was to take the a-pawn, for a count under a pawn. From depth 13 its first choice was the queen move, and by depth 22 the count was four and a half pawns.',
        'A first choice that changes as the search deepens means the number is not settled. The analysis board of this app shows that record under the engine’s lines.',
        'Forced moves cost depth. From the position three moves earlier the same engine saw by depth 16 what it saw at depth 13 from the end of the forced line. Play the forced moves by hand and ask there.',
        'The move that lost was the queen move at 23: at every depth the engine preferred the other square. The published account marks move 24 and says the alternative there was still losing.',
        'Playing a move and searching after it can change its number as much as depth does. At move 26 a second bishop sacrifice was listed at under a pawn from the position before it and at more than five pawns from the position after it.',
        'The quiet move was the hard one to find. The sacrifice on f3 that follows it is the engine’s first choice at depth 6, and the one on c3 at depth 8.',
        'What any program showed during the preparation in 2004 is not known. The account offers two guesses and calls neither a fact, and this lesson adds none.',
        'A verdict is what you forget at the board. An idea is what you remember: here, that the pawn on f3 had one guard and the queen could attack the guard and the pawn at once.',
      ],
    },
  ],
  misconceptions: [
    { myth: 'The engine’s number for a position is a fact about the position.', reality: 'It is a fact about one search. In the position after White’s 25th move this app’s engine gave Black under a pawn at depth 12 and four and a half at depth 22.' },
    { myth: 'If the engine approves the first move of a forced line, the line has been checked.', reality: 'From the start of the forced line the engine saw the refutation by depth 16. From the end of it, at depth 13. A line is checked when its last position has been searched, not its first.' },
    { myth: 'A deeper search only refines the number a little.', reality: 'It can reverse the picture. At depth 12 the main fact of the position was White’s passed pawn. At depth 13 it was White’s king.' },
    { myth: 'Using an engine means playing its first choice.', reality: 'It means asking it questions until you can say in a sentence why the first choice is right. Here the sentence is short: the pawn on f3 has one guard, and the queen attacks both.' },
  ],
  takeaways: [
    'A number answers a question: which position, how deep.',
    'Ask at more than one depth. A changing first choice is a warning.',
    'Play the forced moves by hand, then search at the end.',
    'Play the move you doubt, then search after it.',
    'Walk back to the move where the number changed.',
    'Keep the idea, not the verdict.',
  ],
  related: ['b6-m3-self', 'b6-m1-deep', 'b7-m1-compensation'],
  practice: { themes: ['short-search'], count: 6, note: 'Six positions from the drill of this module, “What the short search missed”. In each, a search to depth 8 plays one move and searches to depths 18 and 20 play another, and the short search’s move is a pawn and a half or more worse. You are told the short search’s move. Find the other one, and before you look at the answer, say what the short search had not seen. Afterwards you are shown the first choice at each depth from 6 to 20: the same record the analysis board keeps.' },
});

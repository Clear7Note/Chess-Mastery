/**
 * Endgame Academy exercises: positions played out against the engine.
 *
 * Plain data, like the lessons. Every starting position is checked by `npm run validate:content`: a position to be
 * won must be clearly winning for the learner by the engine's count, and a position to be held must be level.
 */
export type EndgameGoal = 'mate' | 'promote' | 'draw' | 'win';

/** one starting position; `you` and `goal` default to the exercise's own */
/** `gain`: for a 'win', how many pawns of material the learner must gain before the engine is asked whether the game is decided (default 3) */
/**
 * `pawnTo`: for a 'win' whose last phase is a technique taught later. The exercise also ends, as solved, when the learner
 * has a pawn on this rank (counted from the learner's own side) and the engine still rates the position as won.
 * `after` is added to the closing message, to say what comes next.
 */
export interface EndgameStart { fen: string; you?: 'w' | 'b'; goal?: EndgameGoal; maxMoves?: number; gain?: number; pawnTo?: number; after?: string; note?: string }

export interface EndgameExercise {
  id: string; title: string; concept: string; summary: string; you: 'w' | 'b';
  goal: EndgameGoal; maxMoves: number; difficulty: number;
  /** 1 = first stage (1000 to 1200), 2 = second stage, 3 = third stage (1400 to 1600) */
  band?: 1 | 2 | 3;
  fens?: string[]; random?: 'kqk' | 'krk';
  /** starting positions with their own side or goal (used when one idea has both a winning and a drawing side) */
  starts?: EndgameStart[];
  tips: string[]; debrief: string;
}

/** a starting position with side and goal filled in */
export interface ResolvedStart { fen: string; you: 'w' | 'b'; goal: EndgameGoal; maxMoves: number; gain: number; pawnTo?: number; after?: string; note?: string }

/** every starting position of an exercise, with side and goal filled in */
export const startsOf = (e: EndgameExercise): ResolvedStart[] => {
  const raw: EndgameStart[] = e.starts ?? (e.fens ?? []).map((fen) => ({ fen }));
  return raw.map((s) => ({ ...s, you: s.you ?? e.you, goal: s.goal ?? e.goal, maxMoves: s.maxMoves ?? e.maxMoves, gain: s.gain ?? 3 }));
};

/** evidence id of one attempt: the exercise, and the starting position when the exercise has several fixed ones */
export const endgameItemId = (e: EndgameExercise, startIndex?: number) => (e.starts && startIndex !== undefined ? `end-${e.id}#${startIndex}` : `end-${e.id}`);
export const isEndgameItem = (itemId: string | undefined, exerciseId: string) => itemId === `end-${exerciseId}` || !!itemId?.startsWith(`end-${exerciseId}#`);
/** how many of an exercise's fixed starting positions have been solved at least once */
export function endgameSolved(e: EndgameExercise, evidence: { itemId?: string; ok: boolean }[]): { solved: number; of: number } {
  if (!e.starts) return { solved: evidence.some((x) => x.ok && x.itemId === `end-${e.id}`) ? 1 : 0, of: 1 };
  return { solved: e.starts.filter((_, i) => evidence.some((x) => x.ok && x.itemId === `end-${e.id}#${i}`)).length, of: e.starts.length };
}

const PIECE_VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 };
/** material balance from one side's point of view, in pawns */
export function materialLead(fen: string, you: 'w' | 'b'): number {
  let lead = 0;
  for (const ch of fen.split(' ')[0]) { const v = PIECE_VALUE[ch.toLowerCase()]; if (v) lead += (ch !== ch.toLowerCase()) === (you === 'w') ? v : -v; }
  return lead;
}
/** does the side have a pawn on this rank, counted from its own side of the board (2 = where its pawns start)? */
export function pawnOnRank(fen: string, you: 'w' | 'b', rank: number): boolean {
  const rows = fen.split(' ')[0].split('/'); // rows[0] is the eighth rank
  const row = rows[you === 'w' ? 8 - rank : rank - 1] ?? '';
  return row.includes(you === 'w' ? 'P' : 'p');
}
/**
 * How the trainer judges a position, in centipawns from the learner's side. A "win" exercise is done when the
 * learner's material lead has grown by the start's `gain` and the engine agrees the game is decided; it is failed at the
 * move where the engine's evaluation drops below WIN_SLIP. A "draw" exercise is failed below DRAW_SLIP. A start with
 * `pawnTo` is also done when the pawn stands on that rank and the evaluation is still at least START_WIN.
 */
export const ENDGAME_RULES = { WIN_SURE: 500, WIN_SLIP: 200, DRAW_SLIP: -250, START_WIN: 300, START_DRAW: -90 };

/** practice theme of a lesson whose practice is one of these exercises */
export const ENDGAME_DRILL_PREFIX = 'endgame-drill:';
export const endgameOfTheme = (t: string) => (t.startsWith(ENDGAME_DRILL_PREFIX) ? ENDGAME_EXERCISES.find((e) => e.id === t.slice(ENDGAME_DRILL_PREFIX.length)) : undefined);

export const ENDGAME_EXERCISES: EndgameExercise[] = [
  { id: 'ladder', title: 'Two rooks: the ladder', concept: 'endgame.mating-patterns', you: 'w', goal: 'mate', maxMoves: 14, difficulty: 800, fens: ['8/8/8/4k3/8/8/R7/1R4K1 w - - 0 1', '8/8/3k4/8/8/8/7R/K5R1 w - - 0 1', '5k2/8/8/8/8/R7/1R6/6K1 w - - 0 1'],
    summary: 'Drive the king to the edge with two rooks taking turns.',
    tips: ['One rook holds a rank as a wall; the other gives check on the next rank.', 'When the king attacks a rook, move it to the far side of the same rank. Do not let go of the wall.'],
    debrief: 'The rooks climbed rank by rank like a ladder. The same pattern works with a queen and a rook.' },
  { id: 'kqk', title: 'King and queen against king', concept: 'endgame.kqk', you: 'w', goal: 'mate', maxMoves: 16, difficulty: 950, random: 'kqk',
    summary: 'Shrink the box with the queen, bring your king, deliver mate. Beware stalemate.',
    tips: ['Put the queen a knight’s move away from the enemy king. Each time it moves, follow it and the box shrinks.', 'When the king is on the edge, stop moving the queen and bring your own king.', 'Before every queen move ask: does the king still have a legal move? If not, and it is not check, it is stalemate.'],
    debrief: 'The queen confined, the king helped, and mate came on the edge. From any position this takes at most ten moves with best play.' },
  { id: 'krk', title: 'King and rook against king', concept: 'endgame.krk', you: 'w', goal: 'mate', maxMoves: 26, difficulty: 1150, random: 'krk',
    summary: 'The rook builds the box; your king does the pushing. Needs patience and a waiting move.',
    tips: ['The rook cuts the king off along a rank or file. It cannot push alone: your king must come.', 'When the kings stand opposite each other with one square between them, a rook check drives the king back a rank.', 'If it is your move and the kings are not opposite, make a waiting move with the rook along its line.'],
    debrief: 'King and rook worked together: the rook as the wall, the king taking the squares in front. With best play it never takes more than sixteen moves.' },
  { id: 'kp-win', title: 'King and pawn: escort it home', concept: 'endgame.key-squares', you: 'w', goal: 'promote', maxMoves: 22, difficulty: 1100, fens: ['4k3/8/4K3/4P3/8/8/8/8 w - - 0 1', '8/5k2/8/8/4K3/4P3/8/8 w - - 0 1', '6k1/8/8/8/8/8/4P3/4K3 w - - 0 1'],
    summary: 'Lead with the king. The pawn follows only when the road is clear.',
    tips: ['The king goes in front of the pawn, not behind it.', 'Aim for the squares two ranks ahead of the pawn (the key squares). Once your king stands on one, the pawn promotes.', 'Keep a pawn move in reserve: it lets you hand the move to your opponent when the kings face each other.'],
    debrief: 'The king reached a key square in front of the pawn, and from there the defender could only step aside.' },
  { id: 'kp-hold', title: 'King against king and pawn: hold the draw', concept: 'endgame.opposition', you: 'b', goal: 'draw', maxMoves: 14, difficulty: 1200, fens: ['8/2k5/8/2K5/2P5/8/8/8 w - - 0 1', '8/8/8/8/3k4/8/3KP3/8 w - - 0 1', '8/8/4k3/8/4K3/4P3/8/8 w - - 0 1'],
    summary: 'You are a pawn down. Stay in front of the pawn and take the opposition.',
    tips: ['Stand directly in front of the pawn whenever you can.', 'When the enemy king steps beside its pawn, face it with one square between the kings: that is the opposition.', 'When you must retreat, go straight back, so you can meet either side step by stepping in front again.'],
    debrief: 'By keeping the opposition you never let the attacking king reach a key square. This one skill saves many half points.' },
  { id: 'square', title: 'Catch the passed pawn', concept: 'endgame.square', you: 'b', goal: 'draw', maxMoves: 8, difficulty: 1000, fens: ['8/8/8/4k3/P7/8/8/7K w - - 0 1', '8/8/8/8/5k1P/8/8/K7 w - - 0 1', '8/8/2k5/8/8/7P/8/K7 w - - 0 1'],
    summary: 'No calculation: draw the square of the pawn and step into it.',
    tips: ['Picture a square from the pawn to its queening square and the same distance sideways.', 'If your king can step inside that square on its move, it catches the pawn. Move diagonally towards the queening corner.'],
    debrief: 'The king entered the square of the pawn and arrived in time. The square is redrawn, one rank smaller, after each pawn move.' },

  { id: 'kp-technique', band: 2, title: 'King and pawn: four positions to know', concept: 'endgame.kp-technique', you: 'w', goal: 'win', maxMoves: 26, difficulty: 1300,
    summary: 'A mined square, a shoulder, a king that does two jobs, and the corner in front of a rook pawn.',
    starts: [
      { fen: '8/8/8/3p1K2/3P4/1k6/8/8 w - - 0 1', gain: 1, maxMoves: 10, note: 'Both pawns are blocked. The square beside your pawn is mined: whoever steps next to the pawns first loses his own.' },
      { fen: '8/p7/P3K3/8/8/2k5/8/8 w - - 0 1', gain: 1, maxMoves: 12, note: 'You will win the pawn on a7 either way. Choose the road that keeps the black king away from c7.' },
      { fen: '7K/8/k1P5/7p/8/8/8/8 w - - 0 1', goal: 'draw', maxMoves: 8, note: 'Your king looks too far from both pawns. Move it along the diagonal, towards both at once.' },
      { fen: '8/8/8/8/8/2k5/7P/6K1 w - - 0 1', you: 'b', goal: 'draw', maxMoves: 14, note: 'A rook pawn cannot win if your king reaches the corner in front of it.' },
    ],
    tips: ['Two blocked pawns with the kings beside them: the king that has to move loses its pawn. Arrive so that your opponent is the one to move.', 'When two roads to a square are equally long, take the one that also blocks the enemy king.', 'A king moving diagonally gets closer to two places at once.', 'Against a rook pawn, the corner square is a safe house: the king there can only be stalemated.'],
    debrief: 'These four ideas, the mined square, the shoulder, the double-purpose king march and the rook-pawn corner, decide a large share of real pawn endings.' },
  { id: 'passed-pawns', band: 2, title: 'Outside and protected passed pawns', concept: 'endgame.passed-pawns', you: 'w', goal: 'win', maxMoves: 30, difficulty: 1300,
    summary: 'Use a far-away passed pawn as a decoy, and a protected one as an anchor.',
    starts: [
      { fen: '8/6pp/8/2k1p3/P7/2K5/6PP/8 w - - 0 1', note: 'The a-pawn is far from everything else. Let it be the decoy.' },
      { fen: '8/pp3k2/8/8/7P/8/PP3K2/8 w - - 0 1', note: 'One pawn more, and it is on the outside. Where does the black king have to go?' },
      { fen: '8/8/3k4/2pP3p/2P4P/6K1/8/8 w - - 0 1', note: 'The d-pawn is protected by the c-pawn. What does that free your king to do?' },
    ],
    tips: ['An outside passed pawn is a decoy. Push it until the enemy king has to go to it, then take your own king to the other wing.', 'Do not defend the decoy. Its job is to be captured far away from the pawns that matter.', 'A protected passed pawn looks after itself: the enemy king cannot take it and cannot leave its square. Your own king is free to go hunting.'],
    debrief: 'The passed pawn did not have to promote. It only had to take the enemy king to the wrong side of the board.' },
  { id: 'breakthrough', band: 2, title: 'The pawn breakthrough', concept: 'endgame.breakthrough', you: 'w', goal: 'win', maxMoves: 13, difficulty: 1350,
    summary: 'Three pawns face three. Sacrifice two to make a queen out of the third, or stop it from the other side.',
    starts: [
      { fen: '7k/ppp5/8/PPP5/8/8/8/7K w - - 0 1', note: 'Start with the middle pawn. Whichever way it is taken, a second sacrifice clears the road.' },
      { fen: '7k/pp6/2p5/PPP5/8/8/8/7K w - - 0 1', note: 'Not the textbook formation: the black c-pawn has already moved. Try each pawn move and ask whether Black can answer by simply pushing past.' },
      { fen: '7k/ppp5/8/PPP5/8/8/8/7K b - - 0 1', you: 'b', goal: 'draw', maxMoves: 8, note: 'It is your move, and White threatens to break through. One pawn move stops it. King moves do not.' },
    ],
    tips: ['Push the middle pawn first.', 'If the c-pawn takes, push the a-pawn; if the a-pawn takes, push the c-pawn. One white pawn gets through.', 'Before you start, check that the enemy king is outside the square of the pawn that will run.', 'As the defender, meet the middle pawn with your own middle pawn before it arrives.'],
    debrief: 'Counting pawns told you nothing here. What mattered was that one pawn could be freed by giving up the other two, and that the king was too far away to catch it.' },
  { id: 'rook-activity', band: 2, title: 'Active rook, active king', concept: 'endgame.rook-activity', you: 'w', goal: 'win', maxMoves: 26, difficulty: 1400,
    summary: 'A rook stuck in front of a pawn can only wait. Win against one, then hold a pawn-down ending with a rook that stays active.',
    starts: [
      { fen: '8/1r3pk1/1P4p1/7p/7P/4K1P1/1R3P2/8 w - - 0 1', maxMoves: 16, note: 'Black’s rook is stuck in front of your pawn and cannot leave. Yours is free. Bring the king to the queenside: when it reaches the pawn, the black rook has to give itself up.' },
      { fen: 'R7/5pk1/6p1/P6p/7P/6P1/r4PK1/8 w - - 0 1', you: 'b', goal: 'draw', maxMoves: 16, note: 'You are a pawn down, but White’s rook is in front of its own pawn and yours is behind it. Keep it there and the pawn cannot advance safely.' },
    ],
    tips: ['When the rook cannot do more, the king must. In a rook ending the king is the second attacker.', 'A rook that blockades a pawn from the front is passive: it can only wait.', 'When your king reaches the pawn, the blockading rook has to give itself up for it.', 'As the defender, keep your rook behind the passed pawn and your king near your own pawns. If the white king walks to the pawn, check it from behind.'],
    debrief: 'The pawns were the same in each position. The result depended on which rook was free to move and which king arrived first.' },
  { id: 'rook-behind', band: 2, title: 'Rooks behind passed pawns', concept: 'endgame.rook-behind', you: 'w', goal: 'win', maxMoves: 26, difficulty: 1400,
    summary: 'Behind your own passed pawn the rook gains room with every step. Behind the enemy’s, it holds the draw.',
    starts: [
      { fen: '8/7k/Pr6/8/4K3/8/8/3R4 w - - 0 1', note: 'The pawn is attacked. Defend it from the square where your rook will support every step it takes.' },
      { fen: '8/r4pk1/P5p1/7p/7P/6P1/R4PK1/8 w - - 0 1', note: 'Your rook is behind the pawn and Black’s is in front of it. Walk the king to b6.' },
      { fen: 'R7/P7/5k2/8/8/8/6K1/r7 b - - 0 1', you: 'b', goal: 'draw', maxMoves: 12, note: 'Your rook is behind the pawn, where it belongs. The danger is a rook check that uncovers an attack on your rook. Your king has exactly two safe squares.' },
    ],
    tips: ['A rook behind its own passed pawn has more squares each time the pawn advances. A rook in front of it has fewer.', 'With the rooks placed like that, bring your king to the pawn. The defender cannot do the same without giving up his other pawns.', 'As the defender with the pawn on the seventh rank: rook behind the pawn, king on g7 or h7, and nowhere else.'],
    debrief: 'Tarrasch’s rule, that rooks belong behind passed pawns, is the most useful single rule in rook endings. It holds for your own pawns and for your opponent’s.' },
  { id: 'rook-pawn', band: 2, title: 'Rook and pawn against rook: first principles', concept: 'endgame.rook-pawn', you: 'b', goal: 'draw', maxMoves: 16, difficulty: 1450,
    summary: 'King in front of the pawn: a draw. King cut off from it: a loss. Play both sides.',
    starts: [
      { fen: '8/5k2/8/3PK3/8/8/7r/R7 b - - 0 1', maxMoves: 14, note: 'Your king is beside the pawn and it is your move. Get in front of the pawn now, before the rook cuts you off.' },
      { fen: '4k3/8/8/4PK2/8/8/7r/R7 w - - 0 1', maxMoves: 16, note: 'Your king is in front of the pawn. Keep your rook on your third rank so the white king cannot come forward. When the pawn advances to that rank, go to the far end and check from behind.' },
      { fen: '8/8/1k6/8/4PK2/8/7r/3R4 w - - 0 1', you: 'w', goal: 'win', maxMoves: 24, pawnTo: 7, after: 'Turning this into a queen is a set technique known as Lucena’s position, and it is the first chapter of the next stage.', note: 'The black king is cut off, three files from the pawn. Keep your rook on the d-file, lead with the king, and bring the pawn to the seventh rank.' },
    ],
    tips: ['The defending king belongs on the queening square, or as close to it as it can get.', 'With the king in front: rook on the third rank until the pawn reaches it, then to the far end of the board for checks from behind.', 'The attacker cuts the king off along a file with the rook and does not let go.', 'Checks need distance. A rook next to the king it is checking simply gets attacked.'],
    debrief: 'Most rook endings are decided by where the defending king stands. The drawing set-up you used is known as Philidor’s position; the exact winning method when the king is cut off, Lucena’s position, opens the next stage.' },
  { id: 'bishop-knight', band: 2, title: 'Bishop against knight', concept: 'endgame.bishop-knight', you: 'w', goal: 'win', maxMoves: 30, difficulty: 1400,
    summary: 'Trap a knight on the edge, run a pawn the knight cannot reach, and beat a bad bishop with a good knight.',
    starts: [
      { fen: '5k2/6pp/8/n2B4/8/1P4PP/5K2/8 w - - 0 1', note: 'Look at the knight’s four squares. Your bishop covers every one of them.' },
      { fen: '8/8/3n1kp1/7p/P6P/3B1KP1/8/8 w - - 0 1', note: 'Pawns on both wings. The bishop can watch one wing from the other; the knight has to be on the spot.' },
      { fen: '8/8/4k1p1/1p1bP2p/pP1K1P1P/P5P1/3N4/8 w - - 0 1', note: 'Black’s queenside pawns stand on the colour of his own bishop, where your knight can attack them and the bishop can only defend.' },
    ],
    tips: ['A knight on the edge can be shut in by a bishop three squares away on the same rank or file.', 'With pawns on both sides of the board the bishop is the better piece: push the pawn that is far from the knight.', 'Pawns fixed on the colour of a bishop are targets for a knight. Bring the knight to the square from which it attacks one of them and something else.'],
    debrief: 'Neither piece is better in general. The bishop wants open lines and play on two wings. The knight wants fixed pawns and a square nobody can drive it from.' },

  // ---- third stage (1400 to 1600): the classical positions ----
  { id: 'lucena', band: 3, title: 'Lucena’s position: build the bridge', concept: 'endgame.lucena', you: 'w', goal: 'win', maxMoves: 18, difficulty: 1500,
    summary: 'Pawn on the seventh, king in front of it, enemy king cut off. Check, rook to the fourth rank, king out, bridge.',
    starts: [
      { fen: '1K6/1P1k4/8/8/8/8/r7/2R5 w - - 0 1', note: 'Lucena’s position with a knight’s pawn. Three steps: check the king one file further, rook to the fourth rank, king out and down the board.' },
      { fen: '4K3/4P1k1/8/8/8/8/r7/5R2 w - - 0 1', note: 'A centre pawn, and the black rook is far enough away to check from the side. You have the move: use it before those checks begin.' },
      { fen: '8/1K2k3/1P6/8/8/8/r7/3R4 w - - 0 1', maxMoves: 24, note: 'One step earlier: the pawn is on the sixth rank and your king is beside it. Reach Lucena’s position first, then build the bridge.' },
      { fen: 'K7/P4k2/8/8/8/8/1r6/4R3 w - - 0 1', maxMoves: 24, note: 'A rook’s pawn, with the black king cut off four files away. The bridge does not work in the corner. Bring your rook round to b8 to push the black rook off the b-file.' },
      { fen: 'K7/P1k5/8/8/8/8/1r6/7R w - - 0 1', you: 'b', goal: 'draw', maxMoves: 12, note: 'The same pawn, but your king is next to the corner. Keep the white king shut in: your rook never leaves the b-file, and your king stays as close to c7 as the checks allow. If White offers his rook on the b-file, look at what his king can do after you take it.' },
    ],
    tips: ['Step one: a check on the file next to the pawn drives the defending king one file further away.', 'Step two: the rook goes to the fourth rank and waits there.', 'Step three: the king comes out, stays next to the pawn, and walks down the board towards the checks. When it reaches the fifth rank, the rook steps between king and check.', 'With a rook’s pawn there is no bridge. The rook goes to the eighth rank and across to b8 (or g8) to challenge the rook that shuts your king in.', 'As the defender against a rook’s pawn, keep your king on the bishop’s file next to the corner and the white king can never come out.'],
    debrief: 'Lucena’s position is the goal of every rook ending with an extra pawn. When you know that you can win it, you know what to aim for forty moves earlier.' },
  { id: 'philidor', band: 3, title: 'Philidor’s position and the defences behind it', concept: 'endgame.philidor', you: 'b', goal: 'draw', maxMoves: 14, difficulty: 1500,
    summary: 'Hold rook against rook and pawn three ways: on the third rank, from behind with the king on the short side, and on the back rank. Then beat the back rank with a bishop’s pawn.',
    starts: [
      { fen: '4k3/R7/7r/3KP3/8/8/8/8 w - - 0 1', note: 'Philidor’s position. Keep the rook on your third rank until the pawn steps onto it. Then go to the far end and check from behind.' },
      { fen: '4k3/R7/3K4/4P3/8/8/8/7r b - - 0 1', note: 'The white king is already on the sixth rank and mate is threatened. One move holds. After it, your king will have to choose a side.' },
      { fen: '5k2/R7/5K2/5P2/8/8/8/5r2 b - - 0 1', note: 'Mate is threatened on a8 and your king has to step aside. Count the files on each side of the pawn first.' },
      { fen: '1r4k1/R7/6PK/8/8/8/8/8 w - - 0 1', maxMoves: 10, note: 'Your rook can only wait on the back rank. Against a knight’s pawn that is enough, if the rook stays there and the king stays in the corner.' },
      { fen: '1r4k1/R7/5PK1/8/8/8/8/8 w - - 0 1', you: 'w', goal: 'win', maxMoves: 12, note: 'Now you have the pawn, and it is a bishop’s pawn. Black is waiting on the back rank. Your rook has room on the far side of his king.' },
    ],
    tips: ['Third rank first. The rook leaves it only when the pawn has stepped onto that rank, and then it goes to the far end of the board.', 'If the attacking king is already on the sixth rank, the rook goes behind the pawn.', 'When the king has to leave the queening square, it takes the short side. The rook takes the long side and checks from there.', 'After a check from the side has been blocked or prepared for, the rook can return behind the pawn.', 'On the back rank, do nothing: the rook stays on the rank and the king shuffles between the corner and the square next to it.', 'Against the back-rank defence with a bishop’s pawn: check on the seventh rank, then swing the rook to the far side of the king.'],
    debrief: 'A rook ending a pawn down is very often a draw, and now you know three separate ways to hold one. Which of them is available depends on where your king and rook are when the pawn crosses the middle of the board.' },
  { id: 'rook-initiative', band: 3, title: 'Rook activity: finish two famous endings', concept: 'endgame.rook-initiative', you: 'w', goal: 'win', maxMoves: 34, difficulty: 1550,
    summary: 'Carry through Capablanca’s king march against Tartakower, then break into Lasker’s tied-down position as Rubinstein did.',
    starts: [
      { fen: '5k2/p1p4R/1p6/3p1pP1/P2P1P1K/5r2/8/8 w - - 0 37', gain: 2, note: 'Capablanca–Tartakower, New York 1924. You have given one pawn and the f-pawn is attacked. Do not defend it. Pawn to g6, king to g5 and f6, and leave the black f-pawn standing as a shield.' },
      { fen: '8/p1r1k1p1/R6p/7P/4PKP1/8/P7/8 w - - 0 34', note: 'Rubinstein–Lasker, St Petersburg 1909. Black’s rook is tied to the a-pawn and his king cannot cross the sixth rank. Bring your king to f5, push the e-pawn, and look for the way in through g6.' },
    ],
    tips: ['A rook on the seventh rank and a king on the sixth make mate threats. Each one costs the defender a move.', 'Let pawns go when taking them draws the enemy rook away from its king.', 'An enemy pawn in front of your king shelters it from checks. Take it only when the checks are no longer there.', 'Against a tied-down position do not hurry. Bring the king as far forward as it will go, then advance the pawn that drives the defending king away.', 'Keep your rook on the rank where it cuts the king off. Move it along the rank, not off it.'],
    debrief: 'In both games the winner’s rook attacked and the loser’s rook guarded. That difference was decided long before the last pawn was counted.' },
  { id: 'knight-bishop', band: 3, title: 'Knight against bishop: fortress, entry and exchange', concept: 'endgame.knight-bishop', you: 'w', goal: 'win', maxMoves: 30, difficulty: 1550,
    summary: 'Hold a fortress with a bad bishop, break one that has a second weakness, exchange into a won pawn ending, and save a lost ending with a knight sacrifice.',
    starts: [
      { fen: '8/3b4/p2k2p1/1p1p1p1p/1P1K1P1P/P1N3P1/8/8 w - - 0 1', you: 'b', goal: 'draw', maxMoves: 16, note: 'Every black pawn stands on the colour of the bishop, and the position still holds. Keep the king on d6, where it guards both ways in, and keep the bishop where it guards the pawns the knight attacks.' },
      { fen: '8/8/2b1k1p1/1p1pP2p/1P1K1P1P/2N3P1/8/8 w - - 0 1', note: 'The same kind of bishop, with one difference: you have a protected passed pawn on e5, and the black king has to watch it. That leaves the queenside to your king.' },
      { fen: '8/8/2nk2p1/5p1p/P4P1P/4KBP1/8/8 w - - 0 1', note: 'You are a pawn up, and the knight is about to settle in front of your a-pawn. One exchange turns this into a pawn ending. Check that the pawn ending wins before you make it.' },
      { fen: '8/8/2kn4/8/P2KP3/4B3/8/8 b - - 0 1', you: 'b', goal: 'draw', maxMoves: 12, note: 'Two pawns down. One of the pawns is a rook’s pawn, and the bishop does not control its queening square. What is the knight worth compared with the other pawn?' },
    ],
    tips: ['A bad bishop loses when the king cannot guard everything else. If the king covers every way in and the bishop covers every pawn, the position can hold.', 'A fortress breaks when the defender gets a second job: a passed pawn to watch, a second weakness, or no safe move left.', 'Before you exchange the last pieces, play the pawn ending through in your head. An outside passed pawn usually decides it.', 'A rook’s pawn with a bishop that does not control the queening corner cannot win against a king in that corner. A piece is a fair price for the other pawn.'],
    debrief: 'Which piece is better depends on the pawns and on the kings. The knight wins when the bishop’s king has two jobs; the bishop’s side saves itself when one diagonal and one king cover everything.' },
  { id: 'opposite-bishops', band: 3, title: 'Opposite-coloured bishops', concept: 'endgame.opposite-bishops', you: 'b', goal: 'draw', maxMoves: 14, difficulty: 1550,
    summary: 'Hold two pawns down with a blockade the other bishop cannot touch, and win with two pawns that are too far apart to blockade.',
    starts: [
      { fen: '5b2/4k3/8/4PP2/2B2K2/8/8/8 b - - 0 1', note: 'Two connected pawns against you. Your bishop needs the one diagonal from which it attacks a pawn and covers the square in front of the other.' },
      { fen: '8/8/3k1b2/3P1P2/8/3K4/4B3/8 w - - 0 1', note: 'Two pawns down again, and they are only one file apart. Your king holds one pawn and your bishop the other, and each can help the other in one move.' },
      { fen: '8/8/2k2b2/2P2P2/8/3K4/4B3/8 w - - 0 1', you: 'w', goal: 'win', maxMoves: 30, note: 'Now you have the pawns, and there are two files between them. Save the attacked pawn first, then take your king to it. Black’s king cannot hold it alone, and his bishop cannot leave the other pawn.' },
      { fen: '8/8/1k3b2/1P3P2/8/3K4/4B3/8 w - - 0 1', you: 'w', goal: 'win', maxMoves: 30, note: 'Three files between the pawns. Your king can go to either of them. Go where the defender is weaker.' },
    ],
    tips: ['The defender blockades on the colour of his own bishop. The other bishop can never attack those squares.', 'Against two connected pawns, the bishop attacks one pawn and covers the square in front of the other. If either pawn advances, both are blockaded.', 'The defender’s king stays in front of the pawns. A king that steps aside lets them reach the sixth rank together.', 'With the pawns far apart, the defender’s king holds one and his bishop the other. Bring your king to one of them: king, bishop and pawn beat a single defender.', 'Do not push a pawn onto a square where it can be blockaded for good until your king is there to support it.'],
    debrief: 'With opposite-coloured bishops the number of pawns matters less than the distance between them. Two pawns side by side can be worth nothing, and two pawns far apart can be worth the game.' },
  { id: 'pawn-races', band: 3, title: 'Pawn races and queen against pawn', concept: 'endgame.pawn-races', you: 'w', goal: 'win', maxMoves: 16, difficulty: 1500,
    summary: 'Count the race, queen with check, win the new queen with a skewer, then learn which pawns on the seventh rank a queen cannot beat.',
    starts: [
      { fen: '7k/8/8/1P6/7p/8/8/K7 w - - 0 1', note: 'Each pawn needs three moves. Count what happens on the move your pawn queens, and do not spend a move on anything else.' },
      { fen: '8/1K6/P7/8/3k4/6p1/8/8 w - - 0 1', note: 'Both pawns will queen. Before you push, look at the line between the black king and the square where his queen will appear.' },
      { fen: 'K7/8/8/3Q4/8/8/4pk2/8 w - - 0 1', gain: 1, maxMoves: 40, note: 'Queen against a centre pawn on the seventh, with your king far away. Check until the black king has to step in front of its own pawn. Each time it does, bring your king one square closer.' },
      { fen: '7K/8/8/8/8/1Q6/p7/1k6 b - - 0 1', you: 'b', goal: 'draw', maxMoves: 12, note: 'A rook’s pawn on the seventh, and you are in check. One king move draws, because of what it leaves you able to do next move: nothing.' },
      { fen: '7K/8/8/8/8/1Q6/2p5/1k6 b - - 0 1', you: 'b', goal: 'draw', maxMoves: 12, note: 'A bishop’s pawn on the seventh. Go to the corner and leave the pawn to be taken. Look at the position after it is.' },
    ],
    tips: ['Count both pawns’ moves, then ask three more questions: does one queen with check, does one new queen cover the other queening square, and is there a check afterwards that wins the other queen?', 'In a race, a king move that is not forced usually costs the game.', 'Queen against a pawn on the seventh: with a centre pawn or a knight’s pawn, check the king in front of the pawn and use each free move to bring your own king up.', 'A rook’s pawn draws: the defending king goes into the corner in front of it and is stalemated unless the queen lets it out.', 'A bishop’s pawn draws: the defending king goes to the corner beside it, and taking the pawn is stalemate.'],
    debrief: 'A race is rarely decided by who queens first alone. It is decided by what the first queen can do on the move it appears.' },
  { id: 'triangulation', band: 3, title: 'Distant opposition, triangulation and the reserve move', concept: 'endgame.triangulation', you: 'w', goal: 'promote', maxMoves: 34, difficulty: 1550,
    summary: 'Hand the move to your opponent: from a distance, round a triangle, or with a pawn move kept in reserve.',
    starts: [
      { fen: '2k5/8/8/8/8/1K2P3/8/8 w - - 0 1', note: 'Only one first move wins. Put your king on the same file as Black’s with an odd number of squares between, then copy every sideways step.' },
      { fen: '6k1/8/8/8/8/8/3P4/7K w - - 0 1', note: 'The kings are as far apart as they can be, and the rule is the same. Count the squares between them on the g-file.' },
      { fen: '8/1p1k4/1P6/2PK4/8/8/8/8 w - - 0 1', goal: 'win', note: 'This is won if it is Black’s move. It is yours. Do not touch the pawns: step the king back, keep the c-pawn guarded, and come back to d5 two moves later.' },
      { fen: '8/8/4k3/8/4K3/8/4P3/8 w - - 0 1', note: 'The kings face each other and it is your move. You have one thing Black does not: a pawn that has not moved yet.' },
      { fen: '2k5/8/8/8/8/2K1P3/8/8 b - - 0 1', you: 'b', goal: 'draw', maxMoves: 14, note: 'Now you defend. Take the distant opposition yourself, keep it step for step, and get in front of the pawn when it advances.' },
    ],
    tips: ['Distant opposition: same file, one, three or five squares between the kings, and the other side to move.', 'Keep it by copying every sideways step. When the kings are one square apart and he must move, go round the side he leaves.', 'Triangulation: step back, step across, step forward. Three moves for you, two for him.', 'A pawn that has not moved is a spare move. Play it at the moment the kings face each other and it is your turn.', 'In these positions an early pawn push is the usual way to throw the win away.'],
    debrief: 'None of these positions was decided by a pawn move. They were decided by which king had to move at the moment the kings met.' },
  { id: 'conversion', band: 3, title: 'One pawn more: converting it', concept: 'endgame.conversion', you: 'w', goal: 'win', maxMoves: 36, difficulty: 1550,
    summary: 'Three positions a pawn up. Exchange the pieces, bring the king forward, make a passed pawn, and use it to draw the defender away.',
    starts: [
      { fen: '8/pp3p2/5kp1/5n1p/1P5P/P1P1N1P1/5PK1/8 w - - 0 1', gain: 1, note: 'The knight ending from the lesson, a pawn up, with the knights facing each other. Take the last pieces off, bring the king to the centre before any pawn moves, and then advance the queenside pawns with the king beside them.' },
      { fen: '8/pp3pk1/6p1/7p/1P5P/P1P3P1/5PK1/8 w - - 0 1', gain: 1, note: 'Three pawns against two on the queenside. King to the centre first. Then advance the pawn that has no black pawn in front of it, and let the others follow.' },
      { fen: '8/8/p2rk1p1/7p/PP2K2P/3R2P1/8/8 w - - 0 1', note: 'A rook ending a pawn up, and the rooks face each other. Decide whether to exchange them by playing the pawn ending through in your head.' },
    ],
    tips: ['Bring the king to the centre before the pawns move.', 'When you are a pawn up, exchange pieces. A pawn ending with an extra pawn is the easiest ending there is to win.', 'Do not exchange pawns without a reason. Every pawn that leaves the board brings the defender nearer to giving a piece for the last one.', 'Make a passed pawn from your majority: the pawn with no enemy pawn in front of it goes first.', 'The passed pawn is a decoy. When the enemy king goes to it, your king goes to the other wing.', 'Do not hurry. Improve the king and fix the pawns first; the extra pawn will still be there.'],
    debrief: 'The extra pawn did not win by itself in any of these. It won because the king went first, the pieces came off, and the pawn took the defender to the wrong side of the board.' },
];

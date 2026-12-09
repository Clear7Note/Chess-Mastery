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
  /** 1 = first stage (1000 to 1200), 2 = second stage */
  band?: 1 | 2;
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
];

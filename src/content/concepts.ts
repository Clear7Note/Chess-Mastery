import type { CategoryId, Concept } from './schema';

const c = (id: string, name: string, category: CategoryId, blurb: string, band: Concept['band'] = 1): Concept => ({ id, name, category, band, blurb });

/** Concept catalogue. Mastery is tracked per concept; concepts recur in higher bands with more depth (spiral curriculum). */
export const CONCEPTS: Concept[] = [
  // Module 1 — piece activity
  c('activity.values', 'Relative piece values', 'evaluation', 'Point values are a starting estimate; what a piece is worth depends on what it can do in this position.'),
  c('activity.mobility', 'Active and passive pieces', 'coordination', 'Judging a piece by the squares it influences and the work it does.'),
  c('activity.centralization', 'Centralisation', 'coordination', 'Why pieces usually gain power as they approach the centre.'),
  c('activity.minor-pieces', 'Knight and bishop placement', 'coordination', 'Outposts, open diagonals and pieces blocked by their own pawns.'),
  c('activity.coordination', 'Piece coordination', 'coordination', 'Pieces that protect each other and aim at the same targets.'),
  c('activity.worst-piece', 'Improving the worst piece', 'planning', 'When nothing is forced, find your least useful piece and give it a job.'),
  c('activity.material-vs-position', 'Material versus activity', 'evaluation', 'Why extra material does not always mean the better position.'),
  // Module 2 — board awareness
  c('awareness.hanging', 'Hanging pieces', 'awareness', 'Seeing every piece that can be taken for free — yours and theirs.'),
  c('awareness.counting', 'Counting attackers and defenders', 'awareness', 'Working out who wins an exchange on a square before starting it.'),
  c('awareness.threats', 'Recognising threats', 'defense', "Reading the opponent's last move for what it attacks and what it prepares."),
  c('awareness.what-changed', 'What changed?', 'awareness', 'What a move newly attacks, newly opens, and what it stopped defending.'),
  c('awareness.forcing-moves', 'Checks, captures and threats', 'calculation', 'Looking at forcing moves first, because they limit the replies.'),
  c('awareness.blunder-check', 'The blunder check', 'decisions', 'A short safety routine before every move.'),
  // Module 3 — tactics
  c('tactics.fork', 'Forks and double attacks', 'tactics', 'One move, two targets.'),
  c('tactics.pin', 'Pins', 'tactics', 'A piece that cannot or should not move because of what stands behind it.'),
  c('tactics.skewer', 'Skewers', 'tactics', 'Attacking a valuable piece to win the one behind it.'),
  c('tactics.discovered', 'Discovered attacks and checks', 'tactics', 'Moving one piece to unleash another.'),
  c('tactics.double-check', 'Double check', 'tactics', 'Two checks at once: only the king can answer.'),
  c('tactics.back-rank', 'Back-rank mate', 'tactics', 'A king trapped behind its own pawns.'),
  c('tactics.remove-defender', 'Removing the defender', 'tactics', 'Capturing or driving away the piece that holds things together.'),
  c('tactics.overload', 'Overload and deflection', 'tactics', 'A defender with two jobs can be made to fail at one.'),
  c('tactics.trapped', 'Trapped pieces', 'tactics', 'A piece with no safe square can be won by simply attacking it.'),
  c('tactics.combination', 'Elementary combinations', 'tactics', 'Chaining motifs: a forcing move that sets up the real blow.'),
  // Module 4 — openings
  c('opening.center', 'Controlling the centre', 'openings', 'Why the four central squares shape the whole game.'),
  c('opening.development', 'Development', 'openings', 'Getting pieces into play faster than the opponent.'),
  c('opening.king-safety', 'King safety and castling', 'openings', 'Tucking the king away and connecting the rooks.'),
  c('opening.tempo', 'Tempo', 'openings', 'Every move is a unit of time: early queen raids and repeated piece moves waste it.'),
  c('opening.exceptions', 'When to break opening principles', 'openings', 'Principles are defaults; concrete threats and gains justify exceptions.'),
  c('opening.danger', 'Recognising opening danger', 'openings', 'The weak f-pawn, an uncastled king and open central lines.'),
  c('opening.transition', 'From opening to middlegame', 'planning', 'What to do once the pieces are out.'),
  // Module 5 — mates and endgames
  c('endgame.mating-patterns', 'Basic mating patterns', 'endgames', 'The standard pictures of checkmate.'),
  c('endgame.kqk', 'King and queen versus king', 'endgames', 'Boxing the king in without stalemating it.'),
  c('endgame.krk', 'King and rook versus king', 'endgames', 'Cutting off the king and using the waiting move.'),
  c('endgame.king-activity', 'King activity', 'endgames', 'In the endgame the king is a fighting piece.'),
  c('endgame.square', 'Rule of the square', 'endgames', 'Can the king catch the pawn? Count without calculating.'),
  c('endgame.opposition', 'Opposition', 'endgames', 'Kings facing each other: who must give way?'),
  c('endgame.key-squares', 'Key squares', 'endgames', 'The squares a king must reach for the pawn to promote.'),
  c('endgame.stalemate', 'Stalemate', 'endgames', 'Avoiding it when winning; aiming for it when lost.'),
  // Module 6 — thinking
  c('thinking.routine', 'The thinking routine', 'decisions', 'Six questions asked in the same order on every move.'),
  c('calc.visualise', 'Seeing a line in your head', 'calculation', 'Following two or three moves without moving the pieces.'),
  c('calc.ghosts', 'Knowing when there is no tactic', 'calculation', 'Not every position holds a combination; recognising a quiet position saves pieces and time.'),
  c('thinking.opponent-plan', "Predicting the opponent's reply", 'defense', 'Finishing your analysis by asking what they will do next.'),
  // Band 2, module 1 — tactical development
  c('tactics.multi-move', 'Multi-move combinations', 'calculation', 'Forcing sequences of three moves and more: getting the order right and judging the final position.', 2),
  c('tactics.decoy', 'Decoys and attraction', 'tactics', 'A sacrifice that drags an enemy piece, often the king, onto a fatal square.', 2),
  c('tactics.deflection', 'Deflection', 'tactics', 'Forcing a defender away from the square, line or piece it guards.', 2),
  c('tactics.interference', 'Interference', 'tactics', 'Putting a piece on the line between a defender and what it defends.', 2),
  c('tactics.clearance', 'Clearance sacrifices', 'tactics', 'Giving up the piece that stands in the way of your own stronger move.', 2),
  c('tactics.zwischenzug', 'In-between moves', 'calculation', 'Before the automatic recapture, a stronger forcing move played first.', 2),
  c('tactics.smothered', 'Smothered mate', 'tactics', 'A knight mates a king hemmed in by its own pieces.', 2),
  c('tactics.greek-gift', 'The Greek gift', 'tactics', 'The bishop sacrifice on h7 and the conditions that make it work.', 2),
  c('tactics.exchange-sac', 'Exchange sacrifices', 'evaluation', 'Giving a rook for a minor piece when the minor piece, the squares or the king are worth more.', 2),
  c('tactics.anticipation', 'Seeing tactics before they appear', 'awareness', 'Reading the signs in a position: loose pieces, lines, a short-of-squares king, an overworked defender.', 2),
  // Band 2, module 2 — positional foundations
  c('structure.files', 'Open and semi-open files', 'pawns', 'Files without pawns are roads for rooks: who controls them, and what they lead to.', 2),
  c('structure.outposts', 'Outposts and weak squares', 'pawns', 'A square no enemy pawn can ever attack, and the piece that belongs on it.', 2),
  c('structure.weak-pawns', 'Weak pawns', 'pawns', 'Isolated, doubled and backward pawns: why they are weak, and when they are not.', 2),
  c('structure.passed-pawns', 'Passed pawns and pawn islands', 'pawns', 'A pawn with no enemy pawn in its way, and why fewer pawn groups are easier to defend.', 2),
  c('structure.chains', 'Pawn chains', 'pawns', 'Diagonal lines of pawns: attack the base, and play on the side where the chain points.', 2),
  c('pieces.bishops', 'Good and bad bishops, the bishop pair', 'evaluation', 'A bishop is as good as the diagonals its own pawns leave open.', 2),
  c('pieces.seventh-rank', 'Rooks on the seventh rank', 'coordination', 'A rook among the enemy pawns, with the king cut off on the back rank.', 2),
  c('strategy.space', 'Space and restriction', 'planning', 'More room for your pieces, less for theirs, and how to use it before it is undermined.', 2),

  c('planning.purpose', 'A purpose for every move', 'planning', 'Being able to say in one sentence what a move is for, before playing it.', 2),
  c('planning.worst-piece', 'The worst piece, yours and theirs', 'planning', 'Improve your least useful piece, and keep the opponent\'s least useful piece where it is.', 2),
  c('planning.threats', 'Threats versus improvements', 'decisions', 'A threat is worth making only if you are better off after it has been answered.', 2),
  c('planning.trades', 'Trading intelligently', 'evaluation', 'Judge an exchange by what stays on the board, not by what leaves it.', 2),
  c('planning.simplify', 'Simplify when ahead, complicate when behind', 'decisions', 'Exchange pieces with extra material; keep them, and exchange pawns, when short of it.', 2),
  c('planning.irreversible', 'Irreversible moves', 'decisions', 'Pawn moves, exchanges and commitments cannot be taken back: ask what you give up for good.', 2),

  c('opening.italian', 'The Italian Game', 'openings', 'The fight for d4: the quick centre with c3 and d4, the slow build-up with d3, and Black\'s break with d5.', 2),
  c('opening.ruy-lopez', 'The Ruy Lopez', 'openings', 'Pressure on the defender of e5, and why the pawn cannot be won at once.', 2),
  c('opening.scotch', 'The Scotch Game', 'openings', 'Opening the centre on move three: free development for both sides and a queen that cannot be chased.', 2),
  c('opening.queens-gambit', "The Queen's Gambit", 'openings', 'A wing pawn offered for the centre: why it is not a real gambit, and the tension between c4 and d5.', 2),
  c('opening.caro-kann', 'The Caro-Kann Defence', 'openings', 'Supporting d5 with the c-pawn so that the queen\'s bishop stays free.', 2),
  c('opening.french', 'The French Defence', 'openings', 'A solid centre with a shut-in bishop: the pawn chain and the attack on its base.', 2),
  c('opening.sicilian', 'The Sicilian Defence', 'openings', 'An unbalanced exchange of a wing pawn for a centre pawn: what each side gets from it.', 2),
  c('opening.london', 'The London System', 'openings', 'A set-up played against almost anything: the bishop outside the pawns, the triangle, and the b2 pawn.', 2),
  c('opening.kings-indian', "King's Indian set-ups", 'openings', 'Letting the opponent build a centre and then striking at it; where each side plays once the centre is closed.', 2),
  c('endgame.kp-technique', 'King-and-pawn technique', 'endgames', 'Mined squares, shouldering, the king that does two jobs, and the rook-pawn exceptions.', 2),
  c('endgame.passed-pawns', 'Outside and protected passed pawns', 'endgames', 'A far-away passed pawn as a decoy; a protected one as an anchor.', 2),
  c('endgame.breakthrough', 'Pawn breakthrough', 'endgames', 'Giving up pawns to force one of them through.', 2),
  c('endgame.rook-activity', 'Active and passive rooks', 'endgames', 'In rook endings an active rook is worth more than a pawn; a rook tied to defence can only wait.', 2),
  c('endgame.rook-behind', 'Rooks behind passed pawns', 'endgames', 'Behind your own passed pawn or behind your opponent’s: the rook’s best post in either case.', 2),
  c('endgame.rook-pawn', 'Rook and pawn against rook', 'endgames', 'Where the defending king stands decides the result: in front of the pawn, or cut off from it.', 2),
  c('endgame.bishop-knight', 'Bishop against knight', 'endgames', 'Which minor piece is better depends on the pawns: open play on two wings, or fixed pawns and an outpost.', 2),
];

export const CONCEPT_BY_ID: Record<string, Concept> = Object.fromEntries(CONCEPTS.map((x) => [x.id, x]));

/** Practice-bank theme → concept credited when a practice position with that theme is solved. */
export const THEME_CONCEPT: Record<string, string> = {
  fork: 'tactics.fork', 'knight-fork': 'tactics.fork', pin: 'tactics.pin', skewer: 'tactics.skewer',
  'discovered-attack': 'tactics.discovered', 'discovered-check': 'tactics.discovered', 'double-check': 'tactics.double-check',
  'back-rank-mate': 'tactics.back-rank', 'remove-defender': 'tactics.remove-defender', deflection: 'tactics.overload',
  'trapped-piece': 'tactics.trapped', 'hanging-piece': 'awareness.hanging', 'mate-in-1': 'endgame.mating-patterns',
  'mate-in-2': 'tactics.combination', mate: 'tactics.combination', material: 'tactics.combination', promotion: 'endgame.king-activity',
  decoy: 'tactics.decoy', interference: 'tactics.interference', clearance: 'tactics.clearance', zwischenzug: 'tactics.zwischenzug',
  'smothered-mate': 'tactics.smothered', 'greek-gift': 'tactics.greek-gift', 'exchange-sacrifice': 'tactics.exchange-sac',
  'open-file': 'structure.files', outpost: 'structure.outposts', 'weak-pawn': 'structure.weak-pawns', 'passed-pawn': 'structure.passed-pawns',
  'pawn-lever': 'structure.chains', 'bishop-activity': 'pieces.bishops', 'seventh-rank': 'pieces.seventh-rank', space: 'strategy.space',
  'worst-piece': 'planning.worst-piece',
};

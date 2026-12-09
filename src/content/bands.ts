import type { BandDef, ModuleDef } from './schema';

/**
 * The seven rating bands. Ranges are pedagogical milestones, not promised ratings.
 * Band 1 is fully authored. Band 2 is "partial": its first module is written to the same depth and the other modules are outlines.
 * Bands 3–7 are defined (prerequisites, objectives, competencies, module and chapter outlines) and marked "outlined"
 * until their lessons are written.
 */
export const BANDS: BandDef[] = [
  {
    id: 1, range: '1000 → 1200', from: 1000, to: 1200, title: 'Building reliable fundamentals', status: 'available',
    tagline: 'Stop giving pieces away, start seeing the whole board, and learn to think in the same order every move.',
    prerequisites: ['Knows how every piece moves, castling, en passant and promotion', 'Can read algebraic notation (e4, Nf3, O-O)', 'Has played complete games'],
    objectives: ['Eliminate one-move blunders with a pre-move safety routine', 'Judge pieces by activity, not only by point value', 'Recognise and execute the basic tactical motifs', 'Play the opening by principle rather than memory', 'Win elementary endings and deliver the basic checkmates', 'Use a consistent six-question thinking process'],
    patterns: ['Fork, pin, skewer, discovered attack, double check', 'Back-rank mate, removing the defender, overloaded piece, trapped piece', 'Ladder mate, king-and-queen box, king-and-rook box', 'Opposition and key squares in king-and-pawn endings'],
    tactical: ['Spots hanging pieces for both sides', 'Counts attackers and defenders correctly', 'Finds one- and two-move tactics when they exist', 'Checks forcing moves first'],
    strategic: ['Identifies active and passive pieces', 'Improves the worst-placed piece when nothing is forced', 'Understands why the centre and development matter'],
    calculation: ['Visualises two moves ahead reliably', 'Asks "what will my opponent do next?" before moving'],
    endgame: ['K+Q v K and K+R v K', 'Rule of the square', 'Opposition and key squares', 'Avoids stalemate when winning'],
    practical: ['Runs a blunder check on every move', 'Reads the opponent\'s last move for threats', 'Castles and completes development before attacking'],
    assessment: ['Unaided success on unfamiliar positions for every concept', 'Mixed positions where a tactic may or may not exist', 'Endgames played out against an actively defending engine', 'A delayed re-test after several days', 'Reviewed games showing fewer one-move blunders'],
    competencies: ['Rarely leaves a piece en prise', 'Punishes simple errors', 'Reaches a sound middlegame from any sensible opening', 'Converts a clear material advantage in simple endings'],
  },
  {
    id: 2, range: '1200 → 1400', from: 1200, to: 1400, title: 'Beginning to play purposeful chess', status: 'partial',
    tagline: 'Every move gets a purpose: multi-move tactics, the language of pawn structure, and first real plans.',
    prerequisites: ['Band 1 competencies demonstrated, especially blunder checking and basic motifs'],
    objectives: ['Calculate and execute multi-move combinations', 'Read a pawn structure for weaknesses and targets', 'Form a simple plan and choose exchanges deliberately', 'Understand the ideas behind the main openings', 'Handle passed pawns and basic rook endings'],
    patterns: ['Decoy, deflection, interference, clearance, attraction', 'Zwischenzug, smothered mate, Greek gift', 'Outposts, open files, seventh rank', 'Outside and protected passed pawns'],
    tactical: ['Three-move combinations', 'Sees tactical opportunities one move before they appear'],
    strategic: ['Names the weaknesses in a structure', 'Good versus bad bishop', 'Chooses favourable trades'],
    calculation: ['Three-move forcing lines without moving pieces', 'Checks the opponent\'s best defence, not the most cooperative one'],
    endgame: ['Advanced K+P endings', 'Rook behind the passed pawn', 'Active versus passive rook', 'Bishop versus knight basics'],
    practical: ['Simplifies when ahead, complicates when behind', 'Recognises irreversible moves'],
    assessment: ['Combination sets with decoys and failures', 'Structure-reading exercises', 'Opening deviation tests', 'Unassisted games reviewed for purposeful play'],
    competencies: ['Plays with a stated plan', 'Wins material through 2–3 move tactics', 'Understands what their opening is trying to achieve'],
  },
  {
    id: 3, range: '1400 → 1600', from: 1400, to: 1600, title: 'Strategic thinking and calculation', status: 'outlined',
    tagline: 'Disciplined calculation meets real strategy: imbalances, attack, defence and the classical rook endings.',
    prerequisites: ['Band 2 competencies; comfortable with pawn-structure vocabulary and 3-move tactics'],
    objectives: ['Generate candidate moves and calculate trees to a quiet position', 'Identify imbalances and choose plans from them', 'Attack with enough pieces and defend actively', 'Know Lucena and Philidor and use zugzwang'],
    patterns: ['Minority attack, IQP play, hanging pawns', 'Pawn storms, rook lifts, batteries', 'Lucena, Philidor, triangulation'],
    tactical: ['Finds defensive resources in own lines', 'Eliminates inferior candidates systematically'],
    strategic: ['Static versus dynamic advantages', 'Prophylaxis', 'Weak colour complexes'],
    calculation: ['Candidate lists, calculation trees, evaluation at the end of each line'],
    endgame: ['Lucena and Philidor', 'Opposite-coloured bishops', 'Pawn races', 'Advanced opposition and triangulation'],
    practical: ['Knows when an attack is premature', 'Returns material to kill an attack'],
    assessment: ['Written calculation trees', 'Plan-selection exercises', 'Attack and defence from both sides', 'Theoretical endings versus engine defence'],
    competencies: ['Calculates forcing lines accurately', 'Chooses plans that fit the position', 'Holds and wins the standard rook endings'],
  },
  {
    id: 4, range: '1600 → 1800', from: 1600, to: 1800, title: 'Advanced positional understanding', status: 'outlined',
    tagline: 'Whole-position evaluation, the great pawn structures, positional sacrifices and critical-moment awareness.',
    prerequisites: ['Band 3 competencies; reliable calculation and knowledge of basic imbalances'],
    objectives: ['Evaluate positions across all factors and weigh compensation', 'Play the major pawn structures from both sides', 'Use quiet moves, intermediate moves and positional sacrifices', 'Recognise critical moments and convert pressure'],
    patterns: ['Carlsbad, Maróczy, IQP, hanging pawns, French and KID chains, Stonewall', 'Exchange sacrifice motifs', 'Fortress and perpetual patterns'],
    tactical: ['Quiet tactical moves', 'Counter-combinations', 'Multi-stage sacrifices'],
    strategic: ['Structure transformations', 'Timing of pawn breaks', 'Long-term compensation'],
    calculation: ['Calculates against the strongest defence', 'Difficult candidate selection'],
    endgame: ['Complex rook endings', 'Bishop pair', 'Fortresses and practical drawing techniques'],
    practical: ['Chooses between reasonable plans', 'Creates complications when worse'],
    assessment: ['Structure-specific plan tests', 'Sacrifice evaluation', 'Critical-moment identification in full games'],
    competencies: ['Understands the plans of the main structures', 'Judges compensation sensibly', 'Converts sustained pressure'],
  },
  {
    id: 5, range: '1800 → 2000', from: 1800, to: 2000, title: 'Expert-level thinking', status: 'outlined',
    tagline: 'Multi-stage plans, deep prophylaxis, the two-weaknesses principle and technical endgame mastery.',
    prerequisites: ['Band 4 competencies'],
    objectives: ['Plan across several stages', 'Think prophylactically by default', 'Weigh initiative against material', 'Convert small advantages with technique', 'Explain complex strategic decisions in words'],
    patterns: ['Two weaknesses', 'Domination', 'Structural concessions for activity'],
    tactical: ['Advanced calculation discipline', 'High-level defensive resourcefulness'],
    strategic: ['Manoeuvring in closed positions', 'Long-term king attacks', 'Opening preparation built on middlegame understanding'],
    calculation: ['Evaluates unclear positions', 'Recognises critical transitions'],
    endgame: ['Technical and theoretical endgame mastery'],
    practical: ['Time management and decision quality'],
    assessment: ['Written strategic explanations assessed for quality', 'Conversion tests against best defence'],
    competencies: ['Explains decisions, not just moves', 'Prevents counterplay before it starts'],
  },
  {
    id: 6, range: '2000 → 2200', from: 2000, to: 2200, title: 'Advanced competitive mastery', status: 'outlined',
    tagline: 'Deep, accurate calculation; provoking weaknesses; repertoire construction and tournament self-analysis.',
    prerequisites: ['Band 5 competencies'],
    objectives: ['Calculate deeply and prioritise candidates', 'Handle complex imbalances and non-obvious breaks', 'Build an opening repertoire', 'Play objectively inferior but practically difficult positions'],
    patterns: ['Strategic exchange sacrifices', 'Positional transformations', 'Move-order subtleties'],
    tactical: ['Deep and accurate calculation'], strategic: ['Long-term initiative', 'Provoking weaknesses', 'Predicting and preventing plans'],
    calculation: ['Advanced candidate prioritisation'], endgame: ['Advanced endgame precision'], practical: ['Decision-making under uncertainty', 'Tournament preparation and self-analysis'],
    assessment: ['Model-game analysis', 'Self-annotated tournament games'], competencies: ['Exploits small inaccuracies', 'Prepares and analyses independently'],
  },
  {
    id: 7, range: '2200 → 2400+', from: 2200, to: 2400, title: 'Master-level refinement', status: 'outlined',
    tagline: 'From guided education to analytical partnership: preparation, innovation and structured self-coaching.',
    prerequisites: ['Band 6 competencies'],
    objectives: ['Prepare openings theoretically and practically', 'Evaluate compensation without material recovery', 'Investigate with the engine rather than obey it', 'Identify personal strategic biases'],
    patterns: ['Rare endgame structures', 'Microscopic advantages'],
    tactical: ['Deep calculation in highly complex positions'], strategic: ['Strategic innovation', 'High-level prophylaxis and manoeuvring'],
    calculation: ['Engine-assisted analytical investigation'], endgame: ['Rare theoretical endings'], practical: ['Opponent-specific preparation', 'Tournament psychology', 'Independent research'],
    assessment: ['Research projects', 'Model-game comparison essays'], competencies: ['Coaches themselves with structure'],
  },
];

const m = (id: string, band: ModuleDef['band'], order: number, title: string, goal: string, chapters: ModuleDef['chapters']): ModuleDef => ({ id, band, order, title, goal, chapters });
const ch = (title: string, description: string, lessonId?: string, concepts?: string[]) => ({ title, description, lessonId, concepts });
const outline = (titles: string[]) => titles.map((t) => ch(t, 'Planned chapter — not yet authored.'));

export const MODULES: ModuleDef[] = [
  m('b1-m1', 1, 1, 'Understanding piece activity', 'See what each piece is actually doing, and make every piece work.', [
    ch('What pieces are really worth', 'Point values as a starting estimate; when a bishop outplays a rook and why material is not the whole story.', 'b1-m1-values', ['activity.values', 'activity.material-vs-position']),
    ch('Active and passive pieces', 'Mobility, centralisation and the difference between a piece that works and one that watches.', 'b1-m1-activity', ['activity.mobility', 'activity.centralization']),
    ch('Where knights and bishops belong', 'Outposts and open diagonals; knights on the rim; bishops blocked by their own pawns.', 'b1-m1-minor', ['activity.minor-pieces']),
    ch('Coordination and loose pieces', 'Pieces that protect each other and aim together; why loose pieces drop off.', 'b1-m1-coordination', ['activity.coordination']),
    ch('Improve your worst piece', 'The simplest reliable plan when nothing is forced.', 'b1-m1-worst-piece', ['activity.worst-piece']),
  ]),
  m('b1-m2', 1, 2, 'Board awareness and blunder prevention', 'See what is attacked, what changed, and whether your move is safe.', [
    ch('Hanging pieces and counting', 'Find every piece that can be won; count attackers and defenders before exchanging.', 'b1-m2-hanging', ['awareness.hanging', 'awareness.counting']),
    ch('What changed? Reading the last move', 'New attacks, opened lines and abandoned duties.', 'b1-m2-what-changed', ['awareness.what-changed', 'awareness.threats']),
    ch('Checks, captures and threats', 'Forcing moves first — for both sides.', 'b1-m2-forcing', ['awareness.forcing-moves']),
    ch('The blunder check', 'A pre-move routine that removes most one-move mistakes.', 'b1-m2-blunder-check', ['awareness.blunder-check']),
  ]),
  m('b1-m3', 1, 3, 'Tactical foundations', 'Know the motifs so well that you notice them without being told they are there.', [
    ch('Forks and double attacks', 'One move, two targets — with every piece.', 'b1-m3-forks', ['tactics.fork']),
    ch('Pins', 'Absolute and relative pins, and piling up on the pinned piece.', 'b1-m3-pins', ['tactics.pin']),
    ch('Skewers', 'The pin turned inside out.', 'b1-m3-skewers', ['tactics.skewer']),
    ch('Discovered attacks and double check', 'Moving one piece to unleash another.', 'b1-m3-discovered', ['tactics.discovered', 'tactics.double-check']),
    ch('The back rank', 'Mating a king behind its own pawns — and making luft.', 'b1-m3-back-rank', ['tactics.back-rank']),
    ch('Removing the defender, overload and deflection', 'Attack what holds the position together.', 'b1-m3-defender', ['tactics.remove-defender', 'tactics.overload']),
    ch('Trapped pieces', 'Winning a piece that has nowhere to go.', 'b1-m3-trapped', ['tactics.trapped']),
    ch('Elementary combinations', 'Linking motifs with a forcing first move.', 'b1-m3-combinations', ['tactics.combination']),
  ]),
  m('b1-m4', 1, 4, 'Opening principles', 'Reach a healthy middlegame from any sensible opening — by understanding, not memory.', [
    ch('The centre and development', 'Why the first moves fight for four squares, and what a developing move must achieve.', 'b1-m4-development', ['opening.center', 'opening.development']),
    ch('King safety, castling and connected rooks', 'When and where to castle; finishing development.', 'b1-m4-king-safety', ['opening.king-safety']),
    ch('Tempo: queen raids and wasted moves', 'Why early queen attacks usually fail, and how to punish them calmly.', 'b1-m4-tempo', ['opening.tempo', 'opening.danger']),
    ch('When to break the rules', 'Concrete reasons that override principles — and dangerous positions to recognise.', 'b1-m4-exceptions', ['opening.exceptions', 'opening.danger']),
    ch('From opening to middlegame', 'What to do when the pieces are out.', 'b1-m4-transition', ['opening.transition']),
  ]),
  m('b1-m5', 1, 5, 'Fundamental checkmates and endgames', 'Finish won games and understand the king-and-pawn basics every ending rests on.', [
    ch('Basic mating patterns', 'The pictures of mate you must recognise instantly.', 'b1-m5-mating-patterns', ['endgame.mating-patterns']),
    ch('King and queen versus king', 'The box method, and the stalemate trap.', 'b1-m5-kqk', ['endgame.kqk', 'endgame.stalemate']),
    ch('King and rook versus king', 'Cutting off the king and the waiting move.', 'b1-m5-krk', ['endgame.krk']),
    ch('The active king and the rule of the square', 'Racing pawns and marching kings.', 'b1-m5-king-pawn-race', ['endgame.king-activity', 'endgame.square']),
    ch('Opposition and key squares', 'The heart of king-and-pawn endings.', 'b1-m5-opposition', ['endgame.opposition', 'endgame.key-squares']),
  ]),
  m('b1-m6', 1, 6, 'Practical chess thinking', 'Turn everything above into one habit you run on every move.', [
    ch('The six questions', 'A thinking routine: what changed, threats, forcing moves, worst piece, safety, their reply.', 'b1-m6-routine', ['thinking.routine', 'thinking.opponent-plan']),
  ]),

  m('b2-m1', 2, 1, 'Tactical development', 'Multi-move combinations and the motifs that power them.', [
    ch('Multi-move combinations', 'Three moves and more: forcing chains, move order, and checking the end of the line.', 'b2-m1-multi-move', ['tactics.multi-move', 'calc.visualise']),
    ch('Decoys and attraction', 'A sacrifice that drags a piece onto the square where the tactic works.', 'b2-m1-decoy', ['tactics.decoy']),
    ch('Deflection revisited', 'Pulling a defender away from its job, now as the first move of a longer line.', 'b2-m1-deflection', ['tactics.deflection', 'tactics.overload']),
    ch('Interference', 'Cutting the line between a defender and what it defends.', 'b2-m1-interference', ['tactics.interference']),
    ch('Clearance sacrifices', 'Giving up the piece that stands in the way of your own stronger move.', 'b2-m1-clearance', ['tactics.clearance']),
    ch('Zwischenzug', 'The in-between move: before the automatic recapture, something stronger.', 'b2-m1-zwischenzug', ['tactics.zwischenzug', 'awareness.forcing-moves']),
    ch('Smothered mate', 'A knight mates a king hemmed in by its own pieces.', 'b2-m1-smothered', ['tactics.smothered', 'tactics.decoy']),
    ch('Greek gift fundamentals', 'The bishop sacrifice on h7, and the conditions that decide whether it works.', 'b2-m1-greek-gift', ['tactics.greek-gift', 'opening.king-safety']),
    ch('Basic exchange sacrifices', 'When a rook is worth less than the minor piece it removes.', 'b2-m1-exchange-sac', ['tactics.exchange-sac', 'activity.values']),
    ch('Seeing tactics before they appear', 'Reading the signs in a position, in the opponent\'s camp and in your own.', 'b2-m1-anticipation', ['tactics.anticipation', 'awareness.blunder-check', 'calc.ghosts']),
  ]),
  m('b2-m2', 2, 2, 'Positional foundations', 'The vocabulary of structure and piece quality.', outline(['Open and semi-open files', 'Outposts and weak squares', 'Weak pawns: isolated, doubled, backward', 'Passed pawns and pawn islands', 'Pawn chains', 'Good and bad bishops; the bishop pair', 'Rooks on the seventh rank', 'Space and restriction'])),
  m('b2-m3', 2, 3, 'Planning', 'A purpose behind every move.', outline(['A purpose for every move', "The opponent's worst piece", 'Threats versus improvements', 'Trading intelligently', 'Simplify when ahead, complicate when behind', 'Irreversible moves'])),
  m('b2-m4', 2, 4, 'Opening education', 'Representative positions and the ideas behind them.', outline(['Italian Game', 'Ruy Lopez', 'Scotch Game', "Queen's Gambit", 'Caro-Kann Defence', 'French Defence', 'Sicilian Defence', 'London System', "King's Indian setups"])),
  m('b2-m5', 2, 5, 'Endgames', 'Passed pawns and first rook endings.', outline(['Advanced king-and-pawn endings', 'Outside and protected passed pawns', 'Pawn breakthroughs', 'Active and passive rooks', 'Rooks behind passed pawns', 'Introduction to rook-and-pawn endings', 'Bishop versus knight fundamentals'])),

  m('b3-m1', 3, 1, 'Calculation', 'Candidate moves, trees and honest evaluation.', outline(['Candidate move generation', 'Calculation trees', 'Forcing variations', 'Evaluating the end of a line', 'Not stopping too early', 'Visualising without moving pieces', 'Finding defensive resources', 'Intuition versus calculation', 'Eliminating candidates'])),
  m('b3-m2', 3, 2, 'Middlegame strategy', 'Imbalances and the plans they suggest.', outline(['Static and dynamic advantages', 'Identifying imbalances', 'Pawn majorities and minority attacks', 'Central pawn breaks', 'Playing against the isolated queen\'s pawn', 'Hanging pawns', 'Outposts: creating and using', 'Weak colour complexes', 'Prophylaxis and restricting counterplay', 'Switching the direction of attack'])),
  m('b3-m3', 3, 3, 'Attacking chess', 'Enough pieces, open lines, right timing.', outline(['Counting attackers and defenders near the king', 'Opening lines', 'Destroying the pawn shield', 'The king in the centre', 'Opposite-side castling and pawn storms', 'Batteries and rook lifts', 'When an attack is premature'])),
  m('b3-m4', 3, 4, 'Defensive chess', 'Active defence and counterattack.', outline(['Active defence', 'Counterattack', 'Trading attackers', 'Defensive sacrifices and returning material', 'Forced defensive moves', 'Escaping dangerous positions'])),
  m('b3-m5', 3, 5, 'Endgames', 'The classical positions.', outline(['Lucena position', 'Philidor position', 'Rook activity', 'Knight versus bishop endings', 'Opposite-coloured bishops', 'Pawn races', 'Advanced opposition, triangulation and zugzwang', 'Converting small material advantages'])),

  m('b4-m1', 4, 1, 'Strategic evaluation', 'Weighing every factor and judging compensation.', outline(['The evaluation factors together', 'Long-term versus temporary advantages', 'Understanding compensation', 'Choosing a plan consistent with the position'])),
  m('b4-m2', 4, 2, 'Advanced pawn structures', 'The great recurring structures from both sides.', outline(['Carlsbad', 'Maróczy Bind', 'Isolated queen\'s pawn', 'Hanging pawns', 'French chains', 'Sicilian structures', 'King\'s Indian structures', 'Stonewall', 'Open, closed and semi-open centres', 'Structure transformations and timing breaks'])),
  m('b4-m3', 4, 3, 'Advanced tactics and calculation', 'Quiet moves and the strongest defence.', outline(['Quiet tactical moves', 'Intermediate moves', 'Counter-combinations', 'Multi-stage sacrifices', 'Defensive calculation', 'Calculating without a cooperative opponent'])),
  m('b4-m4', 4, 4, 'Positional sacrifices', 'Material for lasting advantages.', outline(['Pawn sacrifices for activity', 'Exchange sacrifices', 'Sacrifices for the initiative', 'Long-term compensation', 'Exploiting restricted pieces'])),
  m('b4-m5', 4, 5, 'Practical decision-making', 'Choosing well when calculation runs out.', outline(['Choosing between reasonable plans', 'Unclear positions', 'Converting pressure', 'Maintaining an advantage', 'Complications when worse', 'Critical moments'])),
  m('b4-m6', 4, 6, 'Advanced endgames', 'Technique and drawing resources.', outline(['Complex rook endings', 'The bishop pair in the endgame', 'Knight manoeuvres', 'Majority and minority endings', 'Fortresses and perpetual check', 'Transitioning into favourable endings'])),

  m('b5-m1', 5, 1, 'Expert strategy', 'Plans in stages and prevention by default.', outline(['Multi-stage planning', 'Deep prophylaxis', 'Dynamic compensation; initiative versus material', 'Domination', 'The principle of two weaknesses', 'Pawn transformations and structural concessions', 'Manoeuvring in closed positions', 'Long-term king attacks'])),
  m('b5-m2', 5, 2, 'Expert calculation and defence', 'Discipline under pressure.', outline(['Calculation discipline', 'Defensive resourcefulness', 'Evaluating unclear positions', 'Critical transitions', 'Converting small advantages'])),
  m('b5-m3', 5, 3, 'Preparation and technique', 'Openings from understanding; endgames to mastery.', outline(['Opening preparation from middlegame understanding', 'Technical endgame mastery', 'Time management and decision quality'])),

  m('b6-m1', 6, 1, 'Competitive mastery', 'Depth, accuracy and practical judgement.', outline(['Deep calculation and candidate prioritisation', 'Complex imbalances and non-obvious breaks', 'Strategic exchange sacrifices and transformations', 'Move-order subtleties', 'Provoking weaknesses; preventing plans', 'Model-game analysis', 'Repertoire construction', 'Practical play in inferior positions', 'Tournament preparation and self-analysis'])),
  m('b7-m1', 7, 1, 'Master refinement', 'An analytical partnership.', outline(['Theoretical and practical preparation', 'Strategic innovation', 'Compensation without recovery', 'Rare endgame structures', 'Engine-assisted investigation', 'Microscopic advantages', 'Model-game comparison', 'Personal biases', 'Opponent-specific preparation', 'Tournament psychology', 'Structured self-coaching'])),
];

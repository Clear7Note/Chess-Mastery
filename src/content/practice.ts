/**
 * Practice bank. Positions here are produced by program (see scripts/gen-practice.ts) and verified by
 * Stockfish search. They are NOT hand-reviewed lesson content, and the UI says so wherever they appear.
 */
import { endgameOfTheme } from './endgames';
import data from './data/practice.generated.json';
import imported from './data/practice.imported.json';
import master from './data/master.generated.json';
import expert from './data/expert.generated.json';
import deep from './data/deep.generated.json';
import prevent from './data/prevent.generated.json';
import turning from './data/turning.generated.json';
import transposition from './data/transposition.generated.json';
import inferior from './data/inferior.generated.json';
import resist from './data/resist.generated.json';
import margin from './data/margin.generated.json';
import short from './data/short.generated.json';
import { MOTIF_LABEL } from '../chess/motifs';
import { ADVANCED_MOTIFS, ADVANCED_MOTIF_LABEL } from '../chess/motifs2';
import { THEME_CONCEPT } from './concepts';
import { OPENINGS } from './openings';
import { computeShape, type PuzzleShape } from './calcshape';
import type { StructureId } from '../chess/structures';
import { ATTACK_THEMES, type AttackTheme } from '../chess/attack';
import { DEFENCE_METHODS, METHOD_NAME, type DefenceMethod } from '../chess/defence';
import { unlikePieces } from '../chess/materialText';
import { FORMATIONS, type CentreType, type FormationId } from '../chess/formations';

export interface Puzzle {
  id: string; fen: string; solution: string[]; themes: string[]; rating: number; plies: number;
  pre?: { fen: string; blunder: string; safe: string; evalBefore: number };
  /** generated: from an engine-simulated game. composed: built around one pattern. lichess: imported from the Lichess puzzle database. game: from a published master game. */
  source: 'generated' | 'composed' | 'lichess' | 'game';
  /**
   * positional: a quiet position in which one move that is neither a capture nor a check is clearly best.
   * defence: nothing is to be won; one move holds the position and every other move is at least two pawns worse.
   * attack: one attacking move against the king is clearly best, and it does not win material on the spot.
   * momentum: one move keeps an advantage of position or time, or keeps enough for the material given up, and the
   *   second-best move lets it go (see scripts/add-evaluation-practice.ts); `deficit` is the material the mover is behind.
   * plan: a formation of the advanced pawn-structures module is on the board, and one move that is neither a capture nor a
   *   check is clearly best without winning material or answering a threat (see scripts/add-formation-practice.ts).
   * adv: a position of the advanced tactics module (see scripts/add-advanced-tactics-practice.ts): a quiet winning move, a
   *   move in between, the refutation of a combination, a sacrifice that is not won back at once, or two only-moves in a row.
   * psac: the first choice gives a pawn or the exchange and does not win it back (see scripts/add-sacrifice-practice.ts);
   *   `line` is the engine's line starting with the sacrifice.
   * hold: the mover is ahead in material, and one move that is neither a capture nor a check keeps the advantage; `ahead` is
   *   the points of material, and `threat` what the opponent would play if the mover passed (see scripts/add-practical-practice.ts).
   * unbal: the two sides have different kinds of material within two points of each other, the engine has the game within
   *   1.5 pawns of level, and one move is at least half a pawn better than the rest without changing the material.
   * master: a position from a published master game in which the engine rates the move played as its first choice or
   *   within 0.15 of a pawn of it, and at most three moves are within 0.3 of a pawn of the best (see
   *   scripts/add-master-practice.ts); `game` says which game and where, `alt` is the best other move and `gap` how far
   *   behind the move played it is (a little below zero when the engine puts it first).
   * expert: a position of the expert calculation and defence drills (see scripts/add-expert-practice.ts); `sub` says
   *   which kind, `alt` is the move the solution is compared with (the other order, the other capture, the exchange
   *   or the move that avoids it), `altScore` the mover's score after it, and `gap` the difference.
   * first: a position of the "which move first?" drill of the 2000–2200 stage: the solution and `alt` are two quiet moves
   *   of the engine's line, `alt` being the mover's next move in it, and `alt` played at once is `gap` worse.
   * prevent: a position of the "stop his plan" drill of the 2000–2200 stage (see scripts/add-prevent-practice.ts): `want`
   *   is the quiet move the opponent would play if it were his turn, `wantGain` what it is worth to him, the solution is
   *   the one quiet move after which `want` is illegal (`gone`) or costs him `drop`, and after `alt`, the second
   *   choice, the opponent plays `want`.
   * deep: a position of the deep calculation drill of the 2000–2200 stage (see scripts/add-deep-practice.ts): one move
   *   stands out at depths 18 and 20, the mover has one good move at each turn for three moves or more, and no material
   *   is won before the third. `alt` is the second choice, `missed` the depths at which a short search chose another move.
   * short: a position of the drill of the second module of the 2200–2400+ stage (see scripts/add-short-practice.ts): a
   *   search to depth 8 chooses `short`, searches to depths 18 and 20 choose the solution, and `short` costs `cost`
   *   (`shortLine` is the reply to it, `shortScore` the mover's score after it). `ladder` is the first choice of a
   *   one-line search at each depth from 6 to 20, and `from` the depth from which every search chose the solution.
   */
  kind?: 'positional' | 'defence' | 'attack' | 'momentum' | 'plan' | 'adv' | 'psac' | 'hold' | 'unbal' | 'master' | 'expert' | 'clock' | 'deep' | 'first' | 'prevent' | 'margin' | 'short';
  /** margin, theme kept-comp only: points of material the mover is still behind at the end of the engine's line (`deficit` is the number in the position) */
  deficitEnd?: number;
  /** short only */
  short?: string; shortScore?: number; shortLine?: string[]; cost?: number; ladder?: { depth: number; move: string }[]; from?: number;
  /** prevent only */
  want?: string; wantLine?: string[]; wantGain?: number; gone?: boolean; drop?: number;
  /** deep only */
  missed?: number[]; quiet?: boolean; sacrifice?: boolean;
  /** expert only */
  sub?: 'order' | 'retake' | 'tension-keep' | 'tension-release' | 'swap-keep' | 'swap-make';
  altScore?: number; origin?: string;
  /** clock: a routine position (several moves of the same value), the moves that count as right in it, and how far the last of them is behind the first */
  flat?: boolean; okMoves?: string[]; spread?: number;
  /** master only: the id of the game in the published scores, and the number of half-moves played before the position */
  game?: { id: string; ply: number };
  /** what the solution looks like, stored by scripts/add-calc-tags.ts (see calcshape.ts) */
  shape?: PuzzleShape;
  /** defence only: how the saving move works */
  how?: 'check' | 'capture' | 'king' | 'block' | 'quiet';
  /** defence only: centipawns between the saving move and the engine's second choice (capped at 1500), that second choice, and the line that follows it */
  gap?: number; alt?: string; altLine?: string[];
  /** defence only: the position before and the move that created the problem, when the position was reached by one move from a bank position */
  last?: { fen: string; move: string };
  /**
   * defending positions of the defensive-chess module: the method of the saving move (src/chess/defence.ts), the
   * engine's line after it (the saving move first), the move the opponent would play if the defender passed and the
   * line after that (absent when the defender is in check), and the engine's score for the defender after the saving move
   */
  method?: DefenceMethod; line?: string[]; threat?: string; threatLine?: string[]; score?: number;
  /** momentum only: points of material the side to move is behind */
  deficit?: number;
  /** hold only: points of material the side to move is ahead */
  ahead?: number;
  /** plan only: the formation, whether the mover is the side it is named for, and whether the move is one of its thematic pawn breaks */
  fm?: FormationId; owner?: boolean; brk?: boolean;
  /** plan positions: centipawns by which passing, if it were allowed, would be worse than the second-best move; small means the move is not an answer to a threat */
  need?: number;
  /** adv, move in between: the plain recapture and how many centipawns worse it is */
  recapture?: string; recaptureLoss?: number;
}
export interface QuietPosition { id: string; fen: string; good: string[]; source: string }
/** "trade or keep?": one equal exchange is on offer, and the engine clearly prefers making it or declining it */
export interface TradePosition {
  id: string; fen: string; trade: string; keep: string; verdict: 'trade' | 'keep'; scoreTrade: number; scoreKeep: number;
  lineTrade: string[]; lineKeep: string[]; /** material balance from the mover's side, in points */ diff: number; piece: 'q' | 'r' | 'm'; rating: number; source: 'generated';
}
/** "is this pawn move safe?": one quiet pawn move, either close to the engine's best or clearly losing for a reason connected with the pawn */
export interface PawnMovePosition {
  id: string; fen: string; move: string; safe: boolean; /** centipawns worse than the best move */ loss: number; best: string; refutation: string[];
  cost?: 'unguarded-piece' | 'unguarded-square' | 'opened-line' | 'pawn-lost'; rating: number; source: 'generated';
}

/** "who stands better?": material is level in points, and three searches of different depth agree on who is better, or that nobody is */
export interface JudgePosition {
  id: string; fen: string; /** centipawns from White's side at depth 16 */ score: number; verdict: 'white' | 'level' | 'black'; /** the engine's line from the position */ line: string[];
  diff: number; source: 'generated'; /** the pawn structures of the strategy module that the position shows (see src/chess/structures.ts) */ st?: StructureId[];
}
/** "break now, or prepare?": the side with a pawn structure can play its thematic pawn advance, which is either the engine's choice or clearly premature */
export interface BreakPosition {
  id: string; fen: string; move: string; now: boolean; /** centipawns worse than the best move */ loss: number; best: string; /** the engine's line after the advance, and after its own best move */ line: string[]; bestLine: string[];
  st: StructureId; rating: number; source: 'generated';
}

/** "does the sacrifice work?": a piece can take a pawn of the king's shelter and be taken back; the engine either makes it its choice or rates it at least 1.5 pawns worse */
export interface SacPosition {
  id: string; fen: string; move: string; sound: boolean; /** centipawns worse than the best move */ loss: number; /** the engine's score after the sacrifice, for the side that makes it */ score: number;
  best: string; line: string[]; bestLine: string[]; rating: number; source: 'generated';
}

/** "take it, or leave it?": a piece has just been sacrificed in front of the king; the best capture and the best move that leaves it differ by at least a pawn */
export interface TakePosition {
  id: string; fen: string; /** the square the sacrificed piece stands on */ square: string; verdict: 'take' | 'decline';
  take: string; takeLine: string[]; decline: string; declineLine: string[];
  /** centipawns for the defender after the best capture and after the best move that leaves the piece, at depth 16 */
  scoreTake: number; scoreDecline: number; sound: boolean; last: { fen: string; move: string }; rating: number; source: string;
}
/** "is there enough for the material?": one side is one to three points behind, and the engine says whether what it has is enough */
/** "does this move work against the best defence?": a forcing move that wins against every reply, or against every reply but one */
export interface TemptPosition {
  id: string; fen: string; move: string; sound: boolean; /** the engine's score for the mover after the move and the best reply */ score: number;
  /** centipawns worse than the best move (0 when it is the best move) */ loss: number; best: string; bestLine: string[];
  /** the move, the best reply and what follows */ line: string[];
  /** unsound only: the defender's second-best reply (at least two pawns worse for him than the refutation), and the engine's line after it */ natural?: string; naturalLine?: string[];
  rating: number; source: 'generated';
}
export interface CompPosition {
  id: string; fen: string; behind: 'w' | 'b'; /** points of material the side is behind */ deficit: number;
  /** centipawns for the side that is behind, at depth 18 */ score: number; verdict: 'enough' | 'short'; /** the engine's line from the position */ line: string[]; rating: number; source: 'generated';
}
/** "sound or not?": a pawn is advanced to where it can be taken, or a rook takes a defended bishop or knight; the material does not come back */
export interface PsacDecision {
  id: string; fen: string; move: string; what: 'pawn' | 'exchange'; sound: boolean; /** the engine's score for the mover after the move, at depth 16 */ score: number;
  /** centipawns worse than the first choice (0 when it is the first choice) */ loss: number; /** the best move that keeps the material, and the line after it */ best: string; bestLine: string[];
  /** the move and the engine's line after it */ line: string[]; rating: number; source: 'generated';
}
/** "one move, or several?": either one quiet move is at least 1.2 pawns better than every other, or at least four moves are within 0.3 of a pawn of each other */
export interface CritPosition {
  id: string; fen: string; one: boolean; /** the first choice, the engine's line starting with it, and its score for the mover */ best: string; line: string[]; score: number;
  /** one: the second choice, the line after it, and how far it is behind */ second?: string; secondLine?: string[]; gap?: number;
  /** several: the moves within 0.3 of a pawn of the first choice, with their scores for the mover */ good?: { move: string; score: number }[]; rating: number; source: 'generated';
}
/** "take the pawn now, or keep building?": material is level, the mover is better, and a pawn can be taken that is not taken back at once */
export interface CashPosition {
  id: string; fen: string; /** the capture */ move: string; /** true: taking is the first choice. false: taking is at least 0.7 of a pawn worse than the first choice */ cash: boolean;
  loss: number; /** the mover's score after the first choice, at depth 16 */ score: number; /** cash: the best other move and how far behind it is. Otherwise the first choice */ best: string; bestLine: string[]; gap?: number;
  /** the capture and the engine's line after it */ line: string[]; rating: number; source: 'generated';
}
/** "which move asks more?": two moves of the same value; after one the opponent has a single reply that holds, after the other at least three */
export interface AsksPosition {
  id: string; fen: string; ask: string; wide: string; scoreAsk: number; scoreWide: number;
  /** after `ask`: the one reply and the line after it; the next best reply, what it costs the opponent in centipawns, and the line after it */
  only: string; onlyLine: string[]; next: string; nextCost: number; nextLine: string[];
  /** after `wide`: the replies within about a third of a pawn of the opponent's best, with what each costs him */ replies: { move: string; cost: number }[];
  stand: 'worse' | 'level' | 'better'; rating: number; source: 'generated';
}
/** "which piece has no safe move?": exactly one knight, bishop or rook on the board has none (src/chess/restricted.ts) */
export interface ShutPosition {
  id: string; fen: string; square: string; piece: 'n' | 'b' | 'r'; side: 'w' | 'b'; /** the piece's legal moves in SAN, none of them safe */ legal: string[];
  /** the engine's score for the other side at depth 14, and its line */ score: number; line: string[]; source: 'generated';
}
/** "break now, or prepare?" for the formations of the advanced pawn-structures module; either side can be the one with the advance */
export interface FormBreakPosition { id: string; fen: string; move: string; now: boolean; loss: number; best: string; line: string[]; bestLine: string[]; fm: FormationId; /** the mover is the side the formation is named for */ owner: boolean; rating: number; source: 'generated' }
/** "what kind of centre is this?": the d- and e-pawns make it plainly closed, open or semi-open; the engine's first choice is stored for the feedback */
export interface CentrePosition { id: string; fen: string; type: CentreType; /** semi-open: the side with the centre pawn */ side?: 'w' | 'b'; best: string; line: string[]; score: number; source: 'generated' }
const raw = data as unknown as { crit?: CritPosition[]; hold?: Puzzle[]; cash?: CashPosition[]; asks?: AsksPosition[]; unbal?: Puzzle[]; psacs?: Puzzle[]; psacq?: PsacDecision[]; shut?: ShutPosition[]; adv?: Puzzle[]; tempts?: TemptPosition[]; plans?: Puzzle[]; fbreaks?: FormBreakPosition[]; centres?: CentrePosition[]; attack?: Puzzle[]; sacs?: SacPosition[]; defend?: Puzzle[]; takes?: TakePosition[]; comps?: CompPosition[]; momentum?: Puzzle[] } & { generatedAt: string; engine: string; note: string; puzzles: Puzzle[]; quiet: QuietPosition[]; positional?: Puzzle[]; trades?: TradePosition[]; pawnMoves?: PawnMovePosition[]; defence?: Puzzle[]; judge?: JudgePosition[]; breaks?: BreakPosition[] };
export const PUZZLES: Puzzle[] = [...raw.puzzles, ...((imported as unknown as { puzzles: Puzzle[] }).puzzles ?? [])];
export const QUIET: QuietPosition[] = raw.quiet;
/** quiet positions with one clearly best positional move; kept apart from the tactical pool so that mixed tactics stay tactical */
export const POSITIONAL: Puzzle[] = raw.positional ?? [];
/** "find the only move": positions in which exactly one move holds; kept apart from the tactical pool, because nothing is won in them */
export const DEFENCE: Puzzle[] = raw.defence ?? [];
export const TRADES: TradePosition[] = raw.trades ?? [];
export const PAWN_MOVES: PawnMovePosition[] = raw.pawnMoves ?? [];
export const JUDGE: JudgePosition[] = raw.judge ?? [];
/** "find the attacking move": kept apart from the tactical pool, because the move starts an attack and wins nothing at once */
export const ATTACK: Puzzle[] = raw.attack ?? [];
export const SACS: SacPosition[] = raw.sacs ?? [];
/** "find the move that holds": the defender is under a real threat and one move meets it; sorted by the method of defence */
export const DEFEND: Puzzle[] = raw.defend ?? [];
export const TAKES: TakePosition[] = raw.takes ?? [];
export const BREAKS: BreakPosition[] = raw.breaks ?? [];
/** "is there enough for the material?" */
export const COMPS: CompPosition[] = raw.comps ?? [];
/** "one move keeps it": kept apart from the tactical pool, because the move wins nothing and every other move lets an advantage go */
export const MOMENTUM: Puzzle[] = raw.momentum ?? [];
/** "what does the structure ask for?": plan moves sorted by formation; kept apart from the tactical pool */
export const PLANS: Puzzle[] = raw.plans ?? [];
export const FBREAKS: FormBreakPosition[] = raw.fbreaks ?? [];
export const CENTRES: CentrePosition[] = raw.centres ?? [];
/** positions of the advanced tactics module, and its "does it work?" decisions */
export const ADV: Puzzle[] = raw.adv ?? [];
export const TEMPTS: TemptPosition[] = raw.tempts ?? [];
/** positional sacrifices (stage 4): find the pawn or exchange sacrifice, judge one that is proposed, and find the piece with no safe move */
export const PSACS: Puzzle[] = raw.psacs ?? [];
export const PSACQ: PsacDecision[] = raw.psacq ?? [];
export const SHUT: ShutPosition[] = raw.shut ?? [];
/** practical decision-making (stage 4): one move or several, the careful move when ahead, take the pawn or build, which move asks more, unlike material */
export const CRIT: CritPosition[] = raw.crit ?? [];
export const HOLD: Puzzle[] = raw.hold ?? [];
export const CASH: CashPosition[] = raw.cash ?? [];
export const ASKS: AsksPosition[] = raw.asks ?? [];
export const UNBAL: Puzzle[] = raw.unbal ?? [];
/** themes of the positional set, in the order of the positional-foundations module, then the planning module */
/** positions from published master games (stage 5): the engine rates the move played with its best */
export interface MasterGame { id: string; white: string; black: string; event: string; source: string }
const masterRaw = master as unknown as { note: string; games: MasterGame[]; items: Puzzle[] };
export const MASTER: Puzzle[] = masterRaw.items;
export const MASTER_GAME: Record<string, MasterGame> = Object.fromEntries(masterRaw.games.map((g) => [g.id, g]));
/** positions of the expert calculation and defence drills (stage 5, module 2) */
export const EXPERT: Puzzle[] = (expert as unknown as { note: string; items: Puzzle[] }).items;
export const POSITIONAL_THEMES = ['open-file', 'outpost', 'weak-pawn', 'passed-pawn', 'pawn-lever', 'bishop-activity', 'seventh-rank', 'space', 'worst-piece'];
export const POSITIONAL_LABEL: Record<string, string> = {
  'open-file': 'Rooks and open files', outpost: 'Outposts', 'weak-pawn': 'Pressure on a weak pawn', 'passed-pawn': 'Passed pawns',
  'pawn-lever': 'Pawn levers', 'bishop-activity': 'Activating a bishop', 'seventh-rank': 'Rook to the seventh rank', space: 'Gaining space',
  'worst-piece': 'Improving the worst piece',
};
export const PRACTICE_META = { generatedAt: raw.generatedAt, engine: raw.engine, note: raw.note };

const fullmove = (fen: string) => parseInt(fen.split(' ')[5] ?? '1', 10) || 1;
/** quiet positions from the first dozen moves: used for opening-principle practice (engine-judged) */
export const OPENING_QUIET = QUIET.filter((q) => fullmove(q.fen) <= 12);
/** quiet positions after the opening: used for "a purpose for every move" */
export const LATE_QUIET = QUIET.filter((q) => fullmove(q.fen) > 12);

/** not a tag on positions: a drill built from the move that allowed each tactic ("is this move safe?") */
export const BLUNDER_CHECK_THEME = 'blunder-check';
/** not tags on tactical positions either: drills with their own kind of question */
export const DETECT_THEME = 'tactic-or-not';
export const TRADE_THEME = 'trade-decision';
/** the same drill, from positions in which one side is at least two points ahead */
export const TRADE_UNEVEN_THEME = 'trade-uneven';
export const PAWN_MOVE_THEME = 'pawn-move-check';
/**
 * The calculation drills of stage 3. None is a tag on positions: each chooses positions by the shape of the
 * solution (or from the "only move" set) and asks its own kind of question. See pickCalc below.
 */
export const CALC_THEMES = ['candidates', 'calc-deep', 'forcing-line', 'evaluate', 'poisoned-capture', 'visualise', 'defence', 'blunder-deep'] as const;
export type CalcTheme = (typeof CALC_THEMES)[number];
export const isCalcTheme = (t: string): t is CalcTheme => (CALC_THEMES as readonly string[]).includes(t);
export const CALC_LABEL: Record<CalcTheme, string> = {
  candidates: 'Candidate moves', 'calc-deep': 'Longer lines', 'forcing-line': 'Forcing lines', evaluate: 'Count the end of the line',
  'poisoned-capture': 'Is this capture safe?', visualise: 'Visualisation, five moves deep', defence: 'Find the only move', 'blunder-deep': 'Is this move safe, looking deeper?',
};
export const CALC_BLURB: Record<CalcTheme, string> = {
  candidates: 'The theme is hidden, and in half of the positions the winning move is quiet: neither a check nor a capture. List your candidates before you choose.',
  'calc-deep': 'Every solution is at least three of your own moves long. Work the line out to its end before you touch a piece.',
  'forcing-line': 'Every move of the solution is a check or a capture. Follow the forcing line until the position is quiet.',
  evaluate: 'Read a line, keep the board still, and say what has been won when it ends. Seeing the moves is half of calculation; counting at the end is the other half.',
  'poisoned-capture': 'A capture is on offer. Half of them win material and half lose to a reply one move further on. Look past the recapture.',
  visualise: 'Follow five moves in your head without moving the pieces, then say where a piece ends up.',
  defence: 'Nothing is to be won here. One move holds the position and every other move loses at least two pawns. Find it.',
  'blunder-deep': 'Two natural moves; one loses material, and the punishment takes at least two moves to see.',
};
/**
 * The drills of the middlegame-strategy module of stage 3. "judge" asks who stands better; the others collect
 * positions with one pawn structure and ask two kinds of question about it: who stands better, and whether the
 * structure's pawn advance should be played now. See pickStrategy below.
 */
export const STRATEGY_THEMES = ['judge', 'structure-iqp', 'structure-hanging', 'structure-majority', 'structure-colour'] as const;
export type StrategyTheme = (typeof STRATEGY_THEMES)[number];
export const isStrategyTheme = (t: string): t is StrategyTheme => (STRATEGY_THEMES as readonly string[]).includes(t);
export const STRATEGY_STRUCTURES: Record<StrategyTheme, StructureId[]> = {
  judge: [], 'structure-iqp': ['iqp'], 'structure-hanging': ['hanging'], 'structure-majority': ['majority', 'carlsbad'], 'structure-colour': ['colour-complex'],
};
export const STRATEGY_LABEL: Record<StrategyTheme, string> = {
  judge: 'Who stands better?', 'structure-iqp': 'The isolated queen’s pawn', 'structure-hanging': 'Hanging pawns', 'structure-majority': 'Majorities and the minority attack', 'structure-colour': 'Weak colour complexes',
};
export const STRATEGY_BLURB: Record<StrategyTheme, string> = {
  judge: 'Material is level. Go through the differences between the two sides and decide who is better, or whether nobody is. Then compare with a sheet of the imbalances and the engine’s verdict.',
  'structure-iqp': 'Positions with an isolated d-pawn. Judge who stands better, and decide whether the pawn should advance now or needs more support first.',
  'structure-hanging': 'Positions with pawns abreast on the c- and d-files and no neighbours. Judge who stands better, and decide whether one of them should advance now.',
  'structure-majority': 'Positions with an extra pawn on one wing, and Carlsbad positions with the minority attack in the air. Judge who stands better, and decide whether the pawn advance is ready.',
  'structure-colour': 'Positions in which one king has lost the bishop that guarded the squares round it. Judge whether the weak squares matter here, or whether nothing can get to them.',
};
/**
 * The drills of the attacking-chess module of stage 3. Five are sets of attacking positions sorted by the kind of
 * move that is best; "attack-mixed" is all of them with the kind hidden; "sac-or-not" is a decision with two answers.
 */
export const ATTACK_MIXED_THEME = 'attack-mixed';
export const SAC_THEME = 'sac-or-not';
export const ATTACK_DRILLS = [ATTACK_MIXED_THEME, ...ATTACK_THEMES, SAC_THEME] as const;
export type AttackDrill = AttackTheme | typeof ATTACK_MIXED_THEME | typeof SAC_THEME;
export const isAttackDrill = (t: string): t is AttackDrill => (ATTACK_DRILLS as readonly string[]).includes(t);
export const isAttackTheme = (t: string): t is AttackTheme => (ATTACK_THEMES as string[]).includes(t);
export const ATTACK_LABEL: Record<AttackDrill, string> = {
  [ATTACK_MIXED_THEME]: 'Find the attacking move', reinforce: 'Bring another piece to the attack', 'line-opening': 'Open a line to the king', 'shield-sacrifice': 'Sacrifice on the king’s shelter',
  'king-centre': 'The king in the centre', 'pawn-storm': 'Pawn storms', [SAC_THEME]: 'Does the sacrifice work?',
};
export const ATTACK_BLURB: Record<AttackDrill, string> = {
  [ATTACK_MIXED_THEME]: 'One attacking move is clearly best, and you are not told what kind. Count the pieces near the king on both sides before you look for it.',
  reinforce: 'The attack is one piece short. Find the quiet move that brings another piece to bear on the king: a rook lifted along the third rank, a queen joining a bishop, a knight coming closer.',
  'line-opening': 'Your pieces are ready and the lines are closed. Find the pawn move that opens a file or a diagonal in front of the king.',
  'shield-sacrifice': 'A piece gives itself up for one of the pawns in front of the king. Work out what comes after the recapture before you play it.',
  'king-centre': 'The other king has not castled. Find the move that keeps it in the middle or opens the centre before it gets away.',
  'pawn-storm': 'The kings have castled on opposite sides. Find the pawn advance that opens lines first.',
  [SAC_THEME]: 'A piece can be given up for a pawn in front of the king. Half of these sacrifices are the engine’s choice and half lose at least a pawn and a half. Count attackers and defenders, then decide.',
};

// ---- defence drills (stage 3, defensive chess) ----
/**
 * The drills of the defensive-chess module of stage 3. Four are sets of defending positions sorted by the method of
 * the saving move, "defend-escape" joins the king walks and the perpetual checks, "defend-mixed" is every method
 * with the method hidden, and "take-or-decline" is a decision with two answers.
 */
export const DEFEND_MIXED_THEME = 'defend-mixed';
export const TAKE_THEME = 'take-or-decline';
export const DEFEND_DRILLS = [DEFEND_MIXED_THEME, 'defend-active', 'defend-counter', 'defend-trade', 'defend-return', 'defend-escape', TAKE_THEME] as const;
export type DefendDrill = typeof DEFEND_DRILLS[number];
export const isDefendDrill = (t: string): t is DefendDrill => (DEFEND_DRILLS as readonly string[]).includes(t);
/** the methods each drill draws on */
export const DEFEND_METHODS: Record<Exclude<DefendDrill, typeof TAKE_THEME>, DefenceMethod[]> = {
  [DEFEND_MIXED_THEME]: ['active', 'counter', 'trade', 'return', 'run', 'perpetual', 'parry'],
  'defend-active': ['active'], 'defend-counter': ['counter'], 'defend-trade': ['trade'], 'defend-return': ['return'], 'defend-escape': ['run', 'perpetual'],
};
export const DEFEND_LABEL: Record<DefendDrill, string> = {
  [DEFEND_MIXED_THEME]: 'Find the move that holds', 'defend-active': 'Defend with a threat', 'defend-counter': 'Counterattack', 'defend-trade': 'Trade off an attacker',
  'defend-return': 'Give material back', 'defend-escape': 'Escape with the king', [TAKE_THEME]: 'Take it, or leave it?',
};
export const DEFEND_BLURB: Record<DefendDrill, string> = {
  [DEFEND_MIXED_THEME]: 'You are under a real threat and one move meets it. You are not told how: by a threat of your own, an exchange, a king move, or by giving something back.',
  'defend-active': 'One move meets the threat and makes a threat of its own at the same time. Find it, and see why the quieter defences fail.',
  'defend-counter': 'The threat cannot be parried well, and it does not have to be. Find the move that lets the opponent carry it out and hits harder somewhere else.',
  'defend-trade': 'An attack needs its pieces. Find the exchange that takes one of them off the board.',
  'defend-return': 'Holding on to everything loses. Find the move that gives material back and ends the danger. About half the positions ask a different question: a piece has just been sacrificed, and you say whether to take it.',
  'defend-escape': 'No piece can save the king, so it saves itself: by walking away from the attack, or by giving checks that never end.',
  [TAKE_THEME]: 'A piece has just been sacrificed in front of your king. In half of these positions taking it is right and in half it loses at least a pawn against the best way to decline. Decide.',
};
// ---- evaluation drills (stage 4, strategic evaluation) ----
/**
 * The drills of the strategic-evaluation module of stage 4. "judge-pieces" is the judged set narrowed to positions in
 * which the two sides have different pieces for the same points; "keep-advantage" is the momentum set; "compensation"
 * is a decision with two answers; "plan-mixed" is the positional set with the kind of move hidden.
 */
export const EVAL_THEMES = ['judge-pieces', 'keep-advantage', 'compensation', 'plan-mixed'] as const;
export type EvalTheme = (typeof EVAL_THEMES)[number];
export const isEvalTheme = (t: string): t is EvalTheme => (EVAL_THEMES as readonly string[]).includes(t);
export const EVAL_LABEL: Record<EvalTheme, string> = {
  'judge-pieces': 'Unlike pieces: who stands better?', 'keep-advantage': 'One move keeps it', compensation: 'Is there enough for the material?', 'plan-mixed': 'What does the position ask for?',
};
export const EVAL_BLURB: Record<EvalTheme, string> = {
  'judge-pieces': 'The points are level and the pieces are not: a bishop against a knight, the two bishops, a rook against two minor pieces. Weigh what each piece can do in this position, then decide who stands better.',
  'keep-advantage': 'You stand well, or you have given up material and have enough for it, and it will not last. One move keeps it and the next best lets it go. Find that move.',
  compensation: 'One side is one to three points behind: a pawn or two, the exchange, sometimes a whole minor piece. Half of the time what it has in return is enough and half of the time it is not. Look at what the material bought, then decide.',
  'plan-mixed': 'Nothing is to be won by force. One quiet move is clearly best, and you are not told what kind: a file to take, a piece to improve, a weakness to fix, a pawn to advance. Read the position first.',
};

// ---- formation drills (stage 4, advanced pawn structures) ----
/**
 * The drills of the advanced pawn-structures module: one set of plan moves for each formation, a drill on reading
 * the kind of centre, and break timing across every structure the app knows (the stage-3 break decisions and the
 * new ones together).
 */
export const PLAN_THEMES = FORMATIONS.map((f) => `plan-${f}` as const);
export const CENTRE_THEME = 'centre-type';
export const BREAK_TIMING_THEME = 'break-timing';
export const FORM_THEMES = [...PLAN_THEMES, CENTRE_THEME, BREAK_TIMING_THEME] as const;
export type FormTheme = (typeof FORM_THEMES)[number];
export const isFormTheme = (t: string): t is FormTheme => (FORM_THEMES as readonly string[]).includes(t);
export const formationOfTheme = (t: FormTheme): FormationId | null => (t.startsWith('plan-') ? (t.slice(5) as FormationId) : null);
export const FORM_LABEL: Record<FormTheme, string> = {
  'plan-carlsbad': 'Carlsbad structure: find the plan move', 'plan-maroczy': 'Maróczy Bind: find the plan move', 'plan-iqp': 'Isolated queen’s pawn: find the plan move', 'plan-hanging': 'Hanging pawns: find the plan move',
  'plan-french': 'French chain: find the plan move', 'plan-sicilian': 'Sicilian centre: find the plan move', 'plan-kid': 'King’s Indian chain: find the plan move', 'plan-stonewall': 'Stonewall: find the plan move',
  'centre-type': 'What kind of centre is this?', 'break-timing': 'Break now, or prepare?',
};
const PLAN_BLURB = 'is on the board. One move is clearly best, it is neither a capture nor a check, and it wins no material. Sometimes it is the pawn break of the structure, more often a piece move that serves the plan. Find it.';
export const FORM_BLURB: Record<FormTheme, string> = {
  'plan-carlsbad': `The Carlsbad structure ${PLAN_BLURB}`, 'plan-maroczy': `The Maróczy Bind ${PLAN_BLURB}`, 'plan-iqp': `An isolated queen’s pawn ${PLAN_BLURB}`, 'plan-hanging': `A pair of hanging pawns ${PLAN_BLURB}`,
  'plan-french': `The French pawn chain ${PLAN_BLURB}`, 'plan-sicilian': `The open Sicilian centre ${PLAN_BLURB}`, 'plan-kid': `The King’s Indian pawn chain ${PLAN_BLURB}`, 'plan-stonewall': `The Stonewall ${PLAN_BLURB}`,
  'centre-type': 'Closed, open or semi-open? Look only at the pawns on the d- and e-files, name the kind of centre, and say to yourself what it asks for before you see the engine’s move.',
  'break-timing': 'A thematic pawn break is available at once, in any of the structures of this module and the last. In half of the positions it is right now and in half it needs more preparation. Decide.',
};

// ---- advanced tactics drills (stage 4, advanced tactics and calculation) ----
/**
 * The drills of the advanced tactics module of stage 4. Five are sets sorted by what the winning or saving move is,
 * "adv-mixed" is all five with the kind hidden, and "does-it-work" is a decision with two answers.
 */
export const ADV_KINDS = ['quiet-win', 'zwischenzug', 'refute', 'multi-sac', 'defend-deep'] as const;
export type AdvKind = (typeof ADV_KINDS)[number];
export const ADV_MIXED_THEME = 'adv-mixed';
export const TEMPT_THEME = 'does-it-work';
export const ADV_DRILLS = ['adv-quiet', 'adv-between', 'adv-refute', 'adv-sacrifice', 'adv-defend', ADV_MIXED_THEME, TEMPT_THEME] as const;
export type AdvDrill = (typeof ADV_DRILLS)[number];
export const isAdvDrill = (t: string): t is AdvDrill => (ADV_DRILLS as readonly string[]).includes(t);
/** the kind of position each sorted drill draws on */
export const ADV_KIND_OF: Partial<Record<AdvDrill, AdvKind>> = { 'adv-quiet': 'quiet-win', 'adv-between': 'zwischenzug', 'adv-refute': 'refute', 'adv-sacrifice': 'multi-sac', 'adv-defend': 'defend-deep' };
export const advKind = (p: Puzzle): AdvKind => p.themes[0] as AdvKind;
export const ADV_LABEL: Record<AdvDrill, string> = {
  'adv-quiet': 'The quiet winning move', 'adv-between': 'Before you recapture', 'adv-refute': 'Refute the combination', 'adv-sacrifice': 'Sacrifices that take time',
  'adv-defend': 'The only move, twice', [ADV_MIXED_THEME]: 'Advanced tactics, mixed', [TEMPT_THEME]: 'Does it work against the best defence?',
};
export const ADV_BLURB: Record<AdvDrill, string> = {
  'adv-quiet': 'One move wins by force, and it is neither a capture nor a check. Every capture and every check is clearly worse. Look at the forcing moves first, see why they fall short, and then look for the move that leaves the opponent without an answer.',
  'adv-between': 'Your opponent has just captured, and you can take back. In every one of these positions something else is better first: a check, a threat, a capture somewhere else. Find it before your hand goes to the recapture.',
  'adv-refute': 'Your opponent has just played a capture or a check that looks strong. It is not, and one reply shows why. Every other reply is at least two pawns worse, and the reply is never simply taking the piece back.',
  'adv-sacrifice': 'A sacrifice that does not win the material back at once. After two full moves you are still behind, and you win in the end. Each of your moves is the only one.',
  'adv-defend': 'Nothing is to be won. One move holds, and after the best reply there is again only one move that holds. You play both.',
  [ADV_MIXED_THEME]: 'One move is clearly best and you are not told what kind: a quiet move, a move in between, a refutation, a long sacrifice or an only defence.',
  [TEMPT_THEME]: 'A forcing move is on the board. Half of these moves win against every reply, and half have one reply that refutes them. Find the best defence before you answer.',
};
export const advPool = (theme: AdvDrill): Puzzle[] => (theme === TEMPT_THEME ? [] : theme === ADV_MIXED_THEME ? ADV : ADV.filter((p) => advKind(p) === ADV_KIND_OF[theme]));
export const advPoolSize = (theme: AdvDrill) => (theme === TEMPT_THEME ? TEMPTS.length : advPool(theme).length);

// ---- positional sacrifice drills (stage 4, positional sacrifices) ----
/**
 * The drills of the positional sacrifices module of stage 4. Two ask for the sacrifice, one asks whether a proposed
 * sacrifice is sound, two draw on sets of the evaluation module (the initiative that one move keeps, and compensation
 * with the queens off), and one asks for the piece that has no safe move.
 */
export const PSAC_DRILLS = ['psac-pawn', 'psac-exchange', 'psac-sound', 'psac-initiative', 'psac-lasting', 'psac-restricted'] as const;
export type PsacDrill = (typeof PSAC_DRILLS)[number];
export const isPsacDrill = (t: string): t is PsacDrill => (PSAC_DRILLS as readonly string[]).includes(t);
export const PSAC_LABEL: Record<PsacDrill, string> = {
  'psac-pawn': 'Pawn sacrifices: find one, judge one', 'psac-exchange': 'Exchange sacrifices: find one, judge one', 'psac-sound': 'Sound sacrifice, or not?',
  'psac-initiative': 'Behind in material: keep the initiative', 'psac-lasting': 'Compensation without queens', 'psac-restricted': 'The piece with no safe move',
};
export const PSAC_BLURB: Record<PsacDrill, string> = {
  'psac-pawn': 'A pawn that does not come back. In some positions you find the sacrifice: the engine’s best move gives a pawn, and five moves later you are still a pawn behind and no worse. In the others you are shown a pawn sacrifice and decide whether it is sound. Either way, say to yourself what the pawn buys.',
  'psac-exchange': 'A rook for a bishop or a knight, and the exchange does not come back. In some positions you find the sacrifice, and in the others you are shown one and decide whether it is sound. Either way, say what would make the smaller piece worth the bigger one here.',
  'psac-sound': 'A pawn is offered where it can simply be taken, or a rook is given for a bishop or knight. In half of the positions the engine agrees with the sacrifice, and in half the material is gone for nothing. Decide.',
  'psac-initiative': 'You are behind in material and have enough for it, but only for as long as you keep making the moves that matter. One move keeps the initiative, and the next best lets it go.',
  'psac-lasting': 'One side is behind in material and the queens are off, so there is no attack to count on. Is what it has enough? Half of the positions say yes and half say no.',
  'psac-restricted': 'One knight, bishop or rook on the board has no safe move at all. Find it. After your answer you see the engine’s line, in which the piece is still shut in four moves later.',
};
/** compensation judgements with no queen on the board: what the side behind has must last without an attack */
export const COMPS_QUEENLESS: CompPosition[] = COMPS.filter((p) => !/[qQ]/.test(p.fen.split(' ')[0]));
/** "one move keeps it" positions in which the mover is behind in material */
export const MOMENTUM_BEHIND: Puzzle[] = MOMENTUM.filter((p) => !!p.deficit);
export const psacFindPool = (what: 'pawn' | 'exchange'): Puzzle[] => PSACS.filter((p) => p.themes[0] === (what === 'pawn' ? 'pawn-sac' : 'exchange-sac'));
export const psacPoolSize = (t: PsacDrill) => (t === 'psac-pawn' ? psacFindPool('pawn').length + PSACQ.filter((d) => d.what === 'pawn').length : t === 'psac-exchange' ? psacFindPool('exchange').length + PSACQ.filter((d) => d.what === 'exchange').length : t === 'psac-sound' ? PSACQ.length
  : t === 'psac-initiative' ? MOMENTUM_BEHIND.length : t === 'psac-lasting' ? 2 * Math.min(COMPS_QUEENLESS.filter((p) => p.verdict === 'enough').length, COMPS_QUEENLESS.filter((p) => p.verdict === 'short').length) : SHUT.length);

// ---- practical decision-making drills (stage 4, module 5) ----
export const PRAC_DRILLS = ['prac-asks', 'prac-unbal', 'prac-cash', 'prac-hold', 'prac-problems', 'prac-critical'] as const;
export type PracDrill = (typeof PRAC_DRILLS)[number];
export const isPracDrill = (t: string): t is PracDrill => (PRAC_DRILLS as readonly string[]).includes(t);
export const PRAC_LABEL: Record<PracDrill, string> = {
  'prac-asks': 'Two equal moves: which asks more?', 'prac-unbal': 'Unlike material: find the move', 'prac-cash': 'Take the pawn now, or keep building?',
  'prac-hold': 'Ahead in material: the careful move', 'prac-problems': 'Worse: which move sets a problem?', 'prac-critical': 'One good move, or several?',
};
export const PRAC_BLURB: Record<PracDrill, string> = {
  'prac-asks': 'The engine rates two moves the same. After one of them your opponent has several good replies, and after the other he has exactly one. Pick the move that makes him find it.',
  'prac-unbal': 'The two sides have different material: a rook against a bishop and pawns, two pieces against a rook, a queen against rooks. Nobody is clearly better, and one move is. Ask what each kind of piece wants before you look for it.',
  'prac-cash': 'You have the better position, material is level, and a pawn can be taken. In half of the positions this is the moment and it will not come again. In the other half taking lets the advantage go. Decide.',
  'prac-hold': 'You are ahead in material and clearly better, and one quiet move keeps it that way. The second-best move is at least a pawn worse. Ask what your opponent would do with a free move, and stop that.',
  'prac-problems': 'You are worse, and two moves are equally good on the engine’s count. After one of them your opponent keeps his advantage with any of several replies. After the other he has to find the only one.',
  'prac-critical': 'Before you spend time on a move, find out whether the position asks for it. In half of these positions one move is more than a pawn better than every other. In the other half at least four moves are as good as each other.',
};
/** "which move asks more?" positions in which the mover is worse, and those in which he is level or better */
export const ASKS_WORSE: AsksPosition[] = ASKS.filter((a) => a.stand === 'worse');
export const ASKS_REST: AsksPosition[] = ASKS.filter((a) => a.stand !== 'worse');
const pairsOf = <T,>(xs: T[], yes: (x: T) => boolean) => 2 * Math.min(xs.filter(yes).length, xs.filter((x) => !yes(x)).length);
export const pracPoolSize = (t: PracDrill) => (t === 'prac-asks' ? ASKS_REST.length : t === 'prac-problems' ? ASKS_WORSE.length : t === 'prac-unbal' ? UNBAL.length : t === 'prac-hold' ? HOLD.length
  : t === 'prac-cash' ? pairsOf(CASH, (c) => c.cash) : pairsOf(CRIT, (c) => c.one));

// ---- master games (stage 5, expert strategy) ----
/**
 * One drill for each lesson of the expert strategy module, and one of every position together. A plan cannot be tested
 * in one move, so these drills do the nearest thing: they take the published games in which the idea decided the play
 * and ask for the moves on which the master and the engine agree. Which games belong to which idea is the author's
 * choice (MASTER_GAMES); that the engine rates the move played with its best is checked by program.
 */
export const MASTER_MIXED_THEME = 'master-moves';
export const MASTER_DRILLS = ['master-stages', 'master-restraint', 'master-initiative', 'master-domination', 'master-second-front', 'master-concessions', 'master-closed', 'master-long-attack', MASTER_MIXED_THEME] as const;
export type MasterDrill = (typeof MASTER_DRILLS)[number];
export const isMasterDrill = (t: string): t is MasterDrill => (MASTER_DRILLS as readonly string[]).includes(t);
export const MASTER_GAMES: Record<Exclude<MasterDrill, typeof MASTER_MIXED_THEME>, string[]> = {
  'master-stages': ['karpov-unzicker-1974', 'fischer-spassky-6', 'capablanca-tartakower'],
  'master-restraint': ['johner-nimzowitsch-1926', 'reshevsky-petrosian', 'karpov-kasparov-16'],
  'master-initiative': ['kasparov-andersson-1981', 'karpov-kasparov-16', 'opera'],
  'master-domination': ['samisch-nimzowitsch-1923', 'winter-capablanca', 'karpov-kasparov-16'],
  'master-second-front': ['botvinnik-zagoriansky-1943', 'fischer-petrosian-7', 'flohr-botvinnik-6', 'rubinstein-lasker'],
  'master-concessions': ['spassky-fischer-3', 'fischer-petrosian-7'],
  'master-closed': ['capablanca-treybal-1929', 'johner-nimzowitsch-1926', 'karpov-unzicker-1974'],
  'master-long-attack': ['taimanov-najdorf-1953', 'johner-nimzowitsch-1926', 'lasker-bauer'],
};
export const MASTER_LABEL: Record<MasterDrill, string> = {
  'master-stages': 'Master games: plans in stages', 'master-restraint': 'Master games: prevention', 'master-initiative': 'Master games: the initiative', 'master-domination': 'Master games: domination',
  'master-second-front': 'Master games: the second weakness', 'master-concessions': 'Master games: structural concessions', 'master-closed': 'Master games: closed positions', 'master-long-attack': 'Master games: the attack on the king',
  [MASTER_MIXED_THEME]: 'Find the master’s move',
};
const surname = (name: string) => (name.includes(' and ') ? `the ${name}` : name.split(' ').slice(-1)[0]);
const gameShort = (id: string) => { const g = MASTER_GAME[id]; return g ? `${surname(g.white)} against ${surname(g.black)}, ${(g.event.match(/\b(1[5-9]|20)\d\d\b/) ?? [''])[0]}`.replace(/, $/, '') : id; };
/** "Karpov against Unzicker, 1974; Fischer against Spassky, 1972": the games of a drill that have positions in the set */
export const masterGamesText = (t: MasterDrill): string => (t === MASTER_MIXED_THEME ? Object.keys(MASTER_GAME) : MASTER_GAMES[t].filter((id) => MASTER.some((p) => p.game?.id === id))).map(gameShort).join('; ');
export const MASTER_BLURB: Record<MasterDrill, string> = {
  'master-stages': 'Positions from games won by a plan in several stages. In each one the engine rates the move played as its best, or as good as its best. Find it.',
  'master-restraint': 'Positions from games decided by prevention: the opponent’s plan was stopped before it started. In each one the engine rates the move played as its best, or as good as its best.',
  'master-initiative': 'Positions from games in which material was given for time and never taken back. In each one the engine rates the move played as its best, or as good as its best.',
  'master-domination': 'Positions from games won by taking the opponent’s moves away. In each one the engine rates the move played as its best, or as good as its best.',
  'master-second-front': 'Positions from games in which one weakness was not enough and a second had to be made. In each one the engine rates the move played as its best, or as good as its best.',
  'master-concessions': 'Positions from games in which the pawn structure was spent on purpose, or one advantage was changed into another. In each one the engine rates the move played as its best, or as good as its best.',
  'master-closed': 'Positions from games with a closed centre and long manoeuvres. In each one the engine rates the move played as its best, or as good as its best.',
  'master-long-attack': 'Positions from games decided by an attack on the king: two that were built over many moves, and one that broke through at once. In each one the engine rates the move played as its best, or as good as its best.',
  [MASTER_MIXED_THEME]: 'Every position of the master-games set, from all of the published games the course uses. You are told the game and the move number. The engine rates the move played as its best, or as good as its best. Find it.',
};
/** how many published games the positions of a drill come from */
export const masterGameCount = (t: MasterDrill) => new Set(masterPool(t).map((p) => p.game?.id)).size;
export const masterPool = (t: MasterDrill): Puzzle[] => (t === MASTER_MIXED_THEME ? MASTER : MASTER.filter((p) => !!p.game && MASTER_GAMES[t].includes(p.game.id)));
export const masterPoolSize = (t: MasterDrill) => masterPool(t).length;
const ORDINAL = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : n % 10 === 1 ? 'st' : n % 10 === 2 ? 'nd' : n % 10 === 3 ? 'rd' : 'th'}`;
/** "Anatoly Karpov against Wolfgang Unzicker, Olympiad, Nice 1974, before White’s 24th move" */
export function masterWhere(p: Puzzle): string {
  const g = p.game ? MASTER_GAME[p.game.id] : undefined;
  if (!g || !p.game) return 'A position from a published game';
  return `${g.white} against ${g.black}, ${g.event.replace(/\s*\(.*\)$/, '')}, before ${p.game.ply % 2 === 0 ? 'White' : 'Black'}’s ${ORDINAL(Math.floor(p.game.ply / 2) + 1)} move`;
}

// ---- expert calculation and defence (stage 5, module 2) ----
/**
 * The five drills of the expert calculation and defence module, one for each lesson. Four are built by
 * scripts/add-expert-practice.ts. The fifth, "lost anyway", is a view of the defending positions the bank already
 * has: those in which the defender is at least RESOURCE_DEFICIT points of material behind, one move holds, and the
 * engine has him no worse than RESOURCE_FLOOR after it.
 */
export const EXPERT_DRILLS = ['expert-order', 'expert-resource', 'expert-retake', 'expert-tension', 'expert-swap'] as const;
export type ExpertDrill = (typeof EXPERT_DRILLS)[number];
export const isExpertDrill = (t: string): t is ExpertDrill => (EXPERT_DRILLS as readonly string[]).includes(t);
export const RESOURCE_DEFICIT = 2;
export const RESOURCE_FLOOR = -60;
const PIECE_VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 };
/** points of material the side to move is ahead (negative: behind) */
export const moverBalance = (fen: string) => { let w = 0, b = 0; for (const ch of fen.split(' ')[0]) { const l = ch.toLowerCase(); if (PIECE_VALUE[l]) { if (ch === l) b += PIECE_VALUE[l]; else w += PIECE_VALUE[l]; } } return fen.split(' ')[1] === 'w' ? w - b : b - w; };
const RESOURCE: Puzzle[] = [...DEFEND, ...DEFENCE].filter((p) => moverBalance(p.fen) <= -RESOURCE_DEFICIT && (p.score ?? 0) >= RESOURCE_FLOOR);
export const EXPERT_LABEL: Record<ExpertDrill, string> = {
  'expert-order': 'The same two moves: which order?', 'expert-resource': 'Lost anyway: find the resource', 'expert-retake': 'Which piece takes?',
  'expert-tension': 'Keep the tension or release it?', 'expert-swap': 'A small advantage: exchange or not?',
};
export const EXPERT_BLURB: Record<ExpertDrill, string> = {
  'expert-order': 'A combination of two moves, and both of them can be played at once. One order wins. The other, by the engine’s count, leaves almost nothing. Play the line in the right order.',
  'expert-resource': 'You are two points of material or more behind, and every move but one loses. Find the move that holds. Count checks, not material.',
  'expert-retake': 'One enemy piece or pawn, and two of yours can take it. The material is the same either way, and the engine rates the two captures at least 0.8 of a pawn apart. Name the difference, then take.',
  'expert-tension': 'A pawn of yours and one of his attack each other. In most of these positions the engine does not exchange them: it keeps the tension or pushes past, and an exchange costs 0.7 of a pawn or more. In the rest the exchange is the move. Judge the recapture.',
  'expert-swap': 'Material is level, you are a little better, and an exchange of pieces is on offer. In most of these positions it gives the advantage away. In the rest it is the move that keeps it.',
};
export const expertPool = (t: ExpertDrill): Puzzle[] => (t === 'expert-resource' ? RESOURCE : EXPERT.filter((p) => p.themes.includes(t)));
export const expertPoolSize = (t: ExpertDrill) => expertPool(t).length;
/** the two answers of a drill that has two: [the usual one, the rarer one] */
export const expertSides = (t: ExpertDrill): [Puzzle[], Puzzle[]] | null => {
  if (t !== 'expert-tension' && t !== 'expert-swap') return null;
  const pool = expertPool(t);
  return [pool.filter((p) => p.sub === 'tension-keep' || p.sub === 'swap-keep'), pool.filter((p) => p.sub === 'tension-release' || p.sub === 'swap-make')];
};
/** Positions for one expert drill. Where the drill has two answers they come in turn as far as the bank allows, so that "leave it" is not a safe guess. */
export function pickExpert(t: ExpertDrill, o: { n: number; rating?: number; seen?: Seen; exclude?: Set<string>; rand?: () => number }): Puzzle[] {
  const rand = o.rand ?? Math.random;
  const sides = expertSides(t);
  if (sides) return balanced(sides[0].filter((p) => !o.exclude?.has(p.id)), sides[1].filter((p) => !o.exclude?.has(p.id)), o.n, o.seen, rand);
  return pickPuzzles({ n: o.n, pool: expertPool(t), rating: Math.max(o.rating ?? 1800, 1800), seen: o.seen, exclude: o.exclude, rand });
}

// ---- deep calculation (stage 6, module 1) ----
/**
 * Positions found by scripts/add-deep-practice.ts in new games the engine played against itself. In each, one move
 * stands out, the mover has a single good move at each of his turns for three moves or more, and nothing is won
 * before the third move: the line has to be seen to its end before the first move makes sense.
 */
export const DEEP_SET: Puzzle[] = (deep as unknown as { note: string; items: Puzzle[] }).items;
/** two quiet moves of one plan, where the order matters (same script, same games) */
export const FIRST_SET: Puzzle[] = (deep as unknown as { first: Puzzle[] }).first;
export const FIRST_THEME = 'first-move';
export const FIRST_LABEL = 'Which move first?';
export const FIRST_BLURB = 'Two quiet moves, and the engine wants to play both. You are told which two. Played in one order they work together, and in the other the first of them is 0.7 of a pawn or more worse. Find what the opponent can do in between.';
/** Positions for the "which move first?" drill, the ones not yet seen first. */
export function pickFirst(o: { n: number; seen?: Seen; exclude?: Set<string>; rand?: () => number }): Puzzle[] {
  return pickPuzzles({ n: o.n, pool: FIRST_SET, rating: 2050, seen: o.seen, exclude: o.exclude, rand: o.rand });
}
export const DEEP_THEME = 'deep';
export const DEEP_LABEL = 'See it to the end';
export const DEEP_BLURB = 'One move wins, and for three moves or more there is one right move at every turn. You are not ahead in material before your third move, so the first move makes sense only if you have seen the last. Calculate the whole line, then play it.';
/** Positions for the deep calculation drill, the ones not yet seen first. */
export function pickDeep(o: { n: number; seen?: Seen; exclude?: Set<string>; rand?: () => number }): Puzzle[] {
  return pickPuzzles({ n: o.n, pool: DEEP_SET, rating: 2100, seen: o.seen, exclude: o.exclude, rand: o.rand });
}

// ---- preventing plans (stage 6, module 2) ----
/**
 * Positions found by scripts/add-prevent-practice.ts in new games the engine played against itself. In each, the
 * opponent has one quiet move that would improve his game by a pawn or more if it were his turn, and the mover has one
 * quiet move, clearly the engine's first choice, after which that move is no longer possible or no longer good.
 */
export const PREVENT_SET: Puzzle[] = (prevent as unknown as { note: string; items: Puzzle[] }).items;
export const PREVENT_THEME = 'prevent-plan';
export const PREVENT_LABEL = 'Stop his plan';
export const PREVENT_BLURB = 'If it were the opponent’s move, he would play one quiet move that improves his game by a pawn or more. You have one quiet move that takes the point out of it. Find his move first, then yours.';
/** Positions for the "stop his plan" drill, the ones not yet seen first. */
export function pickPrevent(o: { n: number; seen?: Seen; exclude?: Set<string>; rand?: () => number }): Puzzle[] {
  return pickPuzzles({ n: o.n, pool: PREVENT_SET, rating: 2050, seen: o.seen, exclude: o.exclude, rand: o.rand });
}

// ---- analysis and preparation (stage 6, module 3) ----
/**
 * "Find the turning move" (scripts/add-turning-practice.ts): five consecutive moves by one side, with the replies, from a
 * game the engine played against itself. One of the five costs 1.2 pawns or more against the engine's first choice at
 * depth 16, each of the other four 0.5 or less, and each reply costs the opponent 0.6 or less.
 */
export interface TurnStretch {
  id: string; /** the position before the first of the five moves */ fen: string; /** ten half-moves: the side's five moves, each followed by the reply */ moves: string[];
  /** which of the five is the costly one, from 0 */ turn: number; /** what each of the five costs, in centipawns */ losses: number[];
  /** the side's score before each of its five moves and after the last reply */ counts: number[]; best: string; bestLine: string[]; rating: number; source: 'generated';
}
export const TURN_SET: TurnStretch[] = (turning as unknown as { note: string; items: TurnStretch[] }).items;
export const TURN_THEME = 'turning-point';
export const TURN_LABEL = 'Find the turning move';
export const TURN_BLURB = 'Five moves by one side from a game the engine played against itself. One of them cost more than a pawn and the others cost little. Step through them and say which one it was. The answer shows the engine’s count before every move and the move it preferred; the reason is yours to find.';
/** Stretches for the "find the turning move" drill: unseen first, and the place of the costly move spread as evenly as the set allows. */
export function pickTurn(o: { n: number; seen?: Seen; exclude?: Set<string>; rand?: () => number }): TurnStretch[] {
  const rand = o.rand ?? Math.random;
  const by = [0, 1, 2, 3, 4].map((k) => fresh(TURN_SET.filter((p) => p.turn === k && !o.exclude?.has(p.id)), o.seen, rand));
  const out: TurnStretch[] = [];
  for (let i = 0; out.length < o.n && by.some((xs) => i < xs.length); i++) for (const xs of shuffled(by, rand)) if (i < xs.length && out.length < o.n) out.push(xs[i]);
  return shuffled(out, rand);
}
/**
 * "Which opening is this now?" (scripts/add-transposition-practice.ts): a move order that passes through a position the
 * opening list files under one opening and ends in a position it files under another. No engine is involved.
 */
export interface TransposeQuestion {
  id: string; /** the move order of the question, in SAN */ order: string[]; /** after this many half-moves the list still gave the earlier name */ earlyPlies: number; early: string;
  /** the list's name for the final position, its code and its own move order */ name: string; eco: string; list: string[]; /** four opening families, one of them `answer` */ options: string[]; answer: string; rating: number; source: 'generated';
}
export const TRANSPOSE_SET: TransposeQuestion[] = (transposition as unknown as { note: string; items: TransposeQuestion[] }).items;
export const TRANSPOSE_THEME = 'transposition';
export const TRANSPOSE_LABEL = 'Which opening is this now?';
export const TRANSPOSE_BLURB = 'A game starts as one opening and, a few moves later, the position on the board belongs to another. Name the opening the position is filed under. The names come from a public list of openings, and no engine is involved.';
/** Questions for the transposition drill: unseen first, and no two with the same answer while other answers are left. */
export function pickTranspose(o: { n: number; seen?: Seen; exclude?: Set<string>; rand?: () => number }): TransposeQuestion[] {
  const rand = o.rand ?? Math.random;
  const pool = fresh(TRANSPOSE_SET.filter((p) => !o.exclude?.has(p.id)), o.seen, rand);
  const out: TransposeQuestion[] = []; const used = new Set<string>();
  for (const q of pool) { if (out.length >= o.n) break; if (!used.has(q.answer)) { out.push(q); used.add(q.answer); } }
  for (const q of pool) { if (out.length >= o.n) break; if (!out.includes(q)) out.push(q); }
  return out;
}
/**
 * "The move that keeps you in the game" (scripts/add-resist-practice.ts): the mover is worse and will stay worse, and one
 * move that neither takes nor checks is 1.5 pawns or more better than every other, at depths 16 and 18.
 */
export const RESIST_SET: Puzzle[] = (resist as unknown as { note: string; items: Puzzle[] }).items;
export const RESIST_THEME = 'worse-resist';
export const RESIST_LABEL = 'Worse: the move that keeps you in the game';
export const RESIST_BLURB = 'You stand worse and nothing is to be won. One quiet move keeps the position playable, and every other move costs a pawn and a half or more. One position in four asks a different question: an equal exchange is on offer, and you decide whether to take it.';
export function pickResist(o: { n: number; seen?: Seen; exclude?: Set<string>; rand?: () => number }): Puzzle[] {
  return pickPuzzles({ n: o.n, pool: RESIST_SET, rating: 2000, seen: o.seen, exclude: o.exclude, rand: o.rand });
}
/**
 * "Worse: exchange or keep?" (scripts/add-inferior-practice.ts): no more than eight pieces are left, the mover is between
 * 0.7 and 4.0 pawns worse, one equal exchange is on offer, and the two choices differ by 0.7 of a pawn or more at depth 16.
 */
export const WORSE_TRADES: TradePosition[] = (inferior as unknown as { note: string; items: TradePosition[] }).items;
/** "Worse: exchange or keep?" decisions, the two answers in equal numbers as far as the set allows (keeping is right in most of it). */
export function pickWorseTrades(o: { n: number; seen?: Seen; exclude?: Set<string>; rand?: () => number }): TradePosition[] {
  const rand = o.rand ?? Math.random;
  const pool = WORSE_TRADES.filter((t) => !o.exclude?.has(t.id));
  return balanced(pool.filter((t) => t.verdict === 'trade'), pool.filter((t) => t.verdict === 'keep'), o.n, o.seen, rand);
}

// ---- evaluation at the margin (2200-2400+, first module) ----
/**
 * The two drills of "Evaluation at the margin" (scripts/add-margin-practice.ts). In both, the engine's first choice is the
 * same at depths 16 and 18 and neither takes nor checks. `small-edge`: no queens, a rook or two minor pieces at least on each side, material level in the position and at
 * the end of the engine's line, the mover 0.3 to 1.5 pawns better after the move, every other move 0.4 or more worse and
 * leaving 0.5 or less. `kept-comp`: the mover a pawn or more behind for six half-moves and behind by at least as much at the end of the
 * engine's line, each side with pieces worth ten points or more besides pawns, between 0.3 worse and 1.5 better after the move, every other move 0.6 or more worse.
 */
const MARGIN_SET: Puzzle[] = (margin as unknown as { note: string; items: Puzzle[] }).items;
export const EDGE_THEME = 'small-edge';
export const COMP_KEPT_THEME = 'kept-comp';
export const EDGE_SET: Puzzle[] = MARGIN_SET.filter((p) => p.themes[0] === EDGE_THEME);
export const COMP_KEPT_SET: Puzzle[] = MARGIN_SET.filter((p) => p.themes[0] === COMP_KEPT_THEME);
export const EDGE_LABEL = 'A small edge: the one move that keeps it';
export const EDGE_BLURB = 'No queens, level material, and you are a little better: between a third of a pawn and a pawn and a half on the engine’s count. One quiet move keeps that. Every other move gives up 0.4 of a pawn or more.';
export const COMP_KEPT_LABEL = 'Material down: keep the compensation';
export const COMP_KEPT_BLURB = 'You are a pawn or more behind and have been for several moves, and the engine does not count you worse for it by more than a third of a pawn. One quiet move keeps it so, and the material does not come back in the line that follows.';
export function pickEdge(o: { n: number; seen?: Seen; exclude?: Set<string>; rand?: () => number }): Puzzle[] {
  return pickPuzzles({ n: o.n, pool: EDGE_SET, rating: 2300, seen: o.seen, exclude: o.exclude, rand: o.rand });
}
export function pickCompKept(o: { n: number; seen?: Seen; exclude?: Set<string>; rand?: () => number }): Puzzle[] {
  return pickPuzzles({ n: o.n, pool: COMP_KEPT_SET, rating: 2300, seen: o.seen, exclude: o.exclude, rand: o.rand });
}

// ---- working with the engine (2200-2400+, second module) ----
/**
 * The drill of "Working with the engine" (scripts/add-short-practice.ts). A search to depth 8 has one first choice;
 * searches to depths 18 and 20 have another, a pawn or more ahead of their second choice; the short search's move,
 * searched after it is played, is a pawn and a half or more worse. Every search started with an empty memory.
 */
export const SHORT_SET: Puzzle[] = (short as unknown as { note: string; items: Puzzle[] }).items;
export const SHORT_THEME = 'short-search';
export const SHORT_LABEL = 'What the short search missed';
export const SHORT_BLURB = 'A search to depth 8 plays one move here, and you are told which. Searches to depths 18 and 20 play another, and the short search’s move turns out a pawn and a half or more worse. Find the move the long search plays, and find what is wrong with the other one.';
export function pickShort(o: { n: number; seen?: Seen; exclude?: Set<string>; rand?: () => number }): Puzzle[] {
  return pickPuzzles({ n: o.n, pool: SHORT_SET, rating: 2300, seen: o.seen, exclude: o.exclude, rand: o.rand });
}

// ---- coaching yourself: the yes-or-no questions of earlier stages, mixed ----
/**
 * Not a new set of positions. Eight earlier drills each ask a question with two answers and store the answer for every
 * position; this drill takes positions from all eight, so that the count of which way a learner's wrong answers fall
 * (src/learning/leanings.ts) fills evenly. The questions and their stored answers are those of the original drills.
 */
export const LEAN_THEME = 'lean-check';
export const LEAN_LABEL = 'Yes or no: eight kinds of decision';
export const LEAN_BLURB = 'Play the sacrifice or not, take the piece or leave it, exchange or keep, break now or prepare. Two positions of each of eight questions from earlier stages, mixed. Every answer goes into the count of which way your wrong answers fall.';

// ---- preparation and technique: where the clock goes ----
/**
 * The positions of the fourth-stage drill "one move, or several?" (the `crit` set), used differently: the learner plays a
 * move with a clock running and is told afterwards which kind of position it was and how long the move took. In a routine
 * position every move within 0.3 of a pawn of the engine's first choice counts as right. The two times are rules of thumb
 * for a slow game, not measurements: at most CLOCK_BUDGET.routine seconds on a routine position, and at least
 * CLOCK_BUDGET.critical seconds on one where a single move is clearly best.
 */
export const CLOCK_THEME = 'clock';
export const CLOCK_LABEL = 'Where the clock goes';
export const CLOCK_BLURB = 'Play a move with a clock running. Half the positions are routine, with several moves of the same value, and in half one quiet move is clearly best. You are not told which. Afterwards you see what kind it was and how long you took.';
export const CLOCK_BUDGET = { routine: 30, critical: 20 };
export const CLOCK: Puzzle[] = CRIT.map((c): Puzzle => ({
  id: `ck-${c.id}`, fen: c.fen, solution: [c.best], themes: [CLOCK_THEME], rating: 1850, plies: 1, source: 'generated', kind: 'clock',
  flat: !c.one, line: c.line, score: c.score,
  ...(c.one ? { alt: c.second, altLine: c.secondLine, gap: c.gap } : { okMoves: (c.good ?? []).map((g) => g.move), spread: (c.good ?? []).length ? c.score - Math.min(...(c.good ?? []).map((g) => g.score)) : 0 }),
}));
/** Positions for the clock drill, routine and critical in turn. */
export function pickClock(o: { n: number; seen?: Seen; exclude?: Set<string>; rand?: () => number }): Puzzle[] {
  const rand = o.rand ?? Math.random;
  const pool = CLOCK.filter((p) => !o.exclude?.has(p.id));
  return balanced(pool.filter((p) => p.flat), pool.filter((p) => !p.flat), o.n, o.seen, rand);
}

export const STRUCTURE_NAME: Record<StructureId, string> = { iqp: 'isolated queen’s pawn', hanging: 'hanging pawns', majority: 'pawn majority', carlsbad: 'Carlsbad structure', 'colour-complex': 'weak colour complex' };
export const THEME_LABEL: Record<string, string> = {
  ...ADV_LABEL, ...PSAC_LABEL, ...PRAC_LABEL, ...MASTER_LABEL, ...EXPERT_LABEL, master: 'The master’s move', hold: 'Keep the advantage', unbalanced: 'Unlike material', 'pawn-sac': 'Pawn sacrifice', 'exchange-sac': 'Exchange sacrifice', ...CALC_LABEL, ...STRATEGY_LABEL, ...EVAL_LABEL, ...FORM_LABEL, 'keep-initiative': 'Keep the initiative', ...ATTACK_LABEL, ...Object.fromEntries(DEFENCE_METHODS.map((m) => [`defend-${m}`, METHOD_NAME[m]])), ...DEFEND_LABEL,
  ...MOTIF_LABEL, ...ADVANCED_MOTIF_LABEL, ...POSITIONAL_LABEL, 'opening-principles': 'Opening principles', quiet: 'No tactic: find a sound move', [BLUNDER_CHECK_THEME]: 'Is this move safe?',
  [CLOCK_THEME]: CLOCK_LABEL, [LEAN_THEME]: LEAN_LABEL, [DEEP_THEME]: DEEP_LABEL, [FIRST_THEME]: FIRST_LABEL, [PREVENT_THEME]: PREVENT_LABEL, [TURN_THEME]: TURN_LABEL, [TRANSPOSE_THEME]: TRANSPOSE_LABEL, [RESIST_THEME]: RESIST_LABEL, [EDGE_THEME]: EDGE_LABEL, [SHORT_THEME]: SHORT_LABEL, [COMP_KEPT_THEME]: COMP_KEPT_LABEL, [DETECT_THEME]: 'Tactic or no tactic?', [TRADE_THEME]: 'Trade or keep?', [TRADE_UNEVEN_THEME]: 'Trade or keep, when material is uneven', [PAWN_MOVE_THEME]: 'Is this pawn move safe?',
};
/** not a set of positions: "play the study line of this opening from memory", which lives in the Opening Academy */
export const OPENING_LINE_PREFIX = 'opening-line:';
export const openingOfTheme = (t: string) => (t.startsWith(OPENING_LINE_PREFIX) ? OPENINGS.find((o) => o.id === t.slice(OPENING_LINE_PREFIX.length)) : undefined);
export const themeLabel = (t: string) => THEME_LABEL[t] ?? (openingOfTheme(t) ? `${openingOfTheme(t)!.name}: play the line` : endgameOfTheme(t) ? `${endgameOfTheme(t)!.title}: play it out` : t.replace(/-/g, ' '));

/** the theme a puzzle is "about": the most specific label the detector found */
const SPECIFICITY = ['smothered-mate', 'greek-gift', 'interference', 'zwischenzug', 'decoy', 'clearance', 'exchange-sacrifice', 'back-rank-mate', 'double-check', 'discovered-check', 'discovered-attack', 'knight-fork', 'fork', 'skewer', 'pin', 'remove-defender', 'deflection', 'trapped-piece', 'promotion', 'mate-in-2', 'mate-in-1', 'mate', 'hanging-piece', 'material', ...POSITIONAL_THEMES];
export function mainTheme(p: Puzzle): string { return SPECIFICITY.find((t) => p.themes.includes(t)) ?? p.themes[0] ?? 'material'; }
export const conceptOf = (p: Puzzle): string => THEME_CONCEPT[mainTheme(p)] ?? 'awareness.hanging';

export const THEME_COUNTS: Record<string, number> = (() => { const c: Record<string, number> = {}; for (const p of [...PUZZLES, ...POSITIONAL]) for (const t of p.themes) c[t] = (c[t] ?? 0) + 1; return c; })();
export const DRILL_THEMES = ['hanging-piece', 'fork', 'knight-fork', 'pin', 'skewer', 'discovered-attack', 'back-rank-mate', 'remove-defender', 'deflection', 'mate-in-1', 'mate-in-2'].filter((t) => (THEME_COUNTS[t] ?? 0) >= 4);
/** second-stage themes, shown in the practice arena once the bank has enough positions for a real set */
export const ADVANCED_DRILL_THEMES: string[] = ADVANCED_MOTIFS.filter((t) => (THEME_COUNTS[t] ?? 0) >= 8);
/** positional themes with enough positions for a real set */
export const POSITIONAL_DRILL_THEMES: string[] = POSITIONAL_THEMES.filter((t) => (THEME_COUNTS[t] ?? 0) >= 8);

export interface PickOptions { themes?: string[]; n: number; rating?: number; seen?: Record<string, { seen: number; ok: number; last: number }>; exclude?: Set<string>; needPre?: boolean; minMoves?: number; /** choose from this set instead of the tactical pool */ pool?: Puzzle[]; filter?: (p: Puzzle) => boolean; rand?: () => number }
/** Choose puzzles: matching themes, near the target rating, unseen first, then least recently seen. */
export function pickPuzzles(o: PickOptions): Puzzle[] {
  const rand = o.rand ?? Math.random;
  // positional positions join the pool only when one of their themes is asked for by name
  const positional = !!o.themes?.some((t) => POSITIONAL_THEMES.includes(t));
  let pool = (o.pool ?? (positional ? [...POSITIONAL, ...PUZZLES] : PUZZLES)).filter((p) => !o.exclude?.has(p.id));
  if (o.filter) pool = pool.filter(o.filter);
  if (o.themes?.length) pool = pool.filter((p) => p.themes.some((t) => o.themes!.includes(t)));
  if (o.needPre) pool = pool.filter((p) => !!p.pre);
  if (o.minMoves) pool = pool.filter((p) => p.solution.length >= o.minMoves!);
  const target = o.rating ?? 1100;
  const scored = pool.map((p) => {
    const s = o.seen?.[p.id];
    const seenPenalty = s ? 1000 + Math.max(0, 30 - (Date.now() - s.last) / 86400000) * 30 + (s.ok ? 300 : 0) : 0;
    return { p, k: Math.abs(p.rating - target) * 0.6 + seenPenalty + rand() * 260 };
  }).sort((a, b) => a.k - b.k);
  return scored.slice(0, o.n).map((x) => x.p);
}
/** opening: true for the first dozen moves only, 'late' for positions after them, false for any */
export function pickQuiet(n: number, opening: boolean | 'late' = false, exclude?: Set<string>, rand: () => number = Math.random): QuietPosition[] {
  const pool = (opening === 'late' ? LATE_QUIET : opening ? OPENING_QUIET : QUIET).filter((q) => !exclude?.has(q.id));
  return [...pool].map((q) => ({ q, k: rand() })).sort((a, b) => a.k - b.k).slice(0, n).map((x) => x.q);
}
const shuffled = <T,>(xs: T[], rand: () => number) => xs.map((x) => ({ x, k: rand() })).sort((a, b) => a.k - b.k).map((x) => x.x);
type Seen = Record<string, { seen: number; ok: number; last: number }>;
/** two kinds in turn, unseen first, so that neither answer is the safe guess */
function balanced<T extends { id: string }>(a: T[], b: T[], n: number, seen: Seen | undefined, rand: () => number): T[] {
  const order = (xs: T[]) => { const s = shuffled(xs, rand); return [...s.filter((x) => !seen?.[x.id]), ...s.filter((x) => seen?.[x.id])]; };
  const A = order(a), B = order(b); const out: T[] = [];
  for (let i = 0; out.length < n && (i < A.length || i < B.length); i++) { if (i < A.length) out.push(A[i]); if (i < B.length && out.length < n) out.push(B[i]); }
  return shuffled(out, rand);
}
/** how far ahead (positive) or behind the mover is in a trade position before it counts as uneven */
export const UNEVEN_MATERIAL = 2;
export interface PickTradeOptions { n: number; uneven?: boolean; seen?: Seen; exclude?: Set<string>; rand?: () => number }
/** "Trade or keep?" positions, half of them with each answer as far as the bank allows. */
export function pickTrades(o: PickTradeOptions): TradePosition[] {
  const rand = o.rand ?? Math.random;
  const pool = TRADES.filter((t) => !o.exclude?.has(t.id) && (!o.uneven || Math.abs(t.diff) >= UNEVEN_MATERIAL));
  return balanced(pool.filter((t) => t.verdict === 'trade'), pool.filter((t) => t.verdict === 'keep'), o.n, o.seen, rand);
}
/** "Is this pawn move safe?" positions, half safe and half not. */
export function pickPawnMoves(o: { n: number; seen?: Seen; exclude?: Set<string>; rand?: () => number }): PawnMovePosition[] {
  const rand = o.rand ?? Math.random;
  const pool = PAWN_MOVES.filter((t) => !o.exclude?.has(t.id));
  return balanced(pool.filter((t) => t.safe), pool.filter((t) => !t.safe), o.n, o.seen, rand);
}
export const puzzleById = (id: string) => PUZZLES.find((p) => p.id === id) ?? POSITIONAL.find((p) => p.id === id) ?? DEFENCE.find((p) => p.id === id) ?? MASTER.find((p) => p.id === id) ?? EXPERT.find((p) => p.id === id) ?? DEFEND.find((p) => p.id === id) ?? CLOCK.find((p) => p.id === id) ?? DEEP_SET.find((p) => p.id === id) ?? RESIST_SET.find((p) => p.id === id) ?? MARGIN_SET.find((p) => p.id === id) ?? SHORT_SET.find((p) => p.id === id) ?? FIRST_SET.find((p) => p.id === id) ?? PREVENT_SET.find((p) => p.id === id);

// ---- calculation drills (stage 3) ----
const shapes = new Map<string, PuzzleShape>();
/** the stored shape of a position, or one worked out now for a position that has none (an imported set) */
export function shapeOf(p: Puzzle): PuzzleShape {
  if (p.shape) return p.shape;
  let s = shapes.get(p.id);
  if (!s) { s = computeShape(p); shapes.set(p.id, s); }
  return s;
}
/** the answer buckets of "count the end of the line", by points won */
export const GAIN_BUCKETS = [
  { id: 'mate', label: 'Checkmate', min: Infinity, max: Infinity },
  { id: 'small', label: '1 or 2 points: a pawn or two, or a rook for a minor piece', min: 1, max: 2 },
  { id: 'piece', label: '3 or 4 points: a knight or a bishop, perhaps with a pawn', min: 3, max: 4 },
  { id: 'rook', label: '5 to 7 points: a rook, or a piece and some pawns', min: 5, max: 7 },
  { id: 'queen', label: '8 points or more: a queen, or a new queen', min: 8, max: 99 },
] as const;
export const gainBucket = (g: number | 'mate'): (typeof GAIN_BUCKETS)[number]['id'] => (g === 'mate' ? 'mate' : GAIN_BUCKETS.find((b) => g >= b.min && g <= b.max)?.id ?? 'queen');

const CALC_FILTER: Record<CalcTheme, (p: Puzzle) => boolean> = {
  candidates: () => true,
  'calc-deep': (p) => p.solution.length >= 5,
  'forcing-line': (p) => p.solution.length >= 3 && !!shapeOf(p).f,
  evaluate: (p) => p.solution.length >= 3 && shapeOf(p).g !== undefined,
  'poisoned-capture': (p) => !!shapeOf(p).c || (!!p.pre && !!shapeOf(p).pc),
  visualise: (p) => p.solution.length >= 5,
  defence: () => true,
  'blunder-deep': (p) => !!p.pre && p.solution.length >= 3,
};
const calcPools = new Map<CalcTheme, Puzzle[]>();
/** every position a calculation drill can draw on */
export function calcPool(theme: CalcTheme): Puzzle[] {
  let pool = calcPools.get(theme);
  if (!pool) { pool = (theme === 'defence' ? DEFENCE : PUZZLES).filter(CALC_FILTER[theme]); calcPools.set(theme, pool); }
  return pool;
}
/** how each chosen position is to be asked */
export interface CalcPick { puzzle: Puzzle; ask: 'solve' | 'evaluate' | 'capture' | 'visualise' | 'blunder'; /** capture only: is the capture sound? */ safe?: boolean }
export interface PickCalcOptions { n: number; rating?: number; seen?: Seen; exclude?: Set<string>; rand?: () => number }
/** Choose the positions of one calculation drill. Two-sided drills come out half and half, in random order. */
export function pickCalc(theme: CalcTheme, o: PickCalcOptions): CalcPick[] {
  const rand = o.rand ?? Math.random;
  const base = { rating: o.rating, seen: o.seen, exclude: o.exclude, rand, pool: calcPool(theme) };
  const half = (a: (p: Puzzle) => boolean, b: (p: Puzzle) => boolean): [Puzzle[], Puzzle[]] => {
    const A = pickPuzzles({ ...base, n: Math.ceil(o.n / 2), filter: a });
    const used = new Set([...(o.exclude ?? []), ...A.map((p) => p.id)]);
    const B = pickPuzzles({ ...base, exclude: used, n: o.n - A.length, filter: b });
    // if one side of the bank runs short, the other fills the set
    const more = A.length + B.length < o.n ? pickPuzzles({ ...base, exclude: new Set([...used, ...B.map((p) => p.id)]), n: o.n - A.length - B.length, filter: a }) : [];
    return [[...A, ...more], B];
  };
  if (theme === 'candidates') {
    const [quiet, forcing] = half((p) => !!shapeOf(p).q, (p) => !shapeOf(p).q);
    return shuffled([...quiet, ...forcing], rand).map((puzzle) => ({ puzzle, ask: 'solve' }));
  }
  if (theme === 'poisoned-capture') {
    // a position with both shapes is asked from the side of the capture that loses, which is the rarer kind
    const [bad, good] = half((p) => !!p.pre && !!shapeOf(p).pc, (p) => !!shapeOf(p).c);
    return shuffled([...bad.map((puzzle): CalcPick => ({ puzzle, ask: 'capture', safe: false })), ...good.map((puzzle): CalcPick => ({ puzzle, ask: 'capture', safe: true }))], rand);
  }
  const ask: CalcPick['ask'] = theme === 'evaluate' ? 'evaluate' : theme === 'visualise' ? 'visualise' : theme === 'blunder-deep' ? 'blunder' : 'solve';
  return pickPuzzles({ ...base, n: o.n, rating: theme === 'visualise' && o.rating ? o.rating + 150 : o.rating }).map((puzzle) => ({ puzzle, ask }));
}

// ---- strategy drills (stage 3, middlegame strategy) ----
/** every judged position a strategy drill can draw on */
export function judgePool(theme: StrategyTheme): JudgePosition[] {
  const st = STRATEGY_STRUCTURES[theme];
  return st.length ? JUDGE.filter((p) => p.st?.some((x) => st.includes(x))) : JUDGE;
}
export const breakPool = (theme: StrategyTheme): BreakPosition[] => BREAKS.filter((b) => STRATEGY_STRUCTURES[theme].includes(b.st));
export const strategyPoolSize = (theme: StrategyTheme) => judgePool(theme).length + breakPool(theme).length;
/** unseen first, in random order within each group */
const fresh = <T extends { id: string }>(xs: T[], seen: Seen | undefined, rand: () => number): T[] => { const s = shuffled(xs, rand); return [...s.filter((x) => !seen?.[x.id]), ...s.filter((x) => seen?.[x.id])]; };
export interface PickJudgeOptions { n: number; theme?: StrategyTheme; /** choose from this set instead of the theme's */ pool?: JudgePosition[]; seen?: Seen; exclude?: Set<string>; rand?: () => number }
/** "Who stands better?" positions with the three answers in equal numbers as far as the pool allows. */
export function pickJudge(o: PickJudgeOptions): JudgePosition[] {
  const rand = o.rand ?? Math.random;
  const pool = (o.pool ?? judgePool(o.theme ?? 'judge')).filter((p) => !o.exclude?.has(p.id));
  const by = (['white', 'level', 'black'] as const).map((v) => fresh(pool.filter((p) => p.verdict === v), o.seen, rand));
  const out: JudgePosition[] = [];
  // start with a different answer each time, so that a short set does not always lean the same way
  const first = Math.floor(rand() * 3);
  for (let i = 0; out.length < o.n && by.some((b) => i < b.length); i++) for (let k = 0; k < 3 && out.length < o.n; k++) { const b = by[(first + k) % 3]; if (i < b.length) out.push(b[i]); }
  return shuffled(out, rand);
}
/** "Break now, or prepare?" positions, half with each answer. */
export function pickBreaks(o: { n: number; theme: StrategyTheme; seen?: Seen; exclude?: Set<string>; rand?: () => number }): BreakPosition[] {
  const rand = o.rand ?? Math.random;
  const pool = breakPool(o.theme).filter((b) => !o.exclude?.has(b.id));
  return balanced(pool.filter((b) => b.now), pool.filter((b) => !b.now), o.n, o.seen, rand);
}
export type StrategyPick = { ask: 'judge'; judge: JudgePosition } | { ask: 'break'; brk: BreakPosition };
/** One strategy drill: all judgements for "judge"; for a structure, half judgements and half break decisions as far as the bank allows. */
export function pickStrategy(theme: StrategyTheme, o: { n: number; seen?: Seen; exclude?: Set<string>; rand?: () => number }): StrategyPick[] {
  const rand = o.rand ?? Math.random;
  const breaks = theme === 'judge' ? [] : pickBreaks({ ...o, theme, n: Math.floor(o.n / 2), rand });
  const judged = pickJudge({ ...o, theme, n: o.n - breaks.length, rand });
  const more = theme !== 'judge' && judged.length + breaks.length < o.n ? pickBreaks({ ...o, theme, n: o.n - judged.length - breaks.length, exclude: new Set([...(o.exclude ?? []), ...breaks.map((b) => b.id)]), rand }) : [];
  return shuffled([...judged.map((judge): StrategyPick => ({ ask: 'judge', judge })), ...[...breaks, ...more].map((brk): StrategyPick => ({ ask: 'break', brk }))], rand);
}

// ---- evaluation drills: picking ----
/** judged positions in which the two sides have different pieces for the same points */
export const JUDGE_PIECES: JudgePosition[] = JUDGE.filter((p) => unlikePieces(p.fen));
export const evalPoolSize = (theme: EvalTheme) => (theme === 'judge-pieces' ? JUDGE_PIECES.length : theme === 'keep-advantage' ? MOMENTUM.length : theme === 'compensation' ? COMPS.length : POSITIONAL.length);
/** "Is there enough for the material?" positions, half of each answer as far as the bank allows. */
export function pickComps(o: { n: number; seen?: Seen; exclude?: Set<string>; rand?: () => number }): CompPosition[] {
  const rand = o.rand ?? Math.random;
  const pool = COMPS.filter((p) => !o.exclude?.has(p.id));
  const by = (['enough', 'short'] as const).map((v) => fresh(pool.filter((p) => p.verdict === v), o.seen, rand));
  const out: CompPosition[] = [];
  const first = Math.floor(rand() * 2);
  for (let i = 0; out.length < o.n && by.some((b) => i < b.length); i++) for (let k = 0; k < 2 && out.length < o.n; k++) { const b = by[(first + k) % 2]; if (i < b.length) out.push(b[i]); }
  return shuffled(out, rand);
}
/** "One move keeps it" positions, unseen first. */
export function pickMomentum(o: { n: number; seen?: Seen; exclude?: Set<string>; rand?: () => number }): Puzzle[] {
  const rand = o.rand ?? Math.random;
  return fresh(MOMENTUM.filter((p) => !o.exclude?.has(p.id)), o.seen, rand).slice(0, o.n);
}

// ---- formation drills: picking ----
export const planPool = (fm: FormationId): Puzzle[] => PLANS.filter((p) => p.fm === fm);
export const formPoolSize = (t: FormTheme) => (t === CENTRE_THEME ? CENTRES.length : t === BREAK_TIMING_THEME ? BREAKS.length + FBREAKS.length : planPool(formationOfTheme(t)!).length);
/** plan moves of one formation, unseen first */
export function pickPlans(fm: FormationId, o: { n: number; seen?: Seen; exclude?: Set<string>; rand?: () => number }): Puzzle[] {
  const rand = o.rand ?? Math.random;
  return fresh(planPool(fm).filter((p) => !o.exclude?.has(p.id)), o.seen, rand).slice(0, o.n);
}
/** centre positions with the three answers in equal numbers as far as the pool allows */
export function pickCentres(o: { n: number; seen?: Seen; exclude?: Set<string>; rand?: () => number }): CentrePosition[] {
  const rand = o.rand ?? Math.random;
  const pool = CENTRES.filter((p) => !o.exclude?.has(p.id));
  const by = (['closed', 'open', 'semi-open'] as const).map((v) => fresh(pool.filter((p) => p.type === v), o.seen, rand));
  const out: CentrePosition[] = [];
  const first = Math.floor(rand() * 3);
  for (let i = 0; out.length < o.n && by.some((b) => i < b.length); i++) for (let k = 0; k < 3 && out.length < o.n; k++) { const b = by[(first + k) % 3]; if (i < b.length) out.push(b[i]); }
  return shuffled(out, rand);
}
export type TimingPick = { old: BreakPosition } | { form: FormBreakPosition };
/** break decisions from every structure, half with each answer */
export function pickTiming(o: { n: number; seen?: Seen; exclude?: Set<string>; rand?: () => number }): TimingPick[] {
  const rand = o.rand ?? Math.random;
  const pool = [...BREAKS, ...FBREAKS].filter((b) => !o.exclude?.has(b.id));
  const isForm = (b: BreakPosition | FormBreakPosition): b is FormBreakPosition => 'fm' in b;
  return balanced(pool.filter((b) => b.now), pool.filter((b) => !b.now), o.n, o.seen, rand).map((b): TimingPick => (isForm(b) ? { form: b } : { old: b }));
}

// ---- defence drills: picking ----
/** every position a defence drill can draw on */
export const defendPool = (theme: DefendDrill): Puzzle[] => (theme === TAKE_THEME ? [] : DEFEND.filter((p) => !!p.method && DEFEND_METHODS[theme].includes(p.method)));
export const defendPoolSize = (theme: DefendDrill) => (theme === TAKE_THEME ? TAKES.length : defendPool(theme).length);
/** "Take it, or leave it?" positions, half of each answer. */
export function pickTakes(o: { n: number; seen?: Seen; exclude?: Set<string>; rand?: () => number }): TakePosition[] {
  const rand = o.rand ?? Math.random;
  const pool = TAKES.filter((t) => !o.exclude?.has(t.id));
  return balanced(pool.filter((t) => t.verdict === 'take'), pool.filter((t) => t.verdict === 'decline'), o.n, o.seen, rand);
}
/** Defending positions of one method, or of every method in equal shares for the mixed drill and the escape drill. */
export function pickDefend(theme: DefendDrill, o: { n: number; rating?: number; seen?: Seen; exclude?: Set<string>; rand?: () => number }): Puzzle[] {
  const rand = o.rand ?? Math.random;
  if (theme === TAKE_THEME) return [];
  const methods = DEFEND_METHODS[theme];
  if (methods.length === 1) return pickPuzzles({ pool: defendPool(theme), n: o.n, rating: o.rating, seen: o.seen, exclude: o.exclude, rand });
  // one of each method in turn, so that the commonest method does not fill the set
  const by = methods.map((m) => pickPuzzles({ pool: DEFEND.filter((p) => p.method === m), n: o.n, rating: o.rating, seen: o.seen, exclude: o.exclude, rand }));
  const out: Puzzle[] = [];
  for (let i = 0; out.length < o.n && by.some((b) => i < b.length); i++) for (const b of shuffled(by, rand)) if (i < b.length && out.length < o.n) out.push(b[i]);
  return shuffled(out, rand);
}

// ---- attack drills (stage 3, attacking chess) ----
/** every position an attack drill can draw on */
export const attackPool = (theme: AttackDrill): Puzzle[] => (theme === SAC_THEME ? [] : theme === ATTACK_MIXED_THEME ? ATTACK : ATTACK.filter((p) => p.themes.includes(theme)));
export const attackPoolSize = (theme: AttackDrill) => (theme === SAC_THEME ? SACS.length : attackPool(theme).length);
/** "Does the sacrifice work?" positions, half sound and half not. */
export function pickSacs(o: { n: number; seen?: Seen; exclude?: Set<string>; rand?: () => number }): SacPosition[] {
  const rand = o.rand ?? Math.random;
  const pool = SACS.filter((t) => !o.exclude?.has(t.id));
  return balanced(pool.filter((t) => t.sound), pool.filter((t) => !t.sound), o.n, o.seen, rand);
}
/** Attacking positions of one kind, or of all kinds in equal shares for the mixed drill. */
export function pickAttack(theme: AttackDrill, o: { n: number; rating?: number; seen?: Seen; exclude?: Set<string>; rand?: () => number }): Puzzle[] {
  const rand = o.rand ?? Math.random;
  if (theme === SAC_THEME) return [];
  if (theme !== ATTACK_MIXED_THEME) return pickPuzzles({ pool: attackPool(theme), n: o.n, rating: o.rating, seen: o.seen, exclude: o.exclude, rand });
  // one of each kind in turn, so that the commonest kind does not fill the set
  const by = ATTACK_THEMES.map((t) => pickPuzzles({ pool: attackPool(t), n: o.n, rating: o.rating, seen: o.seen, exclude: o.exclude, rand }));
  const out: Puzzle[] = [];
  for (let i = 0; out.length < o.n && by.some((b) => i < b.length); i++) for (const b of shuffled(by, rand)) if (i < b.length && out.length < o.n) out.push(b[i]);
  return shuffled(out, rand);
}

// ---- advanced tactics drills: picking ----
/** "Does it work?" decisions, half sound and half not. */
export function pickTempts(o: { n: number; seen?: Seen; exclude?: Set<string>; rand?: () => number }): TemptPosition[] {
  const rand = o.rand ?? Math.random;
  const pool = TEMPTS.filter((t) => !o.exclude?.has(t.id));
  return balanced(pool.filter((t) => t.sound), pool.filter((t) => !t.sound), o.n, o.seen, rand);
}
/** Positions of one kind, or of every kind in equal shares for the mixed drill. */
export function pickAdv(theme: AdvDrill, o: { n: number; rating?: number; seen?: Seen; exclude?: Set<string>; rand?: () => number }): Puzzle[] {
  const rand = o.rand ?? Math.random;
  if (theme === TEMPT_THEME) return [];
  if (theme !== ADV_MIXED_THEME) return pickPuzzles({ pool: advPool(theme), n: o.n, rating: o.rating, seen: o.seen, exclude: o.exclude, rand });
  // one of each kind in turn, so that the commonest kind does not fill the set
  const by = ADV_KINDS.map((k) => pickPuzzles({ pool: ADV.filter((p) => advKind(p) === k), n: o.n, rating: o.rating, seen: o.seen, exclude: o.exclude, rand }));
  const out: Puzzle[] = [];
  for (let i = 0; out.length < o.n && by.some((b) => i < b.length); i++) for (const b of shuffled(by, rand)) if (i < b.length && out.length < o.n) out.push(b[i]);
  return shuffled(out, rand);
}

// ---- positional sacrifice drills: picking ----
/** "Sound or not?" decisions, half of them sound, pawns and exchanges mixed. */
export function pickPsacDecisions(o: { n: number; what?: 'pawn' | 'exchange'; seen?: Seen; exclude?: Set<string>; rand?: () => number }): PsacDecision[] {
  const rand = o.rand ?? Math.random;
  const pool = PSACQ.filter((t) => !o.exclude?.has(t.id) && (!o.what || t.what === o.what));
  return balanced(pool.filter((t) => t.sound), pool.filter((t) => !t.sound), o.n, o.seen, rand);
}
/** Compensation with the queens off, half "enough" and half "short". */
export function pickCompsQueenless(o: { n: number; seen?: Seen; exclude?: Set<string>; rand?: () => number }): CompPosition[] {
  const rand = o.rand ?? Math.random;
  const pool = COMPS_QUEENLESS.filter((p) => !o.exclude?.has(p.id));
  return balanced(pool.filter((p) => p.verdict === 'enough'), pool.filter((p) => p.verdict === 'short'), o.n, o.seen, rand);
}
/** Pieces with no safe move, unseen first. */
export function pickShut(o: { n: number; seen?: Seen; exclude?: Set<string>; rand?: () => number }): ShutPosition[] {
  const rand = o.rand ?? Math.random;
  return fresh(SHUT.filter((p) => !o.exclude?.has(p.id)), o.seen, rand).slice(0, o.n);
}

// ---- practical decision-making drills: picking ----
/** "One move, or several?", half of each. */
export function pickCrit(o: { n: number; seen?: Seen; exclude?: Set<string>; rand?: () => number }): CritPosition[] {
  const rand = o.rand ?? Math.random;
  const pool = CRIT.filter((p) => !o.exclude?.has(p.id));
  return balanced(pool.filter((p) => p.one), pool.filter((p) => !p.one), o.n, o.seen, rand);
}
/** "Take the pawn now, or keep building?", half of each. */
export function pickCash(o: { n: number; seen?: Seen; exclude?: Set<string>; rand?: () => number }): CashPosition[] {
  const rand = o.rand ?? Math.random;
  const pool = CASH.filter((p) => !o.exclude?.has(p.id));
  return balanced(pool.filter((p) => p.cash), pool.filter((p) => !p.cash), o.n, o.seen, rand);
}
/** "Which move asks more?": positions in which the mover is worse, or those in which he is not; unseen first. */
export function pickAsks(o: { n: number; worse: boolean; seen?: Seen; exclude?: Set<string>; rand?: () => number }): AsksPosition[] {
  const rand = o.rand ?? Math.random;
  return fresh((o.worse ? ASKS_WORSE : ASKS_REST).filter((p) => !o.exclude?.has(p.id)), o.seen, rand).slice(0, o.n);
}

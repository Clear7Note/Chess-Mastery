import { useMemo, useRef, useState } from 'react';
import { HubFinder } from './HubFinder';
import { Link, Navigate, Route, Routes, useNavigate, useSearchParams } from 'react-router-dom';
import { CONCEPT_BY_ID } from '../../content/concepts';
import { LESSONS, conceptName, lessonsForConcept } from '../../content/index';
import { DEFEND, DEFEND_BLURB, DEFEND_DRILLS, DEFEND_LABEL, DEFEND_MIXED_THEME, TAKES, TAKE_THEME, defendPoolSize, isDefendDrill, pickDefend, pickTakes, type DefendDrill, type TakePosition } from '../../content/practice';
import { ADVANCED_DRILL_THEMES, ATTACK, ATTACK_BLURB, ATTACK_DRILLS, ATTACK_LABEL, ATTACK_MIXED_THEME, SACS, SAC_THEME, attackPoolSize, isAttackDrill, pickAttack, pickSacs, type AttackDrill, type SacPosition, BLUNDER_CHECK_THEME, BREAKS, CALC_BLURB, CALC_LABEL, CALC_THEMES, DEFENCE, JUDGE, STRATEGY_BLURB, STRATEGY_LABEL, STRATEGY_STRUCTURES, STRATEGY_THEMES, isStrategyTheme, pickStrategy, strategyPoolSize, type BreakPosition, type JudgePosition, type StrategyTheme, DETECT_THEME, DRILL_THEMES, OPENING_QUIET, OPENING_LINE_PREFIX, openingOfTheme, PAWN_MOVES, PAWN_MOVE_THEME, POSITIONAL, POSITIONAL_DRILL_THEMES, PRACTICE_META, PUZZLES, QUIET, THEME_COUNTS, TRADES, TRADE_THEME, TRADE_UNEVEN_THEME, UNEVEN_MATERIAL, calcPool, conceptOf, isCalcTheme, mainTheme, pickCalc, pickPawnMoves, pickPuzzles, pickQuiet, pickTrades, themeLabel, type CalcTheme, type PawnMovePosition, type Puzzle, type QuietPosition, type TradePosition } from '../../content/practice';
import type { ReviewStep } from '../../content/schema';
import { LEVEL_LABEL, conceptMastery, type EvidenceSource } from '../../learning/mastery';
import { endgameOfTheme } from '../../content/endgames';
import { CONCEPT_THEMES, bankCovers, dueConcepts } from '../../learning/recommend';
import { conceptCategory } from '../../learning/selectors';
import { useLearner } from '../../learning/store';
import { useTimeLog } from '../../learning/useTimeLog';
import { Icon, PageHead, pct } from '../../ui/kit';
import { BlunderItem, CaptureItem, DetectItem, EvaluateItem, OpeningItem, PawnMoveItem, RecallItem, TradeItem, VisualiseItem } from './items';
import { PuzzlePlayer, type ItemResult } from './PuzzlePlayer';
import { BreakItem, JudgeItem } from './strategyItems';
import { SacItem } from './attackItems';
import { TakeItem } from './defenceItems';
import { TemptItem } from './advancedItems';
import { PsacItem, ShutItem } from './sacrificeItems';
import { AsksItem, CashItem, CritItem } from './practicalItems';
import { TransposeItem, TurnItem } from './analysisItems';
import { COMP_KEPT_BLURB, COMP_KEPT_LABEL, COMP_KEPT_SET, COMP_KEPT_THEME, EDGE_BLURB, EDGE_LABEL, EDGE_SET, EDGE_THEME, LEAN_BLURB, LEAN_LABEL, LEAN_THEME, SHORT_BLURB, SHORT_LABEL, SHORT_SET, SHORT_THEME, pickCompKept, pickEdge, pickShort } from '../../content/practice';
import { RESIST_BLURB, RESIST_LABEL, RESIST_SET, RESIST_THEME, TRANSPOSE_BLURB, TRANSPOSE_LABEL, TRANSPOSE_SET, TRANSPOSE_THEME, TURN_BLURB, TURN_LABEL, TURN_SET, TURN_THEME, WORSE_TRADES, pickResist, pickTranspose, pickTurn, pickWorseTrades, type TransposeQuestion, type TurnStretch } from '../../content/practice';
import { MASTER_BLURB, MASTER_DRILLS, MASTER_LABEL, isMasterDrill, masterGameCount, masterGamesText, masterPool, masterPoolSize, masterWhere, type MasterDrill } from '../../content/practice';
import { EXPERT, EXPERT_BLURB, EXPERT_DRILLS, EXPERT_LABEL, expertPoolSize, expertSides, isExpertDrill, pickExpert, type ExpertDrill } from '../../content/practice';
import { CLOCK, CLOCK_BLURB, CLOCK_BUDGET, CLOCK_LABEL, CLOCK_THEME, pickClock } from '../../content/practice';
import { uciLineToSan } from '../../chess/core';
import { DEEP_BLURB, DEEP_LABEL, DEEP_SET, DEEP_THEME, FIRST_BLURB, FIRST_LABEL, FIRST_SET, FIRST_THEME, pickDeep, pickFirst, pickPrevent, PREVENT_BLURB, PREVENT_LABEL, PREVENT_SET, PREVENT_THEME } from '../../content/practice';
import { ASKS, CASH, CRIT, HOLD, PRAC_BLURB, PRAC_DRILLS, PRAC_LABEL, UNBAL, isPracDrill, pickAsks, pickCash, pickCrit, pracPoolSize, type AsksPosition, type CashPosition, type CritPosition, type PracDrill } from '../../content/practice';
import { MOMENTUM_BEHIND, PSACQ, PSACS, PSAC_BLURB, PSAC_DRILLS, PSAC_LABEL, SHUT, isPsacDrill, pickCompsQueenless, pickPsacDecisions, pickShut, psacFindPool, psacPoolSize, type PsacDecision, type PsacDrill, type ShutPosition } from '../../content/practice';
import { ADV, ADV_BLURB, ADV_DRILLS, ADV_LABEL, ADV_MIXED_THEME, TEMPTS, TEMPT_THEME, advPoolSize, isAdvDrill, pickAdv, pickTempts, type AdvDrill, type TemptPosition } from '../../content/practice';
import { CompItem } from './evaluationItems';
import { COMPS, EVAL_BLURB, EVAL_LABEL, EVAL_THEMES, MOMENTUM, evalPoolSize, isEvalTheme, pickComps, pickJudge, pickMomentum, JUDGE_PIECES, type CompPosition, type EvalTheme } from '../../content/practice';
import { deficitText, unlikeText } from '../../chess/materialText';
import { CentreItem, FormBreakItem } from './formationItems';
import { BREAK_TIMING_THEME, CENTRE_THEME, PLAN_THEMES, CENTRES, FBREAKS, FORM_BLURB, FORM_LABEL, FORM_THEMES, PLANS, formPoolSize, formationOfTheme, isFormTheme, pickCentres, pickPlans, pickTiming, type CentrePosition, type FormBreakPosition, type FormTheme } from '../../content/practice';
import { formationLead } from '../../chess/formations';
import type { StructureId } from '../../chess/structures';

type Kind = 'puzzle' | 'detect' | 'blunder' | 'visualise' | 'opening' | 'recall' | 'trade' | 'pawnmove' | 'evaluate' | 'capture' | 'judge' | 'break' | 'sac' | 'take' | 'comp' | 'centre' | 'fbreak' | 'tempt' | 'psacq' | 'shut' | 'crit' | 'cash' | 'asks' | 'turn' | 'transpose';
interface Item {
  key: string; kind: Kind; concept: string; unfamiliar: boolean; showTheme: boolean; source: EvidenceSource; difficulty?: number; stage?: number;
  /** puzzle: the question put above the board. blunder: the punishment is at least two moves long. capture: is the capture sound? */
  prompt?: string; deep?: boolean; safe?: boolean;
  sac?: SacPosition; take?: TakePosition; judge?: JudgePosition; brk?: BreakPosition; /** judge: the structures the drill is about */ structures?: StructureId[];
  centre?: CentrePosition; fbreak?: FormBreakPosition; tempt?: TemptPosition; psacq?: PsacDecision; shut?: ShutPosition; crit?: CritPosition; cash?: CashPosition; asks?: AsksPosition;
  comp?: CompPosition; /** judge: a sentence put before the question, such as which pieces differ */ lead?: string;
  turn?: TurnStretch; transpose?: TransposeQuestion; /** trade: the mover stands worse (the drill of the 2000–2200 stage) */ worse?: boolean;
  puzzle?: Puzzle; quiet?: QuietPosition; trade?: TradePosition; pawn?: PawnMovePosition; recall?: { title: string; question: string; answer: string; points: string[]; lessonId?: string };
}

const MODES: { id: string; title: string; text: string; icon: string; to: string; count: () => number }[] = [
  { id: 'mixed', title: 'Mixed tactics', text: 'The theme is hidden, as in a real game. This is the evidence that counts most towards mastery.', icon: 'target', to: '/practice/drill?mode=mixed&n=8', count: () => PUZZLES.length },
  { id: 'detect', title: 'Tactic or no tactic?', text: 'Half of these positions are quiet. Learn to tell when a combination exists and when it does not.', icon: 'eye', to: '/practice/drill?mode=detect&n=8', count: () => PUZZLES.length + QUIET.length },
  { id: 'blunder', title: 'Blunder check', text: 'Two natural moves; one loses material. Train the safety check you should make before every move.', icon: 'x', to: '/practice/drill?mode=blunder&n=8', count: () => PUZZLES.filter((p) => p.pre).length },
  { id: 'visualise', title: 'Visualisation', text: 'Follow a short line in your head without moving the pieces, then say where a piece ends up.', icon: 'bulb', to: '/practice/drill?mode=visualise&n=6', count: () => PUZZLES.filter((p) => p.solution.length >= 3).length },
  { id: 'opening', title: 'Opening principles', text: 'Quiet opening positions. Choose a sound developing move; several answers can be right.', icon: 'opening', to: '/practice/drill?mode=opening&n=6', count: () => OPENING_QUIET.length },
  { id: 'trade', title: 'Trade or keep?', text: 'An equal exchange is on offer. Decide whether to make it, then compare both choices as the engine sees them.', icon: 'flip', to: `/practice/drill?themes=${TRADE_THEME}&concept=planning.trades&n=8`, count: () => TRADES.length },
  { id: 'pawn', title: 'Is this pawn move safe?', text: 'Pawns never go back. Half of these pawn moves lose something the pawn was guarding or open a line it was closing.', icon: 'shield', to: `/practice/drill?themes=${PAWN_MOVE_THEME}&concept=planning.irreversible&n=8`, count: () => PAWN_MOVES.length },
].filter((m) => m.count() >= 8);

/** half tactical positions, half quiet ones: is there a combination here at all? */
function detectItems(n: number, concept: string, source: EvidenceSource, o: { rating: number; seen: ReturnType<typeof useLearner.getState>['items']; exclude?: Set<string> }): Item[] {
  const ps = pickPuzzles({ n: Math.ceil(n / 2), rating: o.rating, seen: o.seen, exclude: o.exclude }); const qs = pickQuiet(Math.floor(n / 2), false, o.exclude);
  const items: Item[] = [...ps.map((p): Item => ({ key: `det-${p.id}`, kind: 'detect', concept, unfamiliar: true, showTheme: false, source, difficulty: p.rating, puzzle: p })), ...qs.map((x): Item => ({ key: `det-${x.id}`, kind: 'detect', concept, unfamiliar: true, showTheme: false, source, quiet: x }))];
  return items.map((i) => ({ i, k: Math.random() })).sort((a, b) => a.k - b.k).map((x) => x.i);
}
const tradeItem = (t: TradePosition, concept: string, source: EvidenceSource, seen: Record<string, unknown>): Item => ({ key: t.id, kind: 'trade', concept, unfamiliar: !seen[t.id], showTheme: true, source, difficulty: t.rating, trade: t });
const pawnItem = (p: PawnMovePosition, concept: string, source: EvidenceSource, seen: Record<string, unknown>): Item => ({ key: p.id, kind: 'pawnmove', concept, unfamiliar: !seen[p.id], showTheme: true, source, difficulty: p.rating, pawn: p });

/** the idea each calculation drill is evidence for, when the link that opened it names no idea of its own */
const CALC_CONCEPT: Record<CalcTheme, string> = {
  candidates: 'calc.candidates', 'calc-deep': 'calc.tree', 'forcing-line': 'calc.forcing', evaluate: 'calc.evaluate',
  'poisoned-capture': 'calc.one-more', visualise: 'calc.deep-visualise', defence: 'calc.defence', 'blunder-deep': 'calc.elimination',
};
const CALC_PROMPT: Partial<Record<CalcTheme, (side: string) => string>> = {
  candidates: (side) => `List your candidate moves before you choose: every check, every capture, every threat, and then the quiet moves. Which is the strongest move for ${side}?`,
  'calc-deep': (side) => `The winning line for ${side} is at least three of your own moves long. See it to the end before you play the first move.`,
  'forcing-line': (side) => `Every move of ${side}'s solution is a check or a capture. Follow the forcing line until the position is quiet, then play it.`,
  defence: (side) => `Nothing is to be won here. One move keeps ${side}'s position together, and every other move loses at least two pawns. Work out what the opponent threatens, then find that move.`,
};
const CALC_NOTE: Partial<Record<CalcTheme, string>> = {
  candidates: 'The theme is hidden. In about half of these positions the strongest move is quiet, neither a check nor a capture, so a list made only of forcing moves will miss it.',
  evaluate: 'Points are the usual ones: pawn 1, knight or bishop 3, rook 5, queen 9. Every line here ends in checkmate or in a position where the other side has nothing to capture, so that is where the counting stops.',
  'poisoned-capture': 'Half of these captures are sound and half lose material or the game. A capture that loses is at least two pawns worse than the move the engine preferred.',
  defence: 'These positions were found by search: the engine’s best move holds the balance and its second choice is at least two pawns worse. A different move that the engine rates as equally good is accepted.',
  'blunder-deep': 'In each position the move that loses is punished by a line at least two moves long, so looking one move ahead is not enough.',
};
const sideOf = (fen: string) => (fen.split(' ')[1] === 'b' ? 'Black' : 'White');
/** the items of one calculation drill */
function calcItems(theme: CalcTheme, n: number, concept: string, source: EvidenceSource, o: { rating: number; seen: ReturnType<typeof useLearner.getState>['items']; exclude?: Set<string> }): Item[] {
  return pickCalc(theme, { n, rating: o.rating, seen: o.seen, exclude: o.exclude }).map(({ puzzle: p, ask, safe }): Item => {
    const base = { concept, unfamiliar: !o.seen[p.id], source, difficulty: p.rating, puzzle: p };
    if (ask === 'evaluate') return { ...base, key: `ev-${p.id}`, kind: 'evaluate', showTheme: true };
    if (ask === 'capture') return { ...base, key: `cap-${p.id}`, kind: 'capture', showTheme: true, safe };
    if (ask === 'visualise') return { ...base, key: `vis-${p.id}`, kind: 'visualise', showTheme: true, source: source === 'practice' ? 'calc' : source };
    if (ask === 'blunder') return { ...base, key: `bl-${p.id}`, kind: 'blunder', showTheme: true, deep: true };
    return { ...base, key: p.id, kind: 'puzzle', showTheme: theme === 'defence', prompt: CALC_PROMPT[theme]?.(sideOf(p.fen)) };
  });
}

/** the idea each strategy drill is evidence for, when the link that opened it names no idea of its own */
const STRATEGY_CONCEPT: Record<StrategyTheme, string> = {
  judge: 'strategy.imbalances', 'structure-iqp': 'strategy.iqp', 'structure-hanging': 'strategy.hanging-pawns', 'structure-majority': 'strategy.majorities', 'structure-colour': 'strategy.colour-complex',
};
const STRATEGY_NOTE: Record<StrategyTheme, string> = {
  judge: 'A third of these positions are level, a third favour White and a third favour Black, so no answer is the safe guess. “Better” here means at least a pawn’s worth by the engine’s score, with no material won along the way.',
  'structure-iqp': 'The same structure in every position, and two questions about it: who stands better, and whether the pawn should advance now. Neither has a standing answer. The isolated pawn is better in some of these positions and worse in others.',
  'structure-hanging': 'The same structure in every position, and two questions about it: who stands better, and whether one of the pawns should advance now. An advance that is ready is the engine’s first choice or close to it; one that is not costs most of a pawn or more.',
  'structure-majority': 'Wing majorities, and Carlsbad positions in which the minority attack is under way. Judge the position, or decide whether the pawn advance is ready.',
  'structure-colour': 'In each position one king has lost the bishop that guarded the squares round it and the other side has pieces that could use them. Sometimes that decides the game and sometimes nothing can get there: judge which.',
};
/** the items of one strategy drill */
function strategyItems(theme: StrategyTheme, n: number, concept: string, source: EvidenceSource, o: { seen: ReturnType<typeof useLearner.getState>['items']; exclude?: Set<string> }): Item[] {
  return pickStrategy(theme, { n, seen: o.seen, exclude: o.exclude }).map((p): Item => (p.ask === 'judge'
    ? { key: p.judge.id, kind: 'judge', concept, unfamiliar: !o.seen[p.judge.id], showTheme: true, source, difficulty: 1500, judge: p.judge, structures: STRATEGY_STRUCTURES[theme] }
    : { key: p.brk.id, kind: 'break', concept, unfamiliar: !o.seen[p.brk.id], showTheme: true, source, difficulty: p.brk.rating, brk: p.brk }));
}

/** the idea each attack drill is evidence for, when the link that opened it names no idea of its own */
const ATTACK_CONCEPT: Record<AttackDrill, string> = {
  [ATTACK_MIXED_THEME]: 'attack.count', reinforce: 'attack.batteries', 'line-opening': 'attack.open-lines', 'shield-sacrifice': 'attack.pawn-shield',
  'king-centre': 'attack.king-centre', 'pawn-storm': 'attack.pawn-storm', [SAC_THEME]: 'attack.premature',
};
const ATTACK_PROMPT: Record<Exclude<AttackDrill, typeof SAC_THEME>, (side: string) => string> = {
  [ATTACK_MIXED_THEME]: (side) => `Count the pieces ${side} has near the enemy king and the pieces that defend it. Then find the move that starts or strengthens the attack. It may be a sacrifice, a pawn move or a quiet move.`,
  reinforce: (side) => `${side}’s attack is one piece short. Find the quiet move that brings another piece to bear on the king.`,
  'line-opening': (side) => `${side}’s pieces are ready, and the lines in front of the king are closed. Find the pawn move that opens one.`,
  'shield-sacrifice': (side) => `${side} can give up a piece for one of the pawns in front of the king. Work out what comes after the recapture, then play it.`,
  'king-centre': (side) => `The other king is still in the middle. Find the move for ${side} that keeps it there or opens the centre.`,
  'pawn-storm': (side) => `The kings are on opposite wings. Find the pawn advance for ${side} that opens lines against the king.`,
};
const ATTACK_NOTE: Record<AttackDrill, string> = {
  [ATTACK_MIXED_THEME]: 'The kind of attacking move is hidden: a sacrifice, a pawn lever, a quiet move that adds a piece, or a move against a king in the centre. In each of those positions the engine rates one move clearly above the rest. About one position in four asks a different question: a sacrifice is shown, and you say whether it works.',
  reinforce: 'Every answer here is a quiet move: no capture and no check. After it, one more piece bears on the squares round the king than before. When you have solved a position, the feedback says whether it was a rook lift, a battery or simply one more piece joining.',
  'line-opening': 'Every answer here is a pawn move that attacks or takes one of the pawns in front of the king.',
  'shield-sacrifice': 'Every answer here gives up a piece for a pawn next to the king, on a square where it can be taken. The engine rates it clearly above every other move.',
  'king-centre': 'In every position the king you are attacking is still on its first rank in the middle and has not castled.',
  'pawn-storm': 'In every position the kings have castled on opposite sides and the answer is a pawn advance on the wing where the enemy king lives.',
  [SAC_THEME]: 'Half of these sacrifices are the engine’s own choice and half are at least a pawn and a half worse than its best move. In every position at least two attacking pieces already bear on the king, so the look of the position will not tell you.',
};
/** the idea each defence drill is evidence for, when the link that opened it names no idea of its own */
const DEFEND_CONCEPT: Record<DefendDrill, string> = {
  [DEFEND_MIXED_THEME]: 'defence.forced', 'defend-active': 'defence.active', 'defend-counter': 'defence.counter', 'defend-trade': 'defence.trade-attackers',
  'defend-return': 'defence.return-material', 'defend-escape': 'defence.escape', [TAKE_THEME]: 'defence.accept',
};
const DEFEND_PROMPT: Record<Exclude<DefendDrill, typeof TAKE_THEME>, (side: string) => string> = {
  [DEFEND_MIXED_THEME]: (side) => `${side} is under a real threat. Name it first. Then list every way to meet it: take the attacker, block the line, move away, defend, exchange, or make a bigger threat. One move holds.`,
  'defend-active': (side) => `${side} is under a real threat. Find the move that meets it and makes a threat of its own.`,
  'defend-counter': (side) => `${side} is under a real threat, and parrying it is not good enough. Find the move that hits back instead.`,
  'defend-trade': (side) => `${side} is under attack. Find the exchange that takes an attacker off the board.`,
  'defend-return': (side) => `${side} is under attack and cannot keep everything. Find the move that gives material back and holds.`,
  'defend-escape': (side) => `No piece can shield ${side}’s king. Find the king move that walks out of the attack, or the check that begins a perpetual.`,
};
const DEFEND_NOTE: Record<DefendDrill, string> = {
  [DEFEND_MIXED_THEME]: 'The method of defence is hidden. In every position one move holds and the engine rates every other move at least a pawn and a half worse. After the answer you see what was threatened, which method the move used, and what the second-best move leads to.',
  'defend-active': 'Every answer here meets the threat with a check, or with a move that attacks something worth more than the piece that moved or something unguarded.',
  'defend-counter': 'In every position the opponent can still carry out the threat after the answer, and the engine still rates the answer at least a pawn and a half above every other move.',
  'defend-trade': 'Every answer here leads to an exchange of equal pieces within two moves, and the piece that leaves the board is the opponent’s queen or a piece that bore on the squares round your king.',
  'defend-return': 'In the positions where you find a move, the answer gives up at least two points of material within two moves and still holds. In the others a piece has just been sacrificed, and you decide whether taking it is right.',
  'defend-escape': 'Every answer here is a king move, or the first check of a perpetual that the engine rates as a draw while every other move loses.',
  [TAKE_THEME]: 'Half of these sacrifices should be taken and half should be left alone, and the two choices differ by at least a pawn at depth 16. Some sacrifices that should be taken are still good for the attacker: taking is then the smaller evil.',
};
/** the items of one defence drill */
function defendItems(theme: DefendDrill, n: number, concept: string, source: EvidenceSource, o: { rating: number; seen: ReturnType<typeof useLearner.getState>['items']; exclude?: Set<string> }): Item[] {
  const takeItem = (take: TakePosition): Item => ({ key: take.id, kind: 'take', concept, unfamiliar: !o.seen[take.id], showTheme: true, source, difficulty: take.rating, take });
  if (theme === TAKE_THEME) return pickTakes({ n, seen: o.seen, exclude: o.exclude }).map(takeItem);
  // the drill of the chapter on giving material back: half the items ask whether a sacrifice should be accepted, the first question of that chapter
  const k = theme === 'defend-return' && n >= 4 ? Math.floor(n / 2) : 0;
  const moves = pickDefend(theme, { n: n - k, rating: Math.max(o.rating, 1450), seen: o.seen, exclude: o.exclude }).map((p): Item => ({ key: p.id, kind: 'puzzle', concept, unfamiliar: !o.seen[p.id], showTheme: theme !== DEFEND_MIXED_THEME, source, difficulty: p.rating, puzzle: p, prompt: DEFEND_PROMPT[theme](sideOf(p.fen)) }));
  if (!k) return moves;
  return [...moves, ...pickTakes({ n: k, seen: o.seen, exclude: o.exclude }).map(takeItem)].map((i) => ({ i, r: Math.random() })).sort((a, b) => a.r - b.r).map((x) => x.i);
}

/** the items of one attack drill */
function attackItems(theme: AttackDrill, n: number, concept: string, source: EvidenceSource, o: { rating: number; seen: ReturnType<typeof useLearner.getState>['items']; exclude?: Set<string> }): Item[] {
  if (theme === SAC_THEME) return pickSacs({ n, seen: o.seen, exclude: o.exclude }).map((sac): Item => ({ key: sac.id, kind: 'sac', concept, unfamiliar: !o.seen[sac.id], showTheme: true, source, difficulty: sac.rating, sac }));
  // the mixed drill is the practice of the chapter on counting: one item in four asks whether a sacrifice works, and shows the count
  const k = theme === ATTACK_MIXED_THEME && n >= 4 ? Math.floor(n / 4) : 0;
  const moves = pickAttack(theme, { n: n - k, rating: Math.max(o.rating, 1450), seen: o.seen, exclude: o.exclude }).map((p): Item => ({ key: p.id, kind: 'puzzle', concept, unfamiliar: !o.seen[p.id], showTheme: theme !== ATTACK_MIXED_THEME, source, difficulty: p.rating, puzzle: p, prompt: ATTACK_PROMPT[theme](sideOf(p.fen)) }));
  if (!k) return moves;
  const sacs = pickSacs({ n: k, seen: o.seen, exclude: o.exclude }).map((sac): Item => ({ key: sac.id, kind: 'sac', concept, unfamiliar: !o.seen[sac.id], showTheme: true, source, difficulty: sac.rating, sac }));
  return [...moves, ...sacs].map((i) => ({ i, r: Math.random() })).sort((a, b) => a.r - b.r).map((x) => x.i);
}

/** the idea each advanced tactics drill is evidence for, when the link that opened it names no idea of its own */
const ADV_CONCEPT: Record<AdvDrill, string> = {
  'adv-quiet': 'calc.quiet-move', 'adv-between': 'calc.intermediate', 'adv-refute': 'calc.counter-combination', 'adv-sacrifice': 'calc.long-sacrifice',
  'adv-defend': 'calc.defensive', [ADV_MIXED_THEME]: 'calc.best-defence', [TEMPT_THEME]: 'calc.best-defence',
};
const ADV_PROMPT: Record<Exclude<AdvDrill, typeof TEMPT_THEME>, (side: string) => string> = {
  'adv-quiet': (side) => `${side} wins by force, and the first move is neither a capture nor a check. Look at the forcing moves, see what each one lacks, and find the quiet move that supplies it.`,
  'adv-between': (side) => `${side} can take back. Before you do, look at every check, every threat and every other capture. One of them is better first.`,
  'adv-refute': (side) => `The move just played looks strong. It has one hole. Find the reply for ${side} that shows it.`,
  'adv-sacrifice': (side) => `${side} has a sacrifice that does not win the material back at once. See the whole line, against the best replies, before you play the first move.`,
  'adv-defend': (side) => `Nothing is to be won. One move holds for ${side}, and after the reply there is again only one. Find both before you play the first.`,
  [ADV_MIXED_THEME]: (side) => `One move for ${side} is clearly best. It may be quiet, it may come before a recapture, it may refute the move just played, it may be a sacrifice or an only defence. Test it against the reply you would least like to see.`,
};
const ADV_NOTE: Record<AdvDrill, string> = {
  'adv-quiet': 'In every position here the engine’s first choice wins at least two pawns’ worth by force, it is neither a capture nor a check, and the best capture or check is at least 1.4 pawns worse.',
  'adv-between': 'In every position the opponent has just captured, you can recapture and stay in the game, and another move first is at least 1.2 pawns better.',
  'adv-refute': 'In every position the opponent’s last move was a capture or a check. One reply to it wins at least a pawn and a half, and every other reply is at least two pawns worse. You are asked for that one, and it is never simply taking the piece back.',
  'adv-sacrifice': 'In every position you give up material, are still behind two full moves later, and win in the end. Each of your moves in the line is the only good one, so a different move is not accepted.',
  'adv-defend': 'These positions ask for two moves. After the first, the engine plays its best reply, and then one move holds again.',
  [ADV_MIXED_THEME]: 'The kind of position is hidden. The five kinds come in equal shares.',
  [TEMPT_THEME]: 'Half of these moves win against every reply and half are refuted by exactly one. Sometimes the refutation is a hidden move, and sometimes it is simply taking the piece, because the sacrifice had nothing behind it.',
};
/** the items of one advanced tactics drill */
function advItems(theme: AdvDrill, n: number, concept: string, source: EvidenceSource, o: { rating: number; seen: ReturnType<typeof useLearner.getState>['items']; exclude?: Set<string> }): Item[] {
  const temptItem = (tempt: TemptPosition): Item => ({ key: tempt.id, kind: 'tempt', concept, unfamiliar: !o.seen[tempt.id], showTheme: true, source, difficulty: tempt.rating, tempt });
  if (theme === TEMPT_THEME) return pickTempts({ n, seen: o.seen, exclude: o.exclude }).map(temptItem);
  // the refutation drill is the practice of the chapter on counter-combinations: one item in four asks the same question from the other side
  const k = theme === 'adv-refute' && n >= 4 ? Math.floor(n / 4) : 0;
  const moves = pickAdv(theme, { n: n - k, rating: Math.max(o.rating, 1650), seen: o.seen, exclude: o.exclude }).map((p): Item => ({ key: p.id, kind: 'puzzle', concept, unfamiliar: !o.seen[p.id], showTheme: theme !== ADV_MIXED_THEME, source, difficulty: p.rating, puzzle: p, prompt: ADV_PROMPT[theme](sideOf(p.fen)) }));
  if (!k) return moves;
  return [...moves, ...pickTempts({ n: k, seen: o.seen, exclude: o.exclude }).map(temptItem)].map((i) => ({ i, r: Math.random() })).sort((a, b) => a.r - b.r).map((x) => x.i);
}

/** the idea each positional sacrifice drill is evidence for, when the link that opened it names no idea of its own */
const PSAC_CONCEPT: Record<PsacDrill, string> = {
  'psac-pawn': 'sacrifice.pawn-activity', 'psac-exchange': 'sacrifice.exchange', 'psac-sound': 'sacrifice.judgement', 'psac-initiative': 'sacrifice.initiative', 'psac-lasting': 'sacrifice.long-term', 'psac-restricted': 'sacrifice.restricted',
};
const PSAC_NOTE: Record<PsacDrill, string> = {
  'psac-pawn': 'Where you find the move: the engine’s first choice gives a pawn, five moves into its line you are still exactly a pawn behind, and every move that keeps the pawn is at least 0.4 of a pawn worse. Where you judge a sacrifice: half of them are sound and half are not. Before every sacrifice material is level, or the giver is a pawn behind already.',
  'psac-exchange': 'Where you find the move: the engine’s first choice gives a rook for a bishop or knight, five moves into its line the exchange has not come back, and every move that keeps it is at least 0.4 of a pawn worse. Where you judge a sacrifice: half of them are sound and half are not. Before every sacrifice material is level within a point. Sound exchange sacrifices are rare in engine games, so this set is small.',
  'psac-sound': 'Half of these sacrifices are sound and half are not. In every one the material is still gone five moves into the engine’s line, so the answer is never that it comes straight back.',
  'psac-initiative': 'In every position you are one or two points behind and have enough for it, and the second-best move is at least a pawn worse than the best. These positions are shared with the drill “The advantage that one move keeps”.',
  'psac-lasting': 'One side is one to three points behind and there are no queens on the board. Half of the positions have enough and half are short. These positions are a part of the set “Is there enough for the material?”.',
  'psac-restricted': 'In every position exactly one knight, bishop or rook has no safe move, material is level within a point, and the engine has the other side at least 0.7 better.',
};
const PRAC_CONCEPT: Record<PracDrill, string> = {
  'prac-asks': 'practical.plans', 'prac-unbal': 'practical.unclear', 'prac-cash': 'practical.convert', 'prac-hold': 'practical.maintain', 'prac-problems': 'practical.complicate', 'prac-critical': 'practical.critical',
};
const PRAC_NOTE: Record<PracDrill, string> = {
  'prac-asks': 'In every position the engine rates the two moves within a quarter of a pawn of each other, and you are level or better. After one move the opponent has a single reply that holds, which is neither a capture nor a check. After the other he has at least three.',
  'prac-unbal': 'In every position the two sides have different kinds of material within two points of each other, the engine has the game within 1.5 pawns of level, and its first choice is at least half a pawn better than the second without changing the material.',
  'prac-cash': 'Half of these pawns should be taken now and half should be left. Material is level and you are better in every position, the pawn is never taken straight back, and the move it is weighed against is never a capture itself.',
  'prac-hold': 'In every position you are one to five points of material ahead and clearly better, and the engine’s first choice is a quiet move at least a pawn better than its second.',
  'prac-problems': 'In every position you are worse by 0.8 of a pawn or more, and the engine rates the two moves within a quarter of a pawn of each other. After one of them the opponent has a single reply that keeps his advantage.',
  'prac-critical': 'Half of these positions have one move that is at least 1.2 pawns better than every other, and half have at least four moves within 0.3 of a pawn of each other. Nobody is in check and the last move was not a capture.',
};
const MASTER_CONCEPT: Record<MasterDrill, string> = {
  'master-stages': 'strategy.stages', 'master-restraint': 'strategy.restraint', 'master-initiative': 'strategy.initiative-material', 'master-domination': 'strategy.domination',
  'master-second-front': 'strategy.second-front', 'master-concessions': 'strategy.concessions', 'master-closed': 'strategy.closed-manoeuvring', 'master-long-attack': 'strategy.long-attack', 'master-moves': 'strategy.stages',
};
const MASTER_NOTE = 'Every position is from a published game. The engine rates the move played as its first choice or within 0.15 of a pawn of it, and at most three moves in the position are within 0.3 of a pawn of the best. The move is never a plain recapture and never just moves a piece out of attack. Another move that the engine rates as good as the best also counts. Why the move is good is not explained by hand: after your answer you see the engine’s line and its best other move. Which games are grouped under which idea is the author’s choice.';
const EXPERT_CONCEPT: Record<ExpertDrill, string> = {
  'expert-order': 'calc.move-order', 'expert-resource': 'defence.resource', 'expert-retake': 'evaluation.difference', 'expert-tension': 'practical.tension', 'expert-swap': 'practical.small-edge',
};
const EXPERT_PROMPT: Record<ExpertDrill, string> = {
  'expert-order': 'A combination of two moves, and both can be played at once. Only one order works. Play the line.',
  'expert-resource': 'You are well behind in material and every move but one loses. Find the move that holds.',
  'expert-retake': 'One enemy piece or pawn can be taken by two of yours. The material is the same either way. Find the better capture, or a move as good.',
  'expert-tension': 'A pawn of yours and one of his attack each other. Take, push past, or leave it? Find the best move, or one as good.',
  'expert-swap': 'Material is level and you are a little better. An exchange of pieces is on offer. Make it, or find something better.',
};
const EXPERT_NOTE: Record<ExpertDrill, string> = {
  'expert-order': 'Every position is a combination from the bank whose second move could also be played first. At depth 16 the engine rates the right order at 2.5 pawns or more and the other order at 0.8 or less.',
  'expert-resource': 'Every position is from a game the engine played against itself. The defender is at least two points of material behind, one move holds, and the engine has him no worse than 0.6 of a pawn down after it. These are the bank’s defending positions, chosen by the material count.',
  'expert-retake': 'Every position is from a game the engine played against itself. At depth 16 the engine’s first choice is one of two captures on the same square, the other is 0.8 to 3.5 pawns worse, and the material is the same after either and does not change in the next four moves. The reason is not explained by hand: after your answer you see both lines.',
  'expert-tension': 'Every position is from a game the engine played against itself. Where the answer is not to exchange (keep the tension, or push past), every exchange of pawns is 0.7 of a pawn or more worse at depth 16 without losing material. Where the answer is to exchange, the opponent takes back and every other move is 0.7 or more worse. The two kinds come in turn as far as the bank allows; it holds many more of the first.',
  'expert-swap': 'Every position is from a game the engine played against itself, with material level and the mover 0.5 to 1.9 pawns better at depth 16. Where the answer is to avoid the exchange, every exchange of equal pieces is 0.7 of a pawn or more worse without losing material. Where the answer is to exchange, the opponent takes back and the best other move is 0.7 or more worse. The two kinds come in turn as far as the bank allows; it holds more of the first.',
};
const DEEP_NOTE = 'Every position is from a new game the engine played against itself. One move stands out at depths 18 and 20, you have one right move at each turn for three moves or more, and you are not ahead in material before your third move. The opponent’s replies are the engine’s. Ratings are given by rule, not measured.';
/** positions of the deep calculation drill */
function deepItems(n: number, concept: string, source: EvidenceSource, o: { seen: ReturnType<typeof useLearner.getState>['items']; exclude?: Set<string> }): Item[] {
  return pickDeep({ n, seen: o.seen, exclude: o.exclude }).map((p): Item => ({ key: p.id, kind: 'puzzle', concept, unfamiliar: !o.seen[p.id], showTheme: false, source, difficulty: p.rating, puzzle: p,
    prompt: `Whatever this line wins, it wins at your third move or later. Calculate the line to its end, ${Math.ceil(p.solution.length / 2)} moves of yours, before you touch a piece. Then play it.` }));
}
const FIRST_NOTE = 'Every position is from a new game the engine played against itself. Both moves named in the question are quiet, and the engine plays both: the one it plays first is the answer, and the other, played at once, is 0.7 of a pawn or more worse. Ratings are given by rule, not measured.';
/** positions of the "which move first?" drill; the question names the two moves in alphabetical order, so that the order of naming says nothing */
function firstItems(n: number, concept: string, source: EvidenceSource, o: { seen: ReturnType<typeof useLearner.getState>['items']; exclude?: Set<string> }): Item[] {
  return pickFirst({ n, seen: o.seen, exclude: o.exclude }).map((p): Item => {
    const two = [uciLineToSan(p.fen, [p.solution[0]])[0], uciLineToSan(p.fen, [p.alt!])[0]].sort();
    return { key: p.id, kind: 'puzzle', concept, unfamiliar: !o.seen[p.id], showTheme: false, source, difficulty: p.rating, puzzle: p,
      prompt: `Two moves belong to the plan here: ${two[0]} and ${two[1]}. In one order they work together. Play the one that has to come first.` };
  });
}
const PREVENT_NOTE = 'Every position is from a new game the engine played against itself. If it were the opponent’s turn, his best move would be a quiet one worth a pawn or more to him. Your answer is a quiet move, half a pawn or more ahead of the engine’s second choice, after which his move is impossible or costs him 0.7 of a pawn or more; after the second choice he plays it. Ratings are given by rule, not measured.';
/** positions of the "stop his plan" drill */
function preventItems(n: number, concept: string, source: EvidenceSource, o: { seen: ReturnType<typeof useLearner.getState>['items']; exclude?: Set<string> }): Item[] {
  return pickPrevent({ n, seen: o.seen, exclude: o.exclude }).map((p): Item => ({ key: p.id, kind: 'puzzle', concept, unfamiliar: !o.seen[p.id], showTheme: false, source, difficulty: p.rating, puzzle: p,
    prompt: 'Before your own move: what would the opponent play if it were his turn? One quiet move would improve his game by a pawn or more. Play the move that takes the point out of it.' }));
}
const TURN_NOTE = 'Every stretch is from a new game the engine played against itself. Each of the ten half-moves was compared with the engine’s first choice at depth 16: one of the side’s five moves costs 1.2 pawns or more, each of the other four 0.5 or less, and each reply costs the opponent 0.6 or less, so nothing much is handed back. The drill tells you which move it was and what the engine preferred. It does not explain why. Ratings are given by rule, not measured.';
/** stretches of the "find the turning move" drill */
function turnItems(n: number, concept: string, source: EvidenceSource, o: { seen: ReturnType<typeof useLearner.getState>['items']; exclude?: Set<string> }): Item[] {
  return pickTurn({ n, seen: o.seen, exclude: o.exclude }).map((p): Item => ({ key: p.id, kind: 'turn', concept, unfamiliar: !o.seen[p.id], showTheme: false, source, difficulty: p.rating, turn: p }));
}
const TRANSPOSE_NOTE = 'Every question comes from the public Lichess list of opening names. The move order passes through a position the list files under one opening and ends in a position it files under another, and the list reaches that final position by a different order of the same moves, without passing through the earlier one. The four answers are opening families. No engine is involved, and a name is a label: nothing here says the position is good for either side. Ratings are given by rule, not measured.';
/** questions of the "which opening is this now?" drill */
function transposeItems(n: number, concept: string, source: EvidenceSource, o: { seen: ReturnType<typeof useLearner.getState>['items']; exclude?: Set<string> }): Item[] {
  return pickTranspose({ n, seen: o.seen, exclude: o.exclude }).map((p): Item => ({ key: p.id, kind: 'transpose', concept, unfamiliar: !o.seen[p.id], showTheme: false, source, difficulty: p.rating, transpose: p }));
}
const RESIST_NOTE = 'Every position is from a new game the engine played against itself. In three of four, you are between 0.7 and 3.0 pawns worse after the best move, that move neither takes nor checks, and every other move is a pawn and a half or more worse at depths 16 and 18. In the fourth, no more than eight pieces are left, you are worse, one equal exchange is on offer and the engine clearly prefers either making it or declining it; in most of those games one side started a pawn short. Ratings are given by rule, not measured.';
/** positions of the worse-position drill: three to find, and one "exchange or keep?" decision in four when the set has them */
function resistItems(n: number, concept: string, source: EvidenceSource, o: { seen: ReturnType<typeof useLearner.getState>['items']; exclude?: Set<string> }): Item[] {
  const decisions = pickWorseTrades({ n: Math.floor(n / 4), seen: o.seen, exclude: o.exclude }).map((t): Item => ({ key: t.id, kind: 'trade', concept, unfamiliar: !o.seen[t.id], showTheme: false, source, difficulty: t.rating, trade: t, worse: true }));
  const find = pickResist({ n: n - decisions.length, seen: o.seen, exclude: o.exclude }).map((p): Item => ({ key: p.id, kind: 'puzzle', concept, unfamiliar: !o.seen[p.id], showTheme: false, source, difficulty: p.rating, puzzle: p,
    prompt: `You are worse here: about ${(Math.abs(p.score ?? 0) / 100).toFixed(1)} pawns down on the engine’s count even after the best move, and nothing is to be won. One quiet move keeps the game going. Every other move costs a pawn and a half or more. Find it.` }));
  const out: Item[] = []; let d = 0;
  find.forEach((it, i) => { out.push(it); if (i % 3 === 2 && d < decisions.length) out.push(decisions[d++]); });
  return [...out, ...decisions.slice(d)];
}
const EDGE_NOTE = 'Every position is from a new game the engine played against itself. There are no queens, each side has a rook or two minor pieces at least, material is level by the usual count in the position and again at the end of the engine’s line, and the engine’s first choice, the same at depths 16 and 18, neither takes nor checks. After it you are between 0.3 and 1.5 pawns better; every other move is 0.4 of a pawn or more worse and leaves 0.5 or less. An edge of this size is not a won game, and the drill does not say it is. Ratings are given by rule, not measured.';
const COMP_KEPT_NOTE = 'Every position is from a new game the engine played against itself, a third of them started from an opening in which a pawn is given for a long time. You have been a pawn or more behind by the usual count for the last six half-moves, and at the end of the engine’s line you are behind by at least as much: none of it has come back. Each side still has pieces worth ten points or more besides pawns, so none of these is a simple ending that is a known draw a pawn down. Its first choice, the same at depths 16 and 18, neither takes nor checks; after it the engine has you between 0.3 of a pawn worse and 1.5 better, and every other move is 0.6 of a pawn or more worse. What the compensation consists of is for you to name: the program does not say. Ratings are given by rule, not measured.';
/** positions of the two drills of the first module of the 2200–2400+ stage */
function edgeItems(n: number, concept: string, source: EvidenceSource, o: { seen: ReturnType<typeof useLearner.getState>['items']; exclude?: Set<string> }): Item[] {
  return pickEdge({ n, seen: o.seen, exclude: o.exclude }).map((p): Item => ({ key: p.id, kind: 'puzzle', concept, unfamiliar: !o.seen[p.id], showTheme: false, source, difficulty: p.rating, puzzle: p,
    prompt: 'No queens, and material is level. You are a little better, and one quiet move keeps it: every other move gives up 0.4 of a pawn or more. Find it.' }));
}
function compKeptItems(n: number, concept: string, source: EvidenceSource, o: { seen: ReturnType<typeof useLearner.getState>['items']; exclude?: Set<string> }): Item[] {
  return pickCompKept({ n, seen: o.seen, exclude: o.exclude }).map((p): Item => ({ key: p.id, kind: 'puzzle', concept, unfamiliar: !o.seen[p.id], showTheme: false, source, difficulty: p.rating, puzzle: p,
    prompt: `You are ${materialWords(p.deficit ?? 1)} behind and have been for several moves. With the right move the engine has ${(p.score ?? 0) >= 15 ? `you better by about ${((p.score ?? 0) / 100).toFixed(1)} pawns all the same` : (p.score ?? 0) <= -15 ? `you worse by only about ${(Math.abs(p.score ?? 0) / 100).toFixed(1)}` : 'the game level'}. Do not look for a way to win the material back: there is none in its line. One quiet move keeps the compensation. Find it.` }));
}
const LEAN_NOTE = 'These are positions of eight earlier drills, each with a question that has two answers: a sacrifice of your own, a piece the opponent offers, an exchange, a pawn move, a pawn break, compensation, a pawn to take when better, and whether one move matters. The stored answers are the earlier drills’ own. Your first answer to each position is counted on the Progress page, under Mistake patterns, where the two kinds of wrong answer are set side by side.';
/** two positions of each of the eight yes-or-no questions (or as near as n allows), shuffled */
function leanItems(n: number, concept: string, source: EvidenceSource, o: { rating: number; seen: ReturnType<typeof useLearner.getState>['items']; exclude?: Set<string> }): Item[] {
  const k = Math.max(1, Math.round(n / 8));
  const own = Math.max(1, Math.floor(k / 2));
  const items: Item[] = [
    ...attackItems(SAC_THEME, own, concept, source, o), ...advItems(TEMPT_THEME, Math.max(1, k - own), concept, source, o),
    ...defendItems(TAKE_THEME, k, concept, source, o),
    ...pickTrades({ n: k, seen: o.seen, exclude: o.exclude }).map((t) => tradeItem(t, concept, source, o.seen)),
    ...pickPawnMoves({ n: k, seen: o.seen, exclude: o.exclude }).map((p) => pawnItem(p, concept, source, o.seen)),
    ...formItems(BREAK_TIMING_THEME, k, concept, source, o),
    ...evalItems('compensation', k, concept, source, o),
    ...pracItems('prac-cash', k, concept, source, o), ...pracItems('prac-critical', k, concept, source, o),
  ];
  return items.map((i) => ({ i: { ...i, showTheme: true }, r: Math.random() })).sort((a, b) => a.r - b.r).map((x) => x.i).slice(0, Math.max(n, 8));
}
const SHORT_NOTE = 'Every position is from a new game the engine played against itself. A search to depth 8 has one first choice, and the drill tells you which. Searches to depths 18 and 20 have another: it is a pawn or more ahead of their second choice and leaves you between a pawn worse and ten pawns better. The short search’s move, played and then searched to depth 18, leaves you a pawn and a half or more worse than that. Every search started with an empty memory. After your answer you see the reply to the short search’s move and the first choice of a search at each depth from 6 to 20. Why the short search’s move fails is for you to name: the program does not say. Ratings are given by rule, not measured.';
/** positions of the drill of the second module of the 2200–2400+ stage */
function shortItems(n: number, concept: string, source: EvidenceSource, o: { seen: ReturnType<typeof useLearner.getState>['items']; exclude?: Set<string> }): Item[] {
  return pickShort({ n, seen: o.seen, exclude: o.exclude }).map((p): Item => ({ key: p.id, kind: 'puzzle', concept, unfamiliar: !o.seen[p.id], showTheme: false, source, difficulty: p.rating, puzzle: p,
    prompt: `A search to depth 8 plays ${uciLineToSan(p.fen, [p.short ?? ''])[0] ?? 'another move'} here. Searches to depths 18 and 20 do not: by their count that move costs ${((p.cost ?? 150) / 100).toFixed(1)} pawns. Find the move the long search plays, and work out what is wrong with the short search’s move.` }));
}
const materialWords = (d: number) => (d === 1 ? 'a pawn' : d === 2 ? 'two points of material (the exchange, or two pawns)' : `${d} points of material`);
/** positions with a running clock, half routine and half critical */
function clockItems(n: number, concept: string, source: EvidenceSource, o: { seen: ReturnType<typeof useLearner.getState>['items']; exclude?: Set<string> }): Item[] {
  return pickClock({ n, seen: o.seen, exclude: o.exclude }).map((p): Item => ({ key: p.id, kind: 'puzzle', concept, unfamiliar: !o.seen[p.id], showTheme: false, source, difficulty: 1850, puzzle: p, prompt: 'A clock is running. Decide first what this position deserves, then play your move.' }));
}
/** the items of one expert calculation and defence drill */
function expertItems(theme: ExpertDrill, n: number, concept: string, source: EvidenceSource, o: { rating: number; seen: ReturnType<typeof useLearner.getState>['items']; exclude?: Set<string> }): Item[] {
  return pickExpert(theme, { n, rating: o.rating, seen: o.seen, exclude: o.exclude }).map((p): Item => ({ key: p.id, kind: 'puzzle', concept, unfamiliar: !o.seen[p.id], showTheme: false, source, difficulty: Math.max(p.rating, 1800), puzzle: p, prompt: EXPERT_PROMPT[theme] }));
}
/** the items of one master-games drill */
function masterItems(theme: MasterDrill, n: number, concept: string, source: EvidenceSource, o: { rating: number; seen: ReturnType<typeof useLearner.getState>['items']; exclude?: Set<string> }): Item[] {
  return pickPuzzles({ n, pool: masterPool(theme), rating: Math.max(o.rating, 1800), seen: o.seen, exclude: o.exclude }).map((p): Item => ({ key: p.id, kind: 'puzzle', concept, unfamiliar: !o.seen[p.id], showTheme: false, source, difficulty: p.rating, puzzle: p,
    prompt: `${masterWhere(p)}. The engine rates the move played as its best, or as good as its best. Find it, or a move as good.` }));
}

/** the items of one practical decision-making drill */
function pracItems(theme: PracDrill, n: number, concept: string, source: EvidenceSource, o: { rating: number; seen: ReturnType<typeof useLearner.getState>['items']; exclude?: Set<string> }): Item[] {
  if (theme === 'prac-critical') return pickCrit({ n, seen: o.seen, exclude: o.exclude }).map((crit): Item => ({ key: crit.id, kind: 'crit', concept, unfamiliar: !o.seen[crit.id], showTheme: true, source, difficulty: crit.rating, crit }));
  if (theme === 'prac-cash') return pickCash({ n, seen: o.seen, exclude: o.exclude }).map((cash): Item => ({ key: cash.id, kind: 'cash', concept, unfamiliar: !o.seen[cash.id], showTheme: true, source, difficulty: cash.rating, cash }));
  if (theme === 'prac-asks' || theme === 'prac-problems') return pickAsks({ n, worse: theme === 'prac-problems', seen: o.seen, exclude: o.exclude }).map((asks): Item => ({ key: asks.id, kind: 'asks', concept, unfamiliar: !o.seen[asks.id], showTheme: true, source, difficulty: asks.rating, asks }));
  const hold = theme === 'prac-hold';
  return pickPuzzles({ n, pool: hold ? HOLD : UNBAL, rating: Math.max(o.rating, 1700), seen: o.seen, exclude: o.exclude }).map((p): Item => ({ key: p.id, kind: 'puzzle', concept, unfamiliar: !o.seen[p.id], showTheme: false, source, difficulty: p.rating, puzzle: p,
    prompt: hold
      ? `${deficitText(p.fen).text}, and ${sideOf(p.fen)} is clearly better. One quiet move keeps it that way, and the next best is at least a pawn worse. Find it.`
      : `${unlikeText(p.fen)}. The engine has the game about level, and one move for ${sideOf(p.fen)} is clearly best. It does not change the material. Find it.` }));
}

/** the items of one positional sacrifice drill */
function psacItems(theme: PsacDrill, n: number, concept: string, source: EvidenceSource, o: { rating: number; seen: ReturnType<typeof useLearner.getState>['items']; exclude?: Set<string> }): Item[] {
  const decision = (d: PsacDecision): Item => ({ key: d.id, kind: 'psacq', concept, unfamiliar: !o.seen[d.id], showTheme: true, source, difficulty: d.rating, psacq: d });
  if (theme === 'psac-sound') return pickPsacDecisions({ n, seen: o.seen, exclude: o.exclude }).map(decision);
  if (theme === 'psac-restricted') return pickShut({ n, seen: o.seen, exclude: o.exclude }).map((shut): Item => ({ key: shut.id, kind: 'shut', concept, unfamiliar: !o.seen[shut.id], showTheme: true, source, difficulty: 1700, shut }));
  if (theme === 'psac-lasting') return pickCompsQueenless({ n, seen: o.seen, exclude: o.exclude }).map((comp): Item => ({ key: comp.id, kind: 'comp', concept, unfamiliar: !o.seen[comp.id], showTheme: true, source, difficulty: comp.rating, comp }));
  if (theme === 'psac-initiative') return pickPuzzles({ n, pool: MOMENTUM_BEHIND, rating: Math.max(o.rating, 1650), seen: o.seen, exclude: o.exclude }).map((p): Item => ({ key: p.id, kind: 'puzzle', concept, unfamiliar: !o.seen[p.id], showTheme: false, source, difficulty: p.rating, puzzle: p,
    prompt: `${deficitText(p.fen).text} and has enough for it, but only one move keeps it that way. Find the move for ${sideOf(p.fen)} that keeps the initiative.` }));
  const what = theme === 'psac-pawn' ? 'pawn' : 'exchange';
  // half of a session finds the sacrifice and half asks the question from the other side: here is a sacrifice of this kind, is it sound?
  // Decisions come in pairs, one sound and one not. When one half runs short, the other fills the session.
  const pool = PSACQ.filter((d) => d.what === what && !o.exclude?.has(d.id));
  const finds = psacFindPool(what).filter((p) => !o.exclude?.has(p.id));
  const pairs = Math.min(pool.filter((d) => d.sound).length, pool.filter((d) => !d.sound).length);
  let f = Math.min(Math.ceil(n / 2), finds.length);
  const k = Math.min(n - f, 2 * pairs) - (Math.min(n - f, 2 * pairs) % 2);
  f = Math.min(n - k, finds.length);
  const prompt = (side: string) => (what === 'pawn'
    ? `${side} has a pawn sacrifice here that the engine prefers to every move that keeps the pawn. The pawn does not come back. Find the move, and name what it buys.`
    : `${side} has an exchange sacrifice here: a rook for a bishop or a knight, and the engine prefers it to every move that keeps the exchange. Find the move, and name what makes the smaller piece worth it.`);
  const moves = pickPuzzles({ n: f, pool: finds, rating: Math.max(o.rating, 1650), seen: o.seen, exclude: o.exclude }).map((p): Item => ({ key: p.id, kind: 'puzzle', concept, unfamiliar: !o.seen[p.id], showTheme: true, source, difficulty: p.rating, puzzle: p, prompt: prompt(sideOf(p.fen)) }));
  if (!k) return moves;
  const shuffle = <T,>(xs: T[]) => xs.map((x) => ({ x, r: Math.random() })).sort((a, b) => a.r - b.r).map((y) => y.x);
  const picks = pickPsacDecisions({ n: k, what, seen: o.seen, exclude: o.exclude });
  return shuffle([...moves, ...picks.map(decision)]);
}

/** the idea each evaluation drill is evidence for, when the link that opened it names no idea of its own */
const EVAL_CONCEPT: Record<EvalTheme, string> = { 'judge-pieces': 'evaluation.factors', 'keep-advantage': 'evaluation.lasting', compensation: 'evaluation.compensation', 'plan-mixed': 'evaluation.plan' };
const EVAL_NOTE: Record<EvalTheme, string> = {
  'judge-pieces': 'In every position the points are level and the pieces are not. A third of the positions are level, a third favour White and a third favour Black as far as the set allows, so no answer is the safe guess. “Better” means at least a pawn’s worth by the engine’s score, with no material won along the way.',
  'keep-advantage': 'In every position the engine rates one move at least 0.8 of a pawn above the second-best, and no material is won by force: six moves into the engine’s line the count is no better for you than it is now. The move can be a capture when it is part of an exchange. In some positions you stand better with level material; in the others you are one or two points behind and have enough for it, for as long as you find the move.',
  compensation: 'Half of these positions hold enough for the material and half do not. “Enough” means the engine scores the side that is behind as level or better at three depths, with the material still missing several moves on. “Not enough” means it is worse by about what the material is worth.',
  'plan-mixed': 'The kind of move is hidden. In every position one move that is neither a capture nor a check is the engine’s clear first choice. After you answer, the feedback says what the move does: takes a file, improves a piece, fixes or attacks a weakness, gains space.',
};
/** the items of one evaluation drill */
function evalItems(theme: EvalTheme, n: number, concept: string, source: EvidenceSource, o: { rating: number; seen: ReturnType<typeof useLearner.getState>['items']; exclude?: Set<string> }): Item[] {
  if (theme === 'compensation') return pickComps({ n, seen: o.seen, exclude: o.exclude }).map((comp): Item => ({ key: comp.id, kind: 'comp', concept, unfamiliar: !o.seen[comp.id], showTheme: true, source, difficulty: comp.rating, comp }));
  if (theme === 'judge-pieces') return pickJudge({ n, pool: JUDGE_PIECES, seen: o.seen, exclude: o.exclude }).map((judge): Item => ({ key: judge.id, kind: 'judge', concept, unfamiliar: !o.seen[judge.id], showTheme: true, source, difficulty: 1650, judge, lead: `${unlikeText(judge.fen)}.` }));
  if (theme === 'keep-advantage') return pickMomentum({ n, seen: o.seen, exclude: o.exclude }).map((p): Item => {
    const side = sideOf(p.fen);
    const prompt = p.deficit ? `${deficitText(p.fen).text} and has enough for it, but only one move keeps it that way. Find the move for ${side} that keeps the initiative.` : `${side} stands better with level material, and only one move keeps the advantage. No material is won by force; the move keeps what is already there. Find it.`;
    return { key: p.id, kind: 'puzzle', concept, unfamiliar: !o.seen[p.id], showTheme: false, source, difficulty: p.rating, puzzle: p, prompt };
  });
  return pickPuzzles({ n, pool: POSITIONAL, rating: Math.max(o.rating, 1500), seen: o.seen, exclude: o.exclude }).map((p): Item => ({ key: p.id, kind: 'puzzle', concept, unfamiliar: !o.seen[p.id], showTheme: false, source, difficulty: p.rating, puzzle: p, prompt: `Nothing is to be won by force. Read the position: files, weak pawns, squares, the piece that does least. Then find the one quiet move the position asks for from ${sideOf(p.fen)}.` }));
}

/** the idea each formation drill is evidence for, when the link that opened it names no idea of its own */
const FORM_CONCEPT: Record<FormTheme, string> = {
  'plan-carlsbad': 'structure.carlsbad', 'plan-maroczy': 'structure.maroczy', 'plan-iqp': 'structure.iqp-play', 'plan-hanging': 'structure.hanging-play', 'plan-french': 'structure.french-chain',
  'plan-sicilian': 'structure.sicilian', 'plan-kid': 'structure.kid-chain', 'plan-stonewall': 'structure.stonewall', 'centre-type': 'structure.centre-type', 'break-timing': 'structure.transformation',
};
const PLAN_NOTE = 'In every position the structure is on the board and the engine rates one move at least half a pawn above every other. The move is neither a capture nor a check, wins no material, and is not the answer to a threat: if you could pass, you would lose little. So the move is there because it achieves something. After you answer, the textbook plans of the structure are set beside the engine’s move. The two do not always agree, and when they differ the engine’s move is the one that was checked.';
const FORM_NOTE = (t: FormTheme) => (t === CENTRE_THEME
  ? 'The three answers come in equal numbers as far as the set allows. The kind of centre is read off the d- and e-pawns by a fixed rule, and positions that the rule cannot classify, such as a centre with pawns still able to capture each other, are not in the set.'
  : t === BREAK_TIMING_THEME
    ? 'Half of these advances are right at once and half are not. “Now” means the advance is the engine’s first choice or within 0.2 of a pawn of it; “not yet” means it is at least 0.9 of a pawn worse than the best move. The positions come from every structure of this module and of the middlegame-strategy module.'
    : PLAN_NOTE);
/** the items of one formation drill */
function formItems(theme: FormTheme, n: number, concept: string, source: EvidenceSource, o: { seen: ReturnType<typeof useLearner.getState>['items']; exclude?: Set<string> }): Item[] {
  if (theme === CENTRE_THEME) return pickCentres({ n, seen: o.seen, exclude: o.exclude }).map((centre): Item => ({ key: centre.id, kind: 'centre', concept, unfamiliar: !o.seen[centre.id], showTheme: true, source, difficulty: 1600, centre }));
  if (theme === BREAK_TIMING_THEME) return pickTiming({ n, seen: o.seen, exclude: o.exclude }).map((x): Item => ('form' in x
    ? { key: x.form.id, kind: 'fbreak', concept, unfamiliar: !o.seen[x.form.id], showTheme: true, source, difficulty: x.form.rating, fbreak: x.form }
    : { key: x.old.id, kind: 'break', concept, unfamiliar: !o.seen[x.old.id], showTheme: true, source, difficulty: x.old.rating, brk: x.old }));
  const fm = formationOfTheme(theme)!;
  return pickPlans(fm, { n, seen: o.seen, exclude: o.exclude }).map((p): Item => ({ key: p.id, kind: 'puzzle', concept, unfamiliar: !o.seen[p.id], showTheme: false, source, difficulty: p.rating, puzzle: p,
    prompt: `${formationLead(p.fen, fm)} The pawns are marked. One move for ${sideOf(p.fen)} is clearly best. It wins no material, and it is neither a capture nor a check. Ask what this side of the structure wants, then find the move.` }));
}

function buildSession(q: URLSearchParams, s: ReturnType<typeof useLearner.getState>): { title: string; items: Item[]; note?: string } {
  const n = Math.max(1, Math.min(20, parseInt(q.get('n') ?? '8', 10) || 8));
  const mode = q.get('mode') ?? (q.get('themes') ? 'themes' : 'mixed');
  const rating = Math.max(700, Math.min(1700, s.skill.tactics?.est ?? s.profile.rating ?? 1100));
  const seen = s.items;
  const P = (p: Puzzle, o: Partial<Item> = {}): Item => ({ key: p.id, kind: 'puzzle', concept: conceptOf(p), unfamiliar: true, showTheme: false, source: 'practice', difficulty: p.rating, puzzle: p, ...o });
  if (mode === 'themes') {
    const themes = (q.get('themes') ?? '').split(',').filter(Boolean);
    const concept = q.get('concept') ?? undefined;
    if (themes.includes('opening-principles')) {
      return { title: 'Opening principles', items: pickQuiet(n, true).map((x) => ({ key: x.id, kind: 'opening', concept: concept ?? 'opening.development', unfamiliar: true, showTheme: true, source: 'practice', quiet: x })) };
    }
    if (themes.includes('quiet')) {
      return { title: 'Quiet positions: find a sound move', items: pickQuiet(n, 'late').map((x) => ({ key: x.id, kind: 'opening', concept: concept ?? 'activity.worst-piece', unfamiliar: true, showTheme: true, source: 'practice', quiet: x })) };
    }
    if (themes.includes(BLUNDER_CHECK_THEME)) {
      const credit = concept && bankCovers(concept, BLUNDER_CHECK_THEME) ? concept : 'awareness.blunder-check';
      return { title: 'Is this move safe?', items: pickPuzzles({ n, rating, seen, needPre: true }).map((p) => P(p, { kind: 'blunder', concept: credit, key: `bl-${p.id}` })) };
    }
    if (themes.includes(DETECT_THEME)) {
      return { title: 'Tactic or no tactic?', items: detectItems(n, concept && bankCovers(concept, DETECT_THEME) ? concept : 'calc.ghosts', 'practice', { rating, seen }) };
    }
    if (themes.includes(TRADE_UNEVEN_THEME) || themes.includes(TRADE_THEME)) {
      const uneven = themes.includes(TRADE_UNEVEN_THEME);
      const first = pickTrades({ n, uneven, seen });
      const rest = uneven && first.length < n ? pickTrades({ n: n - first.length, seen, exclude: new Set(first.map((t) => t.id)) }) : [];
      const credit = (theme: string) => (concept && bankCovers(concept, theme) ? concept : 'planning.trades');
      return { title: uneven ? 'Trade or keep, when material is uneven' : 'Trade or keep?',
        items: [...first.map((t) => tradeItem(t, credit(uneven ? TRADE_UNEVEN_THEME : TRADE_THEME), 'practice', seen)), ...rest.map((t) => tradeItem(t, 'planning.trades', 'practice', seen))],
        note: uneven ? `In ${first.length === n ? 'each of these positions' : `${first.length} of these positions`} one side is at least ${UNEVEN_MATERIAL} points ahead${rest.length ? '; the rest are level and count towards trading in general' : ''}. Being ahead is a reason to exchange, but not every exchange is right: the engine prefers keeping the pieces on in many of them.` : undefined };
    }
    if (themes.includes(PAWN_MOVE_THEME)) {
      const credit = concept && bankCovers(concept, PAWN_MOVE_THEME) ? concept : 'planning.irreversible';
      return { title: 'Is this pawn move safe?', items: pickPawnMoves({ n, seen }).map((p) => pawnItem(p, credit, 'practice', seen)) };
    }
    const adv = themes.find(isAdvDrill);
    if (adv) {
      const items = advItems(adv, n, concept && bankCovers(concept, adv) ? concept : ADV_CONCEPT[adv], 'practice', { rating, seen });
      return { title: ADV_LABEL[adv], items, note: items.length < n ? `Only ${items.length} verified positions exist for this drill so far.` : ADV_NOTE[adv] };
    }
    const psac = themes.find(isPsacDrill);
    if (psac) {
      const items = psacItems(psac, n, concept && bankCovers(concept, psac) ? concept : PSAC_CONCEPT[psac], 'practice', { rating, seen });
      return { title: PSAC_LABEL[psac], items, note: items.length < n ? `Only ${items.length} verified positions exist for this drill so far.` : PSAC_NOTE[psac] };
    }
    const prac = themes.find(isPracDrill);
    if (prac) {
      const items = pracItems(prac, n, concept && bankCovers(concept, prac) ? concept : PRAC_CONCEPT[prac], 'practice', { rating, seen });
      return { title: PRAC_LABEL[prac], items, note: items.length < n ? `Only ${items.length} verified positions exist for this drill so far.` : PRAC_NOTE[prac] };
    }
    if (themes.includes(CLOCK_THEME)) {
      const c = concept && bankCovers(concept, CLOCK_THEME) ? concept : 'practical.clock';
      const items = clockItems(n, c, 'practice', { seen });
      return { title: CLOCK_LABEL, items, note: `Every position is from a game the engine played against itself, and each was used in the fourth-stage drill “One move, or several?”. There you named the kind. Here you play a move, and the clock stops when you make it. A routine position should take about ${CLOCK_BUDGET.routine} seconds or less, and a critical one at least ${CLOCK_BUDGET.critical}: these are rules of thumb for a slow game, not measurements.` };
    }
    if (themes.includes(PREVENT_THEME)) {
      const items = preventItems(n, concept && bankCovers(concept, PREVENT_THEME) ? concept : 'planning.prevent-plan', 'practice', { seen });
      return { title: PREVENT_LABEL, items, note: `${items.length < n ? `Only ${items.length} verified positions exist for this drill so far. ` : ''}${PREVENT_NOTE}` };
    }
    if (themes.includes(TURN_THEME)) {
      const items = turnItems(n, concept && bankCovers(concept, TURN_THEME) ? concept : 'analysis.model-game', 'practice', { seen });
      return { title: TURN_LABEL, items, note: `${items.length < n ? `Only ${items.length} verified stretches exist for this drill so far. ` : ''}${TURN_NOTE}` };
    }
    if (themes.includes(TRANSPOSE_THEME)) {
      const items = transposeItems(n, concept && bankCovers(concept, TRANSPOSE_THEME) ? concept : 'opening.repertoire', 'practice', { seen });
      return { title: TRANSPOSE_LABEL, items, note: TRANSPOSE_NOTE };
    }
    if (themes.includes(EDGE_THEME)) {
      const items = edgeItems(n, concept && bankCovers(concept, EDGE_THEME) ? concept : 'evaluation.small-edge', 'practice', { seen });
      return { title: EDGE_LABEL, items, note: `${items.length < n ? `Only ${items.length} verified positions exist for this drill so far. ` : ''}${EDGE_NOTE}` };
    }
    if (themes.includes(LEAN_THEME)) {
      const items = leanItems(n, concept && bankCovers(concept, LEAN_THEME) ? concept : 'self.biases', 'practice', { rating, seen });
      return { title: LEAN_LABEL, items, note: LEAN_NOTE };
    }
    if (themes.includes(SHORT_THEME)) {
      const items = shortItems(n, concept && bankCovers(concept, SHORT_THEME) ? concept : 'analysis.engine', 'practice', { seen });
      return { title: SHORT_LABEL, items, note: `${items.length < n ? `Only ${items.length} verified positions exist for this drill so far. ` : ''}${SHORT_NOTE}` };
    }
    if (themes.includes(COMP_KEPT_THEME)) {
      const items = compKeptItems(n, concept && bankCovers(concept, COMP_KEPT_THEME) ? concept : 'evaluation.unrecovered', 'practice', { seen });
      return { title: COMP_KEPT_LABEL, items, note: `${items.length < n ? `Only ${items.length} verified positions exist for this drill so far. ` : ''}${COMP_KEPT_NOTE}` };
    }
    if (themes.includes(RESIST_THEME)) {
      const items = resistItems(n, concept && bankCovers(concept, RESIST_THEME) ? concept : 'practical.inferior', 'practice', { seen });
      return { title: RESIST_LABEL, items, note: `${items.length < n ? `Only ${items.length} verified positions exist for this drill so far. ` : ''}${RESIST_NOTE}` };
    }
    if (themes.includes(FIRST_THEME)) {
      const items = firstItems(n, concept && bankCovers(concept, FIRST_THEME) ? concept : 'planning.move-order', 'practice', { seen });
      return { title: FIRST_LABEL, items, note: `${items.length < n ? `Only ${items.length} verified positions exist for this drill so far. ` : ''}${FIRST_NOTE}` };
    }
    if (themes.includes(DEEP_THEME)) {
      const items = deepItems(n, concept && bankCovers(concept, DEEP_THEME) ? concept : 'calc.deep', 'practice', { seen });
      return { title: DEEP_LABEL, items, note: `${items.length < n ? `Only ${items.length} verified positions exist for this drill so far. ` : ''}${DEEP_NOTE}` };
    }
    const xpt = themes.find(isExpertDrill);
    if (xpt) {
      const items = expertItems(xpt, n, concept && bankCovers(concept, xpt) ? concept : EXPERT_CONCEPT[xpt], 'practice', { rating, seen });
      return { title: EXPERT_LABEL[xpt], items, note: `${items.length < n ? `Only ${items.length} verified positions exist for this drill so far. ` : ''}${EXPERT_NOTE[xpt]}` };
    }
    const mas = themes.find(isMasterDrill);
    if (mas) {
      const items = masterItems(mas, n, concept && bankCovers(concept, mas) ? concept : MASTER_CONCEPT[mas], 'practice', { rating, seen });
      return { title: MASTER_LABEL[mas], items, note: `${items.length < n ? `Only ${items.length} verified positions exist for this drill so far. ` : ''}${mas === 'master-moves' ? `From ${masterGameCount(mas)} published games` : `The games: ${masterGamesText(mas)}`}. ${MASTER_NOTE}` };
    }
    const frm = themes.find(isFormTheme);
    if (frm) {
      const items = formItems(frm, n, concept && bankCovers(concept, frm) ? concept : FORM_CONCEPT[frm], 'practice', { seen });
      return { title: FORM_LABEL[frm], items, note: items.length < n ? `Only ${items.length} verified positions exist for this drill so far.` : FORM_NOTE(frm) };
    }
    const evl = themes.find(isEvalTheme);
    if (evl) {
      const items = evalItems(evl, n, concept && bankCovers(concept, evl) ? concept : EVAL_CONCEPT[evl], 'practice', { rating, seen });
      return { title: EVAL_LABEL[evl], items, note: items.length < n ? `Only ${items.length} verified positions exist for this drill so far.` : EVAL_NOTE[evl] };
    }
    const dfd = themes.find(isDefendDrill);
    if (dfd) {
      const items = defendItems(dfd, n, concept && bankCovers(concept, dfd) ? concept : DEFEND_CONCEPT[dfd], 'practice', { rating, seen });
      return { title: DEFEND_LABEL[dfd], items, note: items.length < n ? `Only ${items.length} verified positions exist for this drill so far.` : DEFEND_NOTE[dfd] };
    }
    const atk = themes.find(isAttackDrill);
    if (atk) {
      const items = attackItems(atk, n, concept && bankCovers(concept, atk) ? concept : ATTACK_CONCEPT[atk], 'practice', { rating, seen });
      return { title: ATTACK_LABEL[atk], items, note: items.length < n ? `Only ${items.length} verified positions exist for this drill so far.` : ATTACK_NOTE[atk] };
    }
    const strat = themes.find(isStrategyTheme);
    if (strat) {
      const items = strategyItems(strat, n, concept && bankCovers(concept, strat) ? concept : STRATEGY_CONCEPT[strat], 'practice', { seen });
      return { title: STRATEGY_LABEL[strat], items, note: items.length < n ? `Only ${items.length} verified positions exist for this drill so far.` : STRATEGY_NOTE[strat] };
    }
    const calc = themes.find(isCalcTheme);
    if (calc) {
      const items = calcItems(calc, n, concept && bankCovers(concept, calc) ? concept : CALC_CONCEPT[calc], 'practice', { rating, seen });
      return { title: CALC_LABEL[calc], items, note: items.length < n ? `Only ${items.length} verified positions exist for this drill so far.` : CALC_NOTE[calc] };
    }
    // positions tagged with the idea itself come first; related themes only fill the set if the bank runs short
    const own = concept ? themes.filter((t) => (CONCEPT_THEMES[concept] ?? []).includes(t)) : [];
    const first = own.length && own.length < themes.length ? pickPuzzles({ themes: own, n, rating, seen }) : [];
    const ps = [...first, ...(first.length < n ? pickPuzzles({ themes, n: n - first.length, rating, seen, exclude: new Set(first.map((p) => p.id)) }) : [])];
    const ownCount = ps.filter((p) => p.themes.some((t) => own.includes(t))).length;
    const filled = own.length > 0 && ownCount < ps.length;
    return { title: themes.map(themeLabel).join(', '), items: ps.map((p) => P(p, { showTheme: true, unfamiliar: !seen[p.id], concept: concept && bankCovers(concept, p.themes) ? concept : conceptOf(p) })),
      note: ps.length < n ? `Only ${ps.length} verified positions exist for this theme so far.` : filled ? `This set has ${ownCount} position${ownCount === 1 ? '' : 's'} for ${own.map(themeLabel).join(', ')}; the rest comes from related themes and is credited to those.` : undefined };
  }
  if (mode === 'detect') return { title: 'Tactic or no tactic?', items: detectItems(n, 'calc.ghosts', 'practice', { rating, seen }) };
  if (mode === 'blunder') return { title: 'Blunder check', items: pickPuzzles({ n, rating, seen, needPre: true }).map((p) => P(p, { kind: 'blunder', concept: 'awareness.blunder-check', key: `bl-${p.id}` })) };
  if (mode === 'visualise') return { title: 'Visualisation', items: pickPuzzles({ n, rating: rating + 150, seen, minMoves: 3 }).map((p) => P(p, { kind: 'visualise', concept: 'calc.visualise', source: 'calc', key: `vis-${p.id}` })) };
  if (mode === 'opening') return { title: 'Opening principles', items: pickQuiet(n, true).map((x) => ({ key: x.id, kind: 'opening', concept: 'opening.development', unfamiliar: true, showTheme: true, source: 'practice', quiet: x })) };
  if (mode === 'review') {
    const due = dueConcepts(s).slice(0, 6);
    const items: Item[] = [];
    const used = new Set<string>();
    for (const d of due) {
      const themes = CONCEPT_THEMES[d.concept] ?? [];
      if (themes.includes('opening-principles')) { for (const x of pickQuiet(1, true, used)) { used.add(x.id); items.push({ key: `${d.concept}-${x.id}`, kind: 'opening', concept: d.concept, unfamiliar: true, showTheme: true, source: 'review', quiet: x }); } continue; }
      if (themes.includes(BLUNDER_CHECK_THEME)) { for (const p of pickPuzzles({ n: 2, rating, seen, needPre: true, exclude: used })) { used.add(p.id); items.push(P(p, { kind: 'blunder', concept: d.concept, source: 'review', key: `${d.concept}-bl-${p.id}` })); } continue; }
      if (themes.includes('quiet')) { for (const x of pickQuiet(2, false, used)) { used.add(x.id); items.push({ key: `${d.concept}-${x.id}`, kind: 'opening', concept: d.concept, unfamiliar: true, showTheme: true, source: 'review', quiet: x }); } continue; }
      if (themes.includes(DETECT_THEME)) { for (const it of detectItems(2, d.concept, 'review', { rating, seen, exclude: used })) { used.add(it.puzzle?.id ?? it.quiet!.id); items.push({ ...it, key: `${d.concept}-${it.key}` }); } continue; }
      if (themes.includes(TRADE_THEME) || themes.includes(TRADE_UNEVEN_THEME)) { for (const t of pickTrades({ n: 2, uneven: themes.includes(TRADE_UNEVEN_THEME), seen, exclude: used })) { used.add(t.id); items.push({ ...tradeItem(t, d.concept, 'review', seen), key: `${d.concept}-${t.id}` }); } continue; }
      if (themes.includes(PAWN_MOVE_THEME)) { for (const p of pickPawnMoves({ n: 2, seen, exclude: used })) { used.add(p.id); items.push({ ...pawnItem(p, d.concept, 'review', seen), key: `${d.concept}-${p.id}` }); } continue; }
      const adv = themes.find(isAdvDrill);
      if (adv) { for (const it of advItems(adv, 2, d.concept, 'review', { rating, seen, exclude: used })) { used.add(it.puzzle?.id ?? it.key); items.push({ ...it, key: `${d.concept}-${it.key}` }); } continue; }
      const psac = themes.find(isPsacDrill);
      if (psac) { for (const it of psacItems(psac, 2, d.concept, 'review', { rating, seen, exclude: used })) { used.add(it.puzzle?.id ?? it.key); items.push({ ...it, key: `${d.concept}-${it.key}` }); } continue; }
      const prac = themes.find(isPracDrill);
      if (prac) { for (const it of pracItems(prac, 2, d.concept, 'review', { rating, seen, exclude: used })) { used.add(it.puzzle?.id ?? it.key); items.push({ ...it, key: `${d.concept}-${it.key}` }); } continue; }
      const xpt = themes.find(isExpertDrill);
      if (xpt) { for (const it of expertItems(xpt, 2, d.concept, 'review', { rating, seen, exclude: used })) { used.add(it.puzzle?.id ?? it.key); items.push({ ...it, key: `${d.concept}-${it.key}` }); } continue; }
      const mas = themes.find(isMasterDrill);
      if (mas) { for (const it of masterItems(mas, 2, d.concept, 'review', { rating, seen, exclude: used })) { used.add(it.puzzle?.id ?? it.key); items.push({ ...it, key: `${d.concept}-${it.key}` }); } continue; }
      const frm = themes.find(isFormTheme);
      if (frm) { for (const it of formItems(frm, 2, d.concept, 'review', { seen, exclude: used })) { used.add(it.puzzle?.id ?? it.key); items.push({ ...it, key: `${d.concept}-${it.key}` }); } continue; }
      const evl = themes.find(isEvalTheme);
      if (evl) { for (const it of evalItems(evl, 2, d.concept, 'review', { rating, seen, exclude: used })) { used.add(it.puzzle?.id ?? it.key); items.push({ ...it, key: `${d.concept}-${it.key}` }); } continue; }
      const dfd = themes.find(isDefendDrill);
      if (dfd) { for (const it of defendItems(dfd, 2, d.concept, 'review', { rating, seen, exclude: used })) { used.add(it.puzzle?.id ?? it.key); items.push({ ...it, key: `${d.concept}-${it.key}` }); } continue; }
      const atk = themes.find(isAttackDrill);
      if (atk) { for (const it of attackItems(atk, 2, d.concept, 'review', { rating, seen, exclude: used })) { used.add(it.puzzle?.id ?? it.key); items.push({ ...it, key: `${d.concept}-${it.key}` }); } continue; }
      const strat = themes.find(isStrategyTheme);
      if (strat) { for (const it of strategyItems(strat, 2, d.concept, 'review', { seen, exclude: used })) { used.add(it.key); items.push({ ...it, key: `${d.concept}-${it.key}` }); } continue; }
      const calc = themes.find(isCalcTheme);
      if (calc) { for (const it of calcItems(calc, 2, d.concept, 'review', { rating, seen, exclude: used })) { used.add(it.puzzle!.id); items.push({ ...it, key: `${d.concept}-${it.key}` }); } continue; }
      const ps = themes.length ? pickPuzzles({ themes, n: 2, rating, seen, exclude: used }) : [];
      if (ps.length) { for (const p of ps) { used.add(p.id); items.push(P(p, { concept: d.concept, source: 'review', key: `${d.concept}-${p.id}` })); } continue; }
      const lesson = lessonsForConcept(d.concept)[0];
      const rv = lesson?.steps.find((st) => st.kind === 'review') as ReviewStep | undefined;
      const c = CONCEPT_BY_ID[d.concept];
      items.push({ key: `recall-${d.concept}`, kind: 'recall', concept: d.concept, unfamiliar: false, showTheme: true, source: 'review', recall: { title: c?.name ?? d.concept, question: `Explain in your own words: ${c?.name ?? d.concept}. When does it matter, and what do you look for on the board?`, answer: rv?.principle ?? c?.blurb ?? '', points: rv?.points ?? [], lessonId: lesson?.id } });
    }
    return { title: 'Spaced review', items, note: due.length ? undefined : 'Nothing is due for review right now.' };
  }
  if (mode === 'assessment' && q.get('stage') === '2') {
    // Stage 2: the ideas of that stage that a drill can test. Openings and endgames are tested where they are practised.
    const used = new Set<string>();
    const take = (ps: Puzzle[]) => { ps.forEach((p) => used.add(p.id)); return ps; };
    const own = (p: Puzzle) => Object.keys(CONCEPT_THEMES).find((c) => (CONCEPT_BY_ID[c]?.band ?? 1) === 2 && CONCEPT_THEMES[c].includes(mainTheme(p))) ?? conceptOf(p);
    const A = (i: Item): Item => ({ ...i, source: 'assessment', stage: 2, showTheme: false });
    const tactics = take(pickPuzzles({ themes: ADVANCED_DRILL_THEMES, n: 4, rating: rating + 100, seen, exclude: used }));
    const positional = take(pickPuzzles({ themes: POSITIONAL_DRILL_THEMES, n: 3, rating, seen, exclude: used }));
    const blunder = take(pickPuzzles({ n: 1, rating, seen, needPre: true, exclude: used }));
    const vis = take(pickPuzzles({ n: 1, rating: rating + 150, seen, minMoves: 3, exclude: used }));
    const items: Item[] = [
      ...tactics.map((p) => A(P(p, { concept: own(p) }))),
      ...detectItems(2, 'planning.threats', 'assessment', { rating, seen, exclude: used }).map(A),
      ...positional.map((p) => A(P(p, { concept: own(p) }))),
      ...pickTrades({ n: 2, seen }).map((t) => A(tradeItem(t, 'planning.trades', 'assessment', seen))),
      ...pickPawnMoves({ n: 1, seen }).map((p) => A(pawnItem(p, 'planning.irreversible', 'assessment', seen))),
      ...blunder.map((p) => A(P(p, { kind: 'blunder', concept: 'awareness.blunder-check', key: `bl-${p.id}` }))),
      ...vis.map((p) => A(P(p, { kind: 'visualise', concept: 'calc.visualise', key: `vis-${p.id}` }))),
    ];
    return { title: 'Stage check: 1200 to 1400', items,
      note: 'Fourteen questions on the tactics, structures and decisions of this stage, with the theme hidden. Answer without hints if you can: this session is weighted more heavily than ordinary practice. Opening lines and endgames are checked where you practise them, in the Opening Academy and the Endgame Academy.' };
  }
  if (mode === 'assessment' && q.get('stage') === '3') {
    // Stage 3: four questions from each of the four modules a drill can test. Endgames are tested where they are played out.
    const used = new Set<string>();
    const A = (xs: Item[]): Item[] => xs.map((i) => { used.add(i.puzzle?.id ?? i.key); return { ...i, source: 'assessment', stage: 3, showTheme: false }; });
    const o = { rating, seen, exclude: used };
    const calc = (t: CalcTheme, k: number) => A(calcItems(t, k, CALC_CONCEPT[t], 'assessment', o));
    const strat = (t: StrategyTheme, k: number) => A(strategyItems(t, k, STRATEGY_CONCEPT[t], 'assessment', o));
    const items: Item[] = [
      ...calc('candidates', 2), ...calc('poisoned-capture', 1), ...calc('evaluate', 1),
      ...strat('judge', 2), ...strat('structure-iqp', 1), ...strat('structure-majority', 1),
      ...A(attackItems(ATTACK_MIXED_THEME, 3, ATTACK_CONCEPT[ATTACK_MIXED_THEME], 'assessment', o)), ...A(attackItems(SAC_THEME, 1, ATTACK_CONCEPT[SAC_THEME], 'assessment', o)),
      ...A(defendItems(DEFEND_MIXED_THEME, 3, DEFEND_CONCEPT[DEFEND_MIXED_THEME], 'assessment', o)), ...A(defendItems(TAKE_THEME, 1, DEFEND_CONCEPT[TAKE_THEME], 'assessment', o)),
    ];
    return { title: 'Stage check: 1400 to 1600', items,
      note: 'Sixteen questions, four from each of calculation, strategy, attack and defence. Within each group the kind of answer is not named. Answer without hints if you can: this session is weighted more heavily than ordinary practice. The endgames of this stage are checked where you play them out, in the Endgame Academy.' };
  }
  if (mode === 'assessment' && q.get('stage') === '4') {
    // Stage 4: four questions from each of the five modules a drill can test. Endgames are tested where they are played out.
    const used = new Set<string>();
    const A = (xs: Item[]): Item[] => xs.map((i) => { used.add(i.puzzle?.id ?? i.key); return { ...i, source: 'assessment', stage: 4, showTheme: false }; });
    const o = { rating, seen, exclude: used };
    const ev = (t: EvalTheme, k: number) => A(evalItems(t, k, EVAL_CONCEPT[t], 'assessment', o));
    const fm = (t: FormTheme, k: number) => A(formItems(t, k, FORM_CONCEPT[t], 'assessment', o));
    const ad = (t: AdvDrill, k: number) => A(advItems(t, k, ADV_CONCEPT[t], 'assessment', o));
    const ps = (t: PsacDrill, k: number) => A(psacItems(t, k, PSAC_CONCEPT[t], 'assessment', o));
    const pr = (t: PracDrill, k: number) => A(pracItems(t, k, PRAC_CONCEPT[t], 'assessment', o));
    // two formations, chosen afresh each time, so that the plan questions are not always from the same structure
    const plans = PLAN_THEMES.map((t) => ({ t, r: Math.random() })).sort((x, y) => x.r - y.r).slice(0, 2).map((x) => x.t);
    const items: Item[] = [
      ...ev('judge-pieces', 1), ...ev('keep-advantage', 1), ...ev('compensation', 1), ...ev('plan-mixed', 1),
      ...fm(CENTRE_THEME, 1), ...fm(BREAK_TIMING_THEME, 1), ...plans.flatMap((t) => fm(t, 1)),
      ...ad(ADV_MIXED_THEME, 3), ...ad(TEMPT_THEME, 1),
      ...ps('psac-sound', 2), ...ps('psac-lasting', 1), ...ps('psac-restricted', 1),
      ...pr('prac-critical', 1), ...pr('prac-cash', 1), ...pr('prac-hold', 1), ...pr('prac-unbal', 1),
    ];
    return { title: 'Stage check: 1600 to 1800', items,
      note: 'Twenty questions, four from each of evaluation, pawn structures, advanced tactics, positional sacrifices and practical decisions. Answer without hints if you can: this session is weighted more heavily than ordinary practice. The endgames of this stage are checked where you play them out, in the Endgame Academy.' };
  }
  if (mode === 'assessment' && q.get('stage') === '5') {
    // Stage 5: one question on each idea of expert strategy, eight on calculation and defence, four on preparation and the clock.
    // Endgames are tested where they are played out.
    const used = new Set<string>();
    const A = (xs: Item[]): Item[] => xs.map((i) => { used.add(i.puzzle?.id ?? i.key); return { ...i, source: 'assessment', stage: 5, showTheme: false }; });
    const o = { rating, seen, exclude: used };
    const xp = (t: ExpertDrill, k: number) => A(expertItems(t, k, EXPERT_CONCEPT[t], 'assessment', o));
    const items: Item[] = [
      ...MASTER_DRILLS.filter((t) => t !== 'master-moves').flatMap((t) => A(masterItems(t, 1, MASTER_CONCEPT[t], 'assessment', o))),
      ...xp('expert-order', 2), ...xp('expert-resource', 2), ...xp('expert-retake', 1), ...xp('expert-tension', 2), ...xp('expert-swap', 1),
      ...A(formItems('plan-iqp', 2, 'opening.preparation', 'assessment', o)),
      ...A(clockItems(2, 'practical.clock', 'assessment', o)),
    ];
    return { title: 'Stage check: 1800 to 2000', items,
      note: 'Twenty questions: one on each of the eight ideas of expert strategy, from the published games; eight on calculation and defence; two on the plans of the isolated-pawn middlegame of the preparation lesson; and two with a clock running. Answer without hints if you can: this session is weighted more heavily than ordinary practice. The endgames of this stage are checked where you play them out, in the Endgame Academy.' };
  }
  if (mode === 'assessment' && q.get('stage') === '7') {
    // Stage 7: eight questions on evaluation at the margin, four on what a short search missed, eight yes-or-no decisions.
    const used = new Set<string>();
    const A = (xs: Item[]): Item[] => xs.map((i) => { used.add(i.puzzle?.id ?? i.key); return { ...i, source: 'assessment', stage: 7, showTheme: false }; });
    const o = { rating, seen, exclude: used };
    const items: Item[] = [
      ...A(compKeptItems(4, 'evaluation.unrecovered', 'assessment', o)), ...A(edgeItems(4, 'evaluation.small-edge', 'assessment', o)),
      ...A(shortItems(4, 'analysis.engine', 'assessment', o)),
      ...A(leanItems(8, 'self.biases', 'assessment', o)),
    ];
    return { title: 'Stage check: 2200 to 2400+', items,
      note: 'Twenty questions: four positions a pawn or more behind in which one move keeps the compensation, four small advantages that one move keeps, four positions in which a short search plays the wrong move, and eight yes-or-no decisions, one of each of the eight questions. Answer without hints if you can: this session is weighted more heavily than ordinary practice. The yes-or-no positions are those of earlier stages, as in the lesson on personal biases; everything else was found for this stage.' };
  }
  if (mode === 'assessment' && q.get('stage') === '6') {
    // Stage 6: seven questions on calculation at depth, seven on imbalance and transformation, six on analysis and preparation.
    const used = new Set<string>();
    const A = (xs: Item[]): Item[] => xs.map((i) => { used.add(i.puzzle?.id ?? i.key); return { ...i, source: 'assessment', stage: 6, showTheme: false }; });
    const o = { rating, seen, exclude: used };
    const items: Item[] = [
      ...A(deepItems(4, 'calc.deep', 'assessment', o)), ...A(firstItems(3, 'planning.move-order', 'assessment', o)),
      ...A(psacItems('psac-pawn', 2, 'imbalance.wings', 'assessment', o)), ...A(psacItems('psac-exchange', 2, 'sacrifice.strategic-exchange', 'assessment', o)),
      ...A(preventItems(3, 'planning.prevent-plan', 'assessment', o)),
      ...A(turnItems(2, 'analysis.model-game', 'assessment', o)), ...A(transposeItems(2, 'opening.repertoire', 'assessment', o)), ...A(resistItems(2, 'practical.inferior', 'assessment', o)),
    ];
    return { title: 'Stage check: 2000 to 2200', items,
      note: 'Twenty questions: four deep calculations and three on move order; four positional sacrifices and three on stopping a plan; two turning moves to find, two openings to name after a transposition, and two worse positions to hold. Answer without hints if you can: this session is weighted more heavily than ordinary practice. The sacrifice questions use the positions of the fourth stage, as the lessons of this stage do; everything else was found for this stage.' };
  }
  if (mode === 'assessment') {
    const a = pickPuzzles({ n: 8, rating, seen }); const used = new Set(a.map((p) => p.id));
    const b = pickPuzzles({ n: 2, rating, seen, needPre: true, exclude: used }); b.forEach((p) => used.add(p.id));
    const c = pickPuzzles({ n: 2, rating: rating + 150, seen, minMoves: 3, exclude: used });
    return { title: 'Stage check', note: 'Answer without hints if you can. This session is weighted more heavily than ordinary practice.', items: [
      ...a.map((p) => P(p, { source: 'assessment' })), ...b.map((p) => P(p, { kind: 'blunder', concept: 'awareness.blunder-check', key: `bl-${p.id}`, source: 'assessment' })),
      ...c.map((p) => P(p, { kind: 'visualise', concept: 'calc.visualise', key: `vis-${p.id}`, source: 'assessment' })) ] };
  }
  return { title: 'Mixed tactics', items: pickPuzzles({ n, rating, seen }).map((p) => P(p)) };
}

function Drill() {
  const [q] = useSearchParams();
  // an opening line is practised in the Opening Academy, where each move comes with its reason
  const line = (q.get('themes') ?? '').split(',').find((t) => t.startsWith(OPENING_LINE_PREFIX));
  const study = line ? openingOfTheme(line) : undefined;
  // an endgame idea of stage 2 is practised in the Endgame Academy, played out against the engine
  const drill = (q.get('themes') ?? '').split(',').map(endgameOfTheme).find(Boolean);
  if (drill) return <Navigate to={`/endgames/train/${drill.id}`} replace />;
  return line ? <Navigate to={`/openings/${line.slice(OPENING_LINE_PREFIX.length)}?quiz=${study?.mainSide ?? 'w'}`} replace /> : <DrillSession />;
}

function DrillSession() {
  useTimeLog('practice');
  const [q] = useSearchParams();
  const nav = useNavigate();
  const record = useLearner((s) => s.record);
  const seeItem = useLearner((s) => s.seeItem);
  const evidence = useLearner((s) => s.evidence);
  const [round, setRound] = useState(0);
  // the session is fixed when it starts; results recorded during it must not reshuffle it
  const session = useMemo(() => buildSession(q, useLearner.getState()), [q, round]); // eslint-disable-line react-hooks/exhaustive-deps
  const [idx, setIdx] = useState(0);
  const [results, setResults] = useState<(ItemResult | null)[]>([]);
  const startRef = useRef(Date.now());
  const item = session.items[idx];
  const finished = idx >= session.items.length;

  const onResult = (r: ItemResult) => {
    if (!item || results[idx]) return;
    setResults((rs) => { const c = [...rs]; c[idx] = r; return c; });
    record({ concept: item.concept, source: item.source, ok: r.ok, firstTry: r.firstTry, hints: r.hints, unfamiliar: item.unfamiliar, ms: r.ms, itemId: item.key, difficulty: item.difficulty, category: conceptCategory(item.concept), ...(item.stage ? { stage: item.stage } : {}) });
    seeItem(item.puzzle?.id ?? item.quiet?.id ?? item.trade?.id ?? item.pawn?.id ?? item.judge?.id ?? item.brk?.id ?? item.sac?.id ?? item.comp?.id ?? item.key, r.ok);
  };
  const next = () => setIdx((i) => i + 1);
  const restart = () => { setIdx(0); setResults([]); setRound((r) => r + 1); startRef.current = Date.now(); };

  if (!session.items.length) {
    return (
      <div className="page"><PageHead eyebrow="Practice Arena" title={session.title} />
        <div className="empty">{session.note ?? 'No positions are available for this selection yet.'}<div style={{ marginTop: 12 }}><Link className="btn" to="/practice">Back to practice</Link></div></div>
      </div>
    );
  }
  if (finished) {
    const done = results.filter(Boolean) as ItemResult[];
    const ok = done.filter((r) => r.ok).length, unaided = done.filter((r) => r.ok && r.firstTry && r.hints === 0).length;
    const concepts = [...new Set(session.items.map((i) => i.concept))];
    return (
      <div className="page" data-testid="drill-summary">
        <PageHead eyebrow="Practice Arena" title={`${session.title}: session complete`} />
        <div className="grid cols-3" style={{ marginBottom: 16 }}>
          <div className="card kpi"><b>{ok}/{done.length}</b><span>solved</span></div>
          <div className="card kpi"><b>{unaided}</b><span>unaided on the first attempt</span></div>
          <div className="card kpi"><b>{Math.max(1, Math.round((Date.now() - startRef.current) / 60000))} min</b><span>time spent</span></div>
        </div>
        {session.items.some((i) => i.puzzle?.kind === 'clock') && (() => {
          const avg = (flat: boolean) => { const ms = session.items.map((i, k) => (i.puzzle?.kind === 'clock' && !!i.puzzle.flat === flat && results[k] ? results[k]!.ms : null)).filter((x): x is number => x !== null); return ms.length ? Math.round(ms.reduce((a, b) => a + b, 0) / ms.length / 1000) : null; };
          const routine = avg(true), critical = avg(false);
          return (
            <div className="card" style={{ marginBottom: 16 }} data-testid="clock-summary">
              <h3>Where your clock went</h3>
              <p className="small" style={{ margin: 0 }}>
                Routine positions: {routine === null ? 'none in this round' : `${routine} seconds each on average`}. Critical positions: {critical === null ? 'none in this round' : `${critical} seconds each on average`}.
                {' '}{routine !== null && critical !== null ? (critical > routine ? 'You spent more on the positions where one move decided, which is the right way round.' : 'You spent as much or more on the positions where several moves were equal. The aim is the other way round.') : ''}
                {' '}These times run until the position was solved, so a wrong first move makes them longer.
              </p>
            </div>
          );
        })()}
        <div className="card">
          <h3>What this tells us</h3>
          <p className="muted small">Mastery is judged from unaided answers on unfamiliar positions, repeated after a delay. A single good session moves the estimate, but cannot confirm retention.</p>
          <table className="table"><thead><tr><th>Idea</th><th>Level now</th><th>Why</th></tr></thead><tbody>
            {concepts.map((c) => { const m = conceptMastery(c, evidence); return <tr key={c}><td><b>{conceptName(c)}</b></td><td><span className="chip">{LEVEL_LABEL[m.level]}</span> <span className="tiny muted">{pct(m.score)}</span></td><td className="small muted">{m.why}</td></tr>; })}
          </tbody></table>
          <div className="row" style={{ marginTop: 14 }}>
            <button className="btn primary" onClick={restart}>Another round</button>
            <button className="btn" onClick={() => nav('/practice')}>Back to practice</button>
            <Link className="btn ghost" to="/">Home</Link>
          </div>
        </div>
      </div>
    );
  }
  const common = { onResult, onNext: next };
  return (
    <div className="page page-wide" data-testid="drill">
      <div className="row between" style={{ marginBottom: 12 }}>
        <div className="row"><Link to="/practice" className="btn sm ghost"><Icon name="left" size={14} /> Practice</Link><b>{session.title}</b><span className="muted small">{idx + 1} of {session.items.length}</span></div>
        <div className="session-dots" aria-label="Session progress">{session.items.map((it, i) => { const r = results[i]; return <i key={it.key} className={r ? (r.ok ? (r.firstTry && r.hints === 0 ? 'ok' : 'part') : 'no') : i === idx ? 'cur' : ''} />; })}</div>
      </div>
      {session.note && <div className="note" style={{ marginBottom: 12 }}>{session.note}</div>}
      <div key={`${round}-${item.key}`}>
        {item.kind === 'puzzle' && <PuzzlePlayer puzzle={item.puzzle!} showTheme={item.showTheme} prompt={item.prompt} {...common} nextLabel={idx + 1 === session.items.length ? 'Finish' : 'Next position'} />}
        {item.kind === 'detect' && <DetectItem puzzle={item.puzzle} quiet={item.quiet} {...common} />}
        {item.kind === 'blunder' && <BlunderItem puzzle={item.puzzle!} deep={item.deep} {...common} />}
        {item.kind === 'evaluate' && <EvaluateItem puzzle={item.puzzle!} {...common} />}
        {item.kind === 'capture' && <CaptureItem puzzle={item.puzzle!} safe={!!item.safe} {...common} />}
        {item.kind === 'visualise' && <VisualiseItem puzzle={item.puzzle!} {...common} />}
        {item.kind === 'opening' && <OpeningItem quiet={item.quiet!} {...common} />}
        {item.kind === 'recall' && <RecallItem {...item.recall!} {...common} />}
        {item.kind === 'trade' && <TradeItem trade={item.trade!} worse={item.worse} {...common} />}
        {item.kind === 'turn' && <TurnItem pos={item.turn!} {...common} />}
        {item.kind === 'transpose' && <TransposeItem pos={item.transpose!} {...common} />}
        {item.kind === 'judge' && <JudgeItem pos={item.judge!} structures={item.structures} lead={item.lead} {...common} />}
        {item.kind === 'comp' && <CompItem pos={item.comp!} {...common} />}
        {item.kind === 'centre' && <CentreItem pos={item.centre!} {...common} />}
        {item.kind === 'fbreak' && <FormBreakItem pos={item.fbreak!} {...common} />}
        {item.kind === 'break' && <BreakItem pos={item.brk!} {...common} />}
        {item.kind === 'sac' && <SacItem pos={item.sac!} {...common} />}
        {item.kind === 'take' && <TakeItem pos={item.take!} {...common} />}
        {item.kind === 'tempt' && <TemptItem pos={item.tempt!} {...common} />}
        {item.kind === 'psacq' && <PsacItem pos={item.psacq!} {...common} />}
        {item.kind === 'shut' && <ShutItem pos={item.shut!} {...common} />}
        {item.kind === 'crit' && <CritItem pos={item.crit!} {...common} />}
        {item.kind === 'cash' && <CashItem pos={item.cash!} {...common} />}
        {item.kind === 'asks' && <AsksItem pos={item.asks!} {...common} />}
        {item.kind === 'pawnmove' && <PawnMoveItem pos={item.pawn!} {...common} />}
      </div>
    </div>
  );
}

function Hub() {
  const s = useLearner();
  const due = dueConcepts(s);
  const withMastery = (t: string) => {
    const concept = Object.entries(CONCEPT_THEMES).find(([, ts]) => ts.includes(t))?.[0];
    return { t, concept, m: concept ? conceptMastery(concept, s.evidence) : null };
  };
  const themed = DRILL_THEMES.map(withMastery);
  const advanced = ADVANCED_DRILL_THEMES.map(withMastery);
  const positional = POSITIONAL_DRILL_THEMES.map(withMastery);
  const calc = CALC_THEMES.filter((t) => calcPool(t).length >= 8).map((t) => ({ t, concept: CALC_CONCEPT[t], m: conceptMastery(CALC_CONCEPT[t], s.evidence) }));
  const strategy = STRATEGY_THEMES.filter((t) => strategyPoolSize(t) >= 8).map((t) => ({ t, concept: STRATEGY_CONCEPT[t], m: conceptMastery(STRATEGY_CONCEPT[t], s.evidence) }));
  const attack = ATTACK_DRILLS.filter((t) => attackPoolSize(t) >= 8).map((t) => ({ t, concept: ATTACK_CONCEPT[t], m: conceptMastery(ATTACK_CONCEPT[t], s.evidence) }));
  const defend = DEFEND_DRILLS.filter((t) => defendPoolSize(t) >= 8).map((t) => ({ t, concept: DEFEND_CONCEPT[t], m: conceptMastery(DEFEND_CONCEPT[t], s.evidence) }));
  const evaluation = EVAL_THEMES.filter((t) => evalPoolSize(t) >= 8).map((t) => ({ t, concept: EVAL_CONCEPT[t], m: conceptMastery(EVAL_CONCEPT[t], s.evidence) }));
  const sacrifices = PSAC_DRILLS.filter((t) => psacPoolSize(t) >= 8).map((t) => ({ t, concept: PSAC_CONCEPT[t], m: conceptMastery(PSAC_CONCEPT[t], s.evidence) }));
  const experts = EXPERT_DRILLS.filter((t) => expertPoolSize(t) >= 8).map((t) => ({ t, concept: EXPERT_CONCEPT[t], m: conceptMastery(EXPERT_CONCEPT[t], s.evidence) }));
  const masters = MASTER_DRILLS.filter((t) => masterPoolSize(t) >= 8).map((t) => ({ t, concept: MASTER_CONCEPT[t], m: conceptMastery(MASTER_CONCEPT[t], s.evidence) }));
  const practical = PRAC_DRILLS.filter((t) => pracPoolSize(t) >= 8).map((t) => ({ t, concept: PRAC_CONCEPT[t], m: conceptMastery(PRAC_CONCEPT[t], s.evidence) }));
  const advTactics = ADV_DRILLS.filter((t) => advPoolSize(t) >= 8).map((t) => ({ t, concept: ADV_CONCEPT[t], m: conceptMastery(ADV_CONCEPT[t], s.evidence) }));
  const formations = FORM_THEMES.filter((t) => formPoolSize(t) >= 8).map((t) => ({ t, concept: FORM_CONCEPT[t], m: conceptMastery(FORM_CONCEPT[t], s.evidence) }));
  const attempts = s.evidence.filter((e) => e.source === 'practice' || e.source === 'review' || e.source === 'calc');
  const week = attempts.filter((e) => Date.now() - e.t < 7 * 86400000);
  return (
    <div className="page">
      <PageHead eyebrow="Practice Arena" title="Train what you have learned">
        Lessons explain an idea; practice shows whether you can use it. Everything here is recorded as evidence for your mastery profile, with more weight for unaided answers on positions you have not seen.
      </PageHead>
      {due.length > 0 && (
        <div className="card" style={{ marginBottom: 16, borderColor: 'var(--brass)' }}>
          <div className="row between">
            <div><h3 style={{ margin: 0 }}>{due.length} idea{due.length > 1 ? 's are' : ' is'} due for review</h3><p className="muted small" style={{ margin: 0 }}>{due.slice(0, 4).map((d) => d.name).join(' · ')}{due.length > 4 ? ' …' : ''}</p></div>
            <Link className="btn primary" to="/practice/drill?mode=review" data-testid="start-review">Start review</Link>
          </div>
        </div>
      )}
      <HubFinder />
      <div className="grid cols-3" style={{ marginBottom: 22 }}>
        {MODES.map((m) => (
          <Link key={m.id} to={m.to} className="tile" data-testid={`mode-${m.id}`}>
            <div className="row between"><span className="chip accent"><Icon name={m.icon} size={14} /> {m.count()} positions</span></div>
            <h3>{m.title}</h3><p>{m.text}</p>
          </Link>
        ))}
        <div className="card flat kpi" style={{ justifyContent: 'center' }}><b>{week.length}</b><span>practice answers in the last 7 days{week.length ? `, ${pct(week.filter((e) => e.ok).length / week.length)} correct` : ''}</span></div>
      </div>
      <h2>Pattern drills</h2>
      <p className="muted">One motif at a time, to build recognition. Because you know the theme in advance, these count for less than mixed practice.</p>
      <div className="grid cols-4" style={{ marginBottom: 22 }}>
        {themed.map(({ t, concept, m }) => (
          <Link key={t} to={`/practice/drill?themes=${t}${concept ? `&concept=${concept}` : ''}&n=8`} className="tile" data-testid={`theme-${t}`}>
            <h3>{themeLabel(t)}</h3>
            <p>{THEME_COUNTS[t]} positions</p>
            {m && <span className={`chip ${m.level === 'mastered' || m.level === 'proficient' ? 'good' : m.level === 'unseen' ? '' : 'key'}`}>{LEVEL_LABEL[m.level]}</span>}
          </Link>
        ))}
      </div>
      {advanced.length > 0 && (<>
        <h2>Combination patterns</h2>
        <p className="muted">The ideas from the tactical development module of the 1200–1400 stage. These are harder: most start with a sacrifice or a quiet move.</p>
        <div className="grid cols-4" style={{ marginBottom: 22 }} data-testid="advanced-themes">
          {advanced.map(({ t, concept, m }) => (
            <Link key={t} to={`/practice/drill?themes=${t}${concept ? `&concept=${concept}` : ''}&n=8`} className="tile" data-testid={`theme-${t}`}>
              <h3>{themeLabel(t)}</h3>
              <p>{THEME_COUNTS[t]} positions</p>
              {m && <span className={`chip ${m.level === 'mastered' || m.level === 'proficient' ? 'good' : m.level === 'unseen' ? '' : 'key'}`}>{LEVEL_LABEL[m.level]}</span>}
            </Link>
          ))}
        </div>
      </>)}
      {positional.length > 0 && (<>
        <h2>Positional play</h2>
        <p className="muted">The ideas from the positional foundations and planning modules of the 1200–1400 stage. In each position one quiet move, neither a capture nor a check, is clearly the best according to the engine, and the theme tells you what kind of move it is.</p>
        <div className="grid cols-4" style={{ marginBottom: 22 }} data-testid="positional-themes">
          {positional.map(({ t, concept, m }) => (
            <Link key={t} to={`/practice/drill?themes=${t}${concept ? `&concept=${concept}` : ''}&n=8`} className="tile" data-testid={`theme-${t}`}>
              <h3>{themeLabel(t)}</h3>
              <p>{THEME_COUNTS[t]} positions</p>
              {m && <span className={`chip ${m.level === 'mastered' || m.level === 'proficient' ? 'good' : m.level === 'unseen' ? '' : 'key'}`}>{LEVEL_LABEL[m.level]}</span>}
            </Link>
          ))}
        </div>
      </>)}
      {calc.length > 0 && (<>
        <h2>Calculation</h2>
        <p className="muted">The drills of the calculation module of the 1400–1600 stage. Each trains one habit of working a line out: listing candidates, following a forcing line to its end, counting what is left, looking one move further, and finding the only defence.</p>
        <div className="grid cols-4" style={{ marginBottom: 22 }} data-testid="calc-themes">
          {calc.map(({ t, concept, m }) => (
            <Link key={t} to={`/practice/drill?themes=${t}&concept=${concept}&n=${t === 'visualise' ? 6 : 8}`} className="tile" data-testid={`theme-${t}`}>
              <h3>{CALC_LABEL[t]}</h3>
              <p>{CALC_BLURB[t]}</p>
              <p className="tiny muted">{calcPool(t).length} positions</p>
              <span className={`chip ${m.level === 'mastered' || m.level === 'proficient' ? 'good' : m.level === 'unseen' ? '' : 'key'}`}>{LEVEL_LABEL[m.level]}</span>
            </Link>
          ))}
        </div>
      </>)}
      {strategy.length > 0 && (<>
        <h2>Middlegame strategy</h2>
        <p className="muted">The drills of the middlegame strategy module of the 1400–1600 stage. Nothing is to be won by force in these positions. You judge who stands better and why, and decide whether a pawn advance is ready or needs more preparation.</p>
        <div className="grid cols-4" style={{ marginBottom: 22 }} data-testid="strategy-themes">
          {strategy.map(({ t, concept, m }) => (
            <Link key={t} to={`/practice/drill?themes=${t}&concept=${concept}&n=8`} className="tile" data-testid={`theme-${t}`}>
              <h3>{STRATEGY_LABEL[t]}</h3>
              <p>{STRATEGY_BLURB[t]}</p>
              <p className="tiny muted">{strategyPoolSize(t)} positions</p>
              <span className={`chip ${m.level === 'mastered' || m.level === 'proficient' ? 'good' : m.level === 'unseen' ? '' : 'key'}`}>{LEVEL_LABEL[m.level]}</span>
            </Link>
          ))}
        </div>
      </>)}
      {attack.length > 0 && (<>
        <h2>Attacking chess</h2>
        <p className="muted">The drills of the attacking chess module of the 1400–1600 stage. In the first six the engine rates one attacking move at least half a pawn above every other, and the move wins no more than a pawn on the spot; in the last you decide whether a sacrifice in front of the king works.</p>
        <div className="grid cols-4" style={{ marginBottom: 22 }} data-testid="attack-themes">
          {attack.map(({ t, concept, m }) => (
            <Link key={t} to={`/practice/drill?themes=${t}&concept=${concept}&n=8`} className="tile" data-testid={`theme-${t}`}>
              <h3>{ATTACK_LABEL[t]}</h3>
              <p>{ATTACK_BLURB[t]}</p>
              <p className="tiny muted">{attackPoolSize(t)} positions</p>
              <span className={`chip ${m.level === 'mastered' || m.level === 'proficient' ? 'good' : m.level === 'unseen' ? '' : 'key'}`}>{LEVEL_LABEL[m.level]}</span>
            </Link>
          ))}
        </div>
      </>)}
      {defend.length > 0 && (<>
        <h2>Defensive chess</h2>
        <p className="muted">The drills of the defensive chess module of the 1400–1600 stage. In the first six you are under a real threat and the engine rates one move at least a pawn and a half above every other; they are sorted by the method of that move. In the last a piece has just been sacrificed, and you decide whether to take it.</p>
        <div className="grid cols-4" style={{ marginBottom: 22 }} data-testid="defend-themes">
          {defend.map(({ t, concept, m }) => (
            <Link key={t} to={`/practice/drill?themes=${t}&concept=${concept}&n=8`} className="tile" data-testid={`theme-${t}`}>
              <h3>{DEFEND_LABEL[t]}</h3>
              <p>{DEFEND_BLURB[t]}</p>
              <p className="tiny muted">{defendPoolSize(t)} {t === TAKE_THEME ? 'decisions' : 'positions'}{t === 'defend-return' ? ` and ${TAKES.length} take-or-leave decisions` : ''}</p>
              <span className={`chip ${m.level === 'mastered' || m.level === 'proficient' ? 'good' : m.level === 'unseen' ? '' : 'key'}`}>{LEVEL_LABEL[m.level]}</span>
            </Link>
          ))}
        </div>
      </>)}
      {evaluation.length > 0 && (<>
        <h2>Strategic evaluation</h2>
        <p className="muted">The drills of the strategic evaluation module of the 1600–1800 stage. Two ask for a judgement and two for a move. In none of them is material won by force: the question is what the position is worth, and what keeps it that way.</p>
        <div className="grid cols-4" style={{ marginBottom: 22 }} data-testid="eval-themes">
          {evaluation.map(({ t, concept, m }) => (
            <Link key={t} to={`/practice/drill?themes=${t}&concept=${concept}&n=8`} className="tile" data-testid={`theme-${t}`}>
              <h3>{EVAL_LABEL[t]}</h3>
              <p>{EVAL_BLURB[t]}</p>
              <p className="tiny muted">{evalPoolSize(t)} {t === 'compensation' ? 'decisions' : 'positions'}</p>
              <span className={`chip ${m.level === 'mastered' || m.level === 'proficient' ? 'good' : m.level === 'unseen' ? '' : 'key'}`}>{LEVEL_LABEL[m.level]}</span>
            </Link>
          ))}
        </div>
      </>)}
      {formations.length > 0 && (<>
        <h2>Pawn structures</h2>
        <p className="muted">The drills of the advanced pawn structures module of the 1600–1800 stage. Eight ask for the move a named structure calls for, one asks what kind of centre is on the board, and one asks whether a pawn break is ready.</p>
        <div className="grid cols-4" style={{ marginBottom: 22 }} data-testid="form-themes">
          {formations.map(({ t, concept, m }) => (
            <Link key={t} to={`/practice/drill?themes=${t}&concept=${concept}&n=8`} className="tile" data-testid={`theme-${t}`}>
              <h3>{FORM_LABEL[t]}</h3>
              <p>{FORM_BLURB[t]}</p>
              <p className="tiny muted">{formPoolSize(t)} {t === BREAK_TIMING_THEME ? 'decisions' : 'positions'}</p>
              <span className={`chip ${m.level === 'mastered' || m.level === 'proficient' ? 'good' : m.level === 'unseen' ? '' : 'key'}`}>{LEVEL_LABEL[m.level]}</span>
            </Link>
          ))}
        </div>
      </>)}
      {advTactics.length > 0 && (<>
        <h2>Advanced tactics and calculation</h2>
        <p className="muted">The drills of the advanced tactics module of the 1600–1800 stage. In all of them the obvious move is not the answer: the winning move is quiet, or comes before a recapture, or the opponent’s combination has a hole, or the defence needs two exact moves. One drill asks whether a move works against the best reply.</p>
        <div className="grid cols-4" style={{ marginBottom: 22 }} data-testid="adv-themes">
          {advTactics.map(({ t, concept, m }) => (
            <Link key={t} to={`/practice/drill?themes=${t}&concept=${concept}&n=8`} className="tile" data-testid={`theme-${t}`}>
              <h3>{ADV_LABEL[t]}</h3>
              <p>{ADV_BLURB[t]}</p>
              <p className="tiny muted">{advPoolSize(t)} {t === TEMPT_THEME ? 'decisions' : 'positions'}{t === 'adv-refute' && TEMPTS.length ? ` and ${TEMPTS.length} does-it-work decisions` : ''}</p>
              <span className={`chip ${m.level === 'mastered' || m.level === 'proficient' ? 'good' : m.level === 'unseen' ? '' : 'key'}`}>{LEVEL_LABEL[m.level]}</span>
            </Link>
          ))}
        </div>
      </>)}
      {sacrifices.length > 0 && (<>
        <h2>Positional sacrifices</h2>
        <p className="muted">The drills of the positional sacrifices module of the 1600–1800 stage. In all of them material is given and does not come back: a pawn for activity, a rook for a bishop or knight, material for the initiative, compensation that lasts without the queens, and the piece that is on the board and cannot play.</p>
        <div className="grid cols-4" style={{ marginBottom: 22 }} data-testid="psac-themes">
          {sacrifices.map(({ t, concept, m }) => (
            <Link key={t} to={`/practice/drill?themes=${t}&concept=${concept}&n=8`} className="tile" data-testid={`theme-${t}`}>
              <h3>{PSAC_LABEL[t]}</h3>
              <p>{PSAC_BLURB[t]}</p>
              <p className="tiny muted">{psacPoolSize(t)} {t === 'psac-sound' ? 'decisions' : 'positions'}</p>
              <span className={`chip ${m.level === 'mastered' || m.level === 'proficient' ? 'good' : m.level === 'unseen' ? '' : 'key'}`}>{LEVEL_LABEL[m.level]}</span>
            </Link>
          ))}
        </div>
      </>)}
      {practical.length > 0 && (<>
        <h2>Practical decisions</h2>
        <p className="muted">The drills of the practical decision-making module of the 1600–1800 stage. They are about choosing: between two moves of the same value, between taking and waiting, between thinking long and moving on. In each of them the engine’s count decides the answer, and the reasons are for you to find in the lines it shows.</p>
        <div className="grid cols-4" style={{ marginBottom: 22 }} data-testid="prac-themes">
          {practical.map(({ t, concept, m }) => (
            <Link key={t} to={`/practice/drill?themes=${t}&concept=${concept}&n=8`} className="tile" data-testid={`theme-${t}`}>
              <h3>{PRAC_LABEL[t]}</h3>
              <p>{PRAC_BLURB[t]}</p>
              <p className="tiny muted">{pracPoolSize(t)} {t === 'prac-cash' || t === 'prac-critical' || t === 'prac-asks' || t === 'prac-problems' ? 'decisions' : 'positions'}</p>
              <span className={`chip ${m.level === 'mastered' || m.level === 'proficient' ? 'good' : m.level === 'unseen' ? '' : 'key'}`}>{LEVEL_LABEL[m.level]}</span>
            </Link>
          ))}
        </div>
      </>)}
      {masters.length > 0 && (<>
        <h2>Master games</h2>
        <p className="muted">The drills of the expert strategy module of the 1800–2000 stage. A plan cannot be tested in one move, so these drills take the published games in which an idea decided the play and ask for the moves on which the master and the engine agree. The engine says that the move is good. It does not say why, and nobody has explained these positions by hand: you see the engine’s line and its best other move after your answer.</p>
        <div className="grid cols-4" style={{ marginBottom: 22 }} data-testid="master-themes">
          {masters.map(({ t, concept, m }) => (
            <Link key={t} to={`/practice/drill?themes=${t}&concept=${concept}&n=8`} className="tile" data-testid={`theme-${t}`}>
              <h3>{MASTER_LABEL[t]}</h3>
              <p>{MASTER_BLURB[t]}</p>
              <p className="tiny muted">{masterPoolSize(t)} positions · {t === 'master-moves' ? `${masterGameCount(t)} games` : masterGamesText(t)}</p>
              <span className={`chip ${m.level === 'mastered' || m.level === 'proficient' ? 'good' : m.level === 'unseen' ? '' : 'key'}`}>{LEVEL_LABEL[m.level]}</span>
            </Link>
          ))}
        </div>
      </>)}
      {experts.length > 0 && (<>
        <h2>Expert calculation and defence</h2>
        <p className="muted">The drills of the second module of the 1800–2000 stage, one for each lesson. Each compares two moves that look alike: the same two moves in two orders, two captures on one square, an exchange made or avoided. The engine says which is better and by how much. It does not say why, and nobody has explained these positions by hand: you see both lines after your answer, and the lesson gives the questions to ask.</p>
        <div className="grid cols-4" style={{ marginBottom: 22 }} data-testid="expert-themes">
          {experts.map(({ t, concept, m }) => { const sides = expertSides(t); return (
            <Link key={t} to={`/practice/drill?themes=${t}&concept=${concept}&n=8`} className="tile" data-testid={`theme-${t}`}>
              <h3>{EXPERT_LABEL[t]}</h3>
              <p>{EXPERT_BLURB[t]}</p>
              <p className="tiny muted">{expertPoolSize(t)} positions{sides ? ` · ${sides[0].length} without an exchange, ${sides[1].length} with one` : ''}</p>
              <span className={`chip ${m.level === 'mastered' || m.level === 'proficient' ? 'good' : m.level === 'unseen' ? '' : 'key'}`}>{LEVEL_LABEL[m.level]}</span>
            </Link>
          ); })}
        </div>
      </>)}
      {CLOCK.length >= 8 && (<>
        <h2>Preparation and technique</h2>
        <p className="muted">The third module of the 1800–2000 stage. Its two endgame drills, rook against pawn and rook against a minor piece, are played against the engine in the <Link to="/endgames">Endgame Academy</Link>. The drill here is about time.</p>
        <div className="grid cols-4" style={{ marginBottom: 22 }} data-testid="technique-themes">
          <Link to={`/practice/drill?themes=${CLOCK_THEME}&concept=practical.clock&n=8`} className="tile" data-testid="theme-clock">
            <h3>{CLOCK_LABEL}</h3>
            <p>{CLOCK_BLURB}</p>
            <p className="tiny muted">{CLOCK.length} positions · {CLOCK.filter((p) => p.flat).length} routine, {CLOCK.filter((p) => !p.flat).length} critical</p>
            {(() => { const m = conceptMastery('practical.clock', s.evidence); return <span className={`chip ${m.level === 'mastered' || m.level === 'proficient' ? 'good' : m.level === 'unseen' ? '' : 'key'}`}>{LEVEL_LABEL[m.level]}</span>; })()}
          </Link>
        </div>
      </>)}
      {DEEP_SET.length >= 8 && (<>
        <h2>Competitive mastery</h2>
        <p className="muted">The drills of the 2000–2200 stage: calculation at depth, imbalance and transformation, and analysis and preparation. The positions are from new games the engine played against itself and have not been used in an earlier stage; the opening questions come from a public list of opening names.</p>
        <div className="grid cols-4" style={{ marginBottom: 22 }} data-testid="mastery-themes">
          <Link to={`/practice/drill?themes=${DEEP_THEME}&concept=calc.deep&n=6`} className="tile" data-testid="theme-deep">
            <h3>{DEEP_LABEL}</h3>
            <p>{DEEP_BLURB}</p>
            <p className="tiny muted">{DEEP_SET.length} positions · {DEEP_SET.filter((p) => p.quiet).length} begin with a quiet move, {DEEP_SET.filter((p) => p.sacrifice).length} give up material first</p>
            {(() => { const m = conceptMastery('calc.deep', s.evidence); return <span className={`chip ${m.level === 'mastered' || m.level === 'proficient' ? 'good' : m.level === 'unseen' ? '' : 'key'}`}>{LEVEL_LABEL[m.level]}</span>; })()}
          </Link>
          {FIRST_SET.length >= 8 && <Link to={`/practice/drill?themes=${FIRST_THEME}&concept=planning.move-order&n=8`} className="tile" data-testid="theme-first-move">
            <h3>{FIRST_LABEL}</h3>
            <p>{FIRST_BLURB}</p>
            <p className="tiny muted">{FIRST_SET.length} positions</p>
            {(() => { const m = conceptMastery('planning.move-order', s.evidence); return <span className={`chip ${m.level === 'mastered' || m.level === 'proficient' ? 'good' : m.level === 'unseen' ? '' : 'key'}`}>{LEVEL_LABEL[m.level]}</span>; })()}
          </Link>}
          {PREVENT_SET.length >= 8 && <Link to={`/practice/drill?themes=${PREVENT_THEME}&concept=planning.prevent-plan&n=8`} className="tile" data-testid="theme-prevent-plan">
            <h3>{PREVENT_LABEL}</h3>
            <p>{PREVENT_BLURB}</p>
            <p className="tiny muted">{PREVENT_SET.length} positions · in {PREVENT_SET.filter((p) => p.gone).length} his move becomes impossible, in {PREVENT_SET.filter((p) => !p.gone).length} it stops working</p>
            {(() => { const m = conceptMastery('planning.prevent-plan', s.evidence); return <span className={`chip ${m.level === 'mastered' || m.level === 'proficient' ? 'good' : m.level === 'unseen' ? '' : 'key'}`}>{LEVEL_LABEL[m.level]}</span>; })()}
          </Link>}
          {TURN_SET.length >= 6 && <Link to={`/practice/drill?themes=${TURN_THEME}&concept=analysis.model-game&n=6`} className="tile" data-testid="theme-turning-point">
            <h3>{TURN_LABEL}</h3>
            <p>{TURN_BLURB}</p>
            <p className="tiny muted">{TURN_SET.length} stretches of five moves</p>
            {(() => { const m = conceptMastery('analysis.model-game', s.evidence); return <span className={`chip ${m.level === 'mastered' || m.level === 'proficient' ? 'good' : m.level === 'unseen' ? '' : 'key'}`}>{LEVEL_LABEL[m.level]}</span>; })()}
          </Link>}
          {TRANSPOSE_SET.length >= 8 && <Link to={`/practice/drill?themes=${TRANSPOSE_THEME}&concept=opening.repertoire&n=8`} className="tile" data-testid="theme-transposition">
            <h3>{TRANSPOSE_LABEL}</h3>
            <p>{TRANSPOSE_BLURB}</p>
            <p className="tiny muted">{TRANSPOSE_SET.length} questions · {new Set(TRANSPOSE_SET.map((q) => q.answer)).size} openings</p>
            {(() => { const m = conceptMastery('opening.repertoire', s.evidence); return <span className={`chip ${m.level === 'mastered' || m.level === 'proficient' ? 'good' : m.level === 'unseen' ? '' : 'key'}`}>{LEVEL_LABEL[m.level]}</span>; })()}
          </Link>}
          {RESIST_SET.length >= 8 && <Link to={`/practice/drill?themes=${RESIST_THEME}&concept=practical.inferior&n=8`} className="tile" data-testid="theme-worse-resist">
            <h3>{RESIST_LABEL}</h3>
            <p>{RESIST_BLURB}</p>
            <p className="tiny muted">{RESIST_SET.length} positions to find · {WORSE_TRADES.length} exchange decisions, keeping the pieces right in {WORSE_TRADES.filter((t) => t.verdict === 'keep').length}</p>
            {(() => { const m = conceptMastery('practical.inferior', s.evidence); return <span className={`chip ${m.level === 'mastered' || m.level === 'proficient' ? 'good' : m.level === 'unseen' ? '' : 'key'}`}>{LEVEL_LABEL[m.level]}</span>; })()}
          </Link>}
        </div>
      </>)}
      {(EDGE_SET.length >= 8 || COMP_KEPT_SET.length >= 8 || SHORT_SET.length >= 8) && (<>
        <h2>Master-level refinement</h2>
        <p className="muted">The drills of the 2200–2400+ stage: evaluation at the margin, working with the engine, and coaching yourself. The first three use positions from new games the engine played against itself that have not been used in an earlier stage. The fourth mixes the yes-or-no questions of earlier stages.</p>
        <div className="grid cols-4" style={{ marginBottom: 22 }} data-testid="elite-themes">
          {COMP_KEPT_SET.length >= 8 && <Link to={`/practice/drill?themes=${COMP_KEPT_THEME}&concept=evaluation.unrecovered&n=8`} className="tile" data-testid="theme-kept-comp">
            <h3>{COMP_KEPT_LABEL}</h3>
            <p>{COMP_KEPT_BLURB}</p>
            <p className="tiny muted">{COMP_KEPT_SET.length} positions · a pawn behind in {COMP_KEPT_SET.filter((p) => p.deficit === 1).length}, more in {COMP_KEPT_SET.filter((p) => (p.deficit ?? 0) > 1).length}</p>
            {(() => { const m = conceptMastery('evaluation.unrecovered', s.evidence); return <span className={`chip ${m.level === 'mastered' || m.level === 'proficient' ? 'good' : m.level === 'unseen' ? '' : 'key'}`}>{LEVEL_LABEL[m.level]}</span>; })()}
          </Link>}
          {EDGE_SET.length >= 8 && <Link to={`/practice/drill?themes=${EDGE_THEME}&concept=evaluation.small-edge&n=8`} className="tile" data-testid="theme-small-edge">
            <h3>{EDGE_LABEL}</h3>
            <p>{EDGE_BLURB}</p>
            <p className="tiny muted">{EDGE_SET.length} positions</p>
            {(() => { const m = conceptMastery('evaluation.small-edge', s.evidence); return <span className={`chip ${m.level === 'mastered' || m.level === 'proficient' ? 'good' : m.level === 'unseen' ? '' : 'key'}`}>{LEVEL_LABEL[m.level]}</span>; })()}
          </Link>}
          {SHORT_SET.length >= 8 && <Link to={`/practice/drill?themes=${SHORT_THEME}&concept=analysis.engine&n=8`} className="tile" data-testid="theme-short-search">
            <h3>{SHORT_LABEL}</h3>
            <p>{SHORT_BLURB}</p>
            <p className="tiny muted">{SHORT_SET.length} positions · the long search’s move is its first choice from depth 10 in {SHORT_SET.filter((p) => p.from === 10).length}, from depth 12 or later in {SHORT_SET.filter((p) => (p.from ?? 0) >= 12).length}</p>
            {(() => { const m = conceptMastery('analysis.engine', s.evidence); return <span className={`chip ${m.level === 'mastered' || m.level === 'proficient' ? 'good' : m.level === 'unseen' ? '' : 'key'}`}>{LEVEL_LABEL[m.level]}</span>; })()}
          </Link>}
          <Link to={`/practice/drill?themes=${LEAN_THEME}&concept=self.biases&n=16`} className="tile" data-testid="theme-lean-check">
            <h3>{LEAN_LABEL}</h3>
            <p>{LEAN_BLURB}</p>
            <p className="tiny muted">Sixteen positions a session · counted in “Which way your wrong answers fall” on the Progress page</p>
            {(() => { const m = conceptMastery('self.biases', s.evidence); return <span className={`chip ${m.level === 'mastered' || m.level === 'proficient' ? 'good' : m.level === 'unseen' ? '' : 'key'}`}>{LEVEL_LABEL[m.level]}</span>; })()}
          </Link>
        </div>
      </>)}
      <div className="note">
        <b>About these positions.</b> {PRACTICE_META.note} The bank holds {PUZZLES.length} tactical, {POSITIONAL.length} positional and {QUIET.length} quiet positions, {TRADES.length} exchange decisions, {PAWN_MOVES.length} pawn-move decisions, {DEFENCE.length} only-move defences, {JUDGE.length} judged positions, {BREAKS.length} pawn-break decisions, {DEFEND.length} defending positions, {TAKES.length} accept-or-decline decisions, {ATTACK.length} attacking positions, {SACS.length} sacrifice decisions, {COMPS.length} compensation judgements, {MOMENTUM.length} positions where one move keeps the advantage, {PLANS.length} plan moves sorted by pawn structure, {FBREAKS.length} more pawn-break decisions, {CENTRES.length} centre positions, {ADV.length} advanced tactical positions, {TEMPTS.length} does-it-work decisions, {PSACS.length} positional sacrifices to find, {PSACQ.length} sound-or-not decisions, {SHUT.length} positions with a shut-in piece, {CRIT.length} one-move-or-several decisions, {HOLD.length} careful moves when ahead, {CASH.length} take-or-build decisions, {ASKS.length} pairs of equal moves and {UNBAL.length} positions with unlike material, generated {new Date(PRACTICE_META.generatedAt).toLocaleDateString()} with {PRACTICE_META.engine}. The expert drills add {EXPERT.length} positions found in that bank by a later search.
        Hand-explained examples live in the <Link to="/lessons">lessons</Link>; {LESSONS.length} are available now.
      </div>
    </div>
  );
}

export function PracticePage() {
  return <Routes><Route path="drill" element={<Drill />} /><Route path="*" element={<Hub />} /></Routes>;
}

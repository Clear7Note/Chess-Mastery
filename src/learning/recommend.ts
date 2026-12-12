/**
 * Adaptive recommendations. Pure functions over the learner's stored evidence.
 * Every recommendation carries the reason it was made, in words, so the learner can see why.
 */
import { endgameOfTheme, endgameSolved } from '../content/endgames';
import { BANDS, CONCEPTS, CONCEPT_BY_ID, LESSONS, MODULES, conceptName, lessonsForConcept } from '../content/index';
import type { CategoryId, Lesson, MistakeTag } from '../content/schema';
import { CATEGORIES } from '../content/schema';
import { conceptMastery, type ConceptMastery, type Evidence } from './mastery';
import type { LearnerState } from './store';

type S = Pick<LearnerState, 'evidence' | 'concepts' | 'lessons' | 'profile' | 'diagnostic' | 'settings' | 'games' | 'mistakes' | 'time' | 'skill'>;
const DAY = 86400000;

export function masteryMap(evidence: Evidence[], now = Date.now()): Record<string, ConceptMastery> {
  const out: Record<string, ConceptMastery> = {};
  for (const c of CONCEPTS) out[c.id] = conceptMastery(c.id, evidence, now);
  return out;
}

export interface DueItem { concept: string; name: string; overdueDays: number; lapses: number }
export function dueConcepts(s: Pick<S, 'concepts'>, now = Date.now()): DueItem[] {
  return Object.values(s.concepts)
    .filter((c) => c.due <= now && CONCEPT_BY_ID[c.concept])
    .map((c) => ({ concept: c.concept, name: conceptName(c.concept), overdueDays: (now - c.due) / DAY, lapses: c.lapses }))
    .sort((a, b) => b.overdueDays + b.lapses - (a.overdueDays + a.lapses));
}

export function weakConcepts(evidence: Evidence[], now = Date.now()): ConceptMastery[] {
  return Object.values(masteryMap(evidence, now))
    .filter((m) => m.attempts >= 3 && (m.recentMisses >= 2 || (m.level === 'learning' && m.attempts >= 4) || m.hintRate > 0.5))
    .sort((a, b) => b.recentMisses - a.recentMisses || a.score - b.score);
}

export function lessonUnlocked(l: Lesson, s: Pick<S, 'lessons'>): boolean {
  return l.prerequisites.every((p) => s.lessons[p]?.done || !LESSONS.some((x) => x.id === p));
}
export function nextLesson(s: Pick<S, 'lessons'>): Lesson | null {
  const inProgress = LESSONS.find((l) => !s.lessons[l.id]?.done && (s.lessons[l.id]?.step ?? 0) > 0);
  if (inProgress) return inProgress;
  return LESSONS.find((l) => !s.lessons[l.id]?.done && lessonUnlocked(l, s)) ?? LESSONS.find((l) => !s.lessons[l.id]?.done) ?? null;
}

export interface Recommendation {
  id: string;
  kind: 'lesson' | 'review' | 'practice' | 'analysis' | 'diagnostic' | 'endgame' | 'calc' | 'play';
  title: string;
  why: string;
  to: string;
  minutes: number;
  priority: number;
}

const practiceLink = (concept: string, n = 6) => {
  const themes = Object.entries(CONCEPT_THEMES).filter(([c]) => c === concept).flatMap(([, t]) => t);
  return themes.length ? `/practice/drill?themes=${themes.join(',')}&concept=${concept}&n=${n}` : `/practice/drill?mode=mixed&n=${n}`;
};
/** which practice themes exercise a concept */
export const CONCEPT_THEMES: Record<string, string[]> = {
  'tactics.fork': ['fork', 'knight-fork'], 'tactics.pin': ['pin'], 'tactics.skewer': ['skewer'], 'tactics.discovered': ['discovered-attack', 'discovered-check'],
  'tactics.double-check': ['double-check', 'discovered-check'], 'tactics.back-rank': ['back-rank-mate'], 'tactics.remove-defender': ['remove-defender'],
  'tactics.overload': ['deflection'], 'tactics.trapped': ['trapped-piece'], 'tactics.combination': ['mate-in-2', 'material'],
  'awareness.hanging': ['hanging-piece'], 'awareness.counting': ['hanging-piece', 'material'], 'awareness.threats': ['hanging-piece'],
  'awareness.forcing-moves': ['mate-in-1', 'mate-in-2', 'fork'], 'endgame.mating-patterns': ['mate-in-1', 'back-rank-mate'],
  'opening.development': ['opening-principles'], 'opening.center': ['opening-principles'], 'opening.king-safety': ['opening-principles'], 'opening.tempo': ['opening-principles'],
  // stage 2: each idea maps only to positions tagged with that idea (see src/chess/motifs2.ts)
  'tactics.multi-move': ['material', 'mate-in-2'], 'tactics.deflection': ['deflection', 'remove-defender'],
  'tactics.decoy': ['decoy'], 'tactics.interference': ['interference'], 'tactics.clearance': ['clearance'], 'tactics.zwischenzug': ['zwischenzug'],
  'tactics.smothered': ['smothered-mate'], 'tactics.greek-gift': ['greek-gift'], 'tactics.exchange-sac': ['exchange-sacrifice'],
  // seeing a tactic before it appears is practised from the other chair: judge the move that allowed it
  'tactics.anticipation': ['blunder-check'],
  // positional foundations: quiet positions in which one positional move of that kind is clearly best
  'structure.files': ['open-file'], 'structure.outposts': ['outpost'], 'structure.weak-pawns': ['weak-pawn'], 'structure.passed-pawns': ['passed-pawn'],
  'structure.chains': ['pawn-lever'], 'pieces.bishops': ['bishop-activity'], 'pieces.seventh-rank': ['seventh-rank'], 'strategy.space': ['space'],
  // stage 2 planning: quiet positions for "a purpose for every move"; positions where the least mobile piece gets a better square
  'planning.purpose': ['quiet'], 'planning.worst-piece': ['worst-piece'],
  // the other planning ideas are practised as decisions: is there a tactic at all, exchange or keep, is this pawn move safe
  'planning.threats': ['tactic-or-not'], 'planning.trades': ['trade-decision'], 'planning.simplify': ['trade-uneven'], 'planning.irreversible': ['pawn-move-check'],
  // stage 2 openings: each is practised by playing its study line from memory in the Opening Academy
  'opening.italian': ['opening-line:italian'], 'opening.ruy-lopez': ['opening-line:ruy-lopez'], 'opening.scotch': ['opening-line:scotch'], 'opening.queens-gambit': ['opening-line:qgd'],
  'opening.caro-kann': ['opening-line:caro-kann'], 'opening.french': ['opening-line:french'], 'opening.sicilian': ['opening-line:sicilian'], 'opening.london': ['opening-line:london'],
  'opening.kings-indian': ['opening-line:kings-indian'],
  // stage 2 endgames: each is practised by playing its positions out against the engine in the Endgame Academy
  'endgame.kp-technique': ['endgame-drill:kp-technique'], 'endgame.passed-pawns': ['endgame-drill:passed-pawns'], 'endgame.breakthrough': ['endgame-drill:breakthrough'],
  'endgame.rook-activity': ['endgame-drill:rook-activity'], 'endgame.rook-behind': ['endgame-drill:rook-behind'], 'endgame.rook-pawn': ['endgame-drill:rook-pawn'],
  'endgame.bishop-knight': ['endgame-drill:bishop-knight'],
  // stage 3 endgames: each lesson is practised by playing its positions out against the engine
  'endgame.lucena': ['endgame-drill:lucena'], 'endgame.philidor': ['endgame-drill:philidor'], 'endgame.rook-initiative': ['endgame-drill:rook-initiative'], 'endgame.knight-bishop': ['endgame-drill:knight-bishop'],
  'endgame.opposite-bishops': ['endgame-drill:opposite-bishops'], 'endgame.pawn-races': ['endgame-drill:pawn-races'], 'endgame.triangulation': ['endgame-drill:triangulation'], 'endgame.conversion': ['endgame-drill:conversion'],
  'endgame.rook-defences': ['endgame-drill:rook-defences'], 'endgame.rook-v-pawn': ['endgame-drill:rook-v-pawn'], 'endgame.rook-v-minor': ['endgame-drill:rook-v-minor'], 'endgame.bishop-pair': ['endgame-drill:bishop-pair'], 'endgame.knight-routes': ['endgame-drill:knight-routes'], 'endgame.majorities': ['endgame-drill:majorities'], 'endgame.fortress': ['endgame-drill:fortress'], 'endgame.transition': ['endgame-drill:transitions'],
  // stage 3 calculation: each idea has a drill of its own, which chooses positions by the shape of the solution (see pickCalc in content/practice.ts)
  'calc.candidates': ['candidates'], 'calc.tree': ['calc-deep'], 'calc.forcing': ['forcing-line'], 'calc.evaluate': ['evaluate'], 'calc.one-more': ['poisoned-capture'],
  'calc.deep-visualise': ['visualise'], 'calc.defence': ['defence'], 'calc.intuition': ['tactic-or-not'], 'calc.elimination': ['blunder-deep'],
  // stage 3 middlegame strategy: judged positions and pawn-break decisions sorted by structure (see pickStrategy in content/practice.ts);
  // the ideas without a drill of their own use the set that comes closest, and their lessons say so
  'strategy.static-dynamic': ['trade-uneven'], 'strategy.imbalances': ['judge'], 'strategy.majorities': ['structure-majority'], 'strategy.central-breaks': ['pawn-lever'],
  'strategy.iqp': ['structure-iqp'], 'strategy.hanging-pawns': ['structure-hanging'], 'strategy.outposts': ['outpost'], 'strategy.colour-complex': ['structure-colour'],
  'strategy.prophylaxis': ['defence'], 'strategy.two-weaknesses': ['pawn-lever', 'weak-pawn'],
  // stage 3 attacking chess: attacking positions sorted by the kind of move that is best, and the sacrifice decision (see pickAttack in content/practice.ts)
  'attack.count': ['attack-mixed'], 'attack.open-lines': ['line-opening'], 'attack.pawn-shield': ['shield-sacrifice'], 'attack.king-centre': ['king-centre'],
  'attack.pawn-storm': ['pawn-storm'], 'attack.batteries': ['reinforce'], 'attack.premature': ['sac-or-not'],
  // stage 3 defensive chess: defending positions sorted by the method of the saving move, and the accept-or-decline decision (see pickDefend in content/practice.ts)
  'defence.active': ['defend-active'], 'defence.counter': ['defend-counter'], 'defence.trade-attackers': ['defend-trade'], 'defence.return-material': ['defend-return'],
  'defence.forced': ['defend-mixed'], 'defence.escape': ['defend-escape'], 'defence.accept': ['take-or-decline'],
  // stage 4 strategic evaluation: judged positions with unlike pieces, the momentum set, the compensation decision, and the positional set with the kind of move hidden (see the evaluation drills in content/practice.ts)
  'evaluation.factors': ['judge-pieces'], 'evaluation.lasting': ['keep-advantage'], 'evaluation.compensation': ['compensation'], 'evaluation.plan': ['plan-mixed'],
  // stage 4 advanced pawn structures: plan moves sorted by formation, the kind of centre, and break timing across every structure (see the formation drills in content/practice.ts)
  // stage 5 expert strategy: positions from the published games in which each idea decided the play, where the engine rates the move played with its best (see the master-games drills in content/practice.ts)
  'strategy.stages': ['master-stages'], 'strategy.restraint': ['master-restraint'], 'strategy.initiative-material': ['master-initiative'], 'strategy.domination': ['master-domination'],
  'strategy.second-front': ['master-second-front'], 'strategy.concessions': ['master-concessions'], 'strategy.closed-manoeuvring': ['master-closed'], 'strategy.long-attack': ['master-long-attack'],
  // stage 5 expert calculation and defence: two moves in two orders, a resource when well behind, two captures on one square, a pawn tension, and an exchange with a small advantage (see the expert drills in content/practice.ts)
  'calc.move-order': ['expert-order'], 'defence.resource': ['expert-resource'], 'evaluation.difference': ['expert-retake'], 'practical.tension': ['expert-tension'], 'practical.small-edge': ['expert-swap'], 'practical.clock': ['clock'], 'calc.deep': ['deep'], 'planning.move-order': ['first-move'],
  // stage 6 imbalance and transformation: the new drill on preventing plans; the first two lessons practise on the stage-4 sacrifice drills that fit them
  'planning.prevent-plan': ['prevent-plan'], 'imbalance.wings': ['psac-pawn'], 'sacrifice.strategic-exchange': ['psac-exchange'],
  // stage 7 evaluation at the margin: two new drills; the comparison lesson practises on the turning-move drill of stage 6
  'evaluation.unrecovered': ['kept-comp'], 'evaluation.small-edge': ['small-edge'], 'analysis.compare-games': ['turning-point'],
  // stage 7 working with the engine: one new drill; the other two lessons practise on the small-edge drill of the first module and the stage-6 drill on standing worse
  'analysis.engine': ['short-search'], 'strategy.innovation': ['small-edge'], 'endgame.rare-balance': ['worse-resist'],
  'opening.theory-practice': ['prac-critical'], 'opening.opponent': ['transposition'], 'self.biases': ['lean-check'], 'practical.composure': ['worse-resist'], 'self.coaching': ['lean-check'],
  'analysis.model-game': ['turning-point'], 'opening.repertoire': ['transposition'], 'practical.inferior': ['worse-resist'], 'analysis.self': ['turning-point'],
  'practical.plans': ['prac-asks'], 'practical.unclear': ['prac-unbal'], 'practical.convert': ['prac-cash'], 'practical.maintain': ['prac-hold'], 'practical.complicate': ['prac-problems'], 'practical.critical': ['prac-critical'],
  'sacrifice.pawn-activity': ['psac-pawn'], 'sacrifice.exchange': ['psac-exchange'], 'sacrifice.judgement': ['psac-sound'], 'sacrifice.initiative': ['psac-initiative'], 'sacrifice.long-term': ['psac-lasting'], 'sacrifice.restricted': ['psac-restricted'],
  'calc.quiet-move': ['adv-quiet'], 'calc.intermediate': ['adv-between'], 'calc.counter-combination': ['adv-refute'], 'calc.long-sacrifice': ['adv-sacrifice'], 'calc.defensive': ['adv-defend'], 'calc.best-defence': ['does-it-work'],
  'structure.carlsbad': ['plan-carlsbad'], 'structure.maroczy': ['plan-maroczy'], 'structure.iqp-play': ['plan-iqp'], 'opening.preparation': ['plan-iqp'], 'structure.hanging-play': ['plan-hanging'], 'structure.french-chain': ['plan-french'],
  'structure.sicilian': ['plan-sicilian'], 'structure.kid-chain': ['plan-kid'], 'structure.stonewall': ['plan-stonewall'], 'structure.centre-type': ['centre-type'], 'structure.transformation': ['break-timing'],
};
/**
 * Can a practice-bank position count as evidence for this idea?
 * Stage-1 ideas are practised through the themes their lesson names. From stage 2 on, an idea is credited only for a
 * bank theme that really matches it, so solving a fork does not count as evidence of, say, smothered mates.
 */
export function bankCovers(concept: string, theme?: string | string[]): boolean {
  const c = CONCEPT_BY_ID[concept];
  if (!c) return false;
  if (c.band < 2) return true;
  const themes = CONCEPT_THEMES[concept];
  if (!themes) return false;
  if (theme === undefined) return true;
  return (Array.isArray(theme) ? theme : [theme]).some((t) => themes.includes(t));
}

/** the stage the learner is working in: that of the next lesson, or the last written stage once everything is finished */
export const currentStageId = (s: S): number => nextLesson(s)?.band ?? ([...BANDS].reverse().find((b) => b.status !== 'outlined')?.id ?? 1);
/** the stage whose check to offer: the learner's own, or the last one below it that is written in full, because a partly written stage has no check */
export const stageCheckId = (s: S): number => Math.max(1, ...BANDS.filter((b) => b.status === 'available' && b.id <= currentStageId(s)).map((b) => b.id));

export function recommendations(s: S, now = Date.now()): Recommendation[] {
  const out: Recommendation[] = [];
  if (!s.diagnostic) out.push({ id: 'diag', kind: 'diagnostic', title: 'Take the starting assessment', why: 'It takes about ten minutes and lets the course start from what you already know instead of from the beginning.', to: '/welcome?step=diagnostic', minutes: 10, priority: 60 });

  const due = dueConcepts(s, now);
  if (due.length) {
    const names = due.slice(0, 3).map((d) => d.name).join(', ');
    out.push({ id: 'review', kind: 'review', title: `Review ${due.length} idea${due.length > 1 ? 's' : ''} that ${due.length > 1 ? 'are' : 'is'} due`, why: `Spaced revision: ${names}${due.length > 3 ? ' and more' : ''}. Recalling an idea just as it starts to fade is what makes it stick.`, to: '/practice/drill?mode=review', minutes: Math.min(12, 3 + due.length * 2), priority: 90 });
  }

  const weak = weakConcepts(s.evidence, now);
  for (const w of weak.slice(0, 2)) {
    const lesson = lessonsForConcept(w.concept)[0];
    const reason = w.recentMisses >= 2 ? `You missed ${w.recentMisses} of your last ${Math.min(5, w.attempts)} attempts on this idea.` : w.hintRate > 0.5 ? 'You have mostly needed hints here; the aim is unaided answers.' : 'Your results on this idea are not yet consistent.';
    out.push({ id: `weak-${w.concept}`, kind: 'practice', title: `Strengthen: ${conceptName(w.concept)}`, why: `${reason}${lesson && s.lessons[lesson.id]?.done ? ' Fresh positions will tell you whether the idea has settled.' : lesson ? ` The lesson “${lesson.title}” explains it.` : ''}`, to: lesson && !s.lessons[lesson.id]?.done ? `/lesson/${lesson.id}` : practiceLink(w.concept), minutes: 8, priority: 80 - weak.indexOf(w) });
  }

  const nl = nextLesson(s);
  if (nl) {
    const started = (s.lessons[nl.id]?.step ?? 0) > 0;
    const mod = MODULES.find((m) => m.id === nl.module);
    out.push({ id: `lesson-${nl.id}`, kind: 'lesson', title: `${started ? 'Continue' : 'Next lesson'}: ${nl.title}`, why: started ? 'You are part-way through this lesson.' : `Next in “${mod?.title ?? 'the course'}”. ${nl.summary}`, to: `/lesson/${nl.id}`, minutes: nl.minutes, priority: started ? 85 : 70 });
  }

  // lessons finished but never tested on unfamiliar positions
  // an opening lesson is practised by playing its line from memory; it counts once a run has been passed
  const isLine = (l: (typeof LESSONS)[number]) => !!l.practice?.themes[0]?.startsWith('opening-line:');
  const linePassed = (l: (typeof LESSONS)[number]) => s.evidence.some((e) => e.concept === l.concepts[0] && e.ok && e.itemId?.startsWith('open-'));
  // an endgame lesson of stage 2 is practised by playing its positions out; it counts once each position has been solved
  const drillOf = (l: (typeof LESSONS)[number]) => endgameOfTheme(l.practice?.themes[0] ?? '');
  const drillPassed = (l: (typeof LESSONS)[number]) => { const p = endgameSolved(drillOf(l)!, s.evidence); return p.solved >= p.of; };
  const untested = LESSONS.filter((l) => s.lessons[l.id]?.done && l.practice && (isLine(l) ? !linePassed(l) : drillOf(l) ? !drillPassed(l) : l.concepts.some((c) => bankCovers(c) && conceptMastery(c, s.evidence, now).unfamiliarOk < 2)));
  if (untested.length && drillOf(untested[untested.length - 1])) {
    const l = untested[untested.length - 1]; const ex = drillOf(l)!; const p = endgameSolved(ex, s.evidence);
    out.push({ id: `transfer-${l.id}`, kind: 'practice', title: `Play out “${l.title}” against the engine`, why: p.solved ? `You have solved ${p.solved} of the ${p.of} positions that go with this lesson. An endgame idea is yours when you can carry it out on the board, move by move.` : 'You finished the lesson. An endgame idea is yours when you can carry it out on the board, move by move, against an opponent who defends well.', to: `/endgames/train/${ex.id}`, minutes: 8, priority: 65 });
  } else if (untested.length && isLine(untested[untested.length - 1])) {
    const l = untested[untested.length - 1];
    out.push({ id: `transfer-${l.id}`, kind: 'practice', title: `Play the line of “${l.title}” from memory`, why: 'You finished the lesson. Playing the moves yourself, one at a time with the reason for each, is what makes an opening stay.', to: `/practice/drill?themes=${l.practice!.themes.join(',')}&concept=${l.concepts[0]}`, minutes: 6, priority: 65 });
  } else if (untested.length) {
    const l = untested[untested.length - 1];
    out.push({ id: `transfer-${l.id}`, kind: 'practice', title: `Test “${l.title}” on new positions`, why: 'You finished the lesson, but finishing is not mastery. Unfamiliar positions show whether you can use the idea on your own.', to: `/practice/drill?themes=${l.practice!.themes.join(',')}&concept=${l.concepts[0]}&n=${l.practice!.count}`, minutes: 7, priority: 65 });
  }

  const reviewed = s.games.filter((g) => g.review).length;
  if (!s.games.length) out.push({ id: 'analysis', kind: 'analysis', title: 'Import one of your own games', why: 'Your own games show which mistakes you really make. The review sorts them by type and feeds your training plan.', to: '/analysis', minutes: 10, priority: 40 });
  else if (reviewed < s.games.length) out.push({ id: 'analysis2', kind: 'analysis', title: 'Review a saved game', why: `${s.games.length - reviewed} saved game${s.games.length - reviewed > 1 ? 's have' : ' has'} not been reviewed yet.`, to: '/analysis', minutes: 10, priority: 45 });

  const lastCalc = Math.max(0, ...s.evidence.filter((e) => e.source === 'calc').map((e) => e.t));
  if (now - lastCalc > 3 * DAY) out.push({ id: 'calc', kind: 'calc', title: 'Five minutes of visualisation', why: lastCalc ? 'You have not trained calculation for a few days. Short, regular practice works better than long sessions.' : 'Seeing a line in your head before it is played is a skill of its own. Start small.', to: '/practice/drill?mode=visualise&n=5', minutes: 5, priority: 35 });
  const lastEnd = Math.max(0, ...s.evidence.filter((e) => e.source === 'endgame').map((e) => e.t));
  if (now - lastEnd > 5 * DAY) out.push({ id: 'endgame', kind: 'endgame', title: 'Play out a basic endgame', why: 'Technique fades without use. One winning position against the engine keeps it alive.', to: '/endgames', minutes: 6, priority: 30 });

  return out.sort((a, b) => b.priority - a.priority);
}

export interface PlanItem extends Recommendation { slot: 'Warm-up' | 'Main work' | 'Practice' | 'Cool-down' }
/** A daily session sized to the learner's available minutes: revision first, one main piece of work, then practice. */
export function dailyPlan(s: S, now = Date.now()): { items: PlanItem[]; minutes: number } {
  const budget = s.settings.sessionMinutes || s.profile.studyMinutes || 30;
  const recs = recommendations(s, now).filter((r) => r.kind !== 'diagnostic');
  const items: PlanItem[] = [];
  let used = 0;
  const take = (r: Recommendation | undefined, slot: PlanItem['slot']) => { if (!r || items.some((i) => i.id === r.id)) return; if (used > 0 && used + r.minutes > budget + 5) return; items.push({ ...r, slot }); used += r.minutes; };
  take(recs.find((r) => r.kind === 'review'), 'Warm-up');
  take(recs.find((r) => r.kind === 'lesson'), 'Main work');
  take(recs.find((r) => r.kind === 'practice'), 'Practice');
  for (const r of recs.filter((x) => x.kind === 'calc' || x.kind === 'endgame' || x.kind === 'analysis')) take(r, 'Cool-down');
  if (!items.length && recs[0]) take(recs[0], 'Main work');
  return { items, minutes: used };
}

export function bandProgress(band: number, s: Pick<S, 'lessons' | 'evidence'>) {
  const ls = LESSONS.filter((l) => l.band === band);
  const done = ls.filter((l) => s.lessons[l.id]?.done).length;
  const concepts = [...new Set(ls.flatMap((l) => l.concepts))];
  const ms = concepts.map((c) => conceptMastery(c, s.evidence));
  const count = (lv: string) => ms.filter((m) => m.level === lv).length;
  const planned = MODULES.filter((m) => m.band === band).reduce((n, m) => n + m.chapters.length, 0);
  return { lessons: ls.length, planned, done, concepts: concepts.length, mastered: count('mastered'), proficient: count('proficient'), developing: count('developing'), learning: count('learning'), unseen: count('unseen') };
}

export function categorySummary(s: Pick<S, 'evidence' | 'skill'>): { id: CategoryId; name: string; score: number; attempts: number; est: number | null; n: number }[] {
  const mm = masteryMap(s.evidence);
  return CATEGORIES.map((cat) => {
    const ms = CONCEPTS.filter((c) => c.category === cat.id).map((c) => mm[c.id]).filter((m) => m.attempts > 0);
    const attempts = ms.reduce((n, m) => n + m.attempts, 0);
    const score = attempts ? ms.reduce((n, m) => n + m.score * m.attempts, 0) / attempts : 0;
    const sk = s.skill[cat.id];
    return { id: cat.id, name: cat.name, score, attempts, est: sk?.est ?? null, n: sk?.n ?? 0 };
  });
}
export { BANDS };

/** The drill that trains each kind of mistake counted on the Progress page: a practice theme, or a page of the app.
 *  The pairing is a judgement about which drill asks the question the mistake got wrong; it is not measured. */
export const MISTAKE_DRILL: Record<MistakeTag, { themes: string } | { to: string; label: string }> = {
  'tactical-oversight': { themes: 'tactic-or-not' }, 'hanging-piece': { themes: 'blunder-check' }, 'missed-threat': { themes: 'prevent-plan' },
  calculation: { themes: 'calc-deep' }, 'candidate-generation': { themes: 'candidates' }, 'opening-principle': { themes: 'opening-principles' },
  'positional-evaluation': { themes: 'judge' }, 'premature-attack': { themes: 'sac-or-not' }, 'passive-play': { themes: 'prac-asks' },
  'wrong-exchange': { themes: 'trade-decision' }, 'pawn-structure': { themes: 'pawn-move-check' }, 'pawn-break': { themes: 'break-timing' },
  coordination: { themes: 'plan-mixed' }, 'king-safety': { themes: 'defend-mixed' }, 'missed-plan': { themes: 'plan-mixed' },
  'endgame-technique': { to: '/endgames', label: 'Endgame positions against the engine' },
  'time-management': { themes: 'clock' }, conversion: { themes: 'prac-hold' }, counterplay: { themes: 'worse-resist' },
};
export const mistakeDrillLink = (tag: MistakeTag): string => { const d = MISTAKE_DRILL[tag]; return 'to' in d ? d.to : `/practice/drill?themes=${d.themes}&n=8`; };

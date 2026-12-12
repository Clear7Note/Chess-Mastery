/** Which way your wrong answers fall.
 *
 *  Several drills ask a question with two answers (play the sacrifice or not, take the piece or leave it, exchange or keep).
 *  Each position has a stored answer, so a wrong answer has a direction: you said yes where the answer was no, or no where
 *  it was yes. Over many answers the two error rates can be compared. A clear difference between them is a lean.
 *
 *  This is a count of your own first answers, not a psychological test. The thresholds below are a rule of thumb. */
import { BREAKS, CASH, COMPS, CRIT, FBREAKS, PAWN_MOVES, PSACQ, SACS, TAKES, TEMPTS, TRADES, WORSE_TRADES } from '../content/practice';
import type { Evidence } from './mastery';

export type LeanAxisId = 'sacrifice' | 'accept' | 'exchange' | 'pawn' | 'break' | 'compensation' | 'cash' | 'critical';

export interface LeanAxis {
  id: LeanAxisId;
  title: string;
  /** what the question is, in a few words */
  question: string;
  /** what a learner who says yes too often is doing, and one who says no too often */
  tooYes: string; tooNo: string;
  /** the two error rows, as they read in the table: "{n} of {seen} {missedYes}" */
  missedYes: string; falseYes: string;
  /** the drill that asks this question (a practice theme) */
  drill: string;
}

export const LEAN_AXES: LeanAxis[] = [
  { id: 'sacrifice', title: 'Sacrifices of your own', question: 'A sacrifice is on the board. Play it?',
    tooYes: 'You play sacrifices that do not work more often than you turn down ones that do.', tooNo: 'You turn down sacrifices that work more often than you play ones that do not.',
    missedYes: 'sound sacrifices turned down', falseYes: 'unsound sacrifices played', drill: 'sac-or-not' },
  { id: 'accept', title: 'Material the opponent offers', question: 'A piece has been put where you can take it. Take it?',
    tooYes: 'You take offered pieces that should be left more often than you leave ones that should be taken.', tooNo: 'You leave offered pieces that should be taken more often than you take ones that should be left.',
    missedYes: 'pieces left that should have been taken', falseYes: 'pieces taken that should have been left', drill: 'take-or-decline' },
  { id: 'exchange', title: 'Exchanges', question: 'An exchange of pieces is on offer. Exchange?',
    tooYes: 'You exchange when the pieces should stay on more often than you keep them when the exchange was right.', tooNo: 'You keep the pieces on when the exchange was right more often than you exchange wrongly.',
    missedYes: 'right exchanges avoided', falseYes: 'wrong exchanges made', drill: 'trade-decision' },
  { id: 'pawn', title: 'Pawn moves', question: 'A pawn move that cannot be taken back. Is it safe?',
    tooYes: 'You pass pawn moves that lose something more often than you refuse safe ones.', tooNo: 'You refuse safe pawn moves more often than you pass ones that lose something.',
    missedYes: 'safe pawn moves refused', falseYes: 'losing pawn moves passed', drill: 'pawn-move-check' },
  { id: 'break', title: 'Pawn breaks', question: 'The pawn break of the structure can be played. Now, or prepare it?',
    tooYes: 'You break too early more often than you wait when the break was ready.', tooNo: 'You go on preparing when the break was ready more often than you break too early.',
    missedYes: 'ready breaks delayed', falseYes: 'breaks played too early', drill: 'break-timing' },
  { id: 'compensation', title: 'Material against activity', question: 'One side is behind in material. Does it have enough for it?',
    tooYes: 'You call the compensation enough when it is not more often than you call it short when it is enough.', tooNo: 'You call the compensation short when it is enough more often than the other way round.',
    missedYes: 'enough compensation called short', falseYes: 'short compensation called enough', drill: 'compensation' },
  { id: 'cash', title: 'Taking a pawn when better', question: 'You are better and a pawn can be taken. Take it now?',
    tooYes: 'You take the pawn when building further was better more often than you delay when taking was right.', tooNo: 'You go on building when the pawn should have been taken more often than you take too early.',
    missedYes: 'pawns left that should have been taken', falseYes: 'pawns taken too early', drill: 'prac-cash' },
  { id: 'critical', title: 'Where the time goes', question: 'Does one move matter here, or are several equally good?',
    tooYes: 'You call routine positions critical more often than you call critical ones routine. On the clock that is time spent where it buys nothing.', tooNo: 'You call critical positions routine more often than the other way round. On the clock that is a quick move where one move mattered.',
    missedYes: 'critical positions called routine', falseYes: 'routine positions called critical', drill: 'prac-critical' },
];

/** position id → which question it asks and what its stored answer is */
export const LEAN_TRUTH: Record<string, { axis: LeanAxisId; yes: boolean }> = (() => {
  const t: Record<string, { axis: LeanAxisId; yes: boolean }> = {};
  for (const p of SACS) t[p.id] = { axis: 'sacrifice', yes: p.sound };
  for (const p of TEMPTS) t[p.id] = { axis: 'sacrifice', yes: p.sound };
  for (const p of PSACQ) t[p.id] = { axis: 'sacrifice', yes: p.sound };
  for (const p of TAKES) t[p.id] = { axis: 'accept', yes: p.verdict === 'take' };
  for (const p of [...TRADES, ...WORSE_TRADES]) t[p.id] = { axis: 'exchange', yes: p.verdict === 'trade' };
  for (const p of PAWN_MOVES) t[p.id] = { axis: 'pawn', yes: p.safe };
  for (const p of [...BREAKS, ...FBREAKS]) t[p.id] = { axis: 'break', yes: p.now };
  for (const p of COMPS) t[p.id] = { axis: 'compensation', yes: p.verdict === 'enough' };
  for (const p of CASH) t[p.id] = { axis: 'cash', yes: p.cash };
  for (const p of CRIT) t[p.id] = { axis: 'critical', yes: p.one };
  return t;
})();

/** rule of thumb: nothing is said about a question until you have answered this many positions of each kind … */
export const LEAN_MIN_EACH = 6;
/** … and a lean is named only when the two error rates differ by this much (20 points) */
export const LEAN_MARGIN = 0.2;

export type LeanVerdict = 'too-few' | 'yes' | 'no' | 'even';
export interface LeanRow {
  axis: LeanAxis;
  /** positions answered whose stored answer is yes, and how many of them you answered no */
  yesSeen: number; missedYes: number;
  /** positions answered whose stored answer is no, and how many of them you answered yes */
  noSeen: number; falseYes: number;
  /** 'yes': you say yes too often. 'no': you say no too often. */
  verdict: LeanVerdict;
}

/** Counts the first answer you gave to each position; later answers to the same position are from memory and are left out. */
export function leanings(evidence: Evidence[]): LeanRow[] {
  const first = new Map<string, boolean>();
  for (const e of evidence) {
    if (!e.itemId || first.has(e.itemId) || !LEAN_TRUTH[e.itemId]) continue;
    first.set(e.itemId, e.ok);
  }
  const rows = LEAN_AXES.map((axis): LeanRow => ({ axis, yesSeen: 0, missedYes: 0, noSeen: 0, falseYes: 0, verdict: 'too-few' }));
  const byId = Object.fromEntries(rows.map((r) => [r.axis.id, r]));
  for (const [id, ok] of first) {
    const t = LEAN_TRUTH[id], r = byId[t.axis];
    if (t.yes) { r.yesSeen++; if (!ok) r.missedYes++; } else { r.noSeen++; if (!ok) r.falseYes++; }
  }
  for (const r of rows) r.verdict = leanVerdict(r);
  return rows;
}

export function leanVerdict(r: Pick<LeanRow, 'yesSeen' | 'missedYes' | 'noSeen' | 'falseYes'>): LeanVerdict {
  if (r.yesSeen < LEAN_MIN_EACH || r.noSeen < LEAN_MIN_EACH) return 'too-few';
  const d = r.falseYes / r.noSeen - r.missedYes / r.yesSeen;
  return d >= LEAN_MARGIN ? 'yes' : d <= -LEAN_MARGIN ? 'no' : 'even';
}

/** the rows with a named lean, the largest difference first */
export function namedLeans(rows: LeanRow[]): LeanRow[] {
  const diff = (r: LeanRow) => Math.abs(r.falseYes / r.noSeen - r.missedYes / r.yesSeen);
  return rows.filter((r) => r.verdict === 'yes' || r.verdict === 'no').sort((a, b) => diff(b) - diff(a));
}

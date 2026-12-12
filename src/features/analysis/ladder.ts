/** The analysis board's record of how the engine's first choice changed as one search went deeper. */

/** search depths offered on the analysis board; the second is the default */
export const DEPTHS = [12, 16, 20, 24] as const;
/** first depth that is recorded: below it the first choice is noise */
export const LADDER_FROM = 6;
export interface LadderRow { uci: string; cp?: number; mate?: number }
export interface LadderRun extends LadderRow { from: number; to: number }

/** consecutive depths at which the engine's first choice was the same move, in order, each with the score at its last depth */
export function ladderRuns(rows: Record<number, LadderRow>): LadderRun[] {
  const out: LadderRun[] = [];
  for (const d of Object.keys(rows).map(Number).sort((a, b) => a - b)) {
    const r = rows[d]; const last = out[out.length - 1];
    if (last && last.uci === r.uci) { last.to = d; last.cp = r.cp; last.mate = r.mate; }
    else out.push({ from: d, to: d, uci: r.uci, cp: r.cp, mate: r.mate });
  }
  return out;
}

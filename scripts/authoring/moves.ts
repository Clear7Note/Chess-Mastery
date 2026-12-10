/** Authoring aid: the engine's score for named moves in one position, next to its own best move.
 *  tsx scripts/authoring/moves.ts [--d 16] "<fen>" san san san */
import { Chess, tryMove, uciLineToSan } from '../../src/chess/core';
import { createNodeEngine } from '../../src/engine/node';
import { formatScore } from '../../src/engine/uci';
const args = process.argv.slice(2);
const di = args.indexOf('--d');
const depth = di >= 0 ? +args[di + 1] : 16;
const rest = args.filter((_, i) => di < 0 || (i !== di && i !== di + 1));
const [fen, ...sans] = rest;
(async () => {
  const e = createNodeEngine(); await e.init();
  const top = (await e.analyze(fen, { depth, multipv: 1 })).lines[0];
  console.log(`best   ${uciLineToSan(fen, top.pv.slice(0, 5)).join(' ')}  (${formatScore(top)})`);
  for (const san of sans) {
    const c = new Chess(fen); const m = tryMove(c, san);
    if (!m) { console.log(`${san}  ILLEGAL`); continue; }
    const l = (await e.analyze(fen, { depth, multipv: 1, searchmoves: [m.from + m.to + (m.promotion ?? '')] })).lines[0];
    console.log(`${san.padEnd(6)} ${uciLineToSan(fen, l.pv.slice(0, 5)).join(' ')}  (${formatScore(l)})`);
  }
  e.terminate();
})();

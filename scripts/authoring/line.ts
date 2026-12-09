/** Authoring aid: walk a line and show, before every move, the engine's top choices (so "forced" and "best" claims can be checked).
 *  tsx scripts/authoring/line.ts [--d 15] [--n 3] "<fen> :: san san san" ... */
import { Chess, tryMove, uciLineToSan } from '../../src/chess/core';
import { createNodeEngine } from '../../src/engine/node';
import { formatScore } from '../../src/engine/uci';
const args = process.argv.slice(2);
const opt = (k: string, d: string) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const depth = +opt('d', '15'), n = +opt('n', '3');
const specs = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')));
(async () => {
  const e = createNodeEngine(); await e.init();
  for (const spec of specs) {
    const [fen0, line = ''] = spec.split('::').map((x) => x.trim());
    const c = new Chess(fen0);
    console.log(`\n== ${fen0}`);
    const sans = line.split(/\s+/).filter(Boolean);
    for (let i = 0; i <= sans.length; i++) {
      const fen = c.fen();
      if (c.isGameOver()) { console.log(`   [game over: ${c.isCheckmate() ? 'mate' : 'draw'}]`); break; }
      const a = await e.analyze(fen, { depth, multipv: n });
      const legal = c.moves().length;
      const top = a.lines.map((l) => `${uciLineToSan(fen, l.pv.slice(0, i === sans.length ? 6 : 3)).join(' ')} (${formatScore(l)})`).join('  |  ');
      console.log(` ${c.turn()} legal=${legal}${c.inCheck() ? ' CHECK' : ''}  next=${sans[i] ?? '-'}   top: ${top}`);
      if (i === sans.length) { console.log(`   end FEN ${fen}`); break; }
      const m = tryMove(c, sans[i]);
      if (!m) { console.log(`   ?? ${sans[i]} ILLEGAL`); break; }
    }
  }
  e.terminate();
})();

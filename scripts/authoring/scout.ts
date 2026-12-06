/**
 * Authoring aid: board picture + rule-based facts + engine lines for positions.
 *   tsx scripts/authoring/scout.ts [--d 14] [--n 4] [--facts] "<fen or 1.e4 e5 ...>[ | san san]" ...
 *   tsx scripts/authoring/scout.ts --mine <theme> [--count 6] [--min 600] [--max 1400] [--src composed|generated] [--len 1] [--skip 0]
 */
import { Chess, tryMove, uciLineToSan, uciOf, START_FEN } from '../../src/chess/core';
import { forcingMoves, loosePieces, material } from '../../src/chess/insight';
import { resolveStart } from '../../src/content/compile';
import { createNodeEngine } from '../../src/engine/node';
import { formatScore } from '../../src/engine/uci';
import data from '../../src/content/data/practice.generated.json';

const args = process.argv.slice(2);
const opt = (k: string, d?: string) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const flag = (k: string) => args.includes('--' + k);
const depth = +opt('d', '14')!, n = +opt('n', '4')!;
const specs = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--') && !['--facts'].includes(args[i - 1])));

function board(fen: string): string {
  const rows = fen.split(' ')[0].split('/');
  return rows.map((r, i) => `${8 - i} ` + r.replace(/\d/g, (d) => '.'.repeat(+d)).split('').join(' ')).join('\n') + '\n  a b c d e f g h';
}
function facts(fen: string): string[] {
  const c = new Chess(fen); const m = material(c); const f = forcingMoves(c);
  const loose = (col: 'w' | 'b') => loosePieces(c, col).map((p) => `${p.type.toUpperCase()}${p.square}(${p.status}${p.loss ? ' -' + p.loss : ''})`).join(' ') || '-';
  return [`   ${c.turn() === 'w' ? 'WHITE' : 'BLACK'} to move · material W${m.w} B${m.b}${c.inCheck() ? ' · IN CHECK' : ''}`, `   loose W: ${loose('w')}`, `   loose B: ${loose('b')}`, `   checks: ${f.checks.map((x) => x.san).join(' ') || '-'} · captures: ${f.captures.map((x) => x.san).join(' ') || '-'}`];
}

(async () => {
  const out: string[] = [];
  const e = flag('facts') ? null : createNodeEngine(); if (e) await e.init();
  const show = async (title: string, fen: string, moves: string[]) => {
    out.push(`\n== ${title}\n   FEN ${fen}`, board(fen), ...facts(fen));
    if (!e) return;
    const a = await e.analyze(fen, { depth, multipv: n });
    for (const l of a.lines) out.push(`   ${formatScore(l).padEnd(18)} ${uciLineToSan(fen, l.pv.slice(0, 7)).join(' ')}`);
    for (const san of moves) {
      const cc = new Chess(fen); const m = tryMove(cc, san);
      if (!m) { out.push(`   ?? ${san} ILLEGAL`); continue; }
      const b = await e.analyze(fen, { depth, multipv: 1, searchmoves: [uciOf(m)] });
      out.push(`   > ${san.padEnd(8)} ${formatScore(b.lines[0]).padEnd(16)} ${uciLineToSan(fen, b.lines[0].pv.slice(0, 7)).join(' ')}`);
    }
  };
  const theme = opt('mine');
  if (theme) {
    const count = +opt('count', '6')!, min = +opt('min', '0')!, max = +opt('max', '3000')!, src = opt('src'), len = opt('len'), skip = +opt('skip', '0')!;
    const ps = (data as any).puzzles.filter((p: any) => p.themes.includes(theme) && p.rating >= min && p.rating <= max && (!src || p.source === src) && (!len || Math.ceil(p.solution.length / 2) === +len)).slice(skip, skip + count);
    for (const p of ps) {
      out.push(`\n== ${p.id} [${p.themes.join(',')}] rating ${p.rating} ${p.source}\n   FEN ${p.fen}`, board(p.fen), ...facts(p.fen), `   SOLUTION ${uciLineToSan(p.fen, p.solution).join(' ')}`);
      if (p.pre) out.push(`   PRE ${p.pre.fen} blunder ${uciLineToSan(p.pre.fen, [p.pre.blunder])[0]} safe ${uciLineToSan(p.pre.fen, [p.pre.safe])[0]}`);
    }
  }
  for (const spec of specs) {
    const [pos, movesStr] = spec.split('|').map((s) => s.trim());
    const st = resolveStart(pos, START_FEN);
    if (st.error) { out.push(`!! ${spec}: ${st.error}`); continue; }
    await show(pos, st.fen, (movesStr ?? '').split(/\s+/).filter(Boolean));
  }
  console.log(out.join('\n'));
  if (e) e.terminate(); else process.exit(0);
})();

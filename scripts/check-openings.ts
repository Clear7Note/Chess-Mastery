/**
 * Compares the Opening Academy lines and every lesson position written as a move order with the openings
 * reference (tests/fixtures/openings), and prints or records the result.
 *
 *   npm run check:openings              print the comparison
 *   npm run check:openings -- --write   record it in tests/fixtures/openings/checked.json
 *   npm run check:openings -- --fens    list lesson diagrams that are not written as a move order, with the text beside them
 *
 * tests/unit/openings-reference.test.ts fails when the recorded file no longer matches the content, so a new or
 * changed opening line has to be looked at here first.
 */
import { writeFileSync } from 'node:fs';
import { Chess } from '../src/chess/core';
import { resolveStart } from '../src/content/compile';
import { LESSONS } from '../src/content/index';
import { OPENINGS } from '../src/content/openings';
import { isMoveOrder, loadReference, locate, posKey, report, type Checked } from './openings-reference';

const ref = loadReference(); const args = process.argv.slice(2);
const show = (c: Checked) => `${c.plies} half-moves; the reference follows ${c.followed}${c.lastKnown > c.followed ? ` and meets the line again up to ${c.lastKnown}` : ''}; ${c.name ? `${c.eco} ${c.name} (after ${c.namedAt})` : 'no named position'}`;
console.log(`reference: ${ref.lines} named lines, ${ref.onLine.size} positions on them`);
const r = report(OPENINGS, LESSONS);
if (args.includes('--fens')) {
  type Step = { kind: string; title?: string; fen?: string; prompt?: string; beats?: { text: string }[]; moves?: { san: string }[] };
  for (const l of LESSONS) {
    let cur = new Chess().fen(); const seen = new Set<string>(); const out: string[] = [];
    (l.steps as Step[]).forEach((s, i) => {
      if (s.fen) {
        const st = resolveStart(s.fen, cur); if (st.error) return; cur = st.fen;
        const men = (cur.split(' ')[0].match(/[a-zA-Z]/g) ?? []).length; const mv = +cur.split(' ')[5];
        if (!isMoveOrder(s.fen) && !seen.has(posKey(cur)) && mv <= 20 && men >= 22 && mv >= 3) {
          seen.add(posKey(cur)); const at = locate(cur);
          out.push(`   ${at.name ? 'NAMED  ' : at.onLine ? 'ON-LINE' : 'unknown'} step ${i + 1} ${s.kind} | ${cur}${at.name ? ` | ${at.name.eco} ${at.name.name}` : ''}\n        ${`${s.title ?? ''}: ${s.beats?.[0]?.text ?? s.prompt ?? ''}`.slice(0, 260)}`);
        }
      }
      if (s.kind === 'sequence') { const d = new Chess(cur); try { for (const m of s.moves ?? []) d.move(m.san); cur = d.fen(); } catch { /* the content validator reports illegal moves */ } }
    });
    if (out.length) console.log(`\n${l.id} "${l.title}"\n${out.join('\n')}`);
  }
} else if (args.includes('--write')) {
  const file = new URL('../tests/fixtures/openings/checked.json', import.meta.url);
  writeFileSync(file, JSON.stringify(r, null, 1) + '\n');
  // the part the app shows beside each Opening Academy line
  const shown = Object.fromEntries(Object.entries(r.academy).map(([id, x]) => [id, { plies: x.line.plies, lastKnown: x.line.lastKnown, eco: x.line.eco, name: x.line.name }]));
  writeFileSync(new URL('../src/content/data/opening-sources.json', import.meta.url), JSON.stringify(shown, null, 1) + '\n');
  console.log(`recorded ${Object.keys(r.academy).length} Opening Academy studies and ${Object.keys(r.lessonLines).length} lesson lines`);
} else {
  console.log('\nOpening Academy');
  for (const [id, a] of Object.entries(r.academy)) {
    console.log(`  ${id}: ${show(a.line)}`);
    for (const [t, m] of Object.entries(a.mistakes)) console.log(`     mistake "${t}": ${show(m)}`);
  }
  console.log('\nLesson positions written as a move order');
  for (const [line, c] of Object.entries(r.lessonLines)) console.log(`  ${c.lessons.join(', ')} | ${line}\n     ${show(c)}`);
}

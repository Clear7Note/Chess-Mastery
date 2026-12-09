/** Authoring aid: find practice-bank puzzles whose key move interferes: it lands between an enemy line piece and something that piece defended,
 *  and the solution later captures (or mates on) that square.   tsx scripts/authoring/mineint.ts [count] [skip] */
import { Chess } from 'chess.js';
import data from '../../src/content/data/practice.generated.json';
const [countS = '30', skipS = '0'] = process.argv.slice(2);
const between = (a: string, bq: string): string[] => {
  const f = (s: string) => [s.charCodeAt(0) - 97, +s[1] - 1];
  const [ax, ay] = f(a), [bx, by] = f(bq); const dx = Math.sign(bx - ax), dy = Math.sign(by - ay);
  if (!(ax === bx || ay === by || Math.abs(ax - bx) === Math.abs(ay - by))) return [];
  const out: string[] = []; let x = ax + dx, y = ay + dy;
  while (x !== bx || y !== by) { out.push(String.fromCharCode(97 + x) + (y + 1)); x += dx; y += dy; }
  return out;
};
let shown = 0, seen = 0;
for (const p of (data as any).puzzles) {
  if (p.solution.length < 3) continue;
  const c = new Chess(p.fen); const me = c.turn(); const opp = me === 'w' ? 'b' : 'w';
  const u = p.solution[0]; const X = u.slice(2, 4);
  // enemy line pieces and what they defend through X
  const hits: string[] = [];
  for (const row of c.board()) for (const sq of row) {
    if (!sq || sq.color !== opp || !'qrb'.includes(sq.type)) continue;
    for (const row2 of c.board()) for (const t of row2) {
      if (!t || t.color !== opp || t.square === sq.square || t.type === 'k') continue;
      const bt = between(sq.square, t.square);
      if (!bt.includes(X)) continue;
      if (sq.type === 'r' && !(sq.square[0] === t.square[0] || sq.square[1] === t.square[1])) continue;
      if (sq.type === 'b' && (sq.square[0] === t.square[0] || sq.square[1] === t.square[1])) continue;
      if (bt.some((s) => s !== X && c.get(s as any))) continue;
      if (c.get(X as any)) continue; // key move must be a non-capture onto the line
      hits.push(`${sq.type.toUpperCase()}${sq.square}->${t.type.toUpperCase()}${t.square}`);
    }
  }
  if (!hits.length) continue;
  const sans: string[] = []; const caps: string[] = [];
  for (let i = 0; i < p.solution.length; i++) { const m = c.move({ from: p.solution[i].slice(0, 2), to: p.solution[i].slice(2, 4), promotion: p.solution[i][4] }); sans.push(m.san); if (i % 2 === 0 && i > 0 && m.captured) caps.push(m.to); }
  const real = hits.filter((h) => caps.includes(h.slice(-2)));
  if (!real.length && !process.env.LOOSE) continue;
  if (process.env.LOOSE && (real.length || !/^[a-h][1-8]|\+/.test(sans[0]))) continue;
  if (seen++ < +skipS) continue;
  console.log(`${p.id} [${p.themes.join(',')}] ${p.rating} ${real.join(' ')} | ${p.fen} | ${sans.join(' ')}`);
  if (++shown >= +countS) break;
}

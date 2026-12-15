/**
 * Plays the Play and Learn opponents against each other, each pair of neighbours in turn, and reports the scores.
 * It answers one question only: is each opponent stronger than the one before it? It does not measure a rating.
 *
 *   npm run check:opponents                       every pair of neighbours, 12 games each
 *   npm run check:opponents -- --pair solid,strong --games 20
 *
 * One engine plays both sides, and its memory is cleared before every move, so neither side borrows the other's search. A game ends by mate, by a draw under the rules,
 * or after 240 half-moves, when a side at least five points of material ahead is given the win and anything else is a draw.
 * Games start from a few short opening sequences, each played once with either colour.
 */
import { Chess } from 'chess.js';
import { createNodeEngine } from '../src/engine/node';
import { PERSONAS, personaMove, type Persona } from '../src/features/play/personas';

const arg = (name: string) => { const i = process.argv.indexOf(`--${name}`); return i >= 0 ? process.argv[i + 1] : undefined; };
const GAMES = parseInt(arg('games') ?? '12', 10);
const only = arg('pair')?.split(',');
const STARTS = ['e4 e5 Nf3 Nc6', 'd4 d5 c4 e6', 'e4 c5 Nf3 d6', 'd4 Nf6 c4 g6', 'c4 e5 Nc3 Nf6', 'e4 e6 d4 d5', 'Nf3 d5 g3 Nf6', 'e4 c6 d4 d5', 'd4 d5 Nf3 Nf6', 'e4 e5 Nc3 Nf6'];
const VALUE: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

function material(c: Chess): number {
  let d = 0;
  for (const row of c.board()) for (const p of row) if (p) d += (p.color === 'w' ? 1 : -1) * VALUE[p.type];
  return d;
}

async function game(white: Persona, black: Persona, start: string): Promise<{ result: 1 | 0 | 0.5; plies: number; how: string }> {
  const c = new Chess();
  for (const san of start.split(' ')) c.move(san);
  let plies = 0;
  while (!c.isGameOver() && plies < 240) {
    const w = c.turn() === 'w';
    engine.newGame();
    const uci = await personaMove(engine, w ? white : black, c.fen());
    if (!uci) break;
    c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
    plies++;
  }
  if (c.isCheckmate()) return { result: c.turn() === 'w' ? 0 : 1, plies, how: 'mate' };
  if (c.isGameOver()) return { result: 0.5, plies, how: 'draw' };
  const m = material(c);
  return { result: m >= 5 ? 1 : m <= -5 ? 0 : 0.5, plies, how: Math.abs(m) >= 5 ? 'material at the move limit' : 'move limit' };
}

const pairs: [Persona, Persona][] = [];
for (let i = 0; i + 1 < PERSONAS.length; i++) pairs.push([PERSONAS[i], PERSONAS[i + 1]]);
const chosen = only ? pairs.filter(([a, b]) => a.id === only[0] && b.id === only[1]) : pairs;
if (!chosen.length) { console.error('No such pair of neighbours. Pairs: ' + pairs.map(([a, b]) => `${a.id},${b.id}`).join('  ')); process.exit(2); }

const engine = createNodeEngine();
await engine.init();
let bad = 0;
for (const [lower, upper] of chosen) {
  let score = 0, wins = 0, draws = 0, losses = 0, plies = 0;
  const t0 = Date.now();
  for (let g = 0; g < GAMES; g++) {
    const start = STARTS[Math.floor(g / 2) % STARTS.length];
    const upperWhite = g % 2 === 0;
    const r = upperWhite ? await game(upper, lower, start) : await game(lower, upper, start);
    const s = upperWhite ? r.result : 1 - r.result;
    score += s; plies += r.plies;
    if (s === 1) wins++; else if (s === 0) losses++; else draws++;
  }
  const ok = score > GAMES / 2;
  if (!ok) bad++;
  console.log(`${upper.id} against ${lower.id}: ${score} of ${GAMES} (${wins} won, ${draws} drawn, ${losses} lost), ${Math.round(plies / GAMES)} half-moves a game on average, ${Math.round((Date.now() - t0) / 1000)} s${ok ? '' : '   NOT STRONGER'}`);
}
console.log(bad ? `${bad} pair(s) out of order.` : 'Every opponent outscored the one before it.');
process.exit(bad ? 1 : 0);

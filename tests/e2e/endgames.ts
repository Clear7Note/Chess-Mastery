/**
 * Plays every second-stage and third-stage endgame position in the real app, with the engine standing in for the learner.
 *
 * The content validator proves that each position is won (or holdable) and that the engine reaches the goal against
 * itself. This run proves the other half: that the trainer in the browser recognises the result, inside the move limit,
 * without calling a sound move a slip. It is slow (a few minutes), so it is not part of `npm run test:e2e`.
 *
 *   npm run build && npm run test:endgames
 *   ENDGAME_ONLY=rook-pawn npm run test:endgames     one exercise
 *   ENDGAME_BAND=3 npm run test:endgames             one stage
 */
import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, type Page } from 'playwright-core';
import { ENDGAME_EXERCISES, startsOf } from '../../src/content/endgames';
import { createNodeEngine } from '../../src/engine/node';

const root = join(import.meta.dirname, '..', '..');
const PORT = process.env.E2E_PORT || '8798';
const BASE = `http://127.0.0.1:${PORT}`;
const chromePath = process.env.CHROME_PATH || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/opt/pw-browsers/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'].find((p) => existsSync(p));
if (!existsSync(join(root, 'dist', 'index.html'))) { console.error('No build found. Run `npm run build` first.'); process.exit(2); }
if (!chromePath) { console.error('No Chrome or Chromium found. Set CHROME_PATH to the browser executable.'); process.exit(2); }

let server: ChildProcess | null = null;
const stopServer = () => { (server as ChildProcess | null)?.kill(); };
async function startServer() {
  server = spawn(process.execPath, ['--import', 'tsx', 'server/index.ts'], { cwd: root, env: { ...process.env, PORT, NODE_ENV: 'production' }, stdio: ['ignore', 'pipe', 'pipe'] });
  for (let i = 0; i < 80; i++) {
    try { const r = await fetch(`${BASE}/api/health`); if (r.ok) return; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('The server did not start.');
}

async function squareXY(page: Page, sq: string) {
  const board = page.locator('[data-testid=board]').first();
  const box = (await board.boundingBox())!;
  const flipped = await board.evaluate((b) => Number(b.querySelector('text.coord')?.getAttribute('x') ?? 0) > 400);
  const f = sq.charCodeAt(0) - 97, r = parseInt(sq[1], 10) - 1;
  const x = flipped ? 7 - f : f, y = flipped ? r : 7 - r;
  return { x: box.x + (x + 0.5) * box.width / 8, y: box.y + (y + 0.5) * box.height / 8 };
}

(async () => {
  await startServer();
  const engine = createNodeEngine(); await engine.init();
  const browser = await chromium.launch({ executablePath: chromePath, args: ['--no-sandbox'] });
  const only = process.env.ENDGAME_ONLY;
  const band = process.env.ENDGAME_BAND ? Number(process.env.ENDGAME_BAND) : 0;
  let failed = 0, played = 0;
  for (const ex of ENDGAME_EXERCISES.filter((e) => (e.band ?? 1) >= 2 && (!band || e.band === band) && (!only || e.id === only))) {
    for (const [i, st] of startsOf(ex).entries()) {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await ctx.newPage();
      await page.addInitScript(() => {
        if (!localStorage.getItem('chess-mastery-learner')) localStorage.setItem('chess-mastery-learner', JSON.stringify({ state: { profile: { onboarded: true, name: 'Tester', rating: 1300, studyMinutes: 30, goals: [], createdAt: Date.now() } }, version: 1 }));
      });
      const label = `${ex.id} position ${i + 1} (${st.goal}, ${st.you === 'w' ? 'White' : 'Black'}, limit ${st.maxMoves})`;
      let mine = 0, verdict = '';
      try {
        await page.goto(`${BASE}/#/endgames/train/${ex.id}?start=${i + 1}`, { waitUntil: 'networkidle' });
        await page.waitForSelector('[data-testid=endgame-trainer] [data-testid=board]');
        const board = page.locator('[data-testid=board]').first();
        const feedback = page.locator('[data-testid=endgame-trainer] [data-testid=feedback]');
        const fenNow = async () => (await board.getAttribute('data-fen'))!;
        // wait until it is the learner's move (the engine may start), or the attempt is over
        const myTurn = () => page.waitForFunction((you) => !!document.querySelector('[data-testid=endgame-trainer] [data-testid=feedback]')
          || (document.querySelector('[data-testid=board]')?.getAttribute('data-fen')?.split(' ')[1] === you && /Your move/.test(document.querySelector('[data-testid=endgame-trainer] .step-kind')?.textContent ?? '')), st.you, { timeout: 60000 });
        engine.newGame();
        for (; mine < st.maxMoves + 2; mine++) {
          await myTurn();
          if (await feedback.count()) break;
          const fen = await fenNow();
          const a = await engine.analyze(fen, { depth: 18, multipv: 1 });
          const uci = a.bestmove ?? a.lines[0]?.pv[0]; if (!uci) throw new Error(`no move for ${fen}`);
          const from = await squareXY(page, uci.slice(0, 2)); await page.mouse.click(from.x, from.y); await page.waitForTimeout(100);
          const to = await squareXY(page, uci.slice(2, 4)); await page.mouse.click(to.x, to.y);
          if (uci.length > 4) await page.locator('.promo button').first().click();
          await page.waitForFunction((f) => document.querySelector('[data-testid=board]')?.getAttribute('data-fen') !== f, fen, { timeout: 10000 });
        }
        await feedback.waitFor({ timeout: 60000 });
        const text = ((await feedback.textContent()) ?? '').replace(/\s+/g, ' ');
        verdict = /^Done/.test(text) ? 'ok' : `FAILED: ${text.slice(0, 220)}`;
      } catch (err) { verdict = `ERROR: ${String((err as Error).message).slice(0, 220)}`; }
      played++; if (verdict !== 'ok') failed++;
      console.log(`${verdict === 'ok' ? '  ok  ' : ' FAIL '} ${label}: ${verdict === 'ok' ? `solved in ${mine} moves` : verdict}`);
      await ctx.close();
    }
  }
  console.log(`\n${played - failed} of ${played} endgame positions solved in the app by the engine.`);
  await browser.close(); stopServer();
  process.exitCode = failed ? 1 : 0;
  engine.terminate();
  setTimeout(() => process.exit(), 300);
})().catch((e) => { console.error(e); stopServer(); process.exit(2); });

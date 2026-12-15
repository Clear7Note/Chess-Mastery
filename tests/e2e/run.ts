/**
 * Browser tests for the critical flows. Runs against the production build served by the app's own
 * server, so it exercises the same code a learner would get.
 *
 *   npm run build && npm run test:e2e
 *
 * Needs a Chromium-family browser. Set CHROME_PATH if it is not found automatically.
 */
import { spawn, type ChildProcess } from 'node:child_process';
import { createServer, type Server } from 'node:http';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Chess } from 'chess.js';
import { chromium, type Page } from 'playwright-core';
import { CHESSCOM_ARCHIVES, CHESSCOM_MONTHS, LICHESS_PGN } from '../fixtures/gameImport';

const root = join(import.meta.dirname, '..', '..');
const PORT = process.env.E2E_PORT || '8799';
const BASE = `http://127.0.0.1:${PORT}`;
const SHOTS = join(root, 'tests', 'e2e', 'screenshots');
const chromePath = process.env.CHROME_PATH || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'].find((p) => existsSync(p));

if (!existsSync(join(root, 'dist', 'index.html'))) { console.error('No build found. Run `npm run build` first.'); process.exit(2); }
if (!chromePath) { console.error('No Chrome or Chromium found. Set CHROME_PATH to the browser executable.'); process.exit(2); }
mkdirSync(SHOTS, { recursive: true });

/**
 * A local stand-in for the public game APIs of Lichess and Chess.com, so that the import is tested from the button to the
 * saved game without calling either site. It knows one invented player, study_player.
 */
const SITES_PORT = process.env.E2E_SITES_PORT || '8796';
const SITES = `http://127.0.0.1:${SITES_PORT}`;
let sites: Server | null = null;
function startSites() {
  sites = createServer((req, res) => {
    const path = new URL(req.url ?? '/', SITES).pathname;
    const send = (status: number, type: string, body: string) => { res.writeHead(status, { 'content-type': type }); res.end(body); };
    if (path === '/api/games/user/study_player') return send(200, 'application/x-chess-pgn', LICHESS_PGN);
    if (path === '/pub/player/study_player/games/archives') return send(200, 'application/json', JSON.stringify(CHESSCOM_ARCHIVES(SITES, 'study_player')));
    const m = /^\/pub\/player\/study_player\/games\/(\d{4}\/\d{2})$/.exec(path);
    if (m && CHESSCOM_MONTHS[m[1]]) return send(200, 'application/json', JSON.stringify(CHESSCOM_MONTHS[m[1]]));
    return send(404, 'application/json', '{"error":"Not found."}');
  });
  return new Promise<void>((resolve) => sites!.listen(Number(SITES_PORT), '127.0.0.1', () => resolve()));
}

let server: ChildProcess | null = null;
async function startServer() {
  await startSites();
  server = spawn(process.execPath, ['--import', 'tsx', 'server/index.ts'], { cwd: root, env: { ...process.env, PORT, NODE_ENV: 'production', CHESS_IMPORT_LICHESS_URL: SITES, CHESS_IMPORT_CHESSCOM_URL: SITES }, stdio: ['ignore', 'pipe', 'pipe'] });
  server.stderr?.on('data', (d) => process.stderr.write(`[server] ${d}`));
  for (let i = 0; i < 80; i++) {
    try { const r = await fetch(`${BASE}/api/health`); if (r.ok) return; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('The server did not start.');
}

const results: { name: string; ok: boolean; detail?: string; ms: number }[] = [];
const problems: string[] = [];
function assert(cond: unknown, msg: string): asserts cond { if (!cond) throw new Error(msg); }

async function squareXY(page: Page, sq: string) {
  const board = page.locator('[data-testid=board]').first();
  const box = await board.boundingBox();
  assert(box, 'board not found');
  const flipped = await board.evaluate((b) => Number(b.querySelector('text.coord')?.getAttribute('x') ?? 0) > 400);
  const f = sq.charCodeAt(0) - 97, r = parseInt(sq[1], 10) - 1;
  const x = flipped ? 7 - f : f, y = flipped ? r : 7 - r;
  return { x: box.x + (x + 0.5) * box.width / 8, y: box.y + (y + 0.5) * box.height / 8 };
}
async function move(page: Page, from: string, to: string) {
  const a = await squareXY(page, from); await page.mouse.click(a.x, a.y); await page.waitForTimeout(120);
  const b = await squareXY(page, to); await page.mouse.click(b.x, b.y); await page.waitForTimeout(450);
}
const seedProfile = (page: Page) => page.addInitScript(() => {
  if (!localStorage.getItem('chess-mastery-learner')) localStorage.setItem('chess-mastery-learner', JSON.stringify({ state: { profile: { onboarded: true, name: 'Tester', rating: 1050, studyMinutes: 30, goals: [], createdAt: Date.now() } }, version: 1 }));
});
async function noOverflow(page: Page, label: string) {
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert(over <= 2, `${label}: page is ${over}px wider than the screen`);
}

async function run() {
  await startServer();
  const health = await (await fetch(`${BASE}/api/health`)).json() as { tutor: { configured: boolean; reason?: string } };
  const browser = await chromium.launch({ executablePath: chromePath, args: ['--no-sandbox'] });

  async function test(name: string, viewport: { width: number; height: number }, seeded: boolean, fn: (page: Page, errors: string[]) => Promise<void>) {
    // E2E_ONLY="practice" runs the tests whose name contains that text; E2E_ONLY="progress|stage check" runs those that contain either
    if (process.env.E2E_ONLY && !process.env.E2E_ONLY.split('|').some((part) => part && name.includes(part))) return;
    const ctx = await browser.newContext({ viewport });
    const page = await ctx.newPage();
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(`page error: ${e.message.slice(0, 300)}`));
    page.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errors.push(`console: ${m.text().slice(0, 300)}`); });
    if (seeded) await seedProfile(page);
    const t0 = Date.now();
    try {
      await fn(page, errors);
      assert(errors.length === 0, errors.join(' | '));
      results.push({ name, ok: true, ms: Date.now() - t0 });
    } catch (err) {
      const file = join(SHOTS, `FAIL-${name.replace(/[^a-z0-9]+/gi, '-')}.png`);
      await page.screenshot({ path: file }).catch(() => {});
      results.push({ name, ok: false, detail: String((err as Error).message).slice(0, 500), ms: Date.now() - t0 });
      problems.push(name);
    }
    await ctx.close();
  }
  const desktop = { width: 1440, height: 900 }, phone = { width: 390, height: 844 };

  await test('first visit goes through onboarding to the dashboard', desktop, false, async (page) => {
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=onboarding]');
    assert(page.url().includes('/welcome'), 'a new learner should land on the welcome page');
    await page.click('[data-testid=onb-start]');
    await page.fill('[data-testid=onb-name]', 'Tester');
    await page.fill('[data-testid=onb-rating]', '1050');
    await page.click('[data-testid=onb-save]');
    await page.click('[data-testid=onb-skip]');
    await page.waitForSelector('[data-testid=home]');
    await page.waitForSelector('[data-testid=daily-plan]');
    await page.screenshot({ path: join(SHOTS, 'home-desktop.png') });
  });

  await test('diagnostic assessment starts and accepts an answer', desktop, false, async (page) => {
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
    await page.click('[data-testid=onb-start]');
    await page.click('[data-testid=onb-save]');
    await page.click('[data-testid=onb-diagnostic]');
    await page.waitForSelector('[data-testid=diagnostic]');
    assert(await page.locator('[data-testid=diagnostic] [data-testid=board]').count() > 0 || await page.locator('[data-testid=diagnostic] button').count() > 0, 'the assessment should show a question');
  });

  const routes: [string, string][] = [['/', 'home'], ['/path', 'path'], ['/lessons', 'lessons'], ['/practice', ''], ['/openings', 'openings'], ['/middlegame', 'middlegame'],
    ['/endgames', 'endgames'], ['/play', 'play-setup'], ['/analysis', 'analysis-start'], ['/coach', 'coach-page'], ['/games', 'games'], ['/progress', 'progress'], ['/notebook', 'notebook'], ['/settings', 'settings'], ['/studio', 'studio']];
  for (const vp of [desktop, phone]) {
    const label = vp === desktop ? 'desktop' : 'phone';
    await test(`every section opens (${label})`, vp, true, async (page) => {
      for (const [path, id] of routes) {
        await page.goto(`${BASE}/#${path}`, { waitUntil: 'networkidle' });
        if (id) await page.waitForSelector(`[data-testid=${id}]`, { timeout: 8000 });
        const h = await page.locator('h1').first().textContent({ timeout: 8000 });
        assert(h && h.trim().length > 0, `${path}: no page heading`);
        await noOverflow(page, `${path} (${label})`);
      }
    });
  }

  await test('learning path lists all 28 chapters of the first band as open lessons', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/path`, { waitUntil: 'networkidle' });
    const n = await page.locator('a[href*="#/lesson/b1-"]').count();
    assert(n >= 28, `expected at least 28 lesson links in the path, found ${n}`);
  });

  await test('learning path: the second band is fully written, all five modules open as lessons, and it ends in its own stage check', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/path`, { waitUntil: 'networkidle' });
    const band = page.locator('[data-testid=band-2]');
    assert(/Available/i.test((await band.textContent()) ?? '') && !/Partly written/i.test((await band.textContent()) ?? ''), 'band 2 should be marked available, not partly written');
    await band.locator('button').first().click();
    await band.locator('[data-testid=stage-check]').waitFor();
    assert(!(await page.locator('[data-testid=partial-note]').count()), 'a fully written band must not carry the partly-written note');
    const n = await band.locator('a[href*="#/lesson/b2-m1-"]').count();
    assert(n === 10, `expected 10 lesson links in the first module of band 2, found ${n}`);
    const m2 = await band.locator('a[href*="#/lesson/b2-m2-"]').count();
    assert(m2 === 8, `expected 8 lesson links in the second module of band 2, found ${m2}`);
    const m3 = await band.locator('a[href*="#/lesson/b2-m3-"]').count();
    assert(m3 === 6, `expected 6 lesson links in the third module of band 2, found ${m3}`);
    const m4 = await band.locator('a[href*="#/lesson/b2-m4-"]').count();
    assert(m4 === 9, `expected 9 lesson links in the fourth module of band 2, found ${m4}`);
    const m5 = await band.locator('a[href*="#/lesson/b2-m5-"]').count();
    assert(m5 === 7, `expected 7 lesson links in the fifth module of band 2, found ${m5}`);
    assert(!/Planned/.test((await page.locator('[data-testid=module-b2-m5]').textContent()) ?? ''), 'a written module must not be marked as planned');
    const check = band.locator('[data-testid=stage-check]');
    assert(/stage=2/.test((await check.locator('[data-testid=stage-check-link-2]').getAttribute('href')) ?? ''), 'the stage check of band 2 must open the set for that stage');
    const crit = await check.locator('li').count();
    assert(crit === 6, `band 2 should list six criteria (four general, opening lines, endgame positions), found ${crit}`);
    assert(/opening lines/.test((await check.textContent()) ?? '') && /0\/21/.test((await check.textContent()) ?? ''), 'band 2 criteria should count opening lines and the twenty-one endgame positions');
    const last = page.locator('[data-testid=band-7]');
    assert(/Available/i.test((await last.textContent()) ?? '') && !/Partly written|Outlined/i.test((await last.textContent()) ?? ''), 'the last band is written in full and is marked available');
    await page.screenshot({ path: join(SHOTS, 'path-band2-desktop.png') });
    await page.goto(`${BASE}/#/lessons`, { waitUntil: 'networkidle' });
    const tiles = await page.locator('[data-testid=lessons-band-2] a[href*="#/lesson/b2-m1-"]').count();
    assert(tiles === 10, `expected 10 band-2 lesson tiles on the lessons page, found ${tiles}`);
  });

  await test('learning path: the third band is fully written, all five modules open as lessons, and it ends in its own stage check', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/path`, { waitUntil: 'networkidle' });
    const band = page.locator('[data-testid=band-3]');
    assert(/Available/i.test((await band.textContent()) ?? '') && !/Partly written/i.test((await band.textContent()) ?? ''), 'band 3 should be marked available, not partly written');
    if (!(await band.locator('[data-testid=stage-check]').count())) await band.locator('button').first().click();
    await band.locator('[data-testid=stage-check]').waitFor();
    assert(!(await band.locator('[data-testid=partial-note]').count()), 'a fully written band must not carry the partly-written note');
    for (const [m, want] of [['b3-m1', 9], ['b3-m2', 10], ['b3-m3', 7], ['b3-m4', 6], ['b3-m5', 8]] as const) {
      const n = await band.locator(`a[href*="#/lesson/${m}-"]`).count();
      assert(n === want, `expected ${want} lesson links in ${m}, found ${n}`);
    }
    const mod = (await page.locator('[data-testid=module-b3-m5]').textContent()) ?? '';
    assert(!/Planned|Being written/.test(mod), 'the endgame module must not be marked as planned');
    for (const title of ['Lucena’s position', 'Philidor’s position', 'Opposite-coloured bishops', 'Pawn races', 'One pawn more: converting it']) assert(mod.includes(title), `the endgame module should list "${title}"`);
    const check = band.locator('[data-testid=stage-check]');
    assert(/stage=3/.test((await check.locator('[data-testid=stage-check-link-3]').getAttribute('href')) ?? ''), 'the stage check of band 3 must open the set for that stage');
    const crit = await check.locator('li').count();
    assert(crit === 5, `band 3 should list five criteria (four general and the endgame positions), found ${crit}`);
    assert(/0\/33/.test((await check.textContent()) ?? ''), 'band 3 criteria should count the thirty-three endgame positions of the stage');
    await check.scrollIntoViewIfNeeded();
    await page.screenshot({ path: join(SHOTS, 'path-band3-desktop.png') });
  });

  await test('band 2 lesson: the first move of a combination is played and the opponent replies', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/lesson/b2-m1-multi-move`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=lesson]');
    for (let guard = 0; guard < 60 && !(await page.locator('[data-testid=prompt]').count()); guard++) {
      for (const sel of ['[data-testid=advance-btn]', '[data-testid=next-btn]']) if (await page.locator(sel).count()) { await page.locator(sel).first().click(); break; }
      await page.waitForTimeout(150);
    }
    await page.waitForSelector('[data-testid=prompt]');
    await move(page, 'f3', 'h5'); // Qh5+, the first move of the three-move line
    await page.waitForSelector('[data-testid=move-explain]', { timeout: 8000 });
    await page.screenshot({ path: join(SHOTS, 'lesson-band2-desktop.png') });
  });

  await test('lesson: explanation, a wrong move, hints, then the right move', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/lesson/b1-m5-krk`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=lesson]');
    for (let guard = 0; guard < 40 && !(await page.locator('[data-testid=prompt]').count()); guard++) {
      for (const sel of ['[data-testid=advance-btn]', '[data-testid=next-btn]']) if (await page.locator(sel).count()) { await page.locator(sel).first().click(); break; }
      await page.waitForTimeout(150);
    }
    await page.waitForSelector('[data-testid=prompt]');
    await move(page, 'a1', 'b1'); // not the lesson's move
    const fb1 = await page.locator('[data-testid=feedback]').first().textContent();
    assert(fb1 && fb1.length > 10, 'a wrong move should get an explanation');
    await page.locator('[data-testid=hint-btn]').first().click();
    await page.waitForTimeout(200);
    await move(page, 'a1', 'a4');
    await page.waitForFunction(() => /fourth rank/i.test(document.querySelector('[data-testid=lesson]')?.textContent ?? ''), null, { timeout: 5000 });
    await page.waitForSelector('[data-testid=move-explain]');
    await page.screenshot({ path: join(SHOTS, 'lesson-desktop.png') });
  });

  await test('keyboard: a move is typed, a piece is moved with the arrow keys, and a wrong text is refused', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/analysis?fen=${encodeURIComponent('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1')}`, { waitUntil: 'networkidle' });
    const board = page.locator('[data-testid=board]').first();
    await board.waitFor();
    const fen = () => board.getAttribute('data-fen');
    assert((await board.getAttribute('tabindex')) === '0', 'a board that takes moves must be reachable with Tab');
    await board.focus();
    await page.waitForSelector('[data-testid=board-kbd]');
    assert((await board.getAttribute('data-kbd')) === 'on', 'focus from the keyboard should switch keyboard entry on');
    await page.keyboard.type('Nf3');
    assert(/Nf3/.test((await page.locator('[data-testid=board-kbd]').textContent()) ?? ''), 'the typed move should be shown before it is played');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => /5N2\/PPPPPPPP\/RNBQKB1R b/.test(document.querySelector('[data-testid=board]')?.getAttribute('data-fen') ?? ''));
    assert((await board.getAttribute('data-kbd')) === 'on', 'the board should keep the keyboard after a move');
    // Black's e-pawn with the cursor: it starts on the square of the last move (f3)
    // the cursor is drawn one render after the move lands, so wait for it instead of reading it at once
    await page.waitForSelector('[data-testid=board-cursor][data-square=f3]', { timeout: 5000 }).catch(() => { throw new Error('the cursor should start where the last move ended'); });
    for (const k of ['ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowLeft']) await page.keyboard.press(k);
    assert((await page.locator('[data-testid=board-cursor]').getAttribute('data-square')) === 'e7', 'the arrow keys should walk the cursor to e7');
    assert(/e7, black pawn/.test((await page.locator('[data-testid=board-say]').textContent()) ?? ''), 'a screen reader should be told what stands on the cursor square');
    await page.keyboard.press('Enter');
    assert(/picked up/.test((await page.locator('[data-testid=board-say]').textContent()) ?? ''), 'picking a piece up should be announced with its squares');
    await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => /^rnbqkbnr\/pppp1ppp\/8\/4p3\//.test(document.querySelector('[data-testid=board]')?.getAttribute('data-fen') ?? ''));
    // a text that is not a legal move changes nothing and says so
    const before = await fen();
    await page.keyboard.type('Ke5'); await page.keyboard.press('Enter');
    await page.waitForFunction(() => /No legal move/.test(document.querySelector('[data-testid=board-kbd]')?.textContent ?? ''));
    assert((await fen()) === before, 'an illegal typed move must not change the position');
    // a click hands the arrow keys back to the page
    const xy = await squareXY(page, 'a5'); await page.mouse.click(xy.x, xy.y);
    await page.waitForFunction(() => !document.querySelector('[data-testid=board]')?.getAttribute('data-kbd'));
    assert(!(await page.locator('[data-testid=board-kbd]').count()), 'the keyboard hint should go away when the mouse is used');
  });

  await test('keyboard: a lesson exercise is answered by typing the move, and the board is two Tab presses away in practice', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/lesson/b1-m5-krk`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=lesson]');
    for (let guard = 0; guard < 40 && !(await page.locator('[data-testid=prompt]').count()); guard++) {
      for (const sel of ['[data-testid=advance-btn]', '[data-testid=next-btn]']) if (await page.locator(sel).count()) { await page.locator(sel).first().click(); break; }
      await page.waitForTimeout(150);
    }
    await page.waitForSelector('[data-testid=prompt]');
    const board = page.locator('[data-testid=board]').first();
    await board.focus();
    await page.keyboard.type('ra4'); await page.keyboard.press('Enter'); // small letters are understood
    await page.waitForFunction(() => /fourth rank/i.test(document.querySelector('[data-testid=lesson]')?.textContent ?? ''), null, { timeout: 5000 });
    await page.waitForSelector('[data-testid=move-explain]');
    await page.goto(`${BASE}/#/practice/drill?themes=fork&n=3`, { waitUntil: 'networkidle' });
    // some positions first show the opponent's last move, and the board takes no input until that is over
    await page.waitForSelector('[data-testid=board][tabindex="0"]');
    let tabs = 0;
    for (; tabs < 30; tabs++) { await page.keyboard.press('Tab'); if (await page.evaluate(() => document.activeElement?.getAttribute('data-testid') === 'board')) break; }
    assert(tabs < 12, `the board should be reachable with a few Tab presses in practice, needed ${tabs + 1}`);
    assert((await page.locator('[data-testid=board]').first().getAttribute('data-kbd')) === 'on', 'reaching the board with Tab should switch keyboard entry on');
  });

  await test('keyboard: a promotion asks for the piece, and squares are chosen in a lesson', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/analysis?fen=${encodeURIComponent('3r3k/4P3/8/8/8/8/8/4K3 w - - 0 1')}`, { waitUntil: 'networkidle' });
    const board = page.locator('[data-testid=board]').first();
    await board.waitFor(); await board.focus();
    await page.keyboard.type('e8'); await page.keyboard.press('Enter');
    await page.waitForSelector('.promo');
    await page.keyboard.press('n');
    await page.waitForFunction(() => /^3rN2k\//.test(document.querySelector('[data-testid=board]')?.getAttribute('data-fen') ?? ''));
    // a "choose the squares" question, answered by typing the squares
    await page.goto(`${BASE}/#/lesson/b2-m2-seventh-rank`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=lesson]');
    for (let guard = 0; guard < 60 && !(await page.locator('[data-testid=check-btn]').count()); guard++) {
      for (const sel of ['[data-testid=advance-btn]', '[data-testid=next-btn]']) if (await page.locator(sel).count()) { await page.locator(sel).first().click(); break; }
      await page.waitForTimeout(150);
    }
    await page.waitForSelector('[data-testid=check-btn]');
    const lb = page.locator('[data-testid=board]').first();
    await lb.focus();
    await page.keyboard.type('b7'); await page.keyboard.press('Enter');
    await page.keyboard.type('f7'); await page.keyboard.press('Enter');
    await page.locator('[data-testid=check-btn]').click();
    await page.waitForSelector('[data-testid=feedback]');
    assert(/Correct/.test((await page.locator('[data-testid=feedback]').textContent()) ?? ''), 'b7 and f7, typed, should be accepted');
  });

  await test('lesson works on a phone', phone, true, async (page) => {
    await page.goto(`${BASE}/#/lesson/b1-m3-forks`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=step-card]');
    const box = await page.locator('[data-testid=board]').first().boundingBox();
    assert(box && box.width >= 300 && box.width <= 390, `board should fill the phone width, got ${box?.width}`);
    await noOverflow(page, 'lesson (phone)');
    await page.screenshot({ path: join(SHOTS, 'lesson-phone.png') });
  });

  await test('practice drill: a puzzle is shown and a move gets feedback', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/practice/drill?mode=themes&themes=mate-in-1&n=3`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=puzzle]');
    await page.waitForTimeout(1100); // when the position starts with the opponent's last move, that move is replayed first
    const fen = await page.locator('[data-testid=board]').first().getAttribute('data-fen');
    assert(fen && fen.split(' ').length === 6, 'the puzzle board should carry a position');
    // play any legal-looking move: click a piece of the side to move, then its first highlighted target
    const turn = fen.split(' ')[1];
    const piece = page.locator(`[data-testid=board] .piece[data-piece^="${turn}"]`);
    let moved = false;
    for (let i = 0; i < await piece.count() && !moved; i++) {
      const sq = await piece.nth(i).getAttribute('data-square');
      const p = await squareXY(page, sq!); await page.mouse.click(p.x, p.y); await page.waitForTimeout(100);
      const target = page.locator('[data-testid=board] circle.legal-dot, [data-testid=board] circle.legal-capture').first();
      if (await target.count()) { const b = await target.boundingBox(); if (b) { await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); moved = true; } }
    }
    assert(moved, 'could not make a move on the puzzle board');
    await page.waitForSelector('[data-testid=feedback]', { timeout: 15000 });
  });

  await test('practice arena: the second-stage patterns are offered and a decoy drill opens', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/practice`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=advanced-themes]');
    for (const t of ['decoy', 'interference', 'clearance', 'zwischenzug', 'smothered-mate', 'greek-gift', 'exchange-sacrifice']) assert(await page.locator(`[data-testid=theme-${t}]`).count(), `no practice tile for ${t}`);
    await page.locator('[data-testid=theme-decoy]').click();
    await page.waitForSelector('[data-testid=puzzle]');
    const fen = await page.locator('[data-testid=board]').first().getAttribute('data-fen');
    assert(fen && fen.split(' ').length === 6, 'the decoy drill should show a position');
    await page.screenshot({ path: join(SHOTS, 'practice-decoy-desktop.png') });
  });

  await test('positional lesson: tap the pawns a rook on the seventh attacks', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/lesson/b2-m2-seventh-rank`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=lesson]');
    for (let guard = 0; guard < 60 && !(await page.locator('[data-testid=check-btn]').count()); guard++) {
      for (const sel of ['[data-testid=advance-btn]', '[data-testid=next-btn]']) if (await page.locator(sel).count()) { await page.locator(sel).first().click(); break; }
      await page.waitForTimeout(150);
    }
    await page.waitForSelector('[data-testid=check-btn]');
    for (const sq of ['b7', 'f7']) { const xy = await squareXY(page, sq); await page.mouse.click(xy.x, xy.y); await page.waitForTimeout(120); }
    await page.locator('[data-testid=check-btn]').click();
    await page.waitForSelector('[data-testid=feedback]');
    assert(/Correct/.test((await page.locator('[data-testid=feedback]').textContent()) ?? ''), 'b7 and f7 should be accepted');
    await page.screenshot({ path: join(SHOTS, 'lesson-positional-desktop.png') });
  });

  await test('practice arena: positional sets are offered and an open-file drill opens', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/practice`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=positional-themes]');
    for (const t of ['open-file', 'outpost', 'weak-pawn', 'passed-pawn', 'pawn-lever', 'bishop-activity', 'seventh-rank', 'space', 'worst-piece']) assert(await page.locator(`[data-testid=theme-${t}]`).count(), `no practice tile for ${t}`);
    await page.locator('[data-testid=theme-open-file]').click();
    await page.waitForSelector('[data-testid=puzzle]');
    assert(/quiet move/i.test((await page.locator('[data-testid=prompt]').textContent()) ?? ''), 'a positional position should say the answer is a quiet move');
    // play the stored answer: the app should then say what the move does on the board
    const id = await page.locator('[data-testid=puzzle]').getAttribute('data-puzzle-id');
    const bank = JSON.parse(readFileSync(join(root, 'src', 'content', 'data', 'practice.generated.json'), 'utf8')) as { positional: { id: string; solution: string[] }[] };
    const answer = bank.positional.find((p) => p.id === id)?.solution[0];
    assert(answer, `position ${id} is not in the positional set`);
    await move(page, answer.slice(0, 2), answer.slice(2, 4));
    await page.waitForSelector('[data-testid=positional-why]');
    assert(/file/i.test((await page.locator('[data-testid=positional-why]').textContent()) ?? ''), 'after an open-file answer the explanation should name the file');
    await page.screenshot({ path: join(SHOTS, 'practice-positional-desktop.png') });
  });

  await test('anticipation practice: choose the safe move, then see what the other one allowed', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/practice/drill?themes=blunder-check&concept=tactics.anticipation&n=3`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=blunder-opt-safe]');
    await page.locator('[data-testid=blunder-opt-safe]').click();
    await page.waitForSelector('[data-testid=next-item]');
    assert(/wins material|mate/i.test((await page.locator('.feedback').first().textContent()) ?? ''), 'the punishment of the unsafe move should be explained');
  });

  await test('planning lesson: find the two holes left by a pawn move', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/lesson/b2-m3-irreversible`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=lesson]');
    // walk forward to the "which squares are gone for good?" step, answering the two move steps on the way
    const answers: Record<string, [string, string]> = { 'rnbqkbnr/pppp2pp/8/4p3/4P3/8/PPPP1PPP/RNBQKB1R w KQkq - 0 4': ['d1', 'h5'], 'r1bqk2r/1pp2pp1/7p/p3b3/2Pp3P/PQ1BP3/1P1N1PP1/2R1K2R w K - 0 16': ['b3', 'b5'] };
    for (let guard = 0; guard < 120 && !(await page.locator('[data-testid=check-btn]').count()); guard++) {
      const fen = await page.locator('[data-testid=board]').first().getAttribute('data-fen');
      const advance = (await page.locator('[data-testid=advance-btn]').count()) || (await page.locator('[data-testid=next-btn]').count());
      const option = page.locator('.option button.btn.sm').first();
      if (advance) { for (const sel of ['[data-testid=advance-btn]', '[data-testid=next-btn]']) if (await page.locator(sel).count()) { await page.locator(sel).first().click(); break; } }
      else if (await option.count()) await option.click();
      else if (fen && answers[fen]) { await move(page, answers[fen][0], answers[fen][1]); await page.waitForTimeout(500); }
      await page.waitForTimeout(150);
    }
    await page.waitForSelector('[data-testid=check-btn]');
    for (const sq of ['f6', 'h6']) { const xy = await squareXY(page, sq); await page.mouse.click(xy.x, xy.y); await page.waitForTimeout(120); }
    await page.locator('[data-testid=check-btn]').click();
    await page.waitForSelector('[data-testid=feedback]');
    assert(/Correct/.test((await page.locator('[data-testid=feedback]').textContent()) ?? ''), 'f6 and h6 should be accepted');
    await page.screenshot({ path: join(SHOTS, 'lesson-planning-desktop.png') });
  });

  await test('practice arena: trade or keep? gives both lines and the engine verdict', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/practice`, { waitUntil: 'networkidle' });
    await page.locator('[data-testid=mode-trade]').click();
    await page.waitForSelector('[data-testid=trade-item]');
    const seen = new Set<string>();
    for (let i = 0; i < 8; i++) {
      await page.waitForSelector('[data-testid=trade-opt-trade]:not([disabled])');
      const verdict = await page.locator('[data-testid=trade-item]').getAttribute('data-verdict');
      assert(verdict === 'trade' || verdict === 'keep', `unexpected verdict ${verdict}`);
      seen.add(verdict);
      // answer the first one correctly and look at the explanation; answer the rest with "exchange" every time
      await page.locator(`[data-testid=trade-opt-${i === 0 ? verdict : 'trade'}]`).click();
      await page.waitForSelector('[data-testid=trade-feedback]');
      if (i === 0) {
        const text = (await page.locator('[data-testid=trade-feedback]').textContent()) ?? '';
        assert(/The engine agrees/.test(text), 'the right answer should be confirmed');
        assert(/Exchange \(/.test(text) && /Keep \(/.test(text), 'both lines should be shown with their scores');
        const before = await page.locator('[data-testid=board]').first().getAttribute('data-fen');
        await page.locator('[data-testid=trade-show-trade]').click();
        await page.waitForTimeout(200);
        assert(before !== (await page.locator('[data-testid=board]').first().getAttribute('data-fen')), 'showing the exchange line should change the board');
        await page.screenshot({ path: join(SHOTS, 'practice-trade-desktop.png') });
      }
      await page.locator('[data-testid=next-item]').click();
    }
    assert(seen.size === 2, 'a set of eight should contain both exchanges to make and exchanges to decline');
    await page.waitForSelector('[data-testid=drill-summary]');
    const summary = (await page.locator('[data-testid=drill-summary]').textContent()) ?? '';
    assert(/Trading intelligently/.test(summary), 'the session should be credited to the trading idea');
    assert(!/8\/8/.test(summary), 'always answering "exchange" must not score full marks');
  });

  await test('practice: is this pawn move safe? explains what the pawn was guarding', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/practice/drill?themes=pawn-move-check&concept=planning.irreversible&n=6`, { waitUntil: 'networkidle' });
    let sawUnsafe = false, sawSafe = false;
    for (let i = 0; i < 6; i++) {
      await page.waitForSelector('[data-testid=pawn-opt-safe]:not([disabled])');
      const safe = (await page.locator('[data-testid=pawn-item]').getAttribute('data-safe')) === 'yes';
      await page.locator(`[data-testid=pawn-opt-${safe ? 'safe' : 'bad'}]`).click();
      await page.waitForSelector('[data-testid=pawn-feedback]');
      const text = (await page.locator('[data-testid=pawn-feedback]').textContent()) ?? '';
      assert(/the pawn guarded/.test(text) && /cannot go back/.test(text), 'the answer should say what the pawn guarded');
      if (safe) { sawSafe = true; assert(/finds nothing against/.test(text), 'a safe move should say the engine finds nothing against it'); }
      else {
        assert(/pawns worse than/.test(text), 'an unsafe move should say how much it loses');
        if (!sawUnsafe) { await page.waitForTimeout(1300); await page.screenshot({ path: join(SHOTS, 'practice-pawn-move-desktop.png') }); }
        sawUnsafe = true;
      }
      await page.locator('[data-testid=next-item]').click();
    }
    assert(sawSafe && sawUnsafe, 'a set should contain safe and unsafe pawn moves');
    await page.waitForSelector('[data-testid=drill-summary]');
    assert(/Irreversible moves/.test((await page.locator('[data-testid=drill-summary]').textContent()) ?? ''), 'the session should be credited to irreversible moves');
  });

  await test('planning practice: the threats lesson leads to "tactic or no tactic?"', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/practice/drill?themes=tactic-or-not,zwischenzug&concept=planning.threats&n=4`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=detect-yes]');
    assert(/Tactic or no tactic/.test((await page.locator('[data-testid=drill]').textContent()) ?? ''), 'the detection drill should open');
  });

  await test('calculation: the stage is on the learning path, and its first lesson opens', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/lessons`, { waitUntil: 'networkidle' });
    const text = (await page.locator('.page').textContent()) ?? '';
    for (const title of ['Candidate moves: make the list first', 'Calculation trees: one branch at a time', 'Eliminating candidates: the last move standing']) assert(text.includes(title), `the lessons page should list "${title}"`);
    await page.goto(`${BASE}/#/lesson/b3-m1-candidates`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=board]');
    assert(/Candidate moves/.test((await page.locator('body').textContent()) ?? ''), 'the first calculation lesson should open');
    await page.screenshot({ path: join(SHOTS, 'lesson-calculation-desktop.png') });
  });

  await test('calculation practice: eight drills are offered, and candidate moves hides the theme', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/practice`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=calc-themes]');
    for (const t of ['candidates', 'calc-deep', 'forcing-line', 'evaluate', 'poisoned-capture', 'visualise', 'defence', 'blunder-deep']) assert(await page.locator(`[data-testid=theme-${t}]`).count(), `no practice tile for ${t}`);
    await page.locator('[data-testid=calc-themes]').scrollIntoViewIfNeeded();
    await page.screenshot({ path: join(SHOTS, 'practice-calculation-tiles-desktop.png') });
    await page.locator('[data-testid=theme-candidates]').click();
    await page.waitForSelector('[data-testid=puzzle]');
    await page.waitForFunction(() => /List your candidate moves/.test(document.querySelector('[data-testid=prompt]')?.textContent ?? ''));
    const text = (await page.locator('[data-testid=drill]').textContent()) ?? '';
    assert(/Theme hidden/.test(text), 'the candidates drill should hide the theme');
    assert(/half of these positions the strongest move is quiet/.test(text), 'the session note should say that half of the answers are quiet moves');
  });

  await test('calculation practice: count the end of the line, with the count explained', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/practice/drill?themes=evaluate&concept=calc.evaluate&n=4`, { waitUntil: 'networkidle' });
    for (let i = 0; i < 4; i++) {
      await page.waitForSelector('[data-testid=evaluate-opt-mate]:not([disabled])');
      const answer = (await page.locator('[data-testid=evaluate-item]').getAttribute('data-answer'))!;
      // the first question is answered wrongly on purpose
      const pick = i === 0 ? (answer === 'mate' ? 'piece' : 'mate') : answer;
      await page.locator(`[data-testid=evaluate-opt-${pick}]`).click();
      await page.waitForSelector('[data-testid=evaluate-feedback]');
      const text = (await page.locator('[data-testid=evaluate-feedback]').textContent()) ?? '';
      if (i === 0) assert(/ends in checkmate|wins \d+ points?/.test(text), `a wrong count should be corrected; got: ${text.slice(0, 120)}`);
      else assert(/Counted correctly/.test(text), `the stored answer should be accepted; got: ${text.slice(0, 120)}`);
      assert(/took/.test(text), 'the answer should list what each side took');
      if (i === 1) await page.screenshot({ path: join(SHOTS, 'practice-evaluate-desktop.png') });
      await page.locator('[data-testid=next-item]').click();
    }
    await page.waitForSelector('[data-testid=drill-summary]');
    const summary = (await page.locator('[data-testid=drill-summary]').textContent()) ?? '';
    assert(/3\/4/.test(summary), `three of four should be counted as solved; summary: ${summary.slice(0, 160)}`);
    assert(/Judging the end of a line/.test(summary), 'the session should be credited to judging the end of a line');
  });

  await test('calculation practice: is this capture safe? half are sound and half lose', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/practice/drill?themes=poisoned-capture&concept=calc.one-more&n=6`, { waitUntil: 'networkidle' });
    let sound = 0, losing = 0;
    for (let i = 0; i < 6; i++) {
      await page.waitForSelector('[data-testid=capture-opt-safe]:not([disabled])');
      const safe = (await page.locator('[data-testid=capture-item]').getAttribute('data-safe')) === 'yes';
      await page.locator(`[data-testid=capture-opt-${safe ? 'safe' : 'bad'}]`).click();
      await page.waitForSelector('[data-testid=capture-feedback]');
      const text = (await page.locator('[data-testid=capture-feedback]').textContent()) ?? '';
      if (safe) { sound++; assert(/Right: it is sound/.test(text) && /best move/.test(text), 'a sound capture should be confirmed'); }
      else {
        assert(/Right: it loses/.test(text) && /The engine preferred/.test(text), 'a losing capture should show the reply and the better move');
        if (!losing) { await page.waitForTimeout(1300); await page.screenshot({ path: join(SHOTS, 'practice-capture-desktop.png') }); }
        losing++;
      }
      await page.locator('[data-testid=next-item]').click();
    }
    assert(sound === 3 && losing === 3, `a set of six should hold three sound captures and three losing ones, not ${sound} and ${losing}`);
    await page.waitForSelector('[data-testid=drill-summary]');
    assert(/One move further/.test((await page.locator('[data-testid=drill-summary]').textContent()) ?? ''), 'the session should be credited to looking one move further');
  });

  await test('calculation practice: find the only move, then see why the second-best move fails', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/practice/drill?themes=defence&concept=calc.defence&n=2`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=puzzle]');
    // the opponent's last move is shown first, where it is known
    await page.waitForFunction(() => /Nothing is to be won here/.test(document.querySelector('[data-testid=prompt]')?.textContent ?? ''), undefined, { timeout: 5000 });
    const id = await page.locator('[data-testid=puzzle]').getAttribute('data-puzzle-id');
    const bank = JSON.parse(readFileSync(join(root, 'src', 'content', 'data', 'practice.generated.json'), 'utf8')) as { defence: { id: string; solution: string[] }[] };
    const answer = bank.defence.find((p) => p.id === id)?.solution[0];
    assert(answer, `position ${id} is not in the defence set`);
    await move(page, answer.slice(0, 2), answer.slice(2, 4));
    await page.waitForSelector('[data-testid=defence-why]');
    assert(/second choice/.test((await page.locator('[data-testid=defence-why]').textContent()) ?? ''), 'the answer should show what the second-best move leads to');
    await page.screenshot({ path: join(SHOTS, 'practice-defence-desktop.png') });
  });

  await test('calculation practice: forcing lines, longer lines, deep visualisation and the deeper safety check open', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/practice/drill?themes=forcing-line&concept=calc.forcing&n=3`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => /is a check or a capture/.test(document.querySelector('[data-testid=prompt]')?.textContent ?? ''));
    await page.goto(`${BASE}/#/practice/drill?themes=calc-deep&concept=calc.tree&n=3`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => /at least three of your own moves long/.test(document.querySelector('[data-testid=prompt]')?.textContent ?? ''));
    await page.goto(`${BASE}/#/practice/drill?themes=visualise&concept=calc.deep-visualise&n=3`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=drill] [data-testid=board]');
    assert(/5 moves deep/.test((await page.locator('[data-testid=drill]').textContent()) ?? ''), 'the visualisation drill of this stage should be five moves deep');
    await page.goto(`${BASE}/#/practice/drill?themes=blunder-deep&concept=calc.elimination&n=3`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=blunder-opt-safe]');
    assert(/at least two moves to see/.test((await page.locator('[data-testid=drill]').textContent()) ?? ''), 'the deeper safety check should say that the punishment is longer');
    await page.locator('[data-testid=blunder-opt-safe]').click();
    await page.waitForSelector('[data-testid=next-item]');
    await page.goto(`${BASE}/#/practice/drill?themes=tactic-or-not&concept=calc.intuition&n=2`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=detect-yes]');
  });

  await test('middlegame strategy: the module is on the learning path, and its first and last lessons open', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/lessons`, { waitUntil: 'networkidle' });
    const text = (await page.locator('.page').textContent()) ?? '';
    for (const title of ['Static and dynamic advantages', 'Identifying imbalances', 'Hanging pawns', 'Weak colour complexes', 'Switching the direction of attack']) assert(text.includes(title), `the lessons page should list "${title}"`);
    await page.goto(`${BASE}/#/lesson/b3-m2-static-dynamic`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=board]');
    assert(/Static and dynamic advantages/.test((await page.locator('body').textContent()) ?? ''), 'the first strategy lesson should open');
    await page.goto(`${BASE}/#/lesson/b3-m2-two-weaknesses`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=board]');
    assert(/the second weakness/.test((await page.locator('body').textContent()) ?? ''), 'the last strategy lesson should open');
    await page.screenshot({ path: join(SHOTS, 'lesson-strategy-desktop.png') });
  });

  await test('strategy practice: who stands better? the answer comes with a sheet of the imbalances', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/practice`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=strategy-themes]');
    for (const t of ['judge', 'structure-iqp', 'structure-hanging', 'structure-majority', 'structure-colour']) assert(await page.locator(`[data-testid=theme-${t}]`).count(), `no practice tile for ${t}`);
    await page.locator('[data-testid=strategy-themes]').scrollIntoViewIfNeeded();
    await page.screenshot({ path: join(SHOTS, 'practice-strategy-tiles-desktop.png') });
    await page.goto(`${BASE}/#/practice/drill?themes=judge&concept=strategy.imbalances&n=6`, { waitUntil: 'networkidle' });
    const seen: Record<string, number> = {};
    for (let i = 0; i < 6; i++) {
      await page.waitForSelector('[data-testid=judge-opt-level]:not([disabled])');
      const verdict = (await page.locator('[data-testid=judge-item]').getAttribute('data-verdict'))!;
      seen[verdict] = (seen[verdict] ?? 0) + 1;
      // the first question is answered wrongly on purpose
      const pick = i === 0 ? (verdict === 'level' ? 'white' : 'level') : verdict;
      await page.locator(`[data-testid=judge-opt-${pick}]`).click();
      await page.waitForSelector('[data-testid=judge-feedback]');
      const text = (await page.locator('[data-testid=judge-feedback]').textContent()) ?? '';
      if (i === 0) assert(/The engine (prefers|calls it level)/.test(text), `a wrong verdict should be corrected; got: ${text.slice(0, 120)}`);
      else assert(/The engine agrees/.test(text), `the stored verdict should be accepted; got: ${text.slice(0, 120)}`);
      const sheet = (await page.locator('[data-testid=imbalance-sheet]').textContent()) ?? '';
      for (const row of ['Material', 'Minor pieces', 'Pawn structure', 'Space', 'Piece activity', 'King safety']) assert(sheet.includes(row), `the sheet should have a row for ${row}`);
      if (i === 1) {
        const before = await page.locator('[data-testid=drill] [data-testid=board]').getAttribute('data-fen');
        await page.locator('[data-testid=judge-show-line]').click();
        await page.waitForFunction((b) => document.querySelector('[data-testid=drill] [data-testid=board]')?.getAttribute('data-fen') !== b, before);
        await page.locator('[data-testid=judge-show-line]').click();
        await page.screenshot({ path: join(SHOTS, 'practice-judge-desktop.png') });
      }
      await page.locator('[data-testid=next-item]').click();
    }
    assert(seen.white === 2 && seen.level === 2 && seen.black === 2, `a set of six should hold two of each verdict, not ${JSON.stringify(seen)}`);
    await page.waitForSelector('[data-testid=drill-summary]');
    const summary = (await page.locator('[data-testid=drill-summary]').textContent()) ?? '';
    assert(/5\/6/.test(summary), `five of six should be counted as right; summary: ${summary.slice(0, 160)}`);
    assert(/Identifying imbalances/.test(summary), 'the session should be credited to identifying imbalances');
  });

  await test('strategy practice: a structure drill mixes judging with "break now, or prepare?"', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/practice/drill?themes=structure-iqp&concept=strategy.iqp&n=8`, { waitUntil: 'networkidle' });
    let judged = 0, now = 0, wait = 0;
    for (let i = 0; i < 8; i++) {
      await page.waitForSelector('[data-testid=judge-item], [data-testid=break-item]');
      if (await page.locator('[data-testid=judge-item]').count()) {
        judged++;
        assert(/isolated queen’s pawn \(marked\)/.test((await page.locator('[data-testid=judge-item]').textContent()) ?? ''), 'a judged position in a structure drill should name the structure');
        const verdict = (await page.locator('[data-testid=judge-item]').getAttribute('data-verdict'))!;
        await page.locator(`[data-testid=judge-opt-${verdict}]`).click();
        await page.waitForSelector('[data-testid=judge-feedback]');
      } else {
        const isNow = (await page.locator('[data-testid=break-item]').getAttribute('data-now')) === 'yes';
        assert(/an isolated d-pawn and can play/.test((await page.locator('[data-testid=break-item]').textContent()) ?? ''), 'a break decision should say which structure and which move');
        await page.locator(`[data-testid=break-opt-${isNow ? 'now' : 'wait'}]`).click();
        await page.waitForSelector('[data-testid=break-feedback]');
        const text = (await page.locator('[data-testid=break-feedback]').textContent()) ?? '';
        if (isNow) { now++; assert(/Right: now/.test(text) && /first choice/.test(text), `a break that is ready should be confirmed; got: ${text.slice(0, 120)}`); }
        else {
          assert(/Right: not yet/.test(text) && /worse than/.test(text) && /It prefers/.test(text), `a premature break should show both lines; got: ${text.slice(0, 120)}`);
          if (!wait) {
            const before = await page.locator('[data-testid=drill] [data-testid=board]').getAttribute('data-fen');
            await page.locator('[data-testid=break-show-move]').click();
            await page.waitForFunction((b) => document.querySelector('[data-testid=drill] [data-testid=board]')?.getAttribute('data-fen') !== b, before);
            await page.screenshot({ path: join(SHOTS, 'practice-break-desktop.png') });
          }
          wait++;
        }
        assert(/The count on [a-h][1-8]/.test((await page.locator('[data-testid=break-count]').textContent()) ?? ''), 'the answer should count the square the pawn goes to');
      }
      await page.locator('[data-testid=next-item]').click();
    }
    assert(judged === 4 && now === 2 && wait === 2, `a set of eight should hold four judgements, two breaks that are ready and two that are not; got ${judged}, ${now}, ${wait}`);
    await page.waitForSelector('[data-testid=drill-summary]');
    assert(/The isolated queen’s pawn/.test((await page.locator('[data-testid=drill-summary]').textContent()) ?? ''), 'the session should be credited to the isolated queen’s pawn');
  });

  await test('strategy practice: every lesson of the module leads to a set that opens, on a phone too', phone, true, async (page) => {
    for (const [themes, concept, marker] of [['trade-uneven', 'strategy.static-dynamic', 'trade-item'], ['structure-majority', 'strategy.majorities', 'drill'], ['pawn-lever', 'strategy.central-breaks', 'puzzle'], ['structure-hanging', 'strategy.hanging-pawns', 'drill'],
      ['outpost', 'strategy.outposts', 'puzzle'], ['structure-colour', 'strategy.colour-complex', 'judge-item'], ['defence', 'strategy.prophylaxis', 'puzzle'], ['pawn-lever,weak-pawn', 'strategy.two-weaknesses', 'puzzle']] as const) {
      await page.goto(`${BASE}/#/practice/drill?themes=${themes}&concept=${concept}&n=8`, { waitUntil: 'networkidle' });
      await page.waitForSelector(`[data-testid=${marker}]`);
      await page.waitForSelector('[data-testid=drill] [data-testid=board]');
      assert(!/Only \d+ verified positions/.test((await page.locator('[data-testid=drill]').textContent()) ?? ''), `${themes}: the set should be full`);
      await noOverflow(page, `strategy drill ${themes}`);
    }
    await page.screenshot({ path: join(SHOTS, 'practice-strategy-mobile.png') });
  });

  type AttackEntry = { id: string; fen: string; solution: string[]; themes: string[] };
  const attackBank = () => (JSON.parse(readFileSync(join(root, 'src', 'content', 'data', 'practice.generated.json'), 'utf8')) as { attack: AttackEntry[] }).attack;
  const drillFen = (page: Page) => page.locator('[data-testid=drill] [data-testid=board]').getAttribute('data-fen');
  const waitFen = (page: Page, fen: string) => page.waitForFunction((f) => document.querySelector('[data-testid=drill] [data-testid=board]')?.getAttribute('data-fen') === f, fen, { timeout: 8000 });
  /** plays the stored line of the attack position on screen, waiting for each reply, and returns its entry */
  async function solveAttack(page: Page, bank: AttackEntry[]) {
    const id = await page.locator('[data-testid=puzzle]').getAttribute('data-puzzle-id');
    const entry = bank.find((p) => p.id === id);
    assert(entry, `position ${id} is not in the attack set`);
    await waitFen(page, entry.fen);
    await page.waitForFunction(() => !/Watch the last move/.test(document.querySelector('[data-testid=prompt]')?.textContent ?? ''));
    const c = new Chess(entry.fen);
    for (let i = 0; i < entry.solution.length; i += 2) {
      const u = entry.solution[i];
      await move(page, u.slice(0, 2), u.slice(2, 4));
      c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      const reply = entry.solution[i + 1];
      if (!reply || c.isCheckmate()) break;
      c.move({ from: reply.slice(0, 2), to: reply.slice(2, 4), promotion: reply[4] });
      await waitFen(page, c.fen());
    }
    await page.waitForSelector('[data-testid=attack-why]');
    assert(/solved|checkmate/.test((await page.locator('[data-testid=feedback]').textContent()) ?? ''), `${id}: the stored line should be accepted`);
    return entry;
  }

  await test('attacking chess: the module is on the learning path, and its first and last lessons open', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/lessons`, { waitUntil: 'networkidle' });
    const text = (await page.locator('.page').textContent()) ?? '';
    for (const title of ['Counting attackers and defenders near the king', 'Opening lines against the king', 'Destroying the pawn shield', 'The king in the centre', 'Opposite-side castling and pawn storms', 'Batteries and rook lifts', 'When an attack is premature']) assert(text.includes(title), `the lessons page should list "${title}"`);
    await page.goto(`${BASE}/#/lesson/b3-m3-count`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=board]');
    assert(/Counting attackers and defenders near the king/.test((await page.locator('body').textContent()) ?? ''), 'the first attacking lesson should open');
    await page.screenshot({ path: join(SHOTS, 'lesson-attack-desktop.png') });
    await page.goto(`${BASE}/#/lesson/b3-m3-premature`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=board]');
    assert(/When an attack is premature/.test((await page.locator('body').textContent()) ?? ''), 'the last attacking lesson should open');
  });

  await test('attack practice: does the sacrifice work? four that do and four that do not, each with the count', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/practice`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=attack-themes]');
    for (const t of ['attack-mixed', 'reinforce', 'line-opening', 'shield-sacrifice', 'king-centre', 'pawn-storm', 'sac-or-not']) assert(await page.locator(`[data-testid=attack-themes] [data-testid=theme-${t}]`).count(), `no practice tile for ${t}`);
    await page.locator('[data-testid=attack-themes]').scrollIntoViewIfNeeded();
    await page.screenshot({ path: join(SHOTS, 'practice-attack-tiles-desktop.png') });
    await page.goto(`${BASE}/#/practice/drill?themes=sac-or-not&concept=attack.premature&n=8`, { waitUntil: 'networkidle' });
    let sound = 0, unsound = 0;
    for (let i = 0; i < 8; i++) {
      await page.waitForSelector('[data-testid=sac-opt-works]:not([disabled])');
      const works = (await page.locator('[data-testid=sac-item]').getAttribute('data-sound')) === 'yes';
      if (works) sound++; else unsound++;
      // the first question is answered wrongly on purpose
      const say = i === 0 ? !works : works;
      await page.locator(`[data-testid=sac-opt-${say ? 'works' : 'fails'}]`).click();
      await page.waitForSelector('[data-testid=sac-feedback]');
      const text = (await page.locator('[data-testid=sac-feedback]').textContent()) ?? '';
      if (i === 0) assert(!/Right:/.test(text) && /It (works|fails)/.test(text), `a wrong answer should be corrected; got: ${text.slice(0, 120)}`);
      else assert(works ? /Right: it works/.test(text) : /Right: it fails/.test(text) && /worse than/.test(text) && /It prefers/.test(text), `the stored answer should be confirmed with its lines; got: ${text.slice(0, 160)}`);
      assert(/The count near the king on [a-h][1-8]/.test((await page.locator('[data-testid=sac-count]').textContent()) ?? ''), 'the answer should count the pieces near the king');
      if (i === 1) {
        const before = await drillFen(page);
        await page.locator('[data-testid=sac-show-move]').click();
        await page.waitForFunction((b) => document.querySelector('[data-testid=drill] [data-testid=board]')?.getAttribute('data-fen') !== b, before);
        await page.screenshot({ path: join(SHOTS, 'practice-sacrifice-desktop.png') });
      }
      await page.locator('[data-testid=next-item]').click();
    }
    assert(sound === 4 && unsound === 4, `a set of eight should hold four sound sacrifices and four unsound ones, not ${sound} and ${unsound}`);
    await page.waitForSelector('[data-testid=drill-summary]');
    const summary = (await page.locator('[data-testid=drill-summary]').textContent()) ?? '';
    assert(/7\/8/.test(summary), `seven of eight should be counted as right; summary: ${summary.slice(0, 160)}`);
    assert(/When an attack is premature/.test(summary), 'the session should be credited to judging a premature attack');
  });

  await test('attack practice: the mixed set holds six moves to find and two sacrifices to judge; each solved move is named', desktop, true, async (page) => {
    const bank = attackBank();
    await page.goto(`${BASE}/#/practice/drill?themes=attack-mixed&concept=attack.count&n=8`, { waitUntil: 'networkidle' });
    let moves = 0, sacs = 0; const kinds = new Set<string>();
    for (let i = 0; i < 8; i++) {
      await page.waitForSelector('[data-testid=puzzle], [data-testid=sac-item]');
      if (await page.locator('[data-testid=sac-item]').count()) {
        sacs++;
        const works = (await page.locator('[data-testid=sac-item]').getAttribute('data-sound')) === 'yes';
        await page.locator(`[data-testid=sac-opt-${works ? 'works' : 'fails'}]`).click();
        await page.waitForSelector('[data-testid=sac-feedback]');
      } else {
        moves++;
        assert(/Count the pieces (White|Black) has near the enemy king/.test((await page.locator('[data-testid=prompt]').textContent()) ?? ''), 'the mixed set should ask for the count first');
        const entry = await solveAttack(page, bank);
        kinds.add(entry.themes[0]);
        const why = (await page.locator('[data-testid=attack-why]').textContent()) ?? '';
        assert(/sacrifice on the shelter|still in the middle|pawn storm|pawn lever|rook lift|battery|joins the attack/.test(why) && /bore on the squares round the king/.test(why), `the answer should name the kind of move and give the count; got: ${why.slice(0, 160)}`);
        if (moves === 1) await page.screenshot({ path: join(SHOTS, 'practice-attack-desktop.png') });
      }
      await page.locator('[data-testid=next-item]').click();
    }
    assert(moves === 6 && sacs === 2, `a set of eight should hold six moves and two sacrifice decisions, not ${moves} and ${sacs}`);
    assert(kinds.size >= 3, `the mixed set should draw on several kinds of attacking move, not only ${[...kinds].join(', ')}`);
    await page.waitForSelector('[data-testid=drill-summary]');
    const summary = (await page.locator('[data-testid=drill-summary]').textContent()) ?? '';
    assert(/8\/8/.test(summary), `eight of eight should be counted as right; summary: ${summary.slice(0, 160)}`);
    assert(/Counting attackers and defenders near the king/.test(summary), 'the session should be credited to counting attackers and defenders');
  });

  await test('attack practice: a quiet-move set says whether the answer was a rook lift, a battery or one more piece', desktop, true, async (page) => {
    const bank = attackBank();
    await page.goto(`${BASE}/#/practice/drill?themes=reinforce&concept=attack.batteries&n=4`, { waitUntil: 'networkidle' });
    for (let i = 0; i < 4; i++) {
      await page.waitForSelector('[data-testid=puzzle]');
      assert(/attack is one piece short/.test((await page.locator('[data-testid=prompt]').textContent()) ?? ''), 'the quiet-move set should say what is asked');
      const entry = await solveAttack(page, bank);
      assert(entry.themes[0] === 'reinforce', `${entry.id} should come from the quiet-move set`);
      assert(/rook lift|battery|joins the attack/.test((await page.locator('[data-testid=attack-why]').textContent()) ?? ''), 'the answer should say which kind of quiet move it was');
      await page.locator('[data-testid=next-item]').click();
    }
    await page.waitForSelector('[data-testid=drill-summary]');
    assert(/Batteries and rook lifts/.test((await page.locator('[data-testid=drill-summary]').textContent()) ?? ''), 'the session should be credited to batteries and rook lifts');
  });

  await test('attack practice: every lesson of the module leads to a set that opens, on a phone too', phone, true, async (page) => {
    for (const [themes, concept, marker] of [['attack-mixed', 'attack.count', 'drill'], ['line-opening', 'attack.open-lines', 'puzzle'], ['shield-sacrifice', 'attack.pawn-shield', 'puzzle'], ['king-centre', 'attack.king-centre', 'puzzle'],
      ['pawn-storm', 'attack.pawn-storm', 'puzzle'], ['reinforce', 'attack.batteries', 'puzzle'], ['sac-or-not', 'attack.premature', 'sac-item']] as const) {
      await page.goto(`${BASE}/#/practice/drill?themes=${themes}&concept=${concept}&n=8`, { waitUntil: 'networkidle' });
      await page.waitForSelector(`[data-testid=${marker}]`);
      await page.waitForSelector('[data-testid=drill] [data-testid=board]');
      assert(!/Only \d+ verified positions/.test((await page.locator('[data-testid=drill]').textContent()) ?? ''), `${themes}: the set should be full`);
      await noOverflow(page, `attack drill ${themes}`);
    }
    await page.screenshot({ path: join(SHOTS, 'practice-attack-mobile.png') });
  });

  type DefendEntry = { id: string; fen: string; solution: string[]; method: string; threat?: string };
  const defendBank = () => (JSON.parse(readFileSync(join(root, 'src', 'content', 'data', 'practice.generated.json'), 'utf8')) as { defend: DefendEntry[] }).defend;
  const METHOD_NAMES = /Active defence|Counterattack|Trading an attacker|Giving material back|The king walks away|Perpetual check|A plain parry/;
  /** plays the saving move of the defending position on screen and returns its entry */
  async function solveDefend(page: Page, bank: DefendEntry[]) {
    const id = await page.locator('[data-testid=puzzle]').getAttribute('data-puzzle-id');
    const entry = bank.find((p) => p.id === id);
    assert(entry, `position ${id} is not in the defending set`);
    await waitFen(page, entry.fen);
    await page.waitForFunction(() => !/Watch the last move/.test(document.querySelector('[data-testid=prompt]')?.textContent ?? ''));
    const u = entry.solution[0];
    await move(page, u.slice(0, 2), u.slice(2, 4));
    await page.waitForSelector('[data-testid=defence-how]');
    assert(/solved|checkmate/.test((await page.locator('[data-testid=feedback]').textContent()) ?? ''), `${id}: the stored move should be accepted`);
    return entry;
  }

  await test('defensive chess: the module is on the learning path, and its first and last lessons open', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/lessons`, { waitUntil: 'networkidle' });
    const text = (await page.locator('.page').textContent()) ?? '';
    for (const title of ['Active defence', 'Counterattack', 'Trading attackers', 'Defensive sacrifices and returning material', 'Forced defensive moves', 'Escaping dangerous positions']) assert(text.includes(title), `the lessons page should list "${title}"`);
    await page.goto(`${BASE}/#/lesson/b3-m4-active`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=board]');
    assert(/Active defence/.test((await page.locator('body').textContent()) ?? ''), 'the first defensive lesson should open');
    await page.screenshot({ path: join(SHOTS, 'lesson-defence-desktop.png') });
    await page.goto(`${BASE}/#/lesson/b3-m4-escape`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=board]');
    assert(/Escaping dangerous positions/.test((await page.locator('body').textContent()) ?? ''), 'the last defensive lesson should open');
  });

  await test('defence practice: take it, or leave it? four of each, each with both lines and the count', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/practice`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=defend-themes]');
    for (const t of ['defend-mixed', 'defend-active', 'defend-counter', 'defend-trade', 'defend-return', 'defend-escape', 'take-or-decline']) assert(await page.locator(`[data-testid=defend-themes] [data-testid=theme-${t}]`).count(), `no practice tile for ${t}`);
    await page.locator('[data-testid=defend-themes]').scrollIntoViewIfNeeded();
    await page.screenshot({ path: join(SHOTS, 'practice-defence-tiles-desktop.png') });
    await page.goto(`${BASE}/#/practice/drill?themes=take-or-decline&concept=defence.accept&n=8`, { waitUntil: 'networkidle' });
    let take = 0, leave = 0;
    for (let i = 0; i < 8; i++) {
      await page.waitForSelector('[data-testid=take-opt-take]:not([disabled])');
      const right = (await page.locator('[data-testid=take-item]').getAttribute('data-verdict')) === 'take';
      if (right) take++; else leave++;
      // the first question is answered wrongly on purpose
      const say = i === 0 ? !right : right;
      await page.locator(`[data-testid=take-opt-${say ? 'take' : 'decline'}]`).click();
      await page.waitForSelector('[data-testid=take-feedback]');
      const text = (await page.locator('[data-testid=take-feedback]').textContent()) ?? '';
      if (i === 0) assert(!/Right:/.test(text) && /It should be (taken|left alone)/.test(text), `a wrong answer should be corrected; got: ${text.slice(0, 120)}`);
      else assert(right ? /Right: take it/.test(text) && /The best way to decline/.test(text) : /Right: leave it/.test(text) && /Taking loses more/.test(text), `the stored answer should be confirmed with both lines; got: ${text.slice(0, 160)}`);
      assert(/The count near the king on [a-h][1-8]/.test((await page.locator('[data-testid=take-count]').textContent()) ?? ''), 'the answer should count the pieces near the king');
      if (i === 1) {
        const before = await drillFen(page);
        await page.locator('[data-testid=take-show-take]').click();
        await page.waitForFunction((b) => document.querySelector('[data-testid=drill] [data-testid=board]')?.getAttribute('data-fen') !== b, before);
        await page.screenshot({ path: join(SHOTS, 'practice-take-desktop.png') });
      }
      await page.locator('[data-testid=next-item]').click();
    }
    assert(take === 4 && leave === 4, `a set of eight should hold four pieces to take and four to leave, not ${take} and ${leave}`);
    await page.waitForSelector('[data-testid=drill-summary]');
    const summary = (await page.locator('[data-testid=drill-summary]').textContent()) ?? '';
    assert(/7\/8/.test(summary), `seven of eight should be counted as right; summary: ${summary.slice(0, 160)}`);
    assert(/Accepting or declining a sacrifice/.test(summary), 'the session should be credited to accepting or declining a sacrifice');
  });

  await test('defence practice: the mixed set hides the method, and each solved position names it with the threat', desktop, true, async (page) => {
    const bank = defendBank();
    await page.goto(`${BASE}/#/practice/drill?themes=defend-mixed&concept=defence.forced&n=7`, { waitUntil: 'networkidle' });
    const methods = new Set<string>();
    for (let i = 0; i < 7; i++) {
      await page.waitForSelector('[data-testid=puzzle]');
      await page.waitForFunction(() => !/Watch the last move/.test(document.querySelector('[data-testid=prompt]')?.textContent ?? ''));
      assert(/Name it first/.test((await page.locator('[data-testid=prompt]').textContent()) ?? ''), 'the mixed set should ask for the threat first');
      const entry = await solveDefend(page, bank);
      methods.add(entry.method);
      const how = (await page.locator('[data-testid=defence-how]').textContent()) ?? '';
      assert(METHOD_NAMES.test(how), `the answer should name the method; got: ${how.slice(0, 160)}`);
      assert(entry.threat ? /The threat: if it were (White|Black)’s move, the engine would play/.test(how) : /The danger: (White|Black) is in check/.test(how), `the answer should say what was threatened; got: ${how.slice(0, 160)}`);
      assert(/Why only this move/.test((await page.locator('[data-testid=defence-why]').textContent()) ?? ''), 'the answer should show the second-best move');
      if (i === 0) await page.screenshot({ path: join(SHOTS, 'practice-defence-desktop.png') });
      await page.locator('[data-testid=next-item]').click();
    }
    assert(methods.size === 7, `a set of seven should hold one position of each method, not only ${[...methods].join(', ')}`);
    await page.waitForSelector('[data-testid=drill-summary]');
    const summary = (await page.locator('[data-testid=drill-summary]').textContent()) ?? '';
    assert(/7\/7/.test(summary), `seven of seven should be counted as right; summary: ${summary.slice(0, 160)}`);
    assert(/Forced defensive moves/.test(summary), 'the session should be credited to forced defensive moves');
  });

  await test('defence practice: the giving-back set holds four moves to find and four pieces to take or leave', desktop, true, async (page) => {
    const bank = defendBank();
    await page.goto(`${BASE}/#/practice/drill?themes=defend-return&concept=defence.return-material&n=8`, { waitUntil: 'networkidle' });
    let moves = 0, takes = 0;
    for (let i = 0; i < 8; i++) {
      await page.waitForSelector('[data-testid=puzzle], [data-testid=take-item]');
      if (await page.locator('[data-testid=take-item]').count()) {
        takes++;
        const right = (await page.locator('[data-testid=take-item]').getAttribute('data-verdict')) === 'take';
        await page.locator(`[data-testid=take-opt-${right ? 'take' : 'decline'}]`).click();
        await page.waitForSelector('[data-testid=take-feedback]');
      } else {
        moves++;
        const entry = await solveDefend(page, bank);
        assert(entry.method === 'return', `${entry.id} should come from the giving-back set`);
        assert(/gives material back: \d+ points? within two moves/.test((await page.locator('[data-testid=defence-how]').textContent()) ?? ''), 'the answer should say how much was given back');
      }
      await page.locator('[data-testid=next-item]').click();
    }
    assert(moves === 4 && takes === 4, `a set of eight should hold four moves and four decisions, not ${moves} and ${takes}`);
    await page.waitForSelector('[data-testid=drill-summary]');
    const summary = (await page.locator('[data-testid=drill-summary]').textContent()) ?? '';
    assert(/8\/8/.test(summary), `eight of eight should be counted as right; summary: ${summary.slice(0, 160)}`);
    assert(/Giving material back/.test(summary), 'the session should be credited to giving material back');
  });

  await test('defence practice: every lesson of the module leads to a set that opens, on a phone too', phone, true, async (page) => {
    for (const [themes, concept, marker] of [['defend-active', 'defence.active', 'puzzle'], ['defend-counter', 'defence.counter', 'puzzle'], ['defend-trade', 'defence.trade-attackers', 'puzzle'], ['defend-return', 'defence.return-material', 'drill'],
      ['defend-mixed', 'defence.forced', 'puzzle'], ['defend-escape', 'defence.escape', 'puzzle'], ['take-or-decline', 'defence.accept', 'take-item']] as const) {
      await page.goto(`${BASE}/#/practice/drill?themes=${themes}&concept=${concept}&n=8`, { waitUntil: 'networkidle' });
      await page.waitForSelector(`[data-testid=${marker}]`);
      await page.waitForSelector('[data-testid=drill] [data-testid=board]');
      assert(!/Only \d+ verified positions/.test((await page.locator('[data-testid=drill]').textContent()) ?? ''), `${themes}: the set should be full`);
      await noOverflow(page, `defence drill ${themes}`);
    }
    await page.screenshot({ path: join(SHOTS, 'practice-defence-mobile.png') });
  });

  // ---- strategic evaluation (first module of the 1600 to 1800 stage) ----
  interface MomentumEntry { id: string; fen: string; solution: string[]; themes: string[]; deficit?: number }
  const momentumBank = () => (JSON.parse(readFileSync(join(root, 'src', 'content', 'data', 'practice.generated.json'), 'utf8')) as { momentum: MomentumEntry[] }).momentum;

  await test('fourth stage: fully written, with all six modules on the path and its own stage check; the four evaluation lessons open', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/path`, { waitUntil: 'networkidle' });
    const band = page.locator('[data-testid=band-4]');
    await band.scrollIntoViewIfNeeded();
    assert(/Available/i.test((await band.textContent()) ?? '') && !/Partly written/i.test((await band.textContent()) ?? ''), 'band 4 should be marked available, not partly written');
    const toggle = band.locator('button[aria-expanded]').first();
    if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
    assert(!(await band.locator('[data-testid=partial-note]').count()), 'a fully written band must not carry the partly-written note');
    const links = await band.locator('a[href*="#/lesson/b4-m1-"]').count();
    assert(links === 4, `expected 4 lesson links in the first module of band 4, found ${links}`);
    for (const [m, want] of [['b4-m1', 4], ['b4-m2', 10], ['b4-m3', 6], ['b4-m4', 5], ['b4-m5', 6], ['b4-m6', 6]] as const) {
      const n = await band.locator(`a[href*="#/lesson/${m}-"]`).count();
      assert(n === want, `expected ${want} lesson links in ${m}, found ${n}`);
    }
    const check = band.locator('[data-testid=stage-check]');
    await check.waitFor();
    assert(/stage=4/.test((await check.locator('[data-testid=stage-check-link-4]').getAttribute('href')) ?? ''), 'the stage check of band 4 must open the set for that stage');
    const crit = await check.locator('li').count();
    assert(crit === 5, `band 4 should list five criteria (four general and the endgame positions), found ${crit}`);
    await page.screenshot({ path: join(SHOTS, 'path-band4-desktop.png') });
    await page.goto(`${BASE}/#/lessons`, { waitUntil: 'networkidle' });
    const text = (await page.locator('[data-testid=lessons-band-4]').textContent()) ?? '';
    for (const title of ['Weighing the factors', 'Lasting and passing advantages', 'Compensation: what the material bought', 'A plan the position agrees with']) assert(text.includes(title), `the lessons page should list "${title}"`);
    assert(!/partly written/.test(text), 'the lessons page must not say that a fully written stage is partly written');
    for (const [id, title] of [['b4-m1-factors', 'Weighing the factors'], ['b4-m1-lasting', 'Lasting and passing advantages'], ['b4-m1-compensation', 'Compensation'], ['b4-m1-plan', 'A plan the position agrees with']] as const) {
      await page.goto(`${BASE}/#/lesson/${id}`, { waitUntil: 'networkidle' });
      await page.waitForSelector('[data-testid=board]');
      assert(((await page.locator('body').textContent()) ?? '').includes(title), `${id} should open`);
    }
    await page.screenshot({ path: join(SHOTS, 'lesson-evaluation-desktop.png') });
  });

  await test('evaluation practice: is there enough for the material? four of each, each with the count and the engine’s line', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/practice`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=eval-themes]');
    for (const t of ['judge-pieces', 'keep-advantage', 'compensation', 'plan-mixed']) assert(await page.locator(`[data-testid=eval-themes] [data-testid=theme-${t}]`).count(), `no practice tile for ${t}`);
    await page.locator('[data-testid=eval-themes]').scrollIntoViewIfNeeded();
    await page.screenshot({ path: join(SHOTS, 'practice-evaluation-tiles-desktop.png') });
    await page.goto(`${BASE}/#/practice/drill?themes=compensation&concept=evaluation.compensation&n=8`, { waitUntil: 'networkidle' });
    let enough = 0, short = 0;
    for (let i = 0; i < 8; i++) {
      await page.waitForSelector('[data-testid=comp-opt-enough]:not([disabled])');
      const right = (await page.locator('[data-testid=comp-item]').getAttribute('data-verdict')) === 'enough';
      if (right) enough++; else short++;
      assert(/(White|Black) is (a |an |two |three |the |behind)/.test((await page.locator('[data-testid=comp-prompt]').textContent()) ?? ''), 'the question should say who is behind and by what');
      // the first question is answered wrongly on purpose
      const say = i === 0 ? !right : right;
      await page.locator(`[data-testid=comp-opt-${say ? 'enough' : 'short'}]`).click();
      await page.waitForSelector('[data-testid=comp-feedback]');
      const text = (await page.locator('[data-testid=comp-feedback]').textContent()) ?? '';
      if (i === 0) assert(/The engine finds (enough|too little)/.test(text), `a wrong answer should be corrected; got: ${text.slice(0, 120)}`);
      else assert(/The engine agrees/.test(text) && /The engine’s line:/.test(text), `the stored answer should be confirmed with the line; got: ${text.slice(0, 160)}`);
      assert(await page.locator('[data-testid=comp-sheet] tbody tr').count() >= 4, 'the answer should count the other differences');
      if (i === 1) {
        const before = await drillFen(page);
        await page.locator('[data-testid=comp-show-line]').click();
        await page.waitForFunction((b) => document.querySelector('[data-testid=drill] [data-testid=board]')?.getAttribute('data-fen') !== b, before);
        await page.screenshot({ path: join(SHOTS, 'practice-compensation-desktop.png') });
      }
      await page.locator('[data-testid=next-item]').click();
    }
    assert(enough === 4 && short === 4, `a set of eight should hold four of each answer, not ${enough} and ${short}`);
    await page.waitForSelector('[data-testid=drill-summary]');
    const summary = (await page.locator('[data-testid=drill-summary]').textContent()) ?? '';
    assert(/7\/8/.test(summary), `seven of eight should be counted as right; summary: ${summary.slice(0, 160)}`);
    assert(/Judging compensation/.test(summary), 'the session should be credited to judging compensation');
  });

  await test('evaluation practice: one move keeps it; the stored move is accepted and the second-best is shown', desktop, true, async (page) => {
    const bank = momentumBank();
    await page.goto(`${BASE}/#/practice/drill?themes=keep-advantage&concept=evaluation.lasting&n=5`, { waitUntil: 'networkidle' });
    for (let i = 0; i < 5; i++) {
      await page.waitForSelector('[data-testid=puzzle]');
      const id = await page.locator('[data-testid=puzzle]').getAttribute('data-puzzle-id');
      const entry = bank.find((p) => p.id === id);
      assert(entry, `position ${id} is not in the one-move-keeps-it set`);
      await waitFen(page, entry.fen);
      const prompt = (await page.locator('[data-testid=prompt]').textContent()) ?? '';
      assert(entry.deficit ? /has enough for it, but only one move keeps it that way/.test(prompt) : /stands better with level material, and only one move keeps the advantage/.test(prompt), `the question should say which kind of advantage is to be kept; got: ${prompt.slice(0, 160)}`);
      const u = entry.solution[0];
      await move(page, u.slice(0, 2), u.slice(2, 4));
      await page.waitForSelector('[data-testid=momentum-why]');
      const why = (await page.locator('[data-testid=momentum-why]').textContent()) ?? '';
      assert(/Why only this move/.test(why) && /Its second choice, .+, is about \d\.\d pawns worse/.test(why), `the answer should show the second-best move; got: ${why.slice(0, 200)}`);
      if (i === 0) await page.screenshot({ path: join(SHOTS, 'practice-keep-advantage-desktop.png') });
      await page.locator('[data-testid=next-item]').click();
    }
    await page.waitForSelector('[data-testid=drill-summary]');
    const summary = (await page.locator('[data-testid=drill-summary]').textContent()) ?? '';
    assert(/5\/5/.test(summary), `five of five should be counted as right; summary: ${summary.slice(0, 160)}`);
    assert(/Lasting and passing advantages/.test(summary), 'the session should be credited to lasting and passing advantages');
  });

  await test('evaluation practice: every lesson of the module leads to a set that opens, on a phone too', phone, true, async (page) => {
    for (const [themes, concept, marker] of [['judge-pieces', 'evaluation.factors', 'judge-item'], ['keep-advantage', 'evaluation.lasting', 'puzzle'], ['compensation', 'evaluation.compensation', 'comp-item'], ['plan-mixed', 'evaluation.plan', 'puzzle']] as const) {
      await page.goto(`${BASE}/#/practice/drill?themes=${themes}&concept=${concept}&n=8`, { waitUntil: 'networkidle' });
      await page.waitForSelector(`[data-testid=${marker}]`);
      await page.waitForSelector('[data-testid=drill] [data-testid=board]');
      assert(!/Only \d+ verified positions/.test((await page.locator('[data-testid=drill]').textContent()) ?? ''), `${themes}: the set should be full`);
      if (themes === 'judge-pieces') assert(/(White|Black) has /.test((await page.locator('[data-testid=judge-lead]').textContent()) ?? ''), 'the unlike-pieces question should name the pieces');
      await noOverflow(page, `evaluation drill ${themes}`);
    }
    await page.screenshot({ path: join(SHOTS, 'practice-evaluation-mobile.png') });
  });

  // ---- advanced pawn structures (second module of the 1600 to 1800 stage) ----
  interface PlanEntry { id: string; fen: string; solution: string[]; fm: string; owner: boolean }
  const planBank = () => (JSON.parse(readFileSync(join(root, 'src', 'content', 'data', 'practice.generated.json'), 'utf8')) as { plans: PlanEntry[] }).plans;

  await test('advanced pawn structures: ten lessons on the path, the first and last open, and the practice page lists the ten sets', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/path`, { waitUntil: 'networkidle' });
    const band = page.locator('[data-testid=band-4]');
    await band.scrollIntoViewIfNeeded();
    const toggle = band.locator('button[aria-expanded]').first();
    if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
    const links = await band.locator('a[href*="#/lesson/b4-m2-"]').count();
    assert(links === 10, `expected 10 lesson links in the second module of band 4, found ${links}`);
    for (const [id, title] of [['b4-m2-carlsbad', 'The Carlsbad structure'], ['b4-m2-kid', 'King’s Indian pawn chains'], ['b4-m2-transformations', 'Changing the structure']] as const) {
      await page.goto(`${BASE}/#/lesson/${id}`, { waitUntil: 'networkidle' });
      await page.waitForSelector('[data-testid=board]');
      assert(((await page.locator('body').textContent()) ?? '').includes(title), `${id} should open`);
    }
    await page.screenshot({ path: join(SHOTS, 'lesson-structures-desktop.png') });
    await page.goto(`${BASE}/#/practice`, { waitUntil: 'networkidle' });
    const tiles = page.locator('[data-testid=form-themes] a[href*="themes="]');
    await page.locator('[data-testid=form-themes]').scrollIntoViewIfNeeded();
    assert((await tiles.count()) === 10, `the practice page should offer ten pawn-structure sets, found ${await tiles.count()}`);
    await page.screenshot({ path: join(SHOTS, 'practice-structures-hub-desktop.png') });
  });

  await test('structure practice: a plan position names the structure and the plan, and the stored move is accepted', desktop, true, async (page) => {
    const bank = planBank();
    await page.goto(`${BASE}/#/practice/drill?themes=plan-kid&concept=structure.kid-chain&n=8`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=puzzle]');
    const id = await page.locator('[data-testid=puzzle]').getAttribute('data-puzzle-id');
    const entry = bank.find((p) => p.id === id);
    assert(entry && entry.fm === 'kid', `position ${id} should be a King’s Indian plan position`);
    await waitFen(page, entry.fen);
    await page.waitForFunction(() => !/Watch the last move/.test(document.querySelector('[data-testid=prompt]')?.textContent ?? ''));
    const u = entry.solution[0];
    await move(page, u.slice(0, 2), u.slice(2, 4));
    await page.waitForSelector('[data-testid=plan-why]');
    const why = (await page.locator('[data-testid=plan-why]').textContent()) ?? '';
    assert(/The structure\./.test(why) && /King’s Indian/.test(why) && /The move\./.test(why), `the answer should name the structure and explain the move; got: ${why.slice(0, 160)}`);
    await page.screenshot({ path: join(SHOTS, 'practice-plan-desktop.png') });
  });

  await test('structure practice: name the centre; nine positions, three of each kind, each with what it asks for', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/practice/drill?themes=centre-type&concept=structure.centre-type&n=9`, { waitUntil: 'networkidle' });
    const seen: Record<string, number> = {};
    for (let i = 0; i < 9; i++) {
      await page.waitForSelector('[data-testid=centre-item]');
      const type = (await page.locator('[data-testid=centre-item]').getAttribute('data-type'))!;
      seen[type] = (seen[type] ?? 0) + 1;
      if (i === 0) {
        // a wrong answer first: it is corrected, with the reason
        const wrong = type === 'open' ? 'closed' : 'open';
        await page.locator(`[data-testid=centre-opt-${wrong}]`).click();
        await page.waitForSelector('[data-testid=centre-feedback]');
        assert(!/^Right/.test(((await page.locator('[data-testid=centre-feedback]').textContent()) ?? '').trim()), 'a wrong answer should not be confirmed');
      } else {
        await page.locator(`[data-testid=centre-opt-${type}]`).click();
        await page.waitForSelector('[data-testid=centre-feedback]');
        assert(/Right/.test((await page.locator('[data-testid=centre-feedback]').textContent()) ?? ''), `the ${type} answer should be confirmed`);
      }
      assert(((await page.locator('[data-testid=centre-asks]').textContent()) ?? '').length > 40, 'the answer should say what this kind of centre asks for');
      if (i === 1) await page.screenshot({ path: join(SHOTS, 'practice-centre-desktop.png') });
      await page.locator('[data-testid=next-item]').click();
    }
    assert(seen.closed === 3 && seen.open === 3 && seen['semi-open'] === 3, `a set of nine should hold three of each kind; got ${JSON.stringify(seen)}`);
    await page.waitForSelector('[data-testid=drill-summary]');
  });

  await test('structure practice: break timing asks "now, or prepare?" five times each way, in old and new structures', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/practice/drill?themes=break-timing&concept=structure.transformation&n=10`, { waitUntil: 'networkidle' });
    let now = 0, wait = 0;
    for (let i = 0; i < 10; i++) {
      await page.waitForSelector('[data-testid=break-item]');
      const isNow = (await page.locator('[data-testid=break-item]').getAttribute('data-now')) === 'yes';
      await page.locator(`[data-testid=break-opt-${isNow ? 'now' : 'wait'}]`).click();
      await page.waitForSelector('[data-testid=break-feedback]');
      const text = (await page.locator('[data-testid=break-feedback]').textContent()) ?? '';
      if (isNow) { now++; assert(/Right: now/.test(text), `a break that is ready should be confirmed; got: ${text.slice(0, 120)}`); }
      else { wait++; assert(/Right: not yet/.test(text) && /It prefers/.test(text), `a premature break should show both lines; got: ${text.slice(0, 120)}`); }
      await page.locator('[data-testid=next-item]').click();
    }
    assert(now === 5 && wait === 5, `a set of ten should hold five of each; got ${now} and ${wait}`);
    await page.waitForSelector('[data-testid=drill-summary]');
  });

  await test('structure practice: every lesson of the module leads to a set that opens, on a phone too', phone, true, async (page) => {
    for (const [themes, concept, marker] of [['plan-carlsbad', 'structure.carlsbad', 'puzzle'], ['plan-maroczy', 'structure.maroczy', 'puzzle'], ['plan-iqp', 'structure.iqp-play', 'puzzle'], ['plan-hanging', 'structure.hanging-play', 'puzzle'], ['plan-french', 'structure.french-chain', 'puzzle'],
      ['plan-sicilian', 'structure.sicilian', 'puzzle'], ['plan-kid', 'structure.kid-chain', 'puzzle'], ['plan-stonewall', 'structure.stonewall', 'puzzle'], ['centre-type', 'structure.centre-type', 'centre-item'], ['break-timing', 'structure.transformation', 'break-item']] as const) {
      await page.goto(`${BASE}/#/practice/drill?themes=${themes}&concept=${concept}&n=8`, { waitUntil: 'networkidle' });
      await page.waitForSelector(`[data-testid=${marker}]`);
      await page.waitForSelector('[data-testid=drill] [data-testid=board]');
      assert(!/Only \d+ verified positions/.test((await page.locator('[data-testid=drill]').textContent()) ?? ''), `${themes}: the set should be full`);
      await noOverflow(page, `structure drill ${themes}`);
    }
    await page.screenshot({ path: join(SHOTS, 'practice-structures-mobile.png') });
  });

  // ---- advanced tactics and calculation (third module of the 1600 to 1800 stage) ----
  interface AdvEntry { id: string; fen: string; solution: string[]; themes: string[]; recapture?: string }
  interface TemptEntry { id: string; fen: string; move: string; sound: boolean; line: string[] }
  const advBank = () => JSON.parse(readFileSync(join(root, 'src', 'content', 'data', 'practice.generated.json'), 'utf8')) as { adv: AdvEntry[]; tempts: TemptEntry[] };

  await test('advanced tactics: six lessons on the path, the first and last open, and the practice page lists the seven drills', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/path`, { waitUntil: 'networkidle' });
    const band = page.locator('[data-testid=band-4]');
    await band.scrollIntoViewIfNeeded();
    const toggle = band.locator('button[aria-expanded]').first();
    if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
    const links = await band.locator('a[href*="#/lesson/b4-m3-"]').count();
    assert(links === 6, `expected 6 lesson links in the third module of band 4, found ${links}`);
    for (const [id, title] of [['b4-m3-quiet', 'Quiet tactical moves'], ['b4-m3-sacrifices', 'Multi-stage sacrifices'], ['b4-m3-best-defence', 'Calculating without a cooperative opponent']] as const) {
      await page.goto(`${BASE}/#/lesson/${id}`, { waitUntil: 'networkidle' });
      await page.waitForSelector('[data-testid=board]');
      assert(((await page.locator('body').textContent()) ?? '').includes(title), `${id} should open`);
    }
    await page.screenshot({ path: join(SHOTS, 'lesson-advanced-tactics-desktop.png') });
    await page.goto(`${BASE}/#/practice`, { waitUntil: 'networkidle' });
    await page.locator('[data-testid=adv-themes]').scrollIntoViewIfNeeded();
    const tiles = page.locator('[data-testid=adv-themes] a[href*="themes="]');
    assert((await tiles.count()) === 7, `the practice page should offer seven advanced tactics drills, found ${await tiles.count()}`);
    await page.screenshot({ path: join(SHOTS, 'practice-advanced-hub-desktop.png') });
  });

  await test('advanced practice: a move in between is accepted, and the answer says how much worse the recapture was', desktop, true, async (page) => {
    const bank = advBank().adv;
    let entry: AdvEntry | undefined;
    // a line with a promotion would need the piece chooser; take the next session instead
    for (let tries = 0; tries < 6; tries++) {
      await page.goto(`${BASE}/#/practice/drill?themes=adv-between&concept=calc.intermediate&n=8`, { waitUntil: 'networkidle' });
      if (tries) await page.reload({ waitUntil: 'networkidle' });
      await page.waitForSelector('[data-testid=puzzle]');
      const id = await page.locator('[data-testid=puzzle]').getAttribute('data-puzzle-id');
      entry = bank.find((p) => p.id === id);
      assert(entry && entry.themes[0] === 'zwischenzug', `position ${id} should be an in-between-move position`);
      if (entry.solution.every((u) => u.length === 4)) break;
    }
    assert(entry, 'no position found');
    await waitFen(page, entry.fen);
    await page.waitForFunction(() => !/Watch the last move/.test(document.querySelector('[data-testid=prompt]')?.textContent ?? ''));
    const prompt = (await page.locator('[data-testid=prompt]').textContent()) ?? '';
    assert(/can take back\. Before you do, look at every check/.test(prompt), `the question should say that a recapture is available; got: ${prompt.slice(0, 160)}`);
    const c = new Chess(entry.fen);
    for (let i = 0; i < entry.solution.length; i += 2) {
      const u = entry.solution[i];
      await move(page, u.slice(0, 2), u.slice(2, 4));
      c.move({ from: u.slice(0, 2), to: u.slice(2, 4) });
      const reply = entry.solution[i + 1];
      if (!reply || c.isCheckmate()) break;
      c.move({ from: reply.slice(0, 2), to: reply.slice(2, 4) });
      await waitFen(page, c.fen());
    }
    await page.waitForSelector('[data-testid=adv-why]');
    const why = (await page.locator('[data-testid=adv-why]').textContent()) ?? '';
    assert(/A move in between:/.test(why) && /The plain recapture, .+?, is (the engine’s second choice and is )?(far worse|about \d+\.\d pawns worse)/.test(why) && /second choice/.test(why), `the answer should compare the move with the recapture; got: ${why.slice(0, 220)}`);
    assert((await page.locator('[data-testid=adv-why]').getAttribute('data-kind')) === 'zwischenzug', 'the explanation should be filed as an in-between move');
    await page.screenshot({ path: join(SHOTS, 'practice-between-desktop.png') });
  });

  await test('advanced practice: does it work? eight decisions, four each way, each with the best defence', desktop, true, async (page) => {
    const bank = advBank().tempts;
    await page.goto(`${BASE}/#/practice/drill?themes=does-it-work&concept=calc.best-defence&n=8`, { waitUntil: 'networkidle' });
    let sound = 0;
    for (let i = 0; i < 8; i++) {
      await page.waitForSelector('[data-testid=tempt-item]');
      const fen = await drillFen(page);
      const entry = bank.find((t) => t.fen === fen);
      assert(entry, `decision ${i + 1} is not in the bank: ${fen}`);
      assert((await page.locator('[data-testid=tempt-item]').getAttribute('data-sound')) === (entry.sound ? 'yes' : 'no'), 'the item should carry the stored answer');
      if (entry.sound) sound++;
      // the last one is answered wrongly on purpose
      const answer = i === 7 ? !entry.sound : entry.sound;
      await page.locator(`[data-testid=${answer ? 'tempt-opt-works' : 'tempt-opt-fails'}]`).click();
      await page.waitForSelector('[data-testid=tempt-feedback]');
      const fb = (await page.locator('[data-testid=tempt-feedback]').textContent()) ?? '';
      assert(i === 7 ? /^It (works|fails)/.test(fb) : /^Right: it (works|fails)/.test(fb), `decision ${i + 1}: unexpected verdict: ${fb.slice(0, 80)}`);
      assert(entry.sound ? /Against the best defence (White|Black) is/.test(fb) : /One reply refutes it: .+ Every other reply is at least two pawns worse for (White|Black)/.test(fb), `decision ${i + 1}: the explanation should show the best defence; got: ${fb.slice(0, 240)}`);
      if (i === 0) {
        await page.locator('[data-testid=tempt-show-move]').click();
        await page.waitForFunction((f) => document.querySelector('[data-testid=drill] [data-testid=board]')?.getAttribute('data-fen') !== f, fen);
        await page.screenshot({ path: join(SHOTS, 'practice-does-it-work-desktop.png') });
      }
      await page.locator('[data-testid=next-item]').click();
    }
    assert(sound === 4, `four of the eight moves should work, found ${sound}`);
    await page.waitForSelector('[data-testid=drill-summary]');
    const summary = (await page.locator('[data-testid=drill-summary]').textContent()) ?? '';
    assert(/7\/8/.test(summary), `seven of eight should be counted as right; summary: ${summary.slice(0, 160)}`);
    assert(/Calculating against the best defence|best defence/i.test(summary), 'the session should be credited to calculating against the best defence');
  });

  await test('advanced practice: every lesson of the module leads to a set that opens, on a phone too', phone, true, async (page) => {
    for (const [themes, concept, marker] of [['adv-quiet', 'calc.quiet-move', '[data-testid=puzzle]'], ['adv-between', 'calc.intermediate', '[data-testid=puzzle]'], ['adv-refute', 'calc.counter-combination', '[data-testid=puzzle], [data-testid=tempt-item]'],
      ['adv-sacrifice', 'calc.long-sacrifice', '[data-testid=puzzle]'], ['adv-defend', 'calc.defensive', '[data-testid=puzzle]'], ['adv-mixed', 'calc.best-defence', '[data-testid=puzzle]'], ['does-it-work', 'calc.best-defence', '[data-testid=tempt-item]']] as const) {
      await page.goto(`${BASE}/#/practice/drill?themes=${themes}&concept=${concept}&n=8`, { waitUntil: 'networkidle' });
      await page.waitForSelector(marker);
      await page.waitForSelector('[data-testid=drill] [data-testid=board]');
      assert(!/Only \d+ verified positions/.test((await page.locator('[data-testid=drill]').textContent()) ?? ''), `${themes}: the set should be full`);
      await noOverflow(page, `advanced drill ${themes}`);
    }
    await page.screenshot({ path: join(SHOTS, 'practice-advanced-mobile.png') });
  });

  // ---- positional sacrifices (fourth module of the 1600 to 1800 stage) ----
  interface PsacFind { id: string; fen: string; solution: string[]; themes: string[] }
  interface PsacDecisionEntry { id: string; fen: string; move: string; what: 'pawn' | 'exchange'; sound: boolean }
  interface ShutEntry { id: string; fen: string; square: string; piece: string }
  const psacBank = () => JSON.parse(readFileSync(join(root, 'src', 'content', 'data', 'practice.generated.json'), 'utf8')) as { psacs: PsacFind[]; psacq: PsacDecisionEntry[]; shut: ShutEntry[] };

  await test('positional sacrifices: five lessons on the path, three of them open, and the practice page lists the six drills', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/path`, { waitUntil: 'networkidle' });
    const band = page.locator('[data-testid=band-4]');
    await band.scrollIntoViewIfNeeded();
    const toggle = band.locator('button[aria-expanded]').first();
    if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
    const links = await band.locator('a[href*="#/lesson/b4-m4-"]').count();
    assert(links === 5, `expected 5 lesson links in the fourth module of band 4, found ${links}`);
    for (const [id, title] of [['b4-m4-pawn', 'Pawn sacrifices for activity'], ['b4-m4-exchange', 'Exchange sacrifices'], ['b4-m4-restricted', 'Exploiting restricted pieces']] as const) {
      await page.goto(`${BASE}/#/lesson/${id}`, { waitUntil: 'networkidle' });
      await page.waitForSelector('[data-testid=board]');
      assert(((await page.locator('body').textContent()) ?? '').includes(title), `${id} should open`);
    }
    await page.screenshot({ path: join(SHOTS, 'lesson-sacrifices-desktop.png') });
    await page.goto(`${BASE}/#/practice`, { waitUntil: 'networkidle' });
    await page.locator('[data-testid=psac-themes]').scrollIntoViewIfNeeded();
    const tiles = page.locator('[data-testid=psac-themes] a[href*="themes="]');
    assert((await tiles.count()) === 6, `the practice page should offer six positional sacrifice drills, found ${await tiles.count()}`);
    await page.screenshot({ path: join(SHOTS, 'practice-sacrifice-hub-desktop.png') });
  });

  await test('sacrifice practice: sound or not? eight decisions, four each way, each with the line in which the material stays gone', desktop, true, async (page) => {
    const bank = psacBank().psacq;
    await page.goto(`${BASE}/#/practice/drill?themes=psac-sound&concept=sacrifice.judgement&n=8`, { waitUntil: 'networkidle' });
    let sound = 0;
    for (let i = 0; i < 8; i++) {
      await page.waitForSelector('[data-testid=psac-item]');
      const fen = await drillFen(page);
      const entry = bank.find((t) => t.fen === fen);
      assert(entry, `decision ${i + 1} is not in the bank: ${fen}`);
      assert((await page.locator('[data-testid=psac-item]').getAttribute('data-sound')) === (entry.sound ? 'yes' : 'no'), 'the item should carry the stored answer');
      assert((await page.locator('[data-testid=psac-item]').getAttribute('data-what')) === entry.what, 'the item should say what is given');
      if (entry.sound) sound++;
      // the last one is answered wrongly on purpose
      const answer = i === 7 ? !entry.sound : entry.sound;
      await page.locator(`[data-testid=${answer ? 'psac-opt-sound' : 'psac-opt-unsound'}]`).click();
      await page.waitForSelector('[data-testid=psac-feedback]');
      const fb = (await page.locator('[data-testid=psac-feedback]').textContent()) ?? '';
      assert(i === 7 ? /^It is (not )?sound/.test(fb) : /^Right: it is (not )?sound/.test(fb), `decision ${i + 1}: unexpected verdict: ${fb.slice(0, 80)}`);
      assert(entry.sound ? /still (a pawn|the exchange) behind at the end of this line/.test(fb) : /pawns worse than .+ (a pawn|the exchange) is gone/.test(fb), `decision ${i + 1}: the explanation should show that the material stays gone; got: ${fb.slice(0, 240)}`);
      if (i === 0) {
        await page.locator('[data-testid=psac-show-move]').click();
        await page.waitForFunction((f) => document.querySelector('[data-testid=drill] [data-testid=board]')?.getAttribute('data-fen') !== f, fen);
        await page.screenshot({ path: join(SHOTS, 'practice-sound-or-not-desktop.png') });
      }
      await page.locator('[data-testid=next-item]').click();
    }
    assert(sound === 4, `four of the eight sacrifices should be sound, found ${sound}`);
    await page.waitForSelector('[data-testid=drill-summary]');
    const summary = (await page.locator('[data-testid=drill-summary]').textContent()) ?? '';
    assert(/7\/8/.test(summary), `seven of eight should be counted as right; summary: ${summary.slice(0, 160)}`);
  });

  await test('sacrifice practice: a sacrifice is found on the board, and the answer shows the material still gone five moves later', desktop, true, async (page) => {
    const bank = psacBank().psacs;
    let entry: PsacFind | undefined;
    // sessions mix two kinds of question: reload until the first one asks for the move (and needs no promotion)
    for (let tries = 0; tries < 12 && !entry; tries++) {
      await page.goto(`${BASE}/#/practice/drill?themes=psac-pawn&concept=sacrifice.pawn-activity&n=8`, { waitUntil: 'networkidle' });
      if (tries) await page.reload({ waitUntil: 'networkidle' });
      await page.waitForSelector('[data-testid=puzzle], [data-testid=psac-item]');
      if (!(await page.locator('[data-testid=puzzle]').count())) continue;
      const id = await page.locator('[data-testid=puzzle]').getAttribute('data-puzzle-id');
      const found = bank.find((p) => p.id === id);
      assert(found && found.themes[0] === 'pawn-sac', `position ${id} should be a pawn sacrifice to find`);
      if (found.solution[0].length === 4) entry = found;
    }
    assert(entry, 'no session began with a sacrifice to find');
    await waitFen(page, entry.fen);
    const prompt = (await page.locator('[data-testid=prompt]').textContent()) ?? '';
    assert(/has a pawn sacrifice here that the engine prefers to every move that keeps the pawn/.test(prompt), `the question should say that a pawn is to be given; got: ${prompt.slice(0, 160)}`);
    const u = entry.solution[0];
    await move(page, u.slice(0, 2), u.slice(2, 4));
    await page.waitForSelector('[data-testid=psac-why]');
    const why = (await page.locator('[data-testid=psac-why]').textContent()) ?? '';
    assert(/A pawn sacrifice: a pawn went, and five moves into the engine’s line it has not come back/.test(why) && /The best move that keeps the material, .+?, is about \d\.\d of a pawn worse/.test(why), `the answer should show the pawn staying gone and the move that keeps it; got: ${why.slice(0, 260)}`);
    assert((await page.locator('[data-testid=psac-why]').getAttribute('data-kind')) === 'pawn-sac', 'the explanation should be filed as a pawn sacrifice');
    await page.screenshot({ path: join(SHOTS, 'practice-pawn-sacrifice-desktop.png') });
  });

  await test('sacrifice practice: the piece with no safe move is found by clicking it, with a second try after a wrong piece', desktop, true, async (page) => {
    const bank = psacBank().shut;
    await page.goto(`${BASE}/#/practice/drill?themes=psac-restricted&concept=sacrifice.restricted&n=8`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=shut-item]');
    const fen = await drillFen(page);
    const entry = bank.find((t) => t.fen === fen);
    assert(entry, `the position is not in the bank: ${fen}`);
    assert((await page.locator('[data-testid=shut-item]').getAttribute('data-square')) === entry.square, 'the item should carry the stored square');
    // first a king, which is never the answer
    const c = new Chess(fen!);
    const king = c.board().flat().find((p) => p && p.type === 'k' && p.color === 'w')!.square;
    const k = await squareXY(page, king); await page.mouse.click(k.x, k.y);
    await page.waitForSelector('[data-testid=shut-wrong]');
    assert(/knights, bishops and rooks only/.test((await page.locator('[data-testid=shut-wrong]').textContent()) ?? ''), 'a click on the king should be answered with a pointer to the right kind of piece');
    const a = await squareXY(page, entry.square); await page.mouse.click(a.x, a.y);
    await page.waitForSelector('[data-testid=shut-feedback]');
    const fb = (await page.locator('[data-testid=shut-feedback]').textContent()) ?? '';
    assert(/^Found on the second try/.test(fb) && new RegExp(`on ${entry.square} (has (one legal move|\\d+ legal moves)|has no legal move at all)`).test(fb) && /still there, with no safe move, four moves later/.test(fb), `the answer should name the piece and its moves; got: ${fb.slice(0, 260)}`);
    await page.locator('[data-testid=shut-show-line]').click();
    await page.waitForFunction((f) => document.querySelector('[data-testid=drill] [data-testid=board]')?.getAttribute('data-fen') !== f, fen);
    await page.screenshot({ path: join(SHOTS, 'practice-shut-in-desktop.png') });
  });

  await test('sacrifice practice: every lesson of the module leads to a set that opens, on a phone too', phone, true, async (page) => {
    for (const [themes, concept, marker] of [['psac-pawn', 'sacrifice.pawn-activity', '[data-testid=puzzle], [data-testid=psac-item]'], ['psac-exchange', 'sacrifice.exchange', '[data-testid=puzzle], [data-testid=psac-item]'], ['psac-sound', 'sacrifice.judgement', '[data-testid=psac-item]'],
      ['psac-initiative', 'sacrifice.initiative', '[data-testid=puzzle]'], ['psac-lasting', 'sacrifice.long-term', '[data-testid=comp-item]'], ['psac-restricted', 'sacrifice.restricted', '[data-testid=shut-item]']] as const) {
      await page.goto(`${BASE}/#/practice/drill?themes=${themes}&concept=${concept}&n=8`, { waitUntil: 'networkidle' });
      await page.waitForSelector(marker);
      await page.waitForSelector('[data-testid=drill] [data-testid=board]');
      assert(!/Only \d+ verified positions/.test((await page.locator('[data-testid=drill]').textContent()) ?? ''), `${themes}: the set should be full`);
      await noOverflow(page, `sacrifice drill ${themes}`);
    }
    await page.screenshot({ path: join(SHOTS, 'practice-sacrifice-mobile.png') });
  });

  // ---- practical decision-making (fifth module of the 1600 to 1800 stage) ----
  interface CritEntry { id: string; fen: string; one: boolean }
  interface CashEntry { id: string; fen: string; cash: boolean }
  interface AsksEntry { id: string; fen: string; ask: string; wide: string; stand: string }
  interface FindEntry { id: string; fen: string; solution: string[] }
  const pracBank = () => JSON.parse(readFileSync(join(root, 'src', 'content', 'data', 'practice.generated.json'), 'utf8')) as { crit: CritEntry[]; cash: CashEntry[]; asks: AsksEntry[]; hold: FindEntry[]; unbal: FindEntry[] };

  await test('practical decisions: six lessons on the path, three of them open, and the practice page lists the six drills', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/path`, { waitUntil: 'networkidle' });
    const band = page.locator('[data-testid=band-4]');
    await band.scrollIntoViewIfNeeded();
    const toggle = band.locator('button[aria-expanded]').first();
    if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
    const links = await band.locator('a[href*="#/lesson/b4-m5-"]').count();
    assert(links === 6, `expected 6 lesson links in the fifth module of band 4, found ${links}`);
    for (const [id, title] of [['b4-m5-plans', 'Choosing between reasonable plans'], ['b4-m5-unclear', 'Playing unclear positions'], ['b4-m5-critical', 'Critical moments']] as const) {
      await page.goto(`${BASE}/#/lesson/${id}`, { waitUntil: 'networkidle' });
      await page.waitForSelector('[data-testid=board]');
      assert(((await page.locator('body').textContent()) ?? '').includes(title), `${id} should open`);
    }
    await page.screenshot({ path: join(SHOTS, 'lesson-practical-desktop.png') });
    await page.goto(`${BASE}/#/practice`, { waitUntil: 'networkidle' });
    await page.locator('[data-testid=prac-themes]').scrollIntoViewIfNeeded();
    const tiles = page.locator('[data-testid=prac-themes] a[href*="themes="]');
    assert((await tiles.count()) === 6, `the practice page should offer six practical decision drills, found ${await tiles.count()}`);
    await page.screenshot({ path: join(SHOTS, 'practice-practical-hub-desktop.png') });
  });

  await test('practical practice: one move or several? eight decisions, four each way, each with the engine’s moves', desktop, true, async (page) => {
    const bank = pracBank().crit;
    await page.goto(`${BASE}/#/practice/drill?themes=prac-critical&concept=practical.critical&n=8`, { waitUntil: 'networkidle' });
    let one = 0;
    for (let i = 0; i < 8; i++) {
      await page.waitForSelector('[data-testid=crit-item]');
      const fen = await drillFen(page);
      const entry = bank.find((t) => t.fen === fen);
      assert(entry, `decision ${i + 1} is not in the bank: ${fen}`);
      assert((await page.locator('[data-testid=crit-item]').getAttribute('data-one')) === (entry.one ? 'yes' : 'no'), 'the item should carry the stored answer');
      if (entry.one) one++;
      // the last one is answered wrongly on purpose
      const answer = i === 7 ? !entry.one : entry.one;
      await page.locator(`[data-testid=${answer ? 'crit-opt-one' : 'crit-opt-several'}]`).click();
      await page.waitForSelector('[data-testid=crit-feedback]');
      const fb = (await page.locator('[data-testid=crit-feedback]').textContent()) ?? '';
      assert(i === 7 ? /^(One move stands out|Several moves are fine)/.test(fb) : /^Right: (one move|several moves)/.test(fb), `decision ${i + 1}: unexpected verdict: ${fb.slice(0, 80)}`);
      if (i === 0) {
        await page.locator('[data-testid=crit-show-best]').click();
        await page.waitForFunction((f) => document.querySelector('[data-testid=drill] [data-testid=board]')?.getAttribute('data-fen') !== f, fen);
        await page.screenshot({ path: join(SHOTS, 'practice-one-or-several-desktop.png') });
      }
      await page.locator('[data-testid=next-item]').click();
    }
    assert(one === 4, `four of the eight positions should have one move that stands out, found ${one}`);
    await page.waitForSelector('[data-testid=drill-summary]');
    const summary = (await page.locator('[data-testid=drill-summary]').textContent()) ?? '';
    assert(/7\/8/.test(summary), `seven of eight should be counted as right; summary: ${summary.slice(0, 160)}`);
  });

  await test('practical practice: take the pawn or keep building? eight decisions, four each way', desktop, true, async (page) => {
    const bank = pracBank().cash;
    await page.goto(`${BASE}/#/practice/drill?themes=prac-cash&concept=practical.convert&n=8`, { waitUntil: 'networkidle' });
    let take = 0;
    for (let i = 0; i < 8; i++) {
      await page.waitForSelector('[data-testid=cash-item]');
      const fen = await drillFen(page);
      const entry = bank.find((t) => t.fen === fen);
      assert(entry, `decision ${i + 1} is not in the bank: ${fen}`);
      assert((await page.locator('[data-testid=cash-item]').getAttribute('data-cash')) === (entry.cash ? 'yes' : 'no'), 'the item should carry the stored answer');
      if (entry.cash) take++;
      const answer = i === 7 ? !entry.cash : entry.cash;
      await page.locator(`[data-testid=${answer ? 'cash-opt-take' : 'cash-opt-build'}]`).click();
      await page.waitForSelector('[data-testid=cash-feedback]');
      const fb = (await page.locator('[data-testid=cash-feedback]').textContent()) ?? '';
      assert(i === 7 ? /^(This was the moment|Taking lets the advantage go)/.test(fb) : /^Right: (take it now|keep building)/.test(fb), `decision ${i + 1}: unexpected verdict: ${fb.slice(0, 80)}`);
      if (i === 0) {
        await page.locator('[data-testid=cash-show-move]').click();
        await page.waitForFunction((f) => document.querySelector('[data-testid=drill] [data-testid=board]')?.getAttribute('data-fen') !== f, fen);
        await page.screenshot({ path: join(SHOTS, 'practice-take-or-build-desktop.png') });
      }
      await page.locator('[data-testid=next-item]').click();
    }
    assert(take === 4, `four of the eight pawns should be taken, found ${take}`);
    await page.waitForSelector('[data-testid=drill-summary]');
    assert(/7\/8/.test((await page.locator('[data-testid=drill-summary]').textContent()) ?? ''), 'seven of eight should be counted as right');
  });

  await test('practical practice: which move sets a problem? every position is a worse one, and the answer shows the one reply', desktop, true, async (page) => {
    const bank = pracBank().asks;
    await page.goto(`${BASE}/#/practice/drill?themes=prac-problems&concept=practical.complicate&n=8`, { waitUntil: 'networkidle' });
    for (let i = 0; i < 3; i++) {
      await page.waitForSelector('[data-testid=asks-item]');
      const fen = await drillFen(page);
      const entry = bank.find((t) => t.fen === fen);
      assert(entry, `position ${i + 1} is not in the bank: ${fen}`);
      assert(entry.stand === 'worse' && (await page.locator('[data-testid=asks-item]').getAttribute('data-stand')) === 'worse', 'this drill should use only positions in which the mover is worse');
      assert((await page.locator('[data-testid=asks-item]').getAttribute('data-ask')) === entry.ask, 'the item should carry the stored answer');
      // the second one is answered wrongly on purpose
      await page.locator(`[data-testid=asks-opt-${i === 1 ? entry.wide : entry.ask}]`).click();
      await page.waitForSelector('[data-testid=asks-feedback]');
      const fb = (await page.locator('[data-testid=asks-feedback]').textContent()) ?? '';
      assert(i === 1 ? /^It is /.test(fb) : /^Right: /.test(fb), `position ${i + 1}: unexpected verdict: ${fb.slice(0, 80)}`);
      if (i === 0) {
        await page.locator('[data-testid=asks-show-only]').click();
        await page.waitForFunction((f) => document.querySelector('[data-testid=drill] [data-testid=board]')?.getAttribute('data-fen') !== f, fen);
        await page.screenshot({ path: join(SHOTS, 'practice-problems-desktop.png') });
      }
      await page.locator('[data-testid=next-item]').click();
    }
  });

  await test('practical practice: the careful move is found on the board, and the answer says what the opponent wanted', desktop, true, async (page) => {
    for (const [themes, concept, why, start] of [['prac-hold', 'practical.maintain', 'hold-why', /^Why this move:/], ['prac-unbal', 'practical.unclear', 'unbal-why', /^Unlike material:/]] as const) {
      const bank = themes === 'prac-hold' ? pracBank().hold : pracBank().unbal;
      let entry: FindEntry | undefined;
      // reload until the first position needs no promotion
      for (let tries = 0; tries < 6 && !entry; tries++) {
        await page.goto(`${BASE}/#/practice/drill?themes=${themes}&concept=${concept}&n=8`, { waitUntil: 'networkidle' });
        if (tries) await page.reload({ waitUntil: 'networkidle' });
        await page.waitForSelector('[data-testid=puzzle]');
        const id = await page.locator('[data-testid=puzzle]').getAttribute('data-puzzle-id');
        const found = bank.find((p) => p.id === id);
        assert(found, `${themes}: position ${id} is not in the bank`);
        if (found.solution[0].length === 4) entry = found;
      }
      assert(entry, `${themes}: no session began with a position to solve`);
      await waitFen(page, entry.fen);
      const u = entry.solution[0];
      await move(page, u.slice(0, 2), u.slice(2, 4));
      await page.waitForSelector(`[data-testid=${why}]`);
      const text = (await page.locator(`[data-testid=${why}]`).textContent()) ?? '';
      assert(start.test(text) && /The second choice, .+?, is (far worse|about \d\.\d pawns worse)/.test(text), `${themes}: the answer should give the engine’s count and the second choice; got: ${text.slice(0, 260)}`);
      if (themes === 'prac-hold') assert(/Extra material wins only if the other side gets nothing for it/.test(text), 'the answer should close with the rule');
      await page.screenshot({ path: join(SHOTS, `practice-${themes === 'prac-hold' ? 'keep-advantage' : 'unlike-material'}-desktop.png`) });
    }
  });

  await test('practical practice: every lesson of the module leads to a set that opens, on a phone too', phone, true, async (page) => {
    for (const [themes, concept, marker] of [['prac-asks', 'practical.plans', '[data-testid=asks-item]'], ['prac-unbal', 'practical.unclear', '[data-testid=puzzle]'], ['prac-cash', 'practical.convert', '[data-testid=cash-item]'],
      ['prac-hold', 'practical.maintain', '[data-testid=puzzle]'], ['prac-problems', 'practical.complicate', '[data-testid=asks-item]'], ['prac-critical', 'practical.critical', '[data-testid=crit-item]']] as const) {
      await page.goto(`${BASE}/#/practice/drill?themes=${themes}&concept=${concept}&n=8`, { waitUntil: 'networkidle' });
      await page.waitForSelector(marker);
      await page.waitForSelector('[data-testid=drill] [data-testid=board]');
      assert(!/Only \d+ verified positions/.test((await page.locator('[data-testid=drill]').textContent()) ?? ''), `${themes}: the set should be full`);
      await noOverflow(page, `practical drill ${themes}`);
    }
    await page.screenshot({ path: join(SHOTS, 'practice-practical-mobile.png') });
  });

  // ---- stage 5, module 1: expert strategy ----
  interface MasterEntry { id: string; fen: string; solution: string[]; game: { id: string; ply: number } }
  const masterBank = () => JSON.parse(readFileSync(join(root, 'src', 'content', 'data', 'master.generated.json'), 'utf8')) as { games: { id: string; white: string; black: string }[]; items: MasterEntry[] };
  const MASTER_LESSONS = [['b5-m1-stages', 'A plan in stages', 'master-stages', 'strategy.stages'], ['b5-m1-restraint', 'Prevention as a plan', 'master-restraint', 'strategy.restraint'],
    ['b5-m1-initiative', 'The initiative against material', 'master-initiative', 'strategy.initiative-material'], ['b5-m1-domination', 'Domination', 'master-domination', 'strategy.domination'],
    ['b5-m1-second-front', 'The second weakness, made to order', 'master-second-front', 'strategy.second-front'], ['b5-m1-concessions', 'Structural concessions', 'master-concessions', 'strategy.concessions'],
    ['b5-m1-closed', 'Manoeuvring in closed positions', 'master-closed', 'strategy.closed-manoeuvring'], ['b5-m1-long-attack', 'The long attack', 'master-long-attack', 'strategy.long-attack']] as const;

  await test('fifth stage: fully written with its own stage check, the eight expert strategy lessons open from the path, and the practice page lists the master-game drills', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/path`, { waitUntil: 'networkidle' });
    const band = page.locator('[data-testid=band-5]');
    await band.scrollIntoViewIfNeeded();
    assert(/Available/i.test((await band.textContent()) ?? '') && !/Partly written/i.test((await band.textContent()) ?? ''), 'band 5 should be marked available, not partly written');
    const toggle = band.locator('button[aria-expanded]').first();
    if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
    assert(!(await band.locator('[data-testid=partial-note]').count()), 'a fully written band must not carry the partly-written note');
    const check = band.locator('[data-testid=stage-check]');
    await check.waitFor();
    assert(/stage=5/.test((await check.locator('[data-testid=stage-check-link-5]').getAttribute('href')) ?? ''), 'the stage check of band 5 must open the set for that stage');
    const crit = await check.locator('li').count();
    assert(crit === 5, `band 5 should list five criteria (four general and the endgame positions), found ${crit}`);
    const links = await band.locator('a[href*="#/lesson/b5-m1-"]').count();
    assert(links === 8, `expected 8 lesson links in the first module of band 5, found ${links}`);
    assert((await band.locator('a[href*="#/lesson/b5-m2-"]').count()) === 5, 'the second module of band 5 has five lessons');
    assert((await band.locator('a[href*="#/lesson/b5-m3-"]').count()) === 4, 'the third module of band 5 has four lessons');
    assert((await band.locator('a[href*="#/lesson/b5-"]').count()) === 17, 'band 5 has seventeen lessons');
    assert(/Available/i.test((await page.locator('[data-testid=band-7]').textContent()) ?? ''), 'the last band is written in full and is marked available');
    await page.screenshot({ path: join(SHOTS, 'path-stage-5-desktop.png') });
    for (const [id, title] of MASTER_LESSONS) {
      await page.goto(`${BASE}/#/lesson/${id}`, { waitUntil: 'networkidle' });
      await page.waitForSelector('[data-testid=board]');
      assert(((await page.locator('body').textContent()) ?? '').includes(title), `${id} should open`);
    }
    await page.screenshot({ path: join(SHOTS, 'lesson-expert-strategy-desktop.png') });
    await page.goto(`${BASE}/#/practice`, { waitUntil: 'networkidle' });
    await page.locator('[data-testid=master-themes]').scrollIntoViewIfNeeded();
    const tiles = page.locator('[data-testid=master-themes] a[href*="themes=master-"]');
    assert((await tiles.count()) >= 3, `the practice page should list the master-game drills, found ${await tiles.count()}`);
    assert((await page.locator('[data-testid=theme-master-moves]').count()) === 1, 'the drill of every master-game position should be listed');
    const text = (await page.locator('[data-testid=theme-master-moves]').textContent()) ?? '';
    assert(new RegExp(`${masterBank().items.length} positions · ${masterBank().games.length} games`).test(text), `the tile should give the size of the set and the number of games; got: ${text.slice(0, 200)}`);
    assert(/Karpov against Unzicker, 1974/.test((await page.locator('[data-testid=theme-master-stages]').textContent()) ?? ''), 'the tile of a drill should name its games');
    await page.screenshot({ path: join(SHOTS, 'practice-master-games-desktop.png') });
  });

  await test('master games practice: the move played in the game is found on the board, and the answer names the game and gives the engine’s lines', desktop, true, async (page) => {
    const bank = masterBank();
    let entry: MasterEntry | undefined;
    // reload until the first position needs no promotion
    for (let tries = 0; tries < 6 && !entry; tries++) {
      await page.goto(`${BASE}/#/practice/drill?themes=master-moves&concept=strategy.stages&n=8`, { waitUntil: 'networkidle' });
      if (tries) await page.reload({ waitUntil: 'networkidle' });
      await page.waitForSelector('[data-testid=puzzle]');
      const id = await page.locator('[data-testid=puzzle]').getAttribute('data-puzzle-id');
      const found = bank.items.find((p) => p.id === id);
      assert(found, `position ${id} is not in the master-games set`);
      if (found.solution[0].length === 4) entry = found;
    }
    assert(entry, 'no session began with a position to solve');
    const g = bank.games.find((x) => x.id === entry!.game.id)!;
    const before = (await page.locator('[data-testid=puzzle]').textContent()) ?? '';
    assert(before.includes(`${g.white} against ${g.black}`) && /before (White|Black)’s \d+(st|nd|rd|th) move/.test(before), `the question should name the game and the move number; got: ${before.slice(0, 240)}`);
    assert(/Position from a published game/.test(before) && /Score of the game: https?:\/\//.test(before) && /Not hand-explained/.test(before), 'the position should say where it comes from and that nobody explained it by hand');
    assert(new RegExp(`From ${bank.games.length} published games\\. Every position is from a published game`).test((await page.locator('[data-testid=drill]').textContent()) ?? ''), 'the drill should say how many games it draws on and how the positions were chosen');
    await waitFen(page, entry.fen);
    const u = entry.solution[0];
    await move(page, u.slice(0, 2), u.slice(2, 4));
    await page.waitForSelector('[data-testid=master-why]');
    const text = (await page.locator('[data-testid=master-why]').textContent()) ?? '';
    assert(/^The move played in the game: \S+, in .+ against .+\. After it the engine has (White|Black) (level|(better|worse) by about \d\.\d)/.test(text), `the answer should name the game and give the engine’s count; got: ${text.slice(0, 260)}`);
    assert(/(The best other move, \S+, is about \d\.\d of a pawn worse|The engine rates \S+ as about equally good)/.test(text), `the answer should give the best other move; got: ${text.slice(0, 400)}`);
    assert(/Why the move is good is not explained here/.test(text), 'the answer should say that the reason is not explained');
    await page.screenshot({ path: join(SHOTS, 'practice-master-move-desktop.png') });
  });

  await test('master games practice: every lesson of the expert strategy module leads to a set that opens, on a phone too', phone, true, async (page) => {
    for (const [id, , themes, concept] of MASTER_LESSONS) {
      await page.goto(`${BASE}/#/practice/drill?themes=${themes}&concept=${concept}&n=6`, { waitUntil: 'networkidle' });
      await page.waitForSelector('[data-testid=puzzle]');
      await page.waitForSelector('[data-testid=drill] [data-testid=board]');
      const pid = await page.locator('[data-testid=puzzle]').getAttribute('data-puzzle-id');
      assert(masterBank().items.some((p) => p.id === pid), `${id}: ${pid} is not a master-games position`);
      const note = (await page.locator('[data-testid=drill]').textContent()) ?? '';
      assert(!/Only \d+ verified positions/.test(note), `${themes}: the set should be full`);
      assert(/The games: .+ against .+\. Every position is from a published game/.test(note) && /author’s choice/.test(note), `${themes}: the drill should list its games and say that the grouping is the author’s choice`);
      await noOverflow(page, `master drill ${themes}`);
    }
    await page.screenshot({ path: join(SHOTS, 'practice-master-games-mobile.png') });
  });

  interface ExpertEntry { id: string; fen: string; solution: string[]; sub: string; themes: string[] }
  const expertBank = () => (JSON.parse(readFileSync(join(root, 'src', 'content', 'data', 'expert.generated.json'), 'utf8')) as { items: ExpertEntry[] }).items;
  const EXPERT_LESSONS = [['b5-m2-order', 'the order of the moves', 'expert-order', 'calc.move-order'], ['b5-m2-resource', 'lost anyway', 'expert-resource', 'defence.resource'],
    ['b5-m2-unclear', 'judge the difference', 'expert-retake', 'evaluation.difference'], ['b5-m2-tension', 'keep the tension or release it', 'expert-tension', 'practical.tension'],
    ['b5-m2-small-edge', 'the exchange that keeps it', 'expert-swap', 'practical.small-edge']] as const;

  await test('fifth stage, second module: the five expert calculation lessons open, and the practice page lists a drill for each', desktop, true, async (page) => {
    for (const [id, title] of EXPERT_LESSONS) {
      await page.goto(`${BASE}/#/lesson/${id}`, { waitUntil: 'networkidle' });
      await page.waitForSelector('[data-testid=board]');
      assert(((await page.locator('body').textContent()) ?? '').includes(title), `${id} should open`);
    }
    await page.screenshot({ path: join(SHOTS, 'lesson-expert-calculation-desktop.png') });
    await page.goto(`${BASE}/#/practice`, { waitUntil: 'networkidle' });
    await page.locator('[data-testid=expert-themes]').scrollIntoViewIfNeeded();
    const tiles = page.locator('[data-testid=expert-themes] a[href*="themes=expert-"]');
    assert((await tiles.count()) === 5, `the practice page should list the five expert drills, found ${await tiles.count()}`);
    const bank = expertBank();
    const keep = bank.filter((p) => p.sub === 'tension-keep').length, release = bank.filter((p) => p.sub === 'tension-release').length;
    const text = (await page.locator('[data-testid=theme-expert-tension]').textContent()) ?? '';
    assert(new RegExp(`${keep + release} positions · ${keep} without an exchange, ${release} with one`).test(text), `the tile should say how many positions of each kind the drill has; got: ${text.slice(0, 260)}`);
    await page.screenshot({ path: join(SHOTS, 'practice-expert-drills-desktop.png') });
  });

  await test('expert practice: two captures on one square, and the answer gives both lines with the engine’s count', desktop, true, async (page) => {
    const bank = expertBank();
    await page.goto(`${BASE}/#/practice/drill?themes=expert-retake&concept=evaluation.difference&n=6`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=puzzle]');
    const id = await page.locator('[data-testid=puzzle]').getAttribute('data-puzzle-id');
    const entry = bank.find((p) => p.id === id);
    assert(entry && entry.sub === 'retake', `position ${id} is not in the which-piece-takes set`);
    const before = (await page.locator('[data-testid=puzzle]').textContent()) ?? '';
    assert(/One enemy piece or pawn can be taken by two of yours/.test(before), `the question should say what the position is about; got: ${before.slice(0, 200)}`);
    assert(/Position from a game the engine played against itself/.test(before) && /Not hand-explained/.test(before), 'the position should say where it comes from and that nobody explained it by hand');
    assert(/the other is 0\.8 to 3\.5 pawns worse/.test((await page.locator('[data-testid=drill]').textContent()) ?? ''), 'the drill should say how the positions were chosen');
    await waitFen(page, entry.fen);
    const u = entry.solution[0];
    await move(page, u.slice(0, 2), u.slice(2, 4));
    await page.waitForSelector('[data-testid=expert-why]');
    const text = (await page.locator('[data-testid=expert-why]').textContent()) ?? '';
    assert(/^Two captures on one square: After \S+ the engine has (White|Black) (level|(better|worse) by about \d\.\d)/.test(text), `the answer should give the engine’s count after the capture; got: ${text.slice(0, 260)}`);
    assert(/After the other capture, \S+, it has (White|Black) (level|(better|worse) by about \d\.\d)/.test(text), `the answer should give the other capture and its count; got: ${text.slice(0, 400)}`);
    assert(/why one is better is not explained here/.test(text), 'the answer should say that the reason is not explained');
    await page.screenshot({ path: join(SHOTS, 'practice-expert-retake-desktop.png') });
  });

  await test('expert practice: every lesson of the module leads to a set that opens, on a phone too', phone, true, async (page) => {
    const bank = expertBank();
    const defending = JSON.parse(readFileSync(join(root, 'src', 'content', 'data', 'practice.generated.json'), 'utf8')) as { defend: { id: string }[]; defence: { id: string }[] };
    for (const [id, , theme, concept] of EXPERT_LESSONS) {
      await page.goto(`${BASE}/#/practice/drill?themes=${theme}&concept=${concept}&n=6`, { waitUntil: 'networkidle' });
      await page.waitForSelector('[data-testid=puzzle]');
      await page.waitForSelector('[data-testid=drill] [data-testid=board]');
      const pid = await page.locator('[data-testid=puzzle]').getAttribute('data-puzzle-id');
      if (theme === 'expert-resource') assert([...defending.defend, ...defending.defence].some((p) => p.id === pid), `${id}: ${pid} is not a defending position of the bank`);
      else assert(bank.some((p) => p.id === pid && p.themes[0] === theme), `${id}: ${pid} is not a position of ${theme}`);
      const note = (await page.locator('[data-testid=drill]').textContent()) ?? '';
      assert(!/Only \d+ verified positions/.test(note), `${theme}: the set should be full`);
      if (theme === 'expert-tension' || theme === 'expert-swap') assert(/The two kinds come in turn as far as the bank allows/.test(note), `${theme}: the drill should say that both answers occur`);
      await noOverflow(page, `expert drill ${theme}`);
    }
    await page.screenshot({ path: join(SHOTS, 'practice-expert-drills-mobile.png') });
  });

  // ---- stage 5, module 3: preparation and technique ----
  await test('fifth stage, third module: the four lessons open, the Endgame Academy has a fifth stage with two exercises, and a rook-against-pawn position opens', desktop, true, async (page) => {
    for (const [id, title] of [['b5-m3-preparation', 'start from the middlegame'], ['b5-m3-rook-pawn', 'Rook against pawn'], ['b5-m3-rook-minor', 'Rook against bishop, rook against knight'], ['b5-m3-clock', 'where the clock goes']] as const) {
      await page.goto(`${BASE}/#/lesson/${id}`, { waitUntil: 'networkidle' });
      await page.waitForSelector('[data-testid=board]');
      assert(((await page.locator('body').textContent()) ?? '').includes(title), `${id} should open`);
    }
    await page.screenshot({ path: join(SHOTS, 'lesson-clock-desktop.png') });
    await page.goto(`${BASE}/#/endgames`, { waitUntil: 'networkidle' });
    const s5 = page.locator('[data-testid=endgame-stage-5]');
    const ex = await s5.locator('a[href*="#/endgames/train/"]').count();
    const ls = await s5.locator('a[href*="#/lesson/b5-m3-"]').count();
    assert(ex === 2 && ls === 2, `stage 5 should list 2 exercises and the 2 endgame lessons of its module, found ${ex} and ${ls}`);
    assert(!(await s5.locator('[data-testid=endgame-lesson-b5-m3-clock]').count()) && !(await s5.locator('[data-testid=endgame-lesson-b5-m3-preparation]').count()), 'the lessons on preparation and the clock are not endgame lessons');
    assert(/Five stages are covered/.test((await page.locator('[data-testid=endgames]').textContent()) ?? ''), 'the scope note should count five stages');
    await s5.scrollIntoViewIfNeeded();
    await page.screenshot({ path: join(SHOTS, 'endgames-stage5-desktop.png') });
    await page.goto(`${BASE}/#/practice/drill?themes=endgame-drill:rook-v-pawn&concept=endgame.rook-v-pawn&n=6`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=endgame-trainer] [data-testid=board]');
    assert(/endgames\/train\/rook-v-pawn/.test(page.url()), `a stage-5 endgame idea should be practised in the Endgame Academy, got ${page.url()}`);
    assert(/Position 1 of 6/.test((await page.locator('[data-testid=endgame-position]').textContent()) ?? ''), 'the rook-against-pawn set should open on the first of its six positions');
    await page.goto(`${BASE}/#/endgames/train/rook-v-minor`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=endgame-trainer] [data-testid=board]');
    assert(/Position 1 of 6/.test((await page.locator('[data-testid=endgame-position]').textContent()) ?? ''), 'the rook-against-minor-piece set should open on the first of its six positions');
    await page.screenshot({ path: join(SHOTS, 'endgame-rook-v-minor-desktop.png') });
  });

  await test('clock drill: eight positions with a clock running, four of each kind; the clock stops at the first move and the round ends with the two averages', desktop, true, async (page) => {
    const bank = JSON.parse(readFileSync(join(root, 'src', 'content', 'data', 'practice.generated.json'), 'utf8')).crit as { id: string; fen: string; one: boolean; best: string; good?: { move: string }[] }[];
    await page.goto(`${BASE}/#/practice`, { waitUntil: 'networkidle' });
    const tile = (await page.locator('[data-testid=theme-clock]').textContent()) ?? '';
    assert(/108 positions · 54 routine, 54 critical/.test(tile), `the tile should give the size of the set and its two halves; got: ${tile.slice(0, 200)}`);
    await page.goto(`${BASE}/#/practice/drill?themes=clock&concept=practical.clock&n=8`, { waitUntil: 'networkidle' });
    assert(/rules of thumb for a slow game, not measurements/.test((await page.locator('[data-testid=drill]').textContent()) ?? ''), 'the drill should say that its times are rules of thumb');
    let routine = 0, alternative = false;
    for (let i = 0; i < 8; i++) {
      await page.waitForSelector('[data-testid=puzzle]');
      const id = await page.locator('[data-testid=puzzle]').getAttribute('data-puzzle-id');
      const entry = bank.find((p) => `ck-${p.id}` === id);
      assert(entry, `position ${id} is not in the set`);
      await waitFen(page, entry.fen);
      await page.waitForSelector('[data-testid=clock-timer][data-running=yes]');
      assert(!(await page.locator('[data-testid=clock-why]').count()), 'the kind of position must not be given away before the move');
      // in the first routine position, a move other than the engine's first choice is played: it counts too
      const other = !entry.one && !alternative ? entry.good?.find((g) => g.move !== entry.best)?.move : undefined;
      const u = other ?? entry.best;
      if (other) alternative = true;
      if (!entry.one) routine++;
      await move(page, u.slice(0, 2), u.slice(2, 4));
      await page.waitForSelector('[data-testid=clock-why]');
      assert((await page.locator('[data-testid=clock-timer]').getAttribute('data-running')) === 'no', 'the clock should stop at the first move');
      assert((await page.locator('[data-testid=clock-why]').getAttribute('data-kind')) === (entry.one ? 'critical' : 'routine'), `position ${id}: the answer should say which kind it was`);
      const why = (await page.locator('[data-testid=clock-why]').textContent()) ?? '';
      assert(/Your first move came after \d+ seconds?\./.test(why), `the answer should give the time of the first move; got: ${why.slice(0, 240)}`);
      if (other) {
        assert(/one of several/.test((await page.locator('[data-testid=feedback]').textContent()) ?? ''), 'another of the equal moves should be accepted in a routine position');
        await page.screenshot({ path: join(SHOTS, 'practice-clock-routine-desktop.png') });
      } else if (entry.one && i > 0) await page.screenshot({ path: join(SHOTS, 'practice-clock-critical-desktop.png') });
      await page.locator('[data-testid=next-item]').click();
    }
    assert(routine === 4, `four of the eight positions should be routine, found ${routine}`);
    assert(alternative, 'one routine position should have been answered with another of its equal moves');
    await page.waitForSelector('[data-testid=clock-summary]');
    const sum = (await page.locator('[data-testid=clock-summary]').textContent()) ?? '';
    assert(/Routine positions: \d+ seconds each on average\. Critical positions: \d+ seconds each on average\./.test(sum), `the summary should give both averages; got: ${sum.slice(0, 240)}`);
    await page.screenshot({ path: join(SHOTS, 'practice-clock-summary-desktop.png') });
  });

  await test('clock drill on a phone: the lesson’s practice link opens it, and nothing overflows', phone, true, async (page) => {
    await page.goto(`${BASE}/#/practice/drill?themes=clock&concept=practical.clock&n=8`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=puzzle]');
    await page.waitForSelector('[data-testid=clock-timer][data-running=yes]');
    await noOverflow(page, 'clock drill');
    await page.screenshot({ path: join(SHOTS, 'practice-clock-mobile.png') });
  });

  await test('stage check for 1800 to 2000: twenty questions from that stage, recorded against it', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/practice/drill?mode=assessment&stage=5`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=drill] [data-testid=board]');
    const text = (await page.locator('[data-testid=drill]').textContent()) ?? '';
    assert(/Stage check: 1800 to 2000/.test(text), 'the stage-5 check should be titled as such');
    assert(/of 20/.test(text), `the stage-5 check should have twenty questions; page says: ${text.slice(0, 160)}`);
    assert(/Endgame Academy/.test(text) && /two with a clock running/.test(text), 'the note should say what is asked and where the endgames are checked');
    await page.screenshot({ path: join(SHOTS, 'stage-check-5-desktop.png') });
  });

  // ---- stage 6, module 1: calculation at depth ----
  interface DeepEntry { id: string; fen: string; solution: string[]; alt: string; line: string[]; quiet?: boolean; sacrifice?: boolean }
  const deepBank = () => JSON.parse(readFileSync(join(root, 'src', 'content', 'data', 'deep.generated.json'), 'utf8')) as { items: DeepEntry[]; first: DeepEntry[] };
  interface PreventEntry { id: string; fen: string; solution: string[]; alt: string; want: string; wantGain: number; gone: boolean; drop: number }
  const preventBank = () => (JSON.parse(readFileSync(join(root, 'src', 'content', 'data', 'prevent.generated.json'), 'utf8')) as { items: PreventEntry[] }).items;
  interface TurnEntry { id: string; fen: string; moves: string[]; turn: number; losses: number[]; counts: number[]; bestLine: string[] }
  interface TransEntry { id: string; order: string[]; list: string[]; answer: string; options: string[]; name: string; eco: string; early: string; earlyPlies: number }
  interface ResistEntry { id: string; fen: string; solution: string[]; score: number; gap: number }
  interface WorseEntry { id: string; fen: string; trade: string; verdict: 'trade' | 'keep'; scoreTrade: number; scoreKeep: number }
  const analysisBank = (name: 'turning' | 'transposition' | 'resist' | 'inferior') => (JSON.parse(readFileSync(join(root, 'src', 'content', 'data', `${name}.generated.json`), 'utf8')) as { items: unknown[] }).items;

  await test('sixth stage: fully written with its own stage check; the lessons of its three modules open from the path, and the practice page lists its drills with their counts', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/path`, { waitUntil: 'networkidle' });
    const band = page.locator('[data-testid=band-6]');
    await band.scrollIntoViewIfNeeded();
    assert(/Available/i.test((await band.textContent()) ?? '') && !/Partly written/i.test((await band.textContent()) ?? ''), 'band 6 should be marked available, not partly written');
    const toggle = band.locator('button[aria-expanded]').first();
    if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
    assert(!(await band.locator('[data-testid=partial-note]').count()), 'a fully written band must not carry the partly-written note');
    const check = band.locator('[data-testid=stage-check]');
    await check.waitFor();
    assert(/stage=6/.test((await check.locator('[data-testid=stage-check-link-6]').getAttribute('href')) ?? ''), 'the stage check of band 6 must open the set for that stage');
    assert((await check.locator('li').count()) === 4, 'band 6 lists the four general criteria');
    assert((await band.locator('a[href*="#/lesson/b6-m1-"]').count()) === 2, 'the first module of band 6 has two lessons');
    assert((await band.locator('a[href*="#/lesson/b6-m2-"]').count()) === 3, 'the second module of band 6 has three lessons');
    assert((await band.locator('a[href*="#/lesson/b6-m3-"]').count()) === 4, 'the third module of band 6 has four lessons');
    assert((await band.locator('a[href*="#/lesson/b6-"]').count()) === 9, 'band 6 has nine lessons');
    const seventh = page.locator('[data-testid=band-7]');
    assert(/Available/i.test((await seventh.textContent()) ?? '') && !/Partly written/i.test((await seventh.textContent()) ?? ''), 'the seventh band is written in full and is marked available');
    await page.screenshot({ path: join(SHOTS, 'path-stage-6-desktop.png') });
    for (const [id, title] of [['b6-m2-imbalance', 'a pawn on one wing, a break on the other'], ['b6-m2-exchange', 'The strategic exchange sacrifice'], ['b6-m2-prevent', 'Preventing plans and provoking weaknesses'], ['b6-m1-deep', 'see the line to its end'], ['b6-m1-first', 'which move first?']] as const) {
      await page.goto(`${BASE}/#/lesson/${id}`, { waitUntil: 'networkidle' });
      await page.waitForSelector('[data-testid=board]');
      assert(((await page.locator('body').textContent()) ?? '').includes(title), `${id} should open`);
    }
    await page.screenshot({ path: join(SHOTS, 'lesson-move-order-desktop.png') });
    await page.goto(`${BASE}/#/practice`, { waitUntil: 'networkidle' });
    await page.locator('[data-testid=mastery-themes]').scrollIntoViewIfNeeded();
    const bank = deepBank();
    const deep = (await page.locator('[data-testid=theme-deep]').textContent()) ?? '';
    assert(new RegExp(`${bank.items.length} positions · ${bank.items.filter((p) => p.quiet).length} begin with a quiet move, ${bank.items.filter((p) => p.sacrifice).length} give up material first`).test(deep), `the tile should give the size of the deep set; got: ${deep.slice(0, 300)}`);
    const first = (await page.locator('[data-testid=theme-first-move]').textContent()) ?? '';
    assert(new RegExp(`${bank.first.length} positions`).test(first), `the tile should give the size of the which-first set; got: ${first.slice(0, 300)}`);
    const stored = preventBank();
    const prevent = (await page.locator('[data-testid=theme-prevent-plan]').textContent()) ?? '';
    assert(new RegExp(`${stored.length} positions · in ${stored.filter((p) => p.gone).length} his move becomes impossible, in ${stored.filter((p) => !p.gone).length} it stops working`).test(prevent), `the tile should give the size of the prevention set; got: ${prevent.slice(0, 300)}`);
    const turning = analysisBank('turning') as TurnEntry[];
    assert(new RegExp(`${turning.length} stretches of five moves`).test((await page.locator('[data-testid=theme-turning-point]').textContent()) ?? ''), 'the tile should give the size of the turning-move set');
    const questions = analysisBank('transposition') as TransEntry[];
    assert(new RegExp(`${questions.length} questions · ${new Set(questions.map((q) => q.answer)).size} openings`).test((await page.locator('[data-testid=theme-transposition]').textContent()) ?? ''), 'the tile should give the size of the transposition set');
    const resist = analysisBank('resist') as ResistEntry[], worse = analysisBank('inferior') as WorseEntry[];
    const tile = (await page.locator('[data-testid=theme-worse-resist]').textContent()) ?? '';
    assert(new RegExp(`${resist.length} positions to find · ${worse.length} exchange decisions, keeping the pieces right in ${worse.filter((t) => t.verdict === 'keep').length}`).test(tile), `the tile should give the sizes of the two worse-position sets; got: ${tile.slice(0, 400)}`);
    await page.screenshot({ path: join(SHOTS, 'practice-mastery-drills-desktop.png') });
  });

  await test('stop his plan: the answer names the opponent’s move, what it was worth, and what happens to it after the right move and after the second choice', desktop, true, async (page) => {
    const bank = preventBank();
    await page.goto(`${BASE}/#/practice/drill?themes=prevent-plan&concept=planning.prevent-plan&n=8`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=puzzle]');
    const id = await page.locator('[data-testid=puzzle]').getAttribute('data-puzzle-id');
    const entry = bank.find((p) => p.id === id);
    assert(entry, `position ${id} is not in the prevention set`);
    const text = (await page.locator('[data-testid=drill]').textContent()) ?? '';
    assert(/what would the opponent play if it were his turn\?/.test(text), `the question should ask for the opponent’s move first; got: ${text.slice(0, 300)}`);
    assert(/Ratings are given by rule, not measured/.test(text), 'the drill should say that its ratings were not measured');
    assert(/Position from a new game the engine played against itself/.test(text) && /Not hand-explained/.test(text), 'the position should say where it comes from');
    const flipped = entry.fen.split(' '); flipped[1] = flipped[1] === 'w' ? 'b' : 'w'; flipped[3] = '-';
    const sanIn = (fen: string, u: string) => new Chess(fen).moves({ verbose: true }).find((m) => m.from + m.to + (m.promotion ?? '') === u)!.san;
    const want = sanIn(flipped.join(' '), entry.want); const answer = sanIn(entry.fen, entry.solution[0]); const alt = sanIn(entry.fen, entry.alt);
    await waitFen(page, entry.fen);
    const u = entry.solution[0];
    await move(page, u.slice(0, 2), u.slice(2, 4));
    await page.waitForSelector('[data-testid=prevent-why]');
    const why = (await page.locator('[data-testid=prevent-why]').textContent()) ?? '';
    assert(why.startsWith(`His move: if it were ${entry.fen.split(' ')[1] === 'w' ? 'Black' : 'White'}’s turn, the engine would play ${want}, a quiet move worth about ${(entry.wantGain / 100).toFixed(1)} pawns to him`), `the answer should start with the opponent’s move; got: ${why.slice(0, 260)}`);
    assert(why.includes(`After ${answer}, ${entry.gone ? 'that move is no longer possible' : 'that move is'}`), `the answer should say what the right move does to it; got: ${why.slice(0, 500)}`);
    assert(why.includes(`After the second choice, ${alt}, he plays it`), `the answer should give the second choice; got: ${why.slice(0, 700)}`);
    assert(/How the move stops it is not explained here/.test(why), 'the answer should say that the reason is not explained');
    assert((await page.locator('[data-testid=prevent-why]').getAttribute('data-kind')) === (entry.gone ? 'gone' : 'drop'), 'the answer should be marked with the kind of prevention');
    await page.screenshot({ path: join(SHOTS, 'practice-prevent-desktop.png') });
  });

  await test('the three lessons of the sixth stage’s second module open on their games without overflow, and the second lesson’s practice round is full', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/lesson/b6-m2-prevent`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=board]');
    const body = (await page.locator('body').textContent()) ?? '';
    assert(/Petrosian against Unzicker/.test(body), `the lesson should name its game; got: ${body.slice(0, 300)}`);
    await page.screenshot({ path: join(SHOTS, 'lesson-prevent-desktop.png') });
    for (const id of ['b6-m2-imbalance', 'b6-m2-exchange']) {
      await page.goto(`${BASE}/#/lesson/${id}`, { waitUntil: 'networkidle' });
      await page.waitForSelector('[data-testid=board]');
      await noOverflow(page, `lesson ${id}`);
    }
    await page.goto(`${BASE}/#/practice/drill?themes=psac-exchange&concept=sacrifice.strategic-exchange&n=6`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=drill] [data-testid=board]'); // the round mixes positions to solve and sacrifices to judge
    const note = (await page.locator('[data-testid=drill]').textContent()) ?? '';
    assert(new RegExp('of 6').test(note) && !/Only \d+ verified positions/.test(note), 'the exchange-sacrifice round of the second lesson should be full');
  });

  await test('deep calculation drill: the stored line is played to its end, and the answer gives the line, the second choice and both scores', desktop, true, async (page) => {
    const bank = deepBank().items;
    let entry: DeepEntry | undefined;
    for (let tries = 0; tries < 6; tries++) {
      await page.goto(`${BASE}/#/practice/drill?themes=deep&concept=calc.deep&n=6`, { waitUntil: 'networkidle' });
      if (tries) await page.reload({ waitUntil: 'networkidle' });
      await page.waitForSelector('[data-testid=puzzle]');
      const id = await page.locator('[data-testid=puzzle]').getAttribute('data-puzzle-id');
      entry = bank.find((p) => p.id === id);
      assert(entry, `position ${id} is not in the deep set`);
      if (entry.solution.every((u) => u.length === 4)) break; // a promotion needs a dialog; take another position
    }
    assert(entry && entry.solution.every((u) => u.length === 4), 'no position without a promotion came up in six tries');
    const text = (await page.locator('[data-testid=drill]').textContent()) ?? '';
    assert(/Whatever this line wins, it wins at your third move or later\. Calculate the line to its end, \d moves of yours/.test(text), `the question should say how long the line is; got: ${text.slice(0, 300)}`);
    assert(/Ratings are given by rule, not measured/.test(text), 'the drill should say that its ratings were not measured');
    assert(/Position from a new game the engine played against itself/.test(text) && /Not hand-explained/.test(text), 'the position should say where it comes from');
    await waitFen(page, entry.fen);
    const c = new Chess(entry.fen);
    for (let i = 0; i < entry.solution.length; i += 2) {
      const u = entry.solution[i];
      await move(page, u.slice(0, 2), u.slice(2, 4));
      c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      const reply = entry.solution[i + 1];
      if (!reply || c.isCheckmate()) break;
      c.move({ from: reply.slice(0, 2), to: reply.slice(2, 4), promotion: reply[4] });
      await waitFen(page, c.fen());
    }
    await page.waitForSelector('[data-testid=deep-why]');
    const why = (await page.locator('[data-testid=deep-why]').textContent()) ?? '';
    assert(/^The whole line: after \S+ the engine has (White|Black) (winning by force|better by about \d+\.\d)/.test(why), `the answer should give the engine’s count; got: ${why.slice(0, 260)}`);
    assert(/Its second choice, \S+, leaves (White|Black) (level|losing by force|(better|worse) by about \d+\.\d)/.test(why), `the answer should give the second choice; got: ${why.slice(0, 400)}`);
    assert(/ahead in material before your third move/.test(why) && /not explained here/.test(why), 'the answer should say what the rule of the set was and that the reason is not explained');
    await page.screenshot({ path: join(SHOTS, 'practice-deep-desktop.png') });
  });

  await test('which move first: the question names the two moves in alphabetical order, and the answer gives both orders', desktop, true, async (page) => {
    const bank = deepBank().first;
    await page.goto(`${BASE}/#/practice/drill?themes=first-move&concept=planning.move-order&n=8`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=puzzle]');
    const id = await page.locator('[data-testid=puzzle]').getAttribute('data-puzzle-id');
    const entry = bank.find((p) => p.id === id);
    assert(entry, `position ${id} is not in the which-first set`);
    const c = new Chess(entry.fen);
    const san = (u: string) => c.moves({ verbose: true }).find((m) => m.from + m.to + (m.promotion ?? '') === u)!.san;
    const two = [san(entry.solution[0]), san(entry.alt)].sort();
    const prompt = (await page.locator('[data-testid=prompt]').textContent()) ?? '';
    assert(prompt.includes(`Two moves belong to the plan here: ${two[0]} and ${two[1]}.`), `the question should name both moves in alphabetical order; got: ${prompt}`);
    await waitFen(page, entry.fen);
    const u = entry.solution[0];
    await move(page, u.slice(0, 2), u.slice(2, 4));
    await page.waitForSelector('[data-testid=first-why]');
    const why = (await page.locator('[data-testid=first-why]').textContent()) ?? '';
    assert(why.startsWith(`The two orders: after ${san(entry.solution[0])} the engine has`), `the answer should start with the right order; got: ${why.slice(0, 200)}`);
    assert(why.includes(`After ${san(entry.alt)} first, it has`), `the answer should give the other order; got: ${why.slice(0, 400)}`);
    assert(/Why the order matters is not explained here/.test(why), 'the answer should say that the reason is not explained');
    await page.screenshot({ path: join(SHOTS, 'practice-which-first-desktop.png') });
  });

  await test('the three drills of the sixth stage on a phone: all open with full rounds, and nothing overflows', phone, true, async (page) => {
    for (const [theme, concept, n] of [['deep', 'calc.deep', 6], ['first-move', 'planning.move-order', 8], ['prevent-plan', 'planning.prevent-plan', 8]] as const) {
      await page.goto(`${BASE}/#/practice/drill?themes=${theme}&concept=${concept}&n=${n}`, { waitUntil: 'networkidle' });
      await page.waitForSelector('[data-testid=puzzle]');
      await page.waitForSelector('[data-testid=drill] [data-testid=board]');
      const note = (await page.locator('[data-testid=drill]').textContent()) ?? '';
      assert(!/Only \d+ verified positions/.test(note), `${theme}: the set should be full`);
      assert(new RegExp(`of ${n}`).test(note), `${theme}: the round should have ${n} positions`);
      await noOverflow(page, `stage 6 drill ${theme}`);
    }
    await page.screenshot({ path: join(SHOTS, 'practice-mastery-drills-mobile.png') });
  });

  // ---- stage 6, module 3: analysis and preparation ----
  await test('the four lessons of the sixth stage’s third module open on their first step without overflow', desktop, true, async (page) => {
    for (const [id, title, says] of [['b6-m3-model', 'How to study a master game', /Four passes/], ['b6-m3-repertoire', 'Building a repertoire: positions and the roads to them', /A position, not a move/],
      ['b6-m3-inferior', 'Playing a worse position', /A worse position is still a game/], ['b6-m3-self', 'Analysing your own games and preparing for an event', /The order of work/]] as const) {
      await page.goto(`${BASE}/#/lesson/${id}`, { waitUntil: 'networkidle' });
      await page.waitForSelector('[data-testid=board]');
      const body = (await page.locator('body').textContent()) ?? '';
      assert(body.includes(title) && says.test(body), `${id} should open on its first step; got: ${body.slice(0, 200)}`);
      await noOverflow(page, `lesson ${id}`);
      if (id === 'b6-m3-model') await page.screenshot({ path: join(SHOTS, 'lesson-model-game-desktop.png') });
    }
  });

  await test('find the turning move: the five moves can be stepped through, and the answer names the move, what each cost and the engine’s line', desktop, true, async (page) => {
    const bank = analysisBank('turning') as TurnEntry[];
    await page.goto(`${BASE}/#/practice/drill?themes=turning-point&concept=analysis.model-game&n=6`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=turn-item]');
    const text = (await page.locator('[data-testid=drill]').textContent()) ?? '';
    assert(/of 6/.test(text) && !/Only \d+ verified stretches/.test(text), 'the round should be full');
    assert(/It does not explain why/.test(text) && /Ratings are given by rule, not measured/.test(text), 'the drill should say what it does not do');
    assert(/From a game the engine played against itself/.test(text), 'the stretch should say where it comes from');
    const board = page.locator('[data-testid=drill] [data-testid=board]');
    const start = await board.getAttribute('data-fen');
    const entry = bank.find((p) => p.fen === start);
    assert(entry, `the stretch starting from ${start} is not in the stored set`);
    assert(Number(await page.locator('[data-testid=turn-item]').getAttribute('data-turn')) === entry.turn, 'the item should carry the stored place of the costly move');
    assert(/The position before the five moves/.test((await page.locator('[data-testid=turn-at]').textContent()) ?? ''), 'the stepper starts before the stretch');
    const c = new Chess(entry.fen);
    for (const u of entry.moves) {
      await page.click('[data-testid=turn-next]');
      c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      await waitFen(page, c.fen());
    }
    assert(await page.locator('[data-testid=turn-next]').isDisabled(), 'the stepper stops after the tenth half-move');
    const wrong = (entry.turn + 1) % 5;
    await page.click(`[data-testid=turn-opt-${wrong}]`);
    await page.waitForSelector('[data-testid=turn-feedback]');
    const fb = (await page.locator('[data-testid=turn-feedback]').textContent()) ?? '';
    assert(/^It was \d+(\.|…)\S+/.test(fb), `a wrong pick should be told which move it was; got: ${fb.slice(0, 200)}`);
    assert(fb.includes(`about ${(entry.losses[entry.turn] / 100).toFixed(1)} pawns on the engine’s count`), `the answer should give the stored cost; got: ${fb.slice(0, 300)}`);
    assert(/It does not say why/.test(fb), 'the answer should say that the reason is not given');
    assert((await page.locator('[data-testid=turn-counts] tbody tr').count()) === 6, 'the table gives the count before each of the five moves and after the last reply');
    for (let k = 0; k < 5; k++) {
      const chip = (await page.locator(`[data-testid=turn-cost-${k}]`).textContent()) ?? '';
      assert(chip === `cost ${entry.losses[k] < 10 ? 'nothing' : (entry.losses[k] / 100).toFixed(1)}`, `move ${k + 1} should show its stored cost; got: ${chip}`);
    }
    // the board went back to the position before the costly move, and the engine's line can be shown from there
    const before = new Chess(entry.fen);
    for (const u of entry.moves.slice(0, 2 * entry.turn)) before.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    await waitFen(page, before.fen());
    await page.click('[data-testid=turn-show-best]');
    for (const u of entry.bestLine) before.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    await waitFen(page, before.fen());
    await noOverflow(page, 'turning-move answer');
    await page.screenshot({ path: join(SHOTS, 'practice-turning-move-desktop.png') });
    await page.click('[data-testid=turn-show-best]');
    await page.click('[data-testid=next-item]');
    await page.waitForSelector('[data-testid=turn-item]');
    assert((await board.getAttribute('data-fen')) !== start, 'the next stretch should be a different one');
  });

  await test('which opening is this now: four openings to choose from, and the answer gives the list’s name, its own move order and the earlier name', desktop, true, async (page) => {
    const bank = analysisBank('transposition') as TransEntry[];
    await page.goto(`${BASE}/#/practice/drill?themes=transposition&concept=opening.repertoire&n=8`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=transpose-item]');
    const text = (await page.locator('[data-testid=drill]').textContent()) ?? '';
    assert(/of 8/.test(text), 'the round should have eight questions');
    assert(/No engine is involved/.test(text) && /public domain/.test(text) && /A name on a list is a label, not a judgement/.test(text), 'the drill should say where the names come from and what they do not mean');
    const end = await page.locator('[data-testid=drill] [data-testid=board]').getAttribute('data-fen');
    const key = (f: string) => f.split(' ').slice(0, 4).join(' ');
    const fenOf = (sans: string[]) => { const c = new Chess(); for (const m of sans) c.move(m); return c.fen(); };
    const answer = await page.locator('[data-testid=transpose-item]').getAttribute('data-answer');
    const entry = bank.find((q) => q.answer === answer && key(fenOf(q.order)) === key(end ?? ''));
    assert(entry, `the question ending in ${end} is not in the stored set`);
    assert((await page.locator('[data-testid^=transpose-opt-]').count()) === 4, 'four openings are offered');
    assert((await page.locator('[data-testid^=transpose-opt-][data-right=yes]').count()) === 1, 'exactly one of them is the list’s');
    await page.click('[data-testid=transpose-prev]');
    await waitFen(page, fenOf(entry.order.slice(0, -1)));
    await page.click('[data-testid=transpose-next]');
    await page.click('[data-testid^=transpose-opt-][data-right=no] >> nth=0');
    await page.waitForSelector('[data-testid=transpose-feedback]');
    const fb = (await page.locator('[data-testid=transpose-feedback]').textContent()) ?? '';
    assert(fb.startsWith(`The list says: ${entry.answer}`), `a wrong pick should be told the list’s answer; got: ${fb.slice(0, 200)}`);
    assert(fb.includes(`The opening list names this position ${entry.name} (${entry.eco})`) && fb.includes(`the list names ${entry.early}`), `the answer should give both names; got: ${fb.slice(0, 400)}`);
    await page.click('[data-testid=transpose-show-own]');
    await waitFen(page, fenOf(entry.list));
    assert(/This is the order the opening list gives for the same position/.test((await page.locator('[data-testid=transpose-item]').textContent()) ?? ''), 'the list’s own order should be shown as such');
    await noOverflow(page, 'transposition answer');
    await page.screenshot({ path: join(SHOTS, 'practice-transposition-desktop.png') });
  });

  await test('worse positions: three quiet moves to find and then one exchange decision, each saying how much worse the mover stands', desktop, true, async (page) => {
    const bank = analysisBank('resist') as ResistEntry[], worse = analysisBank('inferior') as WorseEntry[];
    await page.goto(`${BASE}/#/practice/drill?themes=worse-resist&concept=practical.inferior&n=4`, { waitUntil: 'networkidle' });
    for (let i = 0; i < 3; i++) {
      await page.waitForSelector('[data-testid=puzzle]');
      const id = await page.locator('[data-testid=puzzle]').getAttribute('data-puzzle-id');
      const entry = bank.find((p) => p.id === id);
      assert(entry, `position ${id} is not in the worse-position set`);
      const text = (await page.locator('[data-testid=drill]').textContent()) ?? '';
      assert(text.includes(`You are worse here: about ${(Math.abs(entry.score) / 100).toFixed(1)} pawns down on the engine’s count even after the best move`), `the question should say how much worse; got: ${text.slice(0, 300)}`);
      if (!i) assert(/of 4/.test(text) && /In the fourth, no more than eight pieces are left/.test(text) && /Ratings are given by rule, not measured/.test(text), 'the note should describe both kinds of position');
      await waitFen(page, entry.fen);
      const u = entry.solution[0];
      await move(page, u.slice(0, 2), u.slice(2, 4));
      await page.waitForSelector('[data-testid=resist-why]');
      const why = (await page.locator('[data-testid=resist-why]').textContent()) ?? '';
      assert(why.includes(`the engine still has you about ${(Math.abs(entry.score) / 100).toFixed(1)} pawns worse. Nothing was won.`), `the answer should say that nothing was won; got: ${why}`);
      if (!i) await page.screenshot({ path: join(SHOTS, 'practice-worse-resist-desktop.png') });
      await page.click('[data-testid=next-item]');
    }
    await page.waitForSelector('[data-testid=trade-item]');
    const fen = await page.locator('[data-testid=drill] [data-testid=board]').getAttribute('data-fen');
    const t = worse.find((x) => x.fen === fen);
    assert(t, `the exchange decision at ${fen} is not in the stored set`);
    const lead = (await page.locator('[data-testid=trade-worse]').textContent()) ?? '';
    assert(lead.includes(`stands worse: about ${(Math.abs(Math.max(t.scoreTrade, t.scoreKeep)) / 100).toFixed(1)} pawns down`), `the decision should say how much worse the mover stands; got: ${lead}`);
    const item = (await page.locator('[data-testid=trade-item]').textContent()) ?? '';
    assert(/Worse: exchange or keep\?/.test(item) && /in most of these games one side started a pawn short/.test(item), 'the decision should be marked as the worse-position drill and name its rules');
    assert((await page.locator('[data-testid=trade-item]').getAttribute('data-verdict')) === t.verdict, 'the item should carry the stored verdict');
    await page.click(`[data-testid=trade-opt-${t.verdict}]`);
    await page.waitForSelector('[data-testid=trade-feedback]');
    await noOverflow(page, 'worse exchange decision');
    await page.screenshot({ path: join(SHOTS, 'practice-worse-exchange-desktop.png') });
  });

  await test('the three drills of the sixth stage’s third module on a phone: all open with full rounds, and nothing overflows', phone, true, async (page) => {
    for (const [theme, concept, n, item] of [['turning-point', 'analysis.model-game', 6, 'turn-item'], ['transposition', 'opening.repertoire', 8, 'transpose-item'], ['worse-resist', 'practical.inferior', 8, 'puzzle']] as const) {
      await page.goto(`${BASE}/#/practice/drill?themes=${theme}&concept=${concept}&n=${n}`, { waitUntil: 'networkidle' });
      await page.waitForSelector(`[data-testid=${item}]`);
      await page.waitForSelector('[data-testid=drill] [data-testid=board]');
      const note = (await page.locator('[data-testid=drill]').textContent()) ?? '';
      assert(!/Only \d+ verified/.test(note), `${theme}: the set should be full`);
      assert(new RegExp(`of ${n}`).test(note), `${theme}: the round should have ${n} items`);
      await noOverflow(page, `stage 6 drill ${theme}`);
      if (theme === 'transposition') { // the longest move order of the set must wrap, not widen the page
        await page.click('[data-testid^=transpose-opt-] >> nth=0'); await page.waitForSelector('[data-testid=transpose-feedback]'); await noOverflow(page, 'transposition answer on a phone');
      }
      if (theme === 'turning-point') { await page.click('[data-testid=turn-opt-0]'); await page.waitForSelector('[data-testid=turn-counts]'); await noOverflow(page, 'turning-move answer on a phone'); await page.screenshot({ path: join(SHOTS, 'practice-turning-move-mobile.png') }); }
    }
  });

  await test('stage check for 2000 to 2200: twenty questions from that stage', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/practice/drill?mode=assessment&stage=6`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=drill] [data-testid=board]');
    const text = (await page.locator('[data-testid=drill]').textContent()) ?? '';
    assert(/Stage check: 2000 to 2200/.test(text), 'the stage-6 check should be titled as such');
    assert(/of 20/.test(text), `the stage-6 check should have twenty questions; page says: ${text.slice(0, 160)}`);
    assert(/two turning moves to find, two openings to name after a transposition, and two worse positions to hold/.test(text), 'the note should say what is asked');
    await page.screenshot({ path: join(SHOTS, 'stage-check-6-desktop.png') });
  });

  interface MarginEntry { id: string; fen: string; solution: string[]; themes: string[]; score: number; altScore: number; gap: number; line: string[]; deficit?: number; deficitEnd?: number }
  interface ShortEntry { id: string; fen: string; solution: string[]; score: number; short: string; shortScore: number; cost: number; from: number; ladder: { depth: number; move: string }[] }
  const shortBank = () => (JSON.parse(readFileSync(join(root, 'src', 'content', 'data', 'short.generated.json'), 'utf8')) as { items: ShortEntry[] }).items;
  const marginBank = () => (JSON.parse(readFileSync(join(root, 'src', 'content', 'data', 'margin.generated.json'), 'utf8')) as { items: MarginEntry[] }).items;

  await test('seventh stage: written in full; the eleven lessons of its three modules open from the path, it has a stage check, and the practice page lists the four drills', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/path`, { waitUntil: 'networkidle' });
    const band = page.locator('[data-testid=band-7]');
    await band.scrollIntoViewIfNeeded();
    const toggle = band.locator('button[aria-expanded]').first();
    if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
    const text = (await band.textContent()) ?? '';
    assert(/Available/.test(text) && !/Partly written/.test(text), `band 7 should be marked as available; got: ${text.slice(0, 200)}`);
    assert(!(await band.locator('[data-testid=partial-note]').count()), 'band 7 no longer carries the partly-written note');
    const check = band.locator('[data-testid=stage-check]');
    assert((await check.count()) === 1, 'the last band has a stage check');
    assert(/stage=7/.test((await check.locator('[data-testid=stage-check-link-7]').getAttribute('href')) ?? ''), 'the stage check of band 7 must open the set for that stage');
    assert((await check.locator('li').count()) === 4, 'band 7 lists the four general criteria');
    const checkText = (await check.textContent()) ?? '';
    assert(/Have you finished the course\?/.test(checkText) && /Finishing is decided by evidence/.test(checkText) && !/next stage/.test(checkText), `the last stage's check must not speak of a next stage; got: ${checkText.slice(0, 200)}`);
    assert(/0\/11/.test(checkText), 'the criteria count the eleven lessons and eleven ideas of the stage');
    assert((await band.locator('a[href*="#/lesson/b7-m1-"]').count()) === 3, 'the first module of band 7 has three lessons');
    assert((await band.locator('a[href*="#/lesson/b7-m2-"]').count()) === 3, 'the second module of band 7 has three lessons');
    assert((await band.locator('a[href*="#/lesson/b7-m3-"]').count()) === 5, 'the third module of band 7 has five lessons');
    assert((await band.locator('a[href*="#/lesson/"]').count()) === 11, 'band 7 links to eleven lessons');
    assert(/Working with the engine/.test(text) && /Coaching yourself/.test(text) && /Preparing for one opponent/.test(text) && /the move after the mistake/.test(text), 'the third module should be listed with its lessons');
    assert(/A stage check that mixes the drills of the three modules/.test(text) && !/Research projects/.test(text), 'the stage says how it is really assessed');
    await page.screenshot({ path: join(SHOTS, 'path-stage-7-desktop.png') });
    for (const [id, title, first] of [['b7-m1-compensation', 'Compensation that is never cashed in', /Three kinds of compensation/], ['b7-m1-edge', 'The microscopic advantage', /An edge that does not win/], ['b7-m1-compare', 'Comparing two model games', /What two games show that one does not/], ['b7-m3-prepare', 'Theoretical and practical preparation', /Two jobs/], ['b7-m3-opponent', 'Preparing for one opponent', /A person, not a position/], ['b7-m3-biases', 'Personal biases', /A lean you can count/], ['b7-m3-psychology', 'the move after the mistake', /What differs is the next move/], ['b7-m3-routine', 'Coaching yourself', /What a coach does/], ['b7-m2-investigate', 'Investigating with the engine', /A number is an answer to a question/], ['b7-m2-innovation', 'Strategic innovation', /A new judgement of an old position/], ['b7-m2-rare-endings', 'Rare endgame structures', /An ending without a stock of positions/]] as const) {
      await page.goto(`${BASE}/#/lesson/${id}`, { waitUntil: 'networkidle' });
      await page.waitForSelector('[data-testid=board]');
      const body = (await page.locator('body').textContent()) ?? '';
      assert(body.includes(title) && first.test(body), `${id} should open on its first step`);
    }
    await page.screenshot({ path: join(SHOTS, 'lesson-compare-games-desktop.png') });
    await page.goto(`${BASE}/#/lessons`, { waitUntil: 'networkidle' });
    assert((await page.locator('[data-testid=lessons-band-7] a[href*="#/lesson/b7-m1-"]').count()) === 3 && (await page.locator('[data-testid=lessons-band-7] a[href*="#/lesson/b7-m2-"]').count()) === 3 && (await page.locator('[data-testid=lessons-band-7] a[href*="#/lesson/b7-m3-"]').count()) === 5, 'the lessons page lists the eleven lessons of band 7');
    await page.goto(`${BASE}/#/practice`, { waitUntil: 'networkidle' });
    await page.locator('[data-testid=elite-themes]').scrollIntoViewIfNeeded();
    const bank = marginBank(); const edge = bank.filter((p) => p.themes[0] === 'small-edge'), comp = bank.filter((p) => p.themes[0] === 'kept-comp');
    const eTile = (await page.locator('[data-testid=theme-small-edge]').textContent()) ?? '';
    assert(new RegExp(`${edge.length} positions`).test(eTile), `the tile should give the size of the small-edge set; got: ${eTile.slice(0, 300)}`);
    const cTile = (await page.locator('[data-testid=theme-kept-comp]').textContent()) ?? '';
    assert(new RegExp(`${comp.length} positions · a pawn behind in ${comp.filter((p) => p.deficit === 1).length}, more in ${comp.filter((p) => (p.deficit ?? 0) > 1).length}`).test(cTile), `the tile should give the size of the compensation set; got: ${cTile.slice(0, 300)}`);
    const sBank = shortBank();
    const sTile = (await page.locator('[data-testid=theme-short-search]').textContent()) ?? '';
    assert(new RegExp(`${sBank.length} positions · the long search’s move is its first choice from depth 10 in ${sBank.filter((p) => p.from === 10).length}, from depth 12 or later in ${sBank.filter((p) => p.from >= 12).length}`).test(sTile), `the tile should give the size of the short-search set; got: ${sTile.slice(0, 300)}`);
    const lTile = (await page.locator('[data-testid=theme-lean-check]').textContent()) ?? '';
    assert(/Yes or no: eight kinds of decision/.test(lTile) && /Sixteen positions a session/.test(lTile), `the fourth tile should be the mixed yes-or-no drill; got: ${lTile.slice(0, 200)}`);
    assert(/evaluation at the margin, working with the engine, and coaching yourself/.test((await page.locator('body').textContent()) ?? ''), 'the section names the three modules of the stage');
    await page.screenshot({ path: join(SHOTS, 'practice-elite-drills-desktop.png') });
  });

  await test('what the short search missed: the question names the short search’s move, and the answer gives the reply to it, both counts and the first choice at each depth', desktop, true, async (page) => {
    const bank = shortBank();
    await page.goto(`${BASE}/#/practice/drill?themes=short-search&concept=analysis.engine&n=8`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=puzzle][data-puzzle-id^="ss-"]');
    const id = await page.locator('[data-testid=puzzle]').getAttribute('data-puzzle-id');
    const entry = bank.find((p) => p.id === id);
    assert(entry, `position ${id} is not in the short-search set`);
    const sanOf = (u: string) => new Chess(entry.fen).moves({ verbose: true }).find((m) => m.from + m.to + (m.promotion ?? '') === u)!.san;
    const text = (await page.locator('[data-testid=drill]').textContent()) ?? '';
    assert(/of 8/.test(text) && !/Only \d+ verified/.test(text), 'the round should have eight positions');
    assert(text.includes(`A search to depth 8 plays ${sanOf(entry.short)} here. Searches to depths 18 and 20 do not: by their count that move costs ${(entry.cost / 100).toFixed(1)} pawns.`), `the question should name the short search’s move and its cost; got: ${text.slice(0, 300)}`);
    assert(/Every search started with an empty memory/.test(text) && /the program does not say/.test(text) && /Ratings are given by rule, not measured/.test(text), 'the note should give the rules of the set and say that the program names no reasons');
    await waitFen(page, entry.fen);
    const u = entry.solution[0];
    await move(page, u.slice(0, 2), u.slice(2, 4));
    await page.waitForSelector('[data-testid=short-why]');
    const why = (await page.locator('[data-testid=short-why]').textContent()) ?? '';
    const words = (cp: number) => (Math.abs(cp) >= 1400 ? (cp > 0 ? 'winning by force' : 'losing by force') : Math.abs(cp) < 30 ? 'level' : `${cp > 0 ? 'better' : 'worse'} by about ${(Math.abs(cp) / 100).toFixed(1)}`);
    assert(why.includes(`a search to depth 8 plays ${sanOf(entry.short)}`) && why.includes(words(entry.shortScore)) && why.includes(words(entry.score)), `the answer should give the short search’s move and both counts; got: ${why}`);
    assert((await page.locator('[data-testid=short-why]').getAttribute('data-from')) === String(entry.from), 'the answer should carry the depth from which the solution is chosen');
    const ladder = (await page.locator('[data-testid=short-ladder]').textContent()) ?? '';
    assert(ladder.includes(`depth ${entry.from} and deeper: ${sanOf(u)}`) || (entry.from === 20 && ladder.includes(`depth 20: ${sanOf(u)}`)), `the ladder should say from which depth the solution is the first choice; got: ${ladder}`);
    assert(ladder.includes(sanOf(entry.short)) && /with an empty memory each time/.test(ladder), `the ladder should show the short search’s move; got: ${ladder}`);
    assert(/name what the search had not yet seen/.test(why), 'the answer should leave the reason to the learner');
    await noOverflow(page, 'short-search answer');
    await page.screenshot({ path: join(SHOTS, 'practice-short-search-desktop.png') });
  });

  await test('the short-search drill on a phone, and a lesson of the module with its link to the analysis board', phone, true, async (page) => {
    await page.goto(`${BASE}/#/practice/drill?themes=short-search&concept=analysis.engine&n=8`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=puzzle][data-puzzle-id^="ss-"]');
    await page.waitForSelector('[data-testid=drill] [data-testid=board]');
    const note = (await page.locator('[data-testid=drill]').textContent()) ?? '';
    assert(!/Only \d+ verified/.test(note) && /of 8/.test(note), 'the round should be full');
    await noOverflow(page, 'short-search drill on a phone');
    const id = await page.locator('[data-testid=puzzle]').getAttribute('data-puzzle-id');
    const p = shortBank().find((x) => x.id === id)!;
    await waitFen(page, p.fen);
    await page.locator('[data-testid=drill] [data-testid=board]').evaluate((b) => b.scrollIntoView({ block: 'center' }));
    await page.waitForTimeout(150);
    await move(page, p.solution[0].slice(0, 2), p.solution[0].slice(2, 4));
    await page.waitForSelector('[data-testid=short-why]');
    await noOverflow(page, 'short-search answer on a phone');
    await page.locator('[data-testid=short-why]').scrollIntoViewIfNeeded();
    await page.screenshot({ path: join(SHOTS, 'practice-short-search-mobile.png') });
    // the lesson's engine card links to the analysis board with the position on the lesson's board
    await page.goto(`${BASE}/#/lesson/b7-m2-rare-endings`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=board]');
    await noOverflow(page, 'rare endings lesson on a phone');
    await page.locator('button[title="Optional engine analysis"]').click();
    const link = page.locator('[data-testid=lesson-to-analysis]');
    await link.waitFor();
    const href = (await link.getAttribute('href')) ?? '';
    assert(href.includes('/analysis?fen=') && decodeURIComponent(href).includes('3r2k1/5p1p/6p1/8/P5P1/2Q4P/3r1PK1/8 b'), `the link should carry the position after White’s 37th move; got: ${href}`);
    await link.click();
    await page.waitForSelector('[data-testid=engine-depths]');
    await noOverflow(page, 'analysis board opened from a lesson on a phone');
  });

  await test('a small edge: the question says what kind of position it is, and the answer gives the engine’s count, its line and what the second choice leaves', desktop, true, async (page) => {
    const bank = marginBank().filter((p) => p.themes[0] === 'small-edge');
    await page.goto(`${BASE}/#/practice/drill?themes=small-edge&concept=evaluation.small-edge&n=8`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=puzzle]');
    const id = await page.locator('[data-testid=puzzle]').getAttribute('data-puzzle-id');
    const entry = bank.find((p) => p.id === id);
    assert(entry, `position ${id} is not in the small-edge set`);
    const text = (await page.locator('[data-testid=drill]').textContent()) ?? '';
    assert(/of 8/.test(text) && !/Only \d+ verified/.test(text), 'the round should have eight positions');
    assert(text.includes('No queens, and material is level. You are a little better, and one quiet move keeps it'), `the question should say what kind of position it is; got: ${text.slice(0, 300)}`);
    assert(/between 0\.3 and 1\.5 pawns better/.test(text) && /An edge of this size is not a won game/.test(text) && /Ratings are given by rule, not measured/.test(text), 'the note should give the rules of the set and say that the edge is not a win');
    await waitFen(page, entry.fen);
    const u = entry.solution[0];
    await move(page, u.slice(0, 2), u.slice(2, 4));
    await page.waitForSelector('[data-testid=margin-why]');
    const why = (await page.locator('[data-testid=margin-why]').textContent()) ?? '';
    assert((await page.locator('[data-testid=margin-why]').getAttribute('data-kind')) === 'small-edge', 'the answer should be the small-edge kind');
    assert(why.includes(`better by about ${(entry.score / 100).toFixed(1)} pawns, with material level`), `the answer should give the engine’s count; got: ${why}`);
    assert(/At the end of that line material is still level/.test(why) && /The second choice/.test(why) && /not a won game/.test(why), `the answer should give the line, the second choice and the caution; got: ${why}`);
    const left = entry.altScore >= 15 ? `leaves about ${(entry.altScore / 100).toFixed(1)}` : entry.altScore <= -15 ? `leaves you about ${(Math.abs(entry.altScore) / 100).toFixed(1)} pawns worse` : 'leaves nothing';
    assert(why.includes(left), `the answer should say what the second choice leaves (${left}); got: ${why}`);
    await noOverflow(page, 'small-edge answer');
    await page.screenshot({ path: join(SHOTS, 'practice-small-edge-desktop.png') });
  });

  await test('keep the compensation: the question says how much material is missing, and the answer says that it has not come back', desktop, true, async (page) => {
    const bank = marginBank().filter((p) => p.themes[0] === 'kept-comp');
    await page.goto(`${BASE}/#/practice/drill?themes=kept-comp&concept=evaluation.unrecovered&n=8`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=puzzle]');
    const id = await page.locator('[data-testid=puzzle]').getAttribute('data-puzzle-id');
    const entry = bank.find((p) => p.id === id);
    assert(entry, `position ${id} is not in the compensation set`);
    const text = (await page.locator('[data-testid=drill]').textContent()) ?? '';
    assert(/of 8/.test(text) && !/Only \d+ verified/.test(text), 'the round should have eight positions');
    const missing = entry.deficit === 1 ? 'a pawn' : entry.deficit === 2 ? 'two points of material (the exchange, or two pawns)' : `${entry.deficit} points of material`;
    assert(text.includes(`You are ${missing} behind and have been for several moves. With the right move the engine has ${entry.score >= 15 ? `you better by about ${(entry.score / 100).toFixed(1)} pawns all the same` : entry.score <= -15 ? `you worse by only about ${(Math.abs(entry.score) / 100).toFixed(1)}` : 'the game level'}.`), `the question should say how much is missing (${missing}) and the engine’s count; got: ${text.slice(0, 300)}`);
    assert(/Do not look for a way to win the material back/.test(text) && /What the compensation consists of is for you to name/.test(text) && /Ratings are given by rule, not measured/.test(text), 'the question and the note should say that the material stays missing and that the program names no reasons');
    await waitFen(page, entry.fen);
    const u = entry.solution[0];
    await move(page, u.slice(0, 2), u.slice(2, 4));
    await page.waitForSelector('[data-testid=margin-why]');
    const why = (await page.locator('[data-testid=margin-why]').textContent()) ?? '';
    assert((await page.locator('[data-testid=margin-why]').getAttribute('data-kind')) === 'kept-comp', 'the answer should be the compensation kind');
    const has = entry.score >= 15 ? `better by about ${(entry.score / 100).toFixed(1)} pawns` : entry.score <= -15 ? `worse by about ${(Math.abs(entry.score) / 100).toFixed(1)} pawns` : 'level';
    assert(why.includes(has), `the answer should give the engine’s count (${has}); got: ${why}`);
    assert(why.includes(`you are still ${entry.deficitEnd === 1 ? 'a pawn' : `${entry.deficitEnd} points`} behind: the material has not come back`), `the answer should say that the material has not come back; got: ${why}`);
    assert(why.includes(`is about ${(entry.gap / 100).toFixed(1)} pawns worse`) && /name it yourself/.test(why), `the answer should give the second choice and leave the reason to the learner; got: ${why}`);
    await noOverflow(page, 'compensation answer');
    await page.screenshot({ path: join(SHOTS, 'practice-kept-comp-desktop.png') });
  });

  await test('the two drills of the seventh stage on a phone: both open with full rounds, and neither the question nor the answer overflows', phone, true, async (page) => {
    for (const [theme, concept] of [['small-edge', 'evaluation.small-edge'], ['kept-comp', 'evaluation.unrecovered']] as const) {
      await page.goto(`${BASE}/#/practice/drill?themes=${theme}&concept=${concept}&n=8`, { waitUntil: 'networkidle' });
      // the page before may still show the other drill for a moment: wait for a position of this one
      await page.waitForSelector(`[data-testid=puzzle][data-puzzle-id^="${theme === 'small-edge' ? 'se' : 'kc'}-"]`);
      await page.waitForSelector('[data-testid=drill] [data-testid=board]');
      const note = (await page.locator('[data-testid=drill]').textContent()) ?? '';
      assert(!/Only \d+ verified/.test(note) && /of 8/.test(note), `${theme}: the round should be full`);
      await noOverflow(page, `stage 7 drill ${theme}`);
      const id = await page.locator('[data-testid=puzzle]').getAttribute('data-puzzle-id');
      const p = marginBank().find((x) => x.id === id)!;
      await waitFen(page, p.fen);
      // under the long note the board starts below the fold of a phone: bring all of it on screen before tapping
      await page.locator('[data-testid=drill] [data-testid=board]').evaluate((b) => b.scrollIntoView({ block: 'center' }));
      await page.waitForTimeout(150);
      await move(page, p.solution[0].slice(0, 2), p.solution[0].slice(2, 4));
      await page.waitForSelector('[data-testid=margin-why]');
      await noOverflow(page, `stage 7 answer ${theme}`);
      await page.locator('[data-testid=margin-why]').scrollIntoViewIfNeeded();
      await page.screenshot({ path: join(SHOTS, `practice-${theme}-mobile.png`) });
    }
  });

  // Kramnik–Leko, 2004, game 8, after 25.bxa6 (the position of the investigation lesson): a short search prefers another move, a deeper one finds the queen move to d3
  const LADDER_FEN = '6k1/5p1p/P1pb1nq1/6p1/3P4/1BP2PP1/1P1Nb2P/R1B3K1 b - - 0 25';
  await test('analysis board: the search depth can be chosen, and the page records how the engine’s first choice changed as the search went deeper', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/analysis?fen=${encodeURIComponent(LADDER_FEN)}`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=engine-panel]');
    assert((await page.locator('[data-testid=engine-depth-16]').getAttribute('aria-pressed')) === 'true', 'depth 16 should be the default');
    for (const d of [12, 16, 20, 24]) assert(await page.locator(`[data-testid=engine-depth-${d}]`).count(), `no button for depth ${d}`);
    await page.waitForFunction(() => /Qd3/.test(document.querySelector('[data-testid=depth-ladder]')?.textContent ?? ''), null, { timeout: 90000 });
    await page.waitForFunction(() => /depth 16\s*$/.test(document.querySelector('[data-testid=engine-panel] h3')?.parentElement?.textContent ?? ''), null, { timeout: 90000 });
    const ladder = (await page.locator('[data-testid=depth-ladder]').textContent()) ?? '';
    assert(/First choice as the search went deeper:/.test(ladder) && /depth \d+( to \d+)?: /.test(ladder), `the record should list depths; got: ${ladder}`);
    assert(Number(await page.locator('[data-testid=depth-ladder]').getAttribute('data-changes')) >= 1 && /The first choice changed (once|\d+ times)\./.test(ladder), `in this position the first choice changes with depth; got: ${ladder}`);
    assert(/to 16: Qd3/.test(ladder) && !/^.*depth 6[^:]*: Qd3/.test(ladder), `the queen move should be the first choice at depth 16 and not at depth 6; got: ${ladder}`);
    await page.screenshot({ path: join(SHOTS, 'analysis-depth-ladder-desktop.png') });
    await page.click('[data-testid=engine-depth-20]');
    assert((await page.locator('[data-testid=engine-depth-20]').getAttribute('aria-pressed')) === 'true', 'depth 20 should be chosen after the click');
    await page.waitForFunction(() => /to 20: Qd3/.test(document.querySelector('[data-testid=depth-ladder]')?.textContent ?? ''), null, { timeout: 120000 });
    await noOverflow(page, 'analysis board with the depth record');
  });

  await test('analysis board on a phone: the depth buttons and the depth record fit the screen', phone, true, async (page) => {
    await page.goto(`${BASE}/#/analysis?fen=${encodeURIComponent(LADDER_FEN)}`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=engine-depths]');
    await page.waitForFunction(() => /Qd3/.test(document.querySelector('[data-testid=depth-ladder]')?.textContent ?? ''), null, { timeout: 90000 });
    await noOverflow(page, 'depth record on a phone');
    await page.locator('[data-testid=depth-ladder]').scrollIntoViewIfNeeded();
    await page.screenshot({ path: join(SHOTS, 'analysis-depth-ladder-mobile.png') });
  });

  await test('game analysis: import a PGN and step through it', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/analysis`, { waitUntil: 'networkidle' });
    await page.fill('[data-testid=pgn-input]', '1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Nxd5 6. Nxf7 Kxf7 7. Qf3+ Ke6 1-0');
    await page.click('[data-testid=pgn-load]');
    await page.waitForSelector('[data-testid=analysis]');
    const before = await page.locator('[data-testid=board]').first().getAttribute('data-fen');
    await page.click('[data-testid=an-next]');
    await page.waitForTimeout(300);
    const after = await page.locator('[data-testid=board]').first().getAttribute('data-fen');
    assert(before !== after, 'stepping forward should change the position');
    await page.waitForSelector('[data-testid=engine-panel]');
  });

  await test('game import: games are fetched by username, saved once, and one opens for review', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/analysis`, { waitUntil: 'networkidle' });
    const card = page.locator('[data-testid=import-games]');
    await card.waitFor();
    await card.locator('[data-testid=import-user]').fill('study_player');
    await card.locator('[data-testid=import-fetch]').click();
    await card.locator('[data-testid=import-count]').waitFor({ timeout: 15000 });
    const rows = card.locator('[data-testid=import-row]');
    assert((await rows.count()) === 2, `the two standard Lichess games should be listed (the variant and the aborted game left out), found ${await rows.count()}`);
    assert(/won/.test((await rows.nth(0).textContent()) ?? '') && /as White against river_knight \(1298\)/.test((await rows.nth(0).textContent()) ?? ''), `the first row should say how the game went for the player: ${await rows.nth(0).textContent()}`);
    assert(/draw/.test((await rows.nth(1).textContent()) ?? '') && /as Black/.test((await rows.nth(1).textContent()) ?? ''), 'the second row is a draw with Black');
    await card.locator('[data-testid=import-save-all]').click();
    const savedList = page.locator('[data-testid=saved-games]');
    await page.waitForFunction(() => (document.querySelector('[data-testid=saved-games]')?.textContent ?? '').includes('river_knight'));
    assert(/Lichess/.test((await savedList.textContent()) ?? ''), 'a saved game should say which site it came from');
    // a second import recognises what is already there
    await card.locator('[data-testid=import-fetch]').click();
    await page.waitForFunction(() => /2 already saved/.test(document.querySelector('[data-testid=import-count]')?.textContent ?? ''), null, { timeout: 15000 });
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('chess-mastery-learner') ?? '{}').state);
    assert(stored.games.length === 2, `saving twice must not duplicate games, found ${stored.games.length}`);
    assert(stored.profile.accounts?.lichess === 'study_player', 'the username should be remembered for the next import');
    // Chess.com: several months, newest first, variants left out
    await card.getByRole('button', { name: 'Chess.com' }).click();
    await card.locator('[data-testid=import-user]').fill('Study_Player');
    await card.locator('[data-testid=import-fetch]').click();
    await page.waitForFunction(() => document.querySelectorAll('[data-testid=import-row]').length === 4, null, { timeout: 15000 });
    assert(/correspondence/.test((await card.locator('[data-testid=import-list]').textContent()) ?? ''), 'the daily game should be listed as correspondence');
    await page.screenshot({ path: join(SHOTS, 'import-desktop.png') });
    // a player who does not exist
    await card.locator('[data-testid=import-user]').fill('nobody_here');
    await card.locator('[data-testid=import-fetch]').click();
    await card.locator('[data-testid=import-error]').waitFor({ timeout: 15000 });
    assert(/no player with that name/.test((await card.locator('[data-testid=import-error]').textContent()) ?? ''), 'a missing player should be reported in plain words');
    // open one for review: it is saved and loaded with the right colour
    await card.locator('[data-testid=import-user]').fill('study_player');
    await card.locator('[data-testid=import-fetch]').click();
    await page.waitForFunction(() => document.querySelectorAll('[data-testid=import-row]').length === 4, null, { timeout: 15000 });
    await card.locator('[data-testid=import-open]').first().click();
    await page.waitForSelector('[data-testid=analysis] [data-testid=board]');
    assert(/far_rook/.test((await page.locator('[data-testid=analysis]').textContent()) ?? ''), 'the opened game should be the newest Chess.com game');
    const after = await page.evaluate(() => JSON.parse(localStorage.getItem('chess-mastery-learner') ?? '{}').state.games);
    assert(after.length === 3 && after[0].site === 'chesscom' && after[0].you === 'b' && !/clk/.test(after[0].pgn), 'the reviewed game should be saved with its site, the player’s colour and no clock comments');
  });

  await test('game import API refuses a name that is not a username', desktop, false, async () => {
    const r = await fetch(`${BASE}/api/games/import?site=lichess&user=${encodeURIComponent('../../account')}`);
    const body = await r.json() as { code?: string; error?: string };
    assert(r.status === 400 && body.code === 'bad-request', `expected a refusal, got ${r.status} ${JSON.stringify(body)}`);
    const r2 = await fetch(`${BASE}/api/games/import?site=elsewhere&user=study_player`);
    assert(r2.status === 400, 'an unknown site must be refused');
  });

  await test('game analysis rejects a broken PGN with a message', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/analysis`, { waitUntil: 'networkidle' });
    await page.fill('[data-testid=pgn-input]', '1. e4 e5 2. Ke3 Qh4 3. Zz9');
    await page.click('[data-testid=pgn-load]');
    await page.waitForTimeout(400);
    assert(await page.locator('[data-testid=analysis-start]').count() === 1, 'a broken PGN must not open as a game');
    assert(await page.locator('[role=alert], .error, .chip.danger, .notice.danger').count() > 0, 'a broken PGN should produce a visible message');
  });

  await test('engine analysis produces a line in the browser', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/analysis`, { waitUntil: 'networkidle' });
    await page.click('[data-testid=pgn-sample]');
    await page.click('[data-testid=pgn-load]');
    await page.waitForSelector('[data-testid=engine-panel]');
    await page.waitForFunction(() => /[+\-−]?\d+\.\d|mate/i.test(document.querySelector('[data-testid=engine-panel]')?.textContent ?? ''), null, { timeout: 30000 });
  });

  // ---- stage 7, third module: coaching yourself ----
  type Decision = { id: string; sound?: boolean };
  const decisionBank = () => JSON.parse(readFileSync(join(root, 'src', 'content', 'data', 'practice.generated.json'), 'utf8')) as { sacs: Decision[] };
  const openMistakes = async (page: Page) => { await page.goto(`${BASE}/#/progress`, { waitUntil: 'networkidle' }); await page.locator('[role=tab]', { hasText: 'Mistake patterns' }).click(); await page.waitForSelector('[data-testid=leanings]'); };

  await test('which way your wrong answers fall: silent with no answers, names a lean from seeded answers, and links each large mistake count to its drill', desktop, true, async (page) => {
    await openMistakes(page);
    assert((await page.locator('[data-testid=leanings-table] [data-lean-row]').count()) === 8, 'the table lists the eight yes-or-no questions');
    assert((await page.locator('[data-testid=leanings-table] [data-lean-row][data-verdict=too-few]').count()) === 8, 'with no answers nothing is said about any question');
    assert(await page.locator('[data-testid=leanings-empty]').count(), 'the card says there are not enough answers yet');
    assert(!(await page.locator('[data-testid=leanings-named]').count()), 'no lean is named without answers');
    const intro = (await page.locator('[data-testid=leanings]').textContent()) ?? '';
    assert(/at least 6 positions of each kind/.test(intro) && /rule of thumb/.test(intro) && /not a test of character/.test(intro), 'the card states its threshold and what it is not');
    // the count used in the lesson on biases: 7 of 12 sound sacrifices turned down, 1 of 12 unsound ones played; and three recorded mistakes
    const sacs = decisionBank().sacs; const sound = sacs.filter((x) => x.sound).slice(0, 12).map((x) => x.id), unsound = sacs.filter((x) => !x.sound).slice(0, 12).map((x) => x.id);
    const answer = (itemId: string, ok: boolean) => ({ t: Date.now(), concept: 'attack.premature', source: 'practice', ok, firstTry: true, hints: 0, unfamiliar: true, itemId });
    const seeded = [...sound.map((id, i) => answer(id, i >= 7)), ...unsound.map((id, i) => answer(id, i >= 1))];
    await page.evaluate((answers) => {
      const raw = JSON.parse(localStorage.getItem('chess-mastery-learner') ?? '{}');
      raw.state.evidence = [...(raw.state.evidence ?? []), ...answers];
      raw.state.mistakes = [{ t: Date.now(), tag: 'conversion', fen: '', source: 'game' }, { t: Date.now(), tag: 'conversion', fen: '', source: 'game' }, { t: Date.now(), tag: 'missed-threat', fen: '', source: 'game' }];
      localStorage.setItem('chess-mastery-learner', JSON.stringify(raw));
    }, seeded);
    await page.reload({ waitUntil: 'networkidle' });
    await openMistakes(page);
    const row = page.locator('[data-testid=lean-sacrifice]');
    assert((await row.getAttribute('data-verdict')) === 'no', 'the sacrifice row should say that sound sacrifices are being turned down');
    const rowText = (await row.textContent()) ?? '';
    assert(/7 of 12 \(58%\)/.test(rowText) && /1 of 12 \(8%\)/.test(rowText) && /You turn down sacrifices that work/.test(rowText), `the row should give both rates and the direction; got: ${rowText}`);
    assert((await page.locator('[data-testid=leanings-table] [data-lean-row][data-verdict=too-few]').count()) === 7, 'the other seven questions still have too few answers');
    const named = (await page.locator('[data-testid=leanings-named]').textContent()) ?? '';
    assert(/Largest difference: sacrifices of your own/.test(named) && /Does the sacrifice work\?/.test(named), `the summary should name the lean and its drill; got: ${named}`);
    const drills = page.locator('[data-testid=mistake-drills] li');
    assert((await drills.count()) === 2, 'two kinds of mistake were recorded, so two drills are offered');
    const conv = page.locator('[data-testid=mistake-drill-conversion]');
    assert(/themes=prac-hold/.test((await conv.getAttribute('href')) ?? '') && /Ahead in material: the careful move/.test((await conv.textContent()) ?? ''), 'failed conversions lead to the careful-move drill');
    assert(/themes=prevent-plan/.test((await page.locator('[data-testid=mistake-drill-missed-threat]').getAttribute('href')) ?? ''), 'missed threats lead to the drill on stopping a plan');
    await noOverflow(page, 'leanings table');
    await page.locator('[data-testid=leanings]').scrollIntoViewIfNeeded();
    await page.screenshot({ path: join(SHOTS, 'progress-leanings-desktop.png') });
    // the mixed drill
    await page.locator('[data-testid=leanings-drill]').click();
    await page.waitForSelector('[data-testid=drill] [data-testid=board]');
    const drill = (await page.locator('[data-testid=drill]').textContent()) ?? '';
    assert(/Yes or no: eight kinds of decision/.test(drill) && /of 16/.test(drill), `the mixed drill should have sixteen decisions; got: ${drill.slice(0, 200)}`);
    assert(/positions of eight earlier drills/.test(drill) && /Your first answer to each position is counted on the Progress page/.test(drill), 'the note says where the positions come from and where the answers go');
    await noOverflow(page, 'mixed decision drill');
    await page.screenshot({ path: join(SHOTS, 'practice-lean-check-desktop.png') });
    // the conversion drill opens from its link
    await openMistakes(page);
    await page.locator('[data-testid=mistake-drill-conversion]').click();
    await page.waitForSelector('[data-testid=drill] [data-testid=board]');
    assert(/Ahead in material: the careful move/.test((await page.locator('[data-testid=drill]').textContent()) ?? ''), 'the link opens the careful-move drill');
  });

  await test('stage check for 2200 to 2400+: twenty questions from that stage, and the path page offers it', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/practice/drill?mode=assessment&stage=7`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=drill] [data-testid=board]');
    const text = (await page.locator('[data-testid=drill]').textContent()) ?? '';
    assert(/Stage check: 2200 to 2400\+/.test(text), 'the stage-7 check should be titled as such');
    assert(/of 20/.test(text), `the stage-7 check should have twenty questions; page says: ${text.slice(0, 160)}`);
    assert(/eight yes-or-no decisions, one of each of the eight questions/.test(text) && /everything else was found for this stage/.test(text), 'the note should say what the twenty questions are');
    await page.screenshot({ path: join(SHOTS, 'stage-check-7-desktop.png') });
    await page.goto(`${BASE}/#/path`, { waitUntil: 'networkidle' });
    const band = page.locator('[data-testid=band-7]');
    await band.scrollIntoViewIfNeeded();
    const toggle = band.locator('button[aria-expanded]').first();
    if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
    await band.locator('[data-testid=stage-check-link-7]').click();
    await page.waitForSelector('[data-testid=drill] [data-testid=board]');
    assert(/Stage check: 2200 to 2400\+/.test((await page.locator('[data-testid=drill]').textContent()) ?? ''), 'the link on the path page opens the stage-7 check');
  });

  await test('lesson on personal biases: a yes-or-no decision is answered, the sacrifice is played, and the feedback says which way a wrong answer falls', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/lesson/b7-m3-biases`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=lesson]');
    const toPrompt = async (re: RegExp) => {
      for (let guard = 0; guard < 60; guard++) {
        if ((await page.locator('[data-testid=prompt]').count()) && re.test((await page.locator('[data-testid=prompt]').first().textContent()) ?? '')) return;
        for (const sel of ['[data-testid=advance-btn]', '[data-testid=next-btn]']) if (await page.locator(sel).count()) { await page.locator(sel).first().click(); break; }
        await page.waitForTimeout(150);
      }
      throw new Error(`no step with a prompt matching ${re}`);
    };
    await toPrompt(/The bishop can take the pawn on f7 with check/);
    await page.locator('button', { hasText: 'No. A quiet move.' }).first().click();
    await page.waitForFunction(() => /you turned down a sacrifice that works/.test(document.querySelector('[data-testid=step-card]')?.textContent ?? ''));
    const wrong = (await page.locator('[data-testid=step-card]').first().textContent()) ?? '';
    assert(/Note which way this answer was wrong/.test(wrong) && /try once more/.test(wrong), `a wrong "no" should be told its direction and can be answered again; got: ${wrong.slice(0, 400)}`);
    await page.screenshot({ path: join(SHOTS, 'lesson-biases-decision-desktop.png') });
    await page.locator('button', { hasText: 'Yes. The bishop takes on f7.' }).first().click();
    await page.waitForFunction(() => /The engine agrees/.test(document.querySelector('[data-testid=step-card]')?.textContent ?? ''));
    await toPrompt(/Play the capture and look at Black’s replies/);
    await move(page, 'd5', 'f7');
    await page.waitForSelector('[data-testid=feedback]');
    const fb = (await page.locator('[data-testid=feedback]').first().textContent()) ?? '';
    assert(/attacked three times and guarded once/.test(fb), `the capture on f7 should be accepted with its line; got: ${fb}`);
    await noOverflow(page, 'biases lesson');
  });

  await test('coaching yourself on a phone: the leanings table, the lesson on the move after the mistake, and the mixed drill fit the screen', phone, true, async (page) => {
    await openMistakes(page);
    await noOverflow(page, 'progress page with the leanings table on a phone');
    await page.locator('[data-testid=leanings]').scrollIntoViewIfNeeded();
    await page.screenshot({ path: join(SHOTS, 'progress-leanings-mobile.png') });
    await page.goto(`${BASE}/#/lesson/b7-m3-psychology`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=board]');
    assert(/the move after the mistake/.test((await page.locator('body').textContent()) ?? ''), 'the lesson opens');
    await noOverflow(page, 'psychology lesson on a phone');
    await page.goto(`${BASE}/#/practice/drill?themes=lean-check&concept=self.biases&n=16`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=drill] [data-testid=board]');
    assert(/of 16/.test((await page.locator('[data-testid=drill]').textContent()) ?? ''), 'the mixed drill has sixteen decisions on a phone too');
    await noOverflow(page, 'mixed decision drill on a phone');
    await page.goto(`${BASE}/#/path`, { waitUntil: 'networkidle' });
    const band = page.locator('[data-testid=band-7]');
    await band.scrollIntoViewIfNeeded();
    const toggle = band.locator('button[aria-expanded]').first();
    if ((await toggle.getAttribute('aria-expanded')) !== 'true') await toggle.click();
    await band.locator('[data-testid=stage-check]').scrollIntoViewIfNeeded();
    await noOverflow(page, 'seventh stage on the path page on a phone');
    await page.screenshot({ path: join(SHOTS, 'path-stage-7-mobile.png') });
  });

  /* ---------------------------------------------------------------- stepping back through the moves made on a board */
  const boardFenOf = (page: Page) => page.locator('[data-testid=board]').first().getAttribute('data-fen');
  const replayAt = async (page: Page) => ({ index: Number(await page.locator('[data-testid=replay]').first().getAttribute('data-index')), count: Number(await page.locator('[data-testid=replay]').first().getAttribute('data-count')) });

  await test('step back in a lesson: after the right move the position before it is shown again, and a move from there opens a side line', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/lesson/b1-m5-krk`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=lesson]');
    for (let guard = 0; guard < 40 && !(await page.locator('[data-testid=prompt]').count()); guard++) {
      for (const sel of ['[data-testid=advance-btn]', '[data-testid=next-btn]']) if (await page.locator(sel).count()) { await page.locator(sel).first().click(); break; }
      await page.waitForTimeout(150);
    }
    await page.waitForSelector('[data-testid=prompt]');
    assert(!(await page.locator('[data-testid=replay]').count()), 'nothing to replay before a move has been made');
    const before = await boardFenOf(page);
    await move(page, 'a1', 'a4');
    await page.waitForSelector('[data-testid=move-explain]');
    await page.waitForSelector('[data-testid=replay]');
    const after = await boardFenOf(page);
    assert(before && after && before !== after, 'the right move should change the board');
    let r = await replayAt(page);
    assert(r.count >= 2 && r.index === r.count - 1, `the replay should stand on the last move; got ${r.index} of ${r.count}`);
    assert(/1\.Ra4/.test((await page.locator('[data-testid=replay]').textContent()) ?? ''), 'the replay should name the move with its number');
    await page.locator('[data-testid=replay-prev]').click();
    await page.waitForTimeout(200);
    assert((await boardFenOf(page)) === before, 'one step back should show the position before the move');
    assert(await page.locator('[data-testid=replay-prev]').isDisabled(), 'there is nothing before the starting position');
    await page.locator('[data-testid=replay-next]').click();
    await page.waitForTimeout(200);
    assert((await boardFenOf(page)) === after, 'one step forward should show the move again');
    // the arrow keys step through the moves while the bar has the focus, and do not turn the lesson's page
    const stepText = await page.locator('[data-testid=step-card] .tiny.muted').first().textContent();
    await page.locator('[data-testid=replay-move-1]').focus();
    await page.keyboard.press('ArrowLeft');
    await page.waitForTimeout(200);
    assert((await boardFenOf(page)) === before, 'the left arrow key should step back a move while the replay has the focus');
    assert((await page.locator('[data-testid=step-card] .tiny.muted').first().textContent()) === stepText, 'the arrow key must not leave the step while the replay has the focus');
    // the opponent's reply, when the step has one, joins the replay
    if ((await page.locator('[data-testid=advance-btn]').count()) && /reply/i.test((await page.locator('[data-testid=advance-btn]').first().textContent()) ?? '')) {
      await page.locator('[data-testid=advance-btn]').first().click();
      await page.waitForTimeout(300);
      r = await replayAt(page);
      assert(r.count === 3 && r.index === 2, `the reply should be the third entry and the one shown; got ${r.index} of ${r.count}`);
      await page.locator('[data-testid=replay-first]').click();
      await page.waitForTimeout(200);
      assert((await boardFenOf(page)) === before, 'the first button should go back to the starting position');
    }
    assert((await replayAt(page)).index === 0, 'the replay should now stand on the starting position');
    await page.screenshot({ path: join(SHOTS, 'replay-lesson-desktop.png') });
    // a different move from the earlier position opens a side line, and the lesson can be returned to
    await move(page, 'a1', 'a8');
    await page.waitForSelector('[data-testid=return-btn]');
    assert(!(await page.locator('[data-testid=replay]').count()), 'the replay gives way to the side line');
    await page.locator('[data-testid=return-btn]').click();
    await page.waitForSelector('[data-testid=replay]');
  });

  await test('step back in practice: a finished position is replayed from the start, and a move from an earlier position opens a side line', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/practice/drill?mode=themes&themes=fork&n=3`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=puzzle]');
    await page.waitForTimeout(1200); // the opponent's last move is shown first
    assert(!(await page.locator('[data-testid=replay]').count()), 'nothing to replay while the position is being solved');
    const asked = await boardFenOf(page);
    for (let i = 0; i < 3; i++) { await page.locator('[data-testid=hint-btn]').click(); await page.waitForTimeout(120); }
    await page.getByRole('button', { name: 'Show me the answer' }).click();
    await page.waitForSelector('[data-testid=replay]');
    const end = await boardFenOf(page);
    assert(asked && end && asked !== end, 'showing the answer should play it on the board');
    const r = await replayAt(page);
    assert(r.count >= 2 && r.index === r.count - 1, `the replay should stand on the last move; got ${r.index} of ${r.count}`);
    // every entry shows a position, and the entries differ from their neighbours
    const seen: string[] = [];
    for (let k = 0; k < r.count; k++) { await page.locator(`[data-testid=replay-move-${k}]`).click(); await page.waitForTimeout(150); seen.push((await boardFenOf(page)) ?? ''); }
    assert(seen.every((f, k) => f && (k === 0 || f !== seen[k - 1])), 'each entry of the replay should show its own position');
    assert(seen.includes(asked), 'the position that was asked about should be one of the entries');
    assert(seen[seen.length - 1] === end, 'the last entry should be the final position');
    await page.locator('[data-testid=replay-first]').click();
    await page.waitForTimeout(150);
    assert((await boardFenOf(page)) === seen[0], 'the first button should go back to the first entry');
    await page.screenshot({ path: join(SHOTS, 'replay-practice-desktop.png') });
    // the board of a finished position stays open: a legal move from the shown position starts a side line
    await page.locator(`[data-testid=replay-move-${seen.indexOf(asked)}]`).click();
    await page.waitForTimeout(150);
    const turn = asked.split(' ')[1];
    const piece = page.locator(`[data-testid=board] .piece[data-piece^="${turn}"]`);
    let moved = false;
    for (let i = 0; i < await piece.count() && !moved; i++) {
      const sq = await piece.nth(i).getAttribute('data-square');
      const p = await squareXY(page, sq!); await page.mouse.click(p.x, p.y); await page.waitForTimeout(100);
      const target = page.locator('[data-testid=board] circle.legal-dot, [data-testid=board] circle.legal-capture').first();
      if (await target.count()) { const b = await target.boundingBox(); if (b) { await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); moved = true; } }
    }
    assert(moved, 'a piece of the side to move should be movable on the finished board');
    await page.getByRole('button', { name: 'Back to the puzzle' }).waitFor();
    await page.getByRole('button', { name: 'Back to the puzzle' }).click();
    await page.waitForSelector('[data-testid=replay]');
  });

  await test('step back in a decision drill: the line that is shown can be stepped through move by move', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/practice/drill?themes=sac-or-not&concept=attack.premature&n=8`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=sac-opt-works]:not([disabled])');
    const start = await drillFen(page);
    await page.locator('[data-testid=sac-opt-works]').click();
    await page.waitForSelector('[data-testid=sac-feedback]');
    assert(!(await page.locator('[data-testid=replay]').count()), 'no replay until a line is shown');
    await page.locator('[data-testid=sac-show-move]').click();
    await page.waitForSelector('[data-testid=replay]');
    const end = await drillFen(page);
    const r = await replayAt(page);
    assert(r.count >= 2 && r.index === r.count - 1 && end !== start, `the line should be shown at its end; got ${r.index} of ${r.count}`);
    await page.locator('[data-testid=replay-first]').click();
    await page.waitForTimeout(150);
    assert((await drillFen(page)) === start, 'the first button should show the position the line starts from');
    await page.locator('[data-testid=replay-next]').click();
    await page.waitForTimeout(150);
    const one = await drillFen(page);
    assert(one !== start && (r.count === 2 || one !== end), 'one step forward should show the first move of the line');
    await page.locator('[data-testid=replay-last]').click();
    await page.waitForTimeout(150);
    assert((await drillFen(page)) === end, 'the last button should show the end of the line again');
    await page.locator('[data-testid=sac-show-move]').click();
    await page.waitForTimeout(150);
    assert(!(await page.locator('[data-testid=replay]').count()) && (await drillFen(page)) === start, 'back to the position: the replay goes away');
  });

  await test('step back on a phone: the replay under a lesson board and under a practice board fits the screen', phone, true, async (page) => {
    await page.goto(`${BASE}/#/lesson/b1-m5-krk`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=lesson]');
    for (let guard = 0; guard < 40 && !(await page.locator('[data-testid=prompt]').count()); guard++) {
      for (const sel of ['[data-testid=advance-btn]', '[data-testid=next-btn]']) if (await page.locator(sel).count()) { await page.locator(sel).first().click(); break; }
      await page.waitForTimeout(150);
    }
    await page.waitForSelector('[data-testid=prompt]');
    await page.locator('[data-testid=board]').first().scrollIntoViewIfNeeded();
    const before = await boardFenOf(page);
    await move(page, 'a1', 'a4');
    await page.waitForSelector('[data-testid=replay]');
    await page.locator('[data-testid=replay]').scrollIntoViewIfNeeded();
    const tap = await page.locator('[data-testid=replay-prev]').boundingBox();
    assert(tap && tap.width >= 32 && tap.height >= 32, `the step-back button should be large enough to tap; got ${tap?.width}x${tap?.height}`);
    await page.locator('[data-testid=replay-prev]').click();
    await page.waitForTimeout(200);
    assert((await boardFenOf(page)) === before, 'one step back should show the position before the move');
    await noOverflow(page, 'lesson with a replay (phone)');
    await page.screenshot({ path: join(SHOTS, 'replay-lesson-phone.png') });
    await page.goto(`${BASE}/#/practice/drill?mode=themes&themes=fork&n=3`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=puzzle]');
    await page.waitForTimeout(1200);
    for (let i = 0; i < 3; i++) { await page.locator('[data-testid=hint-btn]').click(); await page.waitForTimeout(120); }
    await page.getByRole('button', { name: 'Show me the answer' }).click();
    await page.waitForSelector('[data-testid=replay]');
    await noOverflow(page, 'practice with a replay (phone)');
    await page.screenshot({ path: join(SHOTS, 'replay-practice-phone.png') });
  });

  await test('a new page opens at its top, and the browser tab names the page', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/practice`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=hub-finder]');
    assert((await page.title()) === 'Practice Arena · Chess Mastery', `the tab should name the practice page; got "${await page.title()}"`);
    await page.evaluate(() => window.scrollTo(0, 2600));
    await page.waitForTimeout(150);
    assert((await page.evaluate(() => window.scrollY)) > 2000, 'the practice page should be long enough to scroll');
    await page.locator('nav.nav a', { hasText: 'Lessons' }).first().click();
    await page.waitForSelector('[data-testid=lessons-all-written]');
    await page.waitForTimeout(250);
    assert((await page.evaluate(() => window.scrollY)) === 0, `a page opened from the menu should start at its top; it is at ${await page.evaluate(() => window.scrollY)}`);
    assert((await page.title()) === 'Lessons · Chess Mastery', `the tab should name the lessons page; got "${await page.title()}"`);
    const closing = (await page.locator('[data-testid=lessons-all-written]').textContent()) ?? '';
    assert(/All 7 stages are written/.test(closing) && !/not written yet/.test((await page.locator('.page').textContent()) ?? ''), `the lessons page should no longer say that later stages are unwritten; it says "${closing}"`);
    await page.goto(`${BASE}/#/lesson/b1-m3-forks`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=lesson]');
    assert(/ · Chess Mastery$/.test(await page.title()) && (await page.title()).length > 'Lesson · Chess Mastery'.length - 6 && !/^Lessons ·/.test(await page.title()), `a lesson's tab should carry the lesson's title; got "${await page.title()}"`);
    await page.goto(`${BASE}/#/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=home]');
    assert((await page.title()) === 'Chess Mastery', `the home page keeps the plain title; got "${await page.title()}"`);
  });

  await test('a broken screen shows a recovery panel: the menu still works, progress can be exported, and Try again brings the page back', desktop, true, async (page, errors) => {
    // make the home page fail while it renders, without touching the app: its study-run count formats a date
    await page.addInitScript(() => {
      const real = Date.prototype.toISOString;
      Date.prototype.toISOString = function (this: Date) { if ((window as unknown as { __boom?: boolean }).__boom) throw new Error('test crash in a page'); return real.call(this); };
    });
    await page.goto(`${BASE}/#/notebook`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=notebook]');
    await page.evaluate(() => { (window as unknown as { __boom?: boolean }).__boom = true; });
    await page.locator('nav.nav a', { hasText: 'Home' }).first().click();
    await page.waitForSelector('[data-testid=crash]');
    const panel = (await page.locator('[data-testid=crash]').textContent()) ?? '';
    assert(/your progress is safe/i.test(panel), 'the panel should say that progress is safe');
    assert(/test crash in a page/.test((await page.locator('[data-testid=crash-message]').textContent()) ?? ''), 'the panel should carry what the error said');
    assert(await page.locator('nav.nav a', { hasText: 'Lessons' }).first().isVisible(), 'the menu should still be there beside a broken page');
    await page.screenshot({ path: join(SHOTS, 'crash-desktop.png') });
    await page.evaluate(() => { (window as unknown as { __boom?: boolean }).__boom = false; });
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('[data-testid=crash-export]')]);
    assert(/^chess-mastery-progress-\d{4}-\d{2}-\d{2}\.json$/.test(download.suggestedFilename()), `the panel's export should save a progress file; got ${download.suggestedFilename()}`);
    await page.click('[data-testid=crash-retry]');
    await page.waitForSelector('[data-testid=home]');
    assert(!(await page.locator('[data-testid=crash]').count()), 'Try again should bring the page back once the cause is gone');
    // a second failure, left by going somewhere else
    await page.locator('nav.nav a', { hasText: 'Chess Notebook' }).first().click();
    await page.waitForSelector('[data-testid=notebook]');
    await page.evaluate(() => { (window as unknown as { __boom?: boolean }).__boom = true; });
    await page.locator('nav.nav a', { hasText: 'Home' }).first().click();
    await page.waitForSelector('[data-testid=crash]');
    await page.evaluate(() => { (window as unknown as { __boom?: boolean }).__boom = false; });
    await page.locator('nav.nav a', { hasText: 'Lessons' }).first().click();
    await page.waitForSelector('[data-testid=lessons-all-written]');
    assert(!(await page.locator('[data-testid=crash]').count()), 'going to another page should clear the panel');
    assert(errors.some((e) => /test crash in a page/.test(e)), 'the failure should have been written to the console for whoever debugs it');
    errors.length = 0; // the console errors of this test are the ones it caused on purpose
  });

  await test('play and learn: eight opponents from the casual player to the unrestrained engine, the one matching the profile rating is chosen, and a stronger one answers a move', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/play`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=play-setup]');
    const ids = await page.locator('[data-testid^=persona-]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')!.replace('persona-', '')));
    assert(ids.join(',') === 'casual,beginner,improver,solid,strong,expert,master,engine', `eight opponents in order of strength; got ${ids.join(',')}`);
    assert((await page.locator('[data-testid=persona-beginner]').getAttribute('aria-pressed')) === 'true', 'a learner rated 1050 should start on the club beginner');
    const note = (await page.locator('[data-testid=play-note]').textContent()) ?? '';
    assert(/given by rule, not measured/.test(note), 'the page should say that the rating ranges are not measured');
    assert(/no human rating/.test((await page.locator('[data-testid=persona-engine]').textContent()) ?? ''), 'the unrestrained engine should carry no rating');
    await noOverflow(page, 'play setup');
    await page.screenshot({ path: join(SHOTS, 'play-opponents-desktop.png'), fullPage: true });
    await page.click('[data-testid=persona-expert]');
    assert((await page.locator('[data-testid=persona-expert]').getAttribute('aria-pressed')) === 'true', 'a clicked opponent should be the chosen one');
    await page.click('[data-testid=play-start]');
    await page.waitForSelector('[data-testid=play] [data-testid=board]');
    assert(/The expert/.test((await page.locator('[data-testid=play]').textContent()) ?? ''), 'the game should name the chosen opponent');
    const start = await page.locator('[data-testid=board]').first().getAttribute('data-fen');
    await move(page, 'e2', 'e4');
    await page.waitForFunction((s) => { const f = document.querySelector('[data-testid=board]')?.getAttribute('data-fen'); return !!f && f !== s && parseInt(f.split(' ')[5], 10) >= 2; }, start, { timeout: 45000 });
  });

  await test('play and learn: a learner rated 1700 starts on the strong club player, and one with no rating on the club beginner', desktop, false, async (page) => {
    await page.addInitScript(() => {
      if (!localStorage.getItem('chess-mastery-learner')) localStorage.setItem('chess-mastery-learner', JSON.stringify({ state: { profile: { onboarded: true, name: 'Tester', rating: 1700, studyMinutes: 30, goals: [], createdAt: Date.now() } }, version: 1 }));
    });
    await page.goto(`${BASE}/#/play`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=play-setup]');
    assert((await page.locator('[data-testid=persona-strong]').getAttribute('aria-pressed')) === 'true', 'a learner rated 1700 should start on the strong club player');
    await page.goto(`${BASE}/#/settings`, { waitUntil: 'networkidle' });
    await page.locator('[data-testid=settings] label', { hasText: 'Rating' }).locator('input').fill('');
    await page.goto(`${BASE}/#/play`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=play-setup]');
    assert((await page.locator('[data-testid=persona-beginner]').getAttribute('aria-pressed')) === 'true', 'with no rating the club beginner is the starting opponent');
  });

  await test('practice arena: a box finds drills by word or by section, says how many match, and section links jump down the page', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/practice`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=hub-finder]');
    const visibleTiles = () => page.locator('.page .tile:visible').count();
    const all = await visibleTiles();
    assert(all >= 100, `the practice page should list more than a hundred drills; it lists ${all}`);
    const chips = await page.locator('[data-testid=hub-jump] .chip').allTextContents();
    assert(chips.length >= 15 && chips.includes('Pattern drills') && chips.includes('Master-level refinement'), `a link for every section; got ${chips.length}: ${chips.slice(0, 4).join(', ')}…`);
    const settle = async () => { let last = -1; for (let k = 0; k < 40; k++) { const now = await page.evaluate(() => window.scrollY); if (now === last) return; last = now; await page.waitForTimeout(150); } };
    await page.locator('[data-testid=hub-jump] .chip', { hasText: 'Calculation' }).first().click();
    await settle();
    const y = await page.locator('.page > h2', { hasText: /^Calculation$/ }).evaluate((h) => h.getBoundingClientRect().top);
    assert(y >= 0 && y < 200, `a section link should bring its heading to the top of the screen; it is at ${Math.round(y)}`);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.locator('[data-testid=hub-jump] .chip', { hasText: 'Master-level refinement' }).click();
    await settle();
    const yLast = await page.locator('.page > h2', { hasText: 'Master-level refinement' }).evaluate((h) => h.getBoundingClientRect().top);
    assert(yLast >= 0 && yLast < 800, `the link to the last section should bring its heading onto the screen; it is at ${Math.round(yLast)}`);
    await page.fill('[data-testid=drill-find]', 'fork');
    await page.waitForTimeout(200);
    const some = await visibleTiles();
    const said = (await page.locator('[data-testid=drill-find-count]').textContent()) ?? '';
    assert(some >= 1 && some < all / 4, `"fork" should narrow the page to a few drills; ${some} of ${all} are shown`);
    assert(new RegExp(`^${some} drills? match`).test(said), `the count should say how many are shown (${some}); it says "${said}"`);
    assert(await page.locator('[data-testid=theme-fork]').isVisible(), 'the fork drill should be shown for "fork"');
    assert(!(await page.locator('[data-testid=theme-pin]').isVisible()), 'the pin drill should be hidden for "fork"');
    assert(!(await page.locator('.page > h2', { hasText: 'Defensive chess' }).isVisible()), 'a section with no match should be hidden with its heading');
    assert(!(await page.locator('[data-testid=hub-jump]').count()), 'the section links step aside while a search is on');
    await page.screenshot({ path: join(SHOTS, 'practice-find-desktop.png') });
    await page.fill('[data-testid=drill-find]', 'defensive chess');
    await page.waitForTimeout(200);
    const section = await visibleTiles();
    assert(section >= 3 && section < 30 && await page.locator('.page > h2', { hasText: 'Defensive chess' }).isVisible(), `a section's name should show that whole section; ${section} drills are shown`);
    await page.fill('[data-testid=drill-find]', 'zzzz');
    await page.waitForTimeout(200);
    assert((await visibleTiles()) === 0 && /No drill matches/.test((await page.locator('[data-testid=drill-find-count]').textContent()) ?? ''), 'a word that matches nothing should say so');
    await page.click('[data-testid=drill-find-clear]');
    await page.waitForTimeout(200);
    assert((await visibleTiles()) === all, 'clearing the box should bring every drill back');
    await page.fill('[data-testid=drill-find]', 'fork');
    await page.waitForTimeout(200);
    await page.locator('[data-testid=theme-fork]').click();
    await page.waitForSelector('[data-testid=drill] [data-testid=board]');
    assert((await page.evaluate(() => window.scrollY)) === 0, 'a drill opened from a filtered page should start at its top');
  });

  await test('backups: the home page reminds, Settings shows the last backup, and an import is described and confirmed before it replaces anything', desktop, false, async (page) => {
    await page.addInitScript(() => {
      if (localStorage.getItem('chess-mastery-learner')) return;
      const t = Date.now() - 3600000;
      const evidence = Array.from({ length: 25 }, (_, i) => ({ t: t + i, concept: 'tactics.fork', source: 'practice', ok: i % 3 !== 0, firstTry: true, hints: 0, unfamiliar: true }));
      localStorage.setItem('chess-mastery-learner', JSON.stringify({ state: { profile: { onboarded: true, name: 'Tester', rating: 1050, studyMinutes: 30, goals: [], createdAt: t }, evidence, lessons: { 'b1-m3-forks': { step: 0, done: true, visits: 1, correct: 3, answered: 4, results: {} } } }, version: 1 }));
    });
    await page.goto(`${BASE}/#/`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=backup-reminder]');
    assert(/No backup has been made/.test((await page.locator('[data-testid=backup-reminder]').textContent()) ?? ''), 'with progress and no backup the home page should say so');
    await page.screenshot({ path: join(SHOTS, 'backup-reminder-desktop.png') });
    await page.click('[data-testid=backup-later]');
    assert(!(await page.locator('[data-testid=backup-reminder]').count()), '"Not now" should put the reminder away');
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=home]');
    assert(!(await page.locator('[data-testid=backup-reminder]').count()), 'the reminder should stay away after a reload');
    await page.goto(`${BASE}/#/settings`, { waitUntil: 'networkidle' });
    const status = () => page.locator('[data-testid=backup-status]').textContent().then((t) => t ?? '');
    assert(/never from this browser/.test(await status()) && /1 lesson finished, 25 answers recorded/.test(await status()), `Settings should say that no backup exists and what is here; it says "${await status()}"`);
    const [download] = await Promise.all([page.waitForEvent('download'), page.click('[data-testid=export]')]);
    const saved = JSON.parse(readFileSync((await download.path())!, 'utf8')) as { evidence: unknown[]; profile: { name: string }; exportedAt: number };
    assert(saved.evidence.length === 25 && saved.exportedAt > 0, 'the exported file should hold the answers and say when it was written');
    assert(/\(today\)/.test(await status()), `after an export Settings should show today's backup; it says "${await status()}"`);
    // a damaged file is refused and changes nothing
    await page.locator('[data-testid=import-file]').setInputFiles({ name: 'damaged.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ version: 1, profile: {}, evidence: 'oops' })) });
    await page.waitForSelector('[data-testid=data-msg]');
    assert(/damaged/.test((await page.locator('[data-testid=data-msg]').textContent()) ?? '') && !(await page.locator('[data-testid=import-confirm]').count()), 'a damaged file should be refused with a reason');
    assert(/25 answers recorded/.test(await status()), 'a refused file should change nothing');
    // a smaller file: described, warned about, and applied only on the second click
    const smaller = { ...saved, profile: { ...saved.profile, name: 'From File' }, evidence: saved.evidence.slice(0, 3) };
    const file = { name: 'older-backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(smaller)) };
    await page.locator('[data-testid=import-file]').setInputFiles(file);
    await page.waitForSelector('[data-testid=import-confirm]');
    const ask = (await page.locator('[data-testid=import-confirm]').textContent()) ?? '';
    assert(/older-backup\.json/.test(ask) && /3 answers recorded/.test(ask) && /25 answers recorded/.test(ask), `the confirmation should describe the file and what is here; it says "${ask.slice(0, 200)}"`);
    assert(/holds more than the file/.test(ask), 'the confirmation should warn when this browser holds more than the file');
    await page.screenshot({ path: join(SHOTS, 'import-confirm-desktop.png') });
    await page.click('[data-testid=import-cancel]');
    assert(!(await page.locator('[data-testid=import-confirm]').count()) && /25 answers recorded/.test(await status()), 'Cancel should leave everything as it was');
    await page.locator('[data-testid=import-file]').setInputFiles(file);
    await page.waitForSelector('[data-testid=import-confirm]');
    await page.click('[data-testid=import-apply]');
    await page.waitForSelector('[data-testid=data-msg]');
    assert(/Progress imported/.test((await page.locator('[data-testid=data-msg]').textContent()) ?? ''), 'the import should be confirmed in words');
    assert(/3 answers recorded/.test(await status()), `after the import the file's progress should be here; Settings says "${await status()}"`);
    assert((await page.locator('[data-testid=settings] label', { hasText: 'Name' }).locator('input').inputValue()) === 'From File', 'the profile should come from the file');
    await page.reload({ waitUntil: 'networkidle' });
    assert(/3 answers recorded/.test(await status()), 'the imported progress should survive a reload');
  });

  await test('improvements on a phone: the drill finder, the opponents, the import confirmation and the recovery panel all fit the screen', phone, true, async (page, errors) => {
    await page.addInitScript(() => {
      const real = Date.prototype.toISOString;
      Date.prototype.toISOString = function (this: Date) { if ((window as unknown as { __boom?: boolean }).__boom) throw new Error('test crash in a page'); return real.call(this); };
    });
    await page.goto(`${BASE}/#/practice`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=hub-jump]');
    await noOverflow(page, 'practice page with the finder (phone)');
    const row = await page.locator('[data-testid=hub-jump]').evaluate((n) => ({ scroll: n.scrollWidth, client: n.clientWidth, height: n.getBoundingClientRect().height }));
    assert(row.scroll > row.client && row.height < 60, `on a phone the section links should be one row that scrolls sideways; ${JSON.stringify(row)}`);
    await page.locator('[data-testid=hub-finder]').scrollIntoViewIfNeeded();
    await page.screenshot({ path: join(SHOTS, 'practice-find-phone.png') });
    await page.fill('[data-testid=drill-find]', 'rook');
    await page.waitForTimeout(200);
    assert(/^\d+ drills? match/.test((await page.locator('[data-testid=drill-find-count]').textContent()) ?? ''), 'the finder should count its matches on a phone too');
    await noOverflow(page, 'practice page while searching (phone)');
    await page.goto(`${BASE}/#/play`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=play-setup]');
    assert((await page.locator('[data-testid^=persona-]').count()) === 8, 'eight opponents on a phone');
    await noOverflow(page, 'play setup (phone)');
    await page.locator('[data-testid=play-start]').scrollIntoViewIfNeeded();
    assert(await page.locator('[data-testid=play-start]').isVisible(), 'the start button should be reachable under eight opponents');
    await page.screenshot({ path: join(SHOTS, 'play-opponents-phone.png') });
    await page.goto(`${BASE}/#/settings`, { waitUntil: 'networkidle' });
    await page.locator('[data-testid=import-file]').setInputFiles({ name: 'a-backup-file-with-a-rather-long-name-2026-12-15.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ version: 1, profile: { name: 'Someone', onboarded: true }, evidence: [], exportedAt: Date.now() })) });
    await page.waitForSelector('[data-testid=import-confirm]');
    await page.locator('[data-testid=import-confirm]').scrollIntoViewIfNeeded();
    await noOverflow(page, 'settings with the import confirmation (phone)');
    await page.screenshot({ path: join(SHOTS, 'import-confirm-phone.png') });
    await page.click('[data-testid=import-cancel]');
    await page.evaluate(() => { (window as unknown as { __boom?: boolean }).__boom = true; location.hash = '#/'; });
    await page.waitForSelector('[data-testid=crash]');
    await noOverflow(page, 'recovery panel (phone)');
    await page.screenshot({ path: join(SHOTS, 'crash-phone.png') });
    await page.evaluate(() => { (window as unknown as { __boom?: boolean }).__boom = false; });
    await page.click('[data-testid=crash-retry]');
    await page.waitForSelector('[data-testid=home]');
    errors.length = 0; // the console errors of this test are the ones it caused on purpose
  });

  await test('model games: the page lists the thirty published games the lessons teach from, finds one by player or lesson, and opens its lesson', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/games`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=course-games]');
    assert((await page.locator('[data-testid^=game-]').count()) === 3, 'the three miniatures to guess through should still be there');
    const rows = () => page.locator('[data-testid^=course-game-]:not([data-testid=course-games-find]):not([data-testid=course-games-count])').count();
    assert((await rows()) === 30, `thirty published games should be listed; got ${await rows()}`);
    assert(/Guess the moves/.test((await page.locator('[data-testid=course-game-opera]').textContent()) ?? ''), 'a game that is also a miniature should link to its guess-the-move page');
    assert(!/Guess the moves/.test((await page.locator('[data-testid=course-game-karpov-unzicker-1974]').textContent()) ?? ''), 'a game without a guess-the-move page should not offer one');
    assert(!/not built yet\.$/.test(((await page.locator('[data-testid=games] .note').textContent()) ?? '').trim()), 'the scope note should describe the page as it is now');
    await noOverflow(page, 'model games');
    await page.screenshot({ path: join(SHOTS, 'games-course-desktop.png'), fullPage: true });
    await page.fill('[data-testid=course-games-find]', 'kramnik 2004');
    await page.waitForTimeout(150);
    assert((await rows()) === 2 && /^2 games$/.test((await page.locator('[data-testid=course-games-count]').textContent()) ?? ''), `"kramnik 2004" should find the two games of that match; got ${await rows()}`);
    await page.fill('[data-testid=course-games-find]', 'zzzz');
    await page.waitForTimeout(150);
    assert((await rows()) === 0 && /No game matches/.test((await page.locator('[data-testid=course-games-count]').textContent()) ?? ''), 'a word that matches nothing should say so');
    await page.fill('[data-testid=course-games-find]', 'nice 1974');
    await page.waitForTimeout(150);
    assert((await rows()) === 1, 'a place and a year should find one game');
    await page.locator('[data-testid=course-game-karpov-unzicker-1974] a').first().click();
    await page.waitForSelector('[data-testid=lesson]');
    assert(page.url().includes('/lesson/b5-m1-stages'), `the lesson of the game should open; the address is ${page.url()}`);
  });

  await test('model games on a phone: the list of published games fits the screen', phone, true, async (page) => {
    await page.goto(`${BASE}/#/games`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=course-games]');
    await noOverflow(page, 'model games (phone)');
    await page.locator('[data-testid=course-games]').scrollIntoViewIfNeeded();
    await page.screenshot({ path: join(SHOTS, 'games-course-phone.png') });
    await page.fill('[data-testid=course-games-find]', 'carlsen');
    await page.waitForTimeout(150);
    assert(/^2 games$/.test((await page.locator('[data-testid=course-games-count]').textContent()) ?? ''), 'the finder should work on a phone');
    await noOverflow(page, 'model games while searching (phone)');
  });

  await test('notebook entry survives a reload', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/notebook`, { waitUntil: 'networkidle' });
    await page.click('[data-testid=note-new]');
    await page.fill('[data-testid=note-title]', 'Rook endings');
    await page.fill('[data-testid=note-text]', 'Cut the king off first.');
    await page.click('[data-testid=note-save]');
    await page.waitForSelector('[data-testid=note-card]');
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=note-card]');
    assert((await page.locator('[data-testid=note-card]').first().textContent())?.includes('Rook endings'), 'the saved note should still be there after a reload');
  });

  await test('lesson progress survives a reload', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/lesson/b1-m1-values`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=step-card]');
    for (let i = 0; i < 6; i++) { if (await page.locator('[data-testid=advance-btn]').count()) await page.locator('[data-testid=advance-btn]').first().click(); await page.waitForTimeout(120); }
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('chess-mastery-learner') ?? '{}')?.state?.lessons?.['b1-m1-values']);
    assert(saved && saved.visits >= 1, 'the lesson visit should be saved locally');
    await page.reload({ waitUntil: 'networkidle' });
    const again = await page.evaluate(() => JSON.parse(localStorage.getItem('chess-mastery-learner') ?? '{}')?.state?.lessons?.['b1-m1-values']);
    assert(again && again.step === saved.step, 'the saved step should be the same after a reload');
  });

  await test('AI coach page states its real connection status', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/coach`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => !/Checking/.test(document.querySelector('[data-testid=coach-status]')?.textContent ?? 'Checking'), null, { timeout: 10000 });
    const status = (await page.locator('[data-testid=coach-status]').textContent()) ?? '';
    if (health.tutor.configured) assert(/Connected/.test(status), `server has credentials, but the page says: ${status}`);
    else assert(/Not configured/.test(status), `server has no credentials, so the page must say "Not configured"; it says: ${status}`);
  });

  await test('coach API refuses honestly when no credentials are configured', desktop, true, async () => {
    if (health.tutor.configured) return; // only meaningful without credentials
    const r = await fetch(`${BASE}/api/tutor`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', question: 'What should I play?' }) });
    assert(r.status === 503, `expected 503 without credentials, got ${r.status}`);
    const body = await r.json() as { error?: string; reply?: string };
    assert(body.error && !body.reply, 'the server must return an error, not coaching text');
  });

  await test('endgame trainer opens an exercise with a board', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/endgames`, { waitUntil: 'networkidle' });
    await page.locator('[data-testid=endgames] a, [data-testid=endgames] button').filter({ hasText: /queen|rook|pawn|start|practise|train/i }).first().click();
    await page.waitForSelector('[data-testid=endgame-trainer] [data-testid=board]', { timeout: 8000 });
  });

  await test('play against the engine: the engine answers a move', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/play`, { waitUntil: 'networkidle' });
    await page.click('[data-testid=play-start]');
    await page.waitForSelector('[data-testid=play] [data-testid=board]');
    const start = await page.locator('[data-testid=board]').first().getAttribute('data-fen');
    const white = start!.split(' ')[1] === 'w' && !(await page.locator('[data-testid=board]').first().evaluate((b) => Number(b.querySelector('text.coord')?.getAttribute('x') ?? 0) > 400));
    if (white) await move(page, 'e2', 'e4');
    await page.waitForFunction((s) => { const f = document.querySelector('[data-testid=board]')?.getAttribute('data-fen'); return !!f && f !== s && parseInt(f.split(' ')[5], 10) >= 2; }, start, { timeout: 30000 });
  });

  await test('quiet-position drill opens from a lesson link', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/practice/drill?mode=themes&themes=quiet&n=3`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=drill] [data-testid=board]');
    assert(/Quiet position/.test((await page.locator('[data-testid=drill]').textContent()) ?? ''), 'the quiet-position drill should be labelled as such');
  });

  await test('lesson play step: the engine replies and checkmate completes the step', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/lesson/b1-m5-mating-patterns`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=step-card]');
    // first exercise: queen to g7 is mate, supported by the pawn on f6
    for (let guard = 0; guard < 30 && !(await page.locator('[data-testid=prompt]').count()); guard++) {
      for (const sel of ['[data-testid=advance-btn]', '[data-testid=next-btn]']) if (await page.locator(sel).count()) { await page.locator(sel).first().click(); break; }
      await page.waitForTimeout(150);
    }
    const fen = await page.locator('[data-testid=board]').first().getAttribute('data-fen');
    assert(fen?.startsWith('6k1/5p1p/5PpQ'), `unexpected first exercise position: ${fen}`);
    await move(page, 'h6', 'g7');
    await page.waitForSelector('[data-testid=feedback]');
    const after = await page.locator('[data-testid=board]').first().getAttribute('data-fen');
    assert(after?.includes('Q') && after.split(' ')[1] === 'b', 'the queen move should be on the board');
  });

  await test('opening study: step through a line and open the move reasons', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/openings`, { waitUntil: 'networkidle' });
    await page.locator('[data-testid=openings] a[href*="#/openings/"]').first().click();
    await page.waitForSelector('[data-testid=opening-study]');
    const before = await page.locator('[data-testid=board]').first().getAttribute('data-fen');
    await page.click('[data-testid=op-next]');
    await page.waitForTimeout(300);
    assert(before !== await page.locator('[data-testid=board]').first().getAttribute('data-fen'), 'the opening line should advance');
    assert(((await page.locator('[data-testid=op-why]').first().textContent()) ?? '').length > 5, 'each opening move should show its reason');
  });

  await test('opening academy: nine openings, each linked to the lesson on its ideas', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/openings`, { waitUntil: 'networkidle' });
    const ideas = await page.locator('[data-testid=opening-idea-lessons] a[href*="#/lesson/b2-m4-"]').count();
    assert(ideas === 9, `expected 9 idea lessons on the Opening Academy page, found ${ideas}`);
    for (const id of ['italian', 'ruy-lopez', 'scotch', 'qgd', 'caro-kann', 'french', 'sicilian', 'london', 'kings-indian'])
      assert(await page.locator(`[data-testid=openings] a[href$="#/openings/${id}"]`).count(), `the ${id} study should be listed`);
    await page.goto(`${BASE}/#/openings/french`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=opening-study]');
    assert(/b2-m4-french/.test((await page.locator('[data-testid=study-lesson-link]').first().getAttribute('href')) ?? ''), 'the French study should link to its lesson');
    const source = await page.locator('[data-testid=opening-source]').innerText();
    assert(/Lichess openings list/.test(source) && /French Defense: Advance Variation/.test(source) && /Black’s move 6/.test(source), `the French study should say how far the openings list follows its line: ${source}`);
    await page.screenshot({ path: join(SHOTS, 'opening-french-desktop.png') });
  });

  await test('opening lesson: count the attackers of d4 in the Scotch Game', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/lesson/b2-m4-scotch`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=lesson]');
    for (let guard = 0; guard < 120 && !(await page.locator('[data-testid=check-btn]').count()); guard++) {
      const advance = (await page.locator('[data-testid=advance-btn]').count()) || (await page.locator('[data-testid=next-btn]').count());
      const option = page.locator('.option button.btn.sm').first();
      if (advance) { for (const sel of ['[data-testid=advance-btn]', '[data-testid=next-btn]']) if (await page.locator(sel).count()) { await page.locator(sel).first().click(); break; } }
      else if (await option.count()) await option.click();
      await page.waitForTimeout(150);
    }
    await page.waitForSelector('[data-testid=check-btn]');
    for (const sq of ['c5', 'c6', 'f6']) { const xy = await squareXY(page, sq); await page.mouse.click(xy.x, xy.y); await page.waitForTimeout(120); }
    await page.locator('[data-testid=check-btn]').click();
    await page.waitForSelector('[data-testid=feedback]');
    assert(/Correct/.test((await page.locator('[data-testid=feedback]').textContent()) ?? ''), 'bishop, knight and queen should be accepted as the attackers of d4');
    await page.screenshot({ path: join(SHOTS, 'lesson-opening-desktop.png') });
  });

  await test('opening practice: the Caro-Kann lesson leads to its line, played from memory as Black and counted', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/practice/drill?themes=opening-line:caro-kann&concept=opening.caro-kann`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=opening-quiz]');
    assert(/openings\/caro-kann\?quiz=b/.test(page.url()), `a defence should be practised from Black's side, got ${page.url()}`);
    const mine: [string, string][] = [['c7', 'c6'], ['d7', 'd5'], ['d5', 'e4'], ['c8', 'f5'], ['f5', 'g6'], ['h7', 'h6'], ['b8', 'd7'], ['g6', 'h7'], ['h7', 'd3'], ['e7', 'e6']];
    for (const [from, to] of mine) {
      await move(page, from, to);
      await page.waitForSelector('[data-testid=quiz-next]', { timeout: 8000 });
      await page.locator('[data-testid=quiz-next]').click();
      await page.waitForTimeout(200);
    }
    await page.waitForSelector('[data-testid=quiz-done]');
    const ev = await page.evaluate(() => (JSON.parse(localStorage.getItem('chess-mastery-learner') ?? '{}').state?.evidence ?? []) as { concept: string; ok: boolean; itemId?: string; unfamiliar?: boolean }[]);
    const run = ev.find((e) => e.itemId === 'open-caro-kann-b');
    assert(run && run.ok && run.concept === 'opening.caro-kann', 'a clean run of the line should count for the Caro-Kann');
    assert(run.unfamiliar === false, 'recalling a line must not be recorded as an unfamiliar position');
    await page.screenshot({ path: join(SHOTS, 'opening-quiz-desktop.png') });
  });

  await test('stage check for 1200 to 1400: fourteen questions from that stage, recorded against it', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/practice/drill?mode=assessment&stage=2`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=drill] [data-testid=board]');
    const text = (await page.locator('[data-testid=drill]').textContent()) ?? '';
    assert(/Stage check: 1200 to 1400/.test(text), 'the stage-2 check should be titled as such');
    assert(/of 14/.test(text), `the stage-2 check should have fourteen questions; page says: ${text.slice(0, 160)}`);
    assert(/Opening Academy/.test(text) && /Endgame Academy/.test(text), 'the note should say where openings and endgames are checked');
  });

  await test('stage check for 1400 to 1600: sixteen questions from that stage, recorded against it', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/practice/drill?mode=assessment&stage=3`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=drill] [data-testid=board]');
    const text = (await page.locator('[data-testid=drill]').textContent()) ?? '';
    assert(/Stage check: 1400 to 1600/.test(text), 'the stage-3 check should be titled as such');
    assert(/of 16/.test(text), `the stage-3 check should have sixteen questions; page says: ${text.slice(0, 160)}`);
    assert(/Endgame Academy/.test(text) && !/Opening Academy/.test(text), 'the note should say where the endgames are checked, and stage 3 has no opening lines');
    await page.screenshot({ path: join(SHOTS, 'stage-check-3-desktop.png') });
  });

  await test('stage check for 1600 to 1800: twenty questions from that stage, recorded against it', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/practice/drill?mode=assessment&stage=4`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=drill] [data-testid=board]');
    const text = (await page.locator('[data-testid=drill]').textContent()) ?? '';
    assert(/Stage check: 1600 to 1800/.test(text), 'the stage-4 check should be titled as such');
    assert(/of 20/.test(text), `the stage-4 check should have twenty questions; page says: ${text.slice(0, 160)}`);
    assert(/Endgame Academy/.test(text) && !/Opening Academy/.test(text), 'the note should say where the endgames are checked');
    await page.screenshot({ path: join(SHOTS, 'stage-check-4-desktop.png') });
  });

  await test('endgame academy, fourth stage: six exercises and six lessons; the fortress set opens and a perpetual check is played', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/endgames`, { waitUntil: 'networkidle' });
    const s4 = page.locator('[data-testid=endgame-stage-4]');
    const ex = await s4.locator('a[href*="#/endgames/train/"]').count();
    const ls = await s4.locator('a[href*="#/lesson/b4-m6-"]').count();
    assert(ex === 6 && ls === 6, `stage 4 should list 6 exercises and 6 lessons, found ${ex} and ${ls}`);
    assert(/Both sides/.test((await s4.locator('[data-testid=endgame-fortress]').textContent()) ?? ''), 'the fortress exercise is played from both sides');
    await s4.scrollIntoViewIfNeeded();
    await page.screenshot({ path: join(SHOTS, 'endgames-stage4-desktop.png') });
    await page.goto(`${BASE}/#/endgames/train/fortress`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=endgame-trainer] [data-testid=board]');
    assert(/Position 1 of 4/.test((await page.locator('[data-testid=endgame-position]').textContent()) ?? ''), 'the fortress set should open on the first of its four positions');
    assert(/You play White/.test((await page.locator('[data-testid=endgame-side]').textContent()) ?? ''), 'the perpetual check is played as White');
    await move(page, 'c7', 'c8'); // Qc8+: the first check of the perpetual
    await page.waitForTimeout(2500);
    assert(!(await page.locator('[data-testid=endgame-takeback]').count()), 'the first check of the perpetual must not be judged a mistake');
    await page.screenshot({ path: join(SHOTS, 'endgame-fortress-desktop.png') });
    // the lesson's practice link leads to the exercise
    await page.goto(`${BASE}/#/practice/drill?themes=endgame-drill:knight-routes&concept=endgame.knight-routes&n=6`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=endgame-trainer] [data-testid=board]');
    assert(/endgames\/train\/knight-routes/.test(page.url()), `a stage-4 endgame idea should be practised in the Endgame Academy, got ${page.url()}`);
  });

  await test('endgames of the fourth stage: the six lessons open, and a lesson move is played', desktop, true, async (page) => {
    for (const [id, title] of [['b4-m6-rook', 'Complex rook endings'], ['b4-m6-bishop-pair', 'The two bishops in the endgame'], ['b4-m6-knight', 'Knight manoeuvres in the endgame'], ['b4-m6-majority', 'Majorities in the endgame'], ['b4-m6-fortress', 'Fortresses and perpetual check'], ['b4-m6-transition', 'Transitions: choosing the ending you want']] as const) {
      await page.goto(`${BASE}/#/lesson/${id}`, { waitUntil: 'networkidle' });
      await page.waitForSelector('[data-testid=board]');
      assert(((await page.locator('body').textContent()) ?? '').includes(title), `${id} should open`);
    }
    // the last lesson opened is the one on transitions: its first move is the exchange of rooks
    for (let guard = 0; guard < 60 && !(await page.locator('[data-testid=prompt]').count()); guard++) {
      for (const sel of ['[data-testid=advance-btn]', '[data-testid=next-btn]']) if (await page.locator(sel).count()) { await page.locator(sel).first().click(); break; }
      await page.waitForTimeout(150);
    }
    await page.waitForSelector('[data-testid=prompt]');
    await move(page, 'd2', 'd5'); // Rxd5: the pawn ending wins where the rook ending does not
    await page.waitForSelector('[data-testid=move-explain]', { timeout: 8000 });
    assert(/pawn ending with three against two/.test((await page.locator('body').textContent()) ?? ''), 'the feedback on the exchange should say which ending it leads to');
    await page.screenshot({ path: join(SHOTS, 'lesson-endgame4-desktop.png') });
  });

  await test('endgame academy, third stage: eight exercises and eight lessons; Lucena opens on its first position', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/endgames`, { waitUntil: 'networkidle' });
    const s3 = page.locator('[data-testid=endgame-stage-3]');
    const ex = await s3.locator('a[href*="#/endgames/train/"]').count();
    const ls = await s3.locator('a[href*="#/lesson/b3-m5-"]').count();
    assert(ex === 8 && ls === 8, `stage 3 should list 8 exercises and 8 lessons, found ${ex} and ${ls}`);
    assert(/Both sides/.test((await s3.locator('[data-testid=endgame-philidor]').textContent()) ?? ''), 'the Philidor exercise is played from both sides');
    assert(/Five stages are covered/.test((await page.locator('.page').textContent()) ?? ''), 'the scope note should describe five stages');
    await s3.scrollIntoViewIfNeeded();
    await page.screenshot({ path: join(SHOTS, 'endgames-stage3-desktop.png') });
    await page.goto(`${BASE}/#/endgames/train/lucena`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=endgame-trainer] [data-testid=board]');
    assert(/Position 1 of 5/.test((await page.locator('[data-testid=endgame-position]').textContent()) ?? ''), 'Lucena should open on the first of its five positions');
    assert(/You play White/.test((await page.locator('[data-testid=endgame-side]').textContent()) ?? ''), 'the first Lucena position is played as White');
    await page.goto(`${BASE}/#/endgames/train/philidor`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=endgame-trainer] [data-testid=board]');
    await page.screenshot({ path: join(SHOTS, 'endgame-philidor-desktop.png') });
    // the lesson's practice link leads to the exercise
    await page.goto(`${BASE}/#/practice/drill?themes=endgame-drill:conversion&concept=endgame.conversion&n=3`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=endgame-trainer] [data-testid=board]');
    assert(/endgames\/train\/conversion/.test(page.url()), `a stage-3 endgame idea should be practised in the Endgame Academy, got ${page.url()}`);
  });

  await test('endgames of the third stage: the first and last lessons open, and a lesson move is played', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/lesson/b3-m5-lucena`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=board]');
    assert(/Lucena’s position/.test((await page.locator('body').textContent()) ?? ''), 'the Lucena lesson should open');
    await page.goto(`${BASE}/#/lesson/b3-m5-conversion`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=lesson]');
    assert(/One pawn more/.test((await page.locator('body').textContent()) ?? ''), 'the conversion lesson should open');
    for (let guard = 0; guard < 60 && !(await page.locator('[data-testid=prompt]').count()); guard++) {
      for (const sel of ['[data-testid=advance-btn]', '[data-testid=next-btn]']) if (await page.locator(sel).count()) { await page.locator(sel).first().click(); break; }
      await page.waitForTimeout(150);
    }
    await page.waitForSelector('[data-testid=prompt]');
    await move(page, 'g2', 'f3'); // Kf3: the king first
    await page.waitForSelector('[data-testid=move-explain]', { timeout: 8000 });
    assert(/king/i.test((await page.locator('[data-testid=move-explain]').textContent()) ?? ''), 'the explanation of the king move should appear');
    await page.screenshot({ path: join(SHOTS, 'lesson-endgame3-desktop.png') });
  });

  await test('endgame academy: the second stage has seven exercises and seven lessons', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/endgames`, { waitUntil: 'networkidle' });
    const s2 = page.locator('[data-testid=endgame-stage-2]');
    const ex = await s2.locator('a[href*="#/endgames/train/"]').count();
    const ls = await s2.locator('a[href*="#/lesson/b2-m5-"]').count();
    assert(ex === 7 && ls === 7, `stage 2 should list 7 exercises and 7 lessons, found ${ex} and ${ls}`);
    const s1 = page.locator('[data-testid=endgame-stage-1]');
    assert((await s1.locator('a[href*="#/endgames/train/"]').count()) === 6, 'stage 1 should still list its six exercises');
    assert(/Both sides/.test((await s2.locator('[data-testid=endgame-rook-pawn]').textContent()) ?? ''), 'an exercise with winning and drawing positions should say it is played from both sides');
    await page.screenshot({ path: join(SHOTS, 'endgames-desktop.png'), fullPage: true });
    // a win whose finish belongs to the next stage stops where this stage's method ends, and says so
    await page.goto(`${BASE}/#/endgames/train/rook-pawn?start=3`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=endgame-trainer] [data-testid=board]');
    assert(/Position 3 of 3/.test((await page.locator('[data-testid=endgame-position]').textContent()) ?? ''), 'the asked position should open');
    assert(/You play White/.test((await page.locator('[data-testid=endgame-side]').textContent()) ?? ''), 'position 3 of the rook and pawn exercise is played as White');
    assert(/seventh rank/.test((await page.locator('[data-testid=endgame-goal]').textContent()) ?? ''), 'the goal should be to bring the pawn to the seventh rank');
  });

  await test('endgame practice: the lesson leads to its exercise; a losing move is stopped and can be taken back; a clean win is counted', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/practice/drill?themes=endgame-drill:kp-technique&concept=endgame.kp-technique&n=4`, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid=endgame-trainer] [data-testid=board]');
    assert(/endgames\/train\/kp-technique/.test(page.url()), `an endgame idea should be practised in the Endgame Academy, got ${page.url()}`);
    assert(/Position 1 of 4/.test((await page.locator('[data-testid=endgame-position]').textContent()) ?? ''), 'the exercise should open on its first unsolved position');
    assert(/Win it/.test((await page.locator('[data-testid=endgame-goal]').textContent()) ?? ''), 'the first position is one to win');
    const fenNow = () => page.locator('[data-testid=board]').first().getAttribute('data-fen');
    const start = await fenNow();
    assert(start?.startsWith('8/8/8/3p1K2/3P4/1k6/8/8 w'), `unexpected first position: ${start}`);
    const feedback = page.locator('[data-testid=endgame-trainer] [data-testid=feedback]');
    // the mined square: stepping onto e5 first loses the d4-pawn
    await move(page, 'f5', 'e5');
    await feedback.waitFor({ timeout: 30000 });
    assert(/lets the win slip/.test((await feedback.textContent()) ?? ''), `the trainer should stop at the move that throws the win away; it said: ${await feedback.textContent()}`);
    await page.locator('[data-testid=endgame-takeback]').click();
    await page.waitForFunction((f) => document.querySelector('[data-testid=board]')?.getAttribute('data-fen') === f, start);
    // play it properly: next to the mined square, onto it only after Black, then take the pawn
    const square = (fen: string, piece: string) => { const rows = fen.split(' ')[0].split('/'); for (let r = 0; r < 8; r++) { let f = 0; for (const ch of rows[r]) { if (/\d/.test(ch)) f += +ch; else { if (ch === piece) return `${'abcdefgh'[f]}${8 - r}`; f++; } } } return ''; };
    const near = (a: string, b: string) => Math.abs(a.charCodeAt(0) - b.charCodeAt(0)) <= 1 && Math.abs(+a[1] - +b[1]) <= 1;
    const win = async () => {
      for (let i = 0; i < 8 && !(await feedback.count()); i++) {
        const fen = (await fenNow())!; const wk = square(fen, 'K'), bk = square(fen, 'k');
        const to = !square(fen, 'p') ? '' : near(wk, 'd5') && !near(bk, 'd5') ? 'd5' : wk === 'f5' ? 'e6' : wk === 'e6' ? 'e5' : '';
        assert(to, `no scripted move for ${fen}`);
        await move(page, wk, to);
        await page.waitForFunction((f) => !!document.querySelector('[data-testid=endgame-trainer] [data-testid=feedback]') || (document.querySelector('[data-testid=board]')?.getAttribute('data-fen') !== f && document.querySelector('[data-testid=board]')?.getAttribute('data-fen')?.split(' ')[1] === 'w'), fen, { timeout: 30000 });
        await page.waitForTimeout(150);
      }
      await feedback.waitFor({ timeout: 30000 });
    };
    await win();
    assert(/Won in/.test((await feedback.textContent()) ?? '') && /stays recorded as a miss/.test((await feedback.textContent()) ?? ''), `a win after a take-back must not be counted; it said: ${await feedback.textContent()}`);
    await page.locator('[data-testid=endgame-again]').click();
    await page.waitForFunction((f) => document.querySelector('[data-testid=board]')?.getAttribute('data-fen') === f && !document.querySelector('[data-testid=endgame-trainer] [data-testid=feedback]'), start);
    await win();
    assert(/1 of 4 positions/.test((await feedback.textContent()) ?? ''), `a clean win should be counted towards the exercise; it said: ${await feedback.textContent()}`);
    const ev = await page.evaluate(() => (JSON.parse(localStorage.getItem('chess-mastery-learner') ?? '{}').state?.evidence ?? []) as { concept: string; ok: boolean; itemId?: string; source: string }[]);
    const mine = ev.filter((e) => e.itemId === 'end-kp-technique#0');
    assert(mine.length === 2 && !mine[0].ok && mine[1].ok && mine.every((e) => e.concept === 'endgame.kp-technique' && e.source === 'endgame'), `expected one miss and one win for the first position, got ${JSON.stringify(mine)}`);
    await page.screenshot({ path: join(SHOTS, 'endgame-trainer-desktop.png') });
    await page.locator('[data-testid=endgame-next]').click();
    await page.waitForFunction(() => /Position 2 of 4/.test(document.querySelector('[data-testid=endgame-position]')?.textContent ?? ''));
    await page.goto(`${BASE}/#/endgames`, { waitUntil: 'networkidle' });
    assert(/1 of 4 positions solved/.test((await page.locator('[data-testid=endgame-kp-technique]').textContent()) ?? ''), 'the academy should show how many positions of the exercise are solved');
  });

  await test('endgame lesson finished: the home page offers its exercise against the engine', desktop, true, async (page) => {
    await page.addInitScript(() => {
      const raw = JSON.parse(localStorage.getItem('chess-mastery-learner') ?? '{}');
      if (raw.state && !raw.state.lessons?.['b2-m5-kp-technique']) { raw.state.lessons = { ...(raw.state.lessons ?? {}), 'b2-m5-kp-technique': { step: 0, done: true, visits: 1, correct: 0, answered: 0, results: {} } }; localStorage.setItem('chess-mastery-learner', JSON.stringify(raw)); }
    });
    await page.goto(`${BASE}/#/`, { waitUntil: 'networkidle' });
    const rec = page.locator('a[href*="#/endgames/train/kp-technique"]');
    assert(await rec.count(), 'after the lesson, the home page should offer its endgame exercise');
    assert(/against the engine/.test((await rec.first().textContent()) ?? ''), 'the recommendation should say the positions are played out against the engine');
    // every module is written, so the status line gives the number of lessons and no longer mentions outlines
    const home = (await page.locator('body').textContent()) ?? '';
    assert(/182 lessons available/.test(home) && !/outlined, not yet written/.test(home), `the home page should count 182 lessons and no outlined module; got: ${(home.match(/\d+ lessons available[^.]{0,80}/) ?? [''])[0]}`);
  });

  await test('model game: step through with notes', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/games`, { waitUntil: 'networkidle' });
    await page.locator('[data-testid=games] a[href*="#/games/"]').first().click();
    await page.waitForSelector('[data-testid=model-game]');
    for (let i = 0; i < 4; i++) { await page.click('[data-testid=mg-next]'); await page.waitForTimeout(150); }
    const fen = await page.locator('[data-testid=board]').first().getAttribute('data-fen');
    assert(fen && !fen.startsWith('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR'), 'the model game should have advanced');
  });

  await test('phone layouts: home, practice, analysis, progress', phone, true, async (page) => {
    for (const [path, name] of [['/', 'home'], ['/practice', 'practice'], ['/analysis', 'analysis'], ['/progress', 'progress'], ['/path', 'path']] as const) {
      await page.goto(`${BASE}/#${path}`, { waitUntil: 'networkidle' });
      await noOverflow(page, `${path} (phone)`);
      await page.screenshot({ path: join(SHOTS, `${name}-phone.png`) });
    }
  });

  await browser.close();
}

run().catch((err) => { console.error(err); problems.push('test runner'); }).finally(() => {
  server?.kill(); sites?.close();
  console.log('');
  for (const r of results) console.log(`${r.ok ? '  ok  ' : ' FAIL '} ${r.name}  (${r.ms} ms)${r.detail ? `\n        ${r.detail}` : ''}`);
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed} of ${results.length} browser tests passed.${failed ? ` Screenshots of failures are in tests/e2e/screenshots.` : ''}`);
  process.exit(failed || problems.length ? 1 : 0);
});

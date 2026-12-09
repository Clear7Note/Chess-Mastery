/**
 * Browser tests for the critical flows. Runs against the production build served by the app's own
 * server, so it exercises the same code a learner would get.
 *
 *   npm run build && npm run test:e2e
 *
 * Needs a Chromium-family browser. Set CHROME_PATH if it is not found automatically.
 */
import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, type Page } from 'playwright-core';

const root = join(import.meta.dirname, '..', '..');
const PORT = process.env.E2E_PORT || '8799';
const BASE = `http://127.0.0.1:${PORT}`;
const SHOTS = join(root, 'tests', 'e2e', 'screenshots');
const chromePath = process.env.CHROME_PATH || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'].find((p) => existsSync(p));

if (!existsSync(join(root, 'dist', 'index.html'))) { console.error('No build found. Run `npm run build` first.'); process.exit(2); }
if (!chromePath) { console.error('No Chrome or Chromium found. Set CHROME_PATH to the browser executable.'); process.exit(2); }
mkdirSync(SHOTS, { recursive: true });

let server: ChildProcess | null = null;
async function startServer() {
  server = spawn(process.execPath, ['--import', 'tsx', 'server/index.ts'], { cwd: root, env: { ...process.env, PORT, NODE_ENV: 'production' }, stdio: ['ignore', 'pipe', 'pipe'] });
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

  async function test(name: string, viewport: { width: number; height: number }, seeded: boolean, fn: (page: Page) => Promise<void>) {
    if (process.env.E2E_ONLY && !name.includes(process.env.E2E_ONLY)) return; // E2E_ONLY="practice" runs the tests whose name contains that text
    const ctx = await browser.newContext({ viewport });
    const page = await ctx.newPage();
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(`page error: ${e.message.slice(0, 300)}`));
    page.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errors.push(`console: ${m.text().slice(0, 300)}`); });
    if (seeded) await seedProfile(page);
    const t0 = Date.now();
    try {
      await fn(page);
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

  await test('learning path: the second band is marked partly written and its first module opens as ten lessons', desktop, true, async (page) => {
    await page.goto(`${BASE}/#/path`, { waitUntil: 'networkidle' });
    const band = page.locator('[data-testid=band-2]');
    assert(/Partly written/i.test((await band.textContent()) ?? ''), 'band 2 should say it is partly written');
    await band.locator('button').first().click();
    await page.waitForSelector('[data-testid=partial-note]');
    const n = await band.locator('a[href*="#/lesson/b2-m1-"]').count();
    assert(n === 10, `expected 10 lesson links in the first module of band 2, found ${n}`);
    const m2 = await band.locator('a[href*="#/lesson/b2-m2-"]').count();
    assert(m2 === 8, `expected 8 lesson links in the second module of band 2, found ${m2}`);
    const m3 = await band.locator('a[href*="#/lesson/b2-m3-"]').count();
    assert(m3 === 6, `expected 6 lesson links in the third module of band 2, found ${m3}`);
    const m4 = await band.locator('a[href*="#/lesson/b2-m4-"]').count();
    assert(m4 === 9, `expected 9 lesson links in the fourth module of band 2, found ${m4}`);
    const outlineLinks = await page.locator('[data-testid=module-b2-m5] a').count();
    assert(outlineLinks === 0, 'an outlined module must not link to lessons');
    assert(/Planned/.test((await page.locator('[data-testid=module-b2-m5]').textContent()) ?? ''), 'outlined chapters should be marked as planned');
    assert(!(await band.locator('[data-testid=stage-check]').count()), 'a partly written band must not offer a stage check');
    await page.screenshot({ path: join(SHOTS, 'path-band2-desktop.png') });
    await page.goto(`${BASE}/#/lessons`, { waitUntil: 'networkidle' });
    const tiles = await page.locator('[data-testid=lessons-band-2] a[href*="#/lesson/b2-m1-"]').count();
    assert(tiles === 10, `expected 10 band-2 lesson tiles on the lessons page, found ${tiles}`);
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
  server?.kill();
  console.log('');
  for (const r of results) console.log(`${r.ok ? '  ok  ' : ' FAIL '} ${r.name}  (${r.ms} ms)${r.detail ? `\n        ${r.detail}` : ''}`);
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed} of ${results.length} browser tests passed.${failed ? ` Screenshots of failures are in tests/e2e/screenshots.` : ''}`);
  process.exit(failed || problems.length ? 1 : 0);
});

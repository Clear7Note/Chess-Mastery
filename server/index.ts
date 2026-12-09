/**
 * Chess Mastery API server.
 *  - serves the built app from /dist in production
 *  - /api/health          : what is configured (never exposes secrets)
 *  - /api/tutor           : AI coach (Claude API, key stays here)
 *  - /api/tutor/grade     : assessment of a written explanation
 *  - /api/games/import    : a player's recent public games from Lichess or Chess.com
 */
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
// Load .env before anything reads process.env (Node 20.12+). The file is optional and never committed.
const envFile = join(root, '.env');
if (existsSync(envFile)) { try { process.loadEnvFile(envFile); } catch { /* ignore a malformed file; health reports "not configured" */ } }

await import('./net'); // first, so that it keeps the network function before the engine package can replace it
const { GradeRequest, TutorError, TutorRequest, runGrade, runTutor, tutorStatus, verifyTutor } = await import('./tutor');
const { engineFailure, serverEngine } = await import('./engine');
const { ImportError, importGames } = await import('./gameImport');

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '64kb' }));

// --- a small in-memory rate limiter: the coach costs money per call --------------------------------
const WINDOW_MS = 5 * 60_000;
const LIMIT = parseInt(process.env.CHESS_TUTOR_RATE_LIMIT || '30', 10);
const hits = new Map<string, number[]>();
function rateLimit(req: Request, res: Response, next: NextFunction) {
  const key = req.ip ?? 'local';
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (list.length >= LIMIT) {
    res.status(429).json({ error: `Coach limit reached (${LIMIT} questions per 5 minutes). Try again shortly.` });
    return;
  }
  list.push(now); hits.set(key, list);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < WINDOW_MS)) hits.delete(k);
  next();
}

app.get('/api/health', async (req, res) => {
  let engine = false;
  try { await serverEngine(); engine = true; } catch { engine = false; }
  const body: Record<string, unknown> = { ok: true, tutor: tutorStatus(), engine, engineError: engine ? undefined : engineFailure() };
  if (req.query.verify === '1') body.verify = await verifyTutor();
  res.json(body);
});

function fail(res: Response, err: unknown) {
  if (err instanceof TutorError) { res.status(err.status).json({ error: err.message }); return; }
  console.error('[api] unexpected error', err);
  res.status(500).json({ error: 'Unexpected server error.' });
}

app.post('/api/tutor', rateLimit, async (req, res) => {
  const parsed = TutorRequest.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Invalid request.', details: parsed.error.issues.slice(0, 5).map((i) => `${i.path.join('.')}: ${i.message}`) }); return; }
  try { res.json(await runTutor(parsed.data)); } catch (err) { fail(res, err); }
});

app.post('/api/tutor/grade', rateLimit, async (req, res) => {
  const parsed = GradeRequest.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: 'Invalid request.' }); return; }
  try { res.json(await runGrade(parsed.data)); } catch (err) { fail(res, err); }
});

// --- games by username: each call goes out to another site, so it is limited too ---------------------
const importHits = new Map<string, number[]>();
app.get('/api/games/import', async (req, res) => {
  const key = req.ip ?? 'local', now = Date.now();
  const list = (importHits.get(key) ?? []).filter((t) => now - t < 60_000);
  if (list.length >= 12) { res.status(429).json({ error: 'Too many imports in a minute. Wait a moment and try again.', code: 'rate-limited' }); return; }
  list.push(now); importHits.set(key, list);
  try {
    res.json(await importGames({ site: String(req.query.site ?? ''), user: String(req.query.user ?? ''), max: Number(req.query.max) }));
  } catch (err) {
    if (err instanceof ImportError) { res.status(err.status).json({ error: err.message, code: err.code }); return; }
    console.error('[api] import failed', err);
    res.status(500).json({ error: 'The import failed unexpectedly.', code: 'upstream' });
  }
});

app.use('/api', (_req, res) => { res.status(404).json({ error: 'Unknown API route.' }); });

const dist = join(root, 'dist');
if (existsSync(join(dist, 'index.html'))) {
  app.use(express.static(dist, { maxAge: '1h', setHeaders: (res, p) => { if (p.endsWith('.wasm')) res.setHeader('Content-Type', 'application/wasm'); } }));
  app.get(/^(?!\/api).*/, (_req, res) => { res.sendFile(join(dist, 'index.html')); });
}

const port = parseInt(process.env.PORT || '8787', 10);
const host = process.env.HOST || '127.0.0.1';
app.listen(port, host, () => {
  const t = tutorStatus();
  console.log(`[chess-mastery] API on http://${host}:${port}`);
  console.log(t.configured ? `[chess-mastery] AI coach: configured (${t.model}, credentials from ${t.source})` : `[chess-mastery] AI coach: not configured. ${t.reason}`);
  if (existsSync(join(dist, 'index.html'))) console.log(`[chess-mastery] Serving the built app. Open http://${host}:${port}`);
});

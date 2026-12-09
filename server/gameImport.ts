/**
 * Import a player's recent public games from Lichess or Chess.com.
 *
 * The browser asks this server, and this server asks the site: no key is needed (both APIs are public), the username
 * goes only to the site the learner chose, and the browser never depends on the sites' cross-origin rules.
 *
 *   Lichess    GET https://lichess.org/api/games/user/{username}?max=N…      (PGN text, newest first)
 *   Chess.com  GET https://api.chess.com/pub/player/{username}/games/archives  (list of monthly archive URLs)
 *              GET https://api.chess.com/pub/player/{username}/games/YYYY/MM   ({ games: [{ pgn, rules, url, … }] })
 *
 * Only standard chess from the normal starting position is kept. The network function is passed in, so the whole
 * module is tested without touching either site.
 */
import { Chess } from 'chess.js';
import { realFetch } from './net';

export type ImportSite = 'lichess' | 'chesscom';
export interface ImportedGame {
  /** stable id: the game's address on its site */
  url: string; site: ImportSite;
  white: string; black: string; whiteElo?: number; blackElo?: number;
  result: string; date: string; speed: string; opening?: string;
  /** which side the requested player had */
  you: 'w' | 'b' | null;
  moves: number;
  /** headers and moves only: clock times, evaluations and comments are removed */
  pgn: string;
}
export type ImportCode = 'bad-request' | 'not-found' | 'rate-limited' | 'unreachable' | 'upstream';
export class ImportError extends Error {
  constructor(public status: number, public code: ImportCode, message: string) { super(message); }
}

export const SITE_NAME: Record<ImportSite, string> = { lichess: 'Lichess', chesscom: 'Chess.com' };
const USERNAME: Record<ImportSite, RegExp> = { lichess: /^[A-Za-z0-9][A-Za-z0-9_-]{1,29}$/, chesscom: /^[A-Za-z0-9][A-Za-z0-9_-]{2,24}$/ };
export const MAX_GAMES = 50;
/** how many monthly archives to read at most when looking for a Chess.com player's latest games */
const MAX_ARCHIVES = 4;
const TIMEOUT_MS = 20_000;

/** where the two APIs live; the overrides exist so that tests can point the server at a local stand-in */
const base = (site: ImportSite) => (site === 'lichess'
  ? (process.env.CHESS_IMPORT_LICHESS_URL || 'https://lichess.org')
  : (process.env.CHESS_IMPORT_CHESSCOM_URL || 'https://api.chess.com')).replace(/\/+$/, '');
/** Chess.com asks clients to identify themselves. A generic name by default; set CHESS_IMPORT_USER_AGENT to add your own contact. */
const userAgent = () => process.env.CHESS_IMPORT_USER_AGENT || 'chess-mastery-study-app/0.1 (self-hosted)';

export type Fetcher = (url: string, init: { headers: Record<string, string>; signal?: AbortSignal }) => Promise<{ ok: boolean; status: number; text(): Promise<string> }>;

export function checkUsername(site: ImportSite, user: string): string {
  const u = user.trim();
  if (!USERNAME[site].test(u)) throw new ImportError(400, 'bad-request', `“${u.slice(0, 40)}” does not look like a ${SITE_NAME[site]} username. Use the name from your profile address, with letters, digits, _ or - only.`);
  return u;
}

async function get(f: Fetcher, site: ImportSite, url: string, accept: string): Promise<string> {
  let res: Awaited<ReturnType<Fetcher>>;
  try {
    res = await f(url, { headers: { Accept: accept, 'User-Agent': userAgent() }, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (err) {
    const why = err instanceof Error && err.name === 'TimeoutError' ? 'it did not answer in time' : 'the connection failed';
    throw new ImportError(502, 'unreachable', `${SITE_NAME[site]} could not be reached from this computer (${why}). Check the internet connection, or paste the game as PGN instead.`);
  }
  if (res.status === 404) throw new ImportError(404, 'not-found', `${SITE_NAME[site]} has no player with that name.`);
  if (res.status === 429) throw new ImportError(429, 'rate-limited', `${SITE_NAME[site]} is asking us to slow down. Wait a minute and try again.`);
  if (!res.ok) throw new ImportError(502, 'upstream', `${SITE_NAME[site]} answered with an error (${res.status}). Try again later, or paste the game as PGN instead.`);
  return res.text();
}

/** split a file of several games into single games */
export function splitPgn(text: string): string[] {
  const out: string[] = [];
  let cur: string[] = [], inMoves = false;
  for (const line of text.replace(/\r/g, '').split('\n')) {
    const isTag = /^\[\w+\s+"/.test(line);
    if (isTag && inMoves) { out.push(cur.join('\n').trim()); cur = []; inMoves = false; }
    if (!isTag && line.trim()) inMoves = true;
    cur.push(line);
  }
  if (cur.join('').trim()) out.push(cur.join('\n').trim());
  return out.filter((g) => g.length > 0);
}

const tag = (pgn: string, name: string) => new RegExp(`^\\[${name}\\s+"([^"]*)"\\]`, 'm').exec(pgn)?.[1]?.trim() ?? '';

/** bullet, blitz, rapid… from a PGN TimeControl such as "300+3", "600", "1/86400" or "-" */
export function speedOf(timeControl: string): string {
  if (!timeControl || timeControl === '-' || timeControl.includes('/')) return 'correspondence';
  const [b, inc] = timeControl.split('+').map((x) => parseInt(x, 10));
  if (!Number.isFinite(b)) return 'unknown';
  const est = b + 40 * (Number.isFinite(inc) ? inc : 0);
  return est < 30 ? 'ultrabullet' : est < 180 ? 'bullet' : est < 480 ? 'blitz' : est < 1500 ? 'rapid' : 'classical';
}

/** One game as the app keeps it, or null when it is not a standard game the app can replay. */
export function toGame(rawPgn: string, site: ImportSite, user: string, extra: { url?: string; speed?: string } = {}): ImportedGame | null {
  const variant = tag(rawPgn, 'Variant');
  if (variant && !/^(standard|chess)$/i.test(variant)) return null;
  if (tag(rawPgn, 'SetUp') === '1' || tag(rawPgn, 'FEN')) return null; // from a set-up position
  const c = new Chess();
  try { c.loadPgn(rawPgn, { strict: false }); } catch { return null; }
  const sans = c.history();
  if (sans.length < 2) return null; // aborted
  const white = tag(rawPgn, 'White') || 'White', black = tag(rawPgn, 'Black') || 'Black';
  const result = /^(1-0|0-1|1\/2-1\/2)$/.test(tag(rawPgn, 'Result')) ? tag(rawPgn, 'Result') : '*';
  const date = (tag(rawPgn, 'UTCDate') || tag(rawPgn, 'Date')).replace(/\./g, '-');
  const url = extra.url || tag(rawPgn, 'Link') || tag(rawPgn, 'Site');
  if (!/^https?:\/\//.test(url)) return null; // no address, so no way to tell this game from another
  const elo = (name: string) => { const n = parseInt(tag(rawPgn, name), 10); return Number.isFinite(n) ? n : undefined; };
  const opening = tag(rawPgn, 'Opening') || (tag(rawPgn, 'ECOUrl').split('/').pop() ?? '').replace(/-/g, ' ') || undefined;
  const timeControl = tag(rawPgn, 'TimeControl');
  const lower = user.toLowerCase();
  const you = white.toLowerCase() === lower ? 'w' : black.toLowerCase() === lower ? 'b' : null;
  const headers: [string, string][] = [['Event', tag(rawPgn, 'Event') || `${SITE_NAME[site]} game`], ['Site', url], ['Date', date.replace(/-/g, '.') || '????.??.??'], ['White', white], ['Black', black], ['Result', result]];
  if (elo('WhiteElo')) headers.push(['WhiteElo', String(elo('WhiteElo'))]);
  if (elo('BlackElo')) headers.push(['BlackElo', String(elo('BlackElo'))]);
  if (timeControl) headers.push(['TimeControl', timeControl]);
  if (opening && opening !== '?') headers.push(['Opening', opening]);
  const moveText = sans.map((s, i) => (i % 2 === 0 ? `${i / 2 + 1}. ${s}` : s)).join(' ');
  const pgn = `${headers.map(([k, v]) => `[${k} "${v.replace(/["\\]/g, '')}"]`).join('\n')}\n\n${moveText} ${result}`;
  return { url, site, white, black, whiteElo: elo('WhiteElo'), blackElo: elo('BlackElo'), result, date, speed: extra.speed || speedOf(timeControl), opening: opening && opening !== '?' ? opening : undefined, you, moves: Math.ceil(sans.length / 2), pgn };
}

export async function fetchLichess(user: string, max: number, f: Fetcher): Promise<ImportedGame[]> {
  // standard chess only: the speed list leaves the variants out
  const q = new URLSearchParams({ max: String(max), moves: 'true', tags: 'true', clocks: 'false', evals: 'false', opening: 'true', perfType: 'ultraBullet,bullet,blitz,rapid,classical,correspondence' });
  const text = await get(f, 'lichess', `${base('lichess')}/api/games/user/${encodeURIComponent(user)}?${q}`, 'application/x-chess-pgn');
  return splitPgn(text).map((p) => toGame(p, 'lichess', user)).filter((g): g is ImportedGame => !!g).slice(0, max);
}

export async function fetchChessCom(user: string, max: number, f: Fetcher): Promise<ImportedGame[]> {
  const name = user.toLowerCase();
  const root = `${base('chesscom')}/pub/player/${encodeURIComponent(name)}/games`;
  let list: unknown;
  try { list = JSON.parse(await get(f, 'chesscom', `${root}/archives`, 'application/json')); } catch (err) { if (err instanceof ImportError) throw err; throw new ImportError(502, 'upstream', 'Chess.com sent an answer that could not be read.'); }
  const months = (Array.isArray((list as { archives?: unknown }).archives) ? (list as { archives: unknown[] }).archives : [])
    .map((u) => /\/games\/(\d{4})\/(\d{2})$/.exec(String(u))).filter((m): m is RegExpExecArray => !!m).map((m) => `${m[1]}/${m[2]}`);
  const out: ImportedGame[] = [];
  // newest month first, one request after the other (the site asks clients not to send requests in parallel)
  for (const month of months.reverse().slice(0, MAX_ARCHIVES)) {
    if (out.length >= max) break;
    let body: { games?: { pgn?: string; rules?: string; url?: string; time_class?: string }[] };
    try { body = JSON.parse(await get(f, 'chesscom', `${root}/${month}`, 'application/json')); } catch (err) { if (err instanceof ImportError) throw err; throw new ImportError(502, 'upstream', 'Chess.com sent an answer that could not be read.'); }
    for (const g of [...(body.games ?? [])].reverse()) {
      if (out.length >= max) break;
      if (g.rules !== 'chess' || typeof g.pgn !== 'string') continue;
      const game = toGame(g.pgn, 'chesscom', user, { url: typeof g.url === 'string' ? g.url : undefined, speed: g.time_class === 'daily' ? 'correspondence' : g.time_class });
      if (game) out.push(game);
    }
  }
  return out;
}

export async function importGames(input: { site: string; user: string; max?: number }, f: Fetcher = realFetch as unknown as Fetcher): Promise<{ site: ImportSite; user: string; games: ImportedGame[] }> {
  if (input.site !== 'lichess' && input.site !== 'chesscom') throw new ImportError(400, 'bad-request', 'Choose Lichess or Chess.com.');
  const site: ImportSite = input.site;
  const user = checkUsername(site, String(input.user ?? ''));
  const max = Math.max(1, Math.min(MAX_GAMES, Math.floor(Number(input.max) || 20)));
  const games = site === 'lichess' ? await fetchLichess(user, max, f) : await fetchChessCom(user, max, f);
  return { site, user, games };
}

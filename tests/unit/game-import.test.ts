import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { ImportError, checkUsername, fetchChessCom, fetchLichess, importGames, speedOf, splitPgn, toGame, type Fetcher } from '../../server/gameImport';
import { CHESSCOM_ARCHIVES, CHESSCOM_MONTHS, LICHESS_PGN } from '../fixtures/gameImport';

/** a stand-in for the network: answers from a table, and remembers what was asked */
function fake(routes: (url: string) => { status?: number; body?: string } | null) {
  const calls: { url: string; headers: Record<string, string> }[] = [];
  const f: Fetcher = async (url, init) => {
    calls.push({ url, headers: init.headers });
    const r = routes(url);
    if (!r) throw new TypeError('fetch failed');
    const status = r.status ?? 200;
    return { ok: status >= 200 && status < 300, status, text: async () => r.body ?? '' };
  };
  return { f, calls };
}
const chesscom = (url: string) => {
  const u = new URL(url);
  if (u.pathname === '/pub/player/study_player/games/archives') return { body: JSON.stringify(CHESSCOM_ARCHIVES('https://api.chess.com', 'study_player')) };
  const m = /^\/pub\/player\/study_player\/games\/(\d{4}\/\d{2})$/.exec(u.pathname);
  if (m && CHESSCOM_MONTHS[m[1]]) return { body: JSON.stringify(CHESSCOM_MONTHS[m[1]]) };
  return { status: 404, body: '{"code":0,"message":"not found"}' };
};
const code = async (p: Promise<unknown>) => { try { await p; return 'no error'; } catch (e) { return e instanceof ImportError ? e.code : `other: ${String(e)}`; } };

describe('game import: reading PGN', () => {
  it('splits a file of several games', () => {
    const games = splitPgn(LICHESS_PGN);
    expect(games).toHaveLength(4);
    expect(games[0]).toMatch(/^\[Event "Rated blitz game"\]/);
    expect(games[1]).toMatch(/Caro-Kann/);
    expect(splitPgn('')).toEqual([]);
    expect(splitPgn('1. e4 e5 2. Nf3 *')).toHaveLength(1);
  });
  it('names the speed from the time control', () => {
    expect(speedOf('60+0')).toBe('bullet');
    expect(speedOf('300+3')).toBe('blitz');
    expect(speedOf('600')).toBe('rapid');
    expect(speedOf('1800+20')).toBe('classical');
    expect(speedOf('1/86400')).toBe('correspondence');
    expect(speedOf('-')).toBe('correspondence');
    expect(speedOf('15+0')).toBe('ultrabullet');
  });
  it('keeps a standard game as headers and moves that replay', () => {
    const g = toGame(splitPgn(LICHESS_PGN)[0], 'lichess', 'Study_Player')!;
    expect(g).toMatchObject({ url: 'https://lichess.org/AbCd1234', site: 'lichess', white: 'study_player', black: 'river_knight', result: '1-0', date: '2026-11-30', speed: 'blitz', you: 'w', moves: 11, whiteElo: 1312, blackElo: 1298, opening: 'Italian Game: Giuoco Pianissimo' });
    const c = new Chess(); c.loadPgn(g.pgn);
    expect(c.history()).toHaveLength(22);
    expect(c.history().slice(-2)).toEqual(['O-O-O', 'O-O-O']);
    expect(c.getHeaders().White).toBe('study_player');
  });
  it('finds the player whatever the capitals, and leaves "you" open when the name is in neither seat', () => {
    expect(toGame(splitPgn(LICHESS_PGN)[1], 'lichess', 'study_player')!.you).toBe('b');
    expect(toGame(splitPgn(LICHESS_PGN)[1], 'lichess', 'nobody')!.you).toBeNull();
  });
  it('leaves out variants, set-up positions, aborted games and games without an address', () => {
    const games = splitPgn(LICHESS_PGN);
    expect(toGame(games[2], 'lichess', 'study_player')).toBeNull(); // Chess960
    expect(toGame(games[3], 'lichess', 'study_player')).toBeNull(); // one move
    expect(toGame('[White "a"]\n[Black "b"]\n\n1. e4 e5 2. Nf3 Nc6 *', 'lichess', 'a')).toBeNull();
    expect(toGame('not a game at all', 'lichess', 'a')).toBeNull();
  });
  it('removes clock comments and reads the opening from a Chess.com address', () => {
    const raw = CHESSCOM_MONTHS['2026/12'].games[0];
    const g = toGame(raw.pgn as string, 'chesscom', 'study_player', { url: raw.url as string, speed: raw.time_class as string })!;
    expect(g.pgn).not.toMatch(/clk|\{/);
    expect(g).toMatchObject({ url: 'https://www.chess.com/game/live/900000001', you: 'w', speed: 'rapid', opening: 'Scotch Game', moves: 4, result: '1-0' });
    expect(g.pgn).toMatch(/1\. e4 e5 2\. Nf3 Nc6 3\. d4 exd4 4\. Nxd4 Nf6 1-0$/);
  });
});

describe('game import: Lichess', () => {
  it('asks for standard games as PGN and returns the playable ones, newest first', async () => {
    const { f, calls } = fake(() => ({ body: LICHESS_PGN }));
    const games = await fetchLichess('study_player', 20, f);
    expect(games.map((g) => g.url)).toEqual(['https://lichess.org/AbCd1234', 'https://lichess.org/WxYz5678']);
    expect(calls).toHaveLength(1);
    const u = new URL(calls[0].url);
    expect(u.origin + u.pathname).toBe('https://lichess.org/api/games/user/study_player');
    expect(u.searchParams.get('max')).toBe('20');
    expect(u.searchParams.get('clocks')).toBe('false');
    expect(u.searchParams.get('evals')).toBe('false');
    expect(u.searchParams.get('opening')).toBe('true');
    expect(u.searchParams.get('perfType')).toBe('ultraBullet,bullet,blitz,rapid,classical,correspondence');
    expect(calls[0].headers.Accept).toBe('application/x-chess-pgn');
  });
  it('an empty answer is an empty list, not an error', async () => {
    expect(await fetchLichess('study_player', 20, fake(() => ({ body: '' })).f)).toEqual([]);
  });
  it('reports a missing player, a rate limit, a site error and no connection in plain words', async () => {
    expect(await code(fetchLichess('study_player', 5, fake(() => ({ status: 404 })).f))).toBe('not-found');
    expect(await code(fetchLichess('study_player', 5, fake(() => ({ status: 429 })).f))).toBe('rate-limited');
    expect(await code(fetchLichess('study_player', 5, fake(() => ({ status: 503 })).f))).toBe('upstream');
    expect(await code(fetchLichess('study_player', 5, fake(() => null).f))).toBe('unreachable');
  });
});

describe('game import: Chess.com', () => {
  it('reads the newest months first, one after the other, and stops when it has enough', async () => {
    const { f, calls } = fake(chesscom);
    const games = await fetchChessCom('Study_Player', 2, f);
    expect(games.map((g) => g.url)).toEqual(['https://www.chess.com/game/live/900000002', 'https://www.chess.com/game/live/900000001']);
    expect(calls.map((c) => new URL(c.url).pathname)).toEqual(['/pub/player/study_player/games/archives', '/pub/player/study_player/games/2026/12']);
    expect(games[0].you).toBe('b');
    expect(calls[0].headers['User-Agent']).toMatch(/chess-mastery/);
    expect(calls[0].headers['User-Agent']).not.toMatch(/@/); // no contact details are sent unless the owner sets them
  });
  it('goes back through earlier months, leaves variants out, and calls daily games correspondence', async () => {
    const { f, calls } = fake(chesscom);
    const games = await fetchChessCom('study_player', 10, f);
    expect(games.map((g) => g.url.split('/').pop())).toEqual(['900000002', '900000001', '800000004', '700000005']);
    expect(games.map((g) => g.speed)).toEqual(['rapid', 'rapid', 'correspondence', 'blitz']);
    expect(calls).toHaveLength(4);
  });
  it('reports a missing player and an unreadable answer', async () => {
    expect(await code(fetchChessCom('nobody_here', 5, fake(chesscom).f))).toBe('not-found');
    expect(await code(fetchChessCom('study_player', 5, fake(() => ({ body: '<html>busy</html>' })).f))).toBe('upstream');
  });
  it('a player with no archives has no games', async () => {
    expect(await fetchChessCom('study_player', 5, fake(() => ({ body: '{"archives":[]}' })).f)).toEqual([]);
  });
});

describe('game import: the request', () => {
  it('accepts real-looking usernames and refuses anything that could change the address', () => {
    expect(checkUsername('lichess', ' Study_Player-1 ')).toBe('Study_Player-1');
    for (const bad of ['', 'a', '../etc', 'name/games', 'name?max=9', 'na me', 'x'.repeat(31), 'name%2F', 'näme']) expect(() => checkUsername('lichess', bad), bad).toThrow(ImportError);
    expect(() => checkUsername('chesscom', 'ab')).toThrow(ImportError);
  });
  it('refuses an unknown site and never calls out for a bad request', async () => {
    const { f, calls } = fake(() => ({ body: LICHESS_PGN }));
    expect(await code(importGames({ site: 'example', user: 'study_player' }, f))).toBe('bad-request');
    expect(await code(importGames({ site: 'lichess', user: '../../x' }, f))).toBe('bad-request');
    expect(calls).toHaveLength(0);
  });
  it('limits how many games one request may ask for', async () => {
    const { f, calls } = fake(() => ({ body: LICHESS_PGN }));
    await importGames({ site: 'lichess', user: 'study_player', max: 5000 }, f);
    await importGames({ site: 'lichess', user: 'study_player' }, f);
    await importGames({ site: 'lichess', user: 'study_player', max: -3 }, f);
    expect(calls.map((c) => new URL(c.url).searchParams.get('max'))).toEqual(['50', '20', '1']);
  });
});

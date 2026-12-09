import { useState } from 'react';
import { useLearner, type SavedGame } from '../../learning/store';
import { Seg } from '../../ui/kit';

type Site = 'lichess' | 'chesscom';
interface Imported { url: string; site: Site; white: string; black: string; whiteElo?: number; blackElo?: number; result: string; date: string; speed: string; opening?: string; you: 'w' | 'b' | null; moves: number; pgn: string }
const SITE: Record<Site, string> = { lichess: 'Lichess', chesscom: 'Chess.com' };

/** how the game ended for the player whose games these are */
const outcome = (g: Imported) => (g.result === '1/2-1/2' ? 'draw' : g.result === '*' || !g.you ? g.result : (g.result === '1-0') === (g.you === 'w') ? 'won' : 'lost');

/**
 * Fetch a player's recent public games by username and keep the chosen ones with the saved games.
 * The request goes through this app's own server to the site's public API.
 */
export function ImportGames({ onOpen }: { onOpen: (g: SavedGame) => void }) {
  const s = useLearner();
  const [site, setSite] = useState<Site>(s.profile.accounts?.chesscom && !s.profile.accounts?.lichess ? 'chesscom' : 'lichess');
  const [user, setUser] = useState(s.profile.accounts?.[site] ?? '');
  const [max, setMax] = useState<'10' | '20' | '50'>('20');
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [games, setGames] = useState<Imported[]>([]);
  const [error, setError] = useState('');
  const [from, setFrom] = useState('');

  const saved = (g: Imported) => s.games.find((x) => x.url === g.url);
  const fresh = games.filter((g) => !saved(g));
  const keep = (g: Imported) => saved(g)?.id ?? s.saveGame({ pgn: g.pgn, white: g.white, black: g.black, result: g.result, you: g.you, source: 'imported', url: g.url, site: g.site, date: g.date });

  const pick = (v: Site) => { setSite(v); setUser(s.profile.accounts?.[v] ?? ''); setState('idle'); setGames([]); };
  const load = async () => {
    const name = user.trim();
    if (!name) return;
    setState('loading'); setError(''); setGames([]);
    try {
      const r = await fetch(`/api/games/import?site=${site}&user=${encodeURIComponent(name)}&max=${max}`);
      const body = await r.json().catch(() => null) as { games?: Imported[]; user?: string; error?: string } | null;
      if (!r.ok || !body?.games) { setState('error'); setError(body?.error ?? 'The import did not work. The app’s server may not be running; you can still paste a game as PGN.'); return; }
      setGames(body.games); setFrom(`${body.user ?? name} on ${SITE[site]}`); setState('done');
      s.setProfile({ accounts: { ...(s.profile.accounts ?? {}), [site]: body.user ?? name } }); // next time the name is already filled in
    } catch { setState('error'); setError('The app’s own server did not answer, so nothing was fetched. Start it with npm run dev (or npm start), or paste the game as PGN.'); }
  };

  return (
    <div className="card" data-testid="import-games">
      <h3>Import your recent games</h3>
      <p className="small muted">Fetches the public games of a Lichess or Chess.com account. The username is sent to that site only, through this app’s own server. No password or key is needed.</p>
      <form className="row" style={{ flexWrap: 'wrap', gap: 8 }} onSubmit={(e) => { e.preventDefault(); void load(); }}>
        <Seg value={site} onChange={pick} options={[{ value: 'lichess', label: 'Lichess' }, { value: 'chesscom', label: 'Chess.com' }]} label="Site" />
        <input className="input" style={{ flex: 1, minWidth: 140 }} value={user} onChange={(e) => setUser(e.target.value)} placeholder={`${SITE[site]} username`} aria-label={`${SITE[site]} username`} autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={30} data-testid="import-user" />
        <Seg value={max} onChange={setMax} options={[{ value: '10', label: '10' }, { value: '20', label: '20' }, { value: '50', label: '50' }]} label="How many games" />
        <button className="btn primary" type="submit" disabled={!user.trim() || state === 'loading'} data-testid="import-fetch">{state === 'loading' ? 'Fetching…' : 'Fetch games'}</button>
      </form>
      {state === 'error' && <p className="small" role="alert" style={{ color: 'var(--tone-danger)' }} data-testid="import-error">{error}</p>}
      {state === 'done' && games.length === 0 && <p className="small muted" data-testid="import-empty">No finished standard games were found for {from}. Variants and games from set-up positions are left out.</p>}
      {state === 'done' && games.length > 0 && (
        <>
          <div className="row between" style={{ marginTop: 10 }}>
            <span className="small" data-testid="import-count">{games.length} games of {from}, newest first{fresh.length < games.length ? `; ${games.length - fresh.length} already saved` : ''}.</span>
            <button className="btn sm" disabled={!fresh.length} onClick={() => fresh.forEach(keep)} data-testid="import-save-all">{fresh.length ? `Save all ${fresh.length}` : 'All saved'}</button>
          </div>
          <div className="stack" style={{ gap: 0, maxHeight: 340, overflowY: 'auto', marginTop: 6 }} data-testid="import-list">
            {games.map((g) => {
              const o = outcome(g); const opp = g.you === 'w' ? g.black : g.you === 'b' ? g.white : `${g.white} – ${g.black}`; const oppElo = g.you === 'w' ? g.blackElo : g.you === 'b' ? g.whiteElo : undefined;
              return (
                <div key={g.url} className="row between" style={{ borderBottom: '1px solid var(--line)', padding: '6px 0', gap: 8, flexWrap: 'nowrap', alignItems: 'center' }} data-testid="import-row">
                  <span className="small" style={{ minWidth: 0 }}>
                    <span className={`chip ${o === 'won' ? 'good' : ''}`} style={{ marginRight: 6 }}>{o}</span>
                    {g.you ? <>as {g.you === 'w' ? 'White' : 'Black'} against <b>{opp}</b>{oppElo ? ` (${oppElo})` : ''}</> : <b>{opp}</b>}
                    <span className="muted"> · {g.speed} · {g.moves} moves{g.date ? ` · ${g.date}` : ''}{g.opening ? ` · ${g.opening}` : ''}</span>
                  </span>
                  <span className="row" style={{ gap: 6, flexShrink: 0 }}>
                    {saved(g) && <span className="chip">saved</span>}
                    <button className="btn sm" onClick={() => { const id = keep(g); const kept = useLearner.getState().games.find((x) => x.id === id); if (kept) onOpen(kept); }} data-testid="import-open">Review</button>
                  </span>
                </div>
              );
            })}
          </div>
        </>
      )}
      <p className="tiny muted" style={{ marginTop: 10 }}>Only standard chess is imported, without clock times. This import follows the two sites’ published interfaces and is tested against local copies of their answers; it could not be run against the live sites where the app was built. If it fails, the message says why, and pasting a PGN always works.</p>
    </div>
  );
}

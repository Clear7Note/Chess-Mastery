import { useEffect, useState } from 'react';
import { NavLink, Navigate, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import { useLearner } from './learning/store';
import { Icon } from './ui/kit';
import { ErrorBoundary } from './ui/ErrorBoundary';
import { getLesson } from './content/index';
import { HomePage } from './features/home/Home';
import { OnboardingPage } from './features/onboarding/Onboarding';
import { PathPage } from './features/path/PathPage';
import { LessonsPage } from './features/lesson/LessonsPage';
import { LessonPage } from './features/lesson/LessonPlayer';
import { PracticePage } from './features/practice/PracticePage';
import { OpeningsPage } from './features/openings/OpeningsPage';
import { MiddlegamePage } from './features/middlegame/MiddlegamePage';
import { EndgamesPage } from './features/endgames/EndgamesPage';
import { PlayPage } from './features/play/PlayPage';
import { AnalysisPage } from './features/analysis/AnalysisPage';
import { CoachPage } from './features/coach/CoachPage';
import { ModelGamesPage } from './features/games/ModelGamesPage';
import { ProgressPage } from './features/progress/ProgressPage';
import { NotebookPage } from './features/notebook/NotebookPage';
import { SettingsPage } from './features/settings/SettingsPage';
import { StudioPage } from './features/studio/StudioPage';

const NAV: { to: string; label: string; icon: string; group?: string }[] = [
  { to: '/', label: 'Home', icon: 'home' },
  { to: '/path', label: 'Learning Path', icon: 'path' },
  { to: '/lessons', label: 'Lessons', icon: 'book' },
  { to: '/practice', label: 'Practice Arena', icon: 'target', group: 'Train' },
  { to: '/openings', label: 'Opening Academy', icon: 'opening' },
  { to: '/middlegame', label: 'Middlegame Laboratory', icon: 'lab' },
  { to: '/endgames', label: 'Endgame Academy', icon: 'crown' },
  { to: '/play', label: 'Play and Learn', icon: 'play', group: 'Play and review' },
  { to: '/analysis', label: 'Game Analysis', icon: 'search' },
  { to: '/coach', label: 'AI Coach', icon: 'chat' },
  { to: '/games', label: 'Model Games', icon: 'trophy' },
  { to: '/progress', label: 'Progress and Analytics', icon: 'chart', group: 'You' },
  { to: '/notebook', label: 'Chess Notebook', icon: 'notebook' },
];

function useTheme() {
  const theme = useLearner((s) => s.settings.theme);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => { document.documentElement.dataset.theme = theme === 'system' ? (mq.matches ? 'dark' : 'light') : theme; };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);
}

/** The browser tab says where you are, and a new page starts at its top (going back keeps the place the browser remembers). */
export function pageTitle(pathname: string): string {
  const base = 'Chess Mastery';
  if (pathname.startsWith('/lesson/')) { const l = getLesson(decodeURIComponent(pathname.slice('/lesson/'.length))); return l ? `${l.title} · ${base}` : base; }
  const extra: Record<string, string> = { '/settings': 'Settings', '/studio': 'Content Studio', '/welcome': 'Welcome' };
  const hit = NAV.find((n) => n.to !== '/' && (pathname === n.to || pathname.startsWith(n.to + '/')));
  const label = hit?.label ?? Object.entries(extra).find(([k]) => pathname.startsWith(k))?.[1];
  return label ? `${label} · ${base}` : base;
}
function useRouteChrome() {
  const { pathname } = useLocation();
  const type = useNavigationType();
  useEffect(() => { document.title = pageTitle(pathname); }, [pathname]);
  useEffect(() => { if (type !== 'POP') window.scrollTo(0, 0); }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps
}

export function App() {
  useTheme();
  useRouteChrome();
  const onboarded = useLearner((s) => s.profile.onboarded);
  const theme = useLearner((s) => s.settings.theme);
  const setSettings = useLearner((s) => s.setSettings);
  const [menu, setMenu] = useState(false);
  const loc = useLocation();
  useEffect(() => { setMenu(false); }, [loc.pathname]);
  const dark = typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark';
  const bare = loc.pathname.startsWith('/welcome');
  const compact = loc.pathname.startsWith('/lesson/');

  if (!onboarded && !bare && !loc.pathname.startsWith('/studio')) return <Navigate to="/welcome" replace />;
  if (bare) return <ErrorBoundary resetKey={loc.pathname} bare><Routes><Route path="/welcome" element={<OnboardingPage />} /></Routes></ErrorBoundary>;

  return (
    <div className={`shell${compact ? ' compact' : ''}`}>
      <nav className={`nav${menu ? ' open' : ''}`} aria-label="Main">
        <div className="row between"><NavLink to="/" className="brand" style={{ padding: 0 }}><span className="brand-mark" aria-hidden="true">♞</span><span className="nav-label">Chess Mastery</span></NavLink>{menu && <button className="btn ghost icon-only" onClick={() => setMenu(false)} aria-label="Close menu"><Icon name="x" /></button>}</div>
        <div style={{ height: 12 }} />
        {NAV.map((n) => (
          <div key={n.to}>
            {n.group && <div className="nav-group">{n.group}</div>}
            <NavLink to={n.to} end={n.to === '/'} title={n.label} className={({ isActive }) => (isActive ? 'active' : '')}><Icon name={n.icon} /><span className="nav-label">{n.label}</span></NavLink>
          </div>
        ))}
        <div className="spacer" />
        <NavLink to="/studio" className={({ isActive }) => (isActive ? 'active' : '')}><Icon name="wrench" /><span className="nav-label">Content Studio</span></NavLink>
        <NavLink to="/settings" className={({ isActive }) => (isActive ? 'active' : '')}><Icon name="settings" /><span className="nav-label">Settings</span></NavLink>
        <button className="btn ghost sm" style={{ justifyContent: 'flex-start', marginTop: 4 }} onClick={() => setSettings({ theme: dark ? 'light' : 'dark' })} aria-label="Toggle light or dark mode"><Icon name={dark ? 'sun' : 'moon'} /><span className="nav-label">{dark ? 'Light mode' : 'Dark mode'}{theme === 'system' ? ' (auto)' : ''}</span></button>
      </nav>
      <div className="main">
        <div className="mobile-bar">
          <NavLink to="/" className="brand" style={{ padding: 0 }}><span className="brand-mark" aria-hidden="true">♞</span>Chess Mastery</NavLink>
          <button className="btn ghost icon-only" onClick={() => setMenu(true)} aria-label="Open menu"><Icon name="menu" /></button>
        </div>
        <ErrorBoundary resetKey={loc.pathname}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/path" element={<PathPage />} />
          <Route path="/lessons" element={<LessonsPage />} />
          <Route path="/lesson/:id" element={<LessonPage />} />
          <Route path="/practice/*" element={<PracticePage />} />
          <Route path="/openings/*" element={<OpeningsPage />} />
          <Route path="/middlegame/*" element={<MiddlegamePage />} />
          <Route path="/endgames/*" element={<EndgamesPage />} />
          <Route path="/play" element={<PlayPage />} />
          <Route path="/analysis" element={<AnalysisPage />} />
          <Route path="/coach" element={<CoachPage />} />
          <Route path="/games/*" element={<ModelGamesPage />} />
          <Route path="/progress" element={<ProgressPage />} />
          <Route path="/notebook" element={<NotebookPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/studio" element={<StudioPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </ErrorBoundary>
      </div>
    </div>
  );
}

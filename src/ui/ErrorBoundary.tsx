import { Component, type ErrorInfo, type ReactNode } from 'react';
import { exportState } from '../learning/store';

/**
 * Keeps one broken screen from taking the whole app down. A render error inside a page shows this panel in the page's
 * place, with the navigation still working, and offers a backup of the learner's progress, which a crash does not touch.
 * Give it a `resetKey` (the route) so that going somewhere else clears the error.
 */
export class ErrorBoundary extends Component<{ children: ReactNode; resetKey?: string; bare?: boolean }, { error: Error | null; key?: string }> {
  state: { error: Error | null; key?: string } = { error: null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  static getDerivedStateFromProps(props: { resetKey?: string }, state: { error: Error | null; key?: string }) {
    if (props.resetKey !== state.key) return { error: null, key: props.resetKey };
    return null;
  }
  componentDidCatch(error: Error, info: ErrorInfo) { console.error('A page failed to render.', error, info.componentStack); }
  download = () => {
    try {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([exportState()], { type: 'application/json' }));
      a.download = `chess-mastery-progress-${new Date().toISOString().slice(0, 10)}.json`;
      a.click(); URL.revokeObjectURL(a.href);
    } catch { /* the export is a convenience here; the data itself is still in the browser */ }
  };
  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <div className="page" style={{ maxWidth: 720 }} data-testid="crash" role="alert">
        <div className="card">
          <div className="eyebrow">Something went wrong</div>
          <h1 style={{ marginTop: 4 }}>This screen hit an error</h1>
          <p>The rest of the app still works, and your progress is safe: it is stored in this browser and this error did not change it.</p>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <button className="btn primary" onClick={() => this.setState({ error: null })} data-testid="crash-retry">Try again</button>
            <a className="btn" href="#/" data-testid="crash-home">Go to Home</a>
            <button className="btn" onClick={() => window.location.reload()}>Reload the app</button>
            <button className="btn ghost" onClick={this.download} data-testid="crash-export">Export my progress</button>
          </div>
          <details style={{ marginTop: 14 }}><summary className="small muted">What the error said</summary><pre className="small" style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }} data-testid="crash-message">{String(error?.message || error)}</pre></details>
          {this.props.bare ? null : <p className="small muted" style={{ marginBottom: 0 }}>If it keeps happening on the same screen, note what you did just before and what the error says; that is what is needed to fix it.</p>}
        </div>
      </div>
    );
  }
}

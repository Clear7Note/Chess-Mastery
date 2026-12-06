import { useEffect, useRef, useState } from 'react';
import { getEngine, useEngineStatus } from './browser';
import { judgeMove, type Judgement } from './judge';
import type { Analysis, UciEngine } from './uci';

/** Live analysis of a position. Cancels and restarts when the position changes; never throws into the UI. */
export function useAnalysis(fen: string | null, opts: { enabled?: boolean; depth?: number; multipv?: number } = {}) {
  const { enabled = true, depth = 14, multipv = 1 } = opts;
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [busy, setBusy] = useState(false);
  const status = useEngineStatus((s) => s.status);
  useEffect(() => {
    setAnalysis(null);
    if (!fen || !enabled) { setBusy(false); return; }
    const signal = { cancelled: false };
    setBusy(true);
    let eng: UciEngine | null = null;
    getEngine()
      .then((e) => { eng = e; return e.analyze(fen, { depth, multipv, signal, onProgress: (a) => { if (!signal.cancelled && a.depth >= 6) setAnalysis(a); } }); })
      .then((a) => { if (!signal.cancelled) { setAnalysis(a); setBusy(false); } })
      .catch(() => { if (!signal.cancelled) setBusy(false); });
    return () => { signal.cancelled = true; eng?.cancel(signal); };
  }, [fen, enabled, depth, multipv]);
  return { analysis, busy, status };
}

/** Judge a move once (used for unlisted answers and explored moves). */
export function useJudgement(fen: string | null, uci: string | null, enabled = true, depth = 12) {
  const [result, setResult] = useState<Judgement | null>(null);
  const [failed, setFailed] = useState(false);
  const key = `${fen}|${uci}`;
  const last = useRef('');
  useEffect(() => {
    setResult(null); setFailed(false);
    if (!fen || !uci || !enabled) return;
    last.current = key;
    getEngine().then((e) => judgeMove(e, fen, uci, depth)).then((j) => { if (last.current === key) setResult(j); }).catch(() => { if (last.current === key) setFailed(true); });
  }, [key, enabled, depth]); // eslint-disable-line react-hooks/exhaustive-deps
  return { result, failed };
}

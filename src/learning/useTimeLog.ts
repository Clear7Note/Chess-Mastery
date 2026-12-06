import { useEffect } from 'react';
import { useLearner } from './store';

/** Logs active time on a page under a study category (only while the tab is visible). */
export function useTimeLog(category: string) {
  const logTime = useLearner((s) => s.logTime);
  useEffect(() => {
    let last = Date.now();
    const flush = () => { const now = Date.now(); const d = now - last; last = now; if (document.visibilityState === 'visible' && d > 0 && d < 120000) logTime(category, d); };
    const iv = setInterval(flush, 30000);
    const vis = () => { if (document.visibilityState === 'visible') last = Date.now(); else flush(); };
    document.addEventListener('visibilitychange', vis);
    return () => { flush(); clearInterval(iv); document.removeEventListener('visibilitychange', vis); };
  }, [category, logTime]);
}

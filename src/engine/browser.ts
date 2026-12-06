/**
 * Browser engine service: Stockfish (WASM) in a Web Worker so analysis never blocks the interface.
 * Exposes a tiny status store so the UI can show "engine loading / unavailable" honestly and keep working without it.
 */
import { create } from 'zustand';
import { UciEngine, type UciTransport } from './uci';

export type EngineStatus = 'idle' | 'loading' | 'ready' | 'failed';
export const useEngineStatus = create<{ status: EngineStatus; error?: string; name?: string }>(() => ({ status: 'idle' }));

let engine: UciEngine | null = null;
let starting: Promise<UciEngine> | null = null;

function spawn(): UciEngine {
  const worker = new Worker('/engine/stockfish.js');
  let listener: (l: string) => void = () => {};
  worker.onmessage = (ev) => { if (typeof ev.data === 'string') listener(ev.data); };
  worker.onerror = (ev) => { useEngineStatus.setState({ status: 'failed', error: ev.message || 'Engine worker crashed' }); engine = null; starting = null; };
  const transport: UciTransport = { send: (c) => worker.postMessage(c), onLine: (cb) => { listener = cb; }, terminate: () => worker.terminate() };
  return new UciEngine(transport);
}

/** Get the shared analysis engine, starting it on first use. Rejects (and records the failure) if it cannot start. */
export function getEngine(): Promise<UciEngine> {
  if (engine) return Promise.resolve(engine);
  if (!starting) {
    useEngineStatus.setState({ status: 'loading', error: undefined });
    starting = (async () => {
      try {
        const e = spawn();
        await e.init();
        engine = e;
        useEngineStatus.setState({ status: 'ready', name: e.name });
        return e;
      } catch (err) {
        starting = null;
        useEngineStatus.setState({ status: 'failed', error: (err as Error).message });
        throw err;
      }
    })();
  }
  return starting;
}

/** Restart after a failure (the "Retry engine" button). */
export function restartEngine(): Promise<UciEngine> {
  try { engine?.terminate(); } catch { /* ignore */ }
  engine = null; starting = null;
  return getEngine();
}

/** A separate engine instance for the playing opponent, so opponent thinking never queues behind analysis. */
let opponent: UciEngine | null = null;
export async function getOpponentEngine(): Promise<UciEngine> {
  if (opponent) return opponent;
  const e = spawn();
  await e.init();
  opponent = e;
  return e;
}

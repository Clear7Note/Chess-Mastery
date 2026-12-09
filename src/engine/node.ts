/** Node transport for Stockfish (WASM build from the `stockfish` npm package). Used by scripts and the API server. */
import { createRequire } from 'node:module';
import { UciEngine, type UciTransport } from './uci';

const require = createRequire(import.meta.url);

export function createNodeEngine(flavor: 'lite-single' | 'single' = 'lite-single'): UciEngine {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const init = require('stockfish');
  let cb: (l: string) => void = () => {};
  // The stockfish package sets the global `fetch` to null when it starts under Node, so that its loader reads the engine
  // file from disk. That would silently break every later network call in the same process (the AI coach, the game import),
  // so the real function is put back once the engine has spoken, which means it is loaded.
  const realFetch = globalThis.fetch;
  const restore = () => { if (typeof globalThis.fetch !== 'function' && typeof realFetch === 'function') globalThis.fetch = realFetch; };
  const sf = init(flavor, (line: string) => { restore(); cb(line); });
  const transport: UciTransport = {
    send: (cmd) => sf.processCommand ? sf.processCommand(cmd) : sf.postMessage(cmd),
    onLine: (fn) => { cb = fn; },
    // Terminating the WASM module ends the whole Node process (emscripten exit), so callers do it last.
    terminate: () => { try { sf.terminate?.(); } catch { /* ignore */ } },
  };
  return new UciEngine(transport);
}

import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { describe, expect, it } from 'vitest';
import { realFetch } from '../../server/net';
import { START_FEN } from '../../src/chess/core';
import { createNodeEngine } from '../../src/engine/node';

/**
 * The engine package sets the global `fetch` to null when it starts under Node. In the server that would break the AI
 * coach and the game import, both of which need the network after the engine has started.
 */
describe('the engine and the network in one process', () => {
  it('the server’s own network function works even while the engine is loading, and the global one comes back', async () => {
    const server = createServer((_req, res) => { res.writeHead(200, { 'content-type': 'text/plain' }); res.end('still here'); });
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()));
    const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
    try {
      expect(typeof globalThis.fetch).toBe('function');
      const engine = createNodeEngine();
      // while the engine loads, the copy kept by the server must not depend on the global
      expect(await (await realFetch(url)).text()).toBe('still here');
      await engine.init();
      expect(typeof globalThis.fetch, 'the global fetch must be put back once the engine is running').toBe('function');
      const a = await engine.analyze(START_FEN, { depth: 6 });
      expect(a.bestmove).toMatch(/^[a-h][1-8][a-h][1-8]$/);
      expect(typeof globalThis.fetch).toBe('function');
      expect(await (await fetch(url)).text()).toBe('still here');
    } finally { server.close(); }
  }, 30000);
});

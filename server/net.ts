/**
 * The network function of this process, kept from the moment the server starts.
 *
 * The chess engine package replaces the global `fetch` with null while it loads (see src/engine/node.ts). Anything
 * in the server that talks to another machine uses this copy, so it works whenever the engine happens to start.
 */
const original = globalThis.fetch;
export const realFetch: typeof fetch = (input, init) => original(input, init);

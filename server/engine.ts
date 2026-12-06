/** One shared Stockfish (WASM) instance for the server: used to ground the AI coach in checked lines. */
import { Chess, playLine, uciLineToSan } from '../src/chess/core';
import { createNodeEngine } from '../src/engine/node';
import { describeScore, formatScore, type Analysis, type UciEngine } from '../src/engine/uci';

let engine: Promise<UciEngine> | null = null;
let failed: string | null = null;

export function serverEngine(): Promise<UciEngine> {
  if (!engine) {
    engine = (async () => {
      const e = createNodeEngine();
      await e.init();
      return e;
    })();
    engine.catch((err) => { failed = String(err?.message ?? err); engine = null; });
  }
  return engine;
}
export const engineFailure = () => failed;
/** Stop the shared engine (used by tests and on shutdown). */
export async function closeEngine(): Promise<void> {
  const e = engine; engine = null;
  if (e) try { (await e).terminate(); } catch { /* already gone */ }
}

export interface LineReport {
  legal: boolean;
  error?: string;
  /** moves as normalised SAN */
  san?: string[];
  fen?: string;
  status?: string;
  eval?: string;
  evalMeaning?: string;
  best?: { eval: string; line: string }[];
  depth?: number;
}

/** Play `moves` (SAN) from `fen`, then report what the engine thinks of the resulting position. */
export async function analyzeLine(fen: string, moves: string[], depth = 14, multipv = 3): Promise<LineReport> {
  const played = playLine(fen, moves);
  if (!played.ok) return { legal: false, error: played.error ?? 'Illegal line.' };
  const endFen = played.fens[played.fens.length - 1] ?? fen;
  const c = new Chess(endFen);
  const san = played.moves.map((m) => m.san);
  if (c.isCheckmate()) return { legal: true, san, fen: endFen, status: 'checkmate', eval: '#', evalMeaning: `${c.turn() === 'w' ? 'Black' : 'White'} has delivered checkmate.` };
  if (c.isDraw() || c.isStalemate()) return { legal: true, san, fen: endFen, status: c.isStalemate() ? 'stalemate' : 'draw', eval: '0.00', evalMeaning: 'The game is drawn.' };
  let a: Analysis;
  try {
    const e = await serverEngine();
    a = await e.analyze(endFen, { depth, multipv });
  } catch (err) {
    return { legal: true, san, fen: endFen, error: `Engine unavailable: ${String((err as Error)?.message ?? err)}` };
  }
  const top = a.lines[0];
  return {
    legal: true, san, fen: endFen, status: c.inCheck() ? 'check' : 'ongoing',
    eval: top ? formatScore(top) : undefined,
    evalMeaning: top ? describeScore(top) : undefined,
    best: a.lines.map((l) => ({ eval: formatScore(l), line: uciLineToSan(endFen, l.pv.slice(0, 8)).join(' ') })),
    depth: top?.depth,
  };
}

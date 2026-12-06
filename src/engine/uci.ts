/**
 * Transport-agnostic UCI client. The same class drives Stockfish in a browser Web Worker,
 * in Node (content validation, practice generation) and on the API server (tutor tools).
 * Searches are serialised: one job at a time, later jobs wait, superseded jobs can be cancelled.
 */
export interface UciTransport {
  send(cmd: string): void;
  onLine(cb: (line: string) => void): void;
  terminate(): void;
}

export interface EngineLine {
  multipv: number;
  depth: number;
  /** centipawns from White's point of view (undefined when a mate score is given) */
  cp?: number;
  /** mate in N from White's point of view: positive = White mates, negative = Black mates */
  mate?: number;
  pv: string[]; // UCI moves
}

export interface Analysis {
  fen: string;
  depth: number;
  lines: EngineLine[]; // sorted best-first for the side to move
  bestmove: string | null;
}

export interface AnalyzeOptions {
  depth?: number;
  movetime?: number;
  multipv?: number;
  searchmoves?: string[];
  skill?: number; // 0-20, Stockfish "Skill Level"
  onProgress?: (a: Analysis) => void;
  signal?: { cancelled: boolean };
}

/** Numeric score for comparisons, from White's point of view. Mates map beyond ±10000. */
export function scoreOf(l: Pick<EngineLine, 'cp' | 'mate'>): number {
  if (l.mate !== undefined) return l.mate > 0 ? 100000 - l.mate * 100 : -100000 - l.mate * 100;
  return l.cp ?? 0;
}
/** Score from the point of view of `color`. */
export const scoreFor = (l: Pick<EngineLine, 'cp' | 'mate'>, color: 'w' | 'b') => (color === 'w' ? scoreOf(l) : -scoreOf(l));

export function formatScore(l: Pick<EngineLine, 'cp' | 'mate'>): string {
  if (l.mate !== undefined) return l.mate > 0 ? `White mates in ${l.mate}` : `Black mates in ${-l.mate}`;
  const v = (l.cp ?? 0) / 100;
  return (v > 0 ? '+' : '') + v.toFixed(1);
}

/** Plain-language reading of an evaluation; deliberately coarse because engine numbers are not precise truths. */
export function describeScore(l: Pick<EngineLine, 'cp' | 'mate'>): string {
  if (l.mate !== undefined) return l.mate > 0 ? `White has a forced mate in ${l.mate}` : `Black has a forced mate in ${-l.mate}`;
  const cp = l.cp ?? 0;
  const side = cp > 0 ? 'White' : 'Black';
  const a = Math.abs(cp);
  if (a < 30) return 'The position is about equal';
  if (a < 80) return `${side} is slightly more comfortable`;
  if (a < 180) return `${side} has a clear advantage`;
  if (a < 400) return `${side} has a large, probably winning advantage`;
  return `${side} is winning`;
}

interface Job {
  fen: string;
  opts: AnalyzeOptions;
  resolve: (a: Analysis) => void;
  reject: (e: Error) => void;
}

export class UciEngine {
  private ready: Promise<void> | null = null;
  private queue: Job[] = [];
  private current: Job | null = null;
  private lines = new Map<number, EngineLine>();
  private waiters: { test: (l: string) => boolean; resolve: () => void }[] = [];
  private currentMultipv = 1;
  private currentSkill = 20;
  private dead = false;
  public name = 'Stockfish';

  constructor(private transport: UciTransport) {
    transport.onLine((l) => this.handle(l));
  }

  private waitFor(test: (l: string) => boolean, timeoutMs = 30000): Promise<void> {
    return new Promise((resolve, reject) => {
      const w = { test, resolve: () => { clearTimeout(t); resolve(); } };
      const t = setTimeout(() => { this.waiters = this.waiters.filter((x) => x !== w); reject(new Error('Engine did not respond in time')); }, timeoutMs);
      this.waiters.push(w);
    });
  }

  init(): Promise<void> {
    if (!this.ready) {
      this.ready = (async () => {
        const ok = this.waitFor((l) => l.startsWith('uciok'));
        this.transport.send('uci');
        await ok;
        const rdy = this.waitFor((l) => l.startsWith('readyok'));
        this.transport.send('isready');
        await rdy;
      })();
    }
    return this.ready;
  }

  private handle(line: string) {
    if (typeof line !== 'string') return;
    for (const w of [...this.waiters]) if (w.test(line)) { this.waiters = this.waiters.filter((x) => x !== w); w.resolve(); }
    if (line.startsWith('id name ')) this.name = line.slice(8).trim();
    const job = this.current;
    if (!job) return;
    if (line.startsWith('info ') && line.includes(' pv ')) {
      const parsed = parseInfo(line, job.fen);
      if (parsed) {
        this.lines.set(parsed.multipv, parsed);
        if (job.opts.onProgress) job.opts.onProgress(this.snapshot(job.fen, null));
      }
    } else if (line.startsWith('bestmove')) {
      const bm = line.split(/\s+/)[1];
      const result = this.snapshot(job.fen, bm && bm !== '(none)' ? bm : null);
      this.current = null;
      job.resolve(result);
      this.pump();
    }
  }

  private snapshot(fen: string, bestmove: string | null): Analysis {
    const stm = fen.split(' ')[1] === 'b' ? 'b' : 'w';
    const lines = [...this.lines.values()].sort((a, b) => scoreFor(b, stm) - scoreFor(a, stm) || a.multipv - b.multipv);
    return { fen, depth: lines[0]?.depth ?? 0, lines, bestmove: bestmove ?? lines[0]?.pv[0] ?? null };
  }

  private async pump(): Promise<void> {
    if (this.current || !this.queue.length || this.dead) return;
    const job = this.queue.shift()!;
    if (job.opts.signal?.cancelled) { job.reject(new Error('cancelled')); return this.pump(); }
    this.current = job;
    this.lines.clear();
    try {
      await this.init();
      const mpv = job.opts.multipv ?? 1;
      if (mpv !== this.currentMultipv) { this.transport.send(`setoption name MultiPV value ${mpv}`); this.currentMultipv = mpv; }
      const skill = job.opts.skill ?? 20;
      if (skill !== this.currentSkill) { this.transport.send(`setoption name Skill Level value ${skill}`); this.currentSkill = skill; }
      this.transport.send(`position fen ${job.fen}`);
      let go = 'go';
      if (job.opts.depth) go += ` depth ${job.opts.depth}`;
      if (job.opts.movetime) go += ` movetime ${job.opts.movetime}`;
      if (!job.opts.depth && !job.opts.movetime) go += ' depth 14';
      if (job.opts.searchmoves?.length) go += ` searchmoves ${job.opts.searchmoves.join(' ')}`;
      this.transport.send(go);
    } catch (e) {
      this.current = null;
      job.reject(e as Error);
      this.pump();
    }
  }

  analyze(fen: string, opts: AnalyzeOptions = {}): Promise<Analysis> {
    if (this.dead) return Promise.reject(new Error('Engine terminated'));
    return new Promise((resolve, reject) => {
      this.queue.push({ fen, opts, resolve, reject });
      this.pump();
    });
  }

  /** Stop the running search (it still resolves with what it has) and drop queued jobs. */
  stop(dropQueue = true) {
    if (dropQueue) { for (const j of this.queue) j.reject(new Error('cancelled')); this.queue = []; }
    if (this.current) this.transport.send('stop');
  }

  /** Cancel one job by its signal: interrupts it if running, skips it if still queued. Other jobs are untouched. */
  cancel(signal: { cancelled: boolean }) {
    signal.cancelled = true;
    if (this.current?.opts.signal === signal) this.transport.send('stop');
  }

  newGame() { this.transport.send('ucinewgame'); }

  terminate() {
    this.dead = true;
    for (const j of this.queue) j.reject(new Error('Engine terminated'));
    if (this.current) this.current.reject(new Error('Engine terminated'));
    this.queue = []; this.current = null;
    try { this.transport.send('quit'); } catch { /* ignore */ }
    this.transport.terminate();
  }
}

export function parseInfo(line: string, fen: string): EngineLine | null {
  const tok = line.split(/\s+/);
  const get = (k: string) => { const i = tok.indexOf(k); return i >= 0 ? tok[i + 1] : undefined; };
  const pvIdx = tok.indexOf('pv');
  if (pvIdx < 0) return null;
  const si = tok.indexOf('score');
  if (si < 0) return null;
  if (tok.includes('upperbound') || tok.includes('lowerbound')) return null;
  const kind = tok[si + 1];
  const val = parseInt(tok[si + 2], 10);
  if (Number.isNaN(val)) return null;
  const sign = fen.split(' ')[1] === 'b' ? -1 : 1;
  const out: EngineLine = { multipv: parseInt(get('multipv') ?? '1', 10), depth: parseInt(get('depth') ?? '0', 10), pv: tok.slice(pvIdx + 1) };
  if (kind === 'mate') out.mate = sign * val;
  else out.cp = sign * val;
  return out;
}

// Server-side Stockfish wrapper. Keeps ONE warm engine process and serialises
// analyse() calls through a mutex queue. This is dramatically cheaper than
// spawning per-request (UCI handshake is ~50–100ms; depth-20 analysis is the
// dominant cost, not startup) and avoids the 16GB hash-table conflict that
// multiple parallel engines would create on a small server.
//
// For higher concurrency: instantiate multiple StockfishEngine instances and
// round-robin across them. Single engine handles ~20–30 req/min comfortably
// at depth 20.
//
// Binary location: set STOCKFISH_PATH env var. Defaults to ./bin/stockfish
// for production; falls back to a few common dev paths.

import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { existsSync } from 'node:fs';
// process.env, NOT $env/dynamic/private, so offline tooling (the eval harness and
// case generator) can import the pool without the SvelteKit runtime. Under the
// Node adapter $env/dynamic/private is backed by process.env, so production
// behaviour is identical; child_process already makes this module server-only.
const env = process.env;

export type EngineLine = {
  multipv: number;
  // cp = centipawn eval from side-to-move POV. mate = ±N for mate-in-N.
  // Exactly one of cp/mate will be defined for any non-empty line.
  cp?: number;
  mate?: number;
  depth: number;
  pv: string[];          // UCI moves (e.g., "e2e4")
};

export type EngineResult = {
  pvs: EngineLine[];     // sorted descending by side-to-move advantage
  bestmove: string | null;
  finalDepth: number;
  timedOut: boolean;
};

function resolveBinary(): string {
  const candidates = [
    env.STOCKFISH_PATH,
    './bin/stockfish',
    './bin/stockfish-ubuntu-avx2',
    './bin/stockfish-macos-arm64',
    '/usr/local/bin/stockfish',
    '/opt/homebrew/bin/stockfish',
  ].filter(Boolean) as string[];
  for (const p of candidates) {
    if (existsSync(p)) return p;
  }
  throw new Error(
    'Stockfish binary not found. Set STOCKFISH_PATH env var or place binary at ./bin/stockfish. ' +
    `Tried: ${candidates.join(', ')}`,
  );
}

class StockfishEngine {
  private proc: ChildProcessWithoutNullStreams | null = null;
  private buf = '';
  private listeners: Array<(line: string) => void> = [];
  private readyPromise: Promise<void> | null = null;
  private queue: Promise<unknown> = Promise.resolve();
  private binaryPath: string;

  constructor() {
    this.binaryPath = resolveBinary();
  }

  private async ensureReady(): Promise<void> {
    if (this.proc && !this.proc.killed) return;
    if (this.readyPromise) return this.readyPromise;
    this.readyPromise = new Promise<void>((resolve, reject) => {
      try {
        this.proc = spawn(this.binaryPath, [], { stdio: ['pipe', 'pipe', 'pipe'] });
      } catch (e: any) {
        reject(new Error(`Failed to spawn Stockfish at ${this.binaryPath}: ${e.message}`));
        return;
      }
      this.proc.stdout.setEncoding('utf8');
      this.proc.stdout.on('data', (chunk: string) => {
        this.buf += chunk;
        let idx: number;
        while ((idx = this.buf.indexOf('\n')) >= 0) {
          const line = this.buf.slice(0, idx).trimEnd();
          this.buf = this.buf.slice(idx + 1);
          for (const l of this.listeners) l(line);
        }
      });
      this.proc.stderr.on('data', (d) => console.warn('[sf stderr]', d.toString()));
      this.proc.on('exit', (code) => {
        console.warn(`[sf] engine exited code=${code}; will respawn on next request`);
        this.proc = null;
        this.readyPromise = null;
      });

      // UCI handshake.
      let gotUciOk = false;
      const handshake = (line: string) => {
        if (line === 'uciok') {
          gotUciOk = true;
          // Default Threads=1/Hash=16MB cripples depth-15+ searches. 2 threads
          // per engine × pool of 3 stays well inside a laptop's core budget
          // while roughly halving search time; 192MB hash keeps deep searches
          // from thrashing. Overridable for beefier deploy targets.
          const threads = Math.max(1, Number(env.STOCKFISH_THREADS ?? 2) || 2);
          const hashMb = Math.max(16, Number(env.STOCKFISH_HASH_MB ?? 192) || 192);
          this.write(`setoption name Threads value ${threads}`);
          this.write(`setoption name Hash value ${hashMb}`);
          this.write('isready');
        } else if (line === 'readyok' && gotUciOk) {
          this.listeners = this.listeners.filter(l => l !== handshake);
          resolve();
        }
      };
      this.listeners.push(handshake);
      this.write('uci');

      // Hard timeout — if UCI handshake doesn't complete in 5s, something is broken.
      setTimeout(() => {
        if (!gotUciOk) reject(new Error('Stockfish UCI handshake timed out (5s)'));
      }, 5000);
    });
    return this.readyPromise;
  }

  private write(cmd: string): void {
    if (!this.proc || this.proc.killed) throw new Error('Engine process not alive');
    this.proc.stdin.write(cmd + '\n');
  }

  // Public API. Serialises through `queue` so one analyse can't trample
  // another. Each caller awaits the previous one's completion.
  analyse(
    fen: string,
    opts: { depth?: number; multiPV?: number; timeoutMs?: number } = {},
  ): Promise<EngineResult> {
    const depth = opts.depth ?? 20;
    const multiPV = Math.max(1, Math.min(5, opts.multiPV ?? 3));
    const timeoutMs = opts.timeoutMs ?? 8000;

    const run = async (): Promise<EngineResult> => {
      await this.ensureReady();

      // Per-multipv-index buffer of the LAST info line we saw. UCI emits
      // info every depth iteration; we keep only the deepest.
      const pvBuf: Map<number, EngineLine> = new Map();
      let lastBestmove: string | null = null;
      let finalDepth = 0;
      let timedOut = false;

      const result = await new Promise<void>((resolve) => {
        const parseInfo = (line: string) => {
          // Example: info depth 18 seldepth 24 multipv 1 score cp 24 nodes ... pv e2e4 e7e5 ...
          const mpvM = line.match(/\bmultipv\s+(\d+)\b/);
          const depthM = line.match(/\bdepth\s+(\d+)\b/);
          const cpM = line.match(/\bscore cp (-?\d+)\b/);
          const mateM = line.match(/\bscore mate (-?\d+)\b/);
          const pvM = line.match(/\bpv\s+(.+?)(?:\s+(?:bmc|wdl|hashfull|nps|nodes|tbhits|time|currmove|currmovenumber|seldepth)\s|$)/);

          if (!mpvM || !depthM) return;
          const mpv = parseInt(mpvM[1], 10);
          if (mpv > multiPV) return;
          const d = parseInt(depthM[1], 10);
          finalDepth = Math.max(finalDepth, d);
          const entry: EngineLine = {
            multipv: mpv,
            depth: d,
            pv: pvM ? pvM[1].trim().split(/\s+/).filter(s => /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(s)) : (pvBuf.get(mpv)?.pv ?? []),
          };
          if (cpM) entry.cp = parseInt(cpM[1], 10);
          else if (mateM) {
            const n = parseInt(mateM[1], 10);
            entry.mate = n;
          } else {
            const prev = pvBuf.get(mpv);
            if (prev) { entry.cp = prev.cp; entry.mate = prev.mate; }
          }
          pvBuf.set(mpv, entry);
        };

        const handler = (line: string) => {
          if (line.startsWith('info ')) parseInfo(line);
          else if (line.startsWith('bestmove')) {
            lastBestmove = line.split(/\s+/)[1] ?? null;
            cleanup();
            resolve();
          }
        };

        const cleanup = () => {
          clearTimeout(timer);
          this.listeners = this.listeners.filter(l => l !== handler);
        };

        const timer = setTimeout(() => {
          timedOut = true;
          // Tell engine to stop and emit bestmove. The handler above will
          // resolve the promise when bestmove arrives.
          try { this.write('stop'); } catch {}
          // Backstop: if even `stop` doesn't elicit a bestmove within 1s, give up.
          setTimeout(() => { cleanup(); resolve(); }, 1000);
        }, timeoutMs);

        this.listeners.push(handler);
        try {
          // Intentionally no `ucinewgame` — that clears the transposition
          // table, and sequential analyses of positions from the same game
          // share a lot of structure (especially in endgames). Keeping the
          // TT warm across requests is a meaningful speedup.
          this.write(`setoption name MultiPV value ${multiPV}`);
          this.write(`position fen ${fen}`);
          this.write(`go depth ${depth}`);
        } catch (e: any) {
          cleanup();
          resolve();
        }
      });

      // Sort by side-to-move advantage descending. cp positive = good for STM,
      // mate positive = STM wins (lower N is better). Convert to a comparable score.
      const score = (l: EngineLine): number => {
        if (l.mate !== undefined) return l.mate > 0 ? 100000 - l.mate : -100000 - l.mate;
        return l.cp ?? 0;
      };
      const pvs = Array.from(pvBuf.values())
        .filter(l => l.pv.length > 0)
        .sort((a, b) => score(b) - score(a));

      return { pvs, bestmove: lastBestmove, finalDepth, timedOut };
    };

    const next = this.queue.then(run, run);
    // Keep the chain alive even on failure so subsequent calls aren't blocked.
    this.queue = next.then(() => undefined, () => undefined);
    return next;
  }
}

// Pool of N engines. Each engine still serialises its own queue; the pool
// round-robins incoming analyse() calls across engines, so N independent
// callers actually run in parallel. Size is read once at first use from
// STOCKFISH_POOL_SIZE (default 3 — modest enough to not melt a laptop, big
// enough that bulk diagnosis runs benefit).
class StockfishPool {
  private engines: StockfishEngine[];
  private nextIdx = 0;

  constructor(size: number) {
    this.engines = Array.from({ length: Math.max(1, size) }, () => new StockfishEngine());
  }

  analyse(
    fen: string,
    opts: { depth?: number; multiPV?: number; timeoutMs?: number } = {},
  ): Promise<EngineResult> {
    const e = this.engines[this.nextIdx];
    this.nextIdx = (this.nextIdx + 1) % this.engines.length;
    return e.analyse(fen, opts);
  }
}

// Exported handle has the same shape as a single engine — every existing
// call site keeps working without modification.
export type EngineHandle = { analyse: StockfishPool['analyse'] };

let _pool: StockfishPool | null = null;
export function getEngine(): EngineHandle {
  if (!_pool) {
    const size = Number(env.STOCKFISH_POOL_SIZE ?? 3);
    _pool = new StockfishPool(Number.isFinite(size) && size > 0 ? size : 3);
  }
  return _pool;
}

// FEN cache key — strip halfmove and fullmove clocks. Engine analysis at a
// given depth doesn't materially depend on them.
export function fenKey(fen: string): string {
  const parts = fen.split(/\s+/);
  return parts.slice(0, 4).join(' ');
}

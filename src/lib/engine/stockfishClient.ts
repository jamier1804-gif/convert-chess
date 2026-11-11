// Thin client-side wrapper around the Stockfish WASM Web Worker build
// already bundled at static/engines/stockfish-nnue-16-single.js (the
// single-threaded variant — no SharedArrayBuffer / COOP-COEP headers
// required, safe to spawn directly). First client-side use of this engine
// in the app; everywhere else it's only ever spawned offline as a child
// process (see scripts/_engine.ts, src/lib/server/stockfishPool.ts).

import { Chess } from 'chess.js';

export interface StockfishMoveResult {
  uci: string;
  cp: number | null;
  mate: number | null;
  /** Principal variation, beginning with `uci`, when Stockfish supplied one. */
  pv?: string[];
}

export interface StockfishLine {
  uci: string;
  cp: number | null;
  mate: number | null;
  // The engine's full predicted continuation from this position (UCI
  // moves, first element always equals `uci`) — not just the first move.
  // Optional (rather than defaulting to []) so existing test fixtures
  // that only care about uci/cp/mate don't all need updating; real
  // engine responses always populate it. Consumers that want it should
  // fall back to [line.uci].
  pv?: string[];
  /** The depth the line was searched to, when the engine said. */
  depth?: number;
}

export interface StockfishClient {
  init(): Promise<void>;
  getBestMove(fen: string, opts?: { movetimeMs?: number }): Promise<StockfishMoveResult>;
  // Multi-line search (UCI MultiPV) — returns up to `multipv` candidate
  // lines ranked best-first. Used by post-game move analysis to tell "only
  // move" positions (big gap to the 2nd line) from ones with several
  // roughly-equal options.
  /** With `nodes`, the search stops after that many nodes instead of after a time: the same answer on every device. */
  analyze(fen: string, opts?: { movetimeMs?: number; multipv?: number; nodes?: number }): Promise<StockfishLine[]>;
  // Tells whatever search is CURRENTLY running to wrap up immediately
  // (standard UCI `stop`) instead of using its full movetime. getBestMove/
  // analyze calls are strictly serialized through one worker (see queue
  // below), so a still-running search for a position the caller no longer
  // cares about blocks every call queued behind it — a rapid sequence of
  // moves in an analysis board, for instance, could otherwise queue up
  // several stale searches deep, each waiting out the last one's full
  // movetime before even starting. Call this before issuing a new
  // request that supersedes whatever's in flight. Harmless no-op if
  // nothing is currently searching.
  stop(): void;
  /** Forget everything from earlier searches, so the next ones answer the same whatever came before. */
  newGame?(): Promise<void>;
  destroy(): void;
}

const ENGINE_URL = '/engines/stockfish-nnue-16-single.js';
/**
 * The analysis engine (game review, the coach report, the trainers): Stockfish 17.1 with its small network, single
 * threaded. A short search costs about 5ms where the Stockfish 16 build above takes about 200ms (it is slow over the
 * first few thousand nodes of every search), and it downloads 7MB instead of 40MB. peers.json's browser baseline is
 * graded with this same build (scripts/review/grade-peers.mjs). The play modes keep the build above, which their
 * strength was tuned against.
 */
const ANALYSIS_ENGINE_URL = '/engines/stockfish-17.1-lite-single-03e3232.js';
const DEFAULT_MOVETIME_MS = 400;
// Hard ceiling so a stuck/slow engine can never hang the UI forever.
// Measured overshoot on real searches tops out well under 1s even under
// load, so this is a margin over that, not a tolerance for legitimately
// long searches — kept tight so a rare hiccup reads as a brief stutter,
// not a multi-second freeze.
const RESPONSE_TIMEOUT_MS = 1500;
const MAX_NODE_DEPTH = 30;

/** Every legal move in a position, as UCI, or null if the FEN cannot be read (then nothing is filtered). */
export function legalMoves(fen: string): Set<string> | null {
  try {
    return new Set(new Chess(fen).moves({ verbose: true }).map((m) => m.from + m.to + (m.promotion ?? '')));
  } catch {
    return null;
  }
}

/**
 * `nnue`: switch on Stockfish's neural-network evaluation. This build ships with it off, and without it the engine
 * misjudges many tactics (a game review graded that way found well under half the blunders Lichess' analysis
 * finds). It is about half as fast per node. The game review turns it on; the play modes keep the speed they were
 * tuned at.
 */
export function createStockfishClient({ nnue = false }: { nnue?: boolean } = {}): StockfishClient {
  let worker: Worker | null = null;
  let ready = false;
  let lineBuf = '';
  let listeners: Array<(line: string) => void> = [];
  // UCI doesn't support overlapping position/go cycles on one engine
  // instance, and every registered listener sees every line (see
  // handleChunk below) — so two concurrent getBestMove() calls can cross-
  // wire replies: one call's listener grabs the OTHER call's "bestmove"
  // line, leaving the real reply for the first call unheard, which then
  // hangs until its own timeout (or forever, if something upstream doesn't
  // handle that rejection). Serializing every call through this queue
  // makes overlap structurally impossible regardless of caller behavior.
  let queue: Promise<void> = Promise.resolve();
  // MultiPV is a persistent UCI option on the engine instance, not a
  // per-search argument — only re-issue `setoption` when it actually
  // changes, otherwise every single-line getBestMove() after an analyze()
  // call would silently keep returning 2+ lines' worth of search effort.
  let currentMultiPv = 1;

  // Worker onmessage events aren't guaranteed to be exactly one UCI line
  // each — a single event can carry several newline-separated lines, or a
  // line can arrive split across events. Buffer and split defensively,
  // same as the offline child_process engine wrapper (scripts/_engine.ts)
  // already has to do for stdout chunking.
  function handleChunk(chunk: string) {
    lineBuf += chunk;
    let idx: number;
    while ((idx = lineBuf.indexOf('\n')) >= 0) {
      const line = lineBuf.slice(0, idx).trim();
      lineBuf = lineBuf.slice(idx + 1);
      if (line) for (const fn of listeners) fn(line);
    }
  }

  function send(cmd: string) {
    worker?.postMessage(cmd);
  }

  function onLine(handler: (line: string) => void): () => void {
    listeners.push(handler);
    return () => { listeners = listeners.filter((l) => l !== handler); };
  }

  function waitFor(test: (line: string) => boolean): Promise<string> {
    return new Promise((resolve) => {
      const off = onLine((line) => {
        if (test(line)) { off(); resolve(line); }
      });
    });
  }

  async function init(): Promise<void> {
    if (ready) return;
    worker = new Worker(nnue ? ANALYSIS_ENGINE_URL : ENGINE_URL);
    worker.onmessage = (e: MessageEvent) => {
      const data = typeof e.data === 'string' ? e.data : String(e.data ?? '');
      handleChunk(data.endsWith('\n') ? data : data + '\n');
    };
    send('uci');
    await waitFor((l) => l.trim() === 'uciok');
    send('setoption name Threads value 1');
    send('isready');
    await waitFor((l) => l.trim() === 'readyok');
    ready = true;
  }

  function getBestMove(fen: string, opts?: { movetimeMs?: number }): Promise<StockfishMoveResult> {
    // Chain onto the queue regardless of whether the previous call
    // succeeded or failed, so one rejected/timed-out search never wedges
    // every call after it.
    const run = queue.then(() => runSearch(fen, { ...opts, multipv: 1 }));
    queue = run.then(() => undefined, () => undefined);
    return run.then((lines) => lines[0] ?? { uci: '', cp: null, mate: null });
  }

  function analyze(
    fen: string,
    opts?: { movetimeMs?: number; multipv?: number; nodes?: number }
  ): Promise<StockfishLine[]> {
    const run = queue.then(() => runSearch(fen, opts));
    queue = run.then(() => undefined, () => undefined);
    return run;
  }

  async function runSearch(
    fen: string,
    opts?: { movetimeMs?: number; multipv?: number; nodes?: number }
  ): Promise<StockfishLine[]> {
    if (!worker || !ready) throw new Error('stockfish client not initialised — call init() first');

    const nodes = opts?.nodes;
    // A node budget takes as long as the device needs: the timeout allows a slow phone (10,000 nodes a second with
    // the network on) and the fixed cost of each search.
    const movetimeMs = nodes ? Math.ceil(nodes / 10) + 2000 : opts?.movetimeMs ?? DEFAULT_MOVETIME_MS;
    const multipv = Math.max(1, opts?.multipv ?? 1);
    if (multipv !== currentMultiPv) {
      send(`setoption name MultiPV value ${multipv}`);
      currentMultiPv = multipv;
    }
    // UCI scores are reported from the side-to-move's perspective — convert
    // to White-positive here (matching scripts/_engine.ts's convention) so
    // callers never have to think about whose turn triggered the search.
    const sideToMoveSign = fen.split(' ')[1] === 'b' ? -1 : 1;
    const byRank = new Map<number, StockfishLine>();
    // A search that overran its timeout still sends its result later, and without a check it would be taken as the
    // answer to the NEXT position, shifting every result after it by one. Only moves legal here are accepted.
    const legal = legalMoves(fen);
    const isOurs = (uci: string) => !legal || legal.has(uci);

    const bestMoveLine = await new Promise<string>((resolve, reject) => {
      const timeout = setTimeout(() => {
        off();
        // Tell the engine to finish now; its late answer is ignored by the next search's legality check.
        send('stop');
        reject(new Error('stockfish analyze timed out'));
      }, movetimeMs + RESPONSE_TIMEOUT_MS);

      const off = onLine((line) => {
        if (line.startsWith('info') && line.includes(' pv ')) {
          const pvMatch = /multipv (\d+)/.exec(line);
          const rank = pvMatch ? parseInt(pvMatch[1], 10) : 1;
          // Everything after " pv " to end of line is the full predicted
          // continuation, not just the first move — UCI puts pv last, so
          // no other field can follow it on the same info line.
          const pvListMatch = / pv (.+)$/.exec(line);
          const cpMatch = /score cp (-?\d+)/.exec(line);
          const mateMatch = /score mate (-?\d+)/.exec(line);
          const depthMatch = / depth (\d+)/.exec(line);
          if (pvListMatch) {
            const pv = pvListMatch[1].trim().split(/\s+/);
            const uci = pv[0];
            if (!isOurs(uci)) return;
            const cp = cpMatch ? sideToMoveSign * parseInt(cpMatch[1], 10) : null;
            const mate = mateMatch ? sideToMoveSign * parseInt(mateMatch[1], 10) : null;
            byRank.set(rank, { uci, cp, mate, pv, ...(depthMatch ? { depth: Number(depthMatch[1]) } : {}) });
          }
        }
        if (line.startsWith('bestmove')) {
          const move = line.split(/\s+/)[1] ?? '';
          if (move !== '(none)' && !isOurs(move)) return; // a late answer to an earlier search
          clearTimeout(timeout);
          off();
          resolve(line);
        }
      });

      send(`position fen ${fen}`);
      // The depth cap only matters next to a forced mate, where this build otherwise re-searches to depth 245 with
      // a fixed cost per depth and takes seconds over a few thousand nodes, past any movetime. The score is the same
      // mate either way. The analysis (network-on) engine caps timed searches too; the play modes keep their tuning.
      send(nodes ? `go nodes ${nodes} depth ${MAX_NODE_DEPTH}` : nnue ? `go movetime ${movetimeMs} depth ${MAX_NODE_DEPTH}` : `go movetime ${movetimeMs}`);
    });

    // When there's no legal move, UCI reports "bestmove (none)" — a
    // non-empty string that would otherwise slip past callers' `!uci`
    // no-legal-move checks and get sliced into garbage squares (e.g.
    // "(none)".slice(0, 2) === "(n"), silently failing to apply and
    // leaving the game stuck mid-turn. Normalize it to '' so it matches
    // what callers actually check for.
    const rawUci = bestMoveLine.split(/\s+/)[1] ?? '';
    const uci = rawUci === '(none)' ? '' : rawUci;

    const lines: StockfishLine[] = [];
    for (let rank = 1; rank <= multipv; rank++) {
      const line = byRank.get(rank);
      if (line) lines.push(line);
    }
    // Fall back to the bestmove UCI if no `info ... pv` line ever carried a
    // score (can happen on near-instant mate-in-1 searches) so callers
    // always get at least one line for a legal position.
    if (lines.length === 0) lines.push({ uci, cp: null, mate: null, pv: uci ? [uci] : [] });
    return lines;
  }

  function stop(): void {
    if (worker && ready) send('stop');
  }

  function newGame(): Promise<void> {
    const run = queue.then(async () => {
      if (!worker || !ready) return;
      send('ucinewgame');
      send('isready');
      await waitFor((l) => l.trim() === 'readyok');
    });
    queue = run.then(() => undefined, () => undefined);
    return run;
  }

  function destroy(): void {
    if (worker) {
      send('quit');
      worker.terminate();
      worker = null;
    }
    ready = false;
    listeners = [];
    currentMultiPv = 1;
  }

  return { init, getBestMove, analyze, stop, newGame, destroy };
}

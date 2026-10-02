/**
 * scripts/courses/lib/tablebase.mjs
 *
 * The single source of chess truth for the course-generation pipeline —
 * every "does this move keep the win?" / "which defense is most stubborn?"
 * question goes through here, never through an LLM's memory.
 *
 * Two backends behind the exact same `tablebase(fen)` shape, selected via
 * setTablebaseBackend():
 *   - 'remote' (default): the Lichess tablebase API. Used for the rook
 *     endgame courses — Lucena etc. need DTZ (to rank defenses by "most
 *     stubborn"), and the local `3-4-5-wdl` set has no DTZ files.
 *   - 'local': a Stockfish instance probing the local Syzygy WDL tables
 *     (~/syzygy/3-4-5-wdl or $SYZYGY_PATH) — no network, no rate limit.
 *     For pawn-endgame courses (3-5 men, well within the local tables'
 *     coverage) this is preferred. `dtz` always comes back null (WDL-only
 *     tables); every dtz-based tie-break elsewhere in the pipeline already
 *     degrades gracefully to Stockfish's own move preference when dtz is
 *     null — see mainline.mjs/variants.mjs — so this is a safe swap, not
 *     a partial implementation.
 *
 * Every response is cached to disk (scripts/courses/.tbcache.json) so a
 * re-run of the pipeline costs nothing once the cache is warm.
 */

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { homedir } from 'node:os';
import { Chess } from 'chess.js';

const TABLEBASE_URL = 'https://tablebase.lichess.ovh/standard';
const CACHE_PATH = 'scripts/courses/.tbcache.json';
const MIN_INTERVAL_MS = 60;
const SF_PATH = process.env.STOCKFISH_PATH || '/opt/homebrew/bin/stockfish';
const SYZYGY_PATH = process.env.SYZYGY_PATH || `${homedir()}/syzygy/3-4-5-wdl`;

let cache = Object.create(null);
if (existsSync(CACHE_PATH)) {
  try { cache = JSON.parse(readFileSync(CACHE_PATH, 'utf-8')); } catch { cache = Object.create(null); }
}
let lastCall = 0;
let hits = 0;
let misses = 0;
let backend = 'remote';

export function setTablebaseBackend(mode) {
  if (mode !== 'remote' && mode !== 'local') throw new Error(`unknown tablebase backend: ${mode}`);
  backend = mode;
}

export function tbStats() { return { hits, misses, cached: Object.keys(cache).length, backend }; }

export function saveTbCache() {
  try { writeFileSync(CACHE_PATH, JSON.stringify(cache)); } catch { /* ignore */ }
}

/** Kills the local Syzygy Stockfish process, if one was spawned — call at
 * the end of a script using the 'local' backend so node can exit cleanly. */
export function quitTablebase() {
  if (localUci) { localUci.quit(); localUci = null; }
}

// ── local Syzygy backend ──────────────────────────────────────────────
// Same respawn/timeout-guarded UCI pattern as lib/stockfish.mjs and
// scripts/generate-hold-the-draw-pool.mjs's own local prober.
function makeUci(path, initCmds, { name = 'sf', searchTimeoutMs = 8000 } = {}) {
  let proc = null, rl = null, waiters = [], ready = null, generation = 0;
  function spawnProc() {
    generation++;
    const gen = generation;
    proc = spawn(path, [], { stdio: ['pipe', 'pipe', 'ignore'] });
    rl = createInterface({ input: proc.stdout });
    rl.on('line', (line) => {
      for (let i = waiters.length - 1; i >= 0; i--) {
        if (waiters[i].test(line)) waiters.splice(i, 1)[0].resolve(line);
      }
    });
    proc.on('exit', () => {
      if (gen !== generation) return;
      const dead = waiters; waiters = [];
      for (const w of dead) w.reject?.(new Error(`${name} died`));
      proc = null;
    });
    ready = (async () => {
      for (const cmd of initCmds) proc.stdin.write(cmd + '\n');
      proc.stdin.write('isready\n');
      await new Promise((resolve) => waiters.push({ test: (l) => l.trim() === 'readyok', resolve }));
    })();
  }
  const send = (cmd) => { try { proc?.stdin.write(cmd + '\n'); } catch { /* dead */ } };
  const waitFor = (test) => new Promise((resolve, reject) => waiters.push({ test, resolve, reject }));
  async function ensure() { if (!proc) spawnProc(); await ready; }
  async function search(cmds) {
    await ensure();
    let cp = null, mate = null, bestLine = '';
    const collect = (line) => {
      if (line.startsWith('info') && line.includes(' score ')) {
        const m = /score (cp|mate) (-?\d+)/.exec(line);
        if (m) { if (m[1] === 'mate') { mate = +m[2]; cp = null; } else { cp = +m[2]; mate = null; } }
      }
      return false;
    };
    const collector = { test: collect, resolve: () => {}, reject: () => {} };
    waiters.push(collector);
    const done = waitFor((l) => l.startsWith('bestmove'));
    done.catch(() => {});
    for (const c of cmds) send(c);
    let timer;
    try {
      bestLine = await Promise.race([
        done,
        new Promise((_, rej) => { timer = setTimeout(() => rej(new Error(`${name} search timeout`)), searchTimeoutMs); }),
      ]);
    } catch (e) {
      try { proc?.kill('SIGKILL'); } catch { /* ignore */ }
      proc = null; generation++;
      const dead = waiters; waiters = [];
      for (const w of dead) w.reject?.(e);
      throw e;
    } finally {
      clearTimeout(timer);
      const i = waiters.indexOf(collector);
      if (i !== -1) waiters.splice(i, 1);
    }
    return { cp, mate, bestLine };
  }
  spawnProc();
  return { get ready() { return ensure(); }, search, quit() { generation++; try { send('quit'); } catch { /* ignore */ } try { proc?.kill(); } catch { /* ignore */ } } };
}

function classifyScore(cp, mate) {
  if (mate !== null) return mate > 0 ? 'win' : mate < 0 ? 'loss' : 'draw';
  if (cp === null) return null;
  if (cp >= 800) return 'win';
  if (cp <= -800) return 'loss';
  return 'draw';
}

let localUci = null;
function getLocalUci() {
  if (!localUci) {
    localUci = makeUci(
      SF_PATH,
      [
        'uci',
        'setoption name Threads value 1',
        'setoption name Hash value 64',
        `setoption name SyzygyPath value ${SYZYGY_PATH}`,
        'setoption name SyzygyProbeDepth value 1',
        'setoption name SyzygyProbeLimit value 5',
      ],
      { name: 'syzygy', searchTimeoutMs: 5000 },
    );
  }
  return localUci;
}

/** WDL from the side-to-move's own perspective at `fen`, or null on failure. */
async function localWdl(fen) {
  let res;
  try {
    res = await getLocalUci().search(['position fen ' + fen, 'go depth 1']);
  } catch {
    return null;
  }
  if (res.bestLine.includes('(none)')) {
    try { return new Chess(fen).isCheckmate() ? 'loss' : 'draw'; } catch { return 'draw'; }
  }
  return classifyScore(res.cp, res.mate);
}

async function localTablebase(fen) {
  const rootWdl = await localWdl(fen);
  if (rootWdl === null) return null;

  let chess;
  try { chess = new Chess(fen); } catch { return null; }

  const moves = [];
  for (const m of chess.moves({ verbose: true })) {
    const child = new Chess(fen);
    child.move(m);
    const childFen = child.fen();
    const category = child.isCheckmate()
      ? 'loss' // side to move after this move is checkmated -> this move won
      : child.isStalemate() || child.isDraw()
        ? 'draw'
        : await localWdl(childFen);
    moves.push({
      uci: m.from + m.to + (m.promotion || ''),
      san: m.san,
      category,
      dtz: null, // WDL-only local tables — every dtz consumer degrades gracefully to Stockfish preference when null
      zeroing: !!(m.captured || m.piece === 'p'),
      checkmate: child.isCheckmate(),
      stalemate: child.isStalemate(),
    });
  }

  return {
    category: rootWdl,
    dtz: null,
    checkmate: chess.isCheckmate(),
    stalemate: chess.isStalemate(),
    moves,
  };
}

// ── remote (Lichess API) backend ────────────────────────────────────────

async function remoteTablebase(fen) {
  const wait = MIN_INTERVAL_MS - (Date.now() - lastCall);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastCall = Date.now();

  let data = null;
  for (let attempt = 0; attempt < 5 && data === null; attempt++) {
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), 10000);
    try {
      const res = await fetch(`${TABLEBASE_URL}?fen=${encodeURIComponent(fen)}`, { signal: ctrl.signal });
      if (res.status === 429) {
        clearTimeout(to);
        await new Promise((r) => setTimeout(r, 1500 + 1000 * attempt));
        continue;
      }
      if (!res.ok) { clearTimeout(to); break; }
      data = await res.json();
    } catch {
      await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
    } finally {
      clearTimeout(to);
    }
  }
  misses++;

  const norm = data
    ? {
        category: data.category ?? null,
        dtz: data.dtz ?? null,
        checkmate: !!data.checkmate,
        stalemate: !!data.stalemate,
        moves: (data.moves ?? []).map((m) => ({
          uci: m.uci,
          san: m.san,
          category: m.category ?? null,
          dtz: m.dtz ?? null,
          zeroing: !!m.zeroing,
          checkmate: !!m.checkmate,
          stalemate: !!m.stalemate,
        })),
      }
    : null;
  return norm;
}

// ── dispatcher ───────────────────────────────────────────────────────────

/**
 * Look up one position. Returns:
 *   { category: 'win'|'draw'|'loss'|'cursed-win'|'blessed-loss',
 *     dtz: number|null,
 *     moves: [{ uci, san, category, dtz, zeroing, checkmate, stalemate }] }
 * or null on a lookup failure (network error, position not found).
 */
export async function tablebase(fen) {
  const key = fen.split(' ').slice(0, 4).join(' ');
  // A transient remote failure used to be cached as null forever, causing
  // every later build to fail instantly for that position. Retry null cache
  // entries so a temporary API error cannot poison subsequent runs.
  if (cache[key]) { hits++; return cache[key]; }

  misses++;
  const norm = backend === 'local' ? await localTablebase(fen) : await remoteTablebase(fen);
  cache[key] = norm;
  return norm;
}

/** Cursed-win/blessed-loss both mean "only wins/loses if the 50-move rule
 * is ignored" — for grading and move-selection purposes here, treat both
 * as NOT a decisive result (map to 'draw'-equivalent caution). */
export function isDecisiveWin(category) { return category === 'win'; }
export function isDecisiveLoss(category) { return category === 'loss'; }

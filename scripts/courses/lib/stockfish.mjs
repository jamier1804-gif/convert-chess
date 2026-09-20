/**
 * scripts/courses/lib/stockfish.mjs
 *
 * Native Stockfish, used ONLY to rank tablebase-verified candidate moves by
 * "which would a strong human/engine actually play" — never to decide
 * whether a move wins, draws, or loses (that's lib/tablebase.mjs's job).
 * Same respawn/timeout-guarded UCI wrapper pattern as
 * scripts/generate-hold-the-draw-pool.mjs.
 */

import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';

function makeUci(path, initCmds, { name = 'sf', searchTimeoutMs = 8000 } = {}) {
  let proc = null;
  let rl = null;
  let waiters = [];
  let ready = null;
  let generation = 0;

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
      const dead = waiters;
      waiters = [];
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

  async function ensure() {
    if (!proc) spawnProc();
    await ready;
  }

  /** Runs a search, collecting every `info ... multipv N ... pv <move> ...`
   * line seen along the way, keyed by multipv index (1 = best). Resolves on
   * `bestmove`. */
  async function searchMultiPv(cmds) {
    await ensure();
    const byIndex = new Map();
    const collect = (line) => {
      if (line.startsWith('info') && line.includes(' multipv ')) {
        const mpv = /multipv (\d+)/.exec(line);
        const pv = / pv (\S+)/.exec(line);
        if (mpv && pv) byIndex.set(+mpv[1], pv[1]);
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
      await Promise.race([
        done,
        new Promise((_, rej) => { timer = setTimeout(() => rej(new Error(`${name} search timeout`)), searchTimeoutMs); }),
      ]);
    } catch (e) {
      try { proc?.kill('SIGKILL'); } catch { /* ignore */ }
      proc = null;
      generation++;
      const dead = waiters; waiters = [];
      for (const w of dead) w.reject?.(e);
      throw e;
    } finally {
      clearTimeout(timer);
      const i = waiters.indexOf(collector);
      if (i !== -1) waiters.splice(i, 1);
    }
    const ordered = [...byIndex.keys()].sort((a, b) => a - b).map((k) => byIndex.get(k));
    return ordered; // best-first list of UCI moves Stockfish considered
  }

  spawnProc();
  return {
    get ready() { return ensure(); },
    searchMultiPv,
    quit() { generation++; try { send('quit'); } catch { /* ignore */ } try { proc?.kill(); } catch { /* ignore */ } },
  };
}

export function makeRanker(path, { multiPv = 12, depth = 16 } = {}) {
  const uci = makeUci(
    path,
    ['uci', 'setoption name Threads value 1', `setoption name MultiPV value ${multiPv}`],
    { name: 'ranker', searchTimeoutMs: 10000 },
  );
  return {
    ready: uci.ready,
    /** Best-first list of UCI moves Stockfish prefers from `fen`, up to `multiPv` deep. */
    async rank(fen) {
      try {
        return await uci.searchMultiPv(['position fen ' + fen, 'go depth ' + depth]);
      } catch {
        return [];
      }
    },
    quit: uci.quit,
  };
}

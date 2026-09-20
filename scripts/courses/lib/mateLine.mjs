/**
 * scripts/courses/lib/mateLine.mjs
 *
 * A bespoke main-line builder for forced-mate endgames with no pawn to
 * promote (Bishop and Knight Mate is the only course that needs this) —
 * buildGenericLine's dtz-based "prefer fastest / most stubborn" tiering
 * is useless here since the local Syzygy backend never returns a real
 * dtz, and unlike every other course, there's no promotion to serve as
 * a natural "done" signal: the ONLY valid completion is checkmate
 * itself.
 *
 * Bishop and Knight Mate is well-known to take up to 33 moves (66 plies)
 * with perfect play — comfortably under the 50-move rule's 100-ply cap,
 * but only if the line generator actually finds an efficient mate
 * rather than wandering. Since there's no local DTZ to lean on, the
 * attacker's move at each ply is chosen by asking Stockfish directly
 * for the shortest mate it can find among the WDL-verified winning
 * candidates (falling back to Stockfish's plain move preference only
 * when no mate score is available yet, e.g. many moves out).
 *
 * Independently of what the tablebase says (WDL tables don't know
 * about the 50-move counter at all), every line is verified via
 * chess.js's own authoritative rules: the position must never satisfy
 * isDraw() before the final position, and the final position must be
 * exactly isCheckmate() — a real, rules-engine-level 50-move-rule
 * safety net, not just a trust in the tablebase category.
 */

import { Chess } from 'chess.js';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { tablebase } from './tablebase.mjs';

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
    let cp = null, mate = null;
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
    let bestLine = '';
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
    const bmMatch = /bestmove (\S+)/.exec(bestLine);
    return { cp, mate, bestUci: bmMatch ? bmMatch[1] : null };
  }
  spawnProc();
  return { get ready() { return ensure(); }, search, quit() { generation++; try { send('quit'); } catch { /* ignore */ } try { proc?.kill(); } catch { /* ignore */ } } };
}

export function makeMateRanker(path, { depth = 24 } = {}) {
  const uci = makeUci(path, ['uci', 'setoption name Threads value 1'], { name: 'mate-ranker', searchTimeoutMs: 15000 });
  return {
    ready: uci.ready,
    /** cp>0/mate>0 always means "good for the side to move at `fen`". */
    async score(fen, d = depth) {
      try { return await uci.search(['position fen ' + fen, 'go depth ' + d]); } catch { return { cp: null, mate: null }; }
    },
    /** ONE deep search on `fen` itself — far cheaper than re-searching
     * every candidate move individually, so the depth budget can go
     * to the position that actually matters (this ply), not be spread
     * thin across every legal move. Returns { bestUci, mate } (mate is
     * plies-to-mate from `fen`'s side-to-move perspective, or null). */
    async bestMove(fen, d = depth) {
      try {
        const { bestUci, mate } = await uci.search(['position fen ' + fen, 'go depth ' + d]);
        return { bestUci, mate };
      } catch { return { bestUci: null, mate: null }; }
    },
    quit: uci.quit,
  };
}

function applyUci(fen, uci) {
  const chess = new Chess(fen);
  const mv = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci.length > 4 ? uci[4] : undefined });
  return mv ? { fen: chess.fen(), san: mv.san, mv } : null;
}

/**
 * Builds a forced-win line for a no-(promotable-)pawn win, using a
 * single deep Stockfish search per ply (not per candidate move — that
 * spreads the depth budget too thin to reliably find the technique
 * within a safe ply count) plus a real 50-move-rule safety net:
 * chess.js's own isDraw() must never fire before `isComplete(fen)`
 * does. White always attacks.
 *
 * `isComplete(fen, chess)` decides what counts as "done" — checkmate
 * for Bishop and Knight Mate, but for something like Queen vs Rook the
 * technique is usually considered complete once the rook is actually
 * won (leaving a trivial K+Q vs K), not necessarily once mate is
 * delivered. Defaults to checkmate.
 *
 * Returns { steps, finalFen, plies } or throws if `isComplete` never
 * fires within `maxPlies`, or if chess.js's own isDraw() ever fires
 * first.
 */
export async function buildForcedWinLine(startFen, mateRanker, log = () => {}, maxPlies = 80, isComplete = (fen, chess) => chess.isCheckmate()) {
  const steps = [];
  let fen = startFen;
  let ply = 0;

  if (isComplete(fen, new Chess(fen))) {
    throw new Error('start position is already complete — nothing to demonstrate');
  }

  while (ply < maxPlies) {
    const chessNow = new Chess(fen);
    if (chessNow.isDraw()) {
      throw new Error(`position became a draw (50-move/repetition/insufficient material) at ply ${ply} before the line completed — real 50-move-rule violation risk, aborting`);
    }
    const mover = chessNow.turn() === 'w' ? 'white' : 'black';
    ply++;

    const tb = await tablebase(fen);
    if (!tb) throw new Error(`tablebase lookup failed at ${fen}`);
    const expectedForMover = mover === 'white' ? 'win' : 'loss';
    if (tb.category !== expectedForMover) throw new Error(`position no longer matches expected result at ${fen} (category=${tb.category})`);

    const preservedChildCategory = mover === 'white' ? 'loss' : 'win';
    const preserving = tb.moves.filter((m) => m.category === preservedChildCategory || (mover === 'white' && m.checkmate));
    if (!preserving.length) throw new Error(`no move preserves the win at ${fen}`);

    // ONE deep search on the CURRENT position. If Stockfish's own top
    // choice happens to be outside the WDL-verified preserving set
    // (rare — would mean the engine's search missed something the
    // tablebase catches), fall back to the first preserving move as a
    // safety net rather than trusting an unverified move.
    const { bestUci } = await mateRanker.bestMove(fen);
    const preservingUcis = new Set(preserving.map((m) => m.uci));
    const chosenUci = bestUci && preservingUcis.has(bestUci) ? bestUci : preserving[0].uci;

    const applied = applyUci(fen, chosenUci);
    if (!applied) throw new Error(`could not apply chosen move ${chosenUci} to ${fen}`);

    steps.push({ ply, mover, uci: chosenUci, san: applied.san, fenBefore: fen, fenAfter: applied.fen, checkpointId: null, alternatives: tb.moves });
    log(`  ${ply}. ${mover === 'black' ? '... ' : ''}${applied.san}`);
    fen = applied.fen;

    const chessAfter = new Chess(fen);
    if (isComplete(fen, chessAfter)) { log('  line complete.'); break; }
    if (chessAfter.isDraw()) {
      throw new Error(`position became a draw immediately after ${applied.san} at ply ${ply} — 50-move-rule violation risk, aborting`);
    }
  }

  if (!isComplete(fen, new Chess(fen))) {
    throw new Error(`no completion reached within ${maxPlies} plies — dropping rather than shipping an incomplete line`);
  }

  return { steps, finalFen: fen, plies: steps.length };
}

/** Bishop and Knight Mate's original entry point — checkmate-only completion. */
export async function buildMateLine(startFen, mateRanker, log = () => {}, maxPlies = 80) {
  const result = await buildForcedWinLine(startFen, mateRanker, log, maxPlies, (fen, chess) => chess.isCheckmate());
  return { steps: result.steps, finalFen: result.finalFen, mateInPlies: result.plies };
}

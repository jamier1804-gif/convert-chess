/**
 * generate-hold-the-draw-pool.mjs
 *
 * Builds static/pools/hold-the-draw-pool.json for the Hold the Draw arcade
 * mode — the mirror image of Convert It's pool. Convert It mines positions
 * you're winning and must finish; this mines materially or visually difficult
 * positions that are objectively drawn, and that only stay drawn if the
 * defender finds a narrow sequence of accurate moves.
 *
 * DESIGN (why this is cheap enough to run overnight, not for a week):
 *   Every accepted position is verified against a tablebase, so "is this
 *   drawn?" and "which moves hold the draw?" are LOOKUPS, not deep
 *   searches. Two back ends (same normalised shape): a local Stockfish +
 *   Syzygy WDL prober (preferred — no network, no rate limit, capped at 5
 *   men) or the Lichess tablebase API (rate limited, up to 7 men). A
 *   separate Stockfish does exactly one job: the shallow "does this look
 *   lost?" eval for criterion 2.
 *
 * SELECTION — a position qualifies only if ALL hold:
 *   1. Objectively drawn for the side to move (tablebase verdict "draw").
 *      Also verified for the attacker-to-move position one ply earlier,
 *      when the source provides one.
 *   2. It has to present a real defensive burden: either the shallow eval
 *      reads worse than -1.0 for the defender, OR the defender is down at
 *      least a clean pawn of material. The stored signal must not be
 *      presented to users as a literal engine evaluation when it came from
 *      material deficit.
 *   3. Narrow draw: only a handful of legal defender moves hold and every
 *      other move loses (up to five in selected rook endings).
 *   4. Non-trivial: walking the optimal line, the defender must make at
 *      least MIN_ACCURATE (6) moves that each still require narrow defence
 *      before the position settles into an easy draw.
 *   5. Material total in [MIN_PIECES, MAX_PIECES].
 *
 * ARCHETYPES (the five that fit under ~5-7 pieces):
 *   philidor_rook_defence, passive_vs_active_rook, wrong_bishop_rook_pawn,
 *   stalemate_resource, pawn_ending_opposition.
 *   (fortress and opposite_coloured_bishops almost always need more men —
 *   left for a later, slower deep-search pass. Anything that fits no
 *   archetype cleanly is rejected.)
 *
 * SOURCES, in order: a synthetic seed grid of legal <=5-man positions
 * (--seed-grid, filtered hard by the tablebase); the [FEN] tags of the
 * curated rook-endgame studies (--studies); and streamed real games
 * (--pgn). All three run through the same five-criterion verify().
 *
 * The defender is normalised to White in every stored FEN, so the mode's
 * player always plays White — same simplification Convert It makes.
 *
 * RESUMABLE: progress (games scanned, accepted entries, rejection tallies,
 * tablebase cache) is checkpointed to scripts/.hold-the-draw-*.json every
 * CHECKPOINT_EVERY games and on SIGINT. Re-running picks up where it left
 * off. The output pool file is rewritten at every checkpoint too, so a
 * killed run never loses accepted positions.
 *
 * USAGE:
 *   # fast bootstrap from the curated rook-endgame studies only:
 *   node scripts/generate-hold-the-draw-pool.mjs --bootstrap \
 *     --studies ~/Downloads/lichess_study_rook-pawn-endgames_by_kuruchess_2023.09.22.pgn \
 *               ~/Downloads/lichess_study_rook-endgames-you-must-know_by_NoseKnowsAll_2021.10.10.pgn
 *
 *   # full unattended mine (studies + the 2013-01 rated-games dump):
 *   node scripts/generate-hold-the-draw-pool.mjs \
 *     --pgn ~/Downloads/lichess_db_standard_rated_2013-01.pgn \
 *     --studies ~/Downloads/lichess_study_rook-pawn-endgames_by_kuruchess_2023.09.22.pgn \
 *               ~/Downloads/lichess_study_rook-endgames-you-must-know_by_NoseKnowsAll_2021.10.10.pgn \
 *     --target 120
 *
 * OPTIONS:
 *   --pgn <path>          Streamed game dump to mine (optional).
 *   --studies <p...>      Lichess study PGN exports to pull [FEN] tags from.
 *   --seed-grid           Also run the synthetic <=5-man seed grid.
 *   --seed-limit <n>      Cap grid candidates considered (default 3500).
 *   --syzygy <path>       Local Syzygy WDL dir (auto-detects ~/syzygy/3-4-5-wdl).
 *   --out <path>          Output (default static/pools/hold-the-draw-pool.json)
 *   --stockfish <path>    Stockfish binary (default /opt/homebrew/bin/stockfish)
 *   --target <n>          Stop once the pool has this many entries (default 120)
 *   --per-archetype <n>   Soft cap per archetype (default 30)
 *   --max-games <n>       Stop after scanning this many games from --pgn
 *   --bootstrap           Skip --pgn even if given.
 *   --fresh               Ignore any existing checkpoint and start over.
 */

import { spawn } from 'node:child_process';
import { createReadStream, existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { Chess } from 'chess.js';

// ── args ─────────────────────────────────────────────────────────────────
const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const opt = (name, def = null) => {
  const i = args.indexOf(name);
  return i !== -1 && args[i + 1] ? args[i + 1] : def;
};
const optList = (name) => {
  const i = args.indexOf(name);
  if (i === -1) return [];
  const out = [];
  for (let j = i + 1; j < args.length && !args[j].startsWith('--'); j++) out.push(args[j]);
  return out;
};

const PGN_PATH = flag('--bootstrap') ? null : opt('--pgn');
const STUDY_PATHS = optList('--studies');
const OUT_PATH = opt('--out', 'static/pools/hold-the-draw-pool.json');
const SF_PATH = opt('--stockfish', '/opt/homebrew/bin/stockfish');
const TARGET = parseInt(opt('--target', '120'), 10);
const PER_ARCHETYPE = parseInt(opt('--per-archetype', '30'), 10);
const MAX_GAMES = opt('--max-games') ? parseInt(opt('--max-games'), 10) : Infinity;
const FRESH = flag('--fresh');
const SEED_GRID = flag('--seed-grid');
const SEED_LIMIT = parseInt(opt('--seed-limit', '3500'), 10);
// Local Syzygy WDL directory. When present, all tablebase probing is done
// locally through a dedicated Stockfish instance instead of the Lichess
// API — no rate limit, but capped at 5 men.
const SYZYGY_PATH =
  opt('--syzygy') ||
  [join(homedir(), 'syzygy', '3-4-5-wdl'), join(homedir(), 'syzygy')].find(
    (p) => existsSync(p) && existsSync(join(p, 'KPvK.rtbw')),
  ) ||
  null;

const CKPT_PATH = 'scripts/.hold-the-draw-checkpoint.json';
const TB_CACHE_PATH = 'scripts/.hold-the-draw-tbcache.json';

const SHALLOW_DEPTH = 10;
const LOOKS_LOST_CP = -100;      // defender-POV depth-10 eval must be below this
const MAX_SAVERS = 3;            // criterion 3 upper bound (most archetypes)
// Rook endings are the exception. The Philidor third-rank defence typically
// has 4-6 holding moves, not 1-3, so a flat MAX_SAVERS=3 rejected almost every
// rook position: a 121k-game mine produced 32 wrong-bishop and 34 stalemate
// entries but only THREE rook ones. Since rook endings are both the most
// common ending in practice and the most-requested drill, they get a wider
// ceiling — "5 of 20 legal moves hold" is still a real find-the-defence test.
const ROOK_ARCHETYPES = new Set(['philidor_rook_defence', 'passive_vs_active_rook']);
const MAX_SAVERS_ROOK = 5;
const maxSaversFor = (archetype) =>
  ROOK_ARCHETYPES.has(archetype) ? MAX_SAVERS_ROOK : MAX_SAVERS;
const MIN_LOSERS = 1;            // criterion 3: at least one other move must genuinely lose
const MIN_ACCURATE = 6;          // criterion 4
const WALK_MAX_PLIES = 40;       // safety bound on the non-triviality walk
const MIN_PIECES = 4;
// Capped to 5 when probing local 3-4-5 Syzygy; 7 against the Lichess API.
const MAX_PIECES = SYZYGY_PATH ? 5 : 7;
const PLY_LO = 24;               // ignore the opening when mining games
const CHECKPOINT_EVERY = 400;    // games
const TB_MIN_INTERVAL_MS = 70;  // polite rate limit for the Lichess API
const TB_CACHE_VERSION = 2;
const CHECKPOINT_VERSION = 2;

const TABLEBASE_URL = 'https://tablebase.lichess.ovh/standard';

// ── logging ──────────────────────────────────────────────────────────────
const rej = Object.create(null);
function reject(reason) { rej[reason] = (rej[reason] ?? 0) + 1; return null; }
function log(...a) { process.stderr.write(a.join(' ') + '\n'); }
function logRejections() {
  const rows = Object.entries(rej).sort((a, b) => b[1] - a[1]);
  log('  rejections:', rows.map(([k, v]) => `${k}=${v}`).join('  ') || '(none)');
}

// ── native Stockfish, respawn- and timeout-guarded ──────────────────────
// A long unattended run can't tolerate a Stockfish child that dies (or
// wedges) taking the whole pipeline down with it. This wrapper watches
// for an unexpected exit, re-spawns and re-initialises, and puts a hard
// timeout on every search — on a miss it kills the child, respawns, and
// rejects so the caller can treat that probe as "no data".
function makeUci(path, initCmds, { name = 'sf', searchTimeoutMs = 6000 } = {}) {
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
      if (gen !== generation) return; // an intentional respawn already moved on
      // Unexpected death: fail every pending waiter and respawn lazily on
      // next use.
      const dead = waiters;
      waiters = [];
      for (const w of dead) w.reject?.(new Error(`${name} died`));
      proc = null;
      log(`  [${name}] stockfish exited unexpectedly — will respawn`);
    });
    ready = (async () => {
      for (const cmd of initCmds) proc.stdin.write(cmd + '\n');
      proc.stdin.write('isready\n');
      await new Promise((resolve) => waiters.push({ test: (l) => l.trim() === 'readyok', resolve }));
    })();
  }

  const send = (cmd) => { try { proc?.stdin.write(cmd + '\n'); } catch { /* dead; caught below */ } };
  const waitFor = (test) =>
    new Promise((resolve, reject) => waiters.push({ test, resolve, reject }));

  async function ensure() {
    if (!proc) spawnProc();
    await ready;
  }

  // Runs a search: sends `cmds`, accumulates the last `score cp|mate`,
  // resolves when a `bestmove` line arrives. Rejects (and respawns) on
  // timeout or child death.
  async function search(cmds) {
    await ensure();
    let cp = null;
    let mate = null;
    let bestLine = '';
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
    done.catch(() => {}); // swallow the reject-on-respawn path; handled via Promise.race below
    for (const c of cmds) send(c);
    let timer;
    try {
      bestLine = await Promise.race([
        done,
        new Promise((_, rej) => { timer = setTimeout(() => rej(new Error(`${name} search timeout`)), searchTimeoutMs); }),
      ]);
    } catch (e) {
      // Kill + drop this generation; next ensure() respawns.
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
    return { cp, mate, bestLine };
  }

  spawnProc();
  return {
    get ready() { return ensure(); },
    search,
    quit() { generation++; try { send('quit'); } catch { /* ignore */ } try { proc?.kill(); } catch { /* ignore */ } },
  };
}

function makeEngine(path) {
  const uci = makeUci(path, ['uci', 'setoption name Threads value 1'], { name: 'eval', searchTimeoutMs: 8000 });
  return {
    ready: uci.ready,
    // White-positive centipawns (mate -> +/-100000). Returns 0 on a probe
    // failure — criterion 2 treats "couldn't tell" as "doesn't obviously
    // look lost", which just rejects the candidate rather than crashing.
    async evalWhiteCp(fen, depth = SHALLOW_DEPTH) {
      const sign = fen.split(' ')[1] === 'b' ? -1 : 1;
      try {
        const { cp, mate } = await uci.search(['position fen ' + fen, 'go depth ' + depth]);
        const v = mate !== null ? Math.sign(mate) * 100000 : (cp ?? 0);
        return sign * v;
      } catch {
        return 0;
      }
    },
    quit: uci.quit,
  };
}

// ── tablebase client ────────────────────────────────────────────────────
// Two back ends, same normalised shape ({ category, moves:[{uci,category}] }):
//   - LOCAL (preferred): a dedicated Stockfish instance with a Syzygy WDL
//     path. "Is this drawn?" and "which moves hold?" become instant local
//     probes — no network, no rate limit. Requires the 3-4-5 WDL tables
//     (~500 MB); positions are then capped at 5 men.
//   - REMOTE: the Lichess tablebase API, cached on disk and rate limited.
//     Fine for a slow run; gets throttled under sustained load.
// `category` for a move is the WDL verdict from the point of view of the
// side to move AFTER that move — exactly what the Lichess API returns —
// so a defender move that HOLDS reads as 'draw' and one that LOSES reads
// as 'win' (the attacker is now winning).
let tbCache = Object.create(null);
if (!FRESH && existsSync(TB_CACHE_PATH)) {
  try {
    const stored = JSON.parse(readFileSync(TB_CACHE_PATH, 'utf-8'));
    // Older flat caches have no provenance/version and have previously kept
    // stale WDL verdicts alive across generator fixes. Invalidate them rather
    // than trusting an exactness claim we can no longer establish.
    tbCache = stored?.version === TB_CACHE_VERSION && stored.positions
      ? stored.positions
      : Object.create(null);
  } catch { tbCache = Object.create(null); }
}
let tbLast = 0;
let tbHits = 0;
let tbMiss = 0;
let localProber = null;

function classifyScore(cp, mate) {
  if (mate !== null) return mate > 0 ? 'win' : mate < 0 ? 'loss' : 'draw';
  if (cp === null) return null;
  if (cp >= 800) return 'win';
  if (cp <= -800) return 'loss';
  return 'draw';
}

// A Stockfish instance dedicated to WDL probing against local Syzygy WDL
// tables. `wdl(fen)` returns 'win' | 'draw' | 'loss' from the side-to-
// move's own perspective, or null if the probe failed.
function makeSyzygyProber(path, syzygyPath) {
  const uci = makeUci(
    path,
    [
      'uci',
      'setoption name Threads value 1',
      'setoption name Hash value 64',
      `setoption name SyzygyPath value ${syzygyPath}`,
      'setoption name SyzygyProbeDepth value 1',
      'setoption name SyzygyProbeLimit value 5',
    ],
    { name: 'syzygy', searchTimeoutMs: 5000 },
  );
  return {
    ready: uci.ready,
    async wdl(fen) {
      let res;
      try {
        res = await uci.search(['position fen ' + fen, 'go depth 1']);
      } catch {
        return null;
      }
      if (res.bestLine.includes('(none)')) {
        try { return new Chess(fen).isCheckmate() ? 'loss' : 'draw'; } catch { return 'draw'; }
      }
      return classifyScore(res.cp, res.mate);
    },
    quit: uci.quit,
  };
}

async function tablebase(fen) {
  if (fen in tbCache) { tbHits++; return tbCache[fen]; }

  let norm = null;
  if (localProber) {
    tbMiss++;
    const rootWdl = await localProber.wdl(fen);
    if (rootWdl !== null) {
      let chess;
      try { chess = new Chess(fen); } catch { chess = null; }
      const moves = [];
      if (chess) {
        for (const m of chess.moves({ verbose: true })) {
          const child = new Chess(fen);
          child.move(m);
          const w = child.isCheckmate()
            ? 'win' // stm after the move is checkmated -> the move won
            : child.isStalemate() || child.isDraw()
              ? 'draw'
              : await localProber.wdl(child.fen());
          moves.push({ uci: m.from + m.to + (m.promotion || ''), category: w });
        }
      }
      norm = { category: rootWdl, dtz: null, moves };
    }
    tbCache[fen] = norm;
    return norm;
  }

  // Remote fallback.
  const wait = TB_MIN_INTERVAL_MS - (Date.now() - tbLast);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  tbLast = Date.now();
  let data = null;
  for (let attempt = 0; attempt < 4 && data === null; attempt++) {
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), 8000);
    try {
      const res = await fetch(`${TABLEBASE_URL}?fen=${encodeURIComponent(fen)}`, { signal: ctrl.signal });
      if (res.status === 429) { clearTimeout(to); await new Promise((r) => setTimeout(r, 1200 + 800 * attempt)); continue; }
      if (!res.ok) { clearTimeout(to); break; }
      data = await res.json();
    } catch {
      await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
    } finally {
      clearTimeout(to);
    }
  }
  tbMiss++;
  norm = data
    ? {
        category: data.category ?? null,
        dtz: data.dtz ?? null,
        moves: (data.moves ?? []).map((m) => ({ uci: m.uci, category: m.category ?? null, dtz: m.dtz ?? null })),
      }
    : null;
  tbCache[fen] = norm;
  return norm;
}

function saveTbCache() {
  try {
    writeFileSync(TB_CACHE_PATH, JSON.stringify({ version: TB_CACHE_VERSION, positions: tbCache }));
  } catch { /* ignore */ }
}

// ── board helpers ────────────────────────────────────────────────────────
const pieceCount = (fen) => (fen.split(' ')[0].match(/[a-zA-Z]/g) || []).length;

function materialCounts(chess) {
  const c = { w: { p: 0, n: 0, b: 0, r: 0, q: 0 }, b: { p: 0, n: 0, b: 0, r: 0, q: 0 } };
  for (const row of chess.board()) {
    for (const sq of row) {
      if (!sq || sq.type === 'k') continue;
      c[sq.color][sq.type]++;
    }
  }
  return c;
}

// Mirror colours + flip the board vertically so the side to move becomes
// White. Endgames have no castling; en-passant is dropped (never relevant
// to a tablebase verdict here). Returns a FEN string or null.
function mirrorToWhite(fen) {
  const turn = fen.split(' ')[1];
  return mirrorEnding(fen, turn === 'b');
}

// Apply a colour+rank flip (or not) then normalise. `doFlip` is decided
// ONCE from the candidate's own side-to-move and applied identically to
// the position and its one-ply-earlier predecessor, so the two boards
// stay consistent — flipping each independently by its own turn would
// mirror one and not the other (they have opposite sides to move).
function mirrorEnding(fen, doFlip) {
  try {
    const [placement, turn] = fen.split(' ');
    if (!doFlip) return normaliseEnding(fen);
    const flipped = placement
      .split('/')
      .reverse()
      .map((row) =>
        row
          .split('')
          .map((ch) => (/[a-z]/.test(ch) ? ch.toUpperCase() : /[A-Z]/.test(ch) ? ch.toLowerCase() : ch))
          .join(''),
      )
      .join('/');
    return normaliseEnding(`${flipped} ${turn === 'w' ? 'b' : 'w'} - - 0 1`);
  } catch {
    return null;
  }
}

// Strip castling / en-passant / clocks to a canonical "w - - 0 1" ending
// FEN and bounce it through chess.js to confirm legality.
function normaliseEnding(fen) {
  try {
    const [placement, turn] = fen.split(' ');
    const clean = `${placement} ${turn} - - 0 1`;
    const c = new Chess(clean);
    return c.fen();
  } catch {
    return null;
  }
}

function fenAfter(fen, uci) {
  try {
    const c = new Chess(fen);
    const mv = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci.length >= 5 ? uci[4] : 'q' });
    return mv ? c.fen() : null;
  } catch {
    return null;
  }
}

const positionKey = (fen) => fen.split(' ').slice(0, 4).join(' ');

// Recover the real game move connecting a predecessor to the verified root.
// Returning null unless the transition is unique prevents the live app from
// improvising a different, potentially non-drawing opening position.
function findOpeningMove(preFen, rootFen) {
  if (!preFen) return null;
  try {
    const target = positionKey(rootFen);
    const matches = [];
    const chess = new Chess(preFen);
    for (const move of chess.moves({ verbose: true })) {
      const child = new Chess(preFen);
      child.move(move);
      if (positionKey(child.fen()) === target) {
        matches.push(move.from + move.to + (move.promotion || ''));
      }
    }
    return matches.length === 1 ? matches[0] : null;
  } catch {
    return null;
  }
}

// Centipawn material deficit for the defender (White). Positive means
// White is down material. Kings excluded.
function defenderMaterialDeficitCp(fen) {
  let chess;
  try { chess = new Chess(fen); } catch { return 0; }
  const val = { p: 100, n: 300, b: 320, r: 500, q: 900 };
  let wt = 0;
  let bt = 0;
  for (const row of chess.board()) {
    for (const sq of row) {
      if (!sq || sq.type === 'k') continue;
      if (sq.color === 'w') wt += val[sq.type];
      else bt += val[sq.type];
    }
  }
  return bt - wt;
}

// ── archetype classifier (defender = White, side to move) ────────────────
function classifyArchetype(fen) {
  let chess;
  try { chess = new Chess(fen); } catch { return null; }
  const m = materialCounts(chess);
  const w = m.w;
  const b = m.b;
  const noMinors = w.n + w.b + b.n + b.b === 0;
  const noQueens = w.q + b.q === 0;

  // Pawn-only ending: kings and pawns, nobody has a piece. Defender (White)
  // is typically a pawn down or has the worse structure.
  if (noMinors && noQueens && w.r + b.r === 0 && w.p + b.p >= 1) {
    if (w.p <= b.p) return 'pawn_ending_opposition';
    return null;
  }

  // Rook endings: one rook each, no minors, no queens. Attacker (Black) is
  // up at least one pawn.
  if (noQueens && noMinors && w.r === 1 && b.r === 1 && b.p - w.p >= 1) {
    const pawns = squaresOf(chess, 'p');
    const blackPawns = pawns.filter((p) => p.color === 'b');
    // Philidor: exactly one extra pawn, still short of the 6th rank (rank
    // index >= 3 from Black's side means not yet deep) and defender still
    // has real space to set up the third-rank wall.
    if (b.p - w.p === 1 && b.p <= 2) {
      const mostAdvanced = Math.min(...blackPawns.map((p) => p.rankFromBlack));
      if (mostAdvanced >= 3) return 'philidor_rook_defence';
      return 'passive_vs_active_rook';
    }
    return 'passive_vs_active_rook';
  }

  // Wrong bishop + rook pawn: attacker (Black) has a bishop and at least
  // one rook-pawn (a- or h-file), defender (White) has no piece. Bishop is
  // "wrong" when it can't cover the pawn's promotion square colour.
  if (noQueens && w.n + w.b + w.r === 0 && b.b === 1 && b.n === 0 && b.r === 0 && b.p >= 1) {
    const pawns = squaresOf(chess, 'p').filter((p) => p.color === 'b');
    const rookPawns = pawns.filter((p) => p.file === 0 || p.file === 7);
    if (rookPawns.length === pawns.length && rookPawns.length >= 1) {
      const bishop = squaresOf(chess, 'b').find((x) => x.color === 'b');
      if (bishop) {
        // Black promotes on rank 1 (index 0). Promotion-square colour for
        // an a-pawn (file 0) is (0+0)%2; h-pawn (file 7) is (7+0)%2.
        const promoDark = rookPawns.some((p) => (p.file + 0) % 2 === 0);
        const bishopDark = (bishop.file + bishop.rank) % 2 === 0;
        if (promoDark !== bishopDark) return 'wrong_bishop_rook_pawn';
      }
    }
    return null;
  }

  // Stalemate resource: defender (White) is down heavy material (attacker
  // has a queen or rook, or two minors) with at most one piece of their
  // own, and the position is cramped enough that stalemate is the point.
  const defenderForce = w.p + w.n + w.b + w.r + w.q;
  const attackerHeavy = b.q >= 1 || b.r >= 1 || b.n + b.b >= 2;
  if (attackerHeavy && defenderForce <= 1) return 'stalemate_resource';

  return null;
}

// Squares of a given piece type with helper coords. rank/file are 0-7
// from White's side; rankFromBlack is 0 at Black's back rank.
function squaresOf(chess, type) {
  const out = [];
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const sq = board[r][f];
      if (sq && sq.type === type) {
        const rank = 7 - r; // chess.js board()[0] is rank 8
        out.push({ color: sq.color, file: f, rank, rankFromBlack: rank });
      }
    }
  }
  return out;
}

// ── the five-criterion verifier ─────────────────────────────────────────
// Given a defender-to-move FEN (already mirrored so defender = White) and
// the attacker-to-move FEN one ply before it, returns a pool entry or null.
async function verify(engine, fen, preFen, sourceUrl) {
  const pc = pieceCount(fen);
  if (pc < MIN_PIECES || pc > MAX_PIECES) return reject('piece-count');

  const archetype = classifyArchetype(fen);
  if (!archetype) return reject('no-archetype');

  // Criterion 1: objectively drawn for the side to move, here and one ply back.
  const root = await tablebase(fen);
  if (!root) return reject('tb-miss-root');
  if (root.category !== 'draw') return reject('not-drawn');
  if (preFen) {
    const pre = await tablebase(preFen);
    if (!pre) return reject('tb-miss-pre');
    if (pre.category !== 'draw') return reject('pre-not-drawn');
  }
  const openingMove = findOpeningMove(preFen, fen);
  if (preFen && !openingMove) return reject('pre-transition-mismatch');

  // Criterion 3: narrow draw. The ceiling is archetype-dependent — see
  // maxSaversFor / ROOK_ARCHETYPES.
  const saverCap = maxSaversFor(archetype);
  const savers = root.moves.filter((mv) => mv.category === 'draw').map((mv) => mv.uci);
  const losers = root.moves.filter((mv) => mv.category === 'win' || mv.category === 'cursed-win');
  if (savers.length + losers.length !== root.moves.length) return reject('ambiguous-move-cats');
  // "only a few moves hold and the rest lose" — the brief, per archetype.
  if (savers.length < 1 || savers.length > saverCap) return reject('draw-not-narrow');
  if (losers.length < MIN_LOSERS) return reject('too-many-savers');

  // Criterion 2: it has to LOOK lost. Two ways to qualify:
  //   (a) a shallow depth-10 search reads worse than -1.0 for the
  //       defender — the literal reading of the brief; or
  //   (b) the defender is down at least a clean pawn of material.
  // (b) exists because a modern NNUE eval already "knows" a bare KPK or
  // Philidor draw is 0.00 even at depth 2 — the shallow/deep gap the
  // brief assumes just doesn't exist for those under 7 pieces. But a
  // human down a pawn in a king-and-pawn ending very much reads it as
  // lost, which is the instructional point. shallow_eval is stored as the
  // more pessimistic of the real eval and a deficit-scaled stand-in, so
  // it's always <= -100 for an accepted entry (what the UI pill shows).
  const rawShallow = await engine.evalWhiteCp(fen);
  const deficitCp = defenderMaterialDeficitCp(fen);
  if (rawShallow >= LOOKS_LOST_CP && deficitCp < 100) return reject('does-not-look-lost');
  const shallow = Math.min(rawShallow, -Math.max(100, deficitCp));

  // Criterion 4: non-trivial depth. Walk the optimal line — defender plays
  // the first saving move, attacker plays the tablebase-best try — and
  // count how many defender turns still require narrow defence before the
  // position settles.
  const accurateRaw = await countAccurateMoves(fen, saverCap);
  if (accurateRaw < MIN_ACCURATE) return reject('too-shallow');
  // Cap what gets stored: past ~16 the difference is noise for a <=5-man
  // ending, and a huge number just inflates the round's time/move budget.
  const accurate = Math.min(accurateRaw, 16);

  const difficulty = clamp(
    0.5 * clamp((accurate - MIN_ACCURATE) / 12) + 0.5 * ((saverCap + 1 - savers.length) / saverCap),
  );
  const timeLimitSecs = Math.round((70 + difficulty * 90) / 5) * 5;
  const moveCap = Math.max(Math.round(30 + difficulty * 30), accurate + 12);

  return {
    archetype,
    fen,
    // Only a genuine attacker-to-move predecessor; null when the source
    // gave us a bare position (seed grid / study) and the mode should
    // just start the player defending immediately.
    preFen: preFen && preFen.split(' ')[1] === 'b' ? preFen : null,
    opening_move: openingMove,
    shallow_eval: shallow,
    deep_eval: 0,
    saving_moves: savers,
    drawn_by: 'tablebase',
    min_accurate_moves: accurate,
    source_game_url: sourceUrl ?? null,
    difficulty: round3(difficulty),
    timeLimitSecs,
    moveCap,
  };
}

async function countAccurateMoves(startFen, saverCap = MAX_SAVERS) {
  let fen = startFen;
  let count = 0;
  let wideStreak = 0;
  const seenWalk = new Set();
  for (let ply = 0; ply < WALK_MAX_PLIES; ply++) {
    if (pieceCount(fen) < MIN_PIECES) break;
    // A repeat means the defence has stabilised into a shuffle — the draw
    // is effectively secured, stop counting here rather than running the
    // walk out to WALK_MAX_PLIES and reporting an absurd move count.
    const key = fen.split(' ').slice(0, 2).join(' ');
    if (seenWalk.has(key)) break;
    seenWalk.add(key);
    const chess = new Chess(fen);
    if (chess.isGameOver()) break;
    const tb = await tablebase(fen);
    if (!tb || tb.category !== 'draw' || !tb.moves.length) break;
    const savers = tb.moves.filter((mv) => mv.category === 'draw');
    if (savers.length === 0) break; // defender is actually lost here
    // A defender turn counts toward "accurate moves needed" while the
    // drawing path is still narrow (<= MAX_SAVERS moves hold). A brief
    // widening doesn't end the count — two non-narrow turns in a row
    // means the position has genuinely settled.
    if (savers.length <= saverCap) {
      count++;
      wideStreak = 0;
    } else {
      wideStreak++;
      if (wideStreak >= 2) break;
    }
    const dNext = fenAfter(fen, savers[0].uci);
    if (!dNext) break;
    const aTb = await tablebase(dNext);
    if (!aTb || !aTb.moves.length) break;
    // Attacker plays its best try (Lichess sorts moves best-first for the
    // side to move; in a drawn position that's the most testing try).
    const aNext = fenAfter(dNext, aTb.moves[0].uci);
    if (!aNext) break;
    fen = aNext;
  }
  return count;
}

const clamp = (x) => Math.max(0, Math.min(1, x));
const round3 = (x) => Math.round(x * 1000) / 1000;

// ── study-PGN [FEN] extraction ──────────────────────────────────────────
function studyFens(paths) {
  const out = [];
  const seen = new Set();
  for (const path of paths) {
    if (!existsSync(path)) { log('  (study not found:', path + ')'); continue; }
    const text = readFileSync(path, 'utf-8');
    let chapter = null;
    for (const line of text.split('\n')) {
      let mm = /\[ChapterName "(.*)"\]/.exec(line);
      if (mm) { chapter = mm[1]; continue; }
      mm = /\[FEN "(.*)"\]/.exec(line);
      if (mm) {
        const fen = mm[1];
        const key = fen.split(' ').slice(0, 2).join(' ');
        if (!seen.has(key)) { seen.add(key); out.push({ fen, chapter }); }
      }
    }
  }
  return out;
}

// ── synthetic seed grids ────────────────────────────────────────────────
// Curated study positions are almost all ALREADY in the drawn defensive
// setup, so they read as "clearly a draw" to depth 10 and fail criterion
// 2. To bootstrap a shippable pool we instead enumerate wide grids of
// legal <=5-man positions per archetype and let the tablebase filter them
// down — the same verify() path every other source goes through, so the
// output is held to exactly the same standard.
const FILES = 'abcdefgh';
const sq = (f, r) => FILES[f] + (r + 1);

function* kingSquares(f, r) {
  for (let df = -1; df <= 1; df++)
    for (let dr = -1; dr <= 1; dr++) {
      if (!df && !dr) continue;
      const nf = f + df;
      const nr = r + dr;
      if (nf >= 0 && nf < 8 && nr >= 0 && nr < 8) yield [nf, nr];
    }
}

function tryFen(placementMap, turn) {
  const rows = [];
  for (let r = 7; r >= 0; r--) {
    let row = '';
    let empty = 0;
    for (let f = 0; f < 8; f++) {
      const p = placementMap[sq(f, r)];
      if (p) {
        if (empty) { row += empty; empty = 0; }
        row += p;
      } else empty++;
    }
    if (empty) row += empty;
    rows.push(row);
  }
  const fen = `${rows.join('/')} ${turn} - - 0 1`;
  try {
    const c = new Chess(fen);
    if (c.isGameOver()) return null;
    // Reject positions where the side NOT to move is in check — chess.js
    // will happily construct these but they're illegal, and feeding one
    // to Stockfish is a good way to make it fall over.
    const swap = new Chess(`${rows.join('/')} ${turn === 'w' ? 'b' : 'w'} - - 0 1`);
    if (swap.inCheck()) return null;
    return c.fen();
  } catch {
    return null;
  }
}

// Defender = White, White to move, no piece; Black has one non-rook pawn
// and its king. Tablebase decides which are the narrow opposition draws.
function* gridPawnOpposition() {
  for (let pf = 1; pf <= 6; pf++) {
    for (let pr = 2; pr <= 4; pr++) {
      for (const [bkf, bkr] of kingSquares(pf, pr)) {
        if (bkr === 0) continue;
        for (let wkf = Math.max(0, pf - 2); wkf <= Math.min(7, pf + 2); wkf++) {
          for (let wkr = 0; wkr <= 2; wkr++) {
            const m = {};
            m[sq(pf, pr)] = 'p';
            m[sq(bkf, bkr)] = 'k';
            m[sq(wkf, wkr)] = 'K';
            if (Object.keys(m).length !== 3) continue;
            const fen = tryFen(m, 'w');
            if (fen) yield fen;
          }
        }
      }
    }
  }
}

// Defender = White lone king; Black has a wrong-coloured bishop + a rook
// pawn. Grid the black king / white king around the relevant corner.
function* gridWrongBishop() {
  for (const pfile of [0, 7]) {
    const corner = pfile === 0 ? [0, 0] : [7, 0]; // a1 / h1 queening square
    for (let pr = 2; pr <= 5; pr++) {
      for (let bf = 0; bf < 8; bf++) {
        for (let br = 0; br < 8; br++) {
          const bishopDark = (bf + br) % 2 === 0;
          const promoDark = (pfile + 0) % 2 === 0;
          if (bishopDark === promoDark) continue; // only WRONG bishops
          for (const [bkf, bkr] of kingSquares(pfile, pr)) {
            for (const [wkf, wkr] of kingSquares(corner[0], corner[1])) {
              const m = {};
              m[sq(pfile, pr)] = 'p';
              m[sq(bf, br)] = 'b';
              m[sq(bkf, bkr)] = 'k';
              m[sq(wkf, wkr)] = 'K';
              if (Object.keys(m).length !== 4) continue;
              const fen = tryFen(m, 'w');
              if (fen) yield fen;
            }
          }
        }
      }
    }
  }
}

// Defender = White (K+R), Black has K+R+one pawn. Coarse grid — 6-man is
// still exact on the Lichess tables.
function* gridRookPawn() {
  const spots = [
    'a1', 'b1', 'e1', 'h1', 'a2', 'd2', 'f3', 'c3', 'e3', 'g1', 'a3', 'h3',
  ];
  for (let pf = 2; pf <= 5; pf++) {
    for (let pr = 2; pr <= 4; pr++) {
      for (const bk of ['e6', 'd6', 'f6', 'e5', 'd5', 'c6', 'g6']) {
        for (const wk of ['e1', 'd1', 'f1', 'e2', 'c1', 'g1']) {
          for (const br of spots) {
            for (const wr of ['h1', 'h2', 'a1', 'g1', 'h8', 'a8']) {
              const m = {};
              m[sq(pf, pr)] = 'p';
              m[bk] = 'k';
              m[wk] = 'K';
              m[br] = 'r';
              m[wr] = 'R';
              if (Object.keys(m).length !== 5) continue;
              const fen = tryFen(m, 'w');
              if (fen) yield fen;
            }
          }
        }
      }
    }
  }
}

function* seedGrids() {
  yield* gridPawnOpposition();
  yield* gridWrongBishop();
  yield* gridRookPawn();
}

// ── checkpoint / output ─────────────────────────────────────────────────
function loadCheckpoint() {
  if (FRESH || !existsSync(CKPT_PATH)) {
    return { gamesScanned: 0, accepted: [], seenPlacements: [], studyDone: false };
  }
  try {
    const c = JSON.parse(readFileSync(CKPT_PATH, 'utf-8'));
    if (c?.version !== CHECKPOINT_VERSION) {
      return { gamesScanned: 0, accepted: [], seenPlacements: [], studyDone: false };
    }
    const accepted = dedupeAccepted(c.accepted ?? []);
    return {
      gamesScanned: c.gamesScanned ?? 0,
      accepted,
      seenPlacements: [...new Set([
        ...(c.seenPlacements ?? []),
        ...accepted.map((entry) => entry.fen.split(' ')[0]),
      ])],
      studyDone: c.studyDone ?? false,
    };
  } catch {
    return { gamesScanned: 0, accepted: [], seenPlacements: [], studyDone: false };
  }
}

function dedupeAccepted(entries) {
  const unique = new Map();
  for (const entry of entries) {
    const key = positionKey(entry.fen);
    if (!unique.has(key)) unique.set(key, entry);
  }
  return [...unique.values()];
}

function writeOutput(accepted) {
  const withIds = dedupeAccepted(accepted).map((e, i) => ({ id: `${e.archetype}-${i}`, ...e }));
  mkdirSync(dirname(OUT_PATH), { recursive: true });
  writeFileSync(OUT_PATH, JSON.stringify(withIds));
}

function saveCheckpoint(state) {
  try {
    writeFileSync(
      CKPT_PATH,
      JSON.stringify({
        version: CHECKPOINT_VERSION,
        gamesScanned: state.gamesScanned,
        accepted: state.accepted,
        seenPlacements: [...state.seen],
        studyDone: state.studyDone,
      }),
    );
  } catch (e) {
    log('  (checkpoint write failed:', e.message + ')');
  }
  saveTbCache();
  writeOutput(state.accepted);
}

function archetypeCounts(accepted) {
  const c = Object.create(null);
  for (const e of accepted) c[e.archetype] = (c[e.archetype] ?? 0) + 1;
  return c;
}

// ── main ────────────────────────────────────────────────────────────────
async function main() {
  const resolvedPgn =
    PGN_PATH ||
    [join(homedir(), 'Downloads', 'lichess_db_standard_rated_2013-01.pgn')].find((p) => existsSync(p));

  const engine = makeEngine(SF_PATH);
  await engine.ready;
  log('Stockfish ready:', SF_PATH);

  if (SYZYGY_PATH) {
    localProber = makeSyzygyProber(SF_PATH, SYZYGY_PATH);
    await localProber.ready;
    log('Local Syzygy prober ready:', SYZYGY_PATH, `(pieces capped at ${MAX_PIECES})`);
  } else {
    log('No local Syzygy tables — using the Lichess tablebase API (rate limited).');
  }

  const ckpt = loadCheckpoint();
  const state = {
    gamesScanned: ckpt.gamesScanned,
    accepted: ckpt.accepted,
    seen: new Set(ckpt.seenPlacements),
    studyDone: ckpt.studyDone,
  };
  log(`Resuming: ${state.accepted.length} accepted, ${state.gamesScanned} games scanned, ${state.seen.size} positions seen`);

  let stopping = false;
  const onSig = () => {
    if (stopping) process.exit(1);
    stopping = true;
    log('\nSIGINT — checkpointing and exiting...');
    saveCheckpoint(state);
    engine.quit();
  if (localProber) localProber.quit();
    process.exit(0);
  };
  process.on('SIGINT', onSig);
  process.on('SIGTERM', onSig);

  const perArchOk = () => {
    const c = archetypeCounts(state.accepted);
    return (a) => (c[a] ?? 0) < PER_ARCHETYPE;
  };

  async function consider(fen, preFen, sourceUrl) {
    if (state.accepted.length >= TARGET) return;
    // Decide the colour/rank flip ONCE from the candidate's own side to
    // move, then apply it identically to the predecessor so both boards
    // describe the same game from White-defends's point of view.
    const doFlip = fen.split(' ')[1] === 'b';
    const mFen = mirrorEnding(fen, doFlip);
    if (!mFen) return reject('mirror-failed');
    const placement = mFen.split(' ')[0];
    if (state.seen.has(placement)) return reject('dup');
    state.seen.add(placement);
    const mPre = preFen ? mirrorEnding(preFen, doFlip) : null;

    const quickArch = classifyArchetype(mFen);
    if (!quickArch) return reject('no-archetype');
    if (!perArchOk()(quickArch)) return reject('archetype-full');

    const entry = await verify(engine, mFen, mPre, sourceUrl);
    if (entry) {
      state.accepted.push(entry);
      log(
        `  ✔ ${entry.archetype}  accurate=${entry.min_accurate_moves}  savers=${entry.saving_moves.length}  ` +
          `shallow=${(entry.shallow_eval / 100).toFixed(1)}  [${state.accepted.length}/${TARGET}]`,
      );
      if (state.accepted.length % 10 === 0) saveCheckpoint(state);
    }
  }

  // ── phase 0: synthetic seed grids ────────────────────────────────────
  if (SEED_GRID && !state.studyDone && state.accepted.length < TARGET) {
    log('\n=== seed grids ===');
    const all = [...seedGrids()];
    // Shuffle so a capped run samples every archetype/region, not just the
    // first grid's opening corner.
    for (let i = all.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [all[i], all[j]] = [all[j], all[i]];
    }
    const slice = all.slice(0, SEED_LIMIT);
    log(`  ${all.length} legal grid positions, considering ${slice.length}`);
    let n = 0;
    for (const fen of slice) {
      if (stopping || state.accepted.length >= TARGET) break;
      await consider(fen, null, 'seed-grid');
      if (++n % 25 === 0) log(`  heartbeat ${n}/${slice.length}  accepted=${state.accepted.length}  tb=${tbHits}h/${tbMiss}m`);
      if (n % 100 === 0) {
        saveCheckpoint(state);
        log(`  … ${n}/${slice.length} grid, ${state.accepted.length} accepted  ${JSON.stringify(archetypeCounts(state.accepted))}`);
        logRejections();
      }
    }
    saveCheckpoint(state);
    log(`  after seed grids: ${JSON.stringify(archetypeCounts(state.accepted))}`);
    logRejections();
  }

  // ── phase 1: curated studies ──────────────────────────────────────────
  if (STUDY_PATHS.length && !state.studyDone) {
    log('\n=== studies ===');
    const chapters = studyFens(STUDY_PATHS);
    log(`  ${chapters.length} unique study positions`);
    for (const { fen } of chapters) {
      if (state.accepted.length >= TARGET) break;
      // Study FENs are a single position with no prior ply — let the app's
      // engine choose the opening attacking move from the position itself.
      await consider(fen, null, 'study');
    }
    state.studyDone = true;
    saveCheckpoint(state);
    logRejections();
    log(`  after studies: ${JSON.stringify(archetypeCounts(state.accepted))}`);
  }

  // ── phase 2: mine real games ─────────────────────────────────────────
  if (resolvedPgn && existsSync(resolvedPgn) && state.accepted.length < TARGET) {
    log('\n=== mining', resolvedPgn, '===');
    const rl = createInterface({ input: createReadStream(resolvedPgn), crlfDelay: Infinity });

    let buf = [];
    let url = null;
    let sinceCkpt = 0;
    let gameIdx = 0;

    const flushGame = async () => {
      const movetext = buf.join(' ').trim();
      buf = [];
      const thisUrl = url;
      if (!movetext) return;
      gameIdx++;
      if (gameIdx <= state.gamesScanned) return; // already processed on a prior run
      state.gamesScanned = gameIdx;
      sinceCkpt++;

      const sans = movetext
        .replace(/\{[^}]*\}/g, ' ')       // { comments }
        .replace(/\$\d+/g, ' ')            // NAGs
        .replace(/\d+\.(\.\.)?/g, ' ')     // move numbers
        .replace(/[!?]/g, '')
        .trim()
        .split(/\s+/);
      const chess = new Chess();
      let prevFen = null;
      let ply = 0;
      for (const san of sans) {
        if (!san || san === '*' || /^(1-0|0-1|1\/2-1\/2)$/.test(san)) break;
        let mv;
        try { mv = chess.move(san.replace(/[+#]$/, '')); } catch { break; }
        if (!mv) break;
        ply++;
        const fen = chess.fen();
        const pc = pieceCount(fen);
        if (ply >= PLY_LO && pc >= MIN_PIECES && pc <= MAX_PIECES) {
          await consider(fen, prevFen, thisUrl);
          if (state.accepted.length >= TARGET) break;
        }
        prevFen = fen;
      }

      if (sinceCkpt >= CHECKPOINT_EVERY) {
        sinceCkpt = 0;
        saveCheckpoint(state);
        log(
          `  … ${state.gamesScanned} games, ${state.accepted.length} accepted, ` +
            `tb ${tbHits}h/${tbMiss}m  ${JSON.stringify(archetypeCounts(state.accepted))}`,
        );
        logRejections();
      }
    };

    for await (const line of rl) {
      if (stopping) break;
      if (line.startsWith('[Event ')) {
        await flushGame(); // boundary: process the game whose movetext just ended
      } else if (line.startsWith('[Site ')) {
        const m = /\[Site "(.*)"\]/.exec(line);
        url = m ? m[1] : null;
      } else if (!line.startsWith('[') && line.trim()) {
        buf.push(line.trim());
      }
      if (state.accepted.length >= TARGET) { log('  target reached.'); break; }
      if (state.gamesScanned >= MAX_GAMES) { log('  --max-games reached.'); break; }
    }
    if (!stopping) await flushGame(); // last game in the file
    rl.close();
  } else if (!STUDY_PATHS.length) {
    log('No --pgn and no --studies given; nothing to mine.');
  }

  saveCheckpoint(state);
  engine.quit();
  if (localProber) localProber.quit();
  log('\n=== done ===');
  log(`accepted ${state.accepted.length} entries -> ${OUT_PATH}`);
  log(`per archetype: ${JSON.stringify(archetypeCounts(state.accepted), null, 0)}`);
  logRejections();
  process.exit(0);
}

main().catch((e) => {
  log('FATAL', e && e.stack ? e.stack : String(e));
  process.exit(1);
});

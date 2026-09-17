/**
 * generate-convert-extra-pool.mjs
 *
 * Builds static/pools/convert-extra-pool.json — "convert it" positions for
 * PAWN and MINOR-PIECE endings, the two categories Finish It's own pool
 * doesn't cover.
 *
 * WHY A SEPARATE POOL. Finish It's four archetypes are deliberately all
 * rook/queen: its design brief says every position must give the defender a
 * real piece to fight with, explicitly "never a bare-piece walkover" (see
 * src/lib/endgame/convertIt.ts). A K+P vs K conversion is exactly the
 * walkover it excludes — so these entries must NOT go into
 * convert-it-pool.json or they'd break that mode's promise.
 *
 * But for the themed training session (/train?category=pawn) a pawn-ending
 * conversion is precisely the right drill: converting an extra pawn IS the
 * pawn-endgame skill. So they live in their own pool that only
 * src/lib/training/drills.ts reads.
 *
 * SELECTION — a position qualifies only if ALL hold:
 *   1. Tablebase WIN for White (the player) to move. Exact, not an eval.
 *   2. Non-trivial: walking the optimal line, White must make at least
 *      MIN_ACCURATE moves where only 1-3 moves preserve the win. A position
 *      where anything wins teaches nothing.
 *   3. At least one legal move actually throws the win (to a draw or loss),
 *      so there is something to get wrong.
 *   4. Material shape matches a wanted archetype (pawn-only, or one minor).
 *   5. Piece count in [MIN_PIECES, MAX_PIECES].
 *
 * The winner is normalised to White in every stored FEN, matching Convert It.
 *
 * USAGE
 *   node scripts/generate-convert-extra-pool.mjs --seed-grid
 *   node scripts/generate-convert-extra-pool.mjs --seed-grid --per-archetype 40
 *
 * OPTIONS
 *   --seed-grid           Run the synthetic seed grid (the only source today).
 *   --per-archetype <n>   Cap per archetype (default 35).
 *   --seed-limit <n>      Max candidate positions to test (default 30000).
 *   --stockfish <path>    Stockfish binary (default /opt/homebrew/bin/stockfish).
 *   --syzygy <path>       Syzygy WDL dir (auto-detected under ~/syzygy).
 *   --out <path>          Output file.
 *   --fresh               Ignore any existing output and start over.
 */

import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { homedir } from 'node:os';
import { Chess } from 'chess.js';

const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const opt = (n, d = null) => {
  const i = args.indexOf(n);
  return i !== -1 && args[i + 1] ? args[i + 1] : d;
};

const SF_PATH = opt('--stockfish', '/opt/homebrew/bin/stockfish');
const OUT_PATH = opt('--out', 'static/pools/convert-extra-pool.json');
const PER_ARCHETYPE = parseInt(opt('--per-archetype', '35'), 10);
const SEED_LIMIT = parseInt(opt('--seed-limit', '30000'), 10);
const SEED_GRID = flag('--seed-grid');
const SYZYGY_PATH =
  opt('--syzygy') ||
  [join(homedir(), 'syzygy', '3-4-5-wdl'), join(homedir(), 'syzygy')].find(
    (p) => existsSync(p) && existsSync(join(p, 'KPvK.rtbw')),
  ) ||
  null;

const MIN_PIECES = 4;
const MAX_PIECES = 5;          // local 3-4-5 Syzygy
const MIN_ACCURATE = 4;        // criterion 2
const MAX_WINNERS = 3;         // "only 1-3 moves keep the win"
const WALK_MAX_PLIES = 40;

const log = (...a) => console.log(...a);
const clamp = (n, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
const round3 = (n) => Math.round(n * 1000) / 1000;
const pieceCount = (fen) => (fen.split(' ', 1)[0].match(/[a-zA-Z]/g) ?? []).length;

// ── UCI plumbing (same shape as the hold-the-draw miner) ────────────────
function makeUci(path, boot, { name, searchTimeoutMs = 5000 }) {
  const proc = spawn(path, [], { stdio: ['pipe', 'pipe', 'ignore'] });
  let buf = '';
  const waiters = [];
  proc.stdout.on('data', (d) => {
    buf += d.toString();
    let i;
    while ((i = buf.indexOf('\n')) !== -1) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      for (const w of [...waiters]) if (w.test(line)) { waiters.splice(waiters.indexOf(w), 1); w.done(line); }
      if (line.startsWith('info') && waiters.length) waiters[0].info?.(line);
    }
  });
  const send = (s) => proc.stdin.write(s + '\n');
  const until = (test, info) =>
    new Promise((res, rej) => {
      const t = setTimeout(() => rej(new Error(`${name} timeout`)), searchTimeoutMs);
      waiters.push({ test, info, done: (l) => { clearTimeout(t); res(l); } });
    });
  const ready = (async () => { for (const b of boot) send(b); send('isready'); await until((l) => l === 'readyok'); })();
  return {
    ready,
    async search(cmds) {
      let cp = null, mate = null;
      const p = until((l) => l.startsWith('bestmove'), (l) => {
        const mm = l.match(/score mate (-?\d+)/); const cm = l.match(/score cp (-?\d+)/);
        if (mm) { mate = parseInt(mm[1], 10); cp = null; } else if (cm) { cp = parseInt(cm[1], 10); mate = null; }
      });
      for (const c of cmds) send(c);
      const best = await p;
      return { bestLine: best, cp, mate };
    },
    quit: () => { try { send('quit'); proc.kill(); } catch { /* already gone */ } },
  };
}

/** WDL from White-to-move perspective of `fen`'s side to move. */
function classifyScore(cp, mate) {
  if (mate !== null) return mate > 0 ? 'win' : 'loss';
  if (cp === null) return null;
  if (cp > 0) return 'win';
  if (cp < 0) return 'loss';
  return 'draw';
}

function makeProber(path, syzygyPath) {
  const uci = makeUci(path, [
    'uci', 'setoption name Threads value 1', 'setoption name Hash value 64',
    `setoption name SyzygyPath value ${syzygyPath}`,
    'setoption name SyzygyProbeDepth value 1', 'setoption name SyzygyProbeLimit value 5',
  ], { name: 'syzygy' });
  return {
    ready: uci.ready,
    async wdl(fen) {
      let res;
      try { res = await uci.search(['position fen ' + fen, 'go depth 1']); } catch { return null; }
      if (res.bestLine.includes('(none)')) {
        try { return new Chess(fen).isCheckmate() ? 'loss' : 'draw'; } catch { return 'draw'; }
      }
      return classifyScore(res.cp, res.mate);
    },
    quit: uci.quit,
  };
}

let prober = null;
const cache = Object.create(null);

/** Root WDL + per-move WDL (from the mover's POV), Syzygy-exact. */
async function tablebase(fen) {
  if (fen in cache) return cache[fen];
  const root = await prober.wdl(fen);
  if (root === null) { cache[fen] = null; return null; }
  let chess;
  try { chess = new Chess(fen); } catch { cache[fen] = null; return null; }
  const moves = [];
  for (const m of chess.moves({ verbose: true })) {
    const c = new Chess(fen);
    c.move(m);
    const childFen = c.fen();
    // Child WDL is from the OPPONENT's POV — invert for the mover.
    const child = await prober.wdl(childFen);
    if (child === null) continue;
    const mover = child === 'win' ? 'loss' : child === 'loss' ? 'win' : 'draw';
    moves.push({ uci: m.from + m.to + (m.promotion ?? ''), category: mover, fen: childFen });
  }
  const out = { category: root, moves };
  cache[fen] = out;
  return out;
}

// ── archetypes ──────────────────────────────────────────────────────────
function materialCounts(chess) {
  const m = { w: { p: 0, n: 0, b: 0, r: 0, q: 0 }, b: { p: 0, n: 0, b: 0, r: 0, q: 0 } };
  for (const row of chess.board()) for (const sq of row) if (sq && sq.type !== 'k') m[sq.color][sq.type]++;
  return m;
}

/**
 * Only the two shapes Finish It's pool is missing. Anything with a rook or
 * queen is rejected — that's already covered, and mixing it in here would
 * duplicate content.
 */
function classifyArchetype(fen) {
  let chess;
  try { chess = new Chess(fen); } catch { return null; }
  const { w, b } = materialCounts(chess);
  if (w.r + b.r + w.q + b.q > 0) return null;

  const minors = w.n + w.b + b.n + b.b;
  // Pawn ending: kings and pawns only, White up at least one pawn.
  if (minors === 0 && w.p + b.p >= 1) {
    return w.p > b.p ? 'pawn-ending-conversion' : null;
  }
  // Minor-piece ending: White has exactly one minor, Black has none.
  if (w.n + w.b === 1 && b.n + b.b === 0) return 'minor-ending-conversion';
  return null;
}

// ── verification ────────────────────────────────────────────────────────
const rejects = Object.create(null);
const reject = (why) => { rejects[why] = (rejects[why] ?? 0) + 1; return null; };

async function verify(fen) {
  const pc = pieceCount(fen);
  if (pc < MIN_PIECES || pc > MAX_PIECES) return reject('piece-count');

  const archetype = classifyArchetype(fen);
  if (!archetype) return reject('no-archetype');

  const root = await tablebase(fen);
  if (!root) return reject('tb-miss');
  if (root.category !== 'win') return reject('not-winning');

  // Criterion 3: something must actually be throwable away.
  const winners = root.moves.filter((m) => m.category === 'win');
  const throwers = root.moves.filter((m) => m.category !== 'win');
  if (!winners.length) return reject('no-winning-move');
  if (!throwers.length) return reject('anything-wins');
  if (winners.length > MAX_WINNERS) return reject('win-not-narrow');

  // Criterion 2: walk the optimal line and count how many White turns stay
  // narrow before the win becomes trivial.
  const accurate = await countAccurateMoves(fen);
  if (accurate < MIN_ACCURATE) return reject('too-shallow');

  const difficulty = clamp(
    0.5 * clamp((accurate - MIN_ACCURATE) / 10) +
    0.5 * ((MAX_WINNERS + 1 - winners.length) / MAX_WINNERS),
  );
  return {
    type: archetype,
    fen,
    // The player always moves first here — these are built positions with no
    // natural predecessor, so /train lands straight on them.
    preFen: null,
    startCp: 100000,
    winning_moves: winners.map((m) => m.uci),
    min_accurate_moves: accurate,
    difficulty: round3(difficulty),
    timeLimitSecs: Math.round((60 + difficulty * 60) / 5) * 5,
    moveCap: Math.max(Math.round(24 + difficulty * 24), accurate + 10),
    source: 'seed-grid',
  };
}

async function countAccurateMoves(startFen) {
  let fen = startFen;
  let count = 0;
  const seen = new Set();
  for (let ply = 0; ply < WALK_MAX_PLIES; ply++) {
    if (pieceCount(fen) < MIN_PIECES) break;
    const key = fen.split(' ').slice(0, 2).join(' ');
    if (seen.has(key)) break;
    seen.add(key);
    let chess;
    try { chess = new Chess(fen); } catch { break; }
    if (chess.isGameOver()) break;

    const tb = await tablebase(fen);
    if (!tb || tb.category !== 'win' || !tb.moves.length) break;
    const winners = tb.moves.filter((m) => m.category === 'win');
    if (!winners.length) break;
    if (winners.length <= MAX_WINNERS) count++;

    // White plays a winning move; Black replies with its most stubborn try
    // (the one that keeps the most winning options open for us is the least
    // testing, so pick the opposite: fewest winners for White afterwards).
    const next = winners[0];
    const afterWhite = new Chess(next.fen);
    if (afterWhite.isGameOver()) break;
    const blackTb = await tablebase(next.fen);
    if (!blackTb || !blackTb.moves.length) break;
    let worst = null, worstCount = Infinity;
    for (const bm of blackTb.moves) {
      const t = await tablebase(bm.fen);
      if (!t || t.category !== 'win') continue;
      const n = t.moves.filter((m) => m.category === 'win').length;
      if (n < worstCount) { worstCount = n; worst = bm; }
    }
    if (!worst) break;
    fen = worst.fen;
  }
  return count;
}

// ── seed grids ──────────────────────────────────────────────────────────
const FILES = 'abcdefgh';
const sq = (f, r) => FILES[f] + r;

function tryFen(map, turn) {
  const rows = [];
  for (let r = 8; r >= 1; r--) {
    let row = '', empty = 0;
    for (let f = 0; f < 8; f++) {
      const p = map[sq(f, r)];
      if (p) { if (empty) { row += empty; empty = 0; } row += p; } else empty++;
    }
    if (empty) row += empty;
    rows.push(row);
  }
  const fen = `${rows.join('/')} ${turn} - - 0 1`;
  try {
    const c = new Chess(fen);
    // Reject positions where the side NOT to move is in check (illegal).
    const other = turn === 'w' ? 'b' : 'w';
    const probe = new Chess(fen.replace(` ${turn} `, ` ${other} `));
    if (probe.isCheck()) return null;
    if (c.isGameOver()) return null;
    return fen;
  } catch {
    return null;
  }
}

/** K+P(+P) vs K(+P) — the core "convert the extra pawn" shapes. */
function* gridPawn() {
  const wkSpots = ['e4', 'd4', 'e3', 'c3', 'f3', 'd5', 'e5'];
  const bkSpots = ['e6', 'd6', 'f6', 'e7', 'd7', 'c6', 'g6', 'e8'];
  for (let pf = 0; pf < 8; pf++) {
    for (let pr = 2; pr <= 6; pr++) {
      for (const wk of wkSpots) {
        for (const bk of bkSpots) {
          // K+P vs K
          const a = {}; a[sq(pf, pr)] = 'P'; a[wk] = 'K'; a[bk] = 'k';
          if (Object.keys(a).length === 3) { const f = tryFen(a, 'w'); if (f) yield f; }
          // K+2P vs K+P (White a pawn up)
          for (let qf = 0; qf < 8; qf++) {
            if (qf === pf) continue;
            for (let br = 4; br <= 6; br++) {
              const b = {};
              b[sq(pf, pr)] = 'P'; b[sq(qf, 3)] = 'P'; b[sq(qf, br)] = 'p';
              b[wk] = 'K'; b[bk] = 'k';
              if (Object.keys(b).length !== 5) continue;
              const f = tryFen(b, 'w'); if (f) yield f;
            }
          }
        }
      }
    }
  }
}

/** K+minor+P vs K(+P) — bishop/knight conversions. */
function* gridMinor() {
  const wkSpots = ['e4', 'd4', 'e3', 'c4', 'f4'];
  const bkSpots = ['e6', 'd6', 'f6', 'e7', 'c7', 'g7', 'e8'];
  const minorSpots = ['c3', 'd3', 'f3', 'g4', 'b5', 'e2', 'c5', 'f5'];
  for (const piece of ['B', 'N']) {
    for (let pf = 0; pf < 8; pf++) {
      for (let pr = 3; pr <= 6; pr++) {
        for (const wk of wkSpots) {
          for (const bk of bkSpots) {
            for (const ms of minorSpots) {
              const a = {};
              a[sq(pf, pr)] = 'P'; a[ms] = piece; a[wk] = 'K'; a[bk] = 'k';
              if (Object.keys(a).length === 4) { const f = tryFen(a, 'w'); if (f) yield f; }
              // …vs a black pawn too (5 men)
              for (let bf = 0; bf < 8; bf++) {
                const b = {};
                b[sq(pf, pr)] = 'P'; b[ms] = piece; b[wk] = 'K'; b[bk] = 'k'; b[sq(bf, 5)] = 'p';
                if (Object.keys(b).length !== 5) continue;
                const f = tryFen(b, 'w'); if (f) yield f;
              }
            }
          }
        }
      }
    }
  }
}

function* seedGrids() { yield* gridPawn(); yield* gridMinor(); }

// ── main ────────────────────────────────────────────────────────────────
async function main() {
  if (!SYZYGY_PATH) { console.error('No Syzygy WDL directory found — this miner needs one.'); process.exit(1); }
  if (!SEED_GRID) { console.error('Nothing to do: pass --seed-grid.'); process.exit(1); }

  prober = makeProber(SF_PATH, SYZYGY_PATH);
  await prober.ready;
  log('Syzygy prober ready:', SYZYGY_PATH);

  const accepted = [];
  const counts = Object.create(null);
  const seen = new Set();
  let tested = 0;

  for (const fen of seedGrids()) {
    if (tested >= SEED_LIMIT) break;
    const key = fen.split(' ').slice(0, 2).join(' ');
    if (seen.has(key)) continue;
    seen.add(key);
    tested++;

    const arch = classifyArchetype(fen);
    if (!arch) { reject('no-archetype'); continue; }
    if ((counts[arch] ?? 0) >= PER_ARCHETYPE) { reject('archetype-full'); continue; }

    const entry = await verify(fen);
    if (!entry) continue;
    counts[entry.type] = (counts[entry.type] ?? 0) + 1;
    accepted.push(entry);
    if (accepted.length % 5 === 0) log(`  accepted ${accepted.length}`, JSON.stringify(counts));

    const full = Object.keys(counts).length === 2 &&
      Object.values(counts).every((n) => n >= PER_ARCHETYPE);
    if (full) break;
  }

  const withIds = accepted.map((e, i) => ({ id: `${e.type}-${i}`, ...e }));
  mkdirSync(dirname(OUT_PATH), { recursive: true });
  writeFileSync(OUT_PATH, JSON.stringify(withIds));
  log('\n=== done ===');
  log(`tested ${tested} candidates -> ${withIds.length} entries -> ${OUT_PATH}`);
  log('per archetype:', JSON.stringify(counts));
  log('rejections:', Object.entries(rejects).map(([k, v]) => `${k}=${v}`).join('  '));
  prober.quit();
}

main().catch((e) => { console.error(e); prober?.quit(); process.exit(1); });

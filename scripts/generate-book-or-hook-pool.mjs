/**
 * generate-book-or-hook-pool.mjs
 *
 * Pre-generates the entire Book or Hook pool offline from the Lichess
 * Opening Explorer (masters database) — no live explorer calls at runtime,
 * same static-pool convention as endgame-rush-pool.json and
 * pattern-hunter-pool.json. If the explorer service goes down again, the
 * mode keeps working.
 *
 * As of March 2026 the explorer requires a Bearer token (anonymous access
 * was removed after a DDoS) — set LICHESS_API_TOKEN in .env. This script
 * reads .env itself (no dotenv dependency) rather than relying on the
 * caller to have sourced it.
 *
 * THROTTLING IS NOT OPTIONAL. This traffic is attributable to a real
 * account via the token — one request in flight at a time, a real delay
 * between requests, exponential backoff (with jitter) on 429. Do not
 * parallelise this script.
 *
 * Traversal: a bounded random walk through the masters opening tree from
 * the start position. At each node, recurse into the most popular reply
 * (the "mainline" path) and, with a fixed probability, also branch into a
 * less-popular reply (to pick up sidelines/obscurity for later rounds).
 * Every node with >=2 statistically meaningful candidate moves becomes a
 * decision point. Bounded by --maxDepth (plies) and --maxNodes (total API
 * calls) so a run has a predictable, respectful call budget.
 *
 * Candidate selection per decision point: score every qualifying move by
 * (wins-for-the-mover + 0.5*draws) / total. The correct answer is the
 * highest-scoring move with a real sample size; distractors are other
 * popular-looking moves with a meaningfully worse score (so the choice
 * isn't a coin flip between two similarly-good tries).
 *
 * The "why" explanation is a template/heuristic tagger (piece development,
 * center control, repeated piece moves, castling, king safety) run against
 * the actual move sequence — no LLM, deterministic, same convention as
 * generate_position_eval_v5.py's explain_* functions.
 *
 * Run:
 *   node scripts/generate-book-or-hook-pool.mjs
 *
 * OPTIONS:
 *   --out          Output JSON path      (default: static/book-or-hook-pool.json)
 *   --maxDepth     Max plies from start  (default: 16)
 *   --maxNodes     Total API call budget (default: 500)
 *   --minGames     Min games for a move to qualify as a candidate (default: 20)
 *   --delayMs      Delay between requests (default: 1800)
 */

import { readFileSync, writeFileSync, existsSync } from 'fs';
import { Chess } from 'chess.js';

function loadEnvToken() {
  if (process.env.LICHESS_API_TOKEN) return process.env.LICHESS_API_TOKEN;
  if (!existsSync('.env')) return null;
  const line = readFileSync('.env', 'utf8')
    .split('\n')
    .find((l) => l.startsWith('LICHESS_API_TOKEN='));
  return line ? line.slice('LICHESS_API_TOKEN='.length).trim() : null;
}

const TOKEN = loadEnvToken();
if (!TOKEN) {
  console.error('LICHESS_API_TOKEN not set (checked env and .env). Aborting — will not call the explorer without it.');
  process.exit(1);
}

const args = process.argv.slice(2);
const get = (flag, def) => {
  const i = args.indexOf(flag);
  return i !== -1 ? args[i + 1] : def;
};

const OUT = get('--out', 'static/book-or-hook-pool.json');
const MAX_DEPTH = parseInt(get('--maxDepth', '12'));
const MAX_NODES = parseInt(get('--maxNodes', '450'));
const MIN_GAMES = parseInt(get('--minGames', '20'));
const DELAY_MS = parseInt(get('--delayMs', '1800'));
const SIDELINE_BRANCH_PROB = 0.35;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Lichess's explorer UCI field uses Chess960-style castling notation (king
// takes its own rook: e1a1/e1h1/e8a8/e8h8) even for standard chess, but
// chess.js wants the two-square king move (e1c1/e1g1/...). Crashed the
// first full run on move 23 (a real O-O-O deep in a Sicilian) — normalize
// before ever calling chess.move(), and never let one bad move take down
// an hours-long throttled job.
const CASTLE_UCI_FIX = {
  e1a1: 'e1c1', e1h1: 'e1g1', e8a8: 'e8c8', e8h8: 'e8g8',
};
function normalizeUci(uci) {
  return CASTLE_UCI_FIX[uci] ?? uci;
}
function safeApplyUci(chess, uci) {
  const fixed = normalizeUci(uci);
  try {
    return chess.move({ from: fixed.slice(0, 2), to: fixed.slice(2, 4), promotion: fixed[4] });
  } catch {
    return null;
  }
}

// ── Throttled explorer fetch — single-flight, fixed delay, backoff on 429 ──
let callCount = 0;
async function fetchExplorer(fen) {
  if (callCount > 0) await sleep(DELAY_MS);
  callCount++;

  let attempt = 0;
  let backoff = 5000;
  for (;;) {
    const url = `https://explorer.lichess.ovh/masters?fen=${encodeURIComponent(fen)}`;
    let res;
    try {
      res = await fetch(url, { headers: { Authorization: `Bearer ${TOKEN}` } });
    } catch (e) {
      attempt++;
      if (attempt > 5) throw new Error(`Explorer fetch failed after retries: ${e.message}`);
      console.error(`  network error, backing off ${backoff}ms (attempt ${attempt})`);
      await sleep(backoff + Math.random() * 1000);
      backoff = Math.min(backoff * 2, 120000);
      continue;
    }
    if (res.status === 429) {
      attempt++;
      if (attempt > 6) throw new Error('Explorer still 429 after repeated backoff — stopping to protect the account.');
      console.error(`  429 — backing off ${backoff}ms (attempt ${attempt})`);
      await sleep(backoff + Math.random() * 1000);
      backoff = Math.min(backoff * 2, 120000);
      continue;
    }
    if (!res.ok) throw new Error(`Explorer HTTP ${res.status} for ${fen}`);
    return res.json();
  }
}

// ── Heuristic move-type tag — deterministic, no LLM ────────────────────────
// A purely structural description (what kind of move this is) can't tell
// two center-pawn-pushes apart on quality — that's what the stats-led
// sentence in explainCandidate() is for. This just supplies the second,
// flavour clause.
// pathFromSquares: origin squares of every move already played in this
// specific line (root -> this position), used to detect "moved the same
// piece twice" without needing a full game history object.
function moveTypeTag(fenBefore, uci, pathFromSquares) {
  const chess = new Chess(fenBefore);
  const fixed = normalizeUci(uci);
  const from = fixed.slice(0, 2);
  const to = fixed.slice(2, 4);
  const pieceBefore = chess.get(from);
  const captured = chess.get(to);
  const mover = safeApplyUci(chess, uci);
  if (!mover) return null;

  const isCastle = mover.flags.includes('k') || mover.flags.includes('q');
  const centerSquares = new Set(['d4', 'd5', 'e4', 'e5']);
  const nearCenterSquares = new Set(['c3', 'c4', 'c5', 'c6', 'f3', 'f4', 'f5', 'f6']);
  const pieceMovedBefore = pathFromSquares.has(from);
  const startRank = pieceBefore?.color === 'w' ? '1' : '8';
  const wasOnStartSquare = pieceBefore?.type !== 'p' && from[1] === startRank;

  if (isCastle) return 'castles, getting the king to safety';
  if (captured) return 'wins material outright';
  if (pieceMovedBefore && pieceBefore?.type !== 'p') return `moves the same ${pieceName(pieceBefore.type)} again, losing time`;
  if (pieceBefore?.type !== 'p' && wasOnStartSquare) return `develops the ${pieceName(pieceBefore.type)}`;
  if (pieceBefore?.type === 'p' && centerSquares.has(to)) return 'grabs a full share of the center';
  if (pieceBefore?.type === 'p' && nearCenterSquares.has(to)) return 'stakes a flexible central claim';
  if (pieceBefore?.type === 'p' && (to[0] === 'g' || to[0] === 'h') && to[1] !== startRank) return 'loosens the kingside pawn shield';
  return null;
}

// Primary clause is always the real ground truth we have — the score —
// so two structurally-similar moves (e.g. two center pawn pushes) are
// still distinguishable by why one is actually better here.
function explainCandidate(fenBefore, m, isCorrect, pathFromSquares) {
  const pct = Math.round(m.score * 100);
  const tag = moveTypeTag(fenBefore, m.uci, pathFromSquares);
  const lead = isCorrect
    ? `Scores best here (${pct}% for the side to move, ${m.total.toLocaleString()} games)`
    : `Only ${pct}% for the side to move (${m.total.toLocaleString()} games)`;
  return tag ? `${lead} — ${tag}.` : `${lead}.`;
}

function pieceName(t) {
  return { n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king', p: 'pawn' }[t] ?? 'piece';
}

// ── Candidate scoring ───────────────────────────────────────────────────
function scoreForMover(m, moverIsWhite) {
  const total = m.white + m.draws + m.black;
  if (total === 0) return null;
  const winsForMover = moverIsWhite ? m.white : m.black;
  return (winsForMover + 0.5 * m.draws) / total;
}

function buildDecisionPoint(fen, explorerData, pathFromSquares) {
  const chess = new Chess(fen);
  const moverIsWhite = chess.turn() === 'w';
  const total = explorerData.white + explorerData.draws + explorerData.black;

  // Absolute floor plus a proportional one (a % of the node's total games)
  // — early-opening nodes have hundreds of thousands of games, so a fixed
  // small number lets statistical noise (a 60-game fluke) get crowned
  // "correct" over an actual 180,000-game main line. Deeper/rarer nodes
  // have far fewer total games overall, so a pure percentage would starve
  // them of any qualifying moves — hence both floors, whichever is higher.
  const correctMinGames = Math.max(300, Math.round(total * 0.02));
  const distractorMinGames = Math.max(MIN_GAMES, Math.round(total * 0.005));

  const qualifying = (explorerData.moves ?? [])
    .map((m) => ({ ...m, total: m.white + m.draws + m.black, score: scoreForMover(m, moverIsWhite) }))
    .filter((m) => m.score !== null);

  const correctCandidates = qualifying.filter((m) => m.total >= correctMinGames);
  if (correctCandidates.length === 0) return null;
  correctCandidates.sort((a, b) => b.score - a.score);
  const best = correctCandidates[0];

  // Distractors: real, played-often-enough-to-look-plausible moves with a
  // meaningful score gap from the best — avoids both "obviously terrible
  // move nobody would pick" and "coin flip between two similarly-good tries."
  const distractorPool = qualifying
    .filter((m) => m.uci !== best.uci && m.total >= distractorMinGames && best.score - m.score >= 0.08)
    .sort((a, b) => b.total - a.total); // most popular wrong tries first — the ones that "look right"

  if (distractorPool.length === 0) return null;
  const distractors = distractorPool.slice(0, 3);

  const candidates = [best, ...distractors]
    .map((m) => ({
      uci: m.uci,
      san: m.san,
      white: m.white,
      draws: m.draws,
      black: m.black,
      averageRating: m.averageRating,
      why: explainCandidate(fen, m, m.uci === best.uci, pathFromSquares),
    }));
  // Shuffle so the correct answer isn't always listed first.
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }

  return {
    fen,
    sideToMove: moverIsWhite ? 'w' : 'b',
    totalGames: total,
    ply: fen.includes(' ') ? null : null, // filled by caller
    candidates,
    correctUci: best.uci,
  };
}

// ── Traversal ───────────────────────────────────────────────────────────
async function main() {
  const startFen = new Chess().fen();
  const decisionPoints = [];
  const seenFens = new Set();

  // Queue of { fen, ply, pathFromSquares (Set) } — BFS, not DFS. This was
  // the actual bug behind both low-yield runs: with a stack (LIFO), even a
  // wide branch factor at each node just piles more siblings up UNEXPLORED
  // while the algorithm tunnels down whichever branch it pushed last, all
  // the way to MAX_DEPTH, before ever coming back for them — widening
  // branching without switching to a queue made the second full run *worse*
  // (10 decision points vs the first run's 19) because it queued even more
  // branches that then never got reached before the node budget ran out.
  // BFS processes ply-0 children before any ply-1 grandchildren, which is
  // what "spread across many openings" actually requires.
  const queue = [{ fen: startFen, ply: 0, pathFromSquares: new Set() }];

  while (queue.length && callCount < MAX_NODES) {
    const { fen, ply, pathFromSquares } = queue.shift();
    if (ply >= MAX_DEPTH) continue;
    const placement = fen.split(' ')[0];
    if (seenFens.has(placement)) continue;
    seenFens.add(placement);

    console.error(`[${callCount}/${MAX_NODES}] ply ${ply}: ${fen}`);
    let data;
    try {
      data = await fetchExplorer(fen);
    } catch (e) {
      console.error(`  giving up on this branch: ${e.message}`);
      continue;
    }

    if (!data.moves || data.moves.length === 0) continue;

    // A single malformed position must never take down an hours-long
    // throttled job (see the castling-notation crash this caught on the
    // first full run) — isolate per-node work and keep going.
    try {
      const dp = buildDecisionPoint(fen, data, pathFromSquares);
      if (dp) { dp.ply = ply; decisionPoints.push(dp); }
    } catch (e) {
      console.error(`  skipping decision point at this node: ${e.message}`);
    }

    // Checkpoint every 20 API calls so a crash doesn't waste already-spent,
    // rate-limited requests.
    if (callCount % 20 === 0) writeFileSync(OUT, JSON.stringify(decisionPoints));

    // Sort explorer moves by popularity for branch selection.
    const sorted = [...data.moves].sort((a, b) => (b.white + b.draws + b.black) - (a.white + a.draws + a.black));

    // Branch width: the first run's plain DFS (mainline + occasional
    // sideline) spent 193 calls diving down one narrow line and came back
    // with only 19 usable decision points — most of the budget went to
    // depth, not breadth, and deep/rare nodes rarely clear the significance
    // bar anyway. Root gets wide (every reasonable first move matters —
    // that's the whole opening tree), other nodes get top-2 always plus an
    // occasional 3rd, so the budget spreads across many openings instead of
    // one long line.
    const branchCount = ply === 0 ? Math.min(6, sorted.length) : (2 + (Math.random() < SIDELINE_BRANCH_PROB ? 1 : 0));
    for (let i = 0; i < branchCount && i < sorted.length; i++) {
      const cand = sorted[i];
      const chess = new Chess(fen);
      const mv = safeApplyUci(chess, cand.uci);
      if (!mv) continue;
      const nextPath = new Set(pathFromSquares);
      nextPath.add(normalizeUci(cand.uci).slice(0, 2));
      queue.push({ fen: chess.fen(), ply: ply + 1, pathFromSquares: nextPath });
    }
  }

  writeFileSync(OUT, JSON.stringify(decisionPoints));
  console.error(`\nMade ${callCount} explorer calls, kept ${decisionPoints.length} decision points -> ${OUT}`);
}

main().catch((e) => {
  console.error('FATAL:', e.message);
  process.exit(1);
});

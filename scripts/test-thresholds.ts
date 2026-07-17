#!/usr/bin/env npx tsx
/**
 * scripts/test-thresholds.ts
 *
 * Fetches Lichess games (with server-side evals) for a username and reports
 * how many moves of each annotation type get flagged under the current thresholds.
 *
 * Usage:
 *   npx tsx scripts/test-thresholds.ts <username> [numGames=50]
 *
 * Requires games to have been analyzed on Lichess (cloud evals).
 * Tip: run a batch analysis on lichess.org first if you see few evals.
 */

const [,, username = 'error_no_username', numGamesArg = '50'] = process.argv;
const numGames = Number(numGamesArg);

// ── Win probability (identical formula to browser code) ────────────────────

function winChance(cp: number): number {
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
}

function evalToNormCp(e: { eval?: number; mate?: number }): number {
  if (e.mate !== undefined) return e.mate > 0 ? 10000 : -10000;
  return e.eval ?? 0;
}

// ── Thresholds — edit these to experiment ─────────────────────────────────

const INACCURACY_THRESHOLD = 3;
const MISTAKE_THRESHOLD    = 10;
const BLUNDER_THRESHOLD    = 20;
const GOOD_THRESHOLD       = 10;
const BRILLIANT_THRESHOLD  = 20;
const SKIP_HALF_MOVES      = 8;  // skip first 4 full moves

// ── Types ──────────────────────────────────────────────────────────────────

type Annot = 'brilliant' | 'good' | 'inaccuracy' | 'mistake' | 'blunder' | 'none';

interface Analysis { eval?: number; mate?: number; best?: string }
interface LichessGame {
  id: string;
  players: {
    white: { user?: { name: string } };
    black: { user?: { name: string } };
  };
  analysis?: Analysis[];
}

// ── Classification (mirrors deepAnalyse in +page.svelte) ──────────────────

// Lichess omits `best` when the played move IS the top engine move.
function classify(winChange: number, isUserMove: boolean, playedBest: boolean): Annot {
  if (isUserMove) {
    if (winChange >= BLUNDER_THRESHOLD)                    return 'blunder';
    if (winChange >= MISTAKE_THRESHOLD)                    return 'mistake';
    if (winChange >= INACCURACY_THRESHOLD)                 return 'inaccuracy';
    if (playedBest && winChange <= -BRILLIANT_THRESHOLD)   return 'brilliant';
    if (playedBest && winChange <= -GOOD_THRESHOLD)        return 'good';
  } else {
    if (winChange >= BLUNDER_THRESHOLD)    return 'blunder';
    if (winChange <= -BRILLIANT_THRESHOLD) return 'brilliant';
  }
  return 'none';
}

// ── Lichess API ────────────────────────────────────────────────────────────

async function fetchGames(user: string, max: number): Promise<LichessGame[]> {
  const url =
    `https://lichess.org/api/games/user/${user}` +
    `?max=${max}&evals=true&clocks=false&opening=false&pgnInJson=true`;
  const res = await fetch(url, { headers: { Accept: 'application/x-ndjson' } });
  if (!res.ok) throw new Error(`Lichess API ${res.status}: ${await res.text()}`);
  const text = await res.text();
  return text.trim().split('\n').filter(Boolean).map(l => JSON.parse(l));
}

// ── Report ─────────────────────────────────────────────────────────────────

function makeCounters(): Record<Annot, number> {
  return { brilliant: 0, good: 0, inaccuracy: 0, mistake: 0, blunder: 0, none: 0 };
}

function pct(n: number, total: number): string {
  return total > 0 ? `${((n / total) * 100).toFixed(1)}%` : '—';
}

function printTable(
  user: Record<Annot, number>, userTotal: number,
  opp:  Record<Annot, number>, oppTotal: number,
): void {
  const COL = 14;
  const annots: Annot[] = ['brilliant', 'good', 'inaccuracy', 'mistake', 'blunder', 'none'];
  console.log(
    'Annotation'.padEnd(COL) +
    'User moves'.padStart(10) + '%'.padStart(7) +
    '   ' +
    'Opp moves'.padStart(10) + '%'.padStart(7),
  );
  console.log('─'.repeat(52));
  for (const a of annots) {
    console.log(
      a.padEnd(COL) +
      String(user[a]).padStart(10) + pct(user[a], userTotal).padStart(7) +
      '   ' +
      String(opp[a]).padStart(10) + pct(opp[a], oppTotal).padStart(7),
    );
  }
  console.log('─'.repeat(52));
  console.log(
    'TOTAL'.padEnd(COL) +
    String(userTotal).padStart(10) + ''.padStart(7) +
    '   ' +
    String(oppTotal).padStart(10),
  );
}

// ── Main ───────────────────────────────────────────────────────────────────

async function main() {
  console.log(`\nFetching ${numGames} games for ${username} from Lichess…\n`);

  let games: LichessGame[];
  try {
    games = await fetchGames(username, numGames);
  } catch (e: any) {
    console.error('Fetch failed:', e.message);
    process.exit(1);
  }

  const withEvals = games.filter(g => g.analysis && g.analysis.length > 0);
  console.log(`Games fetched: ${games.length}  |  with evals: ${withEvals.length}\n`);
  if (withEvals.length === 0) {
    console.error(
      'No games have server-side evals. Request analysis on lichess.org first,\n' +
      'or try a username with more analyzed games.',
    );
    process.exit(1);
  }

  const userCounts = makeCounters();
  const oppCounts  = makeCounters();
  let userTotal = 0, oppTotal = 0;
  let gamesProcessed = 0;

  for (const game of withEvals) {
    const analysis = game.analysis!;
    const userColor =
      game.players.white.user?.name?.toLowerCase() === username.toLowerCase()
        ? 'white'
        : 'black';

    for (let i = 0; i < analysis.length; i++) {
      if (i < SKIP_HALF_MOVES) continue;

      const moveColor: 'white' | 'black' = i % 2 === 0 ? 'white' : 'black';
      const isUserMove = moveColor === userColor;

      const prev = i > 0 ? analysis[i - 1] : { eval: 0 };
      const cur  = analysis[i];

      // Both evals in white's-perspective centipawns; flip to moving-player's POV
      const evalBefore = evalToNormCp(prev);
      const evalAfter  = evalToNormCp(cur);
      const evalB = moveColor === 'white' ?  evalBefore : -evalBefore;
      const evalA = moveColor === 'white' ?  evalAfter  : -evalAfter;

      const winChange = winChance(evalB) - winChance(evalA);
      // Lichess omits `best` when the played move was the engine's top choice
      const playedBest = !cur.best;
      const annot = classify(winChange, isUserMove, playedBest);

      if (isUserMove) { userCounts[annot]++; userTotal++; }
      else            { oppCounts[annot]++;  oppTotal++;  }
    }
    gamesProcessed++;
  }

  console.log(`Processed ${gamesProcessed} games  |  ${userTotal + oppTotal} half-moves (after skipping opening)\n`);
  printTable(userCounts, userTotal, oppCounts, oppTotal);

  console.log('\nThresholds:');
  console.log(`  brilliant !!  win gain ≥ ${BRILLIANT_THRESHOLD}%`);
  console.log(`  good !        win gain ≥ ${GOOD_THRESHOLD}%`);
  console.log(`  inaccuracy ?! win drop ≥ ${INACCURACY_THRESHOLD}%`);
  console.log(`  mistake ?     win drop ≥ ${MISTAKE_THRESHOLD}%`);
  console.log(`  blunder ??    win drop ≥ ${BLUNDER_THRESHOLD}%\n`);
}

main().catch(console.error);

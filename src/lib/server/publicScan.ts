import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { pieceCount } from '$lib/import/endgame';
import { fetchRecentGames } from '$lib/import';
import { endgameLine } from '$lib/import/endgame';
import { walkCandidate, type EvalFen } from '$lib/import/blunderScan';
import type { EndgameSweepCandidate, Platform, RawGame } from '$lib/import/types';
import { classifyEndgame, type EndgameCategory } from '$lib/endgame/categories';
import { lichessTablebase, type TbResult } from '$lib/server/arcade/tablebase';
import type { PublicScanBreakdown, PublicScanExample, PublicScanReport, PublicScanWorst } from '$lib/publicScan/types';
import { isTimeScramble, playerRating } from '$lib/publicScan/signals';

const db = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});
type Db = Pick<typeof db, 'from'>;
const TABLE = 'public_scan_reports';
const CACHE_MS = 6 * 60 * 60 * 1000;
// Nothing verified (e.g. a tablebase outage) — don't let a dud report sit in
// the cache for 6h; a retry a few minutes later should get a real one.
const BRIEF_CACHE_MS = 10 * 60 * 1000;
// Version the key when the report evidence contract changes. Old report links
// still work; a fresh scan gets the updated evidence board.
const CACHE_PREFIX = 'v3';
const SPEEDS = ['bullet', 'blitz', 'rapid', 'classical'] as const;
// Public scans use a bounded budget, not a tablebase lookup for every ply in
// 100 games. The report counts only games with a confirmed exact verdict.
const MAX_ANALYSED_ENDGAMES = 30;
const MAX_TABLEBASE_LOOKUPS = 90;
const MAX_EVALUATION_MS = 24_000;
// Leaves time for in-flight 3s tablebase lookups to settle, plus the save.
const EVAL_DEADLINE_MARGIN_MS = 4_000;
const SCAN_WORKERS = 5;
const DEFAULT_SAVE_DELAYS_MS = [250, 1000];

function reportFromRow(row: any): PublicScanReport | null {
  const report = row?.report;
  return report && typeof report === 'object' && typeof report.id === 'string' ? report : null;
}

export async function cachedPublicScan(platform: Platform, username: string, dbClient: Db = db): Promise<PublicScanReport | null> {
  const cacheKey = `${CACHE_PREFIX}:${platform}:${username.trim().toLowerCase()}`;
  const { data, error } = await dbClient.from(TABLE).select('report, expires_at').eq('cache_key', cacheKey)
    .gt('expires_at', new Date().toISOString()).order('created_at', { ascending: false }).limit(1).maybeSingle();
  if (error) {
    // A flaky cache read is a miss, not a failed scan — fetch fresh instead.
    console.warn('[public-scan] cache read failed', error.message);
    return null;
  }
  return reportFromRow(data);
}

export async function publicScanById(id: string): Promise<PublicScanReport | null> {
  const { data, error } = await db.from(TABLE).select('report').eq('id', id).maybeSingle();
  if (error) throw new Error(`public scan read: ${error.message}`);
  return reportFromRow(data);
}

function categoryForSide(result: TbResult | null, playerToMove: boolean): 'win' | 'draw' | 'loss' | null {
  if (!result) return null;
  if (result.category === 'draw' || result.category === 'cursed-win' || result.category === 'blessed-loss') return 'draw';
  if (result.category === 'win') return playerToMove ? 'win' : 'loss';
  if (result.category === 'loss') return playerToMove ? 'loss' : 'win';
  return null;
}

export function tablebaseEval(
  playerColor: 'white' | 'black',
  lookup: (fen: string) => Promise<TbResult | null> = lichessTablebase,
): EvalFen {
  const cache = new Map<string, Promise<ReturnType<EvalFen> extends Promise<infer T> ? T : never>>();
  return (fen) => {
    let pending = cache.get(fen);
    if (!pending) {
      pending = (async () => {
        if (pieceCount(fen) > 7) return { cp: null, exact: false, uci: null };
        const tb = await lookup(fen);
        // Lichess's WDL result is for the side to move, but walkCandidate
        // compares consecutive positions from a FIXED player's perspective.
        // Without this inversion, every move swaps the meaning of 'win'.
        const sideToMove = fen.split(' ')[1] === 'b' ? 'black' : 'white';
        const outcome = categoryForSide(tb, sideToMove === playerColor);
        const cp = outcome === 'win' ? 100_000 : outcome === 'loss' ? -100_000 : outcome === 'draw' ? 0 : null;
        return { cp, exact: cp !== null, uci: tb?.moves?.[0]?.uci ?? null };
      })();
      cache.set(fen, pending);
    }
    return pending;
  };
}

async function analyseCandidate(candidate: EndgameSweepCandidate, evalFen: EvalFen) {
  let reachedWinning = false;
  let checked = false;
  let winningCategory: EndgameCategory = candidate.category;
  let winningExample: PublicScanExample | null = null;
  for (const move of candidate.line) {
    if (!move.byPlayer || pieceCount(move.fen) > 7) continue;
    const result = await evalFen(move.fen);
    if (result.exact) checked = true;
    if (result.exact && result.cp !== null && result.cp > 90_000) {
      reachedWinning = true;
      winningCategory = classifyEndgame(move.fen); // Actual proven position, not 12-piece entry
      winningExample = {
        fen: move.fen, playerColor: candidate.playerColor, category: winningCategory,
        sourceUrl: candidate.game.url, playedAt: candidate.game.playedAt,
        opponent: candidate.game.opponent ?? null,
      };
      break;
    }
  }
  if (!reachedWinning) return { checked, reachedWinning: false, category: winningCategory, worst: null as PublicScanWorst | null, example: null as PublicScanExample | null };
  if (candidate.playerResult === 'win') return { checked, reachedWinning: true, category: winningCategory, worst: null as PublicScanWorst | null, example: null as PublicScanExample | null };

  // The generic sweep stops after 20 PLAYER moves. Begin that budget at the
  // first exactly-verifiable player turn rather than waste it on >7 pieces.
  const firstExact = candidate.line.findIndex((move) => move.byPlayer && pieceCount(move.fen) <= 7);
  const tablebaseCandidate = firstExact >= 0
    ? { ...candidate, line: candidate.line.slice(firstExact) }
    : candidate;
  const walked = await walkCandidate(tablebaseCandidate, evalFen, evalFen);
  const finding = walked.finding;
  if (!finding || finding.bandBefore !== 'winning') return { checked, reachedWinning: true, category: winningCategory, worst: null as PublicScanWorst | null, example: winningExample };
  return {
    checked,
    reachedWinning: true,
    category: winningCategory,
    example: winningExample,
    worst: {
      fen: finding.fen,
      playerColor: candidate.playerColor,
      category: classifyEndgame(finding.fen),
      blunderSan: finding.blunderSan,
      bestMoveSan: finding.bestMoveSan,
      sourceUrl: candidate.game.url,
      playedAt: candidate.game.playedAt,
      opponent: candidate.game.opponent ?? null,
      droppedTo: finding.bandAfter === 'losing' ? 'loss' : 'draw',
    } satisfies PublicScanWorst,
  };
}

function newestFirst(a: PublicScanWorst, b: PublicScanWorst): number {
  const severity = (x: PublicScanWorst) => x.droppedTo === 'loss' ? 1 : 0;
  return severity(b) - severity(a)
    || Date.parse(b.playedAt ?? '') - Date.parse(a.playedAt ?? '');
}

/** The epoch-ms past which no new tablebase lookup may start. */
export function evaluationCutoff(launchedAt: number, deadline?: number): number {
  const budgetCutoff = launchedAt + MAX_EVALUATION_MS;
  return deadline === undefined ? budgetCutoff : Math.min(budgetCutoff, deadline - EVAL_DEADLINE_MARGIN_MS);
}

export async function buildPublicScanReport(
  platform: Platform,
  username: string,
  games: RawGame[],
  evalForPlayer?: (color: 'white' | 'black') => EvalFen,
  id = crypto.randomUUID(),
  now = new Date(),
  signal?: AbortSignal,
  deadline?: number,
): Promise<PublicScanReport> {
  // Bullet games and games the player didn't win with under 30 seconds left
  // are time scrambles, not technique: leave them out of the evidence.
  let skippedScrambles = 0;
  const candidates = games
    .map((game) => {
      const candidate = endgameLine(game, username);
      if (candidate && isTimeScramble(game, candidate.playerColor) && (game.speed === 'bullet' || candidate.playerResult !== 'win')) {
        skippedScrambles += 1;
        return null;
      }
      return candidate;
    })
    .filter((x): x is EndgameSweepCandidate => !!x)
    .filter((candidate) => candidate.line.some((move) => move.byPlayer && pieceCount(move.fen) <= 7))
    .slice(0, MAX_ANALYSED_ENDGAMES);

  // Requests share one cache/budget across both colours. On a slow or
  // rate-limited tablebase, unresolved positions stay UNKNOWN, never wins.
  // An injected evaluator is used by deterministic tests without network.
  const launchedAt = Date.now();
  const cutoff = evaluationCutoff(launchedAt, deadline);
  let lookupCount = 0;
  const lookupCache = new Map<string, Promise<TbResult | null>>();
  const boundedLookup = (fen: string): Promise<TbResult | null> => {
    if (signal?.aborted) return Promise.resolve(null);
    const cached = lookupCache.get(fen);
    if (cached) return cached;
    if (Date.now() >= cutoff || lookupCount >= MAX_TABLEBASE_LOOKUPS) {
      return Promise.resolve(null);
    }
    lookupCount++;
    const pending = lichessTablebase(fen);
    lookupCache.set(fen, pending);
    return pending;
  };
  const forPlayer = evalForPlayer ?? ((color: 'white' | 'black') => tablebaseEval(color, boundedLookup));
  const analyses: Array<{ candidate: EndgameSweepCandidate; checked: boolean; reachedWinning: boolean; category: EndgameCategory; worst: PublicScanWorst | null; example: PublicScanExample | null }> = [];
  let next = 0;
  async function worker() {
    while (next < candidates.length) {
      if (signal?.aborted) throw new Error('scan_timeout');
      const candidate = candidates[next++];
      analyses.push({ candidate, ...(await analyseCandidate(candidate, forPlayer(candidate.playerColor))) });
    }
  }
  await Promise.all(Array.from({ length: Math.min(SCAN_WORKERS, candidates.length) }, () => worker()));
  if (signal?.aborted) throw new Error('scan_timeout');

  const categories = new Map<EndgameCategory, { winning: number; missed: number }>();
  const worst: PublicScanWorst[] = [];
  const examples: PublicScanExample[] = [];
  for (const analysis of analyses) {
    if (!analysis.reachedWinning) continue;
    const bucket = categories.get(analysis.category) ?? { winning: 0, missed: 0 };
    bucket.winning += 1;
    if (analysis.candidate.playerResult !== 'win') bucket.missed += 1;
    categories.set(analysis.category, bucket);
    if (analysis.worst) worst.push(analysis.worst);
    if (analysis.example) examples.push(analysis.example);
  }
  const breakdown: PublicScanBreakdown[] = [...categories].map(([category, counts]) => ({ category, ...counts }))
    .sort((a, b) => b.missed - a.missed || b.winning - a.winning || a.category.localeCompare(b.category));
  const winningEndgames = breakdown.reduce((sum, x) => sum + x.winning, 0);
  const missedWins = breakdown.reduce((sum, x) => sum + x.missed, 0);
  return {
    id, platform, username, scannedAt: now.toISOString(), gamesScanned: games.length,
    // Only count games for which the tablebase actually RETURNED an exact
    // verdict, not those merely having <=7 pieces (lookups can fail).
    exactEndgamesChecked: analyses.filter((analysis) => analysis.checked).length,
    winningEndgames, missedWins, breakdown, worst: worst.sort(newestFirst)[0] ?? null,
    rating: playerRating(games, username),
    skippedScrambles,
    example: examples.sort((a, b) => (Date.parse(b.playedAt ?? '') || 0) - (Date.parse(a.playedAt ?? '') || 0))[0] ?? null,
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Insert the report row, retrying past flaky writes — a scan the player
 *  waited for must not vanish because one write blipped. */
async function saveReport(
  dbClient: Db,
  row: Record<string, unknown>,
  signal: AbortSignal | undefined,
  delaysMs: number[],
): Promise<void> {
  let lastMessage = '';
  for (let attempt = 0; ; attempt++) {
    const { error } = await dbClient.from(TABLE).insert(row);
    if (!error) return;
    lastMessage = error.message;
    if (signal?.aborted || attempt >= delaysMs.length) break;
    await sleep(delaysMs[attempt]);
  }
  console.error('[public-scan] save failed', lastMessage);
  throw new Error('scan_save_failed');
}

export interface CreatePublicScanOptions {
  /** Absolute epoch-ms by which the whole scan (including the save) must finish. */
  deadline?: number;
  fetchGames?: typeof fetchRecentGames;
  db?: Db;
  saveDelaysMs?: number[];
  evalForPlayer?: (color: 'white' | 'black') => EvalFen;
}

export async function createPublicScan(
  platform: Platform,
  username: string,
  signal?: AbortSignal,
  opts: CreatePublicScanOptions = {},
): Promise<PublicScanReport> {
  if (signal?.aborted) throw new Error('scan_timeout');
  const dbClient = opts.db ?? db;
  const fetchGames = opts.fetchGames ?? fetchRecentGames;
  const cached = await cachedPublicScan(platform, username, dbClient);
  if (cached) return cached;
  const games = await fetchGames(username, platform, [...SPEEDS], signal);
  if (signal?.aborted) throw new Error('scan_timeout');
  if (games.length === 0) throw new Error('no_games');
  const report = await buildPublicScanReport(
    platform, username, games, opts.evalForPlayer, undefined, undefined, signal, opts.deadline,
  );
  if (signal?.aborted) throw new Error('scan_timeout');
  const cacheKey = `${CACHE_PREFIX}:${platform}:${username.trim().toLowerCase()}`;
  const ttlMs = report.exactEndgamesChecked === 0 ? BRIEF_CACHE_MS : CACHE_MS;
  await saveReport(dbClient, {
    id: report.id,
    cache_key: cacheKey,
    platform,
    username,
    report,
    expires_at: new Date(Date.now() + ttlMs).toISOString(),
  }, signal, opts.saveDelaysMs ?? DEFAULT_SAVE_DELAYS_MS);
  return report;
}

// Lichess game fetch for the import pipeline.
//
// Uses the public game-export API — no OAuth needed for public games:
//   GET https://lichess.org/api/games/user/{username}
// with `Accept: application/x-ndjson`, one game JSON per line.
//
// VERIFIED CONSTRAINTS (probed 2026-09, docs:
// https://lichess.org/api#tag/Games/operation/apiGamesUser):
//   • A meaningful `User-Agent` header is REQUIRED — without it the endpoint
//     returns 404. Browser `fetch()` cannot set User-Agent, so this MUST run
//     server-side (a SvelteKit +server.ts route), not from the client.
//   • Max 1 concurrent request to this endpoint; bursts get a multi-minute
//     429 ("Please only run 1 request(s) at a time"). Call it sequentially.
//   • The path is `/api/games/user/{username}` — the legacy
//     `/api/user/{username}/games` is gone (HTML 404).

import type { RawGame, Speed, Termination } from './types';

const USER_AGENT = 'ConvertChess/0.1 (endgame trainer; +https://convertchess.com)';

const SPEEDS: readonly Speed[] = ['bullet', 'blitz', 'rapid', 'classical', 'correspondence'];

export interface LichessFetchOpts {
  /** Hard cap on games pulled. Lichess allows large values; keep it sane. */
  max?: number;
  /** Only games since this epoch-ms (Lichess `since` param). */
  since?: number;
  /** Time controls to include. Default: rapid + classical + correspondence. */
  speeds?: Speed[];
  /** Rated games only (default true). */
  ratedOnly?: boolean;
  /** Override fetch (for tests / server). */
  fetchImpl?: typeof fetch;
  /** Abort the request on public scan timeout or page cancellation. */
  signal?: AbortSignal;
}

const STATUS: Record<string, Termination> = {
  mate: 'checkmate', resign: 'resignation', outoftime: 'timeout', timeout: 'abandonment',
  stalemate: 'stalemate', draw: 'agreement',
};

/** Map one line of Lichess NDJSON (pgnInJson=true) to a RawGame. */
export function lichessLineToRawGame(line: Record<string, any>): RawGame | null {
  if (!line || typeof line !== 'object' || typeof line.pgn !== 'string') return null;
  const id = String(line.id ?? '');
  const white = String(line.players?.white?.user?.name ?? line.players?.white?.name ?? '').toLowerCase();
  const black = String(line.players?.black?.user?.name ?? line.players?.black?.name ?? '').toLowerCase();
  if (!id || !white || !black) return null;
  const speed = SPEEDS.includes(line.speed) ? (line.speed as Speed) : null;
  const winner = line.winner === 'white' || line.winner === 'black' ? line.winner : null;
  return {
    platform: 'lichess',
    id,
    url: `https://lichess.org/${id}`,
    speed,
    rated: !!line.rated,
    pgn: line.pgn,
    white,
    black,
    winner,
    termination: STATUS[String(line.status)] ?? 'other',
    bookPlies: typeof line.opening?.ply === 'number' ? line.opening.ply : undefined,
    analysis: Array.isArray(line.analysis) ? line.analysis : undefined,
    playedAt: typeof line.createdAt === 'number' ? new Date(line.createdAt).toISOString() : null,
  };
}

// Lichess allows only 1 concurrent request to this endpoint per the docs
// above — a burst of overlapping diagnoses (multiple users, or a user
// double-clicking) would otherwise trip Lichess's own multi-minute 429.
// Chain every call through one process-wide queue so they run strictly
// sequentially no matter how many requests land at once.
let lichessQueue: Promise<unknown> = Promise.resolve();
function queued<T>(fn: () => Promise<T>): Promise<T> {
  const run = lichessQueue.then(fn, fn);
  lichessQueue = run.catch(() => {});
  return run;
}

/** Fetch a user's recent games from Lichess, newest first. */
export async function fetchLichessGames(
  username: string,
  opts: LichessFetchOpts = {},
): Promise<RawGame[]> {
  return queued(() => fetchLichessGamesUnqueued(username, opts));
}

async function fetchLichessGamesUnqueued(
  username: string,
  opts: LichessFetchOpts,
): Promise<RawGame[]> {
  const name = username.trim().toLowerCase();
  if (!name) return [];
  const {
    // 300 by default so a player with a low loss rate still surfaces enough
    // to replay; the server route can pass a larger `max` / older `since` if
    // findReplayableEndgames comes back sparse.
    max = 300,
    since,
    speeds = ['rapid', 'classical', 'correspondence'],
    ratedOnly = true,
    fetchImpl = fetch,
    signal,
  } = opts;

  const params = new URLSearchParams({
    max: String(max),
    perfType: speeds.join(','),
    pgnInJson: 'true',
    clocks: 'true', // the scan leaves out endgames lost in a time scramble
    evals: 'true', // games Lichess has already analysed come with their engine scores, so no local grading is needed
    opening: 'true', // gives how many plies of the game are known theory
    sort: 'dateDesc',
  });
  if (ratedOnly) params.set('rated', 'true');
  if (since) params.set('since', String(since));

  const res = await fetchImpl(
    `https://lichess.org/api/games/user/${encodeURIComponent(name)}?${params}`,
    { headers: { Accept: 'application/x-ndjson', 'User-Agent': USER_AGENT }, signal },
  );
  if (res.status === 404) {
    // Endpoint 404s a real user when User-Agent is missing (browser fetch)
    // or when the user genuinely doesn't exist. Distinguish for the caller.
    throw new Error(`Lichess: user "${name}" not found (or request had no User-Agent — this must run server-side)`);
  }
  if (res.status === 429) {
    throw new Error('Lichess: rate limited — retry after a minute, and never send concurrent requests');
  }
  if (!res.ok) {
    throw new Error(`Lichess games fetch failed: ${res.status} ${res.statusText}`);
  }
  const text = await res.text();
  return parseNdjsonGames(text);
}

/** Parse an NDJSON body into RawGames, skipping blank / malformed lines. */
export function parseNdjsonGames(body: string): RawGame[] {
  const out: RawGame[] = [];
  for (const line of body.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    let obj: Record<string, any>;
    try {
      obj = JSON.parse(trimmed);
    } catch {
      continue;
    }
    const g = lichessLineToRawGame(obj);
    if (g) out.push(g);
  }
  return out;
}

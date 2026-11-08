// Chess.com game fetch for the import / diagnosis pipeline.
//
// Public read-only API — no OAuth, no key. It answers 403 to requests with no
// User-Agent (checked 2026-10), so we always send one; that also means it
// runs server-side, like the Lichess path.
//
//   GET https://api.chess.com/pub/player/{user}/games/archives
//     → { archives: [".../2026/01", ".../2026/02", ...] }  (oldest → newest)
//   GET {archiveUrl}
//     → { games: [ { url, pgn, time_class, rated, rules, white:{username,result},
//                    black:{username,result}, end_time } ] }
//
// There is no `since` / `max` server-side filtering — you pull whole months
// and trim here. We walk archives newest-first and stop once we have enough.

import type { RawGame, Speed, Termination } from './types';
import { archiveEndsBefore } from './range';

const BASE = 'https://api.chess.com/pub';
/** Monthly archives fetched in parallel: enough to make a year quick, few enough to stay polite. */
const ARCHIVES_AT_ONCE = 3;
const HEADERS = { 'User-Agent': 'ConvertChess/0.1 (endgame trainer; +https://convertchess.com)' };

// chess.com time classes → our Speed. 'daily' is correspondence.
const TIME_CLASS: Record<string, Speed> = {
  bullet: 'bullet',
  blitz: 'blitz',
  rapid: 'rapid',
  daily: 'correspondence',
};

export interface ChesscomFetchOpts {
  /** Hard cap on games pulled (newest first). Default 300. */
  max?: number;
  /** Only games at/after this epoch-ms. */
  since?: number;
  /** Time controls to include. Default: rapid + daily. */
  speeds?: Speed[];
  /** Rated games only (default true). */
  ratedOnly?: boolean;
  /** Safety cap on how many monthly archives to walk back. Default 18. */
  maxArchives?: number;
  fetchImpl?: typeof fetch;
  /** Optional whole-scan cancellation, used by the public scan endpoint. */
  signal?: AbortSignal;
}

const RESULT: Record<string, Termination> = {
  checkmated: 'checkmate', resigned: 'resignation', timeout: 'timeout', abandoned: 'abandonment',
  stalemate: 'stalemate', repetition: 'repetition', agreed: 'agreement',
  insufficient: 'insufficient', timevsinsufficient: 'insufficient',
};

/** Which side, if any, won — from the pair of per-player result strings. */
function winnerFrom(whiteResult: string, blackResult: string): 'white' | 'black' | null {
  if (whiteResult === 'win') return 'white';
  if (blackResult === 'win') return 'black';
  return null;
}

/** A decisive game is described by the loser's result; a draw by either side's. */
function terminationFrom(g: Record<string, any>): Termination {
  const white = String(g.white?.result ?? '');
  const black = String(g.black?.result ?? '');
  const winner = winnerFrom(white, black);
  const described = winner === 'white' ? black : winner === 'black' ? white : white;
  return RESULT[described] ?? 'other';
}

/** Map one chess.com game object to a RawGame, or null if it's not standard chess. */
export function chesscomGameToRawGame(g: Record<string, any>): RawGame | null {
  if (!g || typeof g !== 'object' || typeof g.pgn !== 'string') return null;
  if (g.rules && g.rules !== 'chess') return null; // skip chess960, bughouse, …
  const white = String(g.white?.username ?? '').toLowerCase();
  const black = String(g.black?.username ?? '').toLowerCase();
  if (!white || !black) return null;
  const url = String(g.url ?? '');
  const id = url.split('/').pop() || url || `${white}-${black}-${g.end_time ?? ''}`;
  const speed = TIME_CLASS[String(g.time_class)] ?? null;
  return {
    platform: 'chesscom',
    id,
    url,
    speed,
    rated: !!g.rated,
    pgn: g.pgn,
    white,
    black,
    winner: winnerFrom(String(g.white?.result ?? ''), String(g.black?.result ?? '')),
    termination: terminationFrom(g),
    playedAt: typeof g.end_time === 'number' ? new Date(g.end_time * 1000).toISOString() : null,
  };
}

/** Fetch a user's recent games from Chess.com, newest first. */
export async function fetchChesscomGames(
  username: string,
  opts: ChesscomFetchOpts = {},
): Promise<RawGame[]> {
  const name = username.trim().toLowerCase();
  if (!name) return [];
  const {
    max = 300,
    since,
    speeds = ['rapid', 'correspondence'],
    ratedOnly = true,
    maxArchives = 18,
    fetchImpl = fetch,
    signal,
  } = opts;

  // Chess.com archive requests used to wait indefinitely. Bound EACH fetch
  // independently, and respect an optional overall scan abort. Partial
  // timeouts must not silently turn into fabricated "no endgames" results.
  const fetchArchive = async (url: string) => {
    const deadline = AbortSignal.timeout(6_000);
    const requestSignal = signal ? AbortSignal.any([signal, deadline]) : deadline;
    try {
      return await fetchImpl(url, { headers: HEADERS, signal: requestSignal });
    } catch (cause) {
      if (requestSignal.aborted) throw new Error('chesscom_timeout', { cause });
      throw cause;
    }
  };
  const listRes = await fetchArchive(`${BASE}/player/${encodeURIComponent(name)}/games/archives`);
  if (listRes.status === 404) {
    throw new Error(`Chess.com: user "${name}" not found`);
  }
  if (listRes.status === 429) {
    throw new Error('Chess.com: rate limited — retry after a minute');
  }
  if (!listRes.ok) {
    throw new Error(`Chess.com archives fetch failed: ${listRes.status} ${listRes.statusText}`);
  }
  const { archives } = (await listRes.json()) as { archives?: string[] };
  if (!Array.isArray(archives) || archives.length === 0) return [];

  const speedSet = new Set(speeds);
  const out: RawGame[] = [];

  // One month's games. A rate limit or a timeout aborts the whole fetch; any
  // other failure just leaves that month out.
  const loadMonth = async (archiveUrl: string): Promise<Record<string, any>[]> => {
    try {
      const res = await fetchArchive(archiveUrl);
      if (res.status === 429) throw new Error('Chess.com: rate limited — retry after a minute');
      if (!res.ok) return [];
      const body = (await res.json()) as { games?: Record<string, any>[] };
      return Array.isArray(body.games) ? body.games : [];
    } catch (cause) {
      // A remote service timeout is not proof the user has zero mistakes.
      // Abort promptly and let the UI show an actionable retry message.
      if (signal?.aborted || (cause instanceof Error && (cause.message === 'chesscom_timeout' || /rate limited/.test(cause.message)))) throw cause;
      return [];
    }
  };

  // Newest month first, and never a month that ended before `since`. A year is
  // a dozen archives, so they are fetched a few at a time and read in order.
  const months = archives.slice(-maxArchives).reverse().filter((url) => !(since && archiveEndsBefore(url, since)));
  for (let i = 0; i < months.length && out.length < max; i += ARCHIVES_AT_ONCE) {
    const loaded = await Promise.all(months.slice(i, i + ARCHIVES_AT_ONCE).map(loadMonth));
    for (const games of loaded) {
      // Within a month chess.com lists oldest → newest; reverse for newest-first.
      for (const raw of games.reverse()) {
        const g = chesscomGameToRawGame(raw);
        if (!g) continue;
        if (ratedOnly && !g.rated) continue;
        if (g.speed && !speedSet.has(g.speed)) continue;
        if (since && g.playedAt && Date.parse(g.playedAt) < since) continue;
        out.push(g);
        if (out.length >= max) break;
      }
      if (out.length >= max) break;
    }
  }
  return out;
}

import { chesscomCountry, lichessFlag, LOOKUP_NAME } from '$lib/review/country';
import type { Platform } from '$lib/review/types';

// Opponent countries for Review your games, looked up on the platforms'
// public APIs. Players seldom move, so answers are kept a week; a failed
// lookup is remembered only briefly, and a timeout or rate limit not at all,
// so a bad moment never hides someone's flag for good.

const USER_AGENT = 'ConvertChess/0.1 (chess trainer; +https://convertchess.com)';
const HIT_MS = 7 * 86_400_000;
const MISS_MS = 3_600_000;
const MAX_ENTRIES = 5_000;
const CONCURRENCY = 5;
const REQUEST_MS = 4_000;
/** Longest a whole lookup may take; names not reached in time simply have no flag yet. */
export const BUDGET_MS = 8_000;
const LICHESS_BULK = 300;

interface Entry { code: string | null; at: number; ttl: number }
const cache = new Map<string, Entry>();
const keyOf = (platform: Platform, name: string) => `${platform}:${name}`;

function remember(platform: Platform, name: string, code: string | null, now: number) {
  if (cache.size >= MAX_ENTRIES) cache.delete(cache.keys().next().value!);
  cache.set(keyOf(platform, name), { code, at: now, ttl: code ? HIT_MS : MISS_MS });
}

/** Test hook: forget everything. */
export function clearCountryCache() { cache.clear(); }

export interface LookupOptions {
  fetchImpl?: typeof fetch;
  now?: () => number;
  budgetMs?: number;
}

/**
 * Each name's country code, or null where the site has none to show. Only
 * names that are valid usernames are looked up; the rest come back null. A
 * name that could not be looked up in time (a timeout, a rate limit, the time
 * budget) is absent from the result, so it can be asked for again.
 */
export async function opponentCountries(
  platform: Platform,
  usernames: readonly string[],
  { fetchImpl = fetch, now = Date.now, budgetMs = BUDGET_MS }: LookupOptions = {},
): Promise<Map<string, string | null>> {
  const result = new Map<string, string | null>();
  const todo: string[] = [];
  for (const raw of new Set(usernames.map((n) => n.toLowerCase()))) {
    if (!LOOKUP_NAME.test(raw)) { result.set(raw, null); continue; }
    const hit = cache.get(keyOf(platform, raw));
    if (hit && now() - hit.at < hit.ttl) result.set(raw, hit.code);
    else todo.push(raw);
  }
  if (!todo.length) return result;

  const deadline = now() + budgetMs;
  const timeLeft = () => deadline - now() > 0;
  const get = (url: string, init: RequestInit = {}) =>
    fetchImpl(url, { ...init, headers: { 'User-Agent': USER_AGENT, ...(init.headers as Record<string, string> | undefined) }, signal: AbortSignal.timeout(REQUEST_MS) });

  if (platform === 'chesscom') {
    let limited = false;
    const queue = [...todo];
    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, queue.length) }, async () => {
      for (let name = queue.shift(); name && !limited && timeLeft(); name = queue.shift()) {
        try {
          const res = await get(`https://api.chess.com/pub/player/${encodeURIComponent(name)}`);
          if (res.status === 429) { limited = true; continue; }
          if (res.status === 404) { remember(platform, name, null, now()); result.set(name, null); continue; }
          if (!res.ok) continue;
          const code = chesscomCountry(await res.json());
          remember(platform, name, code, now());
          result.set(name, code);
        } catch { /* timeout or network: try again next time */ }
      }
    }));
  } else {
    for (let i = 0; i < todo.length && timeLeft(); i += LICHESS_BULK) {
      const ids = todo.slice(i, i + LICHESS_BULK);
      try {
        const res = await get('https://lichess.org/api/users', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: ids.join(',') });
        if (!res.ok) continue;
        const users = (await res.json()) as { id?: string }[];
        const byId = new Map(users.filter((u) => typeof u?.id === 'string').map((u) => [u.id!.toLowerCase(), lichessFlag(u)]));
        // A name Lichess does not return has no account (closed, or never existed).
        for (const id of ids) {
          const code = byId.get(id) ?? null;
          remember(platform, id, code, now());
          result.set(id, code);
        }
      } catch { /* try again next time */ }
    }
  }

  // Names not reached in time are left out, not reported as having no country:
  // the caller asks again for whatever is missing.
  return result;
}

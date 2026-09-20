/**
 * scripts/courses/lib/tablebase.mjs
 *
 * The single source of chess truth for the course-generation pipeline —
 * every "does this move keep the win?" / "which defense is most stubborn?"
 * question goes through here, never through an LLM's memory.
 *
 * Uses the Lichess tablebase API (https://tablebase.lichess.ovh) rather
 * than the local Syzygy WDL-only tables: the pipeline needs DTZ (to rank
 * defenses by "most stubborn"), and the local `3-4-5-wdl` set has no DTZ
 * files. Lucena (K+R+P vs K+R, 5 men, or K+Q+R vs K+R after promotion,
 * still 5 men) is well within the remote table's 7-man coverage, and the
 * generation volume for one line is tiny (a few hundred lookups at most),
 * so the remote API's rate limit is a non-issue here — unlike the
 * thousands-of-games arcade-pool miners, which prefer local Syzygy.
 *
 * Every response is cached to disk (scripts/courses/.tbcache.json) so a
 * re-run of the pipeline costs nothing once the cache is warm.
 */

import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const TABLEBASE_URL = 'https://tablebase.lichess.ovh/standard';
const CACHE_PATH = 'scripts/courses/.tbcache.json';
const MIN_INTERVAL_MS = 60;

let cache = Object.create(null);
if (existsSync(CACHE_PATH)) {
  try { cache = JSON.parse(readFileSync(CACHE_PATH, 'utf-8')); } catch { cache = Object.create(null); }
}
let lastCall = 0;
let hits = 0;
let misses = 0;

export function tbStats() { return { hits, misses, cached: Object.keys(cache).length }; }

export function saveTbCache() {
  try { writeFileSync(CACHE_PATH, JSON.stringify(cache)); } catch { /* ignore */ }
}

/**
 * Look up one position. Returns:
 *   { category: 'win'|'draw'|'loss'|'cursed-win'|'blessed-loss',
 *     dtz: number|null,
 *     moves: [{ uci, san, category, dtz, zeroing, checkmate, stalemate }] }
 * or null on a lookup failure (network error, position not found).
 */
export async function tablebase(fen) {
  const key = fen.split(' ').slice(0, 4).join(' ');
  if (key in cache) { hits++; return cache[key]; }

  const wait = MIN_INTERVAL_MS - (Date.now() - lastCall);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastCall = Date.now();

  let data = null;
  for (let attempt = 0; attempt < 5 && data === null; attempt++) {
    const ctrl = new AbortController();
    const to = setTimeout(() => ctrl.abort(), 10000);
    try {
      const res = await fetch(`${TABLEBASE_URL}?fen=${encodeURIComponent(fen)}`, { signal: ctrl.signal });
      if (res.status === 429) {
        clearTimeout(to);
        await new Promise((r) => setTimeout(r, 1500 + 1000 * attempt));
        continue;
      }
      if (!res.ok) { clearTimeout(to); break; }
      data = await res.json();
    } catch {
      await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
    } finally {
      clearTimeout(to);
    }
  }
  misses++;

  const norm = data
    ? {
        category: data.category ?? null,
        dtz: data.dtz ?? null,
        checkmate: !!data.checkmate,
        stalemate: !!data.stalemate,
        moves: (data.moves ?? []).map((m) => ({
          uci: m.uci,
          san: m.san,
          category: m.category ?? null,
          dtz: m.dtz ?? null,
          zeroing: !!m.zeroing,
          checkmate: !!m.checkmate,
          stalemate: !!m.stalemate,
        })),
      }
    : null;
  cache[key] = norm;
  return norm;
}

/** Cursed-win/blessed-loss both mean "only wins/loses if the 50-move rule
 * is ignored" — for grading and move-selection purposes here, treat both
 * as NOT a decisive result (map to 'draw'-equivalent caution). */
export function isDecisiveWin(category) { return category === 'win'; }
export function isDecisiveLoss(category) { return category === 'loss'; }

import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getEngine, fenKey, type EngineResult } from '$lib/server/stockfishPool';

// Simple in-memory FEN → result cache. Persists for the life of the Node
// process. For multi-instance deploys or restart-resilience, swap for Redis
// or Supabase. Keyed by fenKey() which strips halfmove/fullmove clocks.
//
// Bounded to MAX_ENTRIES with naive LRU (Map preserves insertion order, so
// delete + reinsert moves to end on hit). 50k entries ~= 30–50 MB depending
// on PV length; ample for a single-server dev/v1 deploy.
const MAX_ENTRIES = 50_000;
type CacheEntry = { result: EngineResult; storedAt: number; depth: number; multiPV: number };
const cache = new Map<string, CacheEntry>();

function cacheGet(key: string, depth: number, multiPV: number): EngineResult | null {
  const e = cache.get(key);
  if (!e) return null;
  // Cached result must meet or exceed the requested depth & multipv to be useful.
  if (e.depth < depth) return null;
  if (e.multiPV < multiPV) return null;
  // Refresh LRU position.
  cache.delete(key);
  cache.set(key, e);
  return e.result;
}

function cacheSet(key: string, result: EngineResult, depth: number, multiPV: number): void {
  if (cache.size >= MAX_ENTRIES) {
    const first = cache.keys().next().value;
    if (first) cache.delete(first);
  }
  cache.set(key, { result, depth, multiPV, storedAt: Date.now() });
}

export const POST: RequestHandler = async ({ request }) => {
  let body: any;
  try {
    body = await request.json();
  } catch {
    throw error(400, 'Invalid JSON');
  }

  const fen = typeof body?.fen === 'string' ? body.fen.trim() : '';
  if (!fen) throw error(400, 'fen required');
  // Sanity check: at least 4 space-separated fields.
  if (fen.split(/\s+/).length < 4) throw error(400, 'Malformed FEN');

  const depth   = Math.max(1, Math.min(30, Number(body?.depth ?? 20)));
  const multiPV = Math.max(1, Math.min(5,  Number(body?.multiPV ?? 3)));
  const timeoutMs = Math.max(500, Math.min(15000, Number(body?.timeoutMs ?? 8000)));

  const key = fenKey(fen);

  // Cache hit fast-path.
  const hit = cacheGet(key, depth, multiPV);
  if (hit) {
    return json({ ...hit, cached: true });
  }

  // Cache miss — run the engine.
  try {
    const engine = getEngine();
    const result = await engine.analyse(fen, { depth, multiPV, timeoutMs });
    // Only cache results that actually reached usable depth. Timed-out shallow
    // results would poison the cache for future deeper requests.
    if (!result.timedOut && result.finalDepth >= Math.min(depth, 15)) {
      cacheSet(key, result, result.finalDepth, multiPV);
    }
    return json({ ...result, cached: false });
  } catch (e: any) {
    console.error('[analyze-fen] engine error:', e?.message ?? e);
    throw error(500, `engine error: ${e?.message ?? 'unknown'}`);
  }
};

// GET endpoint for quick smoke testing — call it with ?fen=... in the browser.
export const GET: RequestHandler = async ({ url }) => {
  const fen = url.searchParams.get('fen');
  if (!fen) {
    return json({
      ok: true,
      hint: 'POST { fen, depth?, multiPV?, timeoutMs? } to analyse. Or GET ?fen=... for a quick test.',
      cacheSize: cache.size,
    });
  }
  const depth = Math.max(1, Math.min(30, Number(url.searchParams.get('depth') ?? 20)));
  const multiPV = Math.max(1, Math.min(5, Number(url.searchParams.get('multiPV') ?? 3)));
  const key = fenKey(fen);
  const hit = cacheGet(key, depth, multiPV);
  if (hit) return json({ ...hit, cached: true });
  try {
    const result = await getEngine().analyse(fen, { depth, multiPV, timeoutMs: 8000 });
    if (!result.timedOut && result.finalDepth >= Math.min(depth, 15)) cacheSet(key, result, result.finalDepth, multiPV);
    return json({ ...result, cached: false });
  } catch (e: any) {
    throw error(500, e?.message ?? 'engine error');
  }
};

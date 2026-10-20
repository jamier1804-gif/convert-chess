import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';
import { localTablebaseAvailable, probeLocalTablebase } from './localTablebase';

export interface PracticeTablebaseMove {
  uci: string;
  san?: string;
  category: string;
  dtz: number | null;
  zeroing?: boolean;
}

export interface PracticeTablebaseResponse {
  category: string;
  dtz: number | null;
  moves: PracticeTablebaseMove[];
}

const db = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const memory = new Map<string, Promise<PracticeTablebaseResponse>>();
const TABLEBASE_URL = 'https://tablebase.lichess.ovh/standard';

function clean(data: any): PracticeTablebaseResponse | null {
  if (!data || typeof data.category !== 'string' || !Array.isArray(data.moves)) return null;
  return {
    category: data.category,
    dtz: typeof data.dtz === 'number' ? data.dtz : null,
    moves: data.moves
      .filter((move: any) => typeof move?.uci === 'string' && typeof move?.category === 'string')
      .map((move: any) => ({
        uci: move.uci,
        san: typeof move.san === 'string' ? move.san : undefined,
        category: move.category,
        dtz: typeof move.dtz === 'number' ? move.dtz : null,
        zeroing: !!move.zeroing,
      })),
  };
}

const RETRY_DELAYS_MS = [250, 750];
const MEMORY_LIMIT = 5000;

async function fetchRemote(fen: string): Promise<PracticeTablebaseResponse> {
  let lastError: unknown = null;
  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4500);
    try {
      const response = await fetch(`${TABLEBASE_URL}?fen=${encodeURIComponent(fen)}`, {
        signal: controller.signal,
        headers: { accept: 'application/json' },
      });
      if (!response.ok) throw new Error(`tablebase ${response.status}`);
      const parsed = clean(await response.json());
      if (!parsed) throw new Error('invalid tablebase response');
      return parsed;
    } catch (error) {
      lastError = error;
      const delay = RETRY_DELAYS_MS[attempt];
      if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
    } finally {
      clearTimeout(timeout);
    }
  }
  throw lastError instanceof Error ? lastError : new Error('tablebase unavailable');
}

let warnedNoLocal = false;

async function load(fen: string): Promise<PracticeTablebaseResponse> {
  // Our own tablebase first: instant, and no shared rate limit. Lichess is
  // only an emergency fallback (and the path used in local dev without the
  // files), so an outage of either one alone never stops an exam.
  if (localTablebaseAvailable()) {
    try {
      const local = clean(await probeLocalTablebase(fen));
      if (local) return local;
    } catch (error) {
      console.error('[tablebase] local probe failed, falling back to Lichess:', error instanceof Error ? error.message : error);
    }
  } else if (!warnedNoLocal) {
    warnedNoLocal = true;
    console.warn('[tablebase] no local Syzygy files (run scripts/fetch-syzygy.sh); using the Lichess API');
  }
  return loadRemote(fen);
}

async function loadRemote(fen: string): Promise<PracticeTablebaseResponse> {
  const cached = await db
    .from('practice_tablebase_cache')
    .select('response')
    .eq('fen', fen)
    .maybeSingle<{ response: unknown }>();
  const persisted = clean(cached.data?.response);
  if (persisted) return persisted;

  const response = await fetchRemote(fen);
  const stored = await db.from('practice_tablebase_cache').upsert(
    { fen, response, updated_at: new Date().toISOString() },
    { onConflict: 'fen' },
  );
  if (stored.error) console.warn('[practice] tablebase cache write failed:', stored.error.message);
  return response;
}

/** In-memory promise de-duplication plus a persistent Supabase cache. */
export function lookupPracticeTablebase(fen: string): Promise<PracticeTablebaseResponse> {
  const existing = memory.get(fen);
  if (existing) return existing;
  // Map iteration order is insertion order, so this drops the oldest entry.
  if (memory.size >= MEMORY_LIMIT) memory.delete(memory.keys().next().value!);
  const pending = load(fen).catch((error) => {
    memory.delete(fen);
    throw error;
  });
  memory.set(fen, pending);
  return pending;
}

/** Warm the caches for a position the learner is about to move in. */
export function prefetchPracticeTablebase(fen: string): void {
  lookupPracticeTablebase(fen).catch(() => {
    /* A failed prefetch just means the next lookup fetches again. */
  });
}

export function clearPracticeTablebaseMemoryCache(): void {
  memory.clear();
}

// ── Distance to mate, for the review ("M4" on the eval bar, and the
// fastest mate when it plays a mate out). Syzygy (ours) has no DTM, so this
// asks Lichess, which does for up to 5 pieces. Display only: a miss just
// shows "Win", so one quick try, no retries, no persistent cache.
export interface MateInfo {
  /** Plies to mate from the side to move's view (positive: it mates), or null if unknown. */
  dtm: number | null;
  /** Each move's DTM, from the view of the side to move after it. */
  moves: { uci: string; dtm: number | null }[];
}

const mateMemory = new Map<string, Promise<MateInfo | null>>();

export function lookupMateInfo(fen: string): Promise<MateInfo | null> {
  const key = fen.split(' ').slice(0, 4).join(' ');
  const existing = mateMemory.get(key);
  if (existing) return existing;
  if (mateMemory.size >= MEMORY_LIMIT) mateMemory.delete(mateMemory.keys().next().value!);
  const pending = (async (): Promise<MateInfo | null> => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2500);
    try {
      const response = await fetch(`${TABLEBASE_URL}?fen=${encodeURIComponent(fen)}`, { signal: controller.signal, headers: { accept: 'application/json' } });
      if (!response.ok) return null;
      const data = await response.json();
      return {
        dtm: typeof data?.dtm === 'number' ? data.dtm : null,
        moves: Array.isArray(data?.moves)
          ? data.moves.filter((move: any) => typeof move?.uci === 'string').map((move: any) => ({ uci: move.uci, dtm: typeof move.dtm === 'number' ? move.dtm : null }))
          : [],
      };
    } catch {
      return null;
    } finally {
      clearTimeout(timeout);
    }
  })();
  // Don't remember failures: the next review can try again.
  pending.then((value) => { if (value === null) mateMemory.delete(key); });
  mateMemory.set(key, pending);
  return pending;
}

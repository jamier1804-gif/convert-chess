import type { EndgameCategory } from '$lib/endgame/categories';
import type { FocusMode } from './focusFlow';

export const FOCUS_ROUNDS_PER_MODE = 5;
const STORAGE_KEY = 'convertchess-focus-session-v1';
const jsonCache = new Map<string, Promise<unknown>>();

export interface FocusModeResult {
  mode: FocusMode;
  correct: number;
  attempted: number;
  score: number;
}

export interface FocusSession {
  category: EndgameCategory;
  startedAt: string;
  results: Partial<Record<FocusMode, FocusModeResult>>;
}

function save(session: FocusSession): FocusSession {
  if (typeof localStorage !== 'undefined') localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  return session;
}

export function readFocusSession(category?: EndgameCategory | null): FocusSession | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as FocusSession | null;
    if (!parsed || !parsed.category || !parsed.results || (category && parsed.category !== category)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function beginFocusSession(category: EndgameCategory): FocusSession {
  return save({ category, startedAt: new Date().toISOString(), results: {} });
}

export function recordFocusModeResult(category: EndgameCategory, result: FocusModeResult): FocusSession {
  const current = readFocusSession(category) ?? beginFocusSession(category);
  return save({ ...current, results: { ...current.results, [result.mode]: result } });
}

/** Fetch and parse a pool once, then share the parsed value across SPA routes. */
export function loadFocusJson<T>(path: string): Promise<T> {
  let pending = jsonCache.get(path);
  if (!pending) {
    pending = fetch(path, { cache: 'force-cache' }).then(async (response) => {
      if (!response.ok) throw new Error(`focus asset failed: ${response.status}`);
      return response.json();
    });
    jsonCache.set(path, pending);
  }
  return pending as Promise<T>;
}

/**
 * Pay the expensive network/WASM setup while the player is completing the
 * first two stations. The same SPA session and browser cache are then reused
 * by Convert It and Hold the Draw.
 */
export function warmFocusTraining(): void {
  if (typeof window === 'undefined') return;
  void loadFocusJson('/endgame-rush-pool.json').catch(() => undefined);
  void loadFocusJson('/convert-it-pool.json').catch(() => undefined);
  void loadFocusJson('/pools/hold-the-draw-pool.json').catch(() => undefined);
  void import('$app/navigation').then(({ preloadCode }) => Promise.all([
    preloadCode('/endgame-rush/mixed'),
    preloadCode('/convert-it'),
    preloadCode('/hold-the-draw'),
    preloadCode('/focus-summary'),
  ])).catch(() => undefined);
  void import('$lib/engine/sharedStockfish')
    .then(({ getSharedStockfish }) => getSharedStockfish().ready)
    .catch(() => undefined);
}

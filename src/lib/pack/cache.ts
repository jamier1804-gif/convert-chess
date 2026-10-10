// The signed-in player's current pack, kept in the browser so the homepage
// card can draw straight away on a return visit instead of waiting for the
// session restore and /api/pack round trips. The server copy is still
// fetched every time and replaces this one; it's only ever a first paint.

import type { PackResult, TrainingPack } from './types';

const KEY = 'cc-pack-current';

interface CachedPack {
  userId: string;
  pack: TrainingPack | null;
}

/** The cached pack for this user, or for whoever cached it when userId is omitted. */
export function cachedPack(userId?: string): CachedPack | null {
  try {
    const raw = localStorage.getItem(KEY);
    const saved = raw ? (JSON.parse(raw) as CachedPack) : null;
    if (!saved || typeof saved.userId !== 'string') return null;
    if (userId && saved.userId !== userId) return null;
    if (saved.pack && (!Array.isArray(saved.pack.drills) || !saved.pack.results)) return null;
    return saved;
  } catch {
    return null;
  }
}

export function cachePack(userId: string, pack: TrainingPack | null): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ userId, pack } satisfies CachedPack));
  } catch {
    /* storage full or blocked: the card just loads the slow way */
  }
}

/** Keeps the cached copy in step when a drill result is recorded. */
export function cacheResults(packId: string, results: Record<string, PackResult>): void {
  const saved = cachedPack();
  if (!saved?.pack || saved.pack.id !== packId) return;
  cachePack(saved.userId, { ...saved.pack, results });
}

export function clearCachedPack(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nothing to clear */
  }
}

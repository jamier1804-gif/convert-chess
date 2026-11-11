import { get } from 'svelte/store';
import { authLoading, currentUser } from '$lib/stores/auth';
import { devForcesPremium, isPremium, tierState } from '$lib/stores/tier';
import { latestEstimate } from '$lib/journey/estimateStore';
import type { LadderLevel, LadderMode } from './ladder';
import { isRatedMode, levelForRating, ratingOf, readPlayerRating, readRatings, seedRating } from './modeRating';

const WAIT_MS = 4000;

/**
 * Whether this player can play Premium ladder levels. Waits (briefly) for
 * sign-in and the plan to load, so a Premium member arriving on a 1600 link
 * isn't dropped to 1400 because the page started before their plan loaded.
 */
export async function ladderPremium(): Promise<boolean> {
  if (devForcesPremium()) return true;
  const started = Date.now();
  while (Date.now() - started < WAIT_MS) {
    if (!get(authLoading)) {
      if (!get(currentUser)) return false;
      if (get(tierState).loaded) return get(isPremium);
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return get(isPremium);
}

/**
 * The level this run is dealt from: the band nearest the mode's rating (a rating-test result link's `?elo=` seeds a new
 * player), and never above the free cap without Premium.
 */
export async function runLadderLevel(mode: LadderMode, search: URLSearchParams): Promise<LadderLevel> {
  const fromLink = Number(search.get('elo'));
  const elo = Number.isFinite(fromLink) && fromLink >= 400 && fromLink <= 3000 ? fromLink : readPlayerRating() ?? latestEstimate();
  const seed = seedRating(elo);
  const rating = isRatedMode(mode) ? ratingOf(readRatings(), mode, seed) : seed;
  return levelForRating(rating, await ladderPremium());
}

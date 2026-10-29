/**
 * "Challenge a friend": a shared result carries the sharer's rating in the
 * link (?beat=1340). The friend sees it on the homepage, and their own
 * result card says whether they beat it.
 */

const MIN_BEAT = 600;
const MAX_BEAT = 2600;
export const CHALLENGE_KEY = 'cc-beat';

/** A rating from a link or storage, or null when it isn't a plausible one. */
export function parseBeat(value: string | null | undefined): number | null {
  if (!value || !/^\d{3,4}$/.test(value)) return null;
  const beat = Number(value);
  return beat >= MIN_BEAT && beat <= MAX_BEAT ? beat : null;
}

export function challengeVerdict(rating: number, beat: number): { beaten: boolean; tied: boolean; diff: number } {
  const diff = rating - beat;
  return { beaten: diff > 0, tied: diff === 0, diff: Math.abs(diff) };
}

export function readChallenge(): number | null {
  try { return parseBeat(localStorage.getItem(CHALLENGE_KEY)); } catch { return null; }
}

export function storeChallenge(beat: number): void {
  try { localStorage.setItem(CHALLENGE_KEY, String(beat)); } catch { /* no storage */ }
}

export function clearChallenge(): void {
  try { localStorage.removeItem(CHALLENGE_KEY); } catch { /* no storage */ }
}

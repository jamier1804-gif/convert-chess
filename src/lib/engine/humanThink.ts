// How long Maia "thinks" before she moves. The model answers in a fraction of a second, which feels like playing a
// machine; a person takes longer over a position with several reasonable moves than over an obvious one.

/** Shannon entropy of the move probabilities, in nats: 0 when one move is certain, about 2.5 for a wide-open position. */
export function moveEntropy(probabilities: ReadonlyMap<string, number> | null | undefined): number {
  if (!probabilities) return 1.2;
  let total = 0;
  for (const p of probabilities.values()) if (p > 0) total += p;
  if (!(total > 0)) return 1.2;
  let h = 0;
  for (const p of probabilities.values()) {
    if (!(p > 0)) continue;
    const q = p / total;
    h -= q * Math.log(q);
  }
  return h;
}

export interface ThinkInput {
  probabilities: ReadonlyMap<string, number> | null | undefined;
  /** Half-moves played so far. */
  ply: number;
  /** The move Maia chose gives check or captures: people answer those faster. */
  forcing?: boolean;
  /** 0..1, injected for tests. */
  random?: () => number;
}

export const THINK_MIN_MS = 450;
export const THINK_MAX_MS = 5200;

/** Milliseconds to wait before Maia plays: quick in the opening and when one move is obvious, longer when it is open. */
export function thinkTimeMs({ probabilities, ply, forcing = false, random = Math.random }: ThinkInput): number {
  const entropy = moveEntropy(probabilities);
  let ms = 650 + 1350 * entropy;
  if (ply < 10) ms *= 0.55; // opening moves are mostly known
  if (forcing) ms *= 0.7;
  ms *= 0.75 + 0.5 * random(); // no two moves take exactly as long
  return Math.round(Math.min(THINK_MAX_MS, Math.max(THINK_MIN_MS, ms)));
}

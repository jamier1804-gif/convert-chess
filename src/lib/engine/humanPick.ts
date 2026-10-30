// Picks the computer's move like a person would, from moves that have
// already been checked as sound.
//
// The callers decide WHICH moves are allowed (tablebase result kept, eval
// within a margin, the mode's own rules). This only decides which of those
// to play, weighted by how likely Maia says a human of the player's rating
// is to play each one. It can never add a move to the list, so it can't
// make the computer blunder.

/** Moves under this share of the likeliest sound move are never sampled. */
export const HUMAN_MIN_SHARE = 0.1;

/**
 * One of `ucis`, sampled by Maia's probabilities. Moves Maia gave no
 * number for count as zero. Without probabilities (Maia off or
 * unreachable) it falls back to a uniform pick, as the modes did before.
 */
export function pickHumanMove(
  ucis: string[],
  probabilities: ReadonlyMap<string, number> | null | undefined,
  random: () => number = Math.random,
): string | null {
  if (!ucis.length) return null;
  const weighted = ucis.map((uci) => ({ uci, p: probabilities?.get(uci) ?? 0 }));
  const top = Math.max(...weighted.map((w) => w.p));
  if (!(top > 0)) return ucis[Math.min(ucis.length - 1, Math.floor(random() * ucis.length))];
  const likely = weighted.filter((w) => w.p >= top * HUMAN_MIN_SHARE);
  const total = likely.reduce((sum, w) => sum + w.p, 0);
  let roll = random() * total;
  for (const w of likely) {
    roll -= w.p;
    if (roll < 0) return w.uci;
  }
  return likely[likely.length - 1].uci;
}

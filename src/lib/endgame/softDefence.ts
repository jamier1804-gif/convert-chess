// Convert It's defender, eased. Perfect tablebase defence (always the
// longest resistance) made conversions too hard to finish on the clock, so
// in tablebase range the defender picks at random among the moves that
// still hold out at least half as long as its best. It never just hangs a
// piece or walks into a quick mate (those cut the distance to a capture or
// mate far below half), it only stops finding the single most stubborn
// line every time.
//
// Shared by the game (which move to play) and the run verifier (which
// moves an honest game could have played), so the two can never disagree.

/** A defender move from a tablebase listing, ordered best-for-the-mover first. */
export interface SoftDefenceMove {
  uci: string;
  category: string | null;
  dtz?: number | null;
}

/** Share of the best move's distance to zeroing a move must keep to count. */
export const SOFT_DEFENCE_DTZ_SHARE = 0.5;

/** The moves the eased defender may play, given the listing for its position. */
export function softDefenceUcis(moves: SoftDefenceMove[]): string[] {
  const best = moves[0];
  if (!best) return [];
  if (best.dtz == null) return [best.uci];
  const floor = Math.ceil(Math.abs(best.dtz) * SOFT_DEFENCE_DTZ_SHARE);
  return moves
    .filter((m) => m.category === best.category && m.dtz != null && Math.abs(m.dtz) >= floor)
    .map((m) => m.uci);
}

/** Is `uci` one of the eased defender's moves? Promotion letters are optional. */
export function isSoftDefence(moves: SoftDefenceMove[], uci: string): boolean {
  return softDefenceUcis(moves).some((m) => m === uci || m.slice(0, 4) === uci.slice(0, 4));
}

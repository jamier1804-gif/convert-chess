export type TablebaseCategory = 'win' | 'draw' | 'loss' | 'cursed-win' | 'blessed-loss' | string;

export interface DefenderCandidate {
  uci: string;
  /** Result for the attacker, who is to move after this defender move. */
  category: TablebaseCategory;
  dtz: number | null;
  givesCheck: boolean;
  capture?: boolean;
}

export interface DefenderChoiceContext {
  consecutiveChecks: number;
  random?: () => number;
}

function attackerRank(category: TablebaseCategory): number {
  if (category === 'loss') return 0; // defender wins
  if (category === 'draw' || category === 'cursed-win' || category === 'blessed-loss') return 1;
  if (category === 'win') return 2; // defender is losing
  return 3;
}

/**
 * Pick a legal defender move without consulting the network or mutable state.
 * Categories use the Lichess convention: each move's category describes the
 * resulting position from the next (attacking) side's point of view.
 */
export function chooseDefenderMove(
  candidates: DefenderCandidate[],
  context: DefenderChoiceContext,
): DefenderCandidate | null {
  if (!candidates.length) return null;
  const random = context.random ?? Math.random;

  const bestRank = Math.min(...candidates.map((candidate) => attackerRank(candidate.category)));
  let pool = candidates.filter((candidate) => attackerRank(candidate.category) === bestRank);

  if (context.consecutiveChecks >= 3) {
    const quiet = pool.filter((candidate) => !candidate.givesCheck);
    if (quiet.length) pool = quiet;
  }

  // In a lost position, stay within roughly ten plies of the longest DTZ.
  // This keeps the defence stubborn without deterministically choosing the
  // single most artificial tablebase move every time.
  if (bestRank === 2) {
    const withDtz = pool.filter((candidate) => Number.isFinite(candidate.dtz));
    if (withDtz.length) {
      const longest = Math.max(...withDtz.map((candidate) => Math.abs(candidate.dtz!)));
      const stubborn = withDtz.filter((candidate) => Math.abs(candidate.dtz!) >= longest - 10);
      if (stubborn.length) pool = stubborn;
    }
  }

  // Captures and (short) checking sequences look more human. Random jitter
  // prevents repeated sessions from following one fixed tablebase line.
  return pool
    .map((candidate) => ({
      candidate,
      score: (candidate.capture ? 0.12 : 0) + (candidate.givesCheck ? 0.06 : 0) + random() * 0.1,
    }))
    .sort((a, b) => b.score - a.score)[0]?.candidate ?? null;
}

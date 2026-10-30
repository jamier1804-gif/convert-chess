import { outcomeForMoveMaker, outcomeRank, type Outcome } from './tablebase';
import { pickHumanMove } from '$lib/engine/humanPick';

/**
 * The computer side in a practice play-out. In win themes (Lucena) it is the
 * defender trying to survive; in draw themes (Philidor) it is the attacker
 * trying to break the learner's defence. Either way it only ever plays a move
 * the tablebase has an answer for — it never guesses.
 */
export interface DefenderCandidate {
  uci: string;
  /** Lichess category of the position after this move (learner to move). */
  category: string;
  dtz: number | null;
  givesCheck: boolean;
  capture?: boolean;
  /** After this move the learner can capture one of the computer's pieces. */
  hangsMaterial?: boolean;
  /**
   * Optional look-ahead for draw themes: how many learner replies exist in
   * the resulting position, and how many of them keep the learner's result.
   * Fewer holding replies = a more testing move.
   */
  learnerReplies?: { total: number; holding: number };
}

export interface DefenderChoiceContext {
  /** Checks the computer has given on its immediately preceding turns. */
  consecutiveChecks: number;
  random?: () => number;
  /**
   * Maia's chance of a human playing each move (see $lib/server/maia). When
   * given, the losing band widens to HUMAN_DTZ_SLACK_RATIO and the final
   * pick among the survivors follows these instead of a uniform draw.
   */
  humanProbabilities?: ReadonlyMap<string, number> | null;
}

/** After this many checks in a row, prefer a quiet move with the same result. */
export const MAX_CONSECUTIVE_CHECKS = 2;
/**
 * Moves within this share of the best DTZ count as near-equal (rounded down,
 * so short DTZs must match exactly). A fixed slack would let a rook-hanging
 * move with DTZ 1 tie with the best move at DTZ 3 when promotion is close.
 */
export const DTZ_SLACK_RATIO = 0.1;
/**
 * With Maia choosing, a losing computer may play any move that keeps at
 * least this much of the longest resistance: room for a natural move, not
 * room to give up.
 */
export const HUMAN_DTZ_SLACK_RATIO = 0.25;
/** Draw-theme moves within this share of the most testing ratio are near-equal. */
export const PRESSURE_SLACK = 0.1;

const absDtz = (candidate: DefenderCandidate) => Math.abs(candidate.dtz ?? 0);

/**
 * 1. Keep the best result available to the computer, without hanging
 *    material if any move manages that.
 * 2. After MAX_CONSECUTIVE_CHECKS checks, prefer quiet moves that keep it.
 * 3. Losing: prefer the longest DTZ (most stubborn). Winning: the shortest.
 *    Drawing: prefer moves that leave the learner the fewest holding replies.
 * 4. Among the near-equal survivors, the move Maia says a human would
 *    play (uniformly random without Maia).
 */
export function chooseDefenderMove(
  candidates: DefenderCandidate[],
  context: DefenderChoiceContext,
): DefenderCandidate | null {
  const random = context.random ?? Math.random;
  const known = candidates.flatMap((candidate) => {
    const outcome = outcomeForMoveMaker(candidate.category);
    return outcome ? [{ candidate, outcome }] : [];
  });
  if (!known.length) return null;

  const best: Outcome = known.reduce<Outcome>(
    (acc, { outcome }) => (outcomeRank(outcome) > outcomeRank(acc) ? outcome : acc),
    'loss',
  );
  let pool = known.filter(({ outcome }) => outcome === best).map(({ candidate }) => candidate);

  // Don't hand over material when another move keeps the same result.
  // Without this, "fewest holding replies" happily picks a move whose one
  // holding reply is the obvious capture of a hung pawn.
  const solid = pool.filter((candidate) => !candidate.hangsMaterial);
  if (solid.length) pool = solid;

  if (context.consecutiveChecks >= MAX_CONSECUTIVE_CHECKS) {
    const quiet = pool.filter((candidate) => !candidate.givesCheck);
    if (quiet.length) pool = quiet;
  }

  if (best === 'loss') {
    const longest = Math.max(...pool.map(absDtz));
    const ratio = context.humanProbabilities ? HUMAN_DTZ_SLACK_RATIO : DTZ_SLACK_RATIO;
    const slack = Math.floor(longest * ratio);
    pool = pool.filter((candidate) => absDtz(candidate) >= longest - slack);
  } else if (best === 'win') {
    const shortest = Math.min(...pool.map(absDtz));
    pool = pool.filter((candidate) => absDtz(candidate) === shortest);
  } else {
    const ratio = (candidate: DefenderCandidate) => {
      const replies = candidate.learnerReplies;
      return replies && replies.total > 0 ? replies.holding / replies.total : null;
    };
    const ratios = pool.map(ratio).filter((value): value is number => value !== null);
    if (ratios.length) {
      const hardest = Math.min(...ratios);
      const testing = pool.filter((candidate) => {
        const value = ratio(candidate);
        return value !== null && value <= hardest + PRESSURE_SLACK;
      });
      if (testing.length) pool = testing;
    }
  }

  const uci = pickHumanMove(pool.map((candidate) => candidate.uci), context.humanProbabilities, random);
  return pool.find((candidate) => candidate.uci === uci) ?? null;
}

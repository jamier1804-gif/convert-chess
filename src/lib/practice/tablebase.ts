/**
 * Shared vocabulary for Lichess tablebase results. Pure: no network, no
 * Svelte, safe to import from scripts, tests and both runtimes.
 *
 * Lichess reports a position's `category` from the side to move's point of
 * view, and each entry in `moves[]` from the point of view of the side to
 * move AFTER that move (the opponent of whoever played it).
 */

export type Outcome = 'win' | 'draw' | 'loss';
export type Side = 'white' | 'black';

/**
 * Category → outcome for the side to move. `cursed-win` / `blessed-loss` are
 * draws under the 50-move rule, which is the rule a learner plays under.
 * `unknown` and anything unrecognised return null: callers must treat that
 * as "no answer" and never guess.
 */
export function outcomeForMover(category: string | null | undefined): Outcome | null {
  switch (category) {
    case 'win':
    case 'maybe-win':
      return 'win';
    case 'loss':
    case 'maybe-loss':
      return 'loss';
    case 'draw':
    case 'cursed-win':
    case 'blessed-loss':
      return 'draw';
    default:
      return null;
  }
}

export function flipOutcome(outcome: Outcome): Outcome {
  return outcome === 'win' ? 'loss' : outcome === 'loss' ? 'win' : 'draw';
}

/** Outcome for whoever just played a move, from that move's Lichess category. */
export function outcomeForMoveMaker(moveCategory: string | null | undefined): Outcome | null {
  const next = outcomeForMover(moveCategory);
  return next ? flipOutcome(next) : null;
}

export function outcomeRank(outcome: Outcome): number {
  return outcome === 'win' ? 2 : outcome === 'draw' ? 1 : 0;
}

export function sideOfFen(fen: string): Side {
  return fen.split(' ')[1] === 'b' ? 'black' : 'white';
}

export function otherSide(side: Side): Side {
  return side === 'white' ? 'black' : 'white';
}

/** Placement, side to move, castling, en passant: the tablebase-relevant key. */
export function tablebaseKey(fen: string): string {
  return fen.split(' ').slice(0, 4).join(' ');
}

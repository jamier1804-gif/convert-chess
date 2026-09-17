// "Replay your lost endgames" — the outcome logic, kept pure and testable.
//
// The win condition is BEAT YOUR OWN RESULT, not "win": if you lost the
// position, holding a draw is a success; if you drew it, you have to win.
// See docs/game-import-scoping.md.

import { Chess } from 'chess.js';

export type ReplayGoal = 'draw' | 'win';
export type ReplayOutcome = 'win' | 'draw' | 'loss';
/**
 * How the game originally ended for the player. 'win' appears only for the
 * "long endgame you ground out" fallback tier (see toReplayable) — when the
 * player has few or no drawn/lost endgames to work from.
 */
export type OriginalResult = 'win' | 'draw' | 'loss';

/** What the player has to achieve this time. Only a loss lowers the bar. */
export function goalFor(original: OriginalResult): ReplayGoal {
  return original === 'loss' ? 'draw' : 'win';
}

// Player-POV centipawns beyond which we call an unfinished position won / lost.
export const WIN_CP = 150;

/**
 * Classify the player's result in a (possibly unfinished) position.
 * `whiteCp` is a White-positive eval used only when the game hasn't ended by
 * rule — pass null to force a draw verdict in that case (e.g. no engine).
 */
export function playerOutcome(
  fen: string,
  playerColor: 'white' | 'black',
  whiteCp: number | null,
): ReplayOutcome {
  let chess: Chess;
  try {
    chess = new Chess(fen);
  } catch {
    return 'draw';
  }
  if (chess.isCheckmate()) {
    // Side to move is mated. If that's the opponent, the player delivered it.
    const loser = chess.turn() === 'w' ? 'white' : 'black';
    return loser === playerColor ? 'loss' : 'win';
  }
  if (chess.isStalemate() || chess.isInsufficientMaterial() || chess.isDraw()) {
    return 'draw';
  }
  if (whiteCp == null) return 'draw';
  const playerCp = playerColor === 'white' ? whiteCp : -whiteCp;
  if (playerCp >= WIN_CP) return 'win';
  if (playerCp <= -WIN_CP) return 'loss';
  return 'draw';
}

const RANK: Record<ReplayOutcome, number> = { loss: 0, draw: 1, win: 2 };

export interface ReplayVerdict {
  outcome: ReplayOutcome;
  /** Cleared the bar (beat the original result). */
  success: boolean;
  /** Same result as last time — neither better nor worse. */
  unchanged: boolean;
  headline: string;
}

const HEADLINES: Record<OriginalResult, Record<ReplayOutcome, string>> = {
  loss: {
    win: 'Turned the loss into a win.',
    draw: 'Held the draw you lost last time.',
    loss: 'Lost it again — try once more.',
  },
  draw: {
    win: 'Converted the draw into a win.',
    draw: 'Drew it again — the win is still there.',
    loss: 'Lost a position you drew before.',
  },
  win: {
    win: 'Won it again.',
    draw: 'Let a won endgame slip to a draw.',
    loss: 'Lost a position you had already won.',
  },
};

/**
 * Compare this attempt to how the game originally went. The bar: improve on a
 * loss or a draw; for a win, just don't regress.
 */
export function judgeReplay(original: OriginalResult, outcome: ReplayOutcome): ReplayVerdict {
  const unchanged = RANK[outcome] === RANK[original];
  const success = RANK[outcome] > RANK[original] || (original === 'win' && outcome === 'win');
  return { outcome, success, unchanged, headline: HEADLINES[original][outcome] };
}

const TARGET_HEADLINES: Record<'win' | 'draw', Record<ReplayOutcome, string>> = {
  win: {
    win: 'Converted it — the win you let slip last time.',
    draw: 'Only a draw — the win was there.',
    loss: 'Lost it. Try again — you had a winning position.',
  },
  draw: {
    win: 'Held it and then some — that was a win.',
    draw: 'Held the draw you gave up last time.',
    loss: 'Lost it again. The draw is there — try once more.',
  },
};

/**
 * Blunder-replay bar: you had a `target` result before your mistake, so reach
 * at least that. Winning position → only a win clears it; holdable → a draw is
 * enough (a win is a bonus).
 */
export function judgeVsTarget(target: 'win' | 'draw', outcome: ReplayOutcome): ReplayVerdict {
  const success = target === 'win' ? outcome === 'win' : outcome !== 'loss';
  const unchanged = false;
  return { outcome, success, unchanged, headline: TARGET_HEADLINES[target][outcome] };
}

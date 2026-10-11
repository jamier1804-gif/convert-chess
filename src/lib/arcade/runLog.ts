// What each arcade mode sends to POST /api/arcade/score instead of a bare
// score. The server replays the log (see $lib/server/arcade/verifyRun.ts) and
// computes the leaderboard score itself, so a client can no longer post a
// number it didn't earn: every position has to come from the real pool (or
// be a legal Mate Rush start), every move has to be legal, and the result
// has to actually happen on the board.

/** One played round: where it started (the position the player first moved
 * from), every ply played in order (player and opponent, UCI), and the
 * round clock as the game measured it. */
export interface MoveRoundLog {
  fen: string;
  moves: string[];
  elapsedMs: number;
}

export interface MateRushLog {
  rounds: MoveRoundLog[];
}

/** Convert It and Hold the Draw: a round from the static pool (poolId) or
 * from the player's own games (gamePositionId). */
export interface PoolRoundLog extends MoveRoundLog {
  poolId: string | null;
  gamePositionId: string | null;
}

export interface PoolRunLog {
  rounds: PoolRoundLog[];
}

export interface SobAnswerLog {
  drillId: number;
  /** null when the question timed out. */
  call: 'safe' | 'blunder' | null;
  /** Seconds left on the question clock when the call was made. */
  timeLeft: number;
  /** The player's moves in the refutation phase, in order (UCI). A wrong
   * move is the last entry. */
  refutation: string[];
}

export interface SobRunLog {
  answers: SobAnswerLog[];
}

export interface CountdownRunLog {
  /** Starting clock in seconds. Only the standard clock ranks. */
  timeSecs: number;
  /** Pool ids of the puzzles solved, in order. */
  solved: string[];
  /** Wrong moves played across the run. */
  wrongMoves: number;
}

export type ArcadeRunLog = MateRushLog | PoolRunLog | SobRunLog | CountdownRunLog;

// Offline difficulty components for Mastery, Convert It, and Safe or Blunder.
//
// Stockfish 16 is run once per position at a fixed depth. The numbers are
// stored and the live app only reads them. Ordering does not start an engine
// and does not call the network.
//
// What this is not:
// - DTZ. Distance-to-zeroing needs Syzygy tables. None are installed, and a
//   search score is not a DTZ. The stored `dtz` is always null.
// - Tablebase DTM. `engineMatePly` is set only when this fixed-depth search
//   reports a mate. It is the mate distance Stockfish announced, in plies,
//   from the side to move. It is not a tablebase DTM, and it is missing when
//   the mate is beyond the depth. 7-piece tablebases are not assumed; every
//   shipped position this scorer sees is 3–5 pieces, which Syzygy could
//   answer if the tables were present.
// - A universal rating. Components are turned into bands inside one theme.
//   A band of 0 is the easiest fifth of that theme, not "easy" in general.
// - Eval magnitude by itself. The centipawn value is one input (how obvious
//   the margin is, how large a shown move's drop is). It is not copied
//   through as the difficulty.

export const SCORE_VERSION = 1;
export const ENGINE_NAME = 'Stockfish 16';
export const ENGINE_DEPTH = 12;
export const DECISIVE_CP = 300;
export const WIN_KEEP_CP = 150;
export const DRAW_LOSS_CP = -150;
export const AMBIGUOUS_CP = 80;
export const BANDS = 5;
/** Shared bucket for positions the offline scorer did not measure. Not a rank. */
export const UNSCORED_BAND = 100;

export interface MoveScore {
  cp: number | null;
  mate: number | null;
}

/** Higher is better for the side to move. Mate distances outrank centipawns. */
export function scoreValue(score: MoveScore): number {
  if (score.mate != null && score.mate !== 0) {
    return score.mate > 0 ? 100_000 - score.mate : -100_000 - score.mate;
  }
  return score.cp ?? 0;
}

export function isWinScore(score: MoveScore): boolean {
  if (score.mate != null) return score.mate > 0;
  return (score.cp ?? -99_999) >= WIN_KEEP_CP;
}

export function isLossScore(score: MoveScore): boolean {
  if (score.mate != null) return score.mate < 0;
  return (score.cp ?? 99_999) <= DRAW_LOSS_CP;
}

/** Moves that keep the learner's win, from scores of the side about to move. */
export function retainingWinMoves(scores: readonly MoveScore[], learnerToMove: boolean): number {
  return scores.filter((score) => (learnerToMove ? isWinScore(score) : isLossScore(score))).length;
}

/** Moves that keep a draw for the learner. */
export function retainingDrawMoves(scores: readonly MoveScore[], learnerToMove: boolean): number {
  if (learnerToMove) return scores.filter((score) => !isLossScore(score)).length;
  // The opponent is to move. A move that does not win for them leaves the draw.
  return scores.filter((score) => !isWinScore(score)).length;
}

export function decisiveDepth(byDepth: readonly { depth: number; score: MoveScore }[]): number | null {
  const ordered = [...byDepth].sort((a, b) => a.depth - b.depth);
  for (const row of ordered) {
    if (row.score.mate != null && row.score.mate > 0) return row.depth;
    if ((row.score.cp ?? 0) >= DECISIVE_CP) return row.depth;
  }
  return null;
}

export interface ConvertParts {
  retainingMoves: number;
  legalMoves: number;
  decisiveDepth: number | null;
  engineMatePly: number | null;
  margin: number;
  goal: 'win' | 'draw';
}

/**
 * Higher means harder inside the formula. Bands, not this number, are what
 * the player-facing order uses.
 */
export function positionHardness(parts: ConvertParts): number {
  const width = Math.max(1, parts.retainingMoves);
  const narrow = parts.legalMoves > 0 ? parts.legalMoves / width : 1;
  const late = parts.decisiveDepth == null ? ENGINE_DEPTH + 4 : parts.decisiveDepth;
  const mateStretch = parts.goal === 'win' ? (parts.engineMatePly ?? ENGINE_DEPTH * 2) : 0;
  const marginEase = Math.max(0, Math.min(parts.margin, 4000)) / 100;
  return late * 100 + mateStretch * 5 + narrow * 80 - marginEase;
}

export interface SobParts {
  isSafe: boolean;
  /** Shown move's value minus the best move's value. Negative when the shown move is worse. */
  swing: number;
  /** How many of the searched moves sit within AMBIGUOUS_CP of the best. */
  plausible: number;
  /** Best move's value minus the second move's value. 0 when only one move was searched. */
  bestGap: number;
}

/**
 * Blunder: a large drop is easier to call. Several plausible moves make it harder.
 * Safe: a wide gap under the shown move is easier. A safe move with no drop is
 * not given the worst score; closeness to the next move is the hardness, and
 * it stays on the same scale as a modest blunder rather than beyond every drop.
 */
export function sobHardness(parts: SobParts): number {
  const drop = Math.max(0, -parts.swing);
  const crowd = Math.max(1, parts.plausible);
  if (!parts.isSafe) {
    return crowd * 40 - Math.min(drop, 3000) / 10;
  }
  const gap = Math.max(0, parts.bestGap);
  return crowd * 25 - Math.min(gap, 1500) / 20;
}

export function assignBands<T extends { id: string; theme: string; raw: number }>(rows: readonly T[]): Map<string, number> {
  const byTheme = new Map<string, T[]>();
  for (const row of rows) {
    const list = byTheme.get(row.theme) ?? [];
    list.push(row);
    byTheme.set(row.theme, list);
  }
  const out = new Map<string, number>();
  for (const list of byTheme.values()) {
    const sorted = [...list].sort((a, b) => a.raw - b.raw || a.id.localeCompare(b.id));
    sorted.forEach((row, index) => {
      const band = Math.min(BANDS - 1, Math.floor((index * BANDS) / sorted.length));
      out.set(row.id, band);
    });
  }
  return out;
}

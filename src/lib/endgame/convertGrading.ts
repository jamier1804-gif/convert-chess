// Pure move-quality grading for Convert It, extracted from
// src/routes/convert-it/+page.svelte so it can be unit tested without the
// Svelte component harness.

export type MoveQuality = 'blunder' | 'mistake' | 'inaccuracy' | 'good' | 'best';

/** Still a forced win (mate score or tablebase win) after the move: never a mistake. */
const SENTINEL_CP_FLOOR = 2000;
/** Mate/tablebase sentinels are scaled by distance-to-zeroing, not pawns — clamp
 *  before feeding winPercent so a huge sentinel doesn't read as a bigger swing
 *  than an actual mate/tablebase win is. */
const WIN_PERCENT_CLAMP_CP = 1000;

/** Lichess-style win probability (0-100) for a centipawn eval. */
export function winPercent(cp: number): number {
  const clamped = Math.max(-WIN_PERCENT_CLAMP_CP, Math.min(WIN_PERCENT_CLAMP_CP, cp));
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * clamped)) - 1);
}

export function gradeMoveQuality(
  beforeWhiteCp: number,
  afterWhiteCp: number,
  playerColor: 'white' | 'black',
  isBestMove: boolean,
): MoveQuality {
  if (isBestMove) return 'best';

  const sign = playerColor === 'black' ? -1 : 1;
  const before = beforeWhiteCp * sign;
  const after = afterWhiteCp * sign;

  if (after >= SENTINEL_CP_FLOOR) return 'good';

  // Lichess (lila Advice.scala) uses 0.3/0.2/0.1 on winningChances in [-1, 1];
  // on this 0-100 win% scale that is 15/10/5 points.
  const drop = winPercent(before) - winPercent(after);
  let quality: MoveQuality;
  if (drop >= 15) quality = 'blunder';
  else if (drop >= 10) quality = 'mistake';
  else if (drop >= 5) quality = 'inaccuracy';
  else quality = 'good';

  // Still clearly winning afterwards: at worst an inaccuracy, never a mistake/blunder.
  if (after >= 300 && (quality === 'blunder' || quality === 'mistake')) {
    quality = 'inaccuracy';
  }
  return quality;
}

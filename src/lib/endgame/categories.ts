// Coarse endgame-type taxonomy — the axis ConvertChess reports "strengths &
// weaknesses" along. Five buckets, deliberately few, each derivable BOTH from
// Lichess theme tags (puzzle pools) and from raw piece composition (anything
// else). Keep this list in sync with any UI that labels categories.

export type EndgameCategory = 'pawn' | 'rook' | 'minor' | 'queen' | 'other';

export const ENDGAME_CATEGORIES: EndgameCategory[] = ['pawn', 'rook', 'minor', 'queen', 'other'];

export const CATEGORY_LABEL: Record<EndgameCategory, string> = {
  pawn: 'Pawn endings',
  rook: 'Rook endings',
  minor: 'Minor-piece endings',
  queen: 'Queen endings',
  other: 'Other endings',
};

/**
 * Map Lichess puzzle theme tags to a category. Returns null when the tags carry
 * no endgame signal, so callers can fall back to `categoryFromFen`.
 * Priority queen > rook > minor > pawn matches how Lichess itself assigns the
 * mutually-exclusive `*Endgame` tags.
 */
export function categoryFromThemes(themes: readonly string[]): EndgameCategory | null {
  const t = new Set(themes);
  if (t.has('queenEndgame') || t.has('queenRookEndgame')) return 'queen';
  if (t.has('rookEndgame')) return 'rook';
  if (t.has('bishopEndgame') || t.has('knightEndgame')) return 'minor';
  if (t.has('pawnEndgame')) return 'pawn';
  return null;
}

/**
 * Classify from the board alone: look at non-king, non-pawn material across
 * BOTH sides. Same priority order as the tag mapping.
 */
export function categoryFromFen(fen: string): EndgameCategory {
  const board = fen.split(' ')[0];
  let hasQ = false, hasR = false, hasMinor = false, hasPawn = false;
  for (const ch of board) {
    switch (ch) {
      case 'Q': case 'q': hasQ = true; break;
      case 'R': case 'r': hasR = true; break;
      case 'B': case 'b': case 'N': case 'n': hasMinor = true; break;
      case 'P': case 'p': hasPawn = true; break;
    }
  }
  if (hasQ) return 'queen';
  if (hasR) return 'rook';
  if (hasMinor) return 'minor';
  if (hasPawn) return 'pawn';
  return 'other';
}

/** Best available classification: tags first, board as fallback. */
export function classifyEndgame(fen: string, themes: readonly string[] = []): EndgameCategory {
  return categoryFromThemes(themes) ?? categoryFromFen(fen);
}

/** Narrow an untrusted string to a known category, else null. */
export function asEndgameCategory(v: unknown): EndgameCategory | null {
  return typeof v === 'string' && (ENDGAME_CATEGORIES as string[]).includes(v)
    ? (v as EndgameCategory)
    : null;
}

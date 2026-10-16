import type { EndgameCategory } from '$lib/endgame/categories';
import type { Platform } from '$lib/import/types';

export interface PublicScanBreakdown {
  category: EndgameCategory;
  winning: number;
  missed: number;
}

/** A verified winning position from a game the player did not win.
 * This is NOT necessarily a single-move blunder; don't label it one. */
export interface PublicScanExample {
  fen: string;
  playerColor: 'white' | 'black';
  category: EndgameCategory;
  sourceUrl: string;
  playedAt: string | null;
  opponent: string | null;
}

export interface PublicScanWorst {
  fen: string;
  playerColor: 'white' | 'black';
  category: EndgameCategory;
  blunderSan: string;
  bestMoveSan: string | null;
  sourceUrl: string;
  playedAt: string | null;
  opponent: string | null;
  droppedTo: 'draw' | 'loss';
}

export interface PublicScanReport {
  id: string;
  platform: Platform;
  username: string;
  scannedAt: string;
  gamesScanned: number;
  exactEndgamesChecked: number;
  winningEndgames: number;
  missedWins: number;
  breakdown: PublicScanBreakdown[];
  worst: PublicScanWorst | null;
  /** Present on new scans; legacy cached reports predate the evidence board. */
  example?: PublicScanExample | null;
  /** The player's rating from their own game headers (v3+ reports). */
  rating?: { rating: number; speed: string | null } | null;
  /** Endgames left out as bullet or time scrambles (v3+ reports). */
  skippedScrambles?: number;
}

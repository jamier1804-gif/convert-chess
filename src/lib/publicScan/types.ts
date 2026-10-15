import type { EndgameCategory } from '$lib/endgame/categories';
import type { Platform } from '$lib/import/types';

export interface PublicScanBreakdown {
  category: EndgameCategory;
  winning: number;
  missed: number;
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
}

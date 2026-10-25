// Positions from the player's own games: endgames where they let a win or a
// draw slip, found by scanning their linked Lichess or Chess.com account.
// They turn up as one round of a normal Convert It or Hold the Draw run.
//
// Stored in the training_packs table (one row per scan; the newest row is
// current). Rows saved by the old focus page can also hold judge/solve
// drills; those are ignored when read back.

import type { EndgameCategory } from '$lib/endgame/categories';
import type { Platform, PlayerResult } from '$lib/import/types';
import type { PackSpeed } from '$lib/import';

/** Most positions kept from the player's games at once. */
export const MAX_GAME_POSITIONS = 30;
/** Convert: keep the win for this many of your moves past the slip. */
export const CONVERT_KEEP_MOVES = 6;
/** Hold: survive this many of your moves to keep the draw. */
export const HOLD_SURVIVE_MOVES = 10;
/** A position that slipped again comes back after this long. */
export const RETRY_HOURS = 20;
/** Premium accounts are rescanned automatically once the last scan is this old. */
export const AUTO_RESCAN_DAYS = 3;
/** Free accounts can refresh their complete report weekly. */
export const FREE_RESCAN_DAYS = 7;

export interface GamePositionMeta {
  source: 'game';
  category: EndgameCategory;
  gameUrl?: string;
  playedAt?: string | null;
  speed?: string | null;
  opponent?: string | null;
  /** The move the player chose in the game, and the one that kept it. */
  playedSan?: string;
  bestSan?: string | null;
  /** Short best continuation, including bestSan as its first move. */
  bestLineSan?: string[];
  verdictSource?: 'tablebase' | 'engine';
  originalResult?: PlayerResult | null;
}

export interface GamePosition {
  /** convert: you were winning here. hold: it was a tablebase draw. */
  kind: 'convert' | 'hold';
  id: string;
  fen: string;
  /** One ply earlier, so the opponent's real move is played onto the board first. */
  preFen: string | null;
  openingUci: string | null;
  moveCap: number;
  meta: GamePositionMeta;
}

export interface GamePositionResult {
  /** True once beaten, and it stays true. */
  correct: boolean;
  /** When the latest attempt finished. */
  at: string;
  attempts?: number;
}

export interface LinkedAccount {
  platform: Platform;
  username: string;
  speeds: PackSpeed[];
}

export interface MyGames {
  id: string;
  scannedAt: string;
  account: LinkedAccount | null;
  /** The complete free report, including positions that are not trainable today. */
  reportPositions: GamePosition[];
  /** Positions currently available to the training modes. */
  positions: GamePosition[];
  results: Record<string, GamePositionResult>;
  trainingAllowance: {
    used: number;
    limit: number | null;
    remaining: number | null;
    resetAt: string | null;
  };
}

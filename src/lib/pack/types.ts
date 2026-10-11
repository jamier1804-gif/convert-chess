// The persisted adaptive focus: the account scan and evidence explaining the
// player's highest-priority endgame category. The existing drill payload is
// retained for backwards compatibility with packs already stored in Supabase;
// new product surfaces send players to the endless category stream instead.

import type { EndgameCategory } from '$lib/endgame/categories';
import type { Drill } from '$lib/training/drills';
import type { Platform, PlayerResult } from '$lib/import/types';
import type { PackSpeed } from '$lib/import';

/** Most drills one stored focus may hold (validation cap; packs saved before
 * rematches held a 12-drill sample). */
export const PACK_SIZE = 12;
/** Re-check the linked public profile after three days. */
export const FOCUS_REFRESH_DAYS = 3;
/** Most rematches (game positions) kept on one focus. */
export const REMATCH_SLOTS = 10;
/** A lost rematch comes back after this long ("back tomorrow"). */
export const REMATCH_RETRY_HOURS = 20;
/** Convert rematch: keep the win for this many of your moves to reclaim it. */
export const REMATCH_CONVERT_MOVES = 6;
/** Hold rematch: survive this many of your moves to reclaim it. */
export const REMATCH_HOLD_MOVES = 10;
/** Quick drills of the same ending played before a rematch. */
export const WARMUP_SIZE = 3;

export type PackSource = 'game' | 'site' | 'focus';
export type PackStage = 'replay' | 'pattern' | 'test';

export interface PackDrillMeta {
  source: PackSource;
  /** Legacy chapter metadata retained for already-saved drill results. */
  stage?: PackStage;
  category: EndgameCategory;
  /** game: where it came from and what happened. */
  gameUrl?: string;
  playedAt?: string | null;
  speed?: string | null;
  opponent?: string | null;
  playedSan?: string;
  bestSan?: string | null;
  /** game: how the real game ended for the player — sets the points at stake. */
  originalResult?: PlayerResult | null;
  /** site: which mode it was missed in. */
  mode?: string;
  missedAt?: string | null;
}

export type PackDrill = Drill & { meta: PackDrillMeta };

export interface PackResult {
  /** Rematches: true once reclaimed, and it stays true. */
  correct: boolean;
  /** When the latest attempt finished. */
  at: string;
  /** Rematches: how many times it has been played. */
  attempts?: number;
}

/** Endgame points thrown away in the player's own games, and how many of
 * them they have won back in rematches, across every scan. */
export interface PointsLedger {
  lost: number;
  reclaimed: number;
}

export type PackDiagnosisConfidence = 'low' | 'medium' | 'high';

/** The evidence behind the current focus, stored with the pack so the product
 * can explain the recommendation instead of presenting an opaque label. */
export interface PackDiagnosis {
  category: EndgameCategory;
  confidence: PackDiagnosisConfidence;
  gameMistakes: number;
  siteMisses: number;
  carryOvers: number;
  candidateEndgames: number;
  reason: string;
}

export interface TrainingPack {
  id: string;
  createdAt: string;
  expiresAt: string;
  platform: Platform | null;
  username: string | null;
  speeds: PackSpeed[];
  weakness: EndgameCategory;
  diagnosis: PackDiagnosis | null;
  drills: PackDrill[];
  results: Record<string, PackResult>;
}

/** A drill the player missed on the site, as the server reports it. */
export interface SiteMiss {
  gameKey: string;
  contentId: string;
  category: EndgameCategory | null;
  missedAt?: string | null;
}

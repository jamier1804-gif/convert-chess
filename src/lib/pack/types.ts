// The persisted adaptive focus: the account scan and evidence explaining the
// player's highest-priority endgame category. The existing drill payload is
// retained for backwards compatibility with packs already stored in Supabase;
// new product surfaces send players to the endless category stream instead.

import type { EndgameCategory } from '$lib/endgame/categories';
import type { Drill } from '$lib/training/drills';
import type { Platform } from '$lib/import/types';
import type { PackSpeed } from '$lib/import';

/** Legacy persisted sample size; the live trainer itself is endless. */
export const PACK_SIZE = 12;
/** At most this many drills from the player's own games. */
export const PACK_GAME_SLOTS = 4;
/** At most this many drills they missed on the site. */
export const PACK_SITE_SLOTS = 3;
/** Re-check the linked public profile after three days. */
export const FOCUS_REFRESH_DAYS = 3;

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
  /** site: which mode it was missed in. */
  mode?: string;
  missedAt?: string | null;
}

export type PackDrill = Drill & { meta: PackDrillMeta };

export interface PackResult {
  correct: boolean;
  at: string;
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

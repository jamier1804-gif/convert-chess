// Loss-mechanism breakdown — the second axis of the diagnosis, alongside
// endgame category. Category answers "which ending"; this answers "how did
// it actually go wrong", using data the client's blunder sweep already
// computed (see blunderScan.ts) rather than any new engine analysis:
//
//   conversion     — was winning (target 'win'), let it slip. A calculation
//                    or technique problem in a position that should score.
//   defence        — was holding a draw (target 'draw'), let it slip. A
//                    different skill: finding the only move under pressure.
//   slow_bleed     — had an edge at some point, but it eroded over several
//                    moves rather than one identifiable blunder (positional
//                    drift, not a single tactical miss).
//   already_behind — never had a winning/holdable position in the scanned
//                    window; the game was lost before the ending even
//                    started. Not an endgame-technique issue at all.
//
// Every number here traces back to a real evaluated position from the
// player's own games — nothing is inferred or guessed.

import type { ReplayableEndgame, UnexplainedLoss } from './types';

export type LossMechanism = 'conversion' | 'defence' | 'slow_bleed' | 'already_behind';

export const MECHANISM_LABEL: Record<LossMechanism, string> = {
  conversion: 'Failed to convert a winning position',
  defence: 'Failed to hold a drawn position',
  slow_bleed: 'Advantage eroded gradually — no single blunder',
  already_behind: 'Already worse before the ending started',
};

/** One line of "why", for a coach-voice sentence — not a section header. */
export const MECHANISM_INSIGHT: Record<LossMechanism, string> = {
  conversion:
    'You get winning positions here — the leak is turning them into points. That is a calculation and technique problem, not a judgement one.',
  defence:
    'You get to drawable positions here — the leak is holding them under pressure. That is about finding the one only-move, not avoiding the position.',
  slow_bleed:
    'Nothing collapses in one move — the advantage just erodes over several. That points at positional decisions, not tactics.',
  already_behind:
    'Most of these losses were already lost before the ending even began. The leak is earlier in the game, not in endgame technique.',
};

export interface MechanismBreakdown {
  mechanism: LossMechanism;
  label: string;
  insight: string;
  count: number;
  /** Share of accounted losses this mechanism explains, as a whole %. */
  pct: number;
}

const ORDER: LossMechanism[] = ['conversion', 'defence', 'slow_bleed', 'already_behind'];

/**
 * Roll the sweep's positions + unexplained losses up into a mechanism
 * breakdown. `positions`/`unexplained` should already be scoped to whichever
 * category is being diagnosed (both `StoredDiagnosis.positions` and
 * `.full.positions[category]` qualify). Only `tier: 'lost'` positions count —
 * 'long-win' entries are filler for a thin account, not losses.
 */
export function diagnoseMechanism(
  positions: readonly ReplayableEndgame[],
  unexplained: readonly UnexplainedLoss[],
): MechanismBreakdown[] {
  const counts: Record<LossMechanism, number> = {
    conversion: 0, defence: 0, slow_bleed: 0, already_behind: 0,
  };
  for (const p of positions) {
    if (p.tier !== 'lost') continue;
    if (p.target === 'win') counts.conversion++;
    else if (p.target === 'draw') counts.defence++;
  }
  for (const u of unexplained) {
    if (u.reason === 'slow_bleed') counts.slow_bleed++;
    else if (u.reason === 'already_behind') counts.already_behind++;
  }

  const total = ORDER.reduce((n, m) => n + counts[m], 0);
  if (!total) return [];

  return ORDER
    .map((mechanism) => ({
      mechanism,
      label: MECHANISM_LABEL[mechanism],
      insight: MECHANISM_INSIGHT[mechanism],
      count: counts[mechanism],
      pct: Math.round((counts[mechanism] / total) * 100),
    }))
    .filter((m) => m.count > 0)
    .sort((a, b) => b.count - a.count);
}

/** The single dominant mechanism, or null when there's nothing to report. */
export function dominantMechanism(breakdown: readonly MechanismBreakdown[]): LossMechanism | null {
  return breakdown[0]?.mechanism ?? null;
}

// Coarse endgame weakness diagnosis — NO ENGINE.
//
// Everything here is derived from two facts we already have per game: which
// endgame TYPE it reached (classifyEndgame on the entry FEN) and how it ENDED
// for the player (W/D/L, straight from the game result). We deliberately do
// NOT claim "you were winning and threw it" — that needs an eval at entry
// (Phase 1+ of docs/game-import-scoping.md). What we can say honestly:
//
//   "You reached a rook ending in 11 of your last 40 games and lost 7 of them."
//
// Weaknesses are ranked by LIFT — how much a category's loss rate exceeds the
// player's OWN overall endgame loss rate — not by absolute loss rate, so we
// flag what's disproportionately bad, not just what's hard. `weaknesses[0]`
// drives the training pack (src/lib/training/pack.ts).

import type { GameEndgameAnalysis } from './types';
import {
  ENDGAME_CATEGORIES,
  CATEGORY_LABEL,
  type EndgameCategory,
} from '$lib/endgame/categories';
import type { GameKey } from '$lib/data/skills';

/** A bucket needs at least this many reached endgames to carry a real signal. */
export const MIN_REACHED = 4;

export interface CategoryDiagnosis {
  category: EndgameCategory;
  label: string;
  reached: number;
  won: number;
  drawn: number;
  lost: number;
  /** (won + drawn) / reached as a whole %, or null below MIN_REACHED. */
  heldRate: number | null;
  /** lost / reached as a whole %, or null below MIN_REACHED. */
  lossRate: number | null;
  enoughData: boolean;
}

export interface ModeRecommendation {
  gameKey: GameKey;
  route: string;
  name: string;
  /** One sentence tying the weakness to the mode. */
  reason: string;
}

/**
 * A category you lose *disproportionately* — measured against your own overall
 * endgame miss rate, not in absolute terms. Losing 45% of your rook endings
 * isn't a rook weakness if you lose 42% of everything; losing 45% when your
 * baseline is 25% is.
 */
export interface WeaknessEntry {
  category: EndgameCategory;
  label: string;
  reached: number;
  won: number;
  drawn: number;
  lost: number;
  /** lost / reached, as a whole %. Draws don't count — this is games actually lost. */
  missPct: number;
  /** Your overall endgame miss rate on the same scale, as a whole %. */
  baselinePct: number;
  /** missPct − baselinePct. Positive = you do worse here than your own average. */
  liftPct: number;
  /** 0 = your single biggest leak. */
  rank: number;
  /** 'strong' = clears LIFT_THRESHOLD over your own average — a real, named
      leak. 'soft' = still your worst bucket, but not dramatically so — said
      more gently, never "your weak spot". */
  confidence: 'strong' | 'soft';
}

/** Above this lift (in whole %) a category counts as a real weakness. */
export const LIFT_THRESHOLD = 12;

export interface AccountDiagnosis {
  /** All five buckets, in ENDGAME_CATEGORIES order (stable for the UI). */
  categories: CategoryDiagnosis[];
  /** Endgames that crossed the boundary, any type. */
  totalReached: number;
  /** Ranked list of categories you lose disproportionately. [] when none stand out. */
  weaknesses: WeaknessEntry[];
  /** `weaknesses[0]?.category` — kept for callers that only want the top one. */
  weakest: EndgameCategory | null;
  /** Present whenever `weakest` is. */
  recommendation: ModeRecommendation | null;
}

// weakest category → the mode that best trains it. Kept here (not in skills.ts)
// because the *reason* copy is diagnosis-specific.
const RECS: Record<EndgameCategory, ModeRecommendation> = {
  pawn: {
    gameKey: 'countdown',
    route: '/endgame-rush/mixed?time=120',
    name: 'Puzzle Rush',
    reason:
      'Pawn endings live or die on exact king-and-pawn counting. Puzzle Rush drills that under a clock.',
  },
  rook: {
    gameKey: 'convert-it',
    route: '/convert-it',
    name: 'Convert It',
    reason:
      'Rook endings are the most common ending — and the easiest to let slip. Convert It makes you convert them against an engine that fights back.',
  },
  minor: {
    gameKey: 'countdown',
    route: '/endgame-rush/mixed?time=120',
    name: 'Puzzle Rush',
    reason:
      'Bishop and knight endings reward pattern knowledge. Puzzle Rush throws a lot of them at you, fast.',
  },
  queen: {
    gameKey: 'hold-the-draw',
    route: '/hold-the-draw',
    name: 'Hold the Draw',
    reason:
      'Queen endings turn on a single check. Hold the Draw trains you to find the only move that survives.',
  },
  other: {
    gameKey: 'mate-rush',
    route: '/mate-rush',
    name: 'Mate Rush',
    reason:
      'Start with clean mating technique — it is the base every other ending is built on.',
  },
};

/**
 * Roll the per-game analyses up into a per-category picture and pick the
 * weakness. Games that never reached an endgame are ignored.
 */
export function diagnoseEndgames(analyses: GameEndgameAnalysis[]): AccountDiagnosis {
  const tally = new Map<EndgameCategory, { won: number; drawn: number; lost: number }>();
  for (const c of ENDGAME_CATEGORIES) tally.set(c, { won: 0, drawn: 0, lost: 0 });

  for (const a of analyses) {
    if (!a.reachedEndgame || !a.endgame) continue;
    const t = tally.get(a.endgame.category)!;
    if (a.playerResult === 'win') t.won++;
    else if (a.playerResult === 'draw') t.drawn++;
    else t.lost++;
  }

  const categories: CategoryDiagnosis[] = ENDGAME_CATEGORIES.map((category) => {
    const t = tally.get(category)!;
    const reached = t.won + t.drawn + t.lost;
    const enoughData = reached >= MIN_REACHED;
    return {
      category,
      label: CATEGORY_LABEL[category],
      reached,
      won: t.won,
      drawn: t.drawn,
      lost: t.lost,
      heldRate: enoughData ? Math.round(((t.won + t.drawn) / reached) * 100) : null,
      lossRate: enoughData ? Math.round((t.lost / reached) * 100) : null,
      enoughData,
    };
  });

  const totalReached = categories.reduce((n, c) => n + c.reached, 0);
  const totalLost = categories.reduce((n, c) => n + c.lost, 0);
  const baseline = totalReached ? (totalLost / totalReached) * 100 : 0;

  const weaknesses = rankWeaknesses(categories, baseline);
  const weakest = weaknesses[0]?.category ?? null;
  return {
    categories,
    totalReached,
    weaknesses,
    weakest,
    recommendation: weakest ? RECS[weakest] : null,
  };
}

const miss = (c: CategoryDiagnosis) => (c.reached ? (c.lost / c.reached) * 100 : 0);

function entryFor(
  c: CategoryDiagnosis,
  baseline: number,
  rank: number,
  confidence: WeaknessEntry['confidence'],
): WeaknessEntry {
  const missPct = Math.round(miss(c));
  return {
    category: c.category, label: c.label,
    reached: c.reached, won: c.won, drawn: c.drawn, lost: c.lost,
    missPct, baselinePct: Math.round(baseline), liftPct: Math.round(miss(c) - baseline), rank, confidence,
  };
}

/**
 * Rank categories by how much *worse* than the player's own baseline they are.
 * Keeps every category that clears both MIN_REACHED and LIFT_THRESHOLD, ordered
 * worst-first — these are 'strong' entries, the confident "your weak spot" case.
 *
 * When nothing clears that bar, we still say something rather than go quiet —
 * a well-sampled account's worst-performing bucket becomes a 'soft' entry
 * (only when it's actually losing anything; a clean worst-of-the-bunch at 0%
 * is a genuinely good result, not a leak to name). Only a truly thin account
 * — nothing anywhere clears MIN_REACHED — falls back to raw loss counts, and
 * only silence (`[]`) when even that finds nothing worth naming.
 */
export function rankWeaknesses(categories: CategoryDiagnosis[], baseline: number): WeaknessEntry[] {
  // 'other' means the board holds nothing but the two kings (see
  // categoryFromFen) — a dead draw you cannot lose, with no drill content in
  // any pool. It can never be a real weakness, so it never gets ranked.
  const rankable = categories.filter((c) => c.category !== 'other');

  const qualifying = rankable
    .filter((c) => c.reached >= MIN_REACHED && miss(c) - baseline > LIFT_THRESHOLD)
    .sort((a, b) => miss(b) - miss(a) || b.lost - a.lost || b.reached - a.reached);

  if (qualifying.length) return qualifying.map((c, i) => entryFor(c, baseline, i, 'strong'));

  const wellSampled = rankable.filter((c) => c.reached >= MIN_REACHED);
  if (wellSampled.length) {
    const worst = wellSampled.reduce((a, b) => {
      if (miss(b) !== miss(a)) return miss(b) > miss(a) ? b : a;
      if (b.lost !== a.lost) return b.lost > a.lost ? b : a;
      return b.reached > a.reached ? b : a;
    });
    return miss(worst) > 0 ? [entryFor(worst, baseline, 0, 'soft')] : [];
  }

  const soft = rankable
    .filter((c) => c.lost >= 2)
    .sort((a, b) => b.lost - a.lost || miss(b) - miss(a) || b.reached - a.reached)[0];
  return soft ? [entryFor(soft, baseline, 0, 'soft')] : [];
}

/**
 * Worst bucket = highest loss rate among buckets with enough data; ties break
 * toward more losses, then more reached. If nothing clears MIN_REACHED we fall
 * back to whichever bucket has the most outright losses (need ≥ 2), so a
 * newer account still gets pointed somewhere — else null.
 */
export function pickWeakest(categories: CategoryDiagnosis[]): EndgameCategory | null {
  const rated = categories.filter((c) => c.enoughData && c.lossRate != null);
  if (rated.length) {
    const worst = rated.reduce((a, b) => {
      if (b.lossRate! !== a.lossRate!) return b.lossRate! > a.lossRate! ? b : a;
      if (b.lost !== a.lost) return b.lost > a.lost ? b : a;
      return b.reached > a.reached ? b : a;
    });
    // A bucket you're not actually losing isn't a weakness worth flagging.
    return worst.lossRate! > 0 ? worst.category : null;
  }
  const byLosses = categories
    .filter((c) => c.lost >= 2)
    .sort((a, b) => b.lost - a.lost || b.reached - a.reached);
  return byLosses[0]?.category ?? null;
}

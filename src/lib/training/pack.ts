// What a category's training session is made of.
//
// This used to be a checklist of four separate mode runs you ticked off. That
// model was broken: it called itself "complete" the moment you *finished* four
// runs regardless of how you played, so you could get every drill wrong and
// still go green. It's now one endless session at /train that mixes these drill
// kinds together, graded against a real benchmark (see mastery.ts).
//
// This module is the static registry of WHICH kinds a category can mix. The
// actual positions are loaded from each mode's pool at runtime — see drills.ts.

import { CATEGORY_LABEL, type EndgameCategory } from '$lib/endgame/categories';

export type StationId = 'judge' | 'solve' | 'convert' | 'hold' | 'mate';

export interface PackStation {
  id: StationId;
  /** Action verb, e.g. "Judge it" — shown as a chip on the homepage card. */
  verb: string;
  /** The mode this drill kind comes from, e.g. "Safe or Blunder". */
  name: string;
  /** One line on what this kind trains. */
  blurb: string;
}

export interface TrainingPack {
  category: EndgameCategory;
  /** e.g. "Rook Endings Training Pack". */
  label: string;
  stations: PackStation[];
}

// ── Which modes can serve which category ─────────────────────────────────────
// All four real categories now carry all four kinds. Finish It's own pool only
// covers rook + queen, so pawn/minor conversions come from the separate
// convert-extra pool (see drills.ts EXTRA_CONVERT_TYPES); Hold the Draw's
// material-agnostic archetypes are placed by board material.
const STATIONS_BY_CATEGORY: Record<EndgameCategory, StationId[]> = {
  rook: ['judge', 'solve', 'convert', 'hold'],
  pawn: ['judge', 'solve', 'convert', 'hold'],
  minor: ['judge', 'solve', 'convert', 'hold'],
  queen: ['judge', 'solve', 'convert', 'hold'],
  // 'other' is the bare-kings bucket — no pool has content for it and it can
  // never be ranked as a weakness (see diagnose.rankWeaknesses). Kept only so
  // the record is total.
  other: ['judge', 'solve', 'mate'],
};

interface StationSpec {
  verb: string;
  name: string;
  blurb: (catLabel: string) => string;
}

const SPECS: Record<StationId, StationSpec> = {
  judge: {
    verb: 'Judge it',
    name: 'Safe or Blunder',
    blurb: (l) => `Call a ${l} move safe or a blunder — then punish it.`,
  },
  solve: {
    verb: 'Solve it',
    name: 'Puzzle Rush',
    blurb: (l) => `Find the winning line in a ${l}.`,
  },
  convert: {
    verb: 'Convert it',
    name: 'Convert It',
    blurb: (l) => `You're winning a ${l} — beat the engine.`,
  },
  hold: {
    verb: 'Hold it',
    name: 'Hold the Draw',
    blurb: (l) => `A ${l} that looks lost is a draw. Defend it.`,
  },
  mate: {
    verb: 'Sharpen it',
    name: 'Mate Rush',
    blurb: () => 'Clean mating technique — the base every ending is built on.',
  },
};

/** Where the homepage's training card sends you: the endless themed session. */
export const trainHref = (category: EndgameCategory) => `/train?category=${category}`;

/** Describe the training session for a weakness category. */
export function buildPack(category: EndgameCategory): TrainingPack {
  const short = CATEGORY_LABEL[category].replace(/ endings?$/i, '').toLowerCase() + ' ending';
  const title = CATEGORY_LABEL[category].replace(/\b\w/g, (c) => c.toUpperCase());
  const stations = STATIONS_BY_CATEGORY[category].map((id): PackStation => ({
    id,
    verb: SPECS[id].verb,
    name: SPECS[id].name,
    blurb: SPECS[id].blurb(short),
  }));
  return { category, label: `${title} Training Pack`, stations };
}

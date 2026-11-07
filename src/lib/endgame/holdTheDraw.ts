// Hold the Draw — round metadata + static position-pool loading.
//
// The mirror image of Convert It. Convert It hands you a position you're
// winning and asks you to finish the job; Hold the Draw hands you a
// position where the defender is materially worse or close to a familiar
// losing pattern, but which is objectively a draw. The player must preserve
// that exact result against an attacker that keeps posing problems.
//
// Positions come from a static pool built offline by
// scripts/generate-hold-the-draw-pool.mjs: every entry is <=7 pieces and
// verified against the Syzygy/Lichess tablebase (objectively drawn for the
// defender), confirmed to have a narrow draw (only a handful of defender
// moves hold, the rest lose) and to need at
// least 6 accurate moves before it becomes a trivial draw. The defender is
// always normalised to White in the stored FEN, so the player always plays
// White — same simplification Convert It makes.
//
// What the offline pipeline can't yet reach: archetypes that need more
// than 7 pieces (most genuine fortresses, opposite-coloured-bishop
// endings with several pawns). HoldType keeps entries for those so a
// later, slower deep-search pass can add them without a code change, but
// the live round order only ever draws from archetypes actually present
// in the shipped pool (see pickRoundOrder).

import { Chess } from 'chess.js';

export type HoldType =
  | 'philidor_rook_defence'
  | 'passive_vs_active_rook'
  | 'wrong_bishop_rook_pawn'
  | 'fortress'
  | 'opposite_coloured_bishops'
  | 'stalemate_resource'
  | 'pawn_ending_opposition';

export interface HoldConfig {
  type: HoldType;
  label: string;
  // One-line "what you're being asked to hold" shown in the lobby / tag.
  blurb: string;
}

export const HOLD_CONFIGS: Record<HoldType, HoldConfig> = {
  philidor_rook_defence: {
    type: 'philidor_rook_defence',
    label: 'Philidor Rook Defence',
    blurb: 'Rook vs rook and a pawn — keep the third rank, then check from behind.',
  },
  passive_vs_active_rook: {
    type: 'passive_vs_active_rook',
    label: 'Passive vs Active Rook',
    blurb: 'Your rook is tied down and theirs is free — hold anyway.',
  },
  wrong_bishop_rook_pawn: {
    type: 'wrong_bishop_rook_pawn',
    label: 'Wrong Bishop + Rook Pawn',
    blurb: 'The bishop is the wrong colour for the queening square — reach the corner.',
  },
  fortress: {
    type: 'fortress',
    label: 'Fortress',
    blurb: "Build a wall the extra material can't break.",
  },
  opposite_coloured_bishops: {
    type: 'opposite_coloured_bishops',
    label: 'Opposite-Coloured Bishops',
    blurb: 'A pawn or two down, but the bishops can never trade — blockade.',
  },
  stalemate_resource: {
    type: 'stalemate_resource',
    label: 'Stalemate Resource',
    blurb: 'Down heavy material — the only way out is to have no moves at all.',
  },
  pawn_ending_opposition: {
    type: 'pawn_ending_opposition',
    label: 'Pawn Ending — Opposition',
    blurb: 'A losing-looking king-and-pawn ending saved by the opposition.',
  },
};

export const ALL_HOLD_TYPES: HoldType[] = Object.keys(HOLD_CONFIGS) as HoldType[];

// Which defensive archetypes belong to a coarse endgame category — used by the
// adaptive trainer to run a category-locked Hold the Draw. Queen endings have no
// clean fortress archetype here, so there's no `queen` entry.
export const HOLD_TYPES_BY_CATEGORY: Partial<Record<'pawn' | 'rook' | 'minor' | 'queen' | 'other', HoldType[]>> = {
  rook: ['philidor_rook_defence', 'passive_vs_active_rook'],
  pawn: ['pawn_ending_opposition'],
  minor: ['wrong_bishop_rook_pawn', 'opposite_coloured_bishops', 'fortress'],
};

// Easiest -> hardest, a judgment call (no measured-difficulty data backs
// this). Pawn opposition is a single concept most players can learn in an
// afternoon; the passive-rook grind is the one with the most ways to
// quietly drift into a lost position.
const HOLD_DIFFICULTY_ORDER: HoldType[] = [
  'pawn_ending_opposition',
  'stalemate_resource',
  'wrong_bishop_rook_pawn',
  'philidor_rook_defence',
  'opposite_coloured_bishops',
  'fortress',
  'passive_vs_active_rook',
];

// Picks `count` round types out of whatever archetypes the shipped pool
// actually contains (`available`), then sorts into an ascending
// difficulty curve — same idea as Convert It's pickRoundOrder, but the
// type set is passed in rather than fixed, because the offline miner
// fills archetypes in asynchronously and a fresh pool may only have a
// few. Cycles through additional shuffled-then-sorted passes when
// `count` exceeds the number of available types, never repeating a type
// back-to-back.
export function pickRoundOrder(count: number, available: HoldType[]): HoldType[] {
  const pool = available.length ? [...new Set(available)] : [...ALL_HOLD_TYPES];
  const order: HoldType[] = [];
  while (order.length < count) {
    let chunk: HoldType[] = [];
    for (let attempt = 0; attempt < 20; attempt++) {
      const shuffled = [...pool];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      const candidate = shuffled.slice(0, Math.max(1, count - order.length));
      candidate.sort(
        (a, b) => HOLD_DIFFICULTY_ORDER.indexOf(a) - HOLD_DIFFICULTY_ORDER.indexOf(b),
      );
      chunk = candidate;
      if (order.length === 0 || pool.length === 1 || candidate[0] !== order[order.length - 1]) break;
    }
    order.push(...chunk);
  }
  return order.slice(0, count);
}

export interface HoldPoolEntry {
  /** The course theme this position belongs to (level positions only; see courseGames.ts). */
  theme?: string;
  id: string;
  archetype: HoldType;
  // White-to-move position — what the round actually opens with once the
  // engine has played its opening attacking move. White is always the
  // defender (the side that must hold the draw).
  fen: string;
  // Black-to-move position one ply earlier; the live app plays the
  // attacker's verified opening move from here before handing over
  // control, so the player lands on a position where the attacking side
  // has just pressed. null for entries with no natural predecessor (seed
  // grid / study positions) — the mode then starts the player defending
  // from `fen` directly.
  preFen: string | null;
  // The exact move connecting preFen to fen. The live mode must replay this
  // verified transition rather than asking a heuristic engine to choose a
  // different position on the fly.
  opening_move: string | null;
  // Legacy generation signal. For material-down positions this may be a
  // material-deficit proxy rather than a literal engine evaluation; it is
  // retained for pool compatibility and is not shown as an engine score.
  shallow_eval: number;
  // The objective eval. 0 for a tablebase-verified draw; a small cp value
  // from a deep search for the (not-yet-mined) >7-piece archetypes.
  deep_eval: number;
  // UCI moves that, from `fen`, preserve the draw. Usually 1-3; selected
  // rook endings allow up to 5. Every other legal move loses.
  saving_moves: string[];
  drawn_by: 'tablebase' | 'deep_search';
  // How many accurate defender moves are needed before the position
  // becomes a trivial draw (>=6 by construction).
  min_accurate_moves: number;
  source_game_url: string | null;
  // 0 (easiest accepted) .. 1 (hardest), from where the entry sits within
  // its archetype's difficulty signal. Drives selection weighting and the
  // per-entry time/move budget, exactly like Convert It.
  difficulty: number;
  timeLimitSecs: number;
  moveCap: number;
  /** Ladder level, for positions from the rating test's banks (hold-the-draw-levels.json). */
  level?: number;
}

export interface ValidatedHoldPosition {
  id: string;
  fen: string;
  playerColor: 'white';
  preFen: string | null;
  openingMove: string | null;
  shallowEval: number;
  deepEval: number;
  savingMoves: string[];
  drawnBy: 'tablebase' | 'deep_search';
  minAccurateMoves: number;
  /** Moves the player must survive — see surviveTarget. */
  moveCap: number;
  difficulty: number;
}

const EASY_ENTRY_WEIGHT_FLOOR = 0.15;

function pickWeightedByDifficulty(entries: HoldPoolEntry[]): HoldPoolEntry {
  const weights = entries.map((e) => EASY_ENTRY_WEIGHT_FLOOR + e.difficulty * (1 - EASY_ENTRY_WEIGHT_FLOOR));
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < entries.length; i++) {
    r -= weights[i];
    if (r <= 0) return entries[i];
  }
  return entries[entries.length - 1];
}

// Picks a pool entry for `type`, weighted toward harder entries. Recent ids
// may be excluded so consecutive runs rotate through the pool; once every
// entry of the type has been seen recently, the exclusion is relaxed rather
// than leaving the round empty. Returns null if the pool has no entries for
// that archetype at all.
export function pickFromPool(
  type: HoldType,
  pool: HoldPoolEntry[],
  excludedIds: ReadonlySet<string> = new Set(),
): ValidatedHoldPosition | null {
  const matches = pool.filter((e) => e.archetype === type);
  if (matches.length === 0) return null;
  const unseen = matches.filter((e) => !excludedIds.has(e.id));
  return validated(pickWeightedByDifficulty(unseen.length ? unseen : matches));
}

/** The original pool's easiest positions are the ladder's 1000 level (the banks have no draws that low). */
export const LEVEL_1000_MAX_DIFFICULTY = 0.35;

/**
 * A position for one ladder level: level 1000 from the original pool's
 * easiest entries, every other level from the level-tagged banks. Avoids
 * `excludedIds` (recent runs, this run) and `avoidTypes` (archetypes
 * already played this run) while it can.
 */
export function pickForLevel(
  level: number,
  pool: HoldPoolEntry[],
  levels: HoldPoolEntry[],
  excludedIds: ReadonlySet<string> = new Set(),
  avoidTypes: ReadonlySet<HoldType> = new Set(),
  random: () => number = Math.random,
): ValidatedHoldPosition | null {
  const atLevel = level <= 1000
    ? pool.filter((e) => e.difficulty <= LEVEL_1000_MAX_DIFFICULTY)
    : levels.filter((e) => e.level === level);
  if (!atLevel.length) return null;
  const fresh = atLevel.filter((e) => !excludedIds.has(e.id));
  const varied = fresh.filter((e) => !avoidTypes.has(e.archetype));
  const from = varied.length ? varied : fresh.length ? fresh : atLevel;
  return validated(from[Math.floor(random() * from.length)]);
}

/**
 * A position for a course run: any of the course's own positions, whatever
 * their ladder level. Same avoidance of recent and repeated archetypes as
 * pickForLevel.
 */
export function pickForCourse(
  entries: HoldPoolEntry[],
  excludedIds: ReadonlySet<string> = new Set(),
  avoidTypes: ReadonlySet<HoldType> = new Set(),
  random: () => number = Math.random,
): ValidatedHoldPosition | null {
  if (!entries.length) return null;
  const fresh = entries.filter((e) => !excludedIds.has(e.id));
  const varied = fresh.filter((e) => !avoidTypes.has(e.archetype));
  const from = varied.length ? varied : fresh.length ? fresh : entries;
  return validated(from[Math.floor(random() * from.length)]);
}

function validated(entry: HoldPoolEntry): ValidatedHoldPosition {
  return {
    id: entry.id,
    fen: entry.fen,
    playerColor: 'white',
    preFen: entry.preFen,
    openingMove: entry.opening_move,
    shallowEval: entry.shallow_eval,
    deepEval: entry.deep_eval,
    savingMoves: entry.saving_moves,
    drawnBy: entry.drawn_by,
    minAccurateMoves: entry.min_accurate_moves,
    moveCap: surviveTarget(entry),
    difficulty: entry.difficulty,
  };
}

/** Compare positions while ignoring clocks, which change after every move. */
export function positionKey(fen: string): string {
  return fen.split(' ').slice(0, 4).join(' ');
}

/** Find the unique legal move connecting a predecessor to its verified root. */
export function findOpeningMove(preFen: string, rootFen: string): string | null {
  try {
    const target = positionKey(rootFen);
    const matches: string[] = [];
    const chess = new Chess(preFen);
    for (const move of chess.moves({ verbose: true })) {
      const child = new Chess(preFen);
      child.move(move);
      if (positionKey(child.fen()) === target) {
        matches.push(move.from + move.to + (move.promotion ?? ''));
      }
    }
    return matches.length === 1 ? matches[0] : null;
  } catch {
    return null;
  }
}

/**
 * Keep an automated attacker inside the exact drawing envelope. Engine
 * preference is only a tie-break between tablebase-drawing moves.
 */
export function chooseDrawPreservingMove(
  rootCategory: string | null | undefined,
  moves: Array<{ uci: string; category: string }>,
  preferredUci: string | null | undefined,
): string | null {
  if (rootCategory !== 'draw') return null;
  const drawing = moves.filter((move) => move.category === 'draw');
  if (!drawing.length) return null;
  return drawing.some((move) => move.uci === preferredUci) ? preferredUci! : drawing[0].uci;
}

// The archetypes actually represented in a loaded pool, in HoldType
// declaration order — what pickRoundOrder should draw from.
export function availableTypes(pool: HoldPoolEntry[]): HoldType[] {
  const present = new Set(pool.map((e) => e.archetype));
  return ALL_HOLD_TYPES.filter((t) => present.has(t));
}

// An archetype with fewer positions than this would repeat run after run if
// it appeared in every run, so it only joins a run with probability
// (its size / this). Fully stocked archetypes always join.
export const THIN_TYPE_POSITIONS = 15;

/** The archetypes this run draws its rounds from: thin ones only some of the time. */
export function runTypes(pool: HoldPoolEntry[], random: () => number = Math.random): HoldType[] {
  const sizes = new Map<HoldType, number>();
  for (const e of pool) sizes.set(e.archetype, (sizes.get(e.archetype) ?? 0) + 1);
  const all = availableTypes(pool);
  const chosen = all.filter((t) => random() < Math.min(1, (sizes.get(t) ?? 0) / THIN_TYPE_POSITIONS));
  return chosen.length ? chosen : all;
}

export type HoldOutcome = 'held' | 'cracked' | 'moveCap';

// A round is won by surviving this many of your own moves with the draw
// intact (or by reaching a dead draw sooner). There's no clock: a timer let
// a player hold by not moving at all. The target covers the moves that need
// real accuracy (min_accurate_moves, from the pool generator) plus a little
// margin, and never drops below the 10 used for positions from your games.
export const MIN_SURVIVE_MOVES = 7;
const SURVIVE_MARGIN = 1;

export function surviveTarget(entry: Pick<HoldPoolEntry, 'min_accurate_moves'>): number {
  return Math.max(MIN_SURVIVE_MOVES, (entry.min_accurate_moves ?? 0) + SURVIVE_MARGIN);
}

// Held rounds score on result: a full-marks hold is the difficulty-
// scaled base (HELD_BASE_MIN at the easiest accepted entry, HELD_BASE_MAX
// at the hardest — same idea as Convert It scaling its time/move bonus by
// each position's own calibrated difficulty, so a lucky easy draw doesn't
// cap out the leaderboard the same as a genuinely hard one held cleanly).
// Tablebase-drawing moves are all equally valid; their API ordering is not
// a quality ranking and therefore must not create an "inaccuracy" penalty.
// A cracked round — the objective result left the drawing bounds — is a
// flat zero, same "no grinding a position you've already lost" rule
// Convert It uses. Rounds are played out in full, so surviving the move
// target with the draw intact is the normal way to win and scores the same
// as any other hold.
export const HELD_BASE_MIN = 70;
export const HELD_BASE_MAX = 130;

export function computeHoldRoundScore(outcome: HoldOutcome, difficulty: number): number {
  if (outcome === 'cracked') return 0;
  return Math.round(HELD_BASE_MIN + Math.max(0, Math.min(1, difficulty)) * (HELD_BASE_MAX - HELD_BASE_MIN));
}

// Signed rating delta for a completed 5-round run. Must be able to go
// negative — a bad Hold the Draw run should cost rating, not just fail to
// add any (Convert It only ever adds, which is fine for a "how fast did
// you convert" score but wrong for a defensive skill check). Centred so
// holding 3 of 5 cleanly is roughly neutral.
export function computeRatingDelta(heldRounds: number): number {
  const raw = (heldRounds - 3) * 14;
  return Math.max(-40, Math.min(40, Math.round(raw)));
}

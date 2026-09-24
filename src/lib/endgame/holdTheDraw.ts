// Hold the Draw — round metadata + static position-pool loading.
//
// The mirror image of Convert It. Convert It hands you a position you're
// winning and asks you to finish the job; Hold the Draw hands you a
// position that *looks* lost — a shallow eval reads worse than -1 for you
// — but is objectively a draw, and asks you to hold it against a real
// Stockfish playing the winning side and actively trying to make you go
// wrong.
//
// Positions come from a static pool built offline by
// scripts/generate-hold-the-draw-pool.mjs: every entry is <=7 pieces and
// verified against the Syzygy/Lichess tablebase (objectively drawn for the
// defender), confirmed to look lost at depth 10, confirmed to have a
// NARROW draw (only 1-3 defender moves hold, the rest lose) and to need at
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
// training pack to run a category-locked Hold the Draw. Queen endings have no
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
  id: string;
  archetype: HoldType;
  // White-to-move position — what the round actually opens with once the
  // engine has played its opening attacking move. White is always the
  // defender (the side that must hold the draw).
  fen: string;
  // Black-to-move position one ply earlier; the live app plays the
  // attacker's verified opening move from here before handing over
  // control, so the player lands on a position where the winning side
  // has just pressed. null for entries with no natural predecessor (seed
  // grid / study positions) — the mode then starts the player defending
  // from `fen` directly.
  preFen: string | null;
  // Depth-10 eval from the DEFENDER's point of view (negative = looks bad
  // for the defender). Always < -100 by construction — this is the "it
  // looks lost" number.
  shallow_eval: number;
  // The objective eval. 0 for a tablebase-verified draw; a small cp value
  // from a deep search for the (not-yet-mined) >7-piece archetypes.
  deep_eval: number;
  // UCI moves that, from `fen`, preserve the draw. 1-3 by construction —
  // every other legal move loses.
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
}

export interface ValidatedHoldPosition {
  id: string;
  fen: string;
  playerColor: 'white';
  preFen: string | null;
  shallowEval: number;
  deepEval: number;
  savingMoves: string[];
  drawnBy: 'tablebase' | 'deep_search';
  minAccurateMoves: number;
  timeLimitSecs: number;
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

// Picks a pool entry for `type`, weighted toward harder entries. Returns
// null if the pool has no entries for that archetype at all.
export function pickFromPool(type: HoldType, pool: HoldPoolEntry[]): ValidatedHoldPosition | null {
  const matches = pool.filter((e) => e.archetype === type);
  if (matches.length === 0) return null;
  const entry = pickWeightedByDifficulty(matches);
  return {
    id: entry.id,
    fen: entry.fen,
    playerColor: 'white',
    preFen: entry.preFen,
    shallowEval: entry.shallow_eval,
    deepEval: entry.deep_eval,
    savingMoves: entry.saving_moves,
    drawnBy: entry.drawn_by,
    minAccurateMoves: entry.min_accurate_moves,
    timeLimitSecs: entry.timeLimitSecs,
    moveCap: entry.moveCap,
    difficulty: entry.difficulty,
  };
}

// The archetypes actually represented in a loaded pool, in HoldType
// declaration order — what pickRoundOrder should draw from.
export function availableTypes(pool: HoldPoolEntry[]): HoldType[] {
  const present = new Set(pool.map((e) => e.archetype));
  return ALL_HOLD_TYPES.filter((t) => present.has(t));
}

export type HoldOutcome = 'held' | 'cracked' | 'timeout' | 'moveCap';

// Held rounds score on cleanliness: a full-marks hold is the difficulty-
// scaled base (HELD_BASE_MIN at the easiest accepted entry, HELD_BASE_MAX
// at the hardest — same idea as Convert It scaling its time/move bonus by
// each position's own calibrated difficulty, so a lucky easy draw doesn't
// cap out the leaderboard the same as a genuinely hard one held cleanly).
// Each inaccuracy (a move that shoved the eval toward the losing bound
// without quite crossing it) costs INACCURACY_PENALTY, floored so a
// scrappy hold still clearly beats a cracked one. A cracked round — the
// eval left the drawing bounds after one of the player's moves — is a
// flat zero, same "no grinding a position you've already lost" rule
// Convert It uses. timeout / moveCap with the draw still intact score as
// a (slightly discounted) hold: surviving the budget IS the win condition.
export const HELD_BASE_MIN = 70;
export const HELD_BASE_MAX = 130;
export const INACCURACY_PENALTY = 18;
export const HELD_FLOOR = 40;
const BUDGET_EXPIRY_DISCOUNT = 15;

export function computeHoldRoundScore(outcome: HoldOutcome, inaccuracies: number, difficulty: number): number {
  if (outcome === 'cracked') return 0;
  const base = HELD_BASE_MIN + Math.max(0, Math.min(1, difficulty)) * (HELD_BASE_MAX - HELD_BASE_MIN);
  const penalty = Math.max(0, inaccuracies) * INACCURACY_PENALTY;
  const discount = outcome === 'held' ? 0 : BUDGET_EXPIRY_DISCOUNT;
  return Math.max(HELD_FLOOR, Math.round(base - penalty - discount));
}

// Signed rating delta for a completed 5-round run. Must be able to go
// negative — a bad Hold the Draw run should cost rating, not just fail to
// add any (Convert It only ever adds, which is fine for a "how fast did
// you convert" score but wrong for a defensive skill check). Centred so
// holding 3 of 5 cleanly is roughly neutral.
export function computeRatingDelta(heldRounds: number, totalInaccuracies: number): number {
  const raw = (heldRounds - 3) * 14 - totalInaccuracies * 3;
  return Math.max(-40, Math.min(40, Math.round(raw)));
}

// Convert It — round metadata + static position-pool loading.
//
// This used to be a live procedural generator: random square placement,
// clustered near the defending king, validated with a real Stockfish/
// tablebase eval at round-start time, rerolling until a candidate landed
// in a target difficulty band. That approach had a structural problem no
// amount of threshold-tuning could fix: a procedurally scattered position
// that lands at +2 to +3 is usually winning for a crude, arbitrary reason
// (an unstoppable passed pawn, a trapped piece, a king-safety accident
// from random clustering) — nothing a real player would call technique.
// A REAL position at the same eval is winning for structural reasons (a
// better rook, weak pawns, an outside majority) and requires actually
// thinking. Same number on the eval bar, completely different position
// to sit in front of.
//
// So positions now come from real games instead: see
// scripts/generate_convert_it_pool.py, which sources rook-pawn-vs-rook
// from curated Lichess study chapters (Lucena/Philidor and friends) and
// mines the other three archetypes from real rated games (2013-01 Lichess
// database dump), material-signature classified, each candidate verified
// twice with the same tablebase-first/cp-band gate the live app used to
// apply per round — once for the position itself, once for the position
// after the defender's own actual best reply — before it's allowed into
// the pool. Same architecture every other arcade mode in this app already
// uses (endgame-rush-pool.json, pattern-hunter-pool.json): pre-generate
// offline, serve a static JSON file, client just reads it. Rounds load
// instantly and there's no reroll budget to tune at all.
//
// What this still can't do: tell "hard because the position is genuinely
// tricky" apart from "hard because the eval/DTZ band happened to be
// narrow" — those bands are a proxy for difficulty, not a measurement of
// it. The correct measurement (have a weak engine try to actually convert
// each candidate against a strong one, keep the ones it struggles with)
// needs its own, separate pipeline stage — not built yet.

export type ConvertType =
  | 'rook-pawn-vs-rook' | 'up-pawn-rook-endgame' | 'up-exchange-pieces' | 'queen-vs-rook'
  // Level positions from the rating test's banks (static/convert-it-levels.json,
  // built by scripts/build-convert-it-levels.mjs) — the rungs below the
  // mined archetypes, so a run can start at a beginner's level.
  | 'queen-mate' | 'rook-mate' | 'ladder-mate'
  | 'passed-pawn' | 'pawn-race' | 'opposition' | 'square'
  | 'king-manoeuvre' | 'kp-win' | 'pawn-majority' | 'queen-vs-pawn'
  | 'corresponding-squares';

export interface ConvertConfig {
  type: ConvertType;
  label: string;
}

// Four canonical "should win, but it's the kind every club player
// actually botches" conversions — every one of them gives the defender a
// real piece (or, in up-pawn-rook-endgame's case, pawns and real drawing
// chances) to fight with:
//   - rook-pawn-vs-rook: Lucena/Philidor. The most common endgame in
//     chess and the most commonly misplayed.
//   - up-pawn-rook-endgame: a single extra pawn in a rook ending —
//     famously drawish, punishes anything but real technique.
//   - up-exchange-pieces: rook vs. knight with a matching bishop pair
//     still on the board for both sides, so the defender has real
//     activity as compensation instead of a bare simplified ending.
//   - queen-vs-rook: gives the defender a piece (the rook) and real
//     drawing/stalemate tricks (wrong-checking-distance).
//
// (A fifth archetype, two bishops vs. bishop+knight, was considered and
// dropped: it's materially EQUAL — often a theoretical draw with accurate
// defense — and there's no tablebase to lean on at these piece counts to
// confirm a given instance is actually winnable. Shipping it would risk
// scoring players as "threw it away" on a position that was never
// winnable to begin with, the same class of unfairness as an eval sign
// bug. Revisit if a real per-position winnability-verification pipeline
// gets built.)
// Time limit and move cap used to be static per archetype here. They're
// not anymore — every pool entry has its own difficulty-scaled budget
// baked in at generation time (see scripts/generate_convert_it_pool.py:
// harder positions, more time and moves), since difficulty varies a lot
// *within* an archetype too (a barely-winning +1.5 queen-vs-rook is a
// different animal from a comfortable +4.5 one), not just between them.
export const CONVERT_CONFIGS: Record<ConvertType, ConvertConfig> = {
  'rook-pawn-vs-rook': { type: 'rook-pawn-vs-rook', label: 'Rook & Pawn Endgame' },
  'up-pawn-rook-endgame': { type: 'up-pawn-rook-endgame', label: 'Up a Pawn (Rook Ending)' },
  'up-exchange-pieces': { type: 'up-exchange-pieces', label: 'Up the Exchange' },
  'queen-vs-rook': { type: 'queen-vs-rook', label: 'Queen vs Rook' },
  'queen-mate': { type: 'queen-mate', label: 'Queen Mate' },
  'rook-mate': { type: 'rook-mate', label: 'Rook Mate' },
  'ladder-mate': { type: 'ladder-mate', label: 'Ladder Mate' },
  'passed-pawn': { type: 'passed-pawn', label: 'Passed Pawn' },
  'pawn-race': { type: 'pawn-race', label: 'Pawn Race' },
  opposition: { type: 'opposition', label: 'Opposition' },
  square: { type: 'square', label: 'Rule of the Square' },
  'king-manoeuvre': { type: 'king-manoeuvre', label: 'King Manoeuvre' },
  'kp-win': { type: 'kp-win', label: 'King & Pawn' },
  'pawn-majority': { type: 'pawn-majority', label: 'Pawn Majority' },
  'queen-vs-pawn': { type: 'queen-vs-pawn', label: 'Queen vs Pawn' },
  'corresponding-squares': { type: 'corresponding-squares', label: 'Corresponding Squares' },
};

export interface ConvertPoolEntry {
  id: string;
  type: ConvertType;
  // White-to-move position the round starts on.
  fen: string;
  // Black-to-move position one ply before fen, when a real earlier ply
  // exists (mined entries) — the live app plays the defender's actual
  // best reply from here before handing control to the player. Null for
  // curated-study entries, which have no real earlier ply to offer; the
  // round starts directly on fen for those.
  preFen: string | null;
  /** The Black move from preFen into fen, checked on the tablebase; the round replays it. */
  openingUci?: string | null;
  // White-positive centipawns (or the ±100000-scale tablebase sentinel)
  // this entry was verified at — surfaced for diagnostics/the eval pill,
  // not re-checked at runtime (verification already happened offline,
  // see scripts/generate_convert_it_pool.py).
  startCp: number | null;
  // 0 (easiest accepted for this archetype) to 1 (hardest) — computed
  // offline from where the entry's eval/DTZ sits within its archetype's
  // band. Drives pickFromPool's selection weighting (see below) and was
  // already used to compute timeLimitSecs/moveCap at generation time.
  difficulty: number;
  timeLimitSecs: number;
  moveCap: number;
  /** Elo rung (1000-2000). Set on level positions; mined archetypes get theirs from POOL_TYPE_LEVEL. */
  level?: number;
  /** The course theme this position belongs to (level positions only; see courseGames.ts). */
  theme?: string;
}

export interface GeneratedConvertPosition {
  fen: string;
  playerColor: 'white';
  preFen: string | null;
  openingUci?: string | null;
}

export interface ValidatedConvertPosition extends GeneratedConvertPosition {
  id: string;
  type: ConvertType;
  level: number;
  startCp: number | null;
  timeLimitSecs: number;
  moveCap: number;
}

// The player always starts at least +2.0 up. Real-game positions at +1 to
// +2 were technically winning but played like an even game against
// Stockfish — too hard to be fun. Tablebase wins sit on the ±100000 scale
// and always clear this.
export const MIN_START_CP = 200;

/**
 * Whether one move can fairly be said to have lost the winning advantage.
 *
 * A shallow live eval can fall below the clear-win floor even after the
 * engine's own best move. Once that has happened, a later move at the same
 * evaluation must not be blamed merely because it is still below the floor.
 * It only loses the win if it crosses the floor itself, or turns a remaining
 * positive edge into equality/a disadvantage.
 */
export function moveLostWinningAdvantage(
  beforeCp: number | null,
  afterCp: number | null,
  winningFloorCp = 100,
): boolean {
  if (beforeCp === null || afterCp === null || afterCp >= winningFloorCp) return false;
  return beforeCp >= winningFloorCp || (beforeCp > 0 && afterCp <= 0);
}

// Still-winning floor, White's (the player's) POV. Below this the round
// ends immediately as a failed conversion — "eval slipping below a
// threshold... ends the round" per spec, so a round can't limp on for
// dozens more moves after the advantage is already gone.
export const STILL_WINNING_CP = 100;

// Whether the defender's computed opening move (from preFen) should
// actually be applied before handing control to the player. A null
// attackerCp means no eval was available (e.g. engine hiccup) — rather
// than apply an unverified move, skip it and start on fen, which is the
// verified start and always safe. A known eval below STILL_WINNING_CP
// means the opening move itself already erased the win, so the round
// must not start there — startRound's fallback loads fen directly
// instead.
//
// attackerCp is White-positive (it comes straight from getDefenderMove/
// evalPosition's whiteCp). Pool rounds are White-only today — pickFromPool
// hard-codes playerColor 'white', and game rounds always carry openingUci so
// they never reach this check — but for any non-White player this still
// returns false (start on fen) rather than misreading whose favor the eval
// is in.
export function shouldPlayOpening(attackerCp: number | null, playerColor: 'white' | 'black'): boolean {
  if (playerColor !== 'white') return false;
  return attackerCp === null ? false : attackerCp >= STILL_WINNING_CP;
}

// Elo rungs a run moves between, like the rating test: convert a position
// and the next one is a rung harder, miss one and it's a rung easier.
export const CONVERT_LEVELS = [1000, 1200, 1400, 1600, 1800, 2000] as const;
// No rating to go on (never took the test): start low-middle and let the
// first rounds find the level.
const DEFAULT_START_LEVEL = 1200;

// The mined archetypes predate levels. Placed where the same techniques sit
// in the rating test's banks: Lucena at 1600, queen vs rook at 2000.
const POOL_TYPE_LEVEL: Partial<Record<ConvertType, number>> = {
  'rook-pawn-vs-rook': 1600,
  'up-pawn-rook-endgame': 1800,
  'up-exchange-pieces': 2000,
  'queen-vs-rook': 2000,
};

export function levelOf(entry: Pick<ConvertPoolEntry, 'type' | 'level'>): number {
  return entry.level ?? POOL_TYPE_LEVEL[entry.type] ?? 2000;
}

/** The rung a run starts on: the highest at or below the player's endgame Elo. */
export function startLevel(elo: number | null): number {
  if (elo === null || !Number.isFinite(elo)) return DEFAULT_START_LEVEL;
  return [...CONVERT_LEVELS].reverse().find((l) => l <= elo) ?? CONVERT_LEVELS[0];
}

/** One rung up after a conversion, one down after a miss, within the ladder. */
export function nextLevel(level: number, converted: boolean): number {
  const i = CONVERT_LEVELS.indexOf(startLevel(level) as typeof CONVERT_LEVELS[number]);
  const next = Math.min(CONVERT_LEVELS.length - 1, Math.max(0, i + (converted ? 1 : -1)));
  return CONVERT_LEVELS[next];
}

// Picks a position at `level` (or the nearest level the pool has, the lower
// one on a tie). Within it, prefers a type this run hasn't had yet and a
// position not played recently, relaxing each preference rather than ever
// coming back empty. Returns null only for an empty pool.
export function pickForLevel(
  level: number,
  pool: ConvertPoolEntry[],
  excludedIds: ReadonlySet<string> = new Set(),
  avoidTypes: ReadonlySet<ConvertType> = new Set(),
  random: () => number = Math.random,
): ValidatedConvertPosition | null {
  if (pool.length === 0) return null;
  const target = [...new Set(pool.map(levelOf))]
    .sort((a, b) => Math.abs(a - level) - Math.abs(b - level) || a - b)[0];
  let candidates = pool.filter((e) => levelOf(e) === target);
  // Below MIN_START_CP is a fair fight more than a conversion.
  const comfortable = candidates.filter((e) => e.startCp === null || e.startCp >= MIN_START_CP);
  if (comfortable.length) candidates = comfortable;
  const freshType = candidates.filter((e) => !avoidTypes.has(e.type));
  if (freshType.length) candidates = freshType;
  const unseen = candidates.filter((e) => !excludedIds.has(e.id));
  if (unseen.length) candidates = unseen;
  const entry = candidates[Math.floor(random() * candidates.length)];
  return {
    id: entry.id, type: entry.type, level: target, fen: entry.fen, playerColor: 'white', preFen: entry.preFen, openingUci: entry.openingUci ?? null,
    startCp: entry.startCp, timeLimitSecs: entry.timeLimitSecs, moveCap: entry.moveCap,
  };
}

/** The run counters kept in localStorage 'convert-it-stats'. */
export interface ConvertRunCounts { runsPlayed?: number; runsCompleted?: number }

/**
 * Runs played to the end (all rounds finished) in this browser. runsPlayed
 * ticks up after a run's first round, so a run quit early still counts there;
 * runsCompleted only ticks once the last round is done. Stats saved before
 * runsCompleted existed fall back to runsPlayed: those runs predate the gentle
 * first run, so there's nothing to give back.
 */
export function completedRuns(stats: ConvertRunCounts | null): number {
  return stats?.runsCompleted ?? stats?.runsPlayed ?? 0;
}

/**
 * Update the counters on a save: `startsRun` the first time this run saves a
 * round, `completesRun` once (when every round is finished). Pins
 * runsCompleted first so older stats keep their fallback value.
 */
export function applyRunCounts<T extends ConvertRunCounts>(st: T, startsRun: boolean, completesRun: boolean): T {
  st.runsCompleted = completedRuns(st);
  if (startsRun) st.runsPlayed = (st.runsPlayed ?? 0) + 1;
  if (completesRun) st.runsCompleted += 1;
  return st;
}

/**
 * A new or struggling player: no completed Convert It run in this browser
 * yet (completedRuns is 0), no known Elo, or an Elo below the bottom
 * rung. Their first round should be the gentlest the ladder has, not
 * whatever the normal adaptive pick would deal.
 */
export function isGentleFirstRun(stats: ConvertRunCounts | null, elo: number | null): boolean {
  return completedRuns(stats) === 0 || elo === null || elo < CONVERT_LEVELS[0];
}

/**
 * The rung for the next round. A browser's very first run (no completed run
 * yet) stays on the bottom rung, the basic mates (queen, rook, ladder: a
 * different one each round), instead of climbing to 1400 by round 3. Every
 * rung above holds pawn and rook endings whose forced mates run to Mate in
 * 10-25 moves, which is a steep jump on someone's first go. From the second
 * run the normal one-up/one-down ladder applies.
 */
export function nextRunLevel(level: number, converted: boolean, firstRun: boolean): number {
  return firstRun ? CONVERT_LEVELS[0] : nextLevel(level, converted);
}

/**
 * No completed Convert It run in this browser yet (unlike isGentleFirstRun, a
 * missing Elo alone doesn't count). Quitting part-way doesn't use it up.
 */
export function isFirstEverRun(stats: ConvertRunCounts | null): boolean {
  return completedRuns(stats) === 0;
}

/**
 * The single most forgiving position at `level` (the lowest rung by
 * default): lowest offline-computed difficulty first (see ConvertPoolEntry),
 * then largest startCp, then most time — ties broken deterministically
 * (not randomly) so a beginner's very first round is reliably the easiest
 * the pool has, not a random comfortable-enough one.
 */
export function pickGentleFirstPosition(
  pool: readonly ConvertPoolEntry[],
  level: number = CONVERT_LEVELS[0],
): ValidatedConvertPosition | null {
  const candidates = pool.filter((e) => levelOf(e) === level);
  if (!candidates.length) return null;
  const entry = [...candidates].sort((a, b) =>
    a.difficulty - b.difficulty || (b.startCp ?? 0) - (a.startCp ?? 0) || b.timeLimitSecs - a.timeLimitSecs,
  )[0];
  return {
    id: entry.id, type: entry.type, level, fen: entry.fen, playerColor: 'white', preFen: entry.preFen, openingUci: entry.openingUci ?? null,
    startCp: entry.startCp, timeLimitSecs: entry.timeLimitSecs, moveCap: entry.moveCap,
  };
}

// 50 for converting plus up to 100 for the time left, scaled by the
// position's level (half at 1000, full at 2000) so converting easy mates
// fast can't outscore converting hard endings. A 2000 round still tops out
// at 150, so the leaderboard cap (3 rounds x 150) holds.
export function computeConvertRoundScore(
  outcome: 'converted' | 'failed',
  elapsedMs: number,
  timeLimitSecs: number,
  level = 2000,
): number {
  if (outcome !== 'converted') return 0;
  const timeBonus = Math.max(0, Math.round((1 - elapsedMs / (timeLimitSecs * 1000)) * 100));
  const factor = Math.min(1, Math.max(0.5, level / 2000));
  return Math.round((50 + timeBonus) * factor);
}

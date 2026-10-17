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

export type ConvertType = 'rook-pawn-vs-rook' | 'up-pawn-rook-endgame' | 'up-exchange-pieces' | 'queen-vs-rook';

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
};

// One of each theme by default — a run should feel like a mixture of
// distinct endgame types, not four (or five, since ROUNDS is 5) variations
// on the same idea.
export const CONVERT_TYPE_POOL: ConvertType[] = ['rook-pawn-vs-rook', 'up-pawn-rook-endgame', 'up-exchange-pieces', 'queen-vs-rook'];

// Which archetypes belong to a coarse endgame category — used by the training
// pack to run a category-locked Finish It. Only rook and queen have archetypes
// here (three of four configs are rook endings, one is queen).
export const CONVERT_TYPES_BY_CATEGORY: Partial<Record<'pawn' | 'rook' | 'minor' | 'queen' | 'other', ConvertType[]>> = {
  rook: ['rook-pawn-vs-rook', 'up-pawn-rook-endgame', 'up-exchange-pieces'],
  queen: ['queen-vs-rook'],
};

// Easiest → hardest, a judgment call (no measured-difficulty data backs
// this — see the file-level comment on what would). Queen vs rook is
// well-documented technique (drive to a corner, avoid the known
// stalemate/wrong-distance traps) most players can learn quickly. Rook
// endings are the foundation everyone half-knows. The exchange-with-
// pieces ending is the longest grind with the most ways to drift.
const CONVERT_DIFFICULTY_ORDER: ConvertType[] = ['queen-vs-rook', 'rook-pawn-vs-rook', 'up-pawn-rook-endgame', 'up-exchange-pieces'];

// Picks `count` types (Fisher–Yates on a copy of the pool decides *which*
// themes appear and randomizes that per run), then sorts by
// CONVERT_DIFFICULTY_ORDER so the round order is a genuine, ascending
// difficulty curve — matching the "escalating" run format shown in the
// lobby (see skills.ts). count (5, see ROUNDS in +page.svelte) exceeds
// the pool size (4), so this cycles through additional shuffled-then-
// sorted passes — one archetype repeats each run (which one is
// randomized), never back-to-back.
export function pickRoundOrder(count: number, types: ConvertType[] = CONVERT_TYPE_POOL): ConvertType[] {
  const pool = types.length ? [...new Set(types)] : (['rook-pawn-vs-rook'] as ConvertType[]);
  const order: ConvertType[] = [];
  while (order.length < count) {
    // Retry the shuffle if this chunk's first element would land right
    // next to the previous chunk's last element — sorting each chunk by
    // a fixed difficulty order makes that boundary collision the ONLY
    // place a "never back-to-back" guarantee can actually fail (within a
    // chunk it's structurally impossible, since a chunk has no repeats).
    // Bounded so a 1-type pool (nothing else to pick) can't infinite-loop.
    let chunk: ConvertType[] = [];
    for (let attempt = 0; attempt < 20; attempt++) {
      const shuffled = [...pool];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      const candidate = shuffled.slice(0, count - order.length);
      candidate.sort((a, b) => CONVERT_DIFFICULTY_ORDER.indexOf(a) - CONVERT_DIFFICULTY_ORDER.indexOf(b));
      chunk = candidate;
      if (order.length === 0 || candidate[0] !== order[order.length - 1]) break;
    }
    order.push(...chunk);
  }
  return order;
}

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
}

export interface GeneratedConvertPosition {
  fen: string;
  playerColor: 'white';
  preFen: string | null;
}

export interface ValidatedConvertPosition extends GeneratedConvertPosition {
  id: string;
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

// Even the easiest accepted entry for an archetype still gets picked
// sometimes — "occasional easy ones sprinkled in," not zero — just far
// less often than a hard one. At difficulty 0 an entry's weight is this
// fraction of a difficulty-1 entry's weight (≈1-in-7 as likely).
const EASY_ENTRY_WEIGHT_FLOOR = 0.15;

function pickWeightedByDifficulty(entries: ConvertPoolEntry[]): ConvertPoolEntry {
  const weights = entries.map((e) => EASY_ENTRY_WEIGHT_FLOOR + e.difficulty * (1 - EASY_ENTRY_WEIGHT_FLOOR));
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < entries.length; i++) {
    r -= weights[i];
    if (r <= 0) return entries[i];
  }
  return entries[entries.length - 1]; // floating-point rounding fallback
}

// Picks a pool entry matching `type`, weighted toward harder entries
// rather than a flat uniform pick (see pickWeightedByDifficulty). Recent
// ids may be excluded so consecutive runs rotate through the pool. If a
// caller has already seen every eligible entry, the exclusion is relaxed
// rather than making the mode unplayable. Returns null only if the pool has
// no entries for that type at all.
export function pickFromPool(
  type: ConvertType,
  pool: ConvertPoolEntry[],
  excludedIds: ReadonlySet<string> = new Set(),
): ValidatedConvertPosition | null {
  const ofType = pool.filter((e) => e.type === type);
  if (ofType.length === 0) return null;
  // Below MIN_START_CP is a fair fight more than a conversion — skip those
  // unless the archetype has nothing else left.
  const comfortable = ofType.filter((e) => e.startCp === null || e.startCp >= MIN_START_CP);
  const matches = comfortable.length ? comfortable : ofType;
  const unseen = matches.filter((e) => !excludedIds.has(e.id));
  const entry = pickWeightedByDifficulty(unseen.length ? unseen : matches);
  return {
    id: entry.id, fen: entry.fen, playerColor: 'white', preFen: entry.preFen, startCp: entry.startCp,
    timeLimitSecs: entry.timeLimitSecs, moveCap: entry.moveCap,
  };
}

// Timer only: 50 for converting, plus up to 100 for the time left. Same
// 150-per-round ceiling as before, so the leaderboard cap still holds.
export function computeConvertRoundScore(outcome: 'converted' | 'failed', elapsedMs: number, timeLimitSecs: number): number {
  if (outcome !== 'converted') return 0;
  const timeBonus = Math.max(0, Math.round((1 - elapsedMs / (timeLimitSecs * 1000)) * 100));
  return 50 + timeBonus;
}

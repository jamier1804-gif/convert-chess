// XP + level system for ConvertChess.
//
// Total XP is *derived* from the user's current state — drills completed,
// countdown bests, mode stats, achievements earned, etc. We don't persist
// per-event XP grants because activity is already recorded elsewhere (DB
// tables + localStorage). Recomputing on demand keeps the implementation
// simple and idempotent: re-syncing the same state always yields the same
// XP. Cache the result if/when this becomes a hot path.
//
// Level curve: XP needed to advance from level N → N+1 is 100 × N^1.5.
// First handful of levels feel fast (week of casual play), 100 is a
// genuine grind (~6 months+). Tune the exponent or the per-activity
// rates if launch data shows wrong pacing.

const LEVEL_EXP = 1.5;       // exponent of the level-cost curve
const LEVEL_BASE = 100;       // base XP for the level 1 → 2 jump
export const MAX_LEVEL = 100;

// XP cost to advance from `fromLevel` to `fromLevel + 1`.
export function xpForNextLevel(fromLevel: number): number {
  if (fromLevel < 1) return LEVEL_BASE;
  return Math.round(LEVEL_BASE * Math.pow(fromLevel, LEVEL_EXP));
}

// Cumulative XP needed to reach `targetLevel` from level 1.
export function cumulativeXpForLevel(targetLevel: number): number {
  if (targetLevel <= 1) return 0;
  let total = 0;
  for (let lvl = 1; lvl < targetLevel; lvl++) total += xpForNextLevel(lvl);
  return total;
}

// Returns the level + progress-within-level for a given total XP.
// No tier names — the badge visual progression (bronze → silver → gold →
// ... → rainbow) is done in CSS purely from the level number.
export interface LevelProgress {
  level:           number;   // 1..MAX_LEVEL
  totalXp:         number;
  xpInLevel:       number;   // XP earned within current level
  xpForThisLevel:  number;   // XP needed for current → next level
  xpToNext:        number;   // xpForThisLevel - xpInLevel
  pct:             number;   // 0..100, progress through current level
}

export function progressForXp(totalXp: number): LevelProgress {
  let level = 1;
  let cumulative = 0;
  while (level < MAX_LEVEL) {
    const cost = xpForNextLevel(level);
    if (cumulative + cost > totalXp) break;
    cumulative += cost;
    level++;
  }
  const xpForThisLevel = level >= MAX_LEVEL ? 0 : xpForNextLevel(level);
  const xpInLevel = totalXp - cumulative;
  const xpToNext = Math.max(0, xpForThisLevel - xpInLevel);
  const pct = xpForThisLevel > 0
    ? Math.min(100, Math.round((xpInLevel / xpForThisLevel) * 100))
    : 100;
  return {
    level,
    totalXp,
    xpInLevel,
    xpForThisLevel,
    xpToNext,
    pct,
  };
}

// ── Achievements ──────────────────────────────────────────────────────────
//
// Stats the client must send to /api/xp so the server can score progress.
// Mirrors what's already in localStorage / Supabase — we just want a single
// shape that's easy to pass into computeXp().

export interface UserStats {
  // Server-derivable
  diagnosesRun:         number;   // count of diagnosis_games rows
  gameReviewsDone:      number;   // count of analyzed_games rows
  dailyPuzzleSolves:    number;   // count of daily_puzzle_solves rows
  dailyPuzzleStreak:    number;   // current streak length

  // Client-known (localStorage)
  completedDrills:      number;   // non-practice course drill IDs
  practiceDrills:       number;   // practice course drill IDs
  sobCorrect:           number;
  tdCorrect:            number;
  peFullyCorrect:       number;
  sobBestStreak:        number;   // longest consecutive-correct run in Safe or Blunder
  tdBestStreak:         number;   // longest consecutive-correct run in Threat Detection
  peBestStreak:         number;   // longest consecutive-correct run in Position Evaluation
  countdownBestTotal:   number;   // sum of all per-course bests
  countdownBestMax:     number;   // single highest score across all modes
  mixedCountdownBest:   number;   // best on the Mixed Countdown mode specifically
  loginStreak:          number;
  chessAccountLinked:   boolean;

  // Course-mastery signal: IDs of courses where every non-practice drill
  // is completed. Sent by the client since it needs the courses catalog
  // anyway. Used by per-course + Grand Curriculum achievements.
  completedCourseIds:   string[];
}

export interface Achievement {
  id:          string;
  name:        string;
  description: string;
  xp:          number;
  // Returns either { earned: false, progress?: number, goal?: number } or
  // { earned: true }. Earned achievements grant their xp value once.
  check: (s: UserStats) => { earned: boolean; progress?: number; goal?: number };
}

export interface AchievementStatus {
  id:          string;
  name:        string;
  description: string;
  xp:          number;
  earned:      boolean;
  progress:    number | null;   // null if not progress-based
  goal:        number | null;
}

// Achievements, grouped logically. "Course drills" refers specifically to
// the structured lessons inside courses (King-Pawn, Rook Endgames, etc.) —
// not Countdown plays, not minigame attempts. Tunable: tweak the
// thresholds here if launch data shows any are unreachable or trivial.
//
// XP weighting rule of thumb (post-rebalance):
//   easy/onboarding  → 300–800
//   real grind       → 1500–4000
//   serious skill    → 4000–8000
//   endgame mastery  → 15000–25000
// Each achievement should feel like 1–4 levels of progress at the level
// the player likely is when they earn it.
export const ACHIEVEMENTS: Achievement[] = [
  // ── Onboarding ───
  { id: 'first_blood',  name: 'First Blood',      description: 'Complete your first course drill (e.g. King & Pawn lesson 1).', xp: 300,
    check: s => s.completedDrills >= 1 ? { earned: true } : { earned: false, progress: s.completedDrills, goal: 1 } },
  { id: 'pawn_pusher',  name: 'Pawn Pusher',      description: 'Complete 5 course drills.',           xp: 500,
    check: s => s.completedDrills >= 5 ? { earned: true } : { earned: false, progress: s.completedDrills, goal: 5 } },
  { id: 'linked',       name: 'Plugged In',       description: 'Link your Lichess or Chess.com account.', xp: 300,
    check: s => s.chessAccountLinked ? { earned: true } : { earned: false, progress: 0, goal: 1 } },
  { id: 'first_puzzle', name: 'First Steps',      description: 'Solve your first daily puzzle.',      xp: 300,
    check: s => s.dailyPuzzleSolves >= 1 ? { earned: true } : { earned: false, progress: s.dailyPuzzleSolves, goal: 1 } },
  { id: 'first_review', name: 'First Review',     description: 'Run your first AI game review.',      xp: 800,
    check: s => s.gameReviewsDone >= 1 ? { earned: true } : { earned: false, progress: s.gameReviewsDone, goal: 1 } },

  // ── Course curriculum (volume) ───
  { id: 'practitioner', name: 'Practitioner',     description: 'Complete 25 course drills.',          xp: 1500,
    check: s => s.completedDrills >= 25 ? { earned: true } : { earned: false, progress: s.completedDrills, goal: 25 } },
  { id: 'dedicated',    name: 'Dedicated',        description: 'Complete 50 course drills.',          xp: 3000,
    check: s => s.completedDrills >= 50 ? { earned: true } : { earned: false, progress: s.completedDrills, goal: 50 } },

  // ── Per-course graduations ───
  // Finishing all 5 courses is the endgame curriculum achievement.
  { id: 'grad_kp',  name: 'King-Pawn Graduate',     description: 'Finish every drill in King & Pawn.',     xp: 2500,
    check: s => s.completedCourseIds.includes('king-pawn')      ? { earned: true } : { earned: false, progress: 0, goal: 1 } },
  { id: 'grad_re',  name: 'Rook Endgames Graduate', description: 'Finish every drill in Rook Endgames.',   xp: 2500,
    check: s => s.completedCourseIds.includes('rook-endgames')  ? { earned: true } : { earned: false, progress: 0, goal: 1 } },
  { id: 'grad_qvp', name: 'Queen vs Pawn Graduate', description: 'Finish every drill in Queen vs Pawn.',   xp: 2500,
    check: s => s.completedCourseIds.includes('queen-vs-pawn')  ? { earned: true } : { earned: false, progress: 0, goal: 1 } },
  { id: 'grad_be',  name: 'Bishop Endgames Graduate', description: 'Finish every drill in Bishop Endgames.', xp: 2500,
    check: s => s.completedCourseIds.includes('bishop-endgames')? { earned: true } : { earned: false, progress: 0, goal: 1 } },
  { id: 'grad_sm',  name: 'Smothered Mate Graduate', description: 'Finish every drill in Smothered Mate.', xp: 2500,
    check: s => s.completedCourseIds.includes('smothered-mate') ? { earned: true } : { earned: false, progress: 0, goal: 1 } },
  { id: 'grand_curriculum', name: 'Grand Curriculum', description: 'Graduate every course in the curriculum.', xp: 20000,
    check: s => s.completedCourseIds.length >= 5
      ? { earned: true }
      : { earned: false, progress: s.completedCourseIds.length, goal: 5 } },

  // ── Practice tools — volume ───
  { id: 'safe_hands',   name: 'Safe Hands',       description: '100 correct calls in Safe or Blunder.', xp: 2000,
    check: s => s.sobCorrect >= 100 ? { earned: true } : { earned: false, progress: s.sobCorrect, goal: 100 } },
  { id: 'tactician',    name: 'Tactician',        description: '100 correct Threat Detections.',       xp: 2000,
    check: s => s.tdCorrect >= 100 ? { earned: true } : { earned: false, progress: s.tdCorrect, goal: 100 } },
  { id: 'eagle_eye',    name: 'Eagle Eye',        description: '50 fully-correct Position Evaluations.', xp: 2000,
    check: s => s.peFullyCorrect >= 50 ? { earned: true } : { earned: false, progress: s.peFullyCorrect, goal: 50 } },

  // ── Practice tools — streaks (consistency is harder than volume) ───
  { id: 'sob_streak',   name: 'Hot Hands',        description: '15-correct streak in Safe or Blunder.', xp: 2500,
    check: s => s.sobBestStreak >= 15 ? { earned: true } : { earned: false, progress: s.sobBestStreak, goal: 15 } },
  { id: 'td_streak',    name: 'Predator',         description: '15-correct streak in Threat Detection.', xp: 2500,
    check: s => s.tdBestStreak >= 15 ? { earned: true } : { earned: false, progress: s.tdBestStreak, goal: 15 } },
  { id: 'pe_streak',    name: 'Sharp Eye',        description: '10-fully-correct streak in Position Evaluation.', xp: 3000,
    check: s => s.peBestStreak >= 10 ? { earned: true } : { earned: false, progress: s.peBestStreak, goal: 10 } },

  // ── Countdown — scaling tiers ───
  { id: 'speedrun',     name: 'Speedrun',         description: 'Score 15+ on any Countdown level.',    xp: 1500,
    check: s => s.countdownBestMax >= 15 ? { earned: true } : { earned: false, progress: s.countdownBestMax, goal: 15 } },
  { id: 'beast_mode',   name: 'Beast Mode',       description: 'Score 25+ on any Countdown level.',    xp: 4000,
    check: s => s.countdownBestMax >= 25 ? { earned: true } : { earned: false, progress: s.countdownBestMax, goal: 25 } },
  { id: 'untouchable',  name: 'Untouchable',      description: 'Score 35+ on any Countdown level.',    xp: 8000,
    check: s => s.countdownBestMax >= 35 ? { earned: true } : { earned: false, progress: s.countdownBestMax, goal: 35 } },
  { id: 'mixed_master', name: 'Mixed Master',     description: 'Score 20+ on the Mixed Countdown.',    xp: 4500,
    check: s => s.mixedCountdownBest >= 20 ? { earned: true } : { earned: false, progress: s.mixedCountdownBest, goal: 20 } },

  // ── Diagnostics + reviews ───
  { id: 'self_aware',   name: 'Self-Aware',       description: 'Run a full diagnosis.',                xp: 1000,
    check: s => s.diagnosesRun >= 1 ? { earned: true } : { earned: false, progress: s.diagnosesRun, goal: 1 } },
  { id: 'analyst',      name: 'Analyst',          description: 'Review 5 of your games.',              xp: 3000,
    check: s => s.gameReviewsDone >= 5 ? { earned: true } : { earned: false, progress: s.gameReviewsDone, goal: 5 } },
  { id: 'deep_diver',   name: 'Deep Diver',       description: 'Review 20 of your games.',             xp: 6500,
    check: s => s.gameReviewsDone >= 20 ? { earned: true } : { earned: false, progress: s.gameReviewsDone, goal: 20 } },

  // ── Habit ───
  { id: 'streak_week',  name: 'Week Strong',      description: '7-day login streak.',                  xp: 1500,
    check: s => s.loginStreak >= 7 ? { earned: true } : { earned: false, progress: s.loginStreak, goal: 7 } },
  { id: 'streak_month', name: 'Devotion',         description: '30-day login streak.',                 xp: 8000,
    check: s => s.loginStreak >= 30 ? { earned: true } : { earned: false, progress: s.loginStreak, goal: 30 } },
];

// ── Compute total XP ──────────────────────────────────────────────────────
// Activity XP (everything that's not achievement bonuses).

const XP_PER = {
  completedDrill:        50,    // a course drill (King-Pawn lesson, etc.)
  practiceDrill:         15,    // practice-level course drill
  countdownBestPerPoint: 10,    // sum of all per-mode bests × 10
  sobCorrect:            8,
  tdCorrect:             8,
  peFullyCorrect:        12,
  diagnosisRun:          200,
  gameReview:            300,
  dailyPuzzleSolve:      100,
  dailyPuzzleStreakDay:  25,
  loginStreakDay:        25,
};

export interface ComputedXp {
  totalXp:      number;
  fromActivity: number;
  fromAchievements: number;
  achievements: AchievementStatus[];
  progress:     LevelProgress;
}

export function computeXp(stats: UserStats): ComputedXp {
  const fromActivity =
      stats.completedDrills     * XP_PER.completedDrill
    + stats.practiceDrills      * XP_PER.practiceDrill
    + stats.countdownBestTotal  * XP_PER.countdownBestPerPoint
    + stats.sobCorrect          * XP_PER.sobCorrect
    + stats.tdCorrect           * XP_PER.tdCorrect
    + stats.peFullyCorrect      * XP_PER.peFullyCorrect
    + stats.diagnosesRun        * XP_PER.diagnosisRun
    + stats.gameReviewsDone     * XP_PER.gameReview
    + stats.dailyPuzzleSolves   * XP_PER.dailyPuzzleSolve
    + stats.dailyPuzzleStreak   * XP_PER.dailyPuzzleStreakDay
    + stats.loginStreak         * XP_PER.loginStreakDay;

  let fromAchievements = 0;
  const achievements: AchievementStatus[] = ACHIEVEMENTS.map(a => {
    const r = a.check(stats);
    if (r.earned) fromAchievements += a.xp;
    return {
      id:          a.id,
      name:        a.name,
      description: a.description,
      xp:          a.xp,
      earned:      r.earned,
      progress:    r.progress ?? null,
      goal:        r.goal ?? null,
    };
  });

  const totalXp = fromActivity + fromAchievements;
  return {
    totalXp,
    fromActivity,
    fromAchievements,
    achievements,
    progress: progressForXp(totalXp),
  };
}

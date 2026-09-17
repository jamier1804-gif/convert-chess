// Achievement system for ConvertChess. (The "Level"/total-XP meta-progression
// that used to sit on top of this was removed — it was disconnected from
// the per-skill rating system shown elsewhere, and XP being recomputed
// from current state rather than accumulated per-event meant streak-based
// XP could silently regress. Achievements — named, specific milestones —
// are the part of this that actually worked, so they stay.)

// ── Achievements ──────────────────────────────────────────────────────────
//
// Stats the client must send to /api/xp so the server can score progress.
// Mirrors what's already in localStorage / Supabase — we just want a single
// shape that's easy to pass into computeXp().

export interface UserStats {
  // Server-derivable
  dailyPuzzleSolves:    number;   // count of daily_puzzle_solves rows
  dailyPuzzleStreak:    number;   // current streak length

  // Client-known (localStorage)
  sobCorrect:           number;
  sobBestStreak:        number;   // longest consecutive-correct run in Safe or Blunder
  countdownBestMax:     number;   // single highest Endgame Rush score
  mixedCountdownBest:   number;   // best on Endgame Rush specifically
  loginStreak:          number;
  chessAccountLinked:   boolean;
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

// Arcade achievements. Tunable: tweak the thresholds here if launch data
// shows any are unreachable or trivial.
//
// The `xp` value is just a reward-size flavor number shown on the
// celebration toast ("+300 XP") — nothing accumulates it into a total
// anymore. Rule of thumb for picking one:
//   easy/onboarding  → 300–800
//   real grind       → 1500–4000
//   serious skill    → 4000–8000
//   endgame mastery  → 15000–25000
export const ACHIEVEMENTS: Achievement[] = [
  // ── Onboarding ───
  { id: 'linked',       name: 'Plugged In',       description: 'Link your Lichess or Chess.com account.', xp: 300,
    check: s => s.chessAccountLinked ? { earned: true } : { earned: false, progress: 0, goal: 1 } },

  // ── Safe or Blunder — volume ───
  { id: 'safe_hands',   name: 'Safe Hands',       description: '100 correct calls in Safe or Blunder.', xp: 2000,
    check: s => s.sobCorrect >= 100 ? { earned: true } : { earned: false, progress: s.sobCorrect, goal: 100 } },

  // ── Safe or Blunder — streak (consistency is harder than volume) ───
  { id: 'sob_streak',   name: 'Hot Hands',        description: '15-correct streak in Safe or Blunder.', xp: 2500,
    check: s => s.sobBestStreak >= 15 ? { earned: true } : { earned: false, progress: s.sobBestStreak, goal: 15 } },

  // ── Puzzle Rush — scaling tiers ───
  { id: 'speedrun',     name: 'Speedrun',         description: 'Score 15+ in Puzzle Rush.',            xp: 1500,
    check: s => s.countdownBestMax >= 15 ? { earned: true } : { earned: false, progress: s.countdownBestMax, goal: 15 } },
  { id: 'beast_mode',   name: 'Beast Mode',       description: 'Score 25+ in Puzzle Rush.',            xp: 4000,
    check: s => s.countdownBestMax >= 25 ? { earned: true } : { earned: false, progress: s.countdownBestMax, goal: 25 } },
  { id: 'untouchable',  name: 'Untouchable',      description: 'Score 35+ in Puzzle Rush.',            xp: 8000,
    check: s => s.countdownBestMax >= 35 ? { earned: true } : { earned: false, progress: s.countdownBestMax, goal: 35 } },

  // ── Habit ───
  { id: 'streak_week',  name: 'Week Strong',      description: '7-day login streak.',                  xp: 1500,
    check: s => s.loginStreak >= 7 ? { earned: true } : { earned: false, progress: s.loginStreak, goal: 7 } },
  { id: 'streak_month', name: 'Devotion',         description: '30-day login streak.',                 xp: 8000,
    check: s => s.loginStreak >= 30 ? { earned: true } : { earned: false, progress: s.loginStreak, goal: 30 } },
];

// ── Compute achievement status ────────────────────────────────────────────

export interface ComputedXp {
  achievements: AchievementStatus[];
}

export function computeXp(stats: UserStats): ComputedXp {
  const achievements: AchievementStatus[] = ACHIEVEMENTS.map(a => {
    const r = a.check(stats);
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

  return { achievements };
}

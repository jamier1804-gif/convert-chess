-- ============================================================
-- profiles_xp_total.sql — cached XP total on profiles so the leaderboard
-- (and any other "show me a user's level" view) can read it cheaply
-- instead of recomputing on every render.
-- Run in: Supabase Dashboard > SQL Editor
-- ============================================================
--
-- The xp_total is written by /api/xp every time a user's profile recomputes
-- their XP (i.e. each profile page visit). Stale users — who haven't
-- visited their profile recently — will show as Level 1 on leaderboards
-- until they next refresh. Acceptable: their next visit auto-fixes it.

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS xp_total INTEGER NOT NULL DEFAULT 0;

-- Indexes only matter when we sort or filter by xp_total. The leaderboard
-- doesn't (it sorts by countdown score), so no index yet. If we later add
-- an XP-only leaderboard, add: CREATE INDEX ... ON profiles (xp_total DESC).

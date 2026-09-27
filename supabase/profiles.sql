-- Run this in the Supabase SQL editor to enable server-side profile persistence.

CREATE TABLE IF NOT EXISTS profiles (
  user_id          TEXT PRIMARY KEY,
  username         TEXT NOT NULL DEFAULT 'Chess Player',
  avatar_piece     TEXT NOT NULL DEFAULT '♚',
  custom_avatar_url TEXT,
  member_since     TEXT,
  player_rating    INTEGER NOT NULL DEFAULT 800,
  leaderboard_opt_in BOOLEAN NOT NULL DEFAULT false,
  updated_at       TIMESTAMPTZ DEFAULT now()
);

-- Row-level security (allow anon key to read/write — user_id is the only guard)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public profiles access"
  ON profiles FOR ALL
  USING (true)
  WITH CHECK (true);

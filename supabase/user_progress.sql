-- ============================================================================
-- user_progress.sql — per-user cross-device progress + stats blob
-- Run in: Supabase Dashboard > SQL Editor
-- ============================================================================
--
-- The profile table already syncs name / avatar / rating, and a few features
-- (diagnosis, game reviews, daily puzzle) have their own tables. Everything else
-- — course/lesson progress, the Safe-or-Blunder / Threat-Detection / Position-
-- Evaluation / Punish-Your-Past minigame stats, Countdown best scores, login-day
-- history — used to live ONLY in localStorage, so it didn't follow a user to a
-- new device. This table holds all of that as one JSONB blob per user.
--
-- The client owns merge: on login it pulls this blob, unions it with whatever is
-- in local storage (max for counters/bests, union for completed-drill and
-- login-date lists), applies the result, and writes it back. Subsequent changes
-- are debounce-written. Last-write-wins across simultaneous devices, which is
-- fine for a single human's two devices.

CREATE TABLE IF NOT EXISTS user_progress (
  user_id     TEXT PRIMARY KEY,
  data        JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE user_progress ENABLE ROW LEVEL SECURITY;

-- DROP-then-CREATE so this whole file is safe to re-run. CREATE POLICY has no
-- IF NOT EXISTS, so a second run otherwise aborts with 42710 on the first policy.
DROP POLICY IF EXISTS "Users read own progress" ON user_progress;
CREATE POLICY "Users read own progress"
  ON user_progress FOR SELECT
  USING (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "Users upsert own progress" ON user_progress;
CREATE POLICY "Users upsert own progress"
  ON user_progress FOR INSERT
  WITH CHECK (auth.uid()::text = user_id);

DROP POLICY IF EXISTS "Users update own progress" ON user_progress;
CREATE POLICY "Users update own progress"
  ON user_progress FOR UPDATE
  USING (auth.uid()::text = user_id);

-- Server endpoints use the service-role key (bypasses RLS) and scope to the
-- authenticated user from requireUser(). Grants kept for parity with the other
-- tables in case a future client reads through the anon-key Supabase client.
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.user_progress TO authenticated;

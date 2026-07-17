                                                                                          -- ============================================================
                                                                                          -- diagnosis_progression.sql — mastery, daily queue, streak
                                                                                          -- Run in: Supabase Dashboard > SQL Editor (after diagnosis.sql)
                                                                                          -- ============================================================
                                                                                          --
                                                                                          -- Three tables make the diagnosis system habit-forming:
                                                                                          --   diagnosis_skills      — per-tag mastery rating (Glicko-lite) the user is grinding up
                                                                                          --   diagnosis_drill_queue — today's queued drill positions + history of attempts
                                                                                          --   diagnosis_streak      — current/longest streak of consecutive drill days
                                                                                          --
                                                                                          -- All user-scoped via RLS using auth.uid()::text = user_id.

                                                                                          -- ------------------------------------------------------------
                                                                                          -- diagnosis_skills — one row per (user, tactical tag)
                                                                                          -- ------------------------------------------------------------
                                                                                          -- rating starts at 1000 and moves up/down based on drill correctness.
                                                                                          -- Used to (a) sample queue toward weakest tags, (b) render mastery meters.
                                                                                          CREATE TABLE IF NOT EXISTS diagnosis_skills (
                                                                                            id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                                                                                            user_id            TEXT NOT NULL,
                                                                                            tag                TEXT NOT NULL,                  -- one of the blunderTagger Tag values
                                                                                            rating             REAL NOT NULL DEFAULT 1000,     -- Glicko-lite, range ~600-1800 in practice
                                                                                            attempts           INTEGER NOT NULL DEFAULT 0,
                                                                                            correct            INTEGER NOT NULL DEFAULT 0,
                                                                                            last_practiced_at  TIMESTAMPTZ,
                                                                                            created_at         TIMESTAMPTZ DEFAULT now(),
                                                                                            updated_at         TIMESTAMPTZ DEFAULT now(),

                                                                                            UNIQUE (user_id, tag)
                                                                                          );

                                                                                          CREATE INDEX IF NOT EXISTS idx_diagnosis_skills_user ON diagnosis_skills (user_id);

                                                                                          -- ------------------------------------------------------------
                                                                                          -- diagnosis_drill_queue — one row per drill the user is queued for / has attempted
                                                                                          -- ------------------------------------------------------------
                                                                                          -- queued_for_date lets us cheaply ask "do they have a queue for today?" without
                                                                                          -- date-math gymnastics. completed_at NULL means still pending. was_correct NULL
                                                                                          -- until completed.
                                                                                          CREATE TABLE IF NOT EXISTS diagnosis_drill_queue (
                                                                                            id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                                                                                            user_id           TEXT NOT NULL,
                                                                                            moment_id         UUID NOT NULL REFERENCES diagnosis_moments(id) ON DELETE CASCADE,
                                                                                            queued_for_date   DATE NOT NULL,                   -- the "day" this drill belongs to (user-local; client passes it)
                                                                                            position          INTEGER NOT NULL,                -- 1..N order within the day's queue
                                                                                            completed_at      TIMESTAMPTZ,
                                                                                            was_correct       BOOLEAN,
                                                                                            created_at        TIMESTAMPTZ DEFAULT now(),

                                                                                            UNIQUE (user_id, queued_for_date, position)
                                                                                          );

                                                                                          CREATE INDEX IF NOT EXISTS idx_diagnosis_drill_queue_user_date
                                                                                            ON diagnosis_drill_queue (user_id, queued_for_date);
                                                                                          CREATE INDEX IF NOT EXISTS idx_diagnosis_drill_queue_pending
                                                                                            ON diagnosis_drill_queue (user_id, queued_for_date) WHERE completed_at IS NULL;

                                                                                          -- ------------------------------------------------------------
                                                                                          -- diagnosis_streak — one row per user
                                                                                          -- ------------------------------------------------------------
                                                                                          -- Updated when the user completes all of today's queue. If last_drill_date is
                                                                                          -- yesterday → increment; if older → reset to 1.
                                                                                          CREATE TABLE IF NOT EXISTS diagnosis_streak (
                                                                                            user_id           TEXT PRIMARY KEY,
                                                                                            current_streak    INTEGER NOT NULL DEFAULT 0,
                                                                                            longest_streak    INTEGER NOT NULL DEFAULT 0,
                                                                                            last_drill_date   DATE,
                                                                                            total_days        INTEGER NOT NULL DEFAULT 0,     -- lifetime count of days they completed a queue
                                                                                            updated_at        TIMESTAMPTZ DEFAULT now()
                                                                                          );

                                                                                          -- ------------------------------------------------------------
                                                                                          -- Row-Level Security
                                                                                          -- ------------------------------------------------------------
                                                                                          ALTER TABLE diagnosis_skills      ENABLE ROW LEVEL SECURITY;
                                                                                          ALTER TABLE diagnosis_drill_queue ENABLE ROW LEVEL SECURITY;
                                                                                          ALTER TABLE diagnosis_streak      ENABLE ROW LEVEL SECURITY;

                                                                                          -- Policies use DROP-then-CREATE so the script is safe to re-run (Postgres
                                                                                          -- doesn't support CREATE POLICY IF NOT EXISTS on older versions).
                                                                                          DROP POLICY IF EXISTS "Users read own skills"   ON diagnosis_skills;
                                                                                          DROP POLICY IF EXISTS "Users insert own skills" ON diagnosis_skills;
                                                                                          DROP POLICY IF EXISTS "Users update own skills" ON diagnosis_skills;
                                                                                          DROP POLICY IF EXISTS "Users delete own skills" ON diagnosis_skills;
                                                                                          CREATE POLICY "Users read own skills"   ON diagnosis_skills FOR SELECT USING (auth.uid()::text = user_id);
                                                                                          CREATE POLICY "Users insert own skills" ON diagnosis_skills FOR INSERT WITH CHECK (auth.uid()::text = user_id);
                                                                                          CREATE POLICY "Users update own skills" ON diagnosis_skills FOR UPDATE USING (auth.uid()::text = user_id) WITH CHECK (auth.uid()::text = user_id);
                                                                                          CREATE POLICY "Users delete own skills" ON diagnosis_skills FOR DELETE USING (auth.uid()::text = user_id);

                                                                                          DROP POLICY IF EXISTS "Users read own queue"    ON diagnosis_drill_queue;
                                                                                          DROP POLICY IF EXISTS "Users insert own queue"  ON diagnosis_drill_queue;
                                                                                          DROP POLICY IF EXISTS "Users update own queue"  ON diagnosis_drill_queue;
                                                                                          DROP POLICY IF EXISTS "Users delete own queue"  ON diagnosis_drill_queue;
                                                                                          CREATE POLICY "Users read own queue"    ON diagnosis_drill_queue FOR SELECT USING (auth.uid()::text = user_id);
                                                                                          CREATE POLICY "Users insert own queue"  ON diagnosis_drill_queue FOR INSERT WITH CHECK (auth.uid()::text = user_id);
                                                                                          CREATE POLICY "Users update own queue"  ON diagnosis_drill_queue FOR UPDATE USING (auth.uid()::text = user_id) WITH CHECK (auth.uid()::text = user_id);
                                                                                          CREATE POLICY "Users delete own queue"  ON diagnosis_drill_queue FOR DELETE USING (auth.uid()::text = user_id);

                                                                                          DROP POLICY IF EXISTS "Users read own streak"   ON diagnosis_streak;
                                                                                          DROP POLICY IF EXISTS "Users insert own streak" ON diagnosis_streak;
                                                                                          DROP POLICY IF EXISTS "Users update own streak" ON diagnosis_streak;
                                                                                          CREATE POLICY "Users read own streak"   ON diagnosis_streak FOR SELECT USING (auth.uid()::text = user_id);
                                                                                          CREATE POLICY "Users insert own streak" ON diagnosis_streak FOR INSERT WITH CHECK (auth.uid()::text = user_id);
                                                                                          CREATE POLICY "Users update own streak" ON diagnosis_streak FOR UPDATE USING (auth.uid()::text = user_id) WITH CHECK (auth.uid()::text = user_id);

-- ============================================================================
-- 20261008_review_items.sql — spaced-repetition lesson reviews
-- Run in: Supabase Dashboard > SQL Editor. Safe to re-run.
-- ============================================================================
--
-- One row per thing a user has to keep remembering. Today that's a finished
-- guided course lesson (source = 'course', item_id = 'course:<course>.<lesson>');
-- imported-game positions will use source = 'game'. Leitner box + due date;
-- the scheduling rules live in src/lib/reviews/schedule.ts and only the
-- /api/reviews endpoints (service role) read or write this table.

CREATE TABLE IF NOT EXISTS review_items (
  user_id           TEXT NOT NULL,
  item_id           TEXT NOT NULL,
  source            TEXT NOT NULL CHECK (source IN ('course', 'game')),
  course_id         TEXT NOT NULL,
  lesson_id         TEXT NOT NULL,
  box               SMALLINT NOT NULL DEFAULT 0 CHECK (box BETWEEN 0 AND 5),
  due_at            TIMESTAMPTZ NOT NULL,
  reps              INTEGER NOT NULL DEFAULT 0,
  lapses            INTEGER NOT NULL DEFAULT 0,
  last_result       TEXT CHECK (last_result IN ('pass', 'fail')),
  last_reviewed_at  TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, item_id)
);

CREATE INDEX IF NOT EXISTS idx_review_items_due
  ON review_items (user_id, due_at);

-- Server-only, same lockdown as 20261007_security_hardening.sql.
ALTER TABLE public.review_items ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.review_items FROM anon, authenticated;
GRANT ALL PRIVILEGES ON TABLE public.review_items TO service_role;

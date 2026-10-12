-- ============================================================================
-- 20261004_custom_levels.sql — temporary "paste your own game" level editor
-- Run in: Supabase Dashboard > SQL Editor
-- ============================================================================
--
-- TEMPORARY TABLE. Backs an open, unauthenticated admin page
-- (src/routes/courses/[courseId]/add-level/+page.svelte) that lets a visitor
-- paste a PGN they played through on chess.com analysis, write a custom
-- explanation per move, and have it appear as a real level inside an
-- existing course — without a deploy. The Learn page and course listing
-- page both merge these rows into the course JSON at request time (see
-- src/routes/api/custom-levels/+server.ts and the `course.server.ts`/
-- `+page.ts` loaders that call it).
--
-- Once done adding levels this way: pull the finished ones into the real
-- content/courses/<courseId>.json (hand-copy the `main_line` JSON into a
-- proper Line entry, add the id to `learnLineIds`), remove the admin route
-- and the merge-in code from the two loaders, and `DROP TABLE custom_levels;`
-- Same disposable pattern as course_copy_overrides
-- (supabase/20261002_course_copy_overrides.sql) — see that file too.
--
-- One row per custom level (= one Line). `main_line` stores the full
-- MainLineStep[] array (ply, mover, moveSan, moveUci, fenBefore, fenAfter,
-- coachText, coachPrompt) as built client-side from the pasted PGN via
-- chess.js, so the server never needs its own PGN parser.

CREATE TABLE IF NOT EXISTS custom_levels (
  course_id         TEXT NOT NULL,
  line_id           TEXT NOT NULL,
  name              TEXT NOT NULL,
  technique_summary TEXT NOT NULL DEFAULT '',
  start_fen         TEXT NOT NULL,
  side_to_move      TEXT NOT NULL CHECK (side_to_move IN ('white', 'black')),
  main_line         JSONB NOT NULL,
  completion_text   TEXT NOT NULL DEFAULT '',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (course_id, line_id)
);

CREATE INDEX IF NOT EXISTS idx_custom_levels_course
  ON custom_levels (course_id);

-- No RLS — service role (via /api/custom-levels) writes and reads only; the
-- route itself has no auth gate, by explicit product decision (same as
-- course_copy_overrides).

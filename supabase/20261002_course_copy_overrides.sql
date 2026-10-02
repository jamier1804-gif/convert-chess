-- ============================================================================
-- 20261002_course_copy_overrides.sql — live-site course authoring store
-- Run in: Supabase Dashboard > SQL Editor
-- ============================================================================
--
-- Backs an in-place, autosaving edit box on the Learn page
-- (src/routes/courses/[courseId]/[lineId]/learn/+page.svelte, "copy edit
-- mode") so coach-text wording can be tuned directly on the live site while
-- playing through a course, across devices/browsers, without redeploying.
--
-- Copy-edit rows can be pulled out with
-- `scripts/courses/apply-copy-overrides.mjs <courseId>` to fold the edits
-- into static/courses/<courseId>.json. Public course-builder drafts are also
-- stored here as one JSON value under a `builder-<uuid>` course id, keeping
-- them isolated from published course ids without requiring a second table.
--
-- Copy overrides use one row per edited field. `ply = 0` is the sentinel for a line's
-- `completionText` (which has no ply of its own); every other field is keyed
-- by the step's real ply within its line.
--
-- Deliberately open, unauthenticated, no RLS: this editor is reachable by
-- any visitor on the live site (a product decision, not an oversight) and
-- the client writes through the service-role server route
-- (/api/course-copy-overrides) rather than Supabase directly.

CREATE TABLE IF NOT EXISTS course_copy_overrides (
  course_id   TEXT NOT NULL,
  line_id     TEXT NOT NULL,
  ply         INTEGER NOT NULL,
  field       TEXT NOT NULL CHECK (field IN ('coachText', 'coachPrompt', 'completionText')),
  value       TEXT NOT NULL,
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (course_id, line_id, ply, field)
);

CREATE INDEX IF NOT EXISTS idx_course_copy_overrides_course
  ON course_copy_overrides (course_id);

-- No RLS — service role (via /api/course-copy-overrides) writes and reads
-- only; the route itself has no auth gate, by explicit product decision.

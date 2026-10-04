-- ============================================================================
-- 20261005_custom_levels_sequence.sql — chain multi-example custom levels
-- Run in: Supabase Dashboard > SQL Editor
-- ============================================================================
--
-- Extends the temporary custom_levels table (see 20261004_custom_levels.sql)
-- so several examples saved under one level (src/routes/courses/[courseId]/
-- add-level, "+ Add another example") can play as one compact Learn entry
-- instead of showing up as N separate rows on the course page. See
-- src/lib/courses/types.ts (Line.sequenceId/sequenceIndex/sequenceCount) and
-- the Learn page's continueSequence() for how these are used.

ALTER TABLE custom_levels
  ADD COLUMN IF NOT EXISTS sequence_id TEXT,
  ADD COLUMN IF NOT EXISTS sequence_index INTEGER,
  ADD COLUMN IF NOT EXISTS sequence_count INTEGER;

-- One-time backfill for rows already saved by the builder before this
-- migration existed (named "<Name> (Example N of M)" with an id ending
-- "-N", e.g. "distant-opposition-3"). Only touches rows matching BOTH the
-- name suffix and the id's trailing number, and only where sequence_id is
-- still unset, so it's safe to re-run and never touches an unrelated level
-- whose id happens to end in a digit.
UPDATE custom_levels
SET
  sequence_index = sub.idx,
  sequence_count = sub.cnt,
  sequence_id = sub.base_id
FROM (
  SELECT
    course_id,
    line_id,
    (regexp_match(line_id, '-(\d+)$'))[1]::int AS idx,
    regexp_replace(line_id, '-\d+$', '') AS base_id,
    (regexp_match(name, 'Example (\d+) of (\d+)\)$'))[2]::int AS cnt
  FROM custom_levels
  WHERE name ~ 'Example \d+ of \d+\)$' AND line_id ~ '-\d+$'
) AS sub
WHERE custom_levels.course_id = sub.course_id
  AND custom_levels.line_id = sub.line_id
  AND sub.idx IS NOT NULL
  AND sub.cnt IS NOT NULL
  AND custom_levels.sequence_id IS NULL;

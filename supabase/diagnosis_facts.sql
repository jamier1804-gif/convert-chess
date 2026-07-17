-- ============================================================
-- diagnosis_facts.sql — Layer A/B taxonomy for diagnosis_moments
-- Run in: Supabase Dashboard > SQL Editor (after diagnosis.sql)
-- ============================================================
--
-- Adds the structured board-event / thinking-error taxonomy (chess-coach
-- /coach/diagnose-move) on top of the existing blunderTagger `tags`. Computed
-- on demand (first time a moment is opened in a drill/explain panel or by the
-- one-off backfill script), not at lite-scan time — see
-- src/lib/server/momentFacts.ts. `facts_computed_at IS NULL` marks a moment
-- that hasn't been diagnosed yet.
--
-- Safe to re-run: every ALTER uses IF NOT EXISTS.

ALTER TABLE diagnosis_moments ADD COLUMN IF NOT EXISTS board_event             TEXT;
ALTER TABLE diagnosis_moments ADD COLUMN IF NOT EXISTS board_event_summary     TEXT;
ALTER TABLE diagnosis_moments ADD COLUMN IF NOT EXISTS thinking_error          TEXT;
ALTER TABLE diagnosis_moments ADD COLUMN IF NOT EXISTS thinking_error_summary  TEXT;
ALTER TABLE diagnosis_moments ADD COLUMN IF NOT EXISTS diagnosis_confidence    REAL;
ALTER TABLE diagnosis_moments ADD COLUMN IF NOT EXISTS severity                REAL;
ALTER TABLE diagnosis_moments ADD COLUMN IF NOT EXISTS severity_components     JSONB;
ALTER TABLE diagnosis_moments ADD COLUMN IF NOT EXISTS evidence                TEXT[] DEFAULT '{}';
ALTER TABLE diagnosis_moments ADD COLUMN IF NOT EXISTS verified_refutation     TEXT[] DEFAULT '{}';
ALTER TABLE diagnosis_moments ADD COLUMN IF NOT EXISTS facts_computed_at       TIMESTAMPTZ;

-- Pattern aggregation groups by (user, board_event, thinking_error) — see
-- /api/diagnosis/patterns. Partial index excludes the (majority, until
-- backfilled) rows where facts haven't been computed yet.
CREATE INDEX IF NOT EXISTS idx_diagnosis_moments_pattern
  ON diagnosis_moments (user_id, board_event, thinking_error)
  WHERE facts_computed_at IS NOT NULL;

-- Backfill/worker resumability: cheaply find the next unprocessed moment.
CREATE INDEX IF NOT EXISTS idx_diagnosis_moments_unfactified
  ON diagnosis_moments (created_at)
  WHERE facts_computed_at IS NULL;

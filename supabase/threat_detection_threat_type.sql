-- ============================================================================
-- threat_detection_drills: add threat_type column
-- ============================================================================
-- Adds a categorical threat_type column so the runtime can tag each drill with
-- the tactical motif (hanging, fork, pin, skewer, discoveredAttack, trapped,
-- mateThreat, removeDefender). Existing rows backfill to 'hanging' since the
-- v1 generator only emitted hanging-piece drills.
--
-- Run via: psql or Supabase SQL editor.
-- ============================================================================

ALTER TABLE threat_detection_drills
  ADD COLUMN IF NOT EXISTS threat_type TEXT;

-- Backfill existing rows: v1 only emitted hanging-piece threats.
UPDATE threat_detection_drills
   SET threat_type = 'hanging'
 WHERE threat_type IS NULL
   AND has_threat = TRUE;

-- NO-THREAT rows get an explicit 'none' marker for cleaner stat aggregation.
UPDATE threat_detection_drills
   SET threat_type = 'none'
 WHERE threat_type IS NULL
   AND has_threat = FALSE;

-- Index for filtering / per-type aggregation queries.
CREATE INDEX IF NOT EXISTS idx_threat_detection_threat_type
  ON threat_detection_drills (threat_type);

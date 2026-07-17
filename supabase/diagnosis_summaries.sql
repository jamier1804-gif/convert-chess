-- ============================================================
-- diagnosis_summaries.sql — persisted narrative output
-- Run in: Supabase Dashboard > SQL Editor (after diagnosis.sql)
-- ============================================================
--
-- One row per generated narrative. The `signature` column is a deterministic
-- string derived from the user's current diagnosis_moments state at the time
-- of generation. Re-asking for a narrative when the signature matches an
-- existing row means we return the cached row instead of paying Claude again.
--
-- Multiple rows per user accumulate over time (each fresh import → new
-- signature → new row). That history is what the timeline endpoint exposes
-- for the "your problem is shifting" experience.

CREATE TABLE IF NOT EXISTS diagnosis_summaries (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         TEXT NOT NULL,

  -- Hash-style key: when the current signature equals a row's signature, we
  -- treat it as a cache hit and skip Claude.
  signature       TEXT NOT NULL,

  -- Narrative payload (matches the Claude response shape).
  headline        TEXT NOT NULL,
  summary         TEXT NOT NULL,
  evidence        TEXT[] NOT NULL DEFAULT '{}',
  sample_warning  TEXT,
  next_action     TEXT NOT NULL,

  -- "Your problem is shifting" delta vs the previous summary. Null on the
  -- first-ever diagnosis for a user.
  progress        TEXT,

  -- Snapshot of the aggregation we showed Claude. Useful for the timeline UI
  -- and debugging — we can re-render past supporting stats without re-querying.
  stats           JSONB,

  created_at      TIMESTAMPTZ DEFAULT now(),

  UNIQUE (user_id, signature)
);

CREATE INDEX IF NOT EXISTS idx_diagnosis_summaries_user_created
  ON diagnosis_summaries (user_id, created_at DESC);

ALTER TABLE diagnosis_summaries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own summaries"
  ON diagnosis_summaries FOR SELECT
  USING (auth.uid()::text = user_id);

CREATE POLICY "Users insert own summaries"
  ON diagnosis_summaries FOR INSERT
  WITH CHECK (auth.uid()::text = user_id);

CREATE POLICY "Users delete own summaries"
  ON diagnosis_summaries FOR DELETE
  USING (auth.uid()::text = user_id);

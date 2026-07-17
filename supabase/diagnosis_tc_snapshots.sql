-- ============================================================
-- diagnosis_tc_snapshots.sql — historical per-time-control snapshots
-- Run in: Supabase Dashboard > SQL Editor (after diagnosis.sql)
-- ============================================================
--
-- Every time a user runs (or re-runs) diagnosis, we record one row per
-- time-control bucket they have games in. This is the data behind the
-- "watch your blunders shrink over time" line charts that give the user
-- a real reason to come back: their numbers move, week by week.
--
-- We don't store individual moments here — those stay in diagnosis_moments.
-- This table is the aggregate timeline: small, fast to query, append-only.

CREATE TABLE IF NOT EXISTS diagnosis_tc_snapshots (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             TEXT NOT NULL,
  tc_bucket           TEXT NOT NULL,                  -- 'bullet' | 'blitz' | 'rapid' | 'classical'
  snapshot_at         TIMESTAMPTZ NOT NULL DEFAULT now(),

  -- Sample size — denominator for everything else, also UI hint
  games_count         INTEGER NOT NULL,

  -- Per-game error rates and overall accuracy (the headline progression metrics)
  blunders_per_game   REAL NOT NULL DEFAULT 0,
  mistakes_per_game   REAL NOT NULL DEFAULT 0,
  inaccuracies_per_game REAL NOT NULL DEFAULT 0,
  accuracy_avg        REAL,                           -- nullable: some games may not have it

  -- Win rates (W / D / L proportions, 0..1)
  win_rate            REAL,
  draw_rate           REAL,
  loss_rate           REAL,

  -- Headline narrative bits, denormalised for cheap rendering of "what you
  -- looked like at that point in time"
  top_opening         TEXT,
  top_weakness_tag    TEXT,
  playstyle_label     TEXT,                            -- one of a small set: 'aggressive', 'positional', 'time-trouble', ...

  -- Raw aggregation as we computed it — keeps the door open for richer
  -- historical views without a schema migration each time we add a metric.
  data                JSONB NOT NULL DEFAULT '{}',

  created_at          TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tc_snap_user_bucket_time
  ON diagnosis_tc_snapshots (user_id, tc_bucket, snapshot_at DESC);

-- RLS
ALTER TABLE diagnosis_tc_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own snapshots"
  ON diagnosis_tc_snapshots FOR SELECT USING (auth.uid()::text = user_id);
CREATE POLICY "Users insert own snapshots"
  ON diagnosis_tc_snapshots FOR INSERT WITH CHECK (auth.uid()::text = user_id);
CREATE POLICY "Users delete own snapshots"
  ON diagnosis_tc_snapshots FOR DELETE USING (auth.uid()::text = user_id);

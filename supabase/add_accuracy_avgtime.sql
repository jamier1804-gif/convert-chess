-- Add accuracy and avg_time_secs columns to countdown_scores
ALTER TABLE countdown_scores
  ADD COLUMN IF NOT EXISTS accuracy INTEGER,
  ADD COLUMN IF NOT EXISTS avg_time_secs NUMERIC(5,2);

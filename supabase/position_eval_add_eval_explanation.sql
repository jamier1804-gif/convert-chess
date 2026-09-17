-- Adds eval_explanation: a template-generated (no LLM) one-sentence reason
-- for why the position's eval favors the given side, built from material
-- plus whichever imbalance axes agree with the winner. Run manually in the
-- Supabase dashboard SQL editor, then backfill existing rows with
-- scripts/backfill_position_eval_explanations.py.

ALTER TABLE position_eval_drills
  ADD COLUMN IF NOT EXISTS eval_explanation TEXT NOT NULL DEFAULT '';

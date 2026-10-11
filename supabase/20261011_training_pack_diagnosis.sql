-- Persist the evidence behind each weekly-plan focus so the recommendation
-- can be explained consistently on every device.

ALTER TABLE public.training_packs
  ADD COLUMN IF NOT EXISTS diagnosis JSONB NOT NULL DEFAULT '{}'::jsonb;

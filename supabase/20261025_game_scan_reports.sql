-- Separate the complete personal-game report from the positions currently
-- available for training. The table remains server-only: its existing RLS,
-- revoked browser grants and service_role grant are unchanged.

ALTER TABLE public.training_packs
  ADD COLUMN IF NOT EXISTS report JSONB NOT NULL DEFAULT '[]'::jsonb;

UPDATE public.training_packs
SET report = drills
WHERE report = '[]'::jsonb
  AND jsonb_typeof(drills) = 'array';

ALTER TABLE public.training_packs DROP CONSTRAINT IF EXISTS training_packs_report_array_check;
ALTER TABLE public.training_packs ADD CONSTRAINT training_packs_report_array_check
  CHECK (jsonb_typeof(report) = 'array');

COMMENT ON COLUMN public.training_packs.report IS
  'Complete scan report. drills is retained for backward compatibility; the API derives daily trainable positions from report.';

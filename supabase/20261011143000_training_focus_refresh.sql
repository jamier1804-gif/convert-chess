-- Bring focuses created under the old seven-day plan onto the new three-day
-- rescan cadence. New rows already receive this interval in /api/pack.

UPDATE public.training_packs
SET expires_at = LEAST(expires_at, created_at + INTERVAL '3 days')
WHERE expires_at > created_at + INTERVAL '3 days';

COMMENT ON COLUMN public.training_packs.expires_at IS
  'When the linked public profile is eligible for its next focus scan.';

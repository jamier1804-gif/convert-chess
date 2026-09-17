-- ============================================================
-- profiles_subscription_ends_at.sql — persist the LS cancellation end date
-- Run in: Supabase Dashboard > SQL Editor.
-- ============================================================
--
-- Lemon Squeezy sets `ends_at` when a subscription is cancelled — the user
-- keeps access until that date even though status flips to 'cancelled'
-- immediately. We weren't storing that date anywhere, so the tier resolver
-- in quotas.ts had no way to tell "cancelled, still paid through Friday"
-- apart from "cancelled and access should be gone now". Storing it lets
-- getEffectiveTier() check it live, the same way it already does for
-- trial_ends_at — no cron sweeper needed.

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS subscription_ends_at TIMESTAMPTZ;

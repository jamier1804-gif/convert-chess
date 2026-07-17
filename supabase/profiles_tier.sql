-- ============================================================
-- profiles_tier.sql — subscription tier + trial state on profiles
-- Run in: Supabase Dashboard > SQL Editor.
-- ============================================================
--
-- Adds the columns the quota middleware needs to decide what each user
-- is allowed to do. All columns are nullable / default-safe so existing
-- rows continue to work — they're treated as 'free' tier with no trial.
--
-- tier values:
--   'free'    — no subscription, lifetime/weekly limits apply
--   'premium' — active paid subscription
--
-- trial_ends_at: when set in the future, the user is in their 7-day
-- Premium trial and gets Premium-level access. The webhook (and a daily
-- sweeper) flip tier back to 'free' if trial expires without a paid sub.
--
-- lemonsqueezy_customer_id / lemonsqueezy_subscription_id: linkage to the
-- merchant of record. Populated by the LS webhook on first subscription.

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS tier                       TEXT NOT NULL DEFAULT 'free',
  ADD COLUMN IF NOT EXISTS trial_ends_at              TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS subscription_renews_at     TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS subscription_status        TEXT,        -- 'active' | 'past_due' | 'cancelled' | 'expired'
  ADD COLUMN IF NOT EXISTS lemonsqueezy_customer_id   TEXT,
  ADD COLUMN IF NOT EXISTS lemonsqueezy_subscription_id TEXT,
  ADD COLUMN IF NOT EXISTS lifetime_chat_used         INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS lifetime_game_review_used  INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS lifetime_import_used       INTEGER NOT NULL DEFAULT 0;

-- Validate the small set of tier values so a typo can't silently grant access.
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_tier_check;
ALTER TABLE profiles ADD CONSTRAINT profiles_tier_check
  CHECK (tier IN ('free', 'premium'));

-- Indexes that help: (a) the webhook updating by subscription id; (b) the
-- daily sweeper finding trials that just expired.
CREATE INDEX IF NOT EXISTS idx_profiles_lemonsqueezy_sub
  ON profiles (lemonsqueezy_subscription_id)
  WHERE lemonsqueezy_subscription_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_profiles_trial_ends
  ON profiles (trial_ends_at)
  WHERE trial_ends_at IS NOT NULL;

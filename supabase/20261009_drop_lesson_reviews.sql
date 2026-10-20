-- ============================================================================
-- 20261009_drop_lesson_reviews.sql — remove the lesson-review feature's tables
-- Run in: Supabase Dashboard > SQL Editor. Safe to re-run.
-- ============================================================================
--
-- Spaced-repetition lesson reviews (/review) and their opt-in reminder emails
-- were removed on 2026-10-09; the weekly training pack replaced them. This
-- drops review_items. Rows in lifecycle_emails with kind = 'review_due' are
-- left as a send history.
--
-- email_preferences is NOT dropped: it started with review reminders but
-- now holds every email opt-out (lifecycleEmails.ts, trainingEmails.ts,
-- /api/email/unsubscribe). Dropping it would break those.

DROP TABLE IF EXISTS public.review_items;

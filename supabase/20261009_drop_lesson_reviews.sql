-- ============================================================================
-- 20261009_drop_lesson_reviews.sql — remove the lesson-review feature's tables
-- Run in: Supabase Dashboard > SQL Editor. Safe to re-run.
-- ============================================================================
--
-- Spaced-repetition lesson reviews (/review) and their opt-in reminder emails
-- were removed on 2026-10-09; the weekly training pack replaced them. This
-- drops the two tables they used. Rows in lifecycle_emails with
-- kind = 'review_due' are left as a send history.

DROP TABLE IF EXISTS public.review_items;
DROP TABLE IF EXISTS public.email_preferences;

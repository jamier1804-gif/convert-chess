-- Run this in the Supabase SQL editor AFTER the 8 Nov 2026 deploy.
--
-- The 25 live copy edits in course_copy_overrides (Basic Checkmates and Pawn
-- Fundamentals) were folded into content/courses/*.json with
-- scripts/courses/apply-copy-overrides.mjs, so the table is now redundant.
-- Left in place, it would keep showing the old wording over four small fixes
-- made to those steps in the files.
--
-- A backup of the rows was saved before this change.

delete from public.course_copy_overrides;

-- Once the copy edit mode is removed from the app, the table can go entirely:
-- drop table public.course_copy_overrides;

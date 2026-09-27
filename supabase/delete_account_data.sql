-- delete_account_data: atomic account-data wipe for DELETE /api/account.
-- Run in: Supabase Dashboard > SQL Editor.
--
-- Previously the app deleted each user-data table one at a time and logged
-- (but otherwise ignored) failures, then deleted profiles, then deleted the
-- Auth user regardless — a mid-loop failure (permissions, a transient
-- connection drop, a locked row) could leave real personal data behind in a
-- table that now belongs to an Auth user who no longer exists and can never
-- log in again to retry deletion.
--
-- Wrapping every delete in one function call makes it atomic: a single
-- Postgres function body is one implicit transaction, so if any statement
-- raises, everything in this call rolls back and nothing is left half-wiped.
-- The caller (api/account/+server.ts) only proceeds to delete the Auth user
-- once this RPC returns successfully.
--
-- p_tables is passed in from the server rather than hardcoded here, so
-- $lib/server/accountDeletionTables.ts (already covered by a test that
-- scans every migration for a user_id column) stays the single source of
-- truth for which tables get cleared — this function doesn't need editing
-- when a new user-data table is added.
--
-- to_regclass keeps the old "missing table is a no-op" tolerance for
-- environments that haven't run every migration yet (e.g. a fresh
-- local/staging DB), without silently swallowing a REAL delete failure on a
-- table that does exist.
--
-- p_user_id is TEXT, not uuid: `user_id` is TEXT on most of these tables
-- (profiles, arcade_scores, user_progress, analytics_events,
-- daily_puzzle_solves, user_quota_usage, quota_429s, llm_usage — matches
-- this codebase's existing convention, see quota_functions.sql) but UUID on
-- a couple (skill_attempts, arcade_sessions). Postgres has no implicit
-- `text = uuid` comparison, so a uuid-typed parameter 42883'd on every
-- TEXT table the first time this ran. Casting the column to `::text` in
-- the comparison instead works against both column types uniformly.

DROP FUNCTION IF EXISTS delete_account_data(uuid, text[]);
DROP FUNCTION IF EXISTS delete_account_data(text, text[]);

CREATE FUNCTION delete_account_data(p_user_id text, p_tables text[])
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  tbl text;
  linked_anonymous_ids text[];
BEGIN
  -- Pre-login analytics rows have no user_id, but a consented stable browser
  -- identifier can later be stitched to an account. Capture and erase that
  -- entire pseudonymous history inside this same transaction.
  IF to_regclass('public.analytics_events') IS NOT NULL THEN
    SELECT array_agg(DISTINCT anonymous_id)
      INTO linked_anonymous_ids
      FROM analytics_events
      WHERE user_id::text = p_user_id;

    IF linked_anonymous_ids IS NOT NULL THEN
      DELETE FROM analytics_events
      WHERE anonymous_id = ANY(linked_anonymous_ids);
    END IF;
  END IF;

  FOREACH tbl IN ARRAY p_tables LOOP
    IF to_regclass('public.' || tbl) IS NOT NULL THEN
      EXECUTE format('DELETE FROM %I WHERE user_id::text = $1', tbl) USING p_user_id;
    END IF;
  END LOOP;

  DELETE FROM profiles WHERE user_id::text = p_user_id;
END;
$$;

REVOKE ALL ON FUNCTION delete_account_data(text, text[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION delete_account_data(text, text[]) TO service_role;

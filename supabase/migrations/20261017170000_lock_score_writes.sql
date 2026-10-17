-- H2: "Leaderboard scores can be forged".
--
-- What this does: revokes INSERT/UPDATE/DELETE/TRUNCATE on arcade_scores,
-- daily_puzzle_stats and practice_attempts from anon/authenticated, and
-- drops the three row policies that let a signed-in browser write them
-- directly. SELECT grants are re-added unchanged (see the audit below).
--
-- Why: the Supabase anon/authenticated API keys had ALL on arcade_scores
-- and daily_puzzle_stats, and INSERT on practice_attempts. The only RLS
-- check on arcade_scores INSERT is `auth.uid()::text = user_id` — it does
-- NOT check the score, mode, accuracy or best_combo columns. So any
-- signed-in user could POST their own JWT straight to
-- /rest/v1/arcade_scores with `{ "score": 999999999, ... }` and land on
-- the public leaderboard, completely bypassing /api/arcade/score and its
-- verifyRun recomputation + MODE_MAX_SCORE clamp. daily_puzzle_stats'
-- policy is literally USING (true) WITH CHECK (true) for ALL — anon can
-- insert, update or delete any row, no auth required.
--
-- Risk: leaderboard integrity (anyone can claim #1 in any mode) and, for
-- daily_puzzle_stats, anon can corrupt the solve-rate counters outright.
-- Low risk to availability/data loss — a rollback script restores the
-- pre-migration exactly, see bottom of this file.
--
-- Required order: NONE. Every legitimate write to these three tables
-- already happens server-side with the service-role key, which this
-- migration does not touch:
--   * src/routes/api/arcade/score/+server.ts (requireUser, single-use
--     session token via parseAndVerify/redeemArcadeToken, verifyRun
--     recomputes the score from the run log, MODE_MAX_SCORE clamp,
--     user_id taken from the session — never the request body)
--   * src/routes/api/practice/lucena/attempt/+server.ts (getUserFromRequest,
--     validates positionId/success/failedAtPly, user_id from the session)
--   * daily_puzzle_stats is not written by any app code anymore.
-- Those server routes are already live on master/production, so this
-- migration can run at any time — just confirm production is running a
-- build that contains /api/arcade/score with verifyRun before applying.
-- Nothing in the app needs to be (re)deployed first or after. This PR's
-- code changes are tests only; no production code changes.
--
-- Note: daily_puzzle_stats could instead be dropped outright, since no app
-- code reads or writes it anymore — left in place here as the owner's call
-- to make separately; this migration only removes the open write hole.

-- ============================================================
-- BACKUP — run these first (read-only) and save the output before
-- applying anything below. Do NOT create backup tables in public.
-- ============================================================
-- select relname, relacl
--   from pg_class
--   where relnamespace = 'public'::regnamespace
--     and relname in ('arcade_scores', 'daily_puzzle_stats', 'practice_attempts');
--
-- select schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
--   from pg_policies
--   where schemaname = 'public'
--     and tablename in ('arcade_scores', 'daily_puzzle_stats', 'practice_attempts');
--
-- select 'arcade_scores' as table_name, count(*) from public.arcade_scores
-- union all
-- select 'daily_puzzle_stats', count(*) from public.daily_puzzle_stats
-- union all
-- select 'practice_attempts', count(*) from public.practice_attempts;

BEGIN;

-- Fail fast instead of queueing behind long-running reads on these tables.
SET LOCAL lock_timeout = '5s';

REVOKE ALL ON TABLE public.arcade_scores, public.daily_puzzle_stats, public.practice_attempts
  FROM anon, authenticated;

-- Re-grant exactly the reads that exist today. arcade_scores' SELECT policy
-- is USING false, so this grant changes no observable behaviour for it.
GRANT SELECT ON TABLE public.arcade_scores TO anon, authenticated;
GRANT SELECT ON TABLE public.daily_puzzle_stats TO anon, authenticated;
GRANT SELECT ON TABLE public.practice_attempts TO authenticated;

DROP POLICY IF EXISTS "Users can insert own arcade scores" ON public.arcade_scores;
DROP POLICY IF EXISTS "Users can create their own practice attempts" ON public.practice_attempts;
DROP POLICY IF EXISTS "API can upsert daily puzzle stats" ON public.daily_puzzle_stats;

-- Verification: fail (and roll back) the whole transaction if anon or
-- authenticated still has any write privilege on these tables.
DO $$
DECLARE
  tbl text;
  bad text[] := '{}';
BEGIN
  FOREACH tbl IN ARRAY ARRAY['arcade_scores', 'daily_puzzle_stats', 'practice_attempts'] LOOP
    IF has_table_privilege('anon', 'public.' || tbl, 'INSERT')
       OR has_table_privilege('anon', 'public.' || tbl, 'UPDATE')
       OR has_table_privilege('anon', 'public.' || tbl, 'DELETE')
       OR has_table_privilege('anon', 'public.' || tbl, 'TRUNCATE')
       OR has_table_privilege('authenticated', 'public.' || tbl, 'INSERT')
       OR has_table_privilege('authenticated', 'public.' || tbl, 'UPDATE')
       OR has_table_privilege('authenticated', 'public.' || tbl, 'DELETE')
       OR has_table_privilege('authenticated', 'public.' || tbl, 'TRUNCATE')
    THEN
      bad := bad || tbl;
    END IF;
  END LOOP;

  IF array_length(bad, 1) IS NOT NULL THEN
    RAISE EXCEPTION 'lock_score_writes: anon/authenticated still has write privilege on: %', bad;
  END IF;
END $$;

COMMIT;

-- ============================================================
-- ROLLBACK — restores exactly the state dumped from production on
-- 2026-10-17, before this migration. Run only if this migration needs to
-- be reverted. It re-opens H2, so run the whole block as-is (it is
-- idempotent), never individual lines.
-- ============================================================
-- BEGIN;
--
-- GRANT ALL ON TABLE public.arcade_scores, public.daily_puzzle_stats TO anon, authenticated;
-- GRANT SELECT, INSERT ON TABLE public.practice_attempts TO authenticated;
--
-- DROP POLICY IF EXISTS "Users can insert own arcade scores" ON public.arcade_scores;
-- CREATE POLICY "Users can insert own arcade scores"
--   ON public.arcade_scores FOR INSERT
--   TO public
--   WITH CHECK ((auth.uid())::text = user_id);
--
-- DROP POLICY IF EXISTS "API can upsert daily puzzle stats" ON public.daily_puzzle_stats;
-- CREATE POLICY "API can upsert daily puzzle stats"
--   ON public.daily_puzzle_stats FOR ALL
--   TO public
--   USING (true)
--   WITH CHECK (true);
--
-- DROP POLICY IF EXISTS "Users can create their own practice attempts" ON public.practice_attempts;
-- CREATE POLICY "Users can create their own practice attempts"
--   ON public.practice_attempts FOR INSERT
--   TO authenticated
--   WITH CHECK ((SELECT auth.uid()) = user_id);
--
-- COMMIT;

-- ============================================================
-- quota_functions.sql — atomic quota check + increment
-- Run in: Supabase Dashboard > SQL Editor.
-- ============================================================
--
-- One round-trip, one transaction. Either the user is under the limit
-- (we increment and return the new count) or they're at/over (we don't
-- touch the row and return blocked). No race window.

CREATE OR REPLACE FUNCTION increment_quota_if_allowed(
  p_user_id  TEXT,
  p_period   TEXT,
  p_endpoint TEXT,
  p_limit    INTEGER
)
RETURNS TABLE (
  allowed     BOOLEAN,
  new_count   INTEGER,
  limit_value INTEGER
)
LANGUAGE plpgsql
AS $$
DECLARE
  v_count INTEGER;
BEGIN
  -- Insert-or-update only when we'd remain at or under the limit.
  INSERT INTO user_quota_usage (user_id, period, endpoint, count)
  VALUES (p_user_id, p_period, p_endpoint, 1)
  ON CONFLICT (user_id, period, endpoint) DO UPDATE
    SET count = user_quota_usage.count + 1,
        updated_at = now()
    WHERE user_quota_usage.count < p_limit
  RETURNING count INTO v_count;

  IF v_count IS NOT NULL THEN
    RETURN QUERY SELECT TRUE, v_count, p_limit;
  ELSE
    -- We were already at the limit. Read the current count so the UI
    -- can show "5 of 5 used".
    SELECT count INTO v_count
      FROM user_quota_usage
     WHERE user_id = p_user_id AND period = p_period AND endpoint = p_endpoint;
    RETURN QUERY SELECT FALSE, COALESCE(v_count, 0), p_limit;
  END IF;
END;
$$;

-- Convenience: read-only counter for the account page (no increment).
CREATE OR REPLACE FUNCTION read_quota(
  p_user_id  TEXT,
  p_period   TEXT,
  p_endpoint TEXT
)
RETURNS INTEGER
LANGUAGE sql
STABLE
AS $$
  SELECT COALESCE(count, 0)
    FROM user_quota_usage
   WHERE user_id = p_user_id AND period = p_period AND endpoint = p_endpoint;
$$;

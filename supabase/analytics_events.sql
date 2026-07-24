-- ============================================================
-- analytics_events.sql — first-party product-analytics event log.
-- Run in: Supabase Dashboard > SQL Editor.
-- ============================================================
--
-- One row per product event (homepage view, intro answer, auth, …). This is
-- our OWN analytics store (no third-party vendor): events are POSTed by the
-- client to /api/analytics, which stamps the authoritative user_id (from the
-- bearer token) and environment, then inserts here with the service role.
-- Clients NEVER write this table directly, so no RLS policies are needed.
--
-- Identity stitching: `anonymous_id` is stable per browser (localStorage) and
-- does NOT change at login, so a visitor's pre- and post-login events share it.
-- `user_id` is stamped from login onward. To attribute anonymous events to a
-- user, join on anonymous_id via the (anonymous_id, user_id) pairs — every
-- post-login row carries both, and `identity_stitched` marks the moment.

CREATE TABLE IF NOT EXISTS analytics_events (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),  -- server receive time (authoritative)
  client_ts     TIMESTAMPTZ,                          -- client-reported event time

  event         TEXT NOT NULL,
  anonymous_id  TEXT NOT NULL,      -- stable per-browser id (localStorage)
  session_id    TEXT,               -- per-tab session id, 30-min inactivity rollover
  user_id       TEXT,               -- server-stamped from bearer token; NULL when anonymous

  environment   TEXT NOT NULL DEFAULT 'production',   -- 'production' | 'preview' | 'development'
  experience_version TEXT,          -- e.g. 'cold_open_v1'
  intro_set_version  TEXT,          -- e.g. 'intro_v1'

  path          TEXT,               -- location.pathname at event time
  referrer      TEXT,               -- document.referrer (first-touch)
  acquisition   JSONB,              -- {source, medium, campaign, term, content, referrer}
  device        TEXT,               -- 'mobile' | 'tablet' | 'desktop'

  props         JSONB NOT NULL DEFAULT '{}'::jsonb    -- event-specific fields
);

CREATE INDEX IF NOT EXISTS idx_analytics_event_time
  ON analytics_events (event, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_anon_time
  ON analytics_events (anonymous_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_user_time
  ON analytics_events (user_id, created_at DESC) WHERE user_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_analytics_env_time
  ON analytics_events (environment, created_at DESC);

-- No RLS — service role (via /api/analytics) writes only; reads are dev/admin.

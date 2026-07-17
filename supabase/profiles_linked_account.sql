-- ============================================================
-- profiles_linked_account.sql — rename Lichess-only columns to
-- platform-agnostic, add platform identifier.
-- Run AFTER profiles_lichess_link.sql (safe if that one wasn't run).
-- ============================================================
--
-- We initially stored only Lichess accounts. Adding Chess.com support
-- means the columns need to drop their "lichess_" prefix and gain a
-- linked_platform column so we know which API to query.
--
-- Idempotent: each rename is wrapped in a DO block that swallows the
-- "undefined column" / "duplicate column" exceptions, so this file is
-- safe to re-run regardless of whether the prior migration applied.

DO $$ BEGIN
  ALTER TABLE profiles RENAME COLUMN lichess_username TO linked_username;
EXCEPTION
  WHEN undefined_column THEN NULL;   -- already renamed or never existed
  WHEN duplicate_column THEN NULL;   -- target name already in use
END $$;

DO $$ BEGIN
  ALTER TABLE profiles RENAME COLUMN lichess_games_at_link TO linked_games_at_link;
EXCEPTION
  WHEN undefined_column THEN NULL;
  WHEN duplicate_column THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE profiles RENAME COLUMN lichess_linked_at TO linked_at;
EXCEPTION
  WHEN undefined_column THEN NULL;
  WHEN duplicate_column THEN NULL;
END $$;

-- For fresh installs that never ran the old migration, also ensure the
-- columns exist with the new names.
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS linked_username        TEXT,
  ADD COLUMN IF NOT EXISTS linked_games_at_link   INTEGER,
  ADD COLUMN IF NOT EXISTS linked_at              TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS linked_platform        TEXT;

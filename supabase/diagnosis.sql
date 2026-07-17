-- ============================================================
-- diagnosis.sql — schema for the Player Diagnosis Layer
-- Run in: Supabase Dashboard > SQL Editor
-- ============================================================
--
-- Two tables:
--   diagnosis_games   — one row per imported game (PGN + summary stats)
--   diagnosis_moments — one row per "interesting" moment (blunder / mistake /
--                       inaccuracy / miss). Best/good moves are not stored —
--                       they don't feed the diagnosis aggregations.
--
-- Both are user-scoped via RLS using auth.uid()::text = user_id (mirrors the
-- existing pattern in auth_rls.sql).

-- ------------------------------------------------------------
-- diagnosis_games
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS diagnosis_games (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               TEXT NOT NULL,
  platform              TEXT NOT NULL,                  -- 'chesscom' | 'lichess'
  platform_game_id      TEXT NOT NULL,                  -- platform's own ID, for dedup
  pgn                   TEXT NOT NULL,
  white_username        TEXT NOT NULL,
  black_username        TEXT NOT NULL,
  white_rating          INTEGER,
  black_rating          INTEGER,
  result                TEXT NOT NULL,                  -- '1-0' | '0-1' | '1/2-1/2' | '*'
  time_control          TEXT,
  opening_name          TEXT,
  player_color          TEXT NOT NULL,                  -- 'white' | 'black' (which side the USER played)
  total_moves           INTEGER NOT NULL,
  played_at             TIMESTAMPTZ,

  -- Summary stats computed during lite scan. Null until analysed_at is set.
  accuracy_user         REAL,                           -- 0-100, Lichess-style accuracy
  accuracy_opp          REAL,
  blunder_count_user    INTEGER DEFAULT 0,
  mistake_count_user    INTEGER DEFAULT 0,
  inaccuracy_count_user INTEGER DEFAULT 0,
  analysed_at           TIMESTAMPTZ,                    -- null = not yet processed

  created_at            TIMESTAMPTZ DEFAULT now(),

  UNIQUE (user_id, platform, platform_game_id)
);

CREATE INDEX IF NOT EXISTS idx_diagnosis_games_user        ON diagnosis_games (user_id);
CREATE INDEX IF NOT EXISTS idx_diagnosis_games_user_played ON diagnosis_games (user_id, played_at DESC);
CREATE INDEX IF NOT EXISTS idx_diagnosis_games_unanalysed  ON diagnosis_games (user_id) WHERE analysed_at IS NULL;

-- ------------------------------------------------------------
-- diagnosis_moments
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS diagnosis_moments (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id         UUID NOT NULL REFERENCES diagnosis_games(id) ON DELETE CASCADE,
  user_id         TEXT NOT NULL,                        -- denormalised for fast user-scoped queries

  move_number     INTEGER NOT NULL,
  player          TEXT NOT NULL,                        -- 'user' | 'opponent'
  played_move     TEXT NOT NULL,                        -- SAN
  best_move       TEXT,                                 -- SAN, what engine preferred

  moment_type     TEXT NOT NULL,                        -- 'blunder' | 'mistake' | 'inaccuracy' | 'miss'
  eval_before_cp  INTEGER NOT NULL,                     -- centipawns, white's POV
  eval_after_cp   INTEGER NOT NULL,
  win_change_pct  REAL NOT NULL,                        -- positive = mover lost win%

  -- Aggregation context, all from USER's perspective at the time of the move.
  game_phase      TEXT,                                 -- 'opening' | 'middlegame' | 'endgame'
  position_state  TEXT,                                 -- 'winning' | 'equal' | 'losing'

  -- Tactical pattern labels filled by src/lib/server/blunderTagger.ts during
  -- the lite scan (e.g. 'hanging-piece', 'bad-trade', 'time-trouble').
  tags            TEXT[] DEFAULT '{}',

  -- Stored so a later "deep dive" pass can reconstruct the full facts doc
  -- without re-running the lite scan.
  fen_before      TEXT NOT NULL,

  created_at      TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_diagnosis_moments_game           ON diagnosis_moments (game_id);
CREATE INDEX IF NOT EXISTS idx_diagnosis_moments_user           ON diagnosis_moments (user_id);
CREATE INDEX IF NOT EXISTS idx_diagnosis_moments_user_type      ON diagnosis_moments (user_id, moment_type);
CREATE INDEX IF NOT EXISTS idx_diagnosis_moments_user_phase     ON diagnosis_moments (user_id, game_phase);
CREATE INDEX IF NOT EXISTS idx_diagnosis_moments_user_posstate  ON diagnosis_moments (user_id, position_state);
CREATE INDEX IF NOT EXISTS idx_diagnosis_moments_tags_gin       ON diagnosis_moments USING GIN (tags);

-- ------------------------------------------------------------
-- Row-Level Security
-- ------------------------------------------------------------
ALTER TABLE diagnosis_games   ENABLE ROW LEVEL SECURITY;
ALTER TABLE diagnosis_moments ENABLE ROW LEVEL SECURITY;

-- diagnosis_games
CREATE POLICY "Users read own games"
  ON diagnosis_games FOR SELECT
  USING (auth.uid()::text = user_id);

CREATE POLICY "Users insert own games"
  ON diagnosis_games FOR INSERT
  WITH CHECK (auth.uid()::text = user_id);

CREATE POLICY "Users update own games"
  ON diagnosis_games FOR UPDATE
  USING (auth.uid()::text = user_id)
  WITH CHECK (auth.uid()::text = user_id);

CREATE POLICY "Users delete own games"
  ON diagnosis_games FOR DELETE
  USING (auth.uid()::text = user_id);

-- diagnosis_moments
CREATE POLICY "Users read own moments"
  ON diagnosis_moments FOR SELECT
  USING (auth.uid()::text = user_id);

CREATE POLICY "Users insert own moments"
  ON diagnosis_moments FOR INSERT
  WITH CHECK (auth.uid()::text = user_id);

CREATE POLICY "Users update own moments"
  ON diagnosis_moments FOR UPDATE
  USING (auth.uid()::text = user_id)
  WITH CHECK (auth.uid()::text = user_id);

CREATE POLICY "Users delete own moments"
  ON diagnosis_moments FOR DELETE
  USING (auth.uid()::text = user_id);

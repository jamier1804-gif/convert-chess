# Supabase SQL files

This directory is a flat collection of standalone `.sql` files, each run
manually against the Supabase SQL Editor as a schema change was needed.
There is no migration-tracking table and no numbered/timestamped naming
scheme, so **nothing in this repo records which of these have actually
been applied to any given environment** (local, staging, prod). If you're
setting up a fresh database or reconciling an existing one, don't assume
this directory ran top-to-bottom in file order — check the current schema
first (`\d` in `psql`, or the Supabase Dashboard's table editor) and apply
whatever's actually missing.

The list below is ordered by each file's on-disk modification time, which
is the closest thing to a real creation order that exists right now (most
files are self-contained and don't get edited again after landing, so
mtime order should track when they were written and — most likely — run).
Treat it as a best-effort reference for understanding *how the schema grew
over time*, not as an authoritative apply order.

| File | Purpose |
|---|---|
| `profiles.sql` | Base `profiles` table — server-side profile persistence. |
| `add_accuracy_avgtime.sql` | Adds `accuracy`/`avg_time_secs` to countdown scores. |
| `daily_puzzle.sql` | Aggregate solve stats per daily puzzle date. |
| `blunder_cache.sql` | Caches Stockfish + Claude blunder explanations by FEN. |
| `profiles_lichess_link.sql` | Persists a linked Lichess account on `profiles`. |
| `profiles_linked_account.sql` | Renames the Lichess-only columns to a platform-agnostic shape (superset of the previous file). |
| `game_report_cache.sql` | Caches full game-report Claude outputs. |
| `llm_usage.sql` | Per-call telemetry for every Claude request. |
| `profiles_tier.sql` | Subscription tier + trial state on `profiles`. |
| `user_quota_usage.sql` | Per-user, per-period counters for quota enforcement. |
| `quota_functions.sql` | Atomic quota check-and-increment Postgres functions (used by `src/lib/server/quotas.ts`). |
| `threat_detection_threat_type.sql` | Adds a `threat_type` column to threat-detection drills. |
| `profiles_grants.sql` | Fixes a "permission denied for table profiles" RLS/grants issue. |
| `daily_puzzle_solves.sql` | Per-user daily puzzle solve history. |
| `profiles_xp_total.sql` | Cached XP total on `profiles` (later dropped — see below). |
| `daily_puzzle_solves_first_try.sql` | Adds a `first_try` column to daily puzzle solves. |
| `user_progress.sql` | Per-user cross-device progress + stats blob. |
| `analytics_events.sql` | First-party product-analytics event log. |
| `data_retention.sql` | Daily deletion schedule for analytics, email, quota, LLM-cost, and arcade-session records. |
| `leaderboard_privacy.sql` | Adds private-by-default leaderboard sharing and blocks direct public score-table reads. |
| `drop_review_and_diagnosis_features.sql` | Drops tables exclusive to the removed "Review my games" / diagnosis features. |
| `drop_profiles_xp_total.sql` | Drops `profiles.xp_total` (superseded cache column). |
| `arcade_scores.sql` | Generic per-mode leaderboard table for arcade games. |
| `position_eval_add_eval_explanation.sql` | Adds a template-generated `eval_explanation` column. |
| `arcade_only_pivot.sql` | Schema cleanup from the arcade-only product pivot. |
| `skill_attempts.sql` | Authoritative per-attempt log for ConvertChess Skill Ratings. |
| `skill_attempts_category.sql` | Adds the endgame-category axis to skill attempts. |
| `profiles_subscription_ends_at.sql` | Persists the Lemon Squeezy cancellation end date. |
| `auth_rls.sql` | Row-level security policies for Supabase Auth. |
| `analyze_cache.sql` | Caches the `/api/analyze` diagnosis pipeline result. |
| `arcade_sessions.sql` | Makes arcade leaderboard session tokens single-use (used by `src/lib/server/arcadeToken.ts`). |
| `delete_account_data.sql` | Atomic account-data wipe for `DELETE /api/account`. |
| `lifecycle_emails.sql` | Send ledger for lifecycle/retention email. |
| `drop_diagnosis_current.sql` | Drops the schema footprint of the old homepage username/diagnosis flow. |
| `20261002_course_copy_overrides.sql` | Temporary live-site coach-text editor backing store — see file header for the removal plan. |
| `20261007_security_hardening.sql` | Locks server-only tables and RPCs to the service role after the Security Advisor audit. |
| `20261008_review_items.sql` | Spaced-repetition review schedule (one row per finished lesson / imported position). |
| `20261008_email_preferences.sql` | Opt-in email preferences (review reminders). |
| `20261009_drop_lesson_reviews.sql` | Drops `review_items` and `email_preferences` (lesson reviews removed). |
| `20261009_training_packs.sql` | Stores each player's game-derived endgame focus and compatible drill evidence. |
| `20261011143000_training_focus_refresh.sql` | Moves existing focus refresh timestamps to the three-day cadence. |
| `20261025_game_scan_reports.sql` | Separates the complete personal-game report from the tier-shaped training set. |

## Going forward

New schema changes added to this directory should be prefixed with a UTC
date so file order alone establishes sequence without needing this table
kept in sync by hand, e.g. `20260930_add_foo_column.sql`. Existing files
were deliberately **not** renamed to fit this — renaming would erase
whatever mtime-based ordering signal currently exists and risks breaking
anyone's private notes about what's already been run, for no real benefit
given none of them are re-run automatically anyway.

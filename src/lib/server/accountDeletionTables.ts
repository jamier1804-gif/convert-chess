// Every table keyed (in whole or part) by user_id, cleared on account
// deletion. Deleting a row that doesn't exist in a given table is a no-op,
// so this list is safe to keep even as features come and go — no harm in
// an extra `.delete()` that matches zero rows.
//
// Split out of api/account/+server.ts: SvelteKit's production build
// rejects any export from a +server.ts file that isn't an HTTP method
// handler (or one of a few special names) — exporting this list directly
// for account.test.ts to import passed type-checking and dev mode, but
// failed the real build.
export const USER_TABLES = [
  'user_progress',
  'arcade_scores',
  'skill_attempts',
  'daily_puzzle_solves',
  'analytics_events',
  'quota_429s',
  'user_quota_usage',
  'llm_usage',
  'arcade_sessions',
  'lifecycle_emails',
  // Reporting copy of billing events; Lemon Squeezy keeps the legal records.
  'billing_events',
  // Lesson reviews were removed 2026-10-09; this stays until
  // 20261009_drop_lesson_reviews.sql has run (missing tables are skipped).
  'review_items',
  // Email opt-outs (lifecycle and training emails).
  'email_preferences',
  // Game scan was removed 2026-10-26; this stays until
  // 20261026_drop_game_scan.sql has run (missing tables are skipped).
  'training_packs',
  'level_exams',
  'level_progress',
] as const;

# ConvertChess — attempt log & progress stats

> **History:** this file used to document a two/three-skill *taxonomy* with a
> provisional per-skill "Skill Score". That layer was scrapped in the
> arcade-only pivot. The profile now shows **per-mode stats** only. This doc
> describes what still exists and where the richer stats work is headed.

## What exists today

### Mode registry — `src/lib/data/skills.ts`
Flat list of the five live modes (`GAMES`) plus `GAME_BY_KEY`. Every surface
that lists modes (homepage grid, profile cards) reads from here. `GameDef` has
no skill fields; `producesReliableEvidence` now means only *"the server can
grade this mode's attempts against stored ground truth."*

### Attempt log — `skill_attempts` table + `POST /api/skill-attempts`
One row per first-class attempt at a gradeable position. The server takes
`user_id` from the bearer token, looks up the position's ground truth, and
derives `correct` / `difficulty` / `previously_seen` itself — the client only
sends `{ gameKey, contentId, answer }`.

Writers today:
- **Safe or Blunder** — server-graded against `safe_or_blunder_drills`.
- **Endgame Rush** (`countdown`) — client-graded (static JSON pool), deduped
  per puzzle so a single puzzle can't be farmed.

`skill_key` is `NOT NULL` in the schema and currently mirrors `game_key`
(the taxonomy that used to fill it is gone).

### Per-mode stats — `src/lib/skill/gameStats.ts` + `history.ts`
localStorage blobs per mode (best score, runs, SoB accuracy + pattern
breakdown) and a capped score-history series. Powers the profile preview cards
and `/profile/stats/[game]`. Synced cross-device via `progressSync`.

## Setup — run once in Supabase

SQL Editor → run each file:
1. `supabase/skill_attempts.sql` — the attempt log.
2. `supabase/skill_attempts_category.sql` — adds the `category` column.
3. `supabase/analytics_events.sql` — first-party analytics (re-run safe).

Service-role only, no RLS. No new env vars.

### Loading the Safe or Blunder pool
`scripts/outputs/safe_or_blunder_drills.sql` is the whole pool (~2300 rows) and
is too big for the Supabase dashboard editor in one paste. The generator also
writes `safe_or_blunder_drills.part01.sql … partNN.sql` — **run those in order**
(part 01 carries the `CREATE` / `ALTER` / `TRUNCATE` preamble). To re-split any
large dump: `node scripts/split-sql.mjs <file.sql>`.

## Endgame-category strength stats

`src/lib/endgame/categories.ts` defines five coarse buckets — **pawn / rook /
minor / queen / other** — derivable from Lichess theme tags or piece
composition (`classifyEndgame`).

- **Storage:** `skill_attempts.category` (migration
  `supabase/skill_attempts_category.sql`). Safe or Blunder drills also carry
  `endgame_category` so the server can stamp it authoritatively;
  `generate_safe_or_blunder.py` computes it.
- **Write path — four modes:**
  - *Safe or Blunder* — server reads `endgame_category` from the drill row.
  - *Endgame Rush / Convert It / Hold the Draw* — client-graded
    (`CLIENT_GRADED` set in the endpoint). The client classifies the position
    from its static pool entry (`classifyEndgame`) and sends `{correct, category}`;
    the server stamps `user_id` and dedupes per `(game_key, content_id)`.
    Convert It / Hold the Draw record a **per-round outcome** (converted / held
    vs not) keyed by the pool entry id.
- **Read path:** `GET /api/skill-attempts?range=30d|90d|all` → per-category
  `{ attempts, correct, accuracy, lastAttemptAt }` over first-exposure rows,
  plus `weakestCategory`. `< 8` attempts shows a count but no %.
- **UI:** "Endgame accuracy by type" card on `/profile`.

### Not done yet
- Convert It / Hold the Draw pools are small (~110 / ~40 entries), so their
  first-exposure contribution saturates after a few runs — they give early
  signal; SoB + Endgame Rush (thousands of positions) carry it long-term.
- Mate Rush writes nothing — its positions are generated per run, so there's
  no stable `content_id` for first-exposure dedupe.
- Finer archetypes (opposition / Lucena / Philidor / wrong bishop) — the
  Convert It / Hold the Draw pools already know the archetype; it just isn't
  persisted per attempt (only the coarse pawn/rook/minor/queen bucket is).
- No time-series/trend view for categories, only current accuracy.

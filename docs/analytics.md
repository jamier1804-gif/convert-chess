# Analytics

First-party, Supabase-backed product analytics for the cold-open homepage funnel.

## Provider

We use **our own `analytics_events` table in Supabase** — not a third-party
vendor. Reasons: Supabase is already the app's data layer (no second analytics
stack), events are durable and queryable with SQL (trustworthy D1/D7), and being
first-party means **no cookie-consent banner is required** (no third-party
trackers are loaded).

Flow:

```
client track()  →  enrich + queue  →  POST /api/analytics  →  service-role insert
   (browser)         (analytics.ts)      (+server.ts)           (analytics_events)
```

- `src/lib/analytics.ts` — enriches every event and batches sends.
- `src/routes/api/analytics/+server.ts` — anonymous-friendly ingest. Stamps the
  **authoritative `user_id`** from the bearer token (never from the body) and the
  **authoritative `environment`** when `ANALYTICS_ENV` is set.
- `supabase/analytics_events.sql` — the table (run once in the SQL Editor).

Swapping to a hosted provider later means changing only `flush()` in
`analytics.ts`; the `track()` / `identify()` interface stays the same.

### What's on every event

`event`, `anonymous_id`, `session_id`, `user_id` (when signed in), `client_ts`
+ server `created_at`, `path`, `referrer`, `acquisition` (first-touch utm/referrer),
`device` (`mobile`/`tablet`/`desktop`), `experience_version` (`cold_open_v1`),
`intro_set_version` (`intro_v1`), and event-specific `props`.

## Setup

1. **Create the table** — run `supabase/analytics_events.sql` in the Supabase
   Dashboard → SQL Editor. No new keys needed; the ingest endpoint reuses the
   existing `SUPABASE_SERVICE_ROLE_KEY`.

2. **Environment variables**

   | Var | Where | Required | Purpose |
   |---|---|---|---|
   | `PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | already set | yes | reused by the ingest endpoint |
   | `ANALYTICS_ENV` | server (private) | no | force the stored `environment` (`production`/`preview`/`development`). If unset, the client's self-report is trusted. **Set this to `production` on the prod host** so nothing can mislabel prod rows. |
   | `PUBLIC_ANALYTICS_ENV` | client (public) | no | label non-prod deploys, e.g. `preview` on a Render preview. |
   | `PUBLIC_ANALYTICS_FORCE_SEND` | client (public) | no | `1` to send network events from local dev (see below). |

   In production set `ANALYTICS_ENV=production` (add it to `render.yaml` env or
   the host's env). Locally, leave all three unset.

## Environment separation (no dev contamination)

Local dev points at the **same live Supabase**, so dev events are handled two ways:

1. They are tagged `environment = 'development'`.
2. By default they are **not sent over the network at all** — they only go to the
   local inspection channels below. So a normal `npm run dev` writes **zero rows**
   to the shared table.

To test the real ingest pipeline from dev, run with
`PUBLIC_ANALYTICS_FORCE_SEND=1 npm run dev`; those rows will still be tagged
`development`, so **always filter dashboards to `environment = 'production'`.**

## Identity stitching (anonymous → authenticated)

- `anonymous_id` is generated once and stored in `localStorage` (`cc_anon_id`).
  It is **stable across login** — we never rotate it.
- Before login, events carry `anonymous_id` and `user_id = NULL`.
- On sign-in, the layout calls `identify(user)`, which sets the in-memory user id
  and emits `identity_stitched`. From then on every event's `user_id` is stamped
  server-side from the token.
- Because the `anonymous_id` is unchanged, the visitor's whole journey (anonymous
  intro answers → auth → post-signup activity) is one thread.

Build the anon→user map:

```sql
-- Every post-login row carries both ids; take the mapping.
create or replace view analytics_identity as
select distinct anonymous_id, user_id
from analytics_events
where user_id is not null;
```

Attribute anonymous events to the user by joining on `anonymous_id`.

## Inspecting events locally

No network needed:

- **Console:** every event logs `[analytics] <event> {props}` in dev.
- **`window.dataLayer`:** the full enriched payloads (run `dataLayer` in the console).
- **Ring buffer:** `JSON.parse(sessionStorage['cc-analytics-debug'])` — last 100
  enriched events for the tab.

To watch the DB path, run with `PUBLIC_ANALYTICS_FORCE_SEND=1` and query
`analytics_events where environment = 'development'`.

## Verifying the funnel in production

All queries below assume `environment = 'production'`.

**Cold-open funnel (per anonymous visitor):**

```sql
with f as (
  select anonymous_id,
    bool_or(event = 'home_viewed')            as viewed,
    bool_or(event = 'first_answer_submitted') as answered,
    bool_or(event = 'intro_test_completed')   as completed,
    bool_or(event = 'signup_prompt_shown')    as prompt_shown,
    bool_or(event = 'signup_prompt_clicked')  as prompt_clicked,
    bool_or(event = 'authentication_completed') as authed
  from analytics_events
  where environment = 'production'
    and created_at > now() - interval '14 days'
  group by anonymous_id
)
select
  count(*)                                   as visitors,
  count(*) filter (where answered)           as started_test,
  count(*) filter (where completed)          as completed_test,
  count(*) filter (where prompt_clicked)     as clicked_signup,
  count(*) filter (where authed)             as authenticated
from f;
```

**D1 / D7 retention (by anonymous visitor's first-seen day):**

```sql
with first_seen as (
  select anonymous_id, min(created_at::date) as day0
  from analytics_events
  where environment = 'production'
  group by anonymous_id
),
activity as (
  select distinct anonymous_id, created_at::date as day
  from analytics_events
  where environment = 'production'
)
select
  fs.day0,
  count(distinct fs.anonymous_id)                                                   as cohort,
  count(distinct a1.anonymous_id) filter (where a1.day = fs.day0 + 1)               as d1,
  count(distinct a7.anonymous_id) filter (where a7.day = fs.day0 + 7)               as d7
from first_seen fs
left join activity a1 on a1.anonymous_id = fs.anonymous_id
left join activity a7 on a7.anonymous_id = fs.anonymous_id
group by fs.day0
order by fs.day0 desc;
```

## Event reference

| Event | Where | Notes |
|---|---|---|
| `home_viewed` | `+page.svelte` onMount | one per homepage load |
| `first_answer_submitted` | `+page.svelte` `onAnswer` | fires on the visitor's 1st intro answer only |
| `intro_answer` | `+page.svelte` `onAnswer` | per position: `index, source_id, category, class, guessed, correct, response_ms` |
| `intro_test_completed` | `+page.svelte` `next()` | `score, total, by_category[]` |
| `intro_result_viewed` | `+page.svelte` `next()` | result screen shown |
| `signup_prompt_shown` | `+page.svelte` `next()` | result screen always shows the prompt |
| `signup_prompt_clicked` | `+page.svelte` `onSaveResults` | user chose "Create a free account" |
| `another_session_started` | `+page.svelte` `keepTraining` | "keep training" → `/safe-or-blunder` |
| `authentication_completed` | `+layout.svelte` | null→user transition; `provider, is_likely_new_account (heuristic), created_at, last_sign_in_at` |
| `identity_stitched` | `analytics.identify` | links `anonymous_id` ↔ `user_id` |

## Limitations that affect measurement

- **New-account vs returning-login is a heuristic.** `authentication_completed`
  carries `is_likely_new_account` (account created < 60s ago), but Supabase's
  client `onAuthStateChange` fires `SIGNED_IN` for both cases, so it is not
  authoritative. For reliable `account_created`, add a **Supabase Database
  Webhook on `INSERT INTO auth.users`** (or an Auth Hook) that posts to
  `/api/analytics`; then emit `account_created` from there. Until then, treat the
  new-vs-returning split as approximate.
- **Dev-by-default sends nothing**, so a feature only tested locally shows no
  production data — verify in prod (or with `PUBLIC_ANALYTICS_FORCE_SEND=1`).
- **Ad-blockers / no-JS / privacy modes** drop a fraction of `home_viewed`
  events, so raw visitor counts under-count; funnel *ratios* remain sound.
- **`anonymous_id` is per-browser**, so the same human on phone + laptop counts as
  two visitors until they log in (then `identity_stitched` unifies by `user_id`).
  D1/D7 by `anonymous_id` therefore slightly understates true retention.
- **Failed sends are dropped** (no retry) to avoid duplicates, so counts are a
  slight lower bound under flaky networks.
- **Session is per-tab** (`sessionStorage`) with a 30-min inactivity rollover;
  cross-tab activity in the same visit yields multiple `session_id`s (use
  `anonymous_id` for retention, `session_id` only for within-visit grouping).

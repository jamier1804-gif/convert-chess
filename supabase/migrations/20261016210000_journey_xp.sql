-- Endgame Journey: XP and training days. One row per reward or active day,
-- keyed so the same reward can never be paid twice (a refresh, a retried
-- request or a repeated lesson all hit the same key). Written only by
-- server endpoints with the service role.
create table if not exists public.xp_events (
  user_id uuid not null references auth.users(id) on delete cascade,
  -- e.g. 'lesson:rook-endgames.rook-lucena-1', 'exam_pass:1600',
  -- 'workout:2026-10-16', 'day:2026-10-16' (an active day, 0 XP)
  event_key text not null check (char_length(event_key) between 3 and 160),
  kind text not null check (kind in ('lesson', 'challenge', 'exam_pass', 'workout', 'day')),
  amount integer not null default 0 check (amount between 0 and 1000),
  -- The player's own calendar date for the activity. Null for rewards
  -- backfilled from older progress, which never count towards a streak.
  local_date date,
  created_at timestamptz not null default now(),
  primary key (user_id, event_key)
);

create index if not exists xp_events_user_day_idx
  on public.xp_events (user_id, local_date desc) where kind = 'day';

alter table public.xp_events enable row level security;
revoke all on table public.xp_events from anon, authenticated;

-- Endgame Journey: the learner's starting point, and graded sessions that
-- aren't exams. Additive only; existing rows keep their meaning.

-- ── Journey profile ─────────────────────────────────────────────────────
-- The rating a player tells us (a hint for where to start, never a level
-- or an achievement) and the chapter they're working on. Written only by
-- server endpoints (browser writes to profiles are revoked).
alter table public.profiles
  add column if not exists rating_value smallint,
  add column if not exists rating_source text,
  add column if not exists rating_type text,
  add column if not exists journey_start_level smallint,
  add column if not exists journey_focus_level smallint,
  -- { "levels": [{ "level": 1400, "passed": 2, "total": 3 }, ...], "recommended": 1600, "at": "<iso>" }
  add column if not exists placement jsonb,
  add column if not exists journey_onboarded_at timestamptz;

alter table public.profiles drop constraint if exists profiles_rating_value_check;
alter table public.profiles add constraint profiles_rating_value_check
  check (rating_value is null or rating_value between 100 and 3500);
alter table public.profiles drop constraint if exists profiles_rating_source_check;
alter table public.profiles add constraint profiles_rating_source_check
  check (rating_source is null or rating_source in ('chesscom', 'lichess', 'fide', 'unknown'));
alter table public.profiles drop constraint if exists profiles_rating_type_check;
alter table public.profiles add constraint profiles_rating_type_check
  check (rating_type is null or rating_type in ('rapid', 'blitz', 'classical', 'bullet', 'unknown'));
alter table public.profiles drop constraint if exists profiles_journey_levels_check;
alter table public.profiles add constraint profiles_journey_levels_check check (
  (journey_start_level is null or journey_start_level in (1000, 1200, 1400, 1600, 1800, 2000))
  and (journey_focus_level is null or journey_focus_level in (1000, 1200, 1400, 1600, 1800, 2000))
);
alter table public.profiles drop constraint if exists profiles_placement_check;
alter table public.profiles add constraint profiles_placement_check
  check (placement is null or jsonb_typeof(placement) = 'object');

-- ── Graded sessions ─────────────────────────────────────────────────────
-- level_exams already holds server-graded runs of validated positions. A
-- placement check and the daily workout use the same machinery, told apart
-- by kind. Only 'exam' rows count towards level_progress, exam history and
-- the daily exam allowance; every kind's graded positions are skill evidence.
alter table public.level_exams
  add column if not exists kind text not null default 'exam';
alter table public.level_exams drop constraint if exists level_exams_kind_check;
alter table public.level_exams add constraint level_exams_kind_check
  check (kind in ('exam', 'placement', 'workout'));

create index if not exists level_exams_user_kind_idx
  on public.level_exams (user_id, kind, started_at desc) where user_id is not null;

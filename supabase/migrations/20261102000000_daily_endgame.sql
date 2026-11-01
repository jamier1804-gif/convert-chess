-- The Daily Endgame: one winning position a day, one attempt against Maia,
-- ranked against everyone who played that day. Each attempt is a one-position
-- session of its own kind, so it uses the existing server-graded board but
-- never counts as mastery or Elo evidence.

alter table public.level_exams drop constraint if exists level_exams_kind_check;
alter table public.level_exams add constraint level_exams_kind_check
  check (kind in ('exam', 'placement', 'workout', 'skill', 'rating', 'correction', 'daily'));

-- One day's attempts are read by kind and start time (the result's ranking).
create index if not exists level_exams_daily_day_idx
  on public.level_exams (started_at)
  where kind = 'daily';

-- Endgame levels: practice_positions becomes the pool for every level theme,
-- not just Lucena. Existing Lucena rows (and their human approvals) are kept
-- and backfilled. Still server-only: browsers never read this table.

alter table public.practice_positions
  add column if not exists theme text,
  add column if not exists level smallint,
  -- The side the learner plays (side_to_move is just whose turn it is in fen).
  add column if not exists side_to_play text,
  -- What the learner is trying to achieve from this position.
  add column if not exists expected_result text,
  add column if not exists reviewed_at timestamptz;

-- Lucena rows have exactly one pawn, owned by the side trying to win.
update public.practice_positions
set
  theme = coalesce(theme, 'lucena'),
  level = coalesce(level, 5),
  expected_result = coalesce(expected_result, 'win'),
  side_to_play = coalesce(
    side_to_play,
    case when split_part(fen, ' ', 1) ~ 'p' then 'black' else 'white' end
  )
where lesson_slug = 'rook-lucena-1';

alter table public.practice_positions
  alter column theme set not null,
  alter column level set not null,
  alter column side_to_play set not null,
  alter column expected_result set not null;

alter table public.practice_positions drop constraint if exists practice_positions_theme_check;
alter table public.practice_positions add constraint practice_positions_theme_check
  check (theme ~ '^[a-z][a-z0-9-]{1,40}$');
alter table public.practice_positions drop constraint if exists practice_positions_level_check;
alter table public.practice_positions add constraint practice_positions_level_check
  check (level between 1 and 8);
alter table public.practice_positions drop constraint if exists practice_positions_side_to_play_check;
alter table public.practice_positions add constraint practice_positions_side_to_play_check
  check (side_to_play in ('white', 'black'));
alter table public.practice_positions drop constraint if exists practice_positions_expected_result_check;
alter table public.practice_positions add constraint practice_positions_expected_result_check
  check (expected_result in ('win', 'draw'));

-- Serving reads approved rows by level and theme.
create index if not exists practice_positions_level_theme_approved_idx
  on public.practice_positions (level, theme) where approved;

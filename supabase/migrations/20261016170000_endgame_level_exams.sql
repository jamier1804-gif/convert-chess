-- Endgame level ladder: exam positions, exam attempts and per-user level
-- progress. Everything here is written only by server endpoints using the
-- service role; browsers may read their own level_progress.

-- ── Exam positions ─────────────────────────────────────────────────────
-- practice_positions (Lucena practise) becomes the pool for every exam
-- theme. Existing rows and their human approvals are kept.
alter table public.practice_positions
  add column if not exists theme text,
  add column if not exists level smallint,
  -- The side the learner plays (side_to_move is only whose turn it is).
  add column if not exists side_to_play text,
  add column if not exists expected_result text,
  -- Set when a reviewer approves or rejects; null = not reviewed yet.
  add column if not exists reviewed_at timestamptz;

-- Lucena rows have exactly one pawn, owned by the side trying to win.
update public.practice_positions
set
  theme = coalesce(theme, 'lucena'),
  level = coalesce(level, 1600),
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
  check (level in (1000, 1200, 1400, 1600, 1800, 2000));
alter table public.practice_positions drop constraint if exists practice_positions_side_to_play_check;
alter table public.practice_positions add constraint practice_positions_side_to_play_check
  check (side_to_play in ('white', 'black'));
alter table public.practice_positions drop constraint if exists practice_positions_expected_result_check;
alter table public.practice_positions add constraint practice_positions_expected_result_check
  check (expected_result in ('win', 'draw'));

create index if not exists practice_positions_level_theme_approved_idx
  on public.practice_positions (level, theme) where approved;

-- ── Exam attempts ──────────────────────────────────────────────────────
-- One row per exam taken. Guests are identified by a hashed random token in
-- an httpOnly cookie, and their exams are claimed on sign-up.
create table if not exists public.level_exams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  guest_token_hash text,
  level smallint not null check (level in (1000, 1200, 1400, 1600, 1800, 2000)),
  -- [{ "id": "<practice_positions.id>", "skillId": "lucena" }, ...]
  positions jsonb not null check (jsonb_typeof(positions) = 'array'),
  -- { "<index>": { "passed": bool, "reason": text, "userMoves": int, ... } }
  results jsonb not null default '{}'::jsonb check (jsonb_typeof(results) = 'object'),
  score smallint check (score is null or score between 0 and 10),
  passed boolean,
  perfect boolean,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  check (user_id is not null or guest_token_hash is not null)
);

create index if not exists level_exams_user_level_idx
  on public.level_exams (user_id, level, started_at desc) where user_id is not null;
create index if not exists level_exams_guest_idx
  on public.level_exams (guest_token_hash) where guest_token_hash is not null;

alter table public.level_exams enable row level security;
revoke all on table public.level_exams from anon, authenticated;

-- ── Level progress ─────────────────────────────────────────────────────
create table if not exists public.level_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  level smallint not null check (level in (1000, 1200, 1400, 1600, 1800, 2000)),
  exam_best smallint not null default 0 check (exam_best between 0 and 10),
  exam_passed boolean not null default false,
  perfect boolean not null default false,
  attempts integer not null default 0,
  first_passed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, level)
);

alter table public.level_progress enable row level security;
revoke all on table public.level_progress from anon, authenticated;
grant select on table public.level_progress to authenticated;

drop policy if exists "Users can read their own level progress" on public.level_progress;
create policy "Users can read their own level progress"
  on public.level_progress for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- ── Data fix: trivial Lucena positions ─────────────────────────────────
-- In these approved rows (all learner-to-move) the defender's rook stands
-- on an open line with the learner's rook, so move 1 just captures it.
-- They would be dealt into the 1600 exam as free points. Marked rejected
-- (approved = false, reviewed_at set) so the review page shows why.
update public.practice_positions
set approved = false, reviewed_at = now()
where id in (
  'lucena-001', 'lucena-002', 'lucena-003', 'lucena-005', 'lucena-006', 'lucena-010',
  'lucena-011', 'lucena-015', 'lucena-017', 'lucena-019', 'lucena-020'
);

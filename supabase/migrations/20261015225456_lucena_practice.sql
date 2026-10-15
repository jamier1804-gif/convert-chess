-- Lucena free-play practice. Positions remain unpublished until a human
-- reviewer flips approved=true. Gameplay uses server routes, while attempts
-- also have owner-only Data API policies for defence in depth.

create table if not exists public.practice_positions (
  id text primary key,
  lesson_slug text not null,
  fen text not null,
  side_to_move text not null check (side_to_move in ('white', 'black')),
  approved boolean not null default false,
  created_at timestamptz not null default now(),
  unique (lesson_slug, fen)
);

create index if not exists practice_positions_approved_lesson_idx
  on public.practice_positions (lesson_slug, approved);

alter table public.practice_positions enable row level security;
revoke all on table public.practice_positions from anon, authenticated;

create table if not exists public.practice_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  position_id text not null references public.practice_positions(id) on delete cascade,
  success boolean not null,
  failed_at_ply smallint check (failed_at_ply is null or failed_at_ply between 1 and 80),
  created_at timestamptz not null default now(),
  check (success = false or failed_at_ply is null)
);

create index if not exists practice_attempts_user_position_created_idx
  on public.practice_attempts (user_id, position_id, created_at desc);

alter table public.practice_attempts enable row level security;
revoke all on table public.practice_attempts from anon, authenticated;
grant select, insert on table public.practice_attempts to authenticated;

create policy "Users can read their own practice attempts"
  on public.practice_attempts for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can create their own practice attempts"
  on public.practice_attempts for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

-- Persistent cross-instance cache for the public Lichess tablebase. It is
-- deliberately server-only: the response payload is implementation data,
-- not part of the browser API.
create table if not exists public.practice_tablebase_cache (
  fen text primary key,
  response jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.practice_tablebase_cache enable row level security;
revoke all on table public.practice_tablebase_cache from anon, authenticated;

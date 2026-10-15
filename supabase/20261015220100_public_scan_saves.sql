-- A signed-in account can bookmark a public, anonymous chess report.
-- Personal replay entitlement stays in the existing my-games tables.
create table if not exists public.public_scan_saves (
  user_id uuid not null references auth.users(id) on delete cascade,
  report_id uuid not null references public.public_scan_reports(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, report_id)
);

create index if not exists public_scan_saves_recent_by_user
  on public.public_scan_saves (user_id, created_at desc);

alter table public.public_scan_saves enable row level security;
revoke all on public.public_scan_saves from anon, authenticated;

create table if not exists public.public_scan_reports (
  id uuid primary key,
  cache_key text not null,
  platform text not null check (platform in ('lichess', 'chesscom')),
  username text not null,
  report jsonb not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create index if not exists public_scan_reports_cache_lookup
  on public.public_scan_reports (cache_key, created_at desc);
create index if not exists public_scan_reports_expiry
  on public.public_scan_reports (expires_at);

alter table public.public_scan_reports enable row level security;
revoke all on table public.public_scan_reports from anon, authenticated;

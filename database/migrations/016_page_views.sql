-- 016_page_views.sql
-- First-party site view counter for the founder Analytics Dashboard
-- (/founder/analytics). Every route change on the public site sends one
-- small beacon to /api/pv, which stores the page path, locale and the
-- referring site's host name. No IP address, cookie, user id or
-- user-agent string is stored, so this is not personal data.
--
-- RUN THIS IN THE SUPABASE SQL EDITOR BEFORE MERGING the branch that
-- adds it. Until it runs, the site still works normally: the beacon
-- insert fails silently and the dashboard shows "--" for site views.
--
-- Idempotent: safe to run twice.

create table if not exists page_views (
  id bigserial primary key,
  path text not null check (char_length(path) between 1 and 300),
  locale text,
  referrer_host text,
  created_at timestamptz not null default now()
);

create index if not exists page_views_created_at_idx on page_views (created_at desc);

-- Locked down: only the service role (server code) can read or write.
alter table page_views enable row level security;
revoke all on page_views from anon, authenticated;

-- Aggregates for the dashboard, computed in the database so the page
-- never has to download raw rows.
create or replace function page_view_top_paths(since timestamptz, max_rows int default 15)
returns table (path text, views bigint)
language sql stable security definer set search_path = public as $$
  select path, count(*)::bigint as views
  from page_views
  where created_at >= since
  group by path
  order by views desc, path
  limit max_rows;
$$;

create or replace function page_view_top_referrers(since timestamptz, max_rows int default 10)
returns table (referrer_host text, views bigint)
language sql stable security definer set search_path = public as $$
  select coalesce(referrer_host, 'direct') as referrer_host, count(*)::bigint as views
  from page_views
  where created_at >= since
  group by 1
  order by views desc, 1
  limit max_rows;
$$;

create or replace function page_view_daily(since timestamptz)
returns table (day date, views bigint)
language sql stable security definer set search_path = public as $$
  select (created_at at time zone 'Asia/Riyadh')::date as day, count(*)::bigint as views
  from page_views
  where created_at >= since
  group by 1
  order by 1;
$$;

revoke all on function page_view_top_paths(timestamptz, int) from public, anon, authenticated;
revoke all on function page_view_top_referrers(timestamptz, int) from public, anon, authenticated;
revoke all on function page_view_daily(timestamptz) from public, anon, authenticated;
grant execute on function page_view_top_paths(timestamptz, int) to service_role;
grant execute on function page_view_top_referrers(timestamptz, int) to service_role;
grant execute on function page_view_daily(timestamptz) to service_role;

-- =============================================================
-- 034_social_posts.sql
--
-- Social posts for the public Media & Press page. The founder adds a
-- LinkedIn or Instagram post (link, one photo, a short caption in
-- English and Arabic) from the Founder dashboard; the public page
-- shows active rows as designed cards. Same RLS split as books:
-- public readers see active rows only, the founder's own session
-- (is_platform_admin(), migration 007) has full read/write.
--
-- Photos are stored in the existing public "media" bucket (migration
-- 030) under the "social" folder, so no storage changes are needed.
-- =============================================================

create table if not exists social_posts (
  id uuid primary key default gen_random_uuid(),
  platform text not null check (platform in ('linkedin', 'instagram')),
  post_url text not null,
  image_url text,
  caption_en text not null default '',
  caption_ar text not null default '',
  posted_on date not null default current_date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint social_posts_has_caption check (length(caption_en) > 0 or length(caption_ar) > 0)
);

create index if not exists social_posts_posted_on_idx on social_posts (posted_on desc);
create index if not exists social_posts_is_active_idx on social_posts (is_active);

alter table social_posts enable row level security;
alter table social_posts force row level security;

drop policy if exists social_posts_public_read on social_posts;
create policy social_posts_public_read on social_posts for select
  using (is_active = true);

drop policy if exists social_posts_admin_all on social_posts;
create policy social_posts_admin_all on social_posts for all
  using (is_platform_admin()) with check (is_platform_admin());

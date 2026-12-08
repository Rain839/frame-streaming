-- FRAME announcement and automatic site-update review migration
-- Run once in Supabase Dashboard > SQL Editor.
begin;

-- Clear every announcement currently stored, as requested.
delete from public.announcements;

alter table public.announcements
  add column if not exists category text not null default 'minor',
  add column if not exists status text not null default 'published',
  add column if not exists source_commit text,
  add column if not exists published_at timestamptz not null default now();

alter table public.announcements
  drop constraint if exists announcements_category_check;
alter table public.announcements
  add constraint announcements_category_check
  check (category in ('minor', 'major'));

alter table public.announcements
  drop constraint if exists announcements_status_check;
alter table public.announcements
  add constraint announcements_status_check
  check (status in ('draft', 'published'));

create unique index if not exists announcements_source_commit_unique
  on public.announcements (source_commit)
  where source_commit is not null;

-- Private queue of detected website changes. Only FRAME admins can read or manage it.
create table if not exists public.site_update_reviews (
  source_sha text primary key,
  title text not null,
  body text not null,
  category text not null default 'minor' check (category in ('minor', 'major')),
  status text not null default 'pending' check (status in ('pending', 'published', 'dismissed')),
  commit_url text,
  files text[] not null default '{}'::text[],
  commits jsonb not null default '[]'::jsonb,
  committed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  announcement_id uuid references public.announcements(id) on delete set null
);

create index if not exists site_update_reviews_status_date_idx
  on public.site_update_reviews (status, committed_at desc);

alter table public.announcements enable row level security;
alter table public.site_update_reviews enable row level security;

drop policy if exists "Announcements are readable" on public.announcements;
drop policy if exists "Published announcements and admins can read" on public.announcements;
create policy "Published announcements and admins can read"
  on public.announcements for select
  using (status = 'published' or (select public.is_frame_admin()));

drop policy if exists "Admins create announcements" on public.announcements;
create policy "Admins create announcements"
  on public.announcements for insert to authenticated
  with check ((select public.is_frame_admin()));

drop policy if exists "Admins update announcements" on public.announcements;
create policy "Admins update announcements"
  on public.announcements for update to authenticated
  using ((select public.is_frame_admin()))
  with check ((select public.is_frame_admin()));

drop policy if exists "Admins delete announcements" on public.announcements;
create policy "Admins delete announcements"
  on public.announcements for delete to authenticated
  using ((select public.is_frame_admin()));

drop policy if exists "Admins manage site update reviews" on public.site_update_reviews;
create policy "Admins manage site update reviews"
  on public.site_update_reviews for all to authenticated
  using ((select public.is_frame_admin()))
  with check ((select public.is_frame_admin()));

revoke all on public.announcements, public.site_update_reviews from anon, authenticated;
grant select on public.announcements to anon, authenticated;
grant insert, update, delete on public.announcements to authenticated;
grant select, insert, update, delete on public.site_update_reviews to authenticated;

commit;

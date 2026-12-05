-- FRAME initial Supabase schema
-- Run this entire file in Supabase Dashboard > SQL Editor.
-- This creates tables and policies; it does not create your first admin automatically.
-- Admin access is assigned manually in the SQL Editor after you register your account.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'FRAME User' check (char_length(display_name) between 1 and 32),
  bio text not null default '' check (char_length(bio) <= 280),
  avatar_path text,
  banner_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin'))
);

create or replace function public.is_frame_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = (select auth.uid()) and role = 'admin'
  );
$$;
revoke all on function public.is_frame_admin() from public;
grant execute on function public.is_frame_admin() to authenticated;

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  content text not null check (char_length(content) between 1 and 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.replies (
  id uuid primary key default gen_random_uuid(),
  comment_id uuid not null references public.comments(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  content text not null check (char_length(content) between 1 and 2000),
  created_at timestamptz not null default now()
);

create table if not exists public.likes (
  user_id uuid not null references auth.users(id) on delete cascade,
  comment_id uuid not null references public.comments(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, comment_id)
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  comment_id uuid references public.comments(id) on delete cascade,
  reason text not null check (char_length(reason) between 3 and 500),
  status text not null default 'open' check (status in ('open','reviewed','dismissed')),
  created_at timestamptz not null default now()
);

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 120),
  body text not null check (char_length(body) between 1 and 3000),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_frame_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(nullif(left(trim(new.raw_user_meta_data ->> 'display_name'), 32), ''), 'FRAME User')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_frame on auth.users;
create trigger on_auth_user_created_frame
after insert on auth.users
for each row execute procedure public.handle_new_frame_user();

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.comments enable row level security;
alter table public.replies enable row level security;
alter table public.likes enable row level security;
alter table public.reports enable row level security;
alter table public.announcements enable row level security;

-- Profiles: public display, private ownership for edits.
drop policy if exists "Profiles are publicly readable" on public.profiles;
create policy "Profiles are publicly readable" on public.profiles for select using (true);
drop policy if exists "Users create own profile" on public.profiles;
create policy "Users create own profile" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
drop policy if exists "Users update own profile or admin" on public.profiles;
create policy "Users update own profile or admin" on public.profiles for update to authenticated using (id = (select auth.uid()) or (select public.is_frame_admin())) with check (id = (select auth.uid()) or (select public.is_frame_admin()));
drop policy if exists "Admins delete profiles" on public.profiles;
create policy "Admins delete profiles" on public.profiles for delete to authenticated using ((select public.is_frame_admin()));

-- Roles: users can only read their own role; no client-side writes are permitted.
drop policy if exists "Users read own role" on public.user_roles;
create policy "Users read own role" on public.user_roles for select to authenticated using (user_id = (select auth.uid()) or (select public.is_frame_admin()));

-- Comments and replies.
drop policy if exists "Comments are readable" on public.comments;
create policy "Comments are readable" on public.comments for select using (true);
drop policy if exists "Signed-in users create comments" on public.comments;
create policy "Signed-in users create comments" on public.comments for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "Authors edit own comments" on public.comments;
create policy "Authors edit own comments" on public.comments for update to authenticated using (user_id = (select auth.uid()) or (select public.is_frame_admin())) with check (user_id = (select auth.uid()) or (select public.is_frame_admin()));
drop policy if exists "Authors or admins delete comments" on public.comments;
create policy "Authors or admins delete comments" on public.comments for delete to authenticated using (user_id = (select auth.uid()) or (select public.is_frame_admin()));

drop policy if exists "Replies are readable" on public.replies;
create policy "Replies are readable" on public.replies for select using (true);
drop policy if exists "Signed-in users create replies" on public.replies;
create policy "Signed-in users create replies" on public.replies for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "Authors or admins delete replies" on public.replies;
create policy "Authors or admins delete replies" on public.replies for delete to authenticated using (user_id = (select auth.uid()) or (select public.is_frame_admin()));

-- Likes: users can add/remove only their own likes.
drop policy if exists "Likes are readable" on public.likes;
create policy "Likes are readable" on public.likes for select using (true);
drop policy if exists "Users add own likes" on public.likes;
create policy "Users add own likes" on public.likes for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "Users remove own likes" on public.likes;
create policy "Users remove own likes" on public.likes for delete to authenticated using (user_id = (select auth.uid()));

-- Reports: users submit; only admins review.
drop policy if exists "Users submit reports" on public.reports;
create policy "Users submit reports" on public.reports for insert to authenticated with check (reporter_id = (select auth.uid()));
drop policy if exists "Reporters read own reports and admins read all" on public.reports;
create policy "Reporters read own reports and admins read all" on public.reports for select to authenticated using (reporter_id = (select auth.uid()) or (select public.is_frame_admin()));
drop policy if exists "Admins manage reports" on public.reports;
create policy "Admins manage reports" on public.reports for update to authenticated using ((select public.is_frame_admin())) with check ((select public.is_frame_admin()));
drop policy if exists "Admins delete reports" on public.reports;
create policy "Admins delete reports" on public.reports for delete to authenticated using ((select public.is_frame_admin()));

-- Announcements: everyone reads; admins create/update/delete.
drop policy if exists "Announcements are readable" on public.announcements;
create policy "Announcements are readable" on public.announcements for select using (true);
drop policy if exists "Admins create announcements" on public.announcements;
create policy "Admins create announcements" on public.announcements for insert to authenticated with check ((select public.is_frame_admin()));
drop policy if exists "Admins update announcements" on public.announcements;
create policy "Admins update announcements" on public.announcements for update to authenticated using ((select public.is_frame_admin())) with check ((select public.is_frame_admin()));
drop policy if exists "Admins delete announcements" on public.announcements;
create policy "Admins delete announcements" on public.announcements for delete to authenticated using ((select public.is_frame_admin()));

-- Explicit least-privilege table grants for browser clients.
revoke all on public.profiles, public.user_roles, public.comments, public.replies, public.likes, public.reports, public.announcements from anon, authenticated;
grant select on public.profiles, public.comments, public.replies, public.likes, public.announcements to anon, authenticated;
grant insert, update, delete on public.profiles to authenticated;
grant select on public.user_roles to authenticated;
grant insert, update, delete on public.comments to authenticated;
grant insert, delete on public.replies to authenticated;
grant insert, delete on public.likes to authenticated;
grant select, insert, update, delete on public.reports to authenticated;
grant insert, update, delete on public.announcements to authenticated;

-- Publicly viewable profile images; writes are restricted to the owner's UUID folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 5242880, array['image/gif','image/png','image/jpeg','image/webp']),
  ('banners', 'banners', true, 10485760, array['image/gif','image/png','image/jpeg','image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view profile images" on storage.objects;
create policy "Public can view profile images" on storage.objects for select using (bucket_id in ('avatars','banners'));
drop policy if exists "Users upload own profile images" on storage.objects;
create policy "Users upload own profile images" on storage.objects for insert to authenticated
with check (bucket_id in ('avatars','banners') and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "Users update own profile images" on storage.objects;
create policy "Users update own profile images" on storage.objects for update to authenticated
using (bucket_id in ('avatars','banners') and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id in ('avatars','banners') and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "Users delete own profile images" on storage.objects;
create policy "Users delete own profile images" on storage.objects for delete to authenticated
using (bucket_id in ('avatars','banners') and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_frame_admin())));

-- Keep this table list limited to the app's required Data API surface.

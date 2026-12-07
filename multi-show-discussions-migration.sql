-- FRAME multi-show episode discussion upgrade
-- Run once in Supabase Dashboard > SQL Editor.
-- Existing Sunshine Through the Rain comments are retained and assigned to its slug.
-- New shows get isolated discussion threads by show_slug + episode_id.
alter table public.comments
  add column if not exists show_slug text not null default 'sunshine-through-the-rain',
  add column if not exists is_deleted boolean not null default false;

alter table public.replies
  add column if not exists media_path text,
  add column if not exists media_type text,
  add column if not exists is_deleted boolean not null default false;

create index if not exists comments_show_episode_idx
  on public.comments(show_slug, episode_id, created_at desc);

-- Replace broad admin/author policies with author-only editing.
drop policy if exists "Authors edit own comments" on public.comments;
drop policy if exists "Authors or admins delete comments" on public.comments;
drop policy if exists "Authors or admins delete replies" on public.replies;

drop policy if exists "Authors update own comments" on public.comments;
create policy "Authors update own comments" on public.comments
for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists "Authors update own replies" on public.replies;
create policy "Authors update own replies" on public.replies
for update to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

-- Browser clients soft-delete only their own content, preserving other people's replies.
revoke update on public.comments, public.replies from authenticated;
grant update (content, media_path, media_type, is_deleted)
  on public.comments to authenticated;
grant update (content, media_path, media_type, is_deleted)
  on public.replies to authenticated;
revoke delete on public.comments, public.replies from authenticated;

-- Reply attachments use the existing public discussion-media bucket.
-- The existing bucket policies already restrict uploads/deletes to the owner's UUID folder.

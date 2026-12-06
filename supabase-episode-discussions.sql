-- FRAME discussion upgrade
-- Run once in Supabase Dashboard > SQL Editor.
-- Adds image/GIF attachments and reactions. Existing replies are kept.
alter table public.comments add column if not exists media_path text;
alter table public.comments add column if not exists media_type text;

create table if not exists public.comment_reactions (
  comment_id uuid not null references public.comments(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  reaction_type text not null check (reaction_type in ('like','dislike','emoji')),
  emoji text,
  created_at timestamptz not null default now(),
  primary key (comment_id,user_id),
  constraint comment_reaction_emoji_check check (
    (reaction_type = 'emoji' and emoji in ('❤️','😂','😍','😮','😢','👏'))
    or (reaction_type in ('like','dislike') and emoji is null)
  )
);

alter table public.comment_reactions enable row level security;
drop policy if exists "Reactions are publicly readable" on public.comment_reactions;
create policy "Reactions are publicly readable" on public.comment_reactions
for select using (true);
drop policy if exists "Users add own reactions" on public.comment_reactions;
create policy "Users add own reactions" on public.comment_reactions
for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "Users update own reactions" on public.comment_reactions;
create policy "Users update own reactions" on public.comment_reactions
for update to authenticated using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));
drop policy if exists "Users remove own reactions" on public.comment_reactions;
create policy "Users remove own reactions" on public.comment_reactions
for delete to authenticated using (user_id = (select auth.uid()));

revoke all on public.comment_reactions from anon, authenticated;
grant select on public.comment_reactions to anon, authenticated;
grant insert, update, delete on public.comment_reactions to authenticated;

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('discussion-media','discussion-media',true,10485760,array['image/gif','image/png','image/jpeg','image/webp'])
on conflict (id) do update set
  public=excluded.public,
  file_size_limit=excluded.file_size_limit,
  allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists "Public can view discussion media" on storage.objects;
create policy "Public can view discussion media" on storage.objects
for select using (bucket_id='discussion-media');

drop policy if exists "Users upload own discussion media" on storage.objects;
create policy "Users upload own discussion media" on storage.objects
for insert to authenticated
with check (bucket_id='discussion-media' and (storage.foldername(name))[1]=(select auth.uid())::text);

drop policy if exists "Users delete own discussion media" on storage.objects;
create policy "Users delete own discussion media" on storage.objects
for delete to authenticated
using (bucket_id='discussion-media' and (storage.foldername(name))[1]=(select auth.uid())::text);

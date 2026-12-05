-- FRAME: add episode-specific discussion support. Run once in Supabase SQL Editor.
-- Existing comments are assigned to Episode 1.
alter table public.comments add column if not exists episode_id integer not null default 1 check (episode_id between 1 and 24);
create index if not exists comments_episode_created_idx on public.comments (episode_id, created_at desc);

-- FRAME: Bunny Stream video sync
-- Run once in Supabase SQL Editor.
create table if not exists public.bunny_synced_videos (
  id uuid primary key default gen_random_uuid(),
  show_slug text not null,
  episode_number integer not null check (episode_number between 1 and 500),
  video_id text not null unique,
  library_id text not null,
  collection_id text not null,
  collection_name text not null,
  video_title text not null,
  encode_progress integer not null default 100,
  synced_at timestamptz not null default now(),
  unique (show_slug, episode_number)
);
alter table public.bunny_synced_videos enable row level security;
drop policy if exists "Public can read synced episode sources" on public.bunny_synced_videos;
create policy "Public can read synced episode sources"
  on public.bunny_synced_videos for select to anon, authenticated using (true);
revoke all on public.bunny_synced_videos from anon, authenticated;
grant select on public.bunny_synced_videos to anon, authenticated;
-- Writes are performed only by the server-side Edge Function using the Supabase secret key.

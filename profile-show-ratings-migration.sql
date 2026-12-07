-- FRAME profile show preferences and community show ratings
-- Run once in Supabase Dashboard > SQL Editor.
-- Safe to run again: columns, table, policies, and index are guarded/idempotent.

alter table public.profiles
  add column if not exists top_shows text[] not null default '{}'::text[],
  add column if not exists liked_shows text[] not null default '{}'::text[],
  add column if not exists disliked_shows text[] not null default '{}'::text[];

create or replace function public.frame_valid_show_slug_array(p_values text[], p_max integer)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select
    coalesce(cardinality(p_values), 0) <= p_max
    and coalesce(p_values, array[]::text[]) <@ array[
      'sunshine-through-the-rain',
      '100-days-of-deception',
      'tigers-sniff-the-rose',
      'pursuit-of-jade',
      'shine-on-me',
      'if-wishes-could-kill'
    ]::text[]
    and (
      select count(*) = count(distinct value)
      from unnest(coalesce(p_values, array[]::text[])) as values_list(value)
    );
$$;

revoke all on function public.frame_valid_show_slug_array(text[], integer) from public;
grant execute on function public.frame_valid_show_slug_array(text[], integer) to authenticated;

alter table public.profiles
  drop constraint if exists profiles_show_preferences_valid;

alter table public.profiles
  add constraint profiles_show_preferences_valid
  check (
    public.frame_valid_show_slug_array(top_shows, 3)
    and public.frame_valid_show_slug_array(liked_shows, 6)
    and public.frame_valid_show_slug_array(disliked_shows, 6)
    and not (liked_shows && disliked_shows)
    and not (top_shows && disliked_shows)
  );

create table if not exists public.show_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  show_slug text not null check (show_slug in (
    'sunshine-through-the-rain',
    '100-days-of-deception',
    'tigers-sniff-the-rose',
    'pursuit-of-jade',
    'shine-on-me',
    'if-wishes-could-kill'
  )),
  story_rating smallint not null check (story_rating between 1 and 10),
  acting_rating smallint not null check (acting_rating between 1 and 10),
  music_rating smallint not null check (music_rating between 1 and 10),
  production_rating smallint not null check (production_rating between 1 and 10),
  entertainment_rating smallint not null check (entertainment_rating between 1 and 10),
  review_text text not null default '' check (char_length(review_text) <= 600),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint show_reviews_one_per_user unique (user_id, show_slug)
);

create index if not exists show_reviews_by_show_created
  on public.show_reviews(show_slug, created_at desc);

alter table public.show_reviews enable row level security;

drop policy if exists "Show reviews are publicly readable" on public.show_reviews;
create policy "Show reviews are publicly readable"
  on public.show_reviews for select
  using (true);

drop policy if exists "Users create their own show reviews" on public.show_reviews;
create policy "Users create their own show reviews"
  on public.show_reviews for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "Users update their own show reviews" on public.show_reviews;
create policy "Users update their own show reviews"
  on public.show_reviews for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "Users delete their own show reviews" on public.show_reviews;
create policy "Users delete their own show reviews"
  on public.show_reviews for delete to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.show_reviews from anon, authenticated;
grant select on public.show_reviews to anon, authenticated;
grant insert, update, delete on public.show_reviews to authenticated;

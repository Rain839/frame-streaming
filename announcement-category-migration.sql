-- FRAME: allow manual posts to use the separate Announcement category.
-- Run once in Supabase Dashboard > SQL Editor.
begin;

alter table public.announcements
  drop constraint if exists announcements_category_check;

alter table public.announcements
  add constraint announcements_category_check
  check (category in ('announcement', 'minor', 'major'));

commit;

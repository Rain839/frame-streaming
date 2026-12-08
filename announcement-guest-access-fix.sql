-- FRAME: allow guests to read published announcements without invoking
-- the admin-only role-check function.
-- Run once in Supabase Dashboard > SQL Editor.

begin;

drop policy if exists "Published announcements and admins can read"
  on public.announcements;

drop policy if exists "Public can read published announcements"
  on public.announcements;

drop policy if exists "Admins can read all announcements"
  on public.announcements;

create policy "Public can read published announcements"
  on public.announcements
  for select
  to anon, authenticated
  using (status = 'published');

create policy "Admins can read all announcements"
  on public.announcements
  for select
  to authenticated
  using ((select public.is_frame_admin()));

grant select on public.announcements to anon, authenticated;

commit;

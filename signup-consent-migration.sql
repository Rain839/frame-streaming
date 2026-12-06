-- FRAME signup consent migration
-- Run once in Supabase Dashboard > SQL Editor.
-- This records the policy versions accepted at signup in a private table.
-- The database trigger records the timestamp server-side and rejects new
-- FRAME signups that do not include the current policy versions.

create table if not exists public.user_consents (
  user_id uuid primary key references auth.users(id) on delete cascade,
  terms_version text not null,
  privacy_version text not null,
  accepted_at timestamptz not null default now()
);

alter table public.user_consents enable row level security;

drop policy if exists "Users read own consent record or admin" on public.user_consents;
create policy "Users read own consent record or admin"
on public.user_consents for select to authenticated
using (user_id = (select auth.uid()) or (select public.is_frame_admin()));

revoke all on public.user_consents from anon, authenticated;
grant select on public.user_consents to authenticated;

create or replace function public.handle_new_frame_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  accepted_terms text := new.raw_user_meta_data ->> 'frame_terms_version';
  accepted_privacy text := new.raw_user_meta_data ->> 'frame_privacy_version';
begin
  if accepted_terms is distinct from '2026-12-06-v1'
     or accepted_privacy is distinct from '2026-12-06-v1' then
    raise exception 'Please accept the current FRAME Terms of Service and Privacy Policy before creating an account.';
  end if;

  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(nullif(left(trim(new.raw_user_meta_data ->> 'display_name'), 32), ''), 'FRAME User')
  )
  on conflict (id) do nothing;

  insert into public.user_consents (user_id, terms_version, privacy_version, accepted_at)
  values (new.id, accepted_terms, accepted_privacy, now())
  on conflict (user_id) do nothing;

  return new;
end;
$$;


-- FRAME: safely expose only whether a profile is an administrator.
-- This does NOT expose the user_roles table or any other account role data.
create or replace function public.frame_user_is_admin(target_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles as ur
    where ur.user_id = target_user_id
      and ur.role = 'admin'
  );
$$;

revoke all on function public.frame_user_is_admin(uuid) from public;
grant execute on function public.frame_user_is_admin(uuid) to anon, authenticated;

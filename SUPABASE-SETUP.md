# FRAME Supabase setup

## 1. Run the database setup

1. Open the Supabase project dashboard.
2. Open **SQL Editor** and create a new query.
3. Copy the full contents of `supabase-setup.sql` from this repository.
4. Run it once. If the editor reports an error, stop and share the exact error before retrying.

This creates the FRAME tables, Row Level Security policies, and public avatar/banner buckets. It does not create an administrator automatically.

## 2. Create your account

1. Open your published FRAME site and visit `profile.html`.
2. Create your account using an email address and a strong, unique password.
3. Complete email verification if it is enabled.
4. Sign in.

## 3. Give your account the admin role

Only after your own account exists, open **Supabase → SQL Editor** and run the following query after replacing the email with the exact email used for your FRAME account:

```sql
insert into public.user_roles (user_id, role)
select id, 'admin'
from auth.users
where lower(email) = lower('YOUR_ACCOUNT_EMAIL')
on conflict (user_id) do update set role = 'admin';
```

If the query inserts zero rows, check that you have signed up and used the correct email. Do not give admin access to other accounts unless you intend to.

Then sign out and sign back in to refresh your account session. The profile page should show the Admin dashboard link.

## 4. Current implementation notes

- The browser uses the Supabase **publishable** key. This key is intended to be visible in public frontend code; RLS and least-privilege grants protect data.
- Never add a Supabase **secret** key or legacy `service_role` key to this repository.
- Avatar files are limited to 5 MB; banners are limited to 10 MB. GIF, PNG, JPEG, and WebP are accepted. GIF files are uploaded without conversion so animation is preserved.
- Avatar and banner images are public because they are intended to appear on public profiles. Only the signed-in owner can upload or replace files in their own user-ID folder.
- The initial admin dashboard can review reports, delete comments, view profiles, and publish announcements. It does not yet implement account suspension/deletion or a full user-ban workflow.
- Test with two separate accounts before enabling public registration. Confirm that one user cannot update another user's profile or upload into another user's storage folder.
- Do not put sensitive personal information in public profile names or bios.

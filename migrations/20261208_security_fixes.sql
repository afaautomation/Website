-- Security fixes from the 2026-12-08 review. Run once in the Supabase SQL editor; safe to re-run.
--
-- 1. Staff access needs a confirmed, non-banned account email. Re-states the definition from
--    20261014_invite_only_admin.sql and supabase_schema.sql, whichever migrations ran before.
--    Check what is live:  select pg_get_functiondef('public.is_admin'::regproc);
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from auth.users u
    join public.staff_emails s on s.email = lower(u.email)
    where u.id = auth.uid() and u.email_confirmed_at is not null
      and (u.banned_until is null or u.banned_until <= now())
  );
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated, service_role;

-- 2. A listing's external apply link must be a web address (never javascript: or data:).
--    NOT VALID: existing rows are not checked, so this cannot fail on old data; new and edited rows are.
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'hr_jobs_apply_url_web' and conrelid = 'public.hr_jobs'::regclass) then
    alter table public.hr_jobs add constraint hr_jobs_apply_url_web
      check (apply_url is null or apply_url = '' or apply_url ~* '^https?://') not valid;
  end if;
end $$;

-- 3. Staff allowlist emails held by an account whose email is not confirmed. Expect no rows; review any
--    account listed in Authentication -> Users.
select u.id, u.email, u.created_at, u.phone
from auth.users u
join public.staff_emails s on s.email = lower(u.email)
where u.email_confirmed_at is null;

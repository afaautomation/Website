-- Candidate and employer accounts are separate.
-- Safe to re-run. Run in the Supabase SQL Editor AFTER the employer migrations (20261124_employer_portal.sql
-- and the later employer_* files) and BEFORE publishing the updated employer.html and supabase-config.js.
--
--   * Every account is exactly one kind: 'candidate' (students and job seekers, signed up on the main site)
--     or 'employer' (companies, signed up on /employer). The kind is set once, when the account is created,
--     and kept in public.account_kinds. Browsers can read their own kind but never write or change it.
--   * A candidate account cannot register a company, post jobs, see applicants or upload company files.
--   * An employer account cannot create or edit a candidate profile, apply for jobs or upload a resume.
--   * Someone who is both needs two accounts with two different email addresses.
--   * The rules sit in triggers on the tables themselves, so they also hold for every security-definer
--     function that writes those tables, and survive re-running older migrations.
begin;

-- 1. The kind of each account -------------------------------------------------------------------
create table if not exists public.account_kinds (
  user_id uuid primary key references auth.users(id) on delete cascade,
  kind text not null check (kind in ('candidate', 'employer')),
  created_at timestamptz not null default now()
);
alter table public.account_kinds enable row level security;
revoke all on public.account_kinds from public, anon, authenticated;
grant all on public.account_kinds to service_role;

-- An account without a row counts as a candidate, so employer access always needs an explicit employer row.
create or replace function public.account_kind(p_uid uuid)
returns text language sql stable security definer set search_path = public as $$
  select coalesce((select k.kind from public.account_kinds k where k.user_id = p_uid), 'candidate');
$$;
revoke all on function public.account_kind(uuid) from public, anon, authenticated;
grant execute on function public.account_kind(uuid) to service_role;

-- The signed-in account's own kind (null when signed out). Used by the pages and by the policies below.
create or replace function public.my_account_kind()
returns text language sql stable security definer set search_path = public as $$
  select case when auth.uid() is null then null else public.account_kind(auth.uid()) end;
$$;
revoke all on function public.my_account_kind() from public, anon;
grant execute on function public.my_account_kind() to authenticated;

-- 2. New accounts ------------------------------------------------------------------------------
-- Only a signup from the employer portal (employer.html sends account_type 'employer') makes an employer.
-- WhatsApp signups (phone-signup Edge Function), Google sign-in and staff invitations are candidates.
-- Changing user_metadata later does not change the kind: only this insert reads it.
create or replace function public.set_account_kind()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.account_kinds (user_id, kind)
  values (new.id, case when new.raw_user_meta_data->>'account_type' = 'employer' then 'employer' else 'candidate' end)
  on conflict (user_id) do nothing;
  return new;
end;
$$;
revoke all on function public.set_account_kind() from public, anon, authenticated;
drop trigger if exists on_auth_user_kind on auth.users;
create trigger on_auth_user_kind after insert on auth.users
for each row execute function public.set_account_kind();

-- 3. Existing accounts -------------------------------------------------------------------------
-- Employer: owns a company, or signed up on /employer (live since 25 Nov 2026) but has not registered yet:
-- an email signup with no phone, no name, no candidate profile, no application and not on the staff list.
-- Everyone else is a candidate. An account that has both a company and a candidate profile becomes an employer.
insert into public.account_kinds (user_id, kind)
select u.id,
  case when exists (select 1 from public.employer_companies c where c.owner_id = u.id)
         or (u.created_at >= timestamptz '2026-11-24 00:00:00+05:30'
             and coalesce(u.raw_app_meta_data->>'provider', 'email') = 'email'
             and coalesce(u.phone, '') = ''
             and coalesce(u.raw_user_meta_data->>'phone', '') = ''
             and coalesce(u.raw_user_meta_data->>'name', u.raw_user_meta_data->>'full_name', '') = ''
             and not exists (select 1 from public.candidate_profiles p where p.user_id = u.id)
             and not exists (select 1 from public.job_applications a where a.user_id = u.id)
             and not exists (select 1 from public.staff_emails s where s.email = lower(u.email)))
       then 'employer' else 'candidate' end
from auth.users u
on conflict (user_id) do nothing;

-- 4. Employer side: only employer accounts ------------------------------------------------------
create or replace function public.require_employer_account()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.account_kind(new.owner_id) <> 'employer' then
    raise exception 'This is a candidate (job seeker) account. Companies need a separate employer account: create one on the employer portal with your work email.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke all on function public.require_employer_account() from public, anon, authenticated;
drop trigger if exists employer_companies_employer_only on public.employer_companies;
create trigger employer_companies_employer_only before insert or update of owner_id on public.employer_companies
for each row execute function public.require_employer_account();

-- Every employer_* function starts here, so a candidate account gets a clear answer from all of them.
create or replace function public.employer_user()
returns uuid language plpgsql stable security definer set search_path = public as $$
declare v uuid := auth.uid();
begin
  if v is null then raise exception 'Please sign in first.' using errcode = '42501'; end if;
  if public.account_kind(v) <> 'employer' then
    raise exception 'This is a candidate (job seeker) account. Companies need a separate employer account: create one on the employer portal with your work email.'
      using errcode = '42501';
  end if;
  if not exists (select 1 from auth.users u where u.id = v and u.email_confirmed_at is not null and u.email is not null
                 and (u.banned_until is null or u.banned_until <= now())) then
    raise exception 'Please verify your email address first.' using errcode = '42501';
  end if;
  return v;
end;
$$;
revoke all on function public.employer_user() from public, anon, authenticated;

-- Registration documents and logos: employer accounts only (same limits as before).
create or replace function public.employer_doc_quota_ok(p_uid uuid)
returns boolean language sql stable security definer set search_path = public, storage as $$
  select public.account_kind(p_uid) = 'employer'
     and (select count(*) from storage.objects o
          where o.bucket_id = 'company-docs' and (storage.foldername(o.name))[1] = p_uid::text) < 5;
$$;
revoke all on function public.employer_doc_quota_ok(uuid) from public, anon;
grant execute on function public.employer_doc_quota_ok(uuid) to authenticated;

create or replace function public.company_logo_upload_ok(p_uid uuid)
returns boolean language sql stable security definer set search_path = public, storage as $$
  select public.account_kind(p_uid) = 'employer'
     and exists (select 1 from public.employer_companies c where c.owner_id = p_uid)
     and (select count(*) from storage.objects o
          where o.bucket_id = 'company-logos' and (storage.foldername(o.name))[1] = p_uid::text) < 10;
$$;
revoke all on function public.company_logo_upload_ok(uuid) from public, anon;
grant execute on function public.company_logo_upload_ok(uuid) to authenticated;

-- 5. Candidate side: only candidate accounts ----------------------------------------------------
create or replace function public.require_candidate_account()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.user_id is not null and public.account_kind(new.user_id) <> 'candidate' then
    raise exception 'This is an employer account. To look for jobs, create a separate candidate account on the main site with a different email.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke all on function public.require_candidate_account() from public, anon, authenticated;

drop trigger if exists candidate_profiles_candidate_only on public.candidate_profiles;
create trigger candidate_profiles_candidate_only before insert or update of user_id on public.candidate_profiles
for each row execute function public.require_candidate_account();

drop trigger if exists job_applications_candidate_only on public.job_applications;
create trigger job_applications_candidate_only before insert or update of user_id on public.job_applications
for each row execute function public.require_candidate_account();

-- Editing a profile is also refused to an employer account (an older account that had both keeps its row,
-- but only as a record).
drop policy if exists "Users create own candidate profile" on public.candidate_profiles;
create policy "Users create own candidate profile" on public.candidate_profiles
  for insert to authenticated with check (auth.uid() = user_id and public.my_account_kind() = 'candidate');
drop policy if exists "Users update own candidate profile" on public.candidate_profiles;
create policy "Users update own candidate profile" on public.candidate_profiles
  for update to authenticated
  using (auth.uid() = user_id and public.my_account_kind() = 'candidate')
  with check (auth.uid() = user_id and public.my_account_kind() = 'candidate');

drop policy if exists "Users upload own resumes" on storage.objects;
create policy "Users upload own resumes" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'resumes' and (storage.foldername(name))[1] = auth.uid()::text
              and public.my_account_kind() = 'candidate');

commit;

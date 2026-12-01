-- Company logos on listings.
-- Safe to re-run. Run in the Supabase SQL Editor after 20261124_employer_portal.sql and BEFORE publishing
-- the updated pages: jobs.html, internships.html, job-portal.html and job-details.html ask for the new
-- hr_jobs.company_logo column, and an older database refuses that request.
--
--   * Staff add a logo to any listing from the job form in admin.html.
--   * A company adds its own logo under Company details in employer.html (or while registering). It
--     shows on every one of its listings at once, and on the ones it posts later.
--   * Logos live in a public bucket, company-logos. The pages shrink every logo to a small square image
--     in the browser before uploading it. Only staff and registered companies can upload, a company only
--     into its own folder and only a few files at a time.
--   * A listing keeps the logo's path inside that bucket (hr_jobs.company_logo), never a web address,
--     so a logo cannot point to another site.
--   * Staff can take a company's logo down from the Employers section of admin.html.
begin;

-- 1. The bucket: public to read, small images only ---------------------------------------------------
insert into storage.buckets (id, name, public) values ('company-logos', 'company-logos', true)
on conflict (id) do update set public = true;
update storage.buckets set file_size_limit = 524288, allowed_mime_types = array['image/webp', 'image/png']
where id = 'company-logos';

-- 2. Where a logo is used --------------------------------------------------------------------------
alter table public.employer_companies add column if not exists logo_path text;
alter table public.employer_companies drop constraint if exists employer_companies_logo_check;
alter table public.employer_companies add constraint employer_companies_logo_check
  check (logo_path is null or logo_path ~ '^[0-9a-f-]{36}/[A-Za-z0-9_-]{1,80}\.(webp|png)$');

alter table public.hr_jobs add column if not exists company_logo text;
alter table public.hr_jobs drop constraint if exists hr_jobs_company_logo_check;
alter table public.hr_jobs add constraint hr_jobs_company_logo_check
  check (company_logo is null or company_logo ~ '^[A-Za-z0-9_-]{1,64}/[A-Za-z0-9_-]{1,80}\.(webp|png)$');
-- Visitors read it with the rest of a listing's card.
grant select (company_logo) on public.hr_jobs to anon, authenticated;

-- A company's new listing carries its current logo, whichever way it is posted.
create or replace function public.hr_jobs_company_logo()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.employer_id is not null then
    new.company_logo := (select c.logo_path from public.employer_companies c where c.id = new.employer_id);
  end if;
  return new;
end;
$$;
revoke all on function public.hr_jobs_company_logo() from public, anon, authenticated;
drop trigger if exists hr_jobs_company_logo on public.hr_jobs;
create trigger hr_jobs_company_logo before insert on public.hr_jobs
  for each row execute function public.hr_jobs_company_logo();

-- 3. Who may upload ---------------------------------------------------------------------------------
-- A registered company (any status, so it can add one while waiting for approval), at most 10 files.
create or replace function public.company_logo_upload_ok(p_uid uuid)
returns boolean language sql stable security definer set search_path = public, storage as $$
  select exists (select 1 from public.employer_companies c where c.owner_id = p_uid)
     and (select count(*) from storage.objects o
          where o.bucket_id = 'company-logos' and (storage.foldername(o.name))[1] = p_uid::text) < 10;
$$;
revoke all on function public.company_logo_upload_ok(uuid) from public, anon;
grant execute on function public.company_logo_upload_ok(uuid) to authenticated;

drop policy if exists "Companies upload own logo" on storage.objects;
create policy "Companies upload own logo" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'company-logos' and (storage.foldername(name))[1] = auth.uid()::text
              and public.company_logo_upload_ok(auth.uid()));
-- Reading the row is needed to delete it; the images themselves are public anyway.
drop policy if exists "Companies read own logos" on storage.objects;
create policy "Companies read own logos" on storage.objects
  for select to authenticated using (bucket_id = 'company-logos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "Companies delete own logos" on storage.objects;
create policy "Companies delete own logos" on storage.objects
  for delete to authenticated using (bucket_id = 'company-logos' and (storage.foldername(name))[1] = auth.uid()::text);

-- Staff upload listing logos into the staff/ folder and can remove any logo file.
drop policy if exists "Staff upload listing logos" on storage.objects;
create policy "Staff upload listing logos" on storage.objects
  for insert to authenticated with check (bucket_id = 'company-logos' and (storage.foldername(name))[1] = 'staff' and public.is_admin());
drop policy if exists "Staff read company logos" on storage.objects;
create policy "Staff read company logos" on storage.objects
  for select to authenticated using (bucket_id = 'company-logos' and public.is_admin());
drop policy if exists "Staff delete company logos" on storage.objects;
create policy "Staff delete company logos" on storage.objects
  for delete to authenticated using (bucket_id = 'company-logos' and public.is_admin());

-- 4. A company sets or removes its logo ---------------------------------------------------------------
-- p_path is a file the company has just uploaded into its own folder, or null to remove the logo.
-- Every listing of the company switches to it. Returns the previous logo so the page can delete that file.
create or replace function public.employer_set_logo(p_path text)
returns text language plpgsql security definer set search_path = public as $$
declare
  v uuid := public.employer_user();
  c public.employer_companies;
  v_path text := nullif(btrim(coalesce(p_path, '')), '');
begin
  select * into c from public.employer_companies where owner_id = v for update;
  if not found then raise exception 'Register your company first.' using errcode = 'P0001'; end if;
  if v_path is not null and (
       v_path !~ ('^' || v::text || '/[A-Za-z0-9_-]{1,80}\.(webp|png)$')
       or not exists (select 1 from storage.objects o where o.bucket_id = 'company-logos' and o.name = v_path)) then
    raise exception 'The logo did not upload. Please choose it again.' using errcode = 'P0001';
  end if;
  update public.employer_companies set logo_path = v_path, updated_at = now() where id = c.id;
  update public.hr_jobs set company_logo = v_path where employer_id = c.id;
  perform public.employer_log(c.id, case when v_path is null then 'logo_removed' else 'logo_updated' end);
  return case when c.logo_path is distinct from v_path then c.logo_path end;
end;
$$;
revoke all on function public.employer_set_logo(text) from public, anon;
grant execute on function public.employer_set_logo(text) to authenticated;

-- 5. Staff: see each company's logo, and take one down ---------------------------------------------------
create or replace function public.admin_employer_list(p_status text default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admin access required' using errcode = '42501'; end if;
  return coalesce((
    select jsonb_agg(to_jsonb(r) order by r.sort_key, r.created_at desc) from (
      select c.id, c.name, c.website, c.industry, c.company_size, c.city, c.about, c.contact_name, c.contact_email,
             c.contact_phone, c.registration_doc, c.logo_path, c.status, c.review_note, c.reviewed_at, c.created_at,
             case c.status when 'pending' then 0 when 'approved' then 1 when 'suspended' then 2 else 3 end as sort_key,
             (select count(*) from public.hr_jobs j where j.employer_id = c.id) as jobs,
             (select count(*) from public.job_applications a join public.hr_jobs j on j.id = a.job_id where j.employer_id = c.id) as applicants
      from public.employer_companies c
      where p_status is null or c.status = p_status) r), '[]'::jsonb);
end;
$$;
revoke all on function public.admin_employer_list(text) from public, anon;
grant execute on function public.admin_employer_list(text) to authenticated;

-- The company's listings lose the logo too; the company can upload a better one. Returns the removed file.
create or replace function public.admin_employer_remove_logo(p_id uuid)
returns text language plpgsql security definer set search_path = public as $$
declare v_old text;
begin
  if not public.is_admin() then raise exception 'Admin access required' using errcode = '42501'; end if;
  select logo_path into v_old from public.employer_companies where id = p_id for update;
  if not found then raise exception 'Company not found.' using errcode = 'P0001'; end if;
  update public.employer_companies set logo_path = null, updated_at = now() where id = p_id;
  update public.hr_jobs set company_logo = null where employer_id = p_id;
  perform public.employer_log(p_id, 'logo_removed_by_staff', jsonb_build_object('logo', v_old));
  return v_old;
end;
$$;
revoke all on function public.admin_employer_remove_logo(uuid) from public, anon;
grant execute on function public.admin_employer_remove_logo(uuid) to authenticated;

commit;
notify pgrst, 'reload schema';

-- Applicants list: separate jobs from internships (used by the Service Desk page, service.html).
-- Adds p_type ('job' | 'internship', null = both), an is_internship flag on every row, and job / internship counts.
-- Replaces admin_all_applicants; the HR console calls it the same way as before. Read-only, staff-only, safe to re-run.
-- Run in the Supabase SQL Editor.

drop function if exists public.admin_all_applicants(text, int, int, text, text[]);
create or replace function public.admin_all_applicants(
  p_query text default null, p_offset int default 0, p_limit int default 50,
  p_category text default null, p_challenge text[] default null, p_type text default null)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  q text := nullif(btrim(coalesce(p_query, '')), '');
  result jsonb;
begin
  if not public.is_admin() then raise exception 'Staff access required'; end if;
  if p_offset < 0 or p_limit < 1 or p_limit > 100 then raise exception 'Invalid applicant query'; end if;
  if p_category is not null and p_category not in ('tech', 'hr', 'sales') then raise exception 'Invalid applicant query'; end if;
  if p_type is not null and p_type not in ('job', 'internship') then raise exception 'Invalid applicant query'; end if;
  if p_challenge is not null and (cardinality(p_challenge) > 20 or exists (select 1 from unnest(p_challenge) c where char_length(c) > 40)) then raise exception 'Invalid applicant query'; end if;
  with base as (
    select a.id, a.job_id, a.name, a.email, a.whatsapp, a.job_role, a.created_at,
           j.title as job_title, j.company as job_company, j.job_type, j.category as job_category,
           (coalesce(j.job_type, '') ilike '%intern%' or coalesce(j.title, '') ilike '%intern%') as is_internship,
           cp.career_stage, coalesce(cp.challenge_codes, '{}') as challenge_codes, cp.challenge_other
    from public.job_applications a
    left join public.hr_jobs j on j.id = a.job_id
    left join public.candidate_profiles cp on cp.user_id = a.user_id
    where q is null
       or a.name ilike '%' || q || '%' or a.email ilike '%' || q || '%' or a.whatsapp ilike '%' || q || '%'
       or j.title ilike '%' || q || '%' or j.company ilike '%' || q || '%' or a.job_role ilike '%' || q || '%'
  ), searched as (
    select * from base where p_type is null or is_internship = (p_type = 'internship')
  ), by_field as (
    select * from searched where p_category is null or job_category = p_category
  ), by_challenge as (
    select * from searched where p_challenge is null or challenge_codes && p_challenge
  ), matched as (
    select * from by_field where p_challenge is null or challenge_codes && p_challenge
  )
  select jsonb_build_object(
    'total', (select count(*) from matched),
    'types', jsonb_build_object(
      'job', (select count(*) from base where not is_internship and (p_category is null or job_category = p_category) and (p_challenge is null or challenge_codes && p_challenge)),
      'internship', (select count(*) from base where is_internship and (p_category is null or job_category = p_category) and (p_challenge is null or challenge_codes && p_challenge))),
    'fields', jsonb_build_object(
      'tech', (select count(*) from by_challenge where job_category = 'tech'),
      'hr', (select count(*) from by_challenge where job_category = 'hr'),
      'sales', (select count(*) from by_challenge where job_category = 'sales')),
    'challenges', coalesce((select jsonb_object_agg(code, n) from (
        select c as code, count(*) as n from by_field, unnest(challenge_codes) c group by c) x), '{}'::jsonb),
    'rows', coalesce((select jsonb_agg(to_jsonb(t)) from (
        select * from matched order by created_at desc, id offset p_offset limit p_limit) t), '[]'::jsonb)
  ) into result;
  return result;
end; $$;
revoke all on function public.admin_all_applicants(text, int, int, text, text[], text) from public, anon;
grant execute on function public.admin_all_applicants(text, int, int, text, text[], text) to authenticated;

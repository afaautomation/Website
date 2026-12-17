-- HR console: show each applicant's "biggest challenge" answers (from their candidate profile) on the applicant
-- profile and let HR filter a job's applicants by challenge. Adds career_stage, challenge_codes and challenge_other
-- to every row admin_matched_applicants returns. Read-only and staff-only. Safe to re-run.
-- Run in the Supabase SQL Editor, then publish admin.html.

create or replace function public.admin_matched_applicants(p_job_id uuid, p_status text default 'matched', p_offset int default 0, p_limit int default 25) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare result jsonb;
begin
  if not public.is_admin() then raise exception 'Staff access required'; end if;
  if p_status not in ('all','matched','needs_information','not_matched','unconfigured','pending') or p_offset < 0 or p_limit < 1 or p_limit > 100 then raise exception 'Invalid applicant query'; end if;
  select jsonb_build_object('rows',coalesce((select jsonb_agg(to_jsonb(t)) from (
    select a.*, cp.career_stage, cp.challenge_codes, cp.challenge_other
    from public.job_applications a
    left join public.candidate_profiles cp on cp.user_id = a.user_id
    where (a.job_id = p_job_id or (p_job_id is null and not exists(select 1 from public.hr_jobs j where j.id = a.job_id))) and (p_status = 'all' or a.match_result->>'status' = p_status)
    order by case when a.match_result->>'status' = 'matched' then 0 else 1 end, (a.match_result->>'score')::numeric desc nulls last, a.created_at, a.id
    offset p_offset limit p_limit) t),'[]'),
    'total',(select count(*) from public.job_applications a where (a.job_id = p_job_id or (p_job_id is null and not exists(select 1 from public.hr_jobs j where j.id = a.job_id))) and (p_status = 'all' or a.match_result->>'status' = p_status)),
    'counts',(select coalesce(jsonb_object_agg(status,n),'{}') from (select a.match_result->>'status' status,count(*) n from public.job_applications a where a.job_id = p_job_id or (p_job_id is null and not exists(select 1 from public.hr_jobs j where j.id = a.job_id)) group by 1) c)) into result;
  return result;
end; $$;
revoke all on function public.admin_matched_applicants(uuid,text,int,int) from public;
grant execute on function public.admin_matched_applicants(uuid,text,int,int) to authenticated;

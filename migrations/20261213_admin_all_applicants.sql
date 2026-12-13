-- HR console: an "Applicants" list of everyone who applied, across all jobs and internships, newest first.
-- Read-only and staff-only. Safe to re-run. Run in the Supabase SQL Editor, then publish admin.html.

create or replace function public.admin_all_applicants(p_query text default null, p_offset int default 0, p_limit int default 50)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  q text := nullif(btrim(coalesce(p_query, '')), '');
  result jsonb;
begin
  if not public.is_admin() then raise exception 'Staff access required'; end if;
  if p_offset < 0 or p_limit < 1 or p_limit > 100 then raise exception 'Invalid applicant query'; end if;
  with matched as (
    select a.id, a.job_id, a.name, a.email, a.whatsapp, a.job_role, a.created_at,
           j.title as job_title, j.company as job_company, j.job_type
    from public.job_applications a
    left join public.hr_jobs j on j.id = a.job_id
    where q is null
       or a.name ilike '%' || q || '%' or a.email ilike '%' || q || '%' or a.whatsapp ilike '%' || q || '%'
       or j.title ilike '%' || q || '%' or j.company ilike '%' || q || '%' or a.job_role ilike '%' || q || '%'
  )
  select jsonb_build_object(
    'total', (select count(*) from matched),
    'rows', coalesce((select jsonb_agg(to_jsonb(t)) from (
        select * from matched order by created_at desc, id offset p_offset limit p_limit) t), '[]'::jsonb)
  ) into result;
  return result;
end; $$;
revoke all on function public.admin_all_applicants(text, int, int) from public, anon;
grant execute on function public.admin_all_applicants(text, int, int) to authenticated;

-- Employer portal, part 8: candidates hear about the company's hiring decisions.
-- Safe to re-run. Run in the Supabase SQL Editor after 20261130_employer_pause_listings.sql and the
-- notification migrations (20261015_notifications.sql, 20261103_notification_details.sql), and BEFORE
-- publishing the updated employer.html.
--
--   * Shortlisted and Selected send the candidate the same "Application update" email and WhatsApp
--     message a staff status change sends (event hr_status, template application_status_update_v2).
--   * Rejected sends the "Not Selected" update only when the company ticks "Let them know" (p_notify).
--   * New, Contacted and Interview are the company's own bookkeeping and send nothing (the company
--     arranges interviews with the candidate directly).
--   * The same news is not sent twice in a row: moving someone back a step and forward again does not
--     repeat an update they already have (job_applications.employer_notified_status).
--   * As with every application message, only candidates who turned on email or WhatsApp are messaged
--     (enqueue_notification), and the message itself is sent later by the notification worker.
-- Running 20261129_employer_applicant_stages.sql again afterwards brings back the old two-argument
-- function next to this one; run this file again after it.
begin;

alter table public.job_applications add column if not exists employer_notified_status text;

drop function if exists public.employer_set_applicant_status(uuid, text);
create or replace function public.employer_set_applicant_status(p_id uuid, p_status text, p_notify boolean default false)
returns void language plpgsql security definer set search_path = public as $$
declare
  c public.employer_companies := public.employer_approved_company();
  a record;
  v_send boolean := false;
  v_key text := p_id || ':employer:' || gen_random_uuid();
begin
  if p_status is null or p_status not in ('new', 'shortlisted', 'contacted', 'interview', 'selected', 'rejected') then
    raise exception 'Invalid status.' using errcode = 'P0001';
  end if;
  select ap.job_id, ap.user_id, ap.employer_status, ap.employer_notified_status, ap.job_role, ap.name,
         ap.company as applied_company, j.title, j.company
    into a
  from public.job_applications ap join public.hr_jobs j on j.id = ap.job_id
  where ap.id = p_id and j.employer_id = c.id for update of ap;
  if not found then raise exception 'Applicant not found.' using errcode = 'P0001'; end if;

  v_send := p_status is distinct from a.employer_status and a.user_id is not null
    and (p_status in ('shortlisted', 'selected') or (p_status = 'rejected' and coalesce(p_notify, false)))
    and p_status is distinct from a.employer_notified_status;

  update public.job_applications
  set employer_status = p_status, employer_status_at = now(),
      employer_notified_status = case when v_send then p_status else employer_notified_status end
  where id = p_id;

  if v_send then
    perform public.enqueue_notification(a.user_id, v_key,
      jsonb_build_object('event', 'hr_status', 'status', p_status, 'job_id', a.job_id,
        'title', coalesce(nullif(trim(a.job_role), ''), a.title, 'your application'),
        'company', coalesce(nullif(trim(a.company), ''), nullif(trim(a.applied_company), '')),
        'name', coalesce(nullif(trim(a.name), ''), (select cp.name from public.candidate_profiles cp where cp.user_id = a.user_id))));
  end if;
  -- candidate_told: an email or WhatsApp message was queued (false when they turned both off).
  perform public.employer_log(c.id, 'applicant_' || p_status,
    jsonb_build_object('application', p_id, 'job', a.job_id, 'from', a.employer_status,
      'candidate_told', v_send and exists(select 1 from public.notification_queue q where q.event_key = v_key)));
end;
$$;
revoke all on function public.employer_set_applicant_status(uuid, text, boolean) from public, anon;
grant execute on function public.employer_set_applicant_status(uuid, text, boolean) to authenticated;

commit;
notify pgrst, 'reload schema';

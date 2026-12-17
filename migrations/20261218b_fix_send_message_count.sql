-- Fix: admin_send_match_message now counts the rows it inserts (the earlier version reported 0 queued) and sends
-- matched / not-matched on WhatsApp only, never by email.
-- Run this alone in the Supabase SQL Editor if you already ran 20261218_match_messages.sql. Safe to re-run.
create or replace function public.admin_send_match_message(p_application_id uuid, p_event text, p_reason text default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare a public.job_applications; v_company text; v_name text; v_reason text; pref public.notification_preferences;
        v_key text; v_queued int;
begin
  if not public.is_admin() then raise exception 'Staff access required.' using errcode='42501'; end if;
  if p_event not in ('matched','not_matched') then raise exception 'Invalid message.' using errcode='22023'; end if;
  select * into a from public.job_applications where id=p_application_id;
  if not found then raise exception 'Application not found.' using errcode='P0002'; end if;
  if a.user_id is null then raise exception 'This applicant has no account to message.' using errcode='22023'; end if;

  -- One HR-sent matched / not-matched message per application. Messages the old automatic system sent do not
  -- count, so HR can send the new message to those candidates again.
  if exists(select 1 from public.notification_queue q where q.event_key in
      (a.id||':hr_matched',a.id||':hr_not_matched') and q.state<>'cancelled') then
    return jsonb_build_object('already_sent',true,'queued',0);
  end if;

  v_reason:=left(btrim(regexp_replace(coalesce(p_reason,''),'\s+',' ','g')),400);
  if p_event='not_matched' and v_reason='' then raise exception 'A reason is needed for a not-matched message.' using errcode='22023'; end if;

  select j.company into v_company from public.hr_jobs j where j.id=a.job_id;
  v_name:=coalesce(nullif(trim(a.name),''),(select c.name from public.candidate_profiles c where c.user_id=a.user_id));
  select * into pref from public.notification_preferences where user_id=a.user_id;

  -- WhatsApp only (no email), and only if the candidate opted into WhatsApp. Counts the rows actually inserted.
  v_key:=a.id||':hr_'||p_event;
  insert into public.notification_queue(user_id,event_key,channel,payload)
  select a.user_id, v_key, ch.c,
    jsonb_build_object('event',p_event,'job_id',a.job_id,'title',coalesce(a.job_role,'your application'),
      'company',coalesce(nullif(trim(v_company),''),nullif(trim(a.company),'')),'name',v_name)
    || case when p_event='not_matched' then jsonb_build_object('reason',v_reason) else '{}'::jsonb end
  from public.notification_preferences n
  cross join lateral (select 'whatsapp'::text c where n.whatsapp_enabled) ch
  where n.user_id=a.user_id
  on conflict(event_key,channel) do nothing;
  get diagnostics v_queued = row_count;

  return jsonb_build_object('v',2,'already_sent',false,'queued',v_queued,
    'whatsapp_opted_in',coalesce(pref.whatsapp_enabled,false),'email_opted_in',coalesce(pref.email_enabled,false));
end; $$;
revoke all on function public.admin_send_match_message(uuid,text,text) from public,anon;
grant execute on function public.admin_send_match_message(uuid,text,text) to authenticated;


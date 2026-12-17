-- Matched / not-matched messages (WhatsApp templates application_matched_next_steps and
-- application_not_matched_reason, plus the matching email) are now sent by HR from the applicant profile in the
-- HR Console, using the result and the reason the console itself shows. Before, a trigger sent them
-- automatically from the stored match status, which can differ from the console and carried no reason.
--
-- What this does:
--   1. application_notifications(): no longer queues matched / not_matched. Receipts and HR status updates are unchanged.
--   2. job_applications.wa_reply_at / wa_reply: the candidate's YES tap on the WhatsApp quick-reply button (set by
--      the notification-whatsapp-inbound function), so the team knows who wants a call.
--   3. admin_send_match_message(application, event, reason): staff-only. Queues the message on the channels the
--      candidate opted into, once per application, never after an earlier matched / not-matched message.
--   4. admin_matched_applicants: every row now also carries `messages` (what was queued and its state).
--   5. admin_all_applicants: rows also carry wa_reply_at.
--   6. admin_whatsapp_replies() / admin_mark_reply_called(): the HR Console "YES replies" page, a list of candidates
--      who tapped YES, with a called / to-call mark.
-- Safe to re-run. Run in the Supabase SQL Editor AFTER 20261217_admin_applicant_challenges.sql and
-- 20261217_admin_applicants_filters.sql (it replaces both functions with the same body plus the new columns).
begin;

alter table public.job_applications add column if not exists wa_reply_at timestamptz;
alter table public.job_applications add column if not exists wa_reply text;
alter table public.job_applications add column if not exists wa_called_at timestamptz;

-- 1. Receipt and HR status stay automatic. matched / not_matched are sent only by HR.
create or replace function public.application_notifications() returns trigger
language plpgsql security definer set search_path=public as $$
declare p jsonb; v_company text; v_name text;
begin
  select j.company into v_company from public.hr_jobs j where j.id=new.job_id;
  v_name:=coalesce(nullif(trim(new.name),''),(select c.name from public.candidate_profiles c where c.user_id=new.user_id));
  p:=jsonb_build_object('job_id',new.job_id,'title',coalesce(new.job_role,'your application'),
    'company',coalesce(nullif(trim(v_company),''),nullif(trim(new.company),'')),'name',v_name);
  if tg_op='INSERT' then
    perform public.enqueue_notification(new.user_id,new.id||':received',p||'{"event":"received"}');
  end if;
  if tg_op='UPDATE' and new.hr_status is distinct from old.hr_status then
    perform public.enqueue_notification(new.user_id,new.id||':hr:'||gen_random_uuid(),
      p||jsonb_build_object('event','hr_status','status',new.hr_status));
  end if;
  return new;
end; $$;
revoke all on function public.application_notifications() from public,anon,authenticated;

-- 3. HR sends the matched / not-matched message for one application.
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

-- 4. Applicants of one job, with the state of any matched / not-matched message.
create or replace function public.admin_matched_applicants(p_job_id uuid, p_status text default 'matched', p_offset int default 0, p_limit int default 25) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare result jsonb;
begin
  if not public.is_admin() then raise exception 'Staff access required'; end if;
  if p_status not in ('all','matched','needs_information','not_matched','unconfigured','pending') or p_offset < 0 or p_limit < 1 or p_limit > 100 then raise exception 'Invalid applicant query'; end if;
  select jsonb_build_object('rows',coalesce((select jsonb_agg(to_jsonb(t)) from (
    select a.*, cp.career_stage, cp.challenge_codes, cp.challenge_other,
      (select coalesce(jsonb_agg(jsonb_build_object('channel',q.channel,'event',q.payload->>'event','state',q.state,'at',q.created_at,'legacy',position(':hr_' in q.event_key)=0) order by q.created_at),'[]'::jsonb)
         from public.notification_queue q
         where q.event_key in (a.id||':hr_matched',a.id||':hr_not_matched',a.id||':matched',a.id||':not_matched')) as messages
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

-- 5. Applicants tab: also show who tapped YES.
drop function if exists public.admin_all_applicants(text, int, int, text, text[]);
create or replace function public.admin_all_applicants(
  p_query text default null, p_offset int default 0, p_limit int default 50,
  p_category text default null, p_challenge text[] default null)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  q text := nullif(btrim(coalesce(p_query, '')), '');
  result jsonb;
begin
  if not public.is_admin() then raise exception 'Staff access required'; end if;
  if p_offset < 0 or p_limit < 1 or p_limit > 100 then raise exception 'Invalid applicant query'; end if;
  if p_category is not null and p_category not in ('tech', 'hr', 'sales') then raise exception 'Invalid applicant query'; end if;
  if p_challenge is not null and (cardinality(p_challenge) > 20 or exists (select 1 from unnest(p_challenge) c where char_length(c) > 40)) then raise exception 'Invalid applicant query'; end if;
  with searched as (
    select a.id, a.job_id, a.name, a.email, a.whatsapp, a.job_role, a.created_at, a.wa_reply_at,
           j.title as job_title, j.company as job_company, j.job_type, j.category as job_category,
           cp.career_stage, coalesce(cp.challenge_codes, '{}') as challenge_codes, cp.challenge_other
    from public.job_applications a
    left join public.hr_jobs j on j.id = a.job_id
    left join public.candidate_profiles cp on cp.user_id = a.user_id
    where q is null
       or a.name ilike '%' || q || '%' or a.email ilike '%' || q || '%' or a.whatsapp ilike '%' || q || '%'
       or j.title ilike '%' || q || '%' or j.company ilike '%' || q || '%' or a.job_role ilike '%' || q || '%'
  ), by_field as (
    select * from searched where p_category is null or job_category = p_category
  ), by_challenge as (
    select * from searched where p_challenge is null or challenge_codes && p_challenge
  ), matched as (
    select * from by_field where p_challenge is null or challenge_codes && p_challenge
  )
  select jsonb_build_object(
    'total', (select count(*) from matched),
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
revoke all on function public.admin_all_applicants(text, int, int, text, text[]) from public, anon;
grant execute on function public.admin_all_applicants(text, int, int, text, text[]) to authenticated;

-- 6. "YES replies" page: everyone who tapped YES, newest first, with what they were sent and whether HR has called.
create or replace function public.admin_whatsapp_replies() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Staff access required'; end if;
  return coalesce((select jsonb_agg(to_jsonb(t) order by t.called, t.wa_reply_at desc) from (
    select a.id, a.name, a.whatsapp, a.email, a.job_id, a.wa_reply_at, a.wa_called_at, (a.wa_called_at is not null) as called,
      j.title as job_title, j.company as job_company, j.category as job_category, j.job_type,
      cp.career_stage, coalesce(cp.challenge_codes,'{}') as challenge_codes, cp.challenge_other,
      m.event, m.reason
    from public.job_applications a
    left join public.hr_jobs j on j.id = a.job_id
    left join public.candidate_profiles cp on cp.user_id = a.user_id
    left join lateral (select q.payload->>'event' as event, q.payload->>'reason' as reason from public.notification_queue q
      where q.event_key in (a.id||':hr_matched',a.id||':hr_not_matched',a.id||':matched',a.id||':not_matched')
      order by (position(':hr_' in q.event_key)>0) desc, q.created_at desc limit 1) m on true
    where a.wa_reply_at is not null) t), '[]'::jsonb);
end; $$;
revoke all on function public.admin_whatsapp_replies() from public, anon;
grant execute on function public.admin_whatsapp_replies() to authenticated;

create or replace function public.admin_mark_reply_called(p_id uuid, p_called boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Staff access required'; end if;
  update public.job_applications set wa_called_at = case when p_called then now() else null end where id = p_id and wa_reply_at is not null;
end; $$;
revoke all on function public.admin_mark_reply_called(uuid,boolean) from public, anon;
grant execute on function public.admin_mark_reply_called(uuid,boolean) to authenticated;

commit;

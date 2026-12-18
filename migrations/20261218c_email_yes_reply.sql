-- YES replies from the "say YES" link in matched / not-matched emails (function notification-email-yes) are stored the
-- same way as WhatsApp YES taps (job_applications.wa_reply_at, wa_reply = 'Yes (email)'). This only adds the reply text to
-- the HR Console "YES replies" list so the page can show "via email". No table change. Safe to re-run.
-- Run in the Supabase SQL Editor after 20261218_match_messages.sql.
create or replace function public.admin_whatsapp_replies() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Staff access required'; end if;
  return coalesce((select jsonb_agg(to_jsonb(t) order by t.called, t.wa_reply_at desc) from (
    select a.id, a.name, a.whatsapp, a.email, a.job_id, a.wa_reply_at, a.wa_reply, a.wa_called_at, (a.wa_called_at is not null) as called,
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

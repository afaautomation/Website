-- Automatic matched / not-matched WhatsApp message.
-- The HR Console scores every applicant (the same review HR sees on screen) and now sends the matched / not-matched
-- WhatsApp message by itself to everyone who has not been messaged yet.
--
-- Rules enforced here, in the database, so a second browser tab or a second staff member cannot break them:
--   * Anyone who already has ANY matched / not-matched message (the old automatic one or an HR-sent one, on any
--     channel, in any state except cancelled) gets nothing more, ever.
--   * Anyone who already tapped YES is skipped.
--   * One message per application (two sends for the same application at the same moment are serialised).
--   * WhatsApp only, and only for candidates who opted in to WhatsApp (admin_send_match_message does that).
--   * A staff switch (admin_set_auto_match_messages) stops all automatic sending at once. Default: on.
-- Manual sending from the HR Console is unchanged. Safe to re-run.
-- Run in the Supabase SQL Editor AFTER 20261218b_fix_send_message_count.sql.
begin;

create table if not exists public.app_settings (key text primary key, value jsonb not null, updated_at timestamptz not null default now());
alter table public.app_settings enable row level security;
revoke all on public.app_settings from public, anon, authenticated;

create or replace function public.admin_auto_match_messages_enabled() returns boolean
language plpgsql stable security definer set search_path=public as $$
begin
  if not public.is_admin() then raise exception 'Staff access required.' using errcode='42501'; end if;
  return coalesce((select (value)::text='true' from public.app_settings where key='auto_match_messages'), true);
end; $$;
revoke all on function public.admin_auto_match_messages_enabled() from public, anon;
grant execute on function public.admin_auto_match_messages_enabled() to authenticated;

create or replace function public.admin_set_auto_match_messages(p_on boolean) returns boolean
language plpgsql security definer set search_path=public as $$
begin
  if not public.is_admin() then raise exception 'Staff access required.' using errcode='42501'; end if;
  insert into public.app_settings(key,value,updated_at) values('auto_match_messages',to_jsonb(coalesce(p_on,true)),now())
    on conflict(key) do update set value=excluded.value, updated_at=now();
  return coalesce(p_on,true);
end; $$;
revoke all on function public.admin_set_auto_match_messages(boolean) from public, anon;
grant execute on function public.admin_set_auto_match_messages(boolean) to authenticated;

create or replace function public.admin_auto_send_match_message(p_application_id uuid, p_event text, p_reason text default null)
returns jsonb language plpgsql security definer set search_path=public as $$
declare a public.job_applications;
begin
  if not public.is_admin() then raise exception 'Staff access required.' using errcode='42501'; end if;
  if not coalesce((select (value)::text='true' from public.app_settings where key='auto_match_messages'), true) then
    return jsonb_build_object('v',2,'skipped','switched_off','queued',0);
  end if;
  -- Serialise two sends for the same application (two tabs, two staff).
  perform pg_advisory_xact_lock(hashtext('auto_match_message:'||p_application_id::text));
  select * into a from public.job_applications where id=p_application_id;
  if not found then return jsonb_build_object('v',2,'skipped','not_found','queued',0); end if;
  if a.wa_reply_at is not null
     or exists(select 1 from public.notification_queue q where q.state<>'cancelled' and q.event_key in
        (a.id||':hr_matched',a.id||':hr_not_matched',a.id||':matched',a.id||':not_matched')) then
    return jsonb_build_object('v',2,'already_sent',true,'queued',0);
  end if;
  if a.user_id is null then return jsonb_build_object('v',2,'skipped','no_account','queued',0); end if;
  return public.admin_send_match_message(p_application_id, p_event, p_reason);
end; $$;
revoke all on function public.admin_auto_send_match_message(uuid,text,text) from public, anon;
grant execute on function public.admin_auto_send_match_message(uuid,text,text) to authenticated;

commit;

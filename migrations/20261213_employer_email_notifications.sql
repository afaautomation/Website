-- Employer emails: (1) "your company is approved", (2) a summary of new applicants three times a day
-- (8 am, 2 pm and 7 pm India time). Sent by the existing notification worker through Gmail.
-- Safe to re-run. Run in the Supabase SQL Editor, then deploy the notification-worker function.
-- Nothing here changes existing data except two new columns on employer_companies.
begin;

alter table public.employer_companies
  add column if not exists email_alerts boolean not null default true,
  add column if not exists last_digest_at timestamptz not null default now();

-- 1. Approval email: queued when a company's status changes to approved.
create or replace function public.queue_employer_approved() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'approved' and old.status is distinct from 'approved' and new.email_alerts then
    insert into public.notification_queue(user_id, event_key, channel, payload)
    values (new.owner_id, 'employer_approved:' || new.id || ':' || extract(epoch from now())::bigint, 'email',
            jsonb_build_object('event', 'employer_approved', 'name', new.contact_name, 'company', new.name, 'email', new.contact_email))
    on conflict (event_key, channel) do nothing;
    -- Applicants from before approval are not part of the first summary.
    new.last_digest_at := now();
  end if;
  return new;
end; $$;
drop trigger if exists employer_approved_email on public.employer_companies;
create trigger employer_approved_email before update of status on public.employer_companies
  for each row execute function public.queue_employer_approved();
revoke all on function public.queue_employer_approved() from public, anon, authenticated;

-- 2. Applicant summary. The worker calls this every minute; it only acts during the 8, 14 and 19 o'clock
-- hours (India time), once per company per slot, and only when someone applied since the last summary.
create or replace function public.queue_employer_digests() returns int
language plpgsql security definer set search_path = public as $$
declare
  ist timestamp := now() at time zone 'Asia/Kolkata';
  slot text := to_char(ist, 'YYYYMMDDHH24');
  c record; n int := 0; q_total int; q_jobs jsonb; inserted int;
begin
  if extract(hour from ist) not in (8, 14, 19) then return 0; end if;
  for c in select * from public.employer_companies where status = 'approved' and email_alerts loop
    select coalesce(sum(cnt), 0), coalesce(jsonb_agg(jsonb_build_object('title', title, 'count', cnt) order by cnt desc, title), '[]'::jsonb)
      into q_total, q_jobs
    from (select j.title, count(*) cnt
          from public.job_applications a join public.hr_jobs j on j.id = a.job_id
          where j.employer_id = c.id and a.created_at > c.last_digest_at
          group by j.id, j.title) t;
    if q_total = 0 then continue; end if;
    insert into public.notification_queue(user_id, event_key, channel, payload)
    values (c.owner_id, 'employer_digest:' || c.id || ':' || slot, 'email',
            jsonb_build_object('event', 'employer_digest', 'name', c.contact_name, 'company', c.name, 'email', c.contact_email,
                               'total', q_total, 'jobs', q_jobs))
    on conflict (event_key, channel) do nothing;
    get diagnostics inserted = row_count;
    if inserted > 0 then
      update public.employer_companies set last_digest_at = now() where id = c.id;
      n := n + 1;
    end if;
  end loop;
  return n;
end; $$;
revoke all on function public.queue_employer_digests() from public, anon, authenticated;
grant execute on function public.queue_employer_digests() to service_role;

commit;

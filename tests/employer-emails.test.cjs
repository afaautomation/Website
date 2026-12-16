const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

test('company approval email uses the Kompaz Job Portal name and links to the employer portal', async () => {
  const { messageFor } = await import('../supabase/functions/notification-worker/messages.mjs');
  const mail = messageFor({ event: 'employer_approved', name: 'Meera', company: 'Acme Pvt Ltd' }, 'https://www.example.test');
  assert.equal(mail.subject, 'Your company is approved on Kompaz Job Portal');
  assert.match(mail.text, /^Hi Meera,/);
  assert.match(mail.text, /Acme Pvt Ltd is now approved on the Kompaz Job Portal/);
  assert.match(mail.text, /https:\/\/www\.example\.test\/employer\.html/);
  assert.match(mail.text, /Team Kompaz/);
  assert.doesNotMatch(mail.text, /Kompetenzen/);
});

test('applicant summary email gives counts per job and no candidate details or scores', async () => {
  const { messageFor } = await import('../supabase/functions/notification-worker/messages.mjs');
  const mail = messageFor({ event: 'employer_digest', name: 'Meera', company: 'Acme', total: 5,
    jobs: [{ title: 'Sales Executive', count: 3 }, { title: 'Intern', count: 2 }] }, 'https://www.example.test');
  assert.equal(mail.subject, 'You have 5 new applicants on Kompaz Job Portal');
  assert.match(mail.text, /- Sales Executive: 3 new\n- Intern: 2 new/);
  assert.doesNotMatch(mail.text, /score|match/i);
  assert.equal(messageFor({ event: 'employer_digest', total: 1, jobs: [{ title: 'A', count: 1 }] }, 'https://x.test').subject, 'You have 1 new applicant on Kompaz Job Portal');
});

test('Gmail sender name and header use the portal brand only for company emails', async () => {
  const { gmailRaw } = await import('../supabase/functions/notification-worker/gmail.mjs');
  const base = { sender: 'careers@example.test', destination: 'hr@acme.test', subject: 'Hello', text: 'Body' };
  const company = Buffer.from(gmailRaw({ ...base, brand: 'Kompaz Job Portal' }, 'q1', '2026-10-17T00:00:00Z'), 'base64url').toString('utf8');
  assert.match(company, /From: Kompaz Job Portal <careers@example\.test>/);
  const other = Buffer.from(gmailRaw({ ...base, brand: 'Evil <x>' }, 'q2', '2026-10-17T00:00:00Z'), 'base64url').toString('utf8');
  assert.match(other, /From: Kompetenzen </);
});

test('worker skips the candidate opt-in check for company emails and sends to the company contact', () => {
  const worker = fs.readFileSync('supabase/functions/notification-worker/index.ts', 'utf8');
  assert.match(worker, /startsWith\('employer_'\)/);
  assert.match(worker, /destination=q\.payload\.email/);
  assert.match(worker, /rpc\/queue_employer_digests/);
});

test('migration sends the summary only at 8, 14 and 19 o\'clock India time, once per company per slot', () => {
  const sql = fs.readFileSync('migrations/20261213_employer_email_notifications.sql', 'utf8');
  assert.match(sql, /'Asia\/Kolkata'/);
  assert.match(sql, /not in \(8, 14, 19\)/);
  assert.match(sql, /employer_digest:' \|\| c\.id \|\| ':' \|\| slot/);
  assert.match(sql, /on conflict \(event_key, channel\) do nothing/);
  assert.match(sql, /if q_total = 0 then continue/);
});

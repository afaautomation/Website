const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');

// Runs the real migrations against an in-memory Postgres: every account is a candidate or an employer,
// never both, and each side's features refuse the other kind.
test('candidate and employer accounts are separate in the database', async () => {
  const { PGlite } = require(process.env.PGLITE_MODULE || '../tmp/matching-tests/node_modules/@electric-sql/pglite');
  const db = new PGlite();
  const as = async (uid, role = 'authenticated') => {
    await db.exec(`reset role; set test.uid = '${uid || ''}'; set role ${role}`);
  };
  const id = n => '00000000-0000-0000-0000-0000000000' + n;
  const OWNER = id('a1'), MIXED = id('a2'), NEWEMP = id('a3'), OLDMAIL = id('a4'), STAFF = id('a5'), PHONE = id('a6'),
    PROFILED = id('a7'), SIGNUP_EMP = id('b1'), SIGNUP_CAND = id('b2'), GOOGLE = id('b3');
  const fails = (promise, pattern, why) => assert.rejects(promise, pattern, why);
  const kind = async uid => (await db.query('select kind from public.account_kinds where user_id = $1', [uid])).rows[0]?.kind;
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role;
      create schema auth;
      create table auth.users(id uuid primary key, email text, email_confirmed_at timestamptz, banned_until timestamptz, phone text,
        raw_user_meta_data jsonb not null default '{}', raw_app_meta_data jsonb not null default '{"provider":"email"}',
        created_at timestamptz not null default now());
      create function auth.uid() returns uuid language sql as $$select nullif(current_setting('test.uid',true),'')::uuid$$;
      create function public.is_admin() returns boolean language sql as $$select false$$;
      create table public.staff_emails(email text primary key);
      create schema storage;
      create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
      create table storage.objects(bucket_id text, name text);
      create function storage.foldername(n text) returns text[] language sql immutable as $$select (string_to_array(n,'/'))[1:cardinality(string_to_array(n,'/'))-1]$$;
      alter table storage.objects enable row level security;
      grant usage on schema public, storage to anon, authenticated;`);
    const schema = fs.readFileSync(path.join(root, 'supabase_schema.sql'), 'utf8');
    for (const name of ['hr_jobs', 'job_applications', 'candidate_profiles']) {
      await db.exec(schema.match(new RegExp('create table if not exists public\\.' + name + ' \\([\\s\\S]*?\\n\\);'))[0]);
    }
    await db.exec(`alter table public.job_applications add column user_id uuid, add column job_id uuid;
      alter table public.hr_jobs add column application_requirements jsonb not null default '{}';
      alter table public.hr_jobs enable row level security;
      alter table public.candidate_profiles enable row level security;
      create policy "Users view own candidate profile" on public.candidate_profiles for select using (auth.uid() = user_id);
      grant select, insert, update on public.candidate_profiles to authenticated;
      grant select on public.job_applications to authenticated;`);
    await db.exec(fs.readFileSync(path.join(root, 'migrations/20261103_listing_expiry.sql'), 'utf8'));
    await db.exec(fs.readFileSync(path.join(root, 'migrations/20261124_employer_portal.sql'), 'utf8'));
    await db.exec(fs.readFileSync(path.join(root, 'migrations/20261202_company_logos.sql'), 'utf8'));
    await db.exec(`grant select, insert on storage.objects to authenticated;`);

    // Accounts that exist before the split.
    await db.exec(`insert into public.staff_emails values ('staff@kompetenzen.in');
      insert into auth.users (id, email, email_confirmed_at, phone, raw_user_meta_data, raw_app_meta_data, created_at) values
        ('${OWNER}', 'owner@acme.in', now(), null, '{}', '{"provider":"email"}', '2026-11-26'),
        ('${MIXED}', 'both@mail.in', now(), '919800000001', '{"name":"Both","phone":"+919800000001"}', '{"provider":"email"}', '2026-10-01'),
        ('${NEWEMP}', 'hr@newco.in', now(), null, '{"email_verified":true}', '{"provider":"email"}', '2026-11-30'),
        ('${OLDMAIL}', 'old@mail.in', now(), null, '{}', '{"provider":"email"}', '2026-09-01'),
        ('${STAFF}', 'staff@kompetenzen.in', now(), null, '{}', '{"provider":"email"}', '2026-11-28'),
        ('${PHONE}', 'asha@mail.in', null, '919800000002', '{"name":"Asha","phone":"+919800000002"}', '{"provider":"email"}', '2026-12-01'),
        ('${PROFILED}', 'profile@mail.in', now(), null, '{}', '{"provider":"email"}', '2026-12-02');
      insert into public.candidate_profiles (user_id, name, whatsapp) values
        ('${MIXED}', 'Both', '+919800000001'), ('${PROFILED}', 'Profiled', '+919800000003');`);
    const reg = name => db.query(`select public.employer_register($1,'https://acme.in','IT','11-50','Kochi','We build things','Asha Menon','+91 98765 43210',null)`, [name]);
    await as(OWNER); await reg('Acme Technologies');
    await as(MIXED); await reg('Both Traders');
    await as('', 'postgres');

    const migration = fs.readFileSync(path.join(root, 'migrations/20261204_separate_employer_accounts.sql'), 'utf8');
    await db.exec(migration);
    await db.exec(migration); // re-runnable

    // Existing accounts: company owners and not-yet-registered employer signups are employers, everyone else candidates.
    assert.equal(await kind(OWNER), 'employer');
    assert.equal(await kind(MIXED), 'employer', 'a company owner stays an employer even with an old candidate profile');
    assert.equal(await kind(NEWEMP), 'employer', 'signed up on /employer, company not registered yet');
    assert.equal(await kind(OLDMAIL), 'candidate', 'created before the employer portal existed');
    assert.equal(await kind(STAFF), 'candidate', 'staff are not employers');
    assert.equal(await kind(PHONE), 'candidate');
    assert.equal(await kind(PROFILED), 'candidate', 'has a candidate profile');

    // New accounts: only an employer-portal signup is an employer.
    await db.exec(`insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, raw_app_meta_data) values
      ('${SIGNUP_EMP}', 'jobs@startup.in', now(), '{"account_type":"employer","email_verified":true}', '{"provider":"email"}'),
      ('${SIGNUP_CAND}', 'ravi@mail.in', null, '{"name":"Ravi","phone":"+919800000004"}', '{"provider":"email"}'),
      ('${GOOGLE}', 'g@gmail.com', now(), '{"name":"G","full_name":"G"}', '{"provider":"google"}');`);
    assert.equal(await kind(SIGNUP_EMP), 'employer');
    assert.equal(await kind(SIGNUP_CAND), 'candidate');
    assert.equal(await kind(GOOGLE), 'candidate');
    // The kind is fixed: changing the metadata afterwards does nothing.
    await db.exec(`update auth.users set raw_user_meta_data = '{"account_type":"employer"}' where id = '${SIGNUP_CAND}'`);
    assert.equal(await kind(SIGNUP_CAND), 'candidate');

    // Browsers read only their own kind and can never write it.
    await as(SIGNUP_CAND);
    assert.equal((await db.query('select public.my_account_kind() as k')).rows[0].k, 'candidate');
    await fails(db.query('select * from public.account_kinds'), /permission denied/);
    await fails(db.query(`insert into public.account_kinds values ('${SIGNUP_CAND}', 'employer')`), /permission denied/);
    await fails(db.query(`update public.account_kinds set kind = 'employer'`), /permission denied/);
    await fails(db.query(`select public.account_kind('${SIGNUP_EMP}')`), /permission denied/);
    await as('', 'anon');
    await fails(db.query('select public.my_account_kind()'), /permission denied/);
    await as(SIGNUP_EMP);
    assert.equal((await db.query('select public.my_account_kind() as k')).rows[0].k, 'employer');

    // A candidate account cannot use the employer side.
    await as(PHONE);
    await fails(reg('Phone Co'), /candidate \(job seeker\) account/);
    await fails(db.query('select public.employer_my_jobs()'), /candidate \(job seeker\) account/);
    await fails(db.query(`insert into storage.objects values ('company-docs', '${PHONE}/gst.pdf')`), /row-level security/);
    await as(OLDMAIL);
    await fails(reg('Old Mail Co'), /candidate \(job seeker\) account/, 'verified email is not enough');

    // An employer account can, and cannot use the candidate side.
    await as(SIGNUP_EMP);
    await reg('Startup Labs');
    await db.query(`insert into storage.objects values ('company-docs', '${SIGNUP_EMP}/gst.pdf')`);
    await fails(db.query(`insert into public.candidate_profiles (user_id, name, whatsapp) values ('${SIGNUP_EMP}', 'HR', '+919800000005')`), /This is an employer account/);
    await fails(db.query(`insert into storage.objects values ('resumes', '${SIGNUP_EMP}/cv.pdf')`), /row-level security/);
    await as(MIXED);
    const changed = await db.query(`update public.candidate_profiles set name = 'Changed' where user_id = '${MIXED}' returning 1`);
    assert.equal(changed.rows.length, 0, 'an employer cannot edit an old candidate profile');

    // The tables themselves refuse the other kind, whoever writes (apply_to_job and other functions included).
    await as('', 'postgres');
    await fails(db.query(`insert into public.job_applications (user_id, name) values ('${SIGNUP_EMP}', 'HR')`), /employer account/);
    await fails(db.query(`insert into public.candidate_profiles (user_id, name, whatsapp) values ('${NEWEMP}', 'HR', '+919800000006')`), /employer account/);
    await fails(db.query(`update public.employer_companies set owner_id = '${PHONE}' where owner_id = '${OWNER}'`), /candidate \(job seeker\) account/);
    await db.query(`insert into public.job_applications (user_id, name) values ('${PHONE}', 'Asha'), (null, 'Visitor')`);

    // A candidate account keeps working on the candidate side.
    await as(PHONE);
    await db.query(`insert into public.candidate_profiles (user_id, name, whatsapp) values ('${PHONE}', 'Asha', '+919800000002')`);
    await db.query(`update public.candidate_profiles set name = 'Asha M' where user_id = '${PHONE}'`);
    await db.query(`insert into storage.objects values ('resumes', '${PHONE}/cv.pdf')`);
    await as('', 'postgres');
    assert.equal((await db.query(`select name from public.candidate_profiles where user_id = '${PHONE}'`)).rows[0].name, 'Asha M');
  } finally {
    await db.close();
  }
});

// Loads supabase-config.js as a page would, with a fake Supabase client.
function loadConfig({ scope, pathname = '/jobs.html', hash = '' } = {}) {
  const created = [], setSessions = [], store = new Map();
  const client = { auth: { setSession: async s => { setSessions.push(s); return { data: {}, error: null }; } } };
  const context = vm.createContext({
    localStorage: { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) },
    document: { currentScript: { dataset: scope ? { authScope: scope } : {} } },
    window: { location: { href: 'https://kompetenzen.in' + pathname + hash, origin: 'https://kompetenzen.in', pathname, search: '', hash, protocol: 'https:' } },
    history: { replaceState() {} },
    supabase: { createClient: (url, key, options) => { created.push(options); return client; } },
    console, URLSearchParams, setTimeout, Date, JSON, atob: s => Buffer.from(s, 'base64').toString('binary')
  });
  vm.runInContext(fs.readFileSync(path.join(root, 'supabase-config.js'), 'utf8'), context);
  return { created, setSessions, store };
}

test('the employer portal keeps its own sign-in, apart from the candidate one', () => {
  const candidate = loadConfig();
  assert.equal(candidate.created[0].auth.storageKey, 'sb-lmimmujaqznybtcinwdo-auth-token', 'candidates keep their existing sign-in');
  const employer = loadConfig({ scope: 'employer', pathname: '/employer' });
  assert.equal(employer.created[0].auth.storageKey, 'kz-employer-auth-token');

  // An employer email-confirmation link signs in on the portal only: no candidate details are saved.
  const payload = Buffer.from(JSON.stringify({ email: 'hr@acme.in', user_metadata: {} })).toString('base64');
  const linked = loadConfig({ scope: 'employer', pathname: '/employer', hash: `#access_token=x.${payload}.y&refresh_token=r&type=signup` });
  assert.equal(linked.setSessions.length, 1);
  for (const key of ['kompetenzen_user', 'user', 'token', 'access_token', 'kompetenzen_google_user']) assert.equal(linked.store.has(key), false, key);

  const page = fs.readFileSync(path.join(root, 'employer.html'), 'utf8');
  assert.match(page, /<script src="supabase-config\.js" data-auth-scope="employer"><\/script>/);
  assert.match(page, /signUp\(\{[^}]*data: \{ account_type: 'employer' \}/, 'portal signups are employer accounts');
  assert.match(page, /rpc\('my_account_kind'\)[\s\S]*?kind !== 'employer'[\s\S]*?refuseCandidateAccount/, 'candidate accounts are turned away');
  for (const file of fs.readdirSync(root).filter(f => f.endsWith('.html') && f !== 'employer.html')) {
    assert.doesNotMatch(fs.readFileSync(path.join(root, file), 'utf8'), /data-auth-scope="employer"/, `${file} is a candidate page`);
  }
});

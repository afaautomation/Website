const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

// Runs the real migrations against an in-memory Postgres: who may upload a logo, where it can point,
// and that a company's logo follows it onto every listing.
test('company logos: uploads, the company setting, listings and staff removal', async () => {
  const { PGlite } = require(process.env.PGLITE_MODULE || '../tmp/matching-tests/node_modules/@electric-sql/pglite');
  const db = new PGlite();
  const as = async (uid, role = 'authenticated', admin = false) => {
    await db.exec(`reset role; set test.uid = '${uid || ''}'; set test.admin = '${admin}'; set role ${role}`);
  };
  const A = '00000000-0000-0000-0000-00000000000a', B = '00000000-0000-0000-0000-00000000000b';
  const C = '00000000-0000-0000-0000-00000000000c', U = '00000000-0000-0000-0000-00000000000d';
  const S = '00000000-0000-0000-0000-00000000000e';
  const fails = (promise, pattern) => assert.rejects(promise, pattern);
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role;
      create schema auth; create table auth.users(id uuid primary key, email text, email_confirmed_at timestamptz, banned_until timestamptz);
      create function auth.uid() returns uuid language sql as $$select nullif(current_setting('test.uid',true),'')::uuid$$;
      create function public.is_admin() returns boolean language sql as $$select coalesce(current_setting('test.admin',true),'false') = 'true'$$;
      create schema storage;
      create table storage.buckets(id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
      create table storage.objects(bucket_id text, name text);
      create function storage.foldername(n text) returns text[] language sql immutable as $$select (string_to_array(n,'/'))[1:cardinality(string_to_array(n,'/'))-1]$$;
      alter table storage.objects enable row level security;
      grant usage on schema public, storage to anon, authenticated;`);
    const schema = fs.readFileSync('supabase_schema.sql', 'utf8');
    for (const name of ['hr_jobs', 'job_applications']) {
      await db.exec(schema.match(new RegExp('create table if not exists public\\.' + name + ' \\([\\s\\S]*?\\n\\);'))[0]);
    }
    await db.exec(`alter table public.job_applications add column user_id uuid, add column job_id uuid;
      alter table public.hr_jobs add column application_requirements jsonb not null default '{}';
      alter table public.hr_jobs enable row level security;
      create policy "Admins can manage jobs" on public.hr_jobs for all to authenticated using (public.is_admin()) with check (public.is_admin());
      grant insert, update, delete on public.hr_jobs to authenticated;
      grant select on public.job_applications to authenticated;`);
    await db.exec(fs.readFileSync('migrations/20261103_listing_expiry.sql', 'utf8'));
    await db.exec(fs.readFileSync('migrations/20261124_employer_portal.sql', 'utf8'));
    await db.exec(`grant select (id, title, company, created_at) on public.hr_jobs to anon, authenticated;`);
    const migration = fs.readFileSync('migrations/20261202_company_logos.sql', 'utf8');
    await db.exec(migration);
    await db.exec(migration); // re-runnable
    await db.exec(`grant select, insert, delete on storage.objects to authenticated;
      insert into auth.users values ('${A}','owner@acme.in',now(),null), ('${B}','owner@beta.in',now(),null),
        ('${C}','new@unverified.in',null,null), ('${U}','candidate@mail.in',now(),null), ('${S}','staff@kompetenzen.in',now(),null);`);

    const bucket = (await db.query(`select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'company-logos'`)).rows[0];
    assert.deepEqual(bucket, { public: true, file_size_limit: 524288, allowed_mime_types: ['image/webp', 'image/png'] });

    const reg = name => db.query(`select public.employer_register($1,'https://acme.in','IT','11-50','Kochi','We build things','Asha Menon','+91 98765 43210',null)`, [name]);
    const job = (over = {}) => JSON.stringify({ title: 'Junior Developer', category: 'tech', job_type: 'full-time', location: 'Kochi',
      description: 'Build and test features with our team of engineers.', expires_on: new Date(Date.now() + 15 * 864e5).toISOString().slice(0, 10), ...over });
    const put = name => db.query(`insert into storage.objects values ('company-logos', $1)`, [name]);
    const setLogo = path => db.query('select public.employer_set_logo($1) as old', [path]).then(r => r.rows[0].old);

    // Uploading needs a registered company, and only into the account's own folder.
    await as(U);
    await fails(put(`${U}/logo.webp`), /row-level security/);
    await as(A);
    await fails(put(`${A}/logo.webp`), /row-level security/, 'not registered yet');
    await reg('Acme Technologies');
    await put(`${A}/first.webp`);
    await fails(put(`${B}/logo.webp`), /row-level security/);
    await fails(put('staff/logo.webp'), /row-level security/);
    await fails(put('logo.webp'), /row-level security/);
    await as(B);
    await reg('Beta Labs');
    await put(`${B}/beta.png`);

    // employer_set_logo takes only a file the company uploaded into its own folder.
    await as('', 'anon');
    await fails(setLogo(`${A}/first.webp`), /permission denied/);
    await as(C);
    await fails(setLogo(`${C}/first.webp`), /verify your email/);
    await as(U);
    await fails(setLogo(`${U}/first.webp`), /Register your company/);
    await as(A);
    await fails(setLogo(`${B}/beta.png`), /did not upload/, 'another company\'s file');
    await fails(setLogo(`${A}/missing.webp`), /did not upload/, 'a file that was never uploaded');
    await fails(setLogo('https://evil.example/logo.png'), /did not upload/);
    await fails(setLogo(`${A}/../${B}/beta.png`), /did not upload/);
    await fails(db.query(`update public.employer_companies set logo_path = 'x'`), /permission denied/);
    // A pending company can already add its logo.
    assert.equal(await setLogo(`${A}/first.webp`), null, 'no earlier logo to delete');

    // Staff approve; the company's listings carry its logo, also the ones posted later.
    await as(S, 'authenticated', true);
    const list = (await db.query(`select public.admin_employer_list(null) as l`)).rows[0].l;
    const acme = list.find(c => c.name === 'Acme Technologies');
    assert.equal(acme.logo_path, `${A}/first.webp`);
    await db.query(`select public.admin_employer_review($1, 'approved')`, [acme.id]);
    await as(A);
    const first = (await db.query('select public.employer_post_job($1) as id', [job()])).rows[0].id;
    await as('', 'anon');
    assert.deepEqual((await db.query('select title, company_logo from public.hr_jobs')).rows,
      [{ title: 'Junior Developer', company_logo: `${A}/first.webp` }], 'visitors can read the logo');

    // A new logo replaces the old one everywhere and hands back the old file for deleting.
    await as(A);
    await put(`${A}/second.png`);
    assert.equal(await setLogo(`${A}/second.png`), `${A}/first.webp`);
    await db.query('select public.employer_post_job($1)', [job({ title: 'Tester' })]);
    await as('', 'anon');
    assert.deepEqual((await db.query('select distinct company_logo from public.hr_jobs')).rows, [{ company_logo: `${A}/second.png` }]);
    // Saving the same logo again returns nothing to delete.
    await as(A);
    assert.equal(await setLogo(`${A}/second.png`), null);
    // Editing a listing keeps its logo.
    await db.query('select public.employer_update_job($1,$2)', [first, job({ title: 'Junior Developer (Kochi)' })]);
    await as('', 'anon');
    assert.equal((await db.query('select company_logo from public.hr_jobs where id = $1', [first])).rows[0].company_logo, `${A}/second.png`);

    // Removing it clears the company and every listing.
    await as(A);
    assert.equal(await setLogo(null), `${A}/second.png`);
    await as('', 'anon');
    assert.deepEqual((await db.query('select distinct company_logo from public.hr_jobs')).rows, [{ company_logo: null }]);

    // A company deletes only its own files; it cannot see another's.
    await as(A);
    assert.deepEqual((await db.query(`select name from storage.objects order by name`)).rows.map(r => r.name), [`${A}/first.webp`, `${A}/second.png`]);
    await db.query(`delete from storage.objects where bucket_id = 'company-logos'`);
    assert.equal((await db.query(`select name from storage.objects`)).rows.length, 0, 'Acme deleted its files');
    await as(B);
    assert.deepEqual((await db.query(`select name from storage.objects`)).rows.map(r => r.name), [`${B}/beta.png`], 'Acme deleted only its own');

    // Ten files at most in a company's folder.
    await as(A);
    for (let i = 0; i < 10; i++) await put(`${A}/logo${i}.webp`);
    await fails(put(`${A}/logo10.webp`), /row-level security/);

    // Staff upload into staff/ and can put any such logo on a listing, but never a web address.
    await as(S, 'authenticated', true);
    await put('staff/client.webp');
    await fails(put(`${S}/client.webp`), /row-level security/);
    const staffJob = (await db.query(`insert into public.hr_jobs (title, company, company_logo) values ('Analyst', 'Client Co', 'staff/client.webp') returning id`)).rows[0].id;
    await fails(db.query(`update public.hr_jobs set company_logo = 'https://evil.example/x.png' where id = $1`, [staffJob]), /company_logo_check/);
    await fails(db.query(`update public.hr_jobs set company_logo = 'staff/../x.webp' where id = $1`, [staffJob]), /company_logo_check/);
    await fails(db.query(`update public.hr_jobs set company_logo = 'staff/x.svg' where id = $1`, [staffJob]), /company_logo_check/);

    // Staff take a company's logo down: gone from the company and its listings, and the file is named for deleting.
    await as(A);
    await setLogo(`${A}/logo3.webp`);
    await as(B);
    await fails(db.query('select public.admin_employer_remove_logo($1)', [acme.id]), /Admin access/);
    await as(S, 'authenticated', true);
    assert.equal((await db.query('select public.admin_employer_remove_logo($1) as old', [acme.id])).rows[0].old, `${A}/logo3.webp`);
    assert.equal((await db.query('select logo_path from public.employer_companies where id = $1', [acme.id])).rows[0].logo_path, null);
    assert.deepEqual((await db.query(`select distinct company_logo from public.hr_jobs where company = 'Acme Technologies'`)).rows, [{ company_logo: null }]);
    assert.equal((await db.query(`select company_logo from public.hr_jobs where id = $1`, [staffJob])).rows[0].company_logo, 'staff/client.webp', 'staff listings untouched');
    await fails(db.query('select public.admin_employer_remove_logo($1)', ['00000000-0000-0000-0000-000000000999']), /not found/);

    const actions = (await db.query('select action from public.employer_events order by id')).rows.map(r => r.action);
    for (const a of ['logo_updated', 'logo_removed', 'logo_removed_by_staff']) assert.ok(actions.includes(a), a);
  } finally {
    await db.close();
  }
});

test('pages read the logo column and build its address only from a bucket path', async () => {
  const config = fs.readFileSync('supabase-config.js', 'utf8');
  const fn = config.match(/function companyLogoUrl\(path\) \{[\s\S]*?\n\}/)[0];
  const companyLogoUrl = new Function('SUPABASE_URL', fn + '; return companyLogoUrl;')('https://x.supabase.co');
  assert.equal(companyLogoUrl('staff/abc-1.webp'), 'https://x.supabase.co/storage/v1/object/public/company-logos/staff/abc-1.webp');
  for (const bad of ['', null, undefined, 'https://evil.example/a.png', 'javascript:alert(1)', 'staff/../a.webp', 'a.webp', 'staff/a.svg', 'staff/a b.png'])
    assert.equal(companyLogoUrl(bad), '', String(bad));

  for (const page of ['jobs.html', 'internships.html', 'job-portal.html']) {
    const html = fs.readFileSync(page, 'utf8');
    assert.match(html, /hr_jobs\?select=[^'"&]*company_logo/, page + ' asks for the logo');
    assert.ok(html.includes('companyLogoUrl('), page + ' builds the address with the shared check');
  }
  const details = fs.readFileSync('job-details.html', 'utf8');
  assert.ok(details.includes(".select('company_logo')") && details.includes('companyLogoUrl(job.companyLogo)'));

  const employer = fs.readFileSync('employer.html', 'utf8');
  assert.ok(employer.includes("rpc('employer_set_logo'"));
  assert.ok(employer.includes('CompanyLogo.upload(supabaseClient, user.id, blob)'), 'companies upload into their own folder');
  const admin = fs.readFileSync('admin.html', 'utf8');
  assert.ok(admin.includes("company_logo: data.companyLogo || null"));
  assert.ok(admin.includes("CompanyLogo.upload(supabaseClient, 'staff', blob)"));
  assert.ok(admin.includes("rpc('admin_employer_remove_logo'"));

  const { jobPosting } = await import('../functions/job-details.js');
  const posting = jobPosting({ id: '1', title: 'Analyst', company: 'Acme', company_logo: 'staff/acme.webp', description: 'x' }, 'https://www.kompetenzen.in/job-details?id=1');
  assert.equal(posting.hiringOrganization.logo, 'https://lmimmujaqznybtcinwdo.supabase.co/storage/v1/object/public/company-logos/staff/acme.webp');
  assert.equal(jobPosting({ id: '1', title: 'Analyst', company_logo: 'https://evil.example/x.png' }, 'u').hiringOrganization.logo, undefined);
});

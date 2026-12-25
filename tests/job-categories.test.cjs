const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

const win = {};
vm.runInNewContext(read('js/job-categories.js'), { window: win, Object });

test('listing categories are unique, safe values and cover the ones already in use', () => {
  const values = win.JOB_CATEGORIES.map(c => c[0]);
  assert.equal(new Set(values).size, values.length);
  for (const [value, name, short] of win.JOB_CATEGORIES) { assert.match(value, /^[a-z-]{1,30}$/); assert.ok(name && short); }
  for (const v of ['tech', 'hr', 'sales']) assert.ok(values.includes(v));
});

test('the pages that name categories load the shared list', () => {
  for (const p of ['admin.html', 'jobs.html', 'internships.html']) assert.match(read(p), /src="js\/job-categories\.js"/, p);
});

test('the applicants list filters by and counts every category', async t => {
  let PGlite;
  try { ({ PGlite } = require('../tmp/matching-tests/node_modules/@electric-sql/pglite')); } catch { return t.skip('PGlite not installed'); }
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated;
    create function public.is_admin() returns boolean language sql as $$select true$$;
    create table hr_jobs (id int, title text, company text, job_type text, category text);
    create table candidate_profiles (user_id int, career_stage text, challenge_codes text[], challenge_other text);
    create table job_applications (id int, job_id int, user_id int, name text, email text, whatsapp text, job_role text, created_at timestamptz default now());
    insert into hr_jobs values (1, 'Accountant', 'A', 'full-time', 'finance'), (2, 'Developer', 'B', 'full-time', 'tech');
    insert into job_applications (id, job_id, name) values (1, 1, 'One'), (2, 1, 'Two'), (3, 2, 'Three'), (4, null, 'Four');`);
  await db.exec(read('migrations/20261225_applicants_all_categories.sql'));
  const call = async c => (await db.query('select public.admin_all_applicants(p_category => $1) r', [c])).rows[0].r;
  const all = await call(null);
  assert.equal(all.total, 4);
  assert.deepEqual(all.fields, { tech: 1, hr: 0, sales: 0, finance: 2 });
  assert.equal((await call('finance')).total, 2);
  await assert.rejects(call("x'; drop"), /Invalid applicant query/);
  await db.close();
});

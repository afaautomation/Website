const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');

const read = f => fs.readFileSync(f, 'utf8');

test('the HR console shows every enquiry form in its Enquiries section', () => {
  const admin = read('admin.html');
  const script = read('js/admin-enquiries.js');
  for (const id of ['tab-btn-enquiries', 'panel-enquiries', 'enq-counter-badge', 'enq-sheet', 'enq-download'])
    assert.ok(admin.includes(`id="${id}"`), id);
  assert.ok(admin.indexOf('src="js/admin-enquiries.js"') > 0 && admin.indexOf('src="js/admin-enquiries.js"') < admin.indexOf('src="js/staff-gate.js"'),
    'loaded before the staff gate, which calls renderLeads() after sign-in');
  // Every public form that saves an enquiry is listed.
  for (const table of ['consultation_requests', 'course_enrollments', 'dyf_seat_requests', 'genai_enquiries'])
    assert.ok(script.includes(`'${table}'`), table);
  assert.doesNotMatch(script, /innerHTML|insertAdjacentHTML|outerHTML/, 'what people typed is shown as text');
  assert.ok(script.includes('window.renderLeads = load') && script.includes('window.clearLeads = clear'));
  assert.ok(read('js/staff-gate.js').includes('window.clearLeads?.()'), 'locking the console drops the loaded enquiries');
});

test('only staff can read the enquiry tables', () => {
  for (const [file, table] of [['migrations/20261028_consultation_requests.sql', 'consultation_requests'],
    ['migrations/20261030_dyf_seat_requests.sql', 'dyf_seat_requests'], ['migrations/20261030_genai_enquiries.sql', 'genai_enquiries']]) {
    const sql = read(file).replace(/\s+/g, ' ');
    assert.match(sql, new RegExp(`on public\\.${table} for select to authenticated using \\(public\\.is_admin\\(\\)\\)`), table);
  }
  const schema = read('supabase_schema.sql').replace(/\s+/g, ' ');
  assert.match(schema, /"Admins can view enrollments" on public\.course_enrollments for select using \(public\.is_admin\(\)\)/);
  assert.doesNotMatch(schema, /create policy "Public can view enrollments"/);
});

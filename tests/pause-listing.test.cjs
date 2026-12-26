const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const admin = fs.readFileSync('admin.html', 'utf8');
const start = admin.indexOf('async function savePauseToCloud');
const source = admin.slice(start, admin.indexOf('// Expiry dates are the last day', start));

function setup({ status = 'approved', saved = [{ id: 'j1' }] } = {}) {
  const updates = [];
  const supabaseClient = { from: table => table === 'employer_companies'
    ? { select: () => ({ eq: () => ({ single: async () => ({ data: { status }, error: null }) }) }) }
    : { update: row => ({ eq: (_, id) => ({ select: async () => { updates.push({ id, ...row }); return { data: saved, error: null }; } }) }) } };
  const ctx = vm.createContext({ isSupabaseConfigured: () => true, supabaseClient, escapeHtml: String });
  vm.runInContext(source, ctx);
  return { ctx, updates };
}

test('pausing hides a listing and resuming shows it again', async () => {
  const { ctx, updates } = setup();
  await ctx.savePauseToCloud({ id: 'j1' }, true);
  await ctx.savePauseToCloud({ id: 'j1' }, false);
  assert.deepEqual(updates, [{ id: 'j1', paused: true, held: true }, { id: 'j1', paused: false, held: false }]);
  assert.match(ctx.pauseButton({ id: 'j1', paused: false }), /Pause vacancy/);
  assert.match(ctx.pauseButton({ id: 'j1', paused: true }), /Resume vacancy/);
});

test('resuming a listing of a company that is not approved keeps it hidden', async () => {
  for (const [status, held] of [['approved', false], ['suspended', true]]) {
    const { ctx, updates } = setup({ status });
    await ctx.savePauseToCloud({ id: 'j1', employerId: 'c1' }, false);
    assert.deepEqual(updates, [{ id: 'j1', paused: false, held }]);
  }
});

test('a pause that saved nothing is reported', async () => {
  const { ctx } = setup({ saved: [] });
  await assert.rejects(ctx.savePauseToCloud({ id: 'j1' }, true), /not saved/);
});

test('the pause button is not mistaken for the notify-candidates button', () => {
  assert.doesNotMatch(setup().ctx.pauseButton({ id: 'j1' }), /draft-notify/);
});

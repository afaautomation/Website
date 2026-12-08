// Regression tests for the 2026-12-08 security review (see SECURITY.md and migrations/20261208_security_fixes.sql).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const root = path.join(__dirname, '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
const load = rel => import(pathToFileURL(path.join(root, rel)).href);

test('HTML escaping used inside attributes escapes quotes on every page', () => {
  for (const page of ['admin.html', 'marketing.html', 'jobs.html', 'internships.html', 'job-details.html']) {
    const html = read(page);
    // textContent -> innerHTML leaves " and ' as they are, so a value could close title="..." and add onmouseover=
    assert.doesNotMatch(html, /function escapeHtml\([^)]*\)\s*\{\s*const div = document\.createElement\('div'\);\s*div\.textContent/, page);
    for (const [, body] of html.matchAll(/function escapeHtml\([^)]*\)\s*\{([\s\S]*?)\n\s*\}/g)) {
      assert.match(body, /&quot;/, page + ' escapes "');
      assert.match(body, /&#0?39;/, page + " escapes '");
    }
  }
  // Behaviour of the admin console's helper
  const src = read('admin.html').match(/function escapeHtml\(str\) \{[\s\S]*?\n\s*\}/)[0];
  const escapeHtml = new Function(src + '; return escapeHtml;')();
  assert.equal(escapeHtml('x" onmouseover="alert(1)'), 'x&quot; onmouseover=&quot;alert(1)');
  assert.equal(escapeHtml("<img src=x onerror='a'>&"), '&lt;img src=x onerror=&#39;a&#39;&gt;&amp;');
  assert.equal(escapeHtml(null), '');
});

test('links taken from the database must be web addresses before they become href', () => {
  assert.match(read('job-details.html'), /if \(job\.applyUrl && \/\^https\?:\\\/\\\/\/i\.test\(job\.applyUrl\)\)/);
  assert.match(read('admin.html'), /\/\^https\?:\\\/\\\/\/i\.test\(job\.applyUrl \|\| ''\) \? `<a class="apply-link"/);
  assert.match(read('marketing.html'), /\['http:', 'https:'\]\.includes\(new URL\(slide\.link, location\.href\)\.protocol\)/);
});

test('staff access requires a confirmed email in every migration that defines is_admin()', () => {
  const dir = path.join(root, 'migrations');
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.sql') && f >= '20261014');
  let seen = 0;
  for (const f of files) {
    for (const [def] of read('migrations/' + f).matchAll(/create or replace function public\.is_admin\(\)[\s\S]*?\$\$;/gi)) {
      seen++;
      assert.match(def, /email_confirmed_at is not null/, f);
      assert.match(def, /banned_until/, f);
    }
  }
  assert.ok(seen >= 3, 'expected is_admin() definitions to check');
  const fix = read('migrations/20261208_security_fixes.sql');
  assert.match(fix, /hr_jobs_apply_url_web/);
  assert.match(fix, /apply_url \~\* '\^https\?:\/\/'/);
});

test('sameSecret compares in constant time and never accepts an empty secret', async () => {
  const { sameSecret } = await load('supabase/functions/_shared/secret.mjs');
  assert.equal(sameSecret('abc123', 'abc123'), true);
  assert.equal(sameSecret('abc124', 'abc123'), false);
  assert.equal(sameSecret('abc12', 'abc123'), false);
  assert.equal(sameSecret('', ''), false);
  assert.equal(sameSecret(null, ''), false);
  assert.equal(sameSecret(undefined, 'abc'), false);
  assert.match(read('supabase/functions/notification-worker/index.ts'), /sameSecret\(request\.headers\.get\('x-worker-secret'\),env\('NOTIFICATION_WORKER_SECRET'\)\)/);
});

test('with EDGE_PROXY_SECRET set, WhatsApp codes are sent only for calls through the website proxy', async () => {
  const { whatsappOtpHandler } = await load('supabase/functions/whatsapp-otp/handler.mjs');
  const values = { SUPABASE_URL: 'https://db.example.test', SUPABASE_SERVICE_ROLE_KEY: 'k', WHATSAPP_PHONE_NUMBER_ID: '1', WHATSAPP_ACCESS_TOKEN: 't', EDGE_PROXY_SECRET: 'proxy-secret-value' };
  const calls = [];
  const handler = whatsappOtpHandler({ env: k => values[k] || '', code: () => '123456',
    fetcher: async url => { calls.push(url); return new Response(JSON.stringify(url.includes('issue_phone_otp') ? 'ok' : {}), { status: 200 }); } });
  const req = headers => new Request('https://fn.example.test', { method: 'POST',
    headers: { 'x-forwarded-for': '198.51.100.' + Math.floor(Math.random() * 250), ...headers }, body: JSON.stringify({ phone: '+919876543210' }) });

  // Direct call to supabase.co with a forged X-Forwarded-For: refused before any database or WhatsApp call
  for (const headers of [{}, { 'x-kz-proxy-secret': 'wrong' }, { 'x-kz-proxy-secret': '' }]) {
    assert.equal((await handler(req(headers))).status, 403);
  }
  assert.equal(calls.length, 0);
  // Through the proxy
  assert.equal((await handler(req({ 'x-kz-proxy-secret': 'proxy-secret-value' }))).status, 200);
  assert.equal(calls.length, 2);
  // Browser preflight still answered
  const pre = await handler(new Request('https://fn.example.test', { method: 'OPTIONS', headers: { origin: 'https://kompetenzen.pages.dev' } }));
  assert.equal(pre.status, 204);
});

test('the /sb proxy adds the Edge Function secret for functions only and never forwards a visitor-supplied one', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => { calls.push({ url: String(url), init }); return new Response('ok'); });
  const { onRequest } = await load('functions/sb/[[path]].js');
  const env = { EDGE_PROXY_SECRET: 'proxy-secret-value' };
  const forged = { 'x-kz-proxy-secret': 'forged', 'cf-connecting-ip': '203.0.113.7' };
  await onRequest({ request: new Request('https://kompetenzen.in/sb/functions/v1/whatsapp-otp', { method: 'POST', body: '{}', headers: forged }), env });
  await onRequest({ request: new Request('https://kompetenzen.in/sb/rest/v1/hr_jobs?select=id', { headers: forged }), env });
  await onRequest({ request: new Request('https://kompetenzen.in/sb/functions/v1/whatsapp-otp', { method: 'POST', body: '{}', headers: forged }) });
  assert.equal(calls[0].init.headers.get('x-kz-proxy-secret'), 'proxy-secret-value');
  assert.equal(calls[1].init.headers.get('x-kz-proxy-secret'), null);
  assert.equal(calls[2].init.headers.get('x-kz-proxy-secret'), null);
});

test('response headers: no wildcard CORS, HSTS preload, script-src policy, security.txt', () => {
  const headers = read('_headers').split(/\r?\n/).filter(l => !l.trim().startsWith('#')).join('\n');
  // Cloudflare's _headers parser: comments must not sit inside a rule block (indented under a path)
  assert.doesNotMatch(read('_headers'), /^[ \t]+#/m);
  assert.match(headers, /^\s*! Access-Control-Allow-Origin\s*$/m);
  assert.doesNotMatch(headers, /Access-Control-Allow-Origin:\s*\*/);
  assert.match(headers, /Strict-Transport-Security: max-age=63072000; includeSubDomains; preload/);
  const csp = headers.match(/Content-Security-Policy-Report-Only: (.+)/)[1];
  for (const d of ['default-src', 'script-src', 'connect-src', 'frame-src', 'object-src \'none\'', 'base-uri', 'frame-ancestors'])
    assert.ok(csp.includes(d), d);
  // Every external script the pages load is allowed by script-src
  const scriptSrc = csp.match(/script-src ([^;]+)/)[1];
  for (const page of fs.readdirSync(root).filter(f => f.endsWith('.html'))) {
    for (const [, host] of read(page).matchAll(/<script[^>]*\bsrc="(https:\/\/[^/"]+)/g))
      assert.ok(scriptSrc.includes(host), `${page}: ${host} missing from script-src`);
  }
  const txt = read('.well-known/security.txt');
  assert.match(txt, /^Contact: mailto:/m);
  const expires = new Date(txt.match(/^Expires: (.+)$/m)[1]);
  assert.ok(expires > new Date(), 'security.txt has expired: renew the Expires date');
  assert.match(read('scripts/build-pages.cjs'), /PUBLIC_DIRS = \[[^\]]*'\.well-known'/);
});

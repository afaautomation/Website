/**
 * Supabase Configuration & Helper Functions
 * Kompetenzen Website
 * 
 * Replace YOUR_SUPABASE_URL and YOUR_SUPABASE_ANON_KEY below with your actual
 * credentials from https://supabase.com (Project Settings -> API).
 */

const SUPABASE_DIRECT_URL = "https://lmimmujaqznybtcinwdo.supabase.co";
// Some Indian internet providers block *.supabase.co. On the live site the browser goes
// through kompetenzen.in/sb/* instead (functions/sb/[[path]].js); local dev has no Pages
// Functions, so it keeps the direct URL. Any *.pages.dev address is a Pages deployment of this
// site (whatever the project is called), so it has the /sb proxy too.
const SUPABASE_URL = (typeof window !== 'undefined' && /^(www\.)?(kompetenzen\.in|kompetenzentech\.com)$|\.pages\.dev$/.test(window.location.hostname))
  ? window.location.origin + '/sb'
  : SUPABASE_DIRECT_URL;
const SUPABASE_ANON_KEY = "sb_publishable_3Sq9ZteA_RLrGgP-nSx1gA_zncBTMdG";

// Candidates (students, job seekers) and employers have separate accounts and separate sign-ins.
// The employer portal loads this file with data-auth-scope="employer" and keeps its sign-in under its
// own name, so signing in on one side never signs anyone in on the other. The database enforces the
// same split (migrations/20261204_separate_employer_accounts.sql).
const AUTH_SCOPE = (typeof document !== 'undefined' && document.currentScript && document.currentScript.dataset &&
  document.currentScript.dataset.authScope === 'employer') ? 'employer' : 'candidate';
// supabase-js names the saved session after the URL's hostname; the candidate side keeps the original
// name so visitors who signed in before the /sb switch stay signed in.
const AUTH_STORAGE_KEY = AUTH_SCOPE === 'employer' ? 'kz-employer-auth-token' : 'sb-lmimmujaqznybtcinwdo-auth-token';

// Photos published from the marketing console before the move to kompetenzen.in were saved with the old
// address (kompetenzentech.com/sb/...), which no longer answers. Those files are in the same storage, so
// they are loaded through this site's own /sb address instead.
function mediaUrl(value) {
  return typeof value === 'string' ? value.replace(/^https?:\/\/(?:www\.)?kompetenzentech\.com\/sb\//i, SUPABASE_URL + '/') : value;
}

let supabaseClient = null;

function initializeSupabaseClient() {
  if (supabaseClient) return;
  if (typeof supabase !== 'undefined' && SUPABASE_URL !== "YOUR_SUPABASE_URL" && SUPABASE_ANON_KEY !== "YOUR_SUPABASE_ANON_KEY") {
    supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { storageKey: AUTH_STORAGE_KEY }
    });
  }
}

initializeSupabaseClient();

/**
 * Helper to check if Supabase is active
 */
function isSupabaseConfigured() {
  return supabaseClient !== null;
}

// A listing's company logo (hr_jobs.company_logo) is a file in the public "company-logos" bucket.
// Returns its address, or '' for no logo or anything that is not such a path.
function companyLogoUrl(path) {
  return typeof path === 'string' && /^[A-Za-z0-9_-]{1,64}\/[A-Za-z0-9_-]{1,80}\.(webp|png)$/.test(path)
    ? SUPABASE_URL + '/storage/v1/object/public/company-logos/' + path
    : '';
}

/**
 * ===== Shared Auth Helpers (Supabase Auth) =====
 * Used by js/auth-modal.js and the inline auth implementations
 * on index.html and job-details.html.
 */

// WhatsApp-number login. Supabase issues and checks the OTP; the send-sms-hook Edge Function
// delivers it on WhatsApp. shouldCreateUser:false keeps login from creating accounts.
async function supabaseSendLoginOtp(phone) {
  const { error } = await supabaseClient.auth.signInWithOtp({ phone, options: { shouldCreateUser: false } });
  if (error) throw error;
}

async function supabaseVerifyLoginOtp(phone, code) {
  const { data, error } = await supabaseClient.auth.verifyOtp({ phone, token: code, type: 'sms' });
  if (error) throw error;
  const user = data.user;
  const meta = (user && user.user_metadata) || {};
  return {
    id: user.id,
    name: meta.name || 'Candidate',
    email: user.email || '',
    phone: meta.phone || (user.phone ? '+' + user.phone : phone),
    authType: 'WhatsApp OTP Login'
  };
}

// fetch() rejects only when no response arrives; browsers word that as
// "Load failed" (Safari) or "Failed to fetch" (Chrome), which means nothing to visitors.
const NETWORK_ERROR_MESSAGE = 'Could not reach our server. Check your internet connection (or try Wi-Fi / mobile data) and retry.';

async function postToFunction(name, body) {
  try {
    return await fetch(SUPABASE_URL + '/functions/v1/' + name, {
      method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SUPABASE_ANON_KEY },
      body: JSON.stringify(body)
    });
  } catch (e) {
    throw new Error(NETWORK_ERROR_MESSAGE);
  }
}

async function supabaseSendWhatsAppOtp(phone) {
  const response = await postToFunction('whatsapp-otp', { phone });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.sent) throw new Error(result?.error || 'Could not send the WhatsApp code. Please retry shortly.');
  return result;
}

async function supabasePhoneSignUp(name, email, password, phone, code) {
  const response = await postToFunction('phone-signup', { name, email, password, phone, code });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.session) throw new Error(result?.error || 'Phone signup is unavailable. Please retry shortly.');
  const { data, error } = await supabaseClient.auth.setSession(result.session);
  if (error || !data.session) throw new Error('Could not save your sign-in session. Please retry.');
  return data;
}

// Where to go after a sign-in started on this page (e.g. a job's apply link).
// Saved with a timestamp and always replaced by the next sign-in attempt, so an
// abandoned sign-in (Google page closed, email link opened much later) cannot
// redirect the visitor into a job application days afterwards.
const PENDING_AUTH_REDIRECT_KEY = 'kompetenzen_pending_auth_redirect';
const PENDING_AUTH_REDIRECT_MAX_AGE_MS = 30 * 60 * 1000;

// Only pages of this website may be a sign-in destination. Links such as
// page#auth-redirect=javascript:... or =https://another.site would otherwise run
// script in, or send, a visitor who has just signed in. Returns the URL or null.
function safeAuthRedirect(url) {
  if (typeof url !== 'string') return null;
  const value = url.trim();
  // Browsers ignore tabs and newlines inside a URL, so "java\tscript:" must not pass.
  if (!value || value.length > 2000 || /[\u0000-\u001f\u007f\\]/.test(value)) return null;
  const origin = (typeof window !== 'undefined' && window.location && window.location.origin) || '';
  if (origin && (value === origin || value.indexOf(origin + '/') === 0)) return value;
  // Otherwise it must be a path on this site: no scheme (https:, javascript:, data:) and no //host.
  if (/^[a-z][a-z0-9+.-]*:/i.test(value) || value.indexOf('//') === 0) return null;
  return value;
}

function savePendingAuthRedirect(url) {
  url = safeAuthRedirect(url);
  try {
    if (url) localStorage.setItem(PENDING_AUTH_REDIRECT_KEY, JSON.stringify({ url, at: Date.now() }));
    else localStorage.removeItem(PENDING_AUTH_REDIRECT_KEY);
  } catch (e) {}
}

// Returns the saved redirect once, or null if there is none or it has expired.
function takePendingAuthRedirect() {
  try {
    const raw = localStorage.getItem(PENDING_AUTH_REDIRECT_KEY);
    localStorage.removeItem(PENDING_AUTH_REDIRECT_KEY);
    const saved = raw && JSON.parse(raw);
    const fresh = saved && typeof saved.url === 'string' && Date.now() - saved.at < PENDING_AUTH_REDIRECT_MAX_AGE_MS;
    return fresh ? safeAuthRedirect(saved.url) : null;
  } catch (e) {
    return null;
  }
}

async function supabaseSignInWithGoogle(redirectUrl) {
  savePendingAuthRedirect(redirectUrl);
  const { error } = await supabaseClient.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: window.location.href }
  });
  if (error) throw error;
}

/**
 * Extracts access_token and refresh_token from URL hash if returning from OAuth / Email Confirmation.
 */
function extractTokenFromHash() {
  try {
    if (typeof window !== 'undefined' && window.location.hash && window.location.hash.includes('access_token=')) {
      const hash = window.location.hash.replace(/^#/, '');
      const params = new URLSearchParams(hash);
      return {
        accessToken: params.get('access_token'),
        refreshToken: params.get('refresh_token'),
        type: params.get('type')
      };
    }
  } catch (e) {}
  return null;
}

/**
 * Immediately parses and persists Auth session from URL hash on script load.
 */
(function syncOAuthHashImmediately() {
  // This page owns invitation/recovery handling; avoid competing session setup.
  if (/\/admin-password(?:\.html)?\/?$/.test(window.location.pathname)) return;
  const tokens = extractTokenFromHash();
  if (tokens && tokens.type === 'invite') {
    window.location.replace(new URL('admin-password.html', window.location.href).pathname + window.location.hash);
    return;
  }
  if (tokens && tokens.accessToken && tokens.type === 'recovery') {
    // Password-reset link: sign in with the link's session, then ask for a new password.
    history.replaceState(null, '', window.location.pathname + window.location.search);
    const sessionReady = (supabaseClient && tokens.refreshToken)
      ? supabaseClient.auth.setSession({ access_token: tokens.accessToken, refresh_token: tokens.refreshToken }).catch(() => {})
      : Promise.resolve();
    showPasswordRecoveryForm(sessionReady);
    return;
  }
  if (tokens && tokens.accessToken && AUTH_SCOPE === 'employer') {
    // Employer email-confirmation link: sign in on the portal only. No candidate details are saved
    // and no candidate redirect (such as a job application) is followed.
    history.replaceState(null, '', window.location.pathname + window.location.search);
    if (supabaseClient && tokens.refreshToken) {
      supabaseClient.auth.setSession({ access_token: tokens.accessToken, refresh_token: tokens.refreshToken }).catch(() => {});
    }
    return;
  }
  if (tokens && tokens.accessToken) {
    try {
      localStorage.setItem('token', tokens.accessToken);
      localStorage.setItem('access_token', tokens.accessToken);
      const parts = tokens.accessToken.split('.');
      if (parts.length === 3) {
        const payload = JSON.parse(atob(parts[1]));
        const meta = payload.user_metadata || {};
        const isGoogle = (meta.provider === 'google' || (payload.app_metadata && payload.app_metadata.provider === 'google'));
        const userObj = {
          name: meta.name || meta.full_name || (payload.email ? payload.email.split('@')[0] : 'Candidate'),
          email: payload.email || '',
          phone: meta.phone || '',
          authType: isGoogle ? 'Google Auth' : 'Email Signup',
          loginTime: new Date().toISOString()
        };
        localStorage.setItem('kompetenzen_google_user', JSON.stringify(userObj));
        localStorage.setItem('kompetenzen_user', JSON.stringify(userObj));
        localStorage.setItem('user', JSON.stringify(userObj));
      }

      if (supabaseClient && tokens.refreshToken) {
        supabaseClient.auth.setSession({
          access_token: tokens.accessToken,
          refresh_token: tokens.refreshToken
        }).catch(() => {});
      }

      // Check for pending redirect after email verification
      const pendingRedirect = takePendingAuthRedirect();
      if (pendingRedirect) {
        setTimeout(() => { window.location.href = pendingRedirect; }, 300);
      }
    } catch (e) {}
  }
})();

/**
 * Shown after a password-reset email link: lets the user choose a new password.
 */
function showPasswordRecoveryForm(sessionReady) {
  const render = () => {
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(15,23,42,0.6);display:flex;align-items:center;justify-content:center;padding:16px;';
    overlay.innerHTML =
      '<form style="background:#fff;color:#0f172a;border-radius:16px;padding:24px;width:100%;max-width:380px;font-family:inherit;display:flex;flex-direction:column;gap:10px;">' +
      '<h3 style="margin:0;font-size:1.2rem;">Set a new password</h3>' +
      '<label for="recovery-password" style="font-size:0.85rem;font-weight:600;">New password (min 6 characters)</label>' +
      '<input id="recovery-password" type="password" minlength="6" required autocomplete="new-password" style="padding:10px;border:1px solid #cbd5e1;border-radius:10px;font-size:1rem;">' +
      '<p id="recovery-msg" role="alert" style="margin:0;font-size:0.85rem;min-height:1.2em;"></p>' +
      '<button type="submit" style="padding:11px;border:0;border-radius:999px;background:#1947FF;color:#fff;font-weight:700;cursor:pointer;">Save password</button>' +
      '</form>';
    document.body.appendChild(overlay);
    const form = overlay.querySelector('form'), msg = overlay.querySelector('#recovery-msg');
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const password = overlay.querySelector('#recovery-password').value;
      form.querySelector('button').disabled = true;
      msg.style.color = '#64748b';
      msg.textContent = 'Saving…';
      await Promise.race([sessionReady, new Promise(r => setTimeout(r, 8000))]);
      const { data: current } = await supabaseClient.auth.getSession();
      const { error } = current && current.session
        ? await supabaseClient.auth.updateUser({ password })
        : { error: new Error('This reset link has expired. Please request a new one.') };
      form.querySelector('button').disabled = false;
      msg.style.color = error ? '#B91C1C' : '#15803D';
      msg.textContent = error ? error.message : 'Password updated. You are signed in.';
      if (!error) setTimeout(() => overlay.remove(), 1500);
    });
  };
  if (document.body) render(); else document.addEventListener('DOMContentLoaded', render);
}

async function supabaseGetSessionUser() {
  const { data } = await supabaseClient.auth.getSession();
  if (!data || !data.session || !data.session.user) return null;
  const user = data.session.user;
  const meta = user.user_metadata || {};
  return {
    id: user.id,
    name: meta.name || meta.full_name || user.email,
    email: user.email,
    phone: meta.phone || '',
    authType: (user.app_metadata && user.app_metadata.provider === 'google') ? 'Google Auth' : 'Direct Login'
  };
}

async function supabaseSignOut() {
  try { await supabaseClient.auth.signOut(); } catch (e) {}
}

/**
 * Candidate pages never keep an employer account signed in (for example a sign-in saved on the employer
 * portal before the two were separated). Each account is checked once per browser tab. The database
 * refuses employer accounts on candidate features anyway; this keeps the page from looking signed in.
 */
const EMPLOYER_NOTICE_KEY = 'kz_employer_signed_out';
(function keepEmployerAccountsOut() {
  if (AUTH_SCOPE !== 'candidate' || typeof window === 'undefined' || !supabaseClient || !supabaseClient.auth ||
      typeof supabaseClient.auth.onAuthStateChange !== 'function') return;
  // The staff consoles sign in staff, who are checked by the staff rules instead.
  if (/^\/(admin|marketing)/.test(window.location.pathname || '')) return;
  const checked = new Set();
  supabaseClient.auth.onAuthStateChange((event, session) => {
    const uid = session && session.user && session.user.id;
    if (!uid || checked.has(uid)) return;
    checked.add(uid);
    // Deferred: the auth callback must not call back into the client directly.
    setTimeout(async () => {
      const cacheKey = 'kz_account_kind_' + uid;
      let kind = null;
      try { kind = sessionStorage.getItem(cacheKey); } catch (e) {}
      if (!kind) {
        try {
          const { data, error } = await supabaseClient.rpc('my_account_kind');
          if (error || typeof data !== 'string') return; // offline or an older database: try again next page
          kind = data;
          try { sessionStorage.setItem(cacheKey, kind); } catch (e) {}
        } catch (e) { return; }
      }
      if (kind !== 'employer') return;
      // Only this browser's candidate sign-in ends; the employer portal stays signed in.
      try { await supabaseClient.auth.signOut({ scope: 'local' }); } catch (e) {}
      ['token', 'access_token', 'kompetenzen_user', 'user', 'kompetenzen_google_user', 'kompetenzen_candidate_profile',
        'kompetenzen_last_auth_email', 'kompetenzen_applied_jobs', 'kompetenzen_user_resume_name',
        'kompetenzen_pending_auth_redirect', 'kompetenzen_pending_auth_section'
      ].forEach(k => { try { localStorage.removeItem(k); } catch (e) {} });
      try { sessionStorage.setItem(EMPLOYER_NOTICE_KEY, '1'); } catch (e) {}
      window.location.reload();
    }, 0);
  });
})();

// After that sign-out: say why, once.
(function showEmployerSignedOutNotice() {
  if (AUTH_SCOPE !== 'candidate' || typeof window === 'undefined' || typeof sessionStorage === 'undefined') return;
  try {
    if (!sessionStorage.getItem(EMPLOYER_NOTICE_KEY)) return;
    sessionStorage.removeItem(EMPLOYER_NOTICE_KEY);
  } catch (e) { return; }
  const render = () => {
    const note = document.createElement('div');
    note.setAttribute('role', 'status');
    note.style.cssText = 'position:fixed;left:50%;bottom:20px;transform:translateX(-50%);z-index:2147483000;width:calc(100% - 32px);max-width:460px;' +
      'background:#0f172a;color:#fff;border-radius:14px;padding:14px 44px 14px 16px;font:14px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;box-shadow:0 18px 40px -18px rgba(15,23,42,.6);';
    note.innerHTML = 'You were signed in with an <b>employer account</b>, so we signed you out here. Employer accounts work only on the ' +
      '<a href="/employer" style="color:#93c5fd;">employer portal</a>. To look for jobs, sign up with a different email.' +
      '<button type="button" aria-label="Close" style="position:absolute;top:8px;right:8px;width:30px;height:30px;border:0;border-radius:8px;background:transparent;color:#fff;font-size:20px;line-height:1;cursor:pointer;">&times;</button>';
    note.querySelector('button').addEventListener('click', () => note.remove());
    document.body.appendChild(note);
    setTimeout(() => note.remove(), 15000);
  };
  if (document.body) render(); else document.addEventListener('DOMContentLoaded', render);
})();


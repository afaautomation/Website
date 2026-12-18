// "Say YES" link in matched / not-matched emails. The link carries the application id and a signature only this
// server can make, so a link cannot be guessed or edited to answer for another application.
const APP_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function yesToken(secret, applicationId) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(secret)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const bytes = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode('email-yes:' + String(applicationId).toLowerCase())));
  return [...bytes].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

export async function validYesToken(secret, applicationId, token) {
  if (!secret || !APP_ID.test(String(applicationId)) || !/^[0-9a-f]{32}$/.test(String(token))) return false;
  const expected = await yesToken(secret, applicationId);
  let difference = 0;
  for (let i = 0; i < expected.length; i++) difference |= expected.charCodeAt(i) ^ String(token).charCodeAt(i);
  return difference === 0;
}

// Application id from a queue row's event_key ("<application id>:hr_matched"), or '' for any other key.
export function applicationIdOf(eventKey) {
  const id = String(eventKey || '').split(':')[0];
  return APP_ID.test(id) && /:hr_(matched|not_matched)$/.test(String(eventKey)) ? id.toLowerCase() : '';
}

export async function yesUrl(site, secret, eventKey) {
  const id = applicationIdOf(eventKey);
  if (!id || !secret) return '';
  return `${site}/email-yes?a=${id}&t=${await yesToken(secret, id)}`;
}

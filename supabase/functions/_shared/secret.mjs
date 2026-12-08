// Compares a presented secret with the expected one in constant time, so response timing
// does not reveal how many leading characters were right. An empty expected secret never matches.
export function sameSecret(presented, expected) {
  const a = new TextEncoder().encode(String(presented ?? ''));
  const b = new TextEncoder().encode(String(expected ?? ''));
  if (!b.length || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

// Header the website's /sb proxy (functions/sb/[[path]].js) adds to Edge Function calls.
export const PROXY_SECRET_HEADER = 'x-kz-proxy-secret';

// Cloudflare Pages Function: jobs.kompetenzen.in is only a short address for the job pages on the main site.
// The job portal lives at www.kompetenzen.in/job-portal (with /jobs, /internships and /job-details), so a visit
// to jobs.kompetenzen.in goes there (301). Every other address, including *.pages.dev and localhost, is untouched.

export function redirectTarget(url) {
  if (url.hostname.toLowerCase() !== 'jobs.kompetenzen.in') return null;
  const path = url.pathname === '/' ? '/job-portal' : url.pathname;
  return `https://www.kompetenzen.in${path}${url.search}`;
}

export async function onRequest(context) {
  const target = redirectTarget(new URL(context.request.url));
  if (target) return new Response(null, { status: 301, headers: { Location: target, 'Cache-Control': 'public, max-age=300' } });
  return context.next();
}

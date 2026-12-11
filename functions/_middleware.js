// Cloudflare Pages Function: splits one site across two addresses.
//   jobs.kompetenzen.in   the job portal: /job-portal, /jobs, /internships, /job-details and the profile forms
//   www.kompetenzen.in    everything else
// A page asked for on the wrong address is sent (301) to the right one, so old links and search results keep
// working. *.pages.dev, localhost and any other address are left alone, so previews show every page.

export const JOBS_HOST = 'jobs.kompetenzen.in';
export const MAIN_HOST = 'www.kompetenzen.in';

// Clean addresses (no .html) of the pages that live on the jobs address.
export const JOBS_PAGES = new Set(['/job-portal', '/jobs', '/internships', '/job-details', '/create-profile', '/internship-profile']);
// Pages that live on the main address; asked for on the jobs address they are sent back. Files such as css, js,
// images and the /sb, /api and sitemap paths are not listed, so the jobs pages keep loading them from where they are.
export const MAIN_PAGES = new Set([
  '/', '/index', '/our-story', '/b-school', '/career-consultation', '/course-details', '/data-analytics-course-details',
  '/disclaimer', '/employer', '/enroll', '/finishing-school', '/genai-course-details', '/hr-analytics-course-details',
  '/hr-course-details', '/java-course-details', '/marketing', '/placements', '/privacy', '/sales-engineering-course-details',
  '/talent-hunt', '/tech-school', '/terms', '/admin', '/admin-password'
]);

export function cleanPath(pathname) {
  const p = pathname.replace(/\.html$/i, '').replace(/\/+$/, '');
  return p === '' ? '/' : p;
}

// Returns the address to redirect to, or null to serve the request here.
export function redirectTarget(url) {
  const host = url.hostname.toLowerCase();
  const path = cleanPath(url.pathname);
  if (host === MAIN_HOST || host === 'kompetenzen.in') {
    if (path === '/job-portal') return `https://${JOBS_HOST}/${url.search}`;
    if (JOBS_PAGES.has(path)) return `https://${JOBS_HOST}${path}${url.search}`;
    return null;
  }
  if (host === JOBS_HOST) {
    // The job portal's home page is the bare address; its own /job-portal address is not shown.
    if (path === '/job-portal') return `https://${JOBS_HOST}/${url.search}`;
    if (path !== '/' && MAIN_PAGES.has(path)) return `https://${MAIN_HOST}${path === '/index' ? '/' : path}${url.search}`;
  }
  return null;
}

export async function onRequest(context) {
  const target = redirectTarget(new URL(context.request.url));
  if (target) {
    return new Response(null, { status: 301, headers: { Location: target, 'Cache-Control': 'public, max-age=300' } });
  }
  const url = new URL(context.request.url);
  if (url.hostname.toLowerCase() === JOBS_HOST && cleanPath(url.pathname) === '/' && context.env && context.env.ASSETS) {
    // Serve the job portal page at the bare address without changing it in the browser's address bar.
    return context.env.ASSETS.fetch(new Request(new URL('/job-portal', url), context.request));
  }
  return context.next();
}

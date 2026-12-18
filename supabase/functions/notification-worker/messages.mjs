const PLATFORM = 'Kompetenzen';
export const STATUS_LABELS = {received:'Received',under_review:'Under Review',shortlisted:'Shortlisted',interview:'Interview',selected:'Selected',rejected:'Not Selected'};
export const STATUS_MESSAGES = {
  received:'Your application has been received and is waiting for review.',
  under_review:'The hiring company is currently reviewing your application.',
  shortlisted:'Congratulations! You have been shortlisted. The hiring team will contact you with the next steps.',
  interview:'Your application has moved to the interview stage. The hiring team will contact you with the interview details.',
  selected:'Congratulations! You have been selected for this position by the hiring company. Further details will be shared with you.',
  rejected:'The hiring company has decided not to move forward with your application this time. Keep exploring other openings on Kompetenzen.'
};

// Older queued rows may lack the name or company; fall back to wording that still reads well.
const nameOf = p => String(p.name || '').trim() || 'there';
const companyOf = p => String(p.company || '').trim();
const atCompany = p => companyOf(p) ? ` at ${companyOf(p)}` : '';
// The candidate-facing reason HR sent (one line, no line breaks). Older or missing rows fall back to a plain sentence.
const reasonOf = p => String(p.reason || '').replace(/\s+/g, ' ').trim() || "Some of the skills this role needs aren't clearly reflected in your profile yet.";
// Matched / not-matched emails carry a personal "say YES" link (payload.yes_url, added by the worker) so the reply is
// recorded on the application. Without it (older callers, tests) the wording asks for a typed reply.
const yesUrlOf = p => /^https:\/\/\S+$/.test(String(p.yes_url || '')) ? String(p.yes_url) : '';
const yesLine = (p, withLink, plain) => yesUrlOf(p) ? `${withLink}\n${yesUrlOf(p)}` : plain;
const jobLine = j => [j.title, j.company && `Company: ${j.company}`, j.location && `Location: ${j.location}`, j.experience && `Experience: ${j.experience}`].filter(Boolean);

export function messageFor(payload, site) {
  if (String(payload.event).startsWith('employer_')) return employerMessage(payload, site);
  const url = payload.job_id ? `${site}/job-details.html?id=${encodeURIComponent(payload.job_id)}` : `${site}/jobs.html`;
  const jobUrl = id => `${site}/job-details.html?id=${encodeURIComponent(id)}`;
  const hi = `Hi ${nameOf(payload)},`;
  const keepInformed = 'We will keep you informed of any updates regarding your application through your registered contact details.';
  let subject, body, more = `View the opening: ${url}`;
  switch (payload.event) {
    case 'received':
      subject = `Application submitted: ${payload.title}`;
      body = `${hi}\n\nYour application for ${payload.title}${atCompany(payload)} has been successfully submitted through ${PLATFORM}.\n\nOur recruitment team will carefully review your profile and assess your qualifications against the requirements of the position.\n\nWe will keep you informed of any updates regarding your application and notify you of any further developments in the recruitment process.\n\nThank you for choosing ${PLATFORM} for your career opportunities!`;
      break;
    case 'matched':
      subject = `Good news: your profile matches ${payload.title}`;
      body = `Hey ${nameOf(payload)}! 👋\n\nGood news! Your profile matches the ${payload.title} opportunity${atCompany(payload)}.\n\nOur Career Consultant will connect with you within 48 hours to discuss the next steps.\n\nReady to move forward?\n${yesLine(payload, 'Tap the link below to say YES, and we will connect with you at a convenient time:', 'Reply YES to this email and share a convenient time to connect.')}`;
      more = '';
      break;
    case 'not_matched':
      subject = `Update on your application: ${payload.title}`;
      body = `Hey ${nameOf(payload)}! 👋\n\nThanks for applying for the ${payload.title} role${atCompany(payload)} through ${PLATFORM}!\n\nThis time, it's not quite the right match.\n\n${reasonOf(payload)}\n\nBut hey, this is just one opportunity, not the end of your journey!\n\nWe'll keep your profile with us and reach out when a suitable opportunity comes up.\n\nNeed a little help with your job search? Our Career Consultant is here to help you figure out your next move.\n\nWant some guidance? ${yesLine(payload, "Just tap the link below to say YES! We'll connect with you within 48 hours.", "Just reply YES to this email! We'll connect with you within 48 hours.")}`;
      more = '';
      break;
    case 'hr_status':
      subject = `Application update: ${payload.title}`;
      body = `${hi}\n\nThere is an update regarding your job application!\n\nJob Position: ${payload.title}\n${companyOf(payload) ? `Hiring Company: ${companyOf(payload)}\n` : ''}Application Status: ${STATUS_LABELS[payload.status] || 'Updated'}\n\n${STATUS_MESSAGES[payload.status] || 'Your application status has changed.'}\n\nOur team at ${PLATFORM} will keep you informed of any further updates or developments regarding your application through your registered contact details.\n\nThank you for choosing ${PLATFORM} to explore your career opportunities.`;
      break;
    case 'digest':
      subject = 'New opportunities matching your profile';
      body = `${hi.slice(0, -1)}! 👋\n\nWe have exciting career opportunities for you!\n\nNew job openings and internship opportunities are now available on ${PLATFORM}, selected to align with your profile, qualifications and career interests.\n\nExplore these opportunities:\n\n` +
        payload.jobs.map((j, i) => [`${i + 1}. ${jobLine(j)[0]}`, ...jobLine(j).slice(1), `Apply Here: ${jobUrl(j.id)}`].join('\n')).join('\n\n') +
        `\n\nTake the next step towards your career goals by exploring opportunities that match your skills and aspirations.\n\nDiscover more opportunities: ${site}/jobs.html\n\nStay connected with ${PLATFORM} for the latest career opportunities and updates.`;
      more = '';
      break;
    default: throw new Error('Unknown notification event');
  }
  const signoff = ['matched', 'not_matched'].includes(payload.event) ? `Team ${PLATFORM}\nYour Career. Your Next Move.` : `Best regards,\n${PLATFORM} Technologies`;
  return {subject, text:`${body}${more ? `\n\n${more}` : ''}\n\n${signoff}\n\nManage notifications or opt out: ${site}/create-profile.html#notification-preferences`};
}

// Emails to hiring companies: business messages to the contact on the company record, not candidate notifications.
export const EMPLOYER_BRAND = 'Kompaz Job Portal';
function employerMessage(payload, site) {
  const hi = `Hi ${String(payload.name || '').trim() || 'there'},`;
  const dashboard = `${site}/employer.html`;
  if (payload.event === 'employer_approved') {
    return {subject: `Your company is approved on ${EMPLOYER_BRAND}`, text:
      `${hi}\n\nGood news. ${payload.company || 'Your company'} is now approved on the ${EMPLOYER_BRAND}. You can post jobs and internships right away.\n\nPost your first job or internship: ${dashboard}\n\nYour listing goes live as soon as you publish it. Candidates can then apply, and we will email you a summary of new applicants.\n\nIf you need help, reply to this email or WhatsApp us on +91 79944 33342.\n\nTeam Kompaz`};
  }
  if (payload.event === 'employer_digest') {
    const total = Number(payload.total) || 0, plural = total === 1 ? 'applicant' : 'applicants';
    const lines = (Array.isArray(payload.jobs) ? payload.jobs : []).slice(0, 20).map(j => `- ${j.title}: ${j.count} new`).join('\n');
    return {subject: `You have ${total} new ${plural} on ${EMPLOYER_BRAND}`, text:
      `${hi}\n\nYou have ${total} new ${plural} since our last update.\n\n${lines}\n\nReview them in your dashboard: ${dashboard}\n\nTeam Kompaz\n\nTo stop these emails, reply to this email.`};
  }
  throw new Error('Unknown notification event');
}

// Body variables for the WhatsApp templates listed in NOTIFICATIONS_SETUP.md, in {{1}}, {{2}}… order.
export function whatsappParams(payload) {
  const company = companyOf(payload) || 'the hiring company';
  switch (payload.event) {
    case 'received': case 'matched': return [nameOf(payload), payload.title, company];
    // {{4}} is the one-line reason HR sent from the applicant profile.
    case 'not_matched': return [nameOf(payload), payload.title, company, reasonOf(payload)];
    case 'hr_status': return [nameOf(payload), payload.title, company, STATUS_LABELS[payload.status] || 'Updated', STATUS_MESSAGES[payload.status] || 'Your application status has changed.'];
    // A template variable holds at most 700 characters, so WhatsApp lists the top 5; the email lists all.
    case 'digest': return [nameOf(payload), payload.jobs.slice(0, 5).map((j, i) => `${i + 1}. ${jobLine(j).join(', ')}`).join(' | ')];
    default: throw new Error('Unknown notification event');
  }
}

export function failureState(channel, status, attempts, firstAttempt, now=Date.now()) {
  if (attempts>=6) return 'failed';
  // WhatsApp has no send idempotency guarantee. Only an explicit rate-limit rejection is safe to retry.
  if (channel==='whatsapp') return status===429 ? 'pending' : (!status || status>=500 ? 'review' : 'failed');
  // Resend idempotency keys expire after 24h; stop before that window closes.
  if (now-Date.parse(firstAttempt)>23*3600000) return 'review';
  return !status || status===429 || status>=500 ? 'pending' : 'failed';
}

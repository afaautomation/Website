const test = require('node:test');
const assert = require('node:assert/strict');
const UI = require('../js/local-ai-ui.js');
const core = import('../js/automatic-applicants.mjs');

const person = ({ skills = [], soft = [], qualification, specialisation, area, field, ticked } = {}) => ({
  matching_evidence: { career: { skills, softSkills: soft, area, field }, qualification, specialisation },
  ...(ticked ? { matched_skills: ticked } : {})
});
const devRules = { skills: [{ name: 'python', essential: true, importance: 5 }, { name: 'django', essential: false, importance: 3 }],
  softSkills: [], weights: { skills: 70, academics: 20, experience: 10 } };
const devJob = { title: 'Junior Python Developer', skills: 'Python, Django' };

test('the same ticked skills no longer give everyone the same score', async () => {
  const { keywordScore } = await core;
  const listed = keywordScore(devJob, person({ skills: ['Python', 'Django'], qualification: 'B.Tech', specialisation: 'Computer Science' }), devRules);
  const ticked = keywordScore(devJob, person({ skills: [], ticked: ['Python', 'Django'], qualification: 'B.Tech', specialisation: 'Computer Science' }), devRules);
  assert.ok(listed.score > ticked.score, JSON.stringify([listed.score, ticked.score]));
  // A ticked essential skill still meets the requirement; it only counts for less in the score.
  assert.equal(ticked.checks.find(c => c.required === 'python').status, 'met');
  assert.match(UI.banner({ ai_result: ticked }, String), /ticked when applying/);
});

test('with no course set, Education scores how the course and career interest fit the listing', async () => {
  const { keywordScore } = await core;
  const cs = keywordScore(devJob, person({ skills: ['Python', 'Django'], qualification: 'B.Tech', specialisation: 'Computer Science and Engineering', area: 'Technology & Data', field: 'Software Development' }), devRules);
  const finance = keywordScore(devJob, person({ skills: ['Python', 'Django'], qualification: 'B.Com', specialisation: 'Finance', area: 'Finance & Accounting' }), devRules);
  assert.equal(cs.score, 100);
  assert.equal(finance.score, 80, 'same skills, but a finance course and interest do not fit a developer listing');
  assert.equal(cs.components.academics.weight, 20, 'Education keeps its own weight instead of passing it to skills');
  const background = finance.details.find(d => d.kind === 'background');
  assert.equal(background.credit, 0); assert.match(background.closest, /Finance/);
  // Background is a ranking aid, never a reason to hold an applicant back.
  const blank = keywordScore(devJob, person({ skills: ['Python', 'Django'] }), devRules);
  assert.equal(UI.review({ ai_result: blank }).status, 'matched');
});

test('the listing field comes from HR, then its skills, then its title', async () => {
  const { jobDomain } = await core;
  assert.deepEqual(jobDomain({}, { careerArea: 'Marketing & Sales', careerField: 'Digital Marketing' }), { area: 'Marketing & Sales', field: 'Digital Marketing', source: 'listing' });
  assert.deepEqual(jobDomain({ skills: 'Recruitment, Interviewing, Communication' }, {}), { area: 'Business & Management', field: 'Human Resources & Recruitment', source: 'skills' });
  assert.equal(jobDomain({ title: 'HR Intern' }, {}).field, 'Human Resources & Recruitment');
  assert.equal(jobDomain({ title: 'Full Stack Developer Intern (MERN)' }, {}).area, 'Technology & Data');
  assert.equal(jobDomain({ title: 'Associate Product Support Engineer' }, {}).area, 'Technology & Data');
  assert.equal(jobDomain({ title: 'Office Assistant', skills: 'Basket weaving' }, {}), null);
});

test('course requirements accept the course named in a longer one and equivalent degrees, nothing looser', async () => {
  const { keywordScore } = await core;
  const status = (rules, applicant) => keywordScore({ skills: 'Python' }, applicant, { skills: [{ name: 'python', essential: false, importance: 3 }], ...rules }).checks[0].status;
  assert.equal(status({ specialisations: ['computer science'] }, person({ skills: ['Python'], specialisation: 'Computer Science and Engineering' })), 'met');
  assert.equal(status({ specialisations: ['cse'] }, person({ skills: ['Python'], specialisation: 'Computer Science and Engineering' })), 'met');
  assert.equal(status({ qualifications: ['btech'] }, person({ skills: ['Python'], qualification: 'B.E.' })), 'met');
  assert.equal(status({ qualifications: ['ba'] }, person({ skills: ['Python'], qualification: 'MBA' })), 'unmet');
  assert.equal(status({ specialisations: ['computer science'] }, person({ skills: ['Python'], specialisation: 'Finance' })), 'unmet');
});

test('a related preferred course earns half its points; an unrelated one earns none', async () => {
  const { keywordScore } = await core;
  const rules = { skills: [{ name: 'python', essential: false, importance: 3 }], preferredQualifications: ['mca'] };
  const credit = qualification => keywordScore({ skills: 'Python' }, person({ skills: ['Python'], qualification }), rules).details.find(d => d.kind === 'qualification').credit;
  assert.equal(credit('MCA'), 1); assert.equal(credit('BCA'), 0.5); assert.equal(credit('B.Com'), 0);
});

// Shaped like the Job Drive listings: no skills set, only a field of work and a description full of ordinary words.
const ticketing = {
  title: 'Reservation & Ticketing',
  description: 'We are seeking a detail-oriented Reservation and Ticketing Executive to manage, book and confirm travel arrangements.',
  responsibilities: 'Process international and domestic flight bookings. Provide excellent customer service and handle reservations.\nProvide solutions for travel issues or flight disruptions. Ensure accuracy of all bookings.',
  requirements: 'Proven experience as a Reservation Agent, Ticketing Executive, or in a similar travel industry role.\nProficiency in GDS systems (Amadeus, Galileo, Sabre).\nExcellent verbal and written communication. Attention to detail.'
};
const ticketingRules = { careerArea: 'Hospitality, Travel & Service', careerField: 'Hospitality & Tourism', skills: [], softSkills: [] };
const allSoft = ['Communication', 'Teamwork', 'Problem-solving', 'Time management', 'Adaptability', 'Critical thinking', 'Leadership', 'Empathy', 'Creativity', 'Negotiation', 'Attention to detail', 'Presentation skills'];
const tourismGraduate = person({ skills: ['Requirements Gathering'], soft: ['Communication'], qualification: 'BTTM', specialisation: 'Tourism and Travel', area: 'Business & Management', field: 'Business Analysis' });
const engineer = person({ skills: ['Python', 'Machine Learning'], soft: allSoft, qualification: 'B.Tech', specialisation: 'Computer Science and Engineering', area: 'Technology & Data', field: 'AI & Machine Learning' });

test('ordinary words in a listing are not requirements; only skills a profile can show count', async () => {
  const { jobKeywords } = await core;
  const targets = jobKeywords(ticketing, ticketingRules).map(k => k.target).sort();
  assert.deepEqual(targets, ['Attention to detail', 'Communication', 'Customer Service', 'Reservations']);
  // Catalogue skills of another field found in the text do not count either ("assessment" in a software job).
  const software = { title: 'Software Engineer Trainee', requirements: 'Clear the online assessment and research round. Good SQL and Git.' };
  assert.deepEqual(jobKeywords(software, { careerArea: 'Technology & Data' }).map(k => k.target).sort(), ['Git', 'SQL']);
});

test('the field of work is met by the course or the career interest, and the reason says which', async () => {
  const { keywordScore, fieldCheck } = await core;
  const tourism = keywordScore(ticketing, tourismGraduate, ticketingRules);
  assert.equal(tourism.checks.find(c => c.label === 'Field of work').status, 'met', 'a Tourism graduate is in a ticketing job\'s field');
  const cs = keywordScore(ticketing, engineer, ticketingRules);
  const why = UI.review({ ai_result: cs });
  assert.equal(why.status, 'not_matched');
  assert.equal(why.explanation, 'Their course (B.Tech · Computer Science and Engineering) and career interest (Technology & Data / AI & Machine Learning) are outside this job\'s field, Hospitality, Travel & Service.');
  // The graduate whose course fits ranks above the engineer who ticked every soft skill.
  assert.ok(tourism.score > cs.score, JSON.stringify([tourism.score, cs.score]));
  assert.match(UI.review({ ai_result: tourism }).explanation, /Their course \(BTTM · Tourism and Travel\) is in this job's field/);
  // A related course counts (B.Com for a business job); nothing to compare is "not given", not a miss.
  assert.equal(fieldCheck({ careerArea: 'Business & Management' }, { qualification: 'B.Com', specialisation: 'Finance', career: {} }).status, 'met');
  assert.match(fieldCheck({ careerArea: 'Business & Management' }, { qualification: 'B.Com', specialisation: 'Finance', career: {} }).reason, /is related to this job's field/);
  assert.equal(fieldCheck({ careerArea: 'Business & Management' }, { career: {} }).status, 'missing');
  assert.equal(fieldCheck({}, engineer.matching_evidence), null, 'no field set, no check');
});

test('a listed skill that names the applicant\'s skill inside it counts, without loose matches', async () => {
  const { keywordScore } = await core;
  assert.equal(keywordScore({ skills: 'Core Java' }, person({ skills: ['Java'] })).score, 100);
  assert.equal(keywordScore({ skills: 'C / C++ / Java / Python / C#' }, person({ skills: ['Python'] })).score, 100);
  assert.equal(keywordScore({ skills: 'C++' }, person({ skills: ['C'] })).score, 0, 'free text "C" is not C++');
  assert.equal(keywordScore({ skills: 'JavaScript' }, person({ skills: ['Java'] })).score, 0);
});

test('skills HR listed lead even when they are soft skills; text-only soft skills lean on the field', async () => {
  const { keywordScore } = await core;
  const outsider = person({ soft: allSoft, qualification: 'B.Tech', specialisation: 'Computer Science' });
  // Only soft skills in the text, which almost everyone ticks: the field decides more (60%), so an outsider stays below 60.
  const textOnly = { title: 'Customer support voice', description: 'Good communication and teamwork.' };
  assert.ok(keywordScore(textOnly, outsider, { careerArea: 'Hospitality, Travel & Service' }).score < 60);
  // The same soft skills listed by HR are the requirement: someone with none of them cannot match on their course alone.
  const listed = keywordScore({ title: 'AI Engineer', skills: 'Communication, Leadership' }, person({ qualification: 'B.Sc.', specialisation: 'Artificial Intelligence' }));
  assert.equal(listed.score, 30);
});

test('the profile groups say what they have, what counts for part, and what is missing', async () => {
  const { keywordScore } = await core;
  const ai = keywordScore(ticketing, tourismGraduate, ticketingRules);
  const groups = Object.fromEntries(UI.evidenceGroups(ai).map(([title, items]) => [title, items]));
  assert.deepEqual(groups.Has, ['Communication']);
  assert.deepEqual(groups['Counts for part of the points'], ['Course and career interest in Hospitality & Tourism (course: BTTM · Tourism and Travel; interest: Business Analysis)']);
  assert.deepEqual(groups.Missing.sort(), ['Attention to detail', 'Customer Service', 'Reservations']);
  const banner = UI.banner({ ai_result: ai }, String);
  assert.ok(!/ensure|similar|galileo/i.test(banner.replace(/<details[\s\S]*<\/details>/, '')), 'no filler words in the view');
});

test('a routine refresh keeps the model loaded and only sends changed applicants to it', async () => {
  const { createAutomaticReview } = await core;
  let calls = 0, resets = 0;
  const engine = createAutomaticReview({ semanticReviewer: { reset() { resets++; }, async review(items) { calls++; return items.map(i => ({ id: i.id, hints: [] })); } } });
  const request = { key: 'job', job: { skills: 'SQL' }, fetchPage: async () => ({ total: 1, rows: [{ id: 'one', skills: 'Excel' }] }) };
  await engine.load(request);
  engine.reset({ keepModel: true });
  const [row] = await engine.load(request);
  assert.equal(calls, 1, 'unchanged applicants reuse the earlier result'); assert.equal(resets, 0);
  assert.equal(row.ai_result.agent.semanticStatus, 'complete');
  engine.reset();
  await engine.load(request);
  assert.equal(calls, 2); assert.equal(resets, 1, 'a full reset (sign-out) discards the model and its results');
});

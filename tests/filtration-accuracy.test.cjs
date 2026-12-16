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

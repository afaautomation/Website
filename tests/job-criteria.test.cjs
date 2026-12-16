const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
require('../js/career-catalog.js');
const Matching = require('../js/applicant-matching.js');
const UI = require('../js/local-ai-ui.js');
const core = import('../js/automatic-applicants.mjs');
const root = path.join(__dirname, '..');

// A listing as the job form now saves it: the skills line and the rules come from the same picks.
const listing = { title: 'Junior Python Developer', skills: 'Python, Django, Communication',
  description: 'We are a growing fintech startup building payment tools used by thousands of small businesses across Kerala.',
  responsibilities: 'Build and maintain REST APIs. Write unit tests.', requirements: 'Must be able to work from our Kochi office.' };
const rules = { version: 2, source: 'career_preferences', careerArea: '', careerField: '',
  skills: [{ name: 'python', essential: true, importance: 5 }, { name: 'django', essential: false, importance: 3 }],
  softSkills: [{ name: 'communication', essential: false, importance: 2 }], weights: { skills: 70, academics: 20, experience: 10 },
  semesters: [], graduationYears: [], qualifications: ['btech', 'bca'], specialisations: [], preferredQualifications: [], preferredSpecialisations: [],
  minimumMonths: 0, preferredMonths: 12, experienceScope: 'Python projects or internships' };
const applicant = (skills, softSkills, qualification, relevantMonths) => ({ matching_evidence: { career: { skills, softSkills }, qualification,
  ...(relevantMonths == null ? {} : { relevantMonths, experienceScope: rules.experienceScope }) } });

test('a listing with skills set is scored on them, its weights and experience, not on its prose', async () => {
  const { keywordScore } = await core;
  const perfect = keywordScore(listing, applicant(['Python', 'Django', 'SQL'], ['Communication'], 'B.Tech', 14), rules);
  assert.equal(perfect.mode, 'rules');
  assert.equal(perfect.score, 100, 'words like "growing" or "Kerala" no longer pull a strong applicant down');
  assert.deepEqual(perfect.components, { skills: { points: 70, weight: 70 }, academics: { points: 20, weight: 20 }, experience: { points: 10, weight: 10 } });
  assert.equal(UI.review({ ai_result: perfect }).status, 'matched');
  assert.ok(!perfect.details.some(d => /growing|kerala|thousands|kochi/i.test(d.target)));

  // Experience counts in proportion up to the target.
  assert.equal(keywordScore(listing, applicant(['Python', 'Django'], ['Communication'], 'BTech', 6), rules).score, 95);
  // Stars set how much each skill counts: python (5) is worth more than django (3) and communication (2).
  const onlyPython = keywordScore(listing, applicant(['Python'], [], 'BTech', 12), rules).components.skills.points;
  const onlyDjango = keywordScore(listing, applicant(['Django'], [], 'BTech', 12), rules).components.skills.points;
  assert.equal(onlyPython, 35); assert.equal(onlyDjango, 21);
  // A different course is a clear miss; an essential skill missing from an applicant who has listed skills is also not matched.
  assert.equal(UI.review({ ai_result: keywordScore(listing, applicant(['Python', 'Django'], ['Communication'], 'MBA', 12), rules) }).status, 'not_matched');
  assert.equal(UI.review({ ai_result: keywordScore(listing, applicant(['Django'], ['Communication'], 'BTech', 12), rules) }).status, 'not_matched');
});

test('weights of parts with nothing set move to the first part that has something', async () => {
  const { keywordScore } = await core;
  // A skill no catalogue field owns, so the listing's field is unknown and Education has nothing to score.
  const skillsOnly = { skills: [{ name: 'basket weaving', essential: false, importance: 3 }], softSkills: [], weights: { skills: 70, academics: 20, experience: 10 } };
  const result = keywordScore({ skills: 'Basket weaving' }, applicant(['Basket weaving'], [], 'BA'), skillsOnly);
  assert.deepEqual(result.components, { skills: { points: 100, weight: 100 } });
  const custom = { ...rules, weights: { skills: 50, academics: 30, experience: 20 } };
  assert.deepEqual(Object.fromEntries(Object.entries(keywordScore(listing, applicant([], [], 'BTech', 12), custom).components).map(([k, c]) => [k, c.weight])),
    { skills: 50, academics: 30, experience: 20 });
});

test('older listings: free-text skills beside the rules still count, and old 1-100 importance keeps its proportions', async () => {
  const { keywordScore } = await core;
  const courseOnly = { qualifications: ['bsc'] };
  // "SQL" was only on the free-text line; it now counts as a Preferred skill with the default stars.
  const withSql = keywordScore({ skills: 'SQL' }, applicant(['SQL'], [], 'B.Sc.'), courseOnly);
  const withoutSql = keywordScore({ skills: 'SQL' }, applicant(['Excel'], [], 'B.Sc.'), courseOnly);
  assert.equal(withSql.score, 100); assert.equal(withoutSql.score, 20);
  const old = { skills: [{ name: 'python', essential: false, importance: 100 }, { name: 'git', essential: false, importance: 25 }] };
  // Python (100) and Git (25) keep their proportions: 80 skill points (70 + the unused 10 for experience) × 100 / 125.
  assert.equal(keywordScore({}, applicant(['Python'], [], 'BCA'), old).components.skills.points, 64);
  // Listings with no skills, courses or experience set keep the keyword match on their text.
  assert.equal(keywordScore({ skills: 'Python', description: 'SQL' }, applicant(['Python'], [], 'BCA'), {}).mode, undefined);
  assert.equal(keywordScore({ skills: 'Python' }, applicant(['Python'], [], 'BCA'), { careerArea: 'Technology & Data' }).mode, undefined);
});

test('the listing lines come from the picks: experience text and skills folded in from older listings', () => {
  assert.equal(Matching.experienceText({ minimumMonths: 0, preferredMonths: 0 }), 'Freshers welcome');
  assert.equal(Matching.experienceText({ minimumMonths: 0, preferredMonths: 12 }), 'Freshers welcome, 1 year preferred');
  assert.equal(Matching.experienceText({ minimumMonths: 12, preferredMonths: 36 }), 'At least 1 year, 3 years preferred');
  assert.equal(Matching.experienceText({ minimumMonths: 6, preferredMonths: 6 }), 'At least 6 months');
  assert.equal(Matching.experienceText({ minimumMonths: 18, preferredMonths: 0 }), 'At least 1.5 years');
  assert.equal(Matching.experienceText({ minimumMonths: 0, preferredMonths: 0 }, '2-4 years'), '2-4 years', 'an older wording is kept until months are set');
  assert.equal(Matching.experienceText({ minimumMonths: 24 }, '2-4 years'), 'At least 2 years');

  const merged = Matching.withListedSkills({ skills: [{ name: 'python', essential: true, importance: 5 }], softSkills: [] }, 'Python, SQL , Teamwork, sql, <b>');
  assert.deepEqual(merged.skills, [{ name: 'python', essential: true, importance: 5 }, { name: 'SQL', essential: false, importance: 3 }]);
  assert.deepEqual(merged.softSkills, [{ name: 'Teamwork', essential: false, importance: 3 }], 'catalogue soft skills go to soft skills');
  assert.deepEqual(Matching.withListedSkills(null, 'Excel').skills, [{ name: 'Excel', essential: false, importance: 3 }]);
  const full = { skills: Array.from({ length: 30 }, (_, i) => ({ name: 's' + i, essential: false, importance: 1 })), softSkills: [] };
  assert.equal(Matching.withListedSkills(full, 'Extra').skills.length, 30, 'never more than the 30 skills a listing may have');
});

test('both job forms ask once: no optional scoring switch, no second skills or experience question', () => {
  const employer = fs.readFileSync(path.join(root, 'employer.html'), 'utf8');
  assert.ok(!/id="j-rank"|id="rank-box"|id="j-skills"/.test(employer));
  assert.match(employer, /job\.matching = ApplicantMatching\.read\(\$\('j-matching'\)\)/);
  assert.match(employer, /job\.skills = ApplicantMatching\.skillsLine/);
  assert.match(employer, /ApplicantMatching\.experienceText\(job\.matching, keepExperience\)/);
  const admin = fs.readFileSync(path.join(root, 'admin.html'), 'utf8');
  assert.ok(!admin.includes('enable-matching'));
  assert.match(admin, /if \(!data\.isDirectLink\) \{\s*const criteria = document\.getElementById\('matching-config'\);/);
  // The apply form asks for the experience months the score needs.
  const apply = fs.readFileSync(path.join(root, 'job-details.html'), 'utf8');
  assert.match(apply, /responses\.matching = \{confirmed:true,rules:matchRules,selectedSkills:\[\],relevantMonths\}/);
  assert.match(apply, /id: 'req-months', type: 'number'/);
});

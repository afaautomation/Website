const test = require('node:test'), assert = require('node:assert/strict');
const zlib = require('node:zlib');

// Build a minimal DOCX (zip with word/document.xml) so extraction can be tested without a Word file.
function docx(xml) {
  const name = Buffer.from('word/document.xml'), data = zlib.deflateRawSync(Buffer.from(xml));
  const local = Buffer.alloc(30); local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(8, 8); local.writeUInt32LE(data.length, 18); local.writeUInt16LE(name.length, 26);
  const central = Buffer.alloc(46); central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(8, 10); central.writeUInt32LE(data.length, 20); central.writeUInt16LE(name.length, 28); central.writeUInt32LE(0, 42);
  const body = Buffer.concat([local, name, data]);
  const end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(1, 10); end.writeUInt32LE(central.length + name.length, 12); end.writeUInt32LE(body.length, 16);
  return new Uint8Array(Buffer.concat([body, central, name, end]));
}

test('reads text from a DOCX', async () => {
  const { extractResumeText } = await import('../js/resume-text.mjs');
  const text = await extractResumeText(docx('<w:document><w:p><w:r><w:t>Skills: MongoDB, Express.js</w:t></w:r></w:p><w:p><w:r><w:t>R&amp;D</w:t></w:r></w:p></w:document>'), 'cv.docx');
  assert.match(text, /MongoDB, Express\.js/);
  assert.match(text, /R&D/);
});

test('reads readable text from an old DOC', async () => {
  const { extractResumeText } = await import('../js/resume-text.mjs');
  const bytes = Buffer.concat([Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0, 0, 0]), Buffer.from('Built projects with MongoDB and Express.js'), Buffer.from([0, 1, 2])]);
  assert.match(await extractResumeText(new Uint8Array(bytes), 'cv.doc'), /MongoDB and Express\.js/);
});

test('rejects an unknown file and a reader never throws', async () => {
  const { extractResumeText, createResumeReader } = await import('../js/resume-text.mjs');
  await assert.rejects(extractResumeText(new Uint8Array([1, 2, 3, 4]), 'x.txt'));
  const reader = createResumeReader({ download: async p => { if (p === 'bad') throw Error('no'); return new Uint8Array([1]); }, extract: async () => 'hello' });
  const out = await reader.readAll(['bad', 'ok', 'ok', null]);
  assert.equal(out.get('bad'), ''); assert.equal(out.get('ok'), 'hello'); assert.equal(out.size, 2);
});

const core = import('../js/automatic-applicants.mjs');
const UI = require('../js/local-ai-ui.js');
const rules = { version: 2, skills: [{ name: 'mongodb', essential: false, importance: 3 }, { name: 'express.js', essential: false, importance: 3 }, { name: 'react', essential: false, importance: 3 }],
  softSkills: [], weights: { skills: 70, academics: 20, experience: 10 } };
const job = { title: 'Full Stack Developer Intern (MERN)', skills: 'MongoDB, Express.js, React', applicationRequirements: { matching: rules } };
const student = (extra = {}) => ({ matching_evidence: { career: { skills: ['React'] } }, ...extra });

test('a skill named in the resume counts like a profile skill', async () => {
  const { keywordScore } = await core;
  const profileOnly = keywordScore(job, student());
  assert.ok(profileOnly.score < 60);
  const withResume = keywordScore(job, student({ resume_text: 'Certified MERN stack developer. Built many projects using MongoDB, Express.js and Node.js.' }));
  assert.ok(withResume.score >= 60 && withResume.score > profileOnly.score);
  assert.equal(withResume.details.find(d => d.target === 'mongodb').evidence, 'resume');
  assert.equal(withResume.details.find(d => d.target === 'react').evidence, 'profile');
  assert.equal(UI.review({ ai_result: withResume }).status, 'matched');
  assert.match(UI.banner({ ai_result: withResume }, s => String(s)), /mongodb \(found in resume\)/);
});

test('the resume does not count a skill it denies or an unrelated word', async () => {
  const { keywordScore } = await core;
  const denied = keywordScore(job, student({ resume_text: 'No experience in MongoDB. Never used Express.js.' }));
  assert.equal(denied.details.find(d => d.target === 'mongodb').credit, 0);
  assert.equal(denied.details.find(d => d.target === 'express.js').credit, 0);
  const lookalike = keywordScore({ skills: 'Java' , applicationRequirements: { matching: { ...rules, skills: [{ name: 'java', essential: false, importance: 3 }] } } }, student({ resume_text: 'Skilled in JavaScript only.' }));
  assert.equal(lookalike.details[0].credit, 0);
  const ambiguous = keywordScore({ applicationRequirements: { matching: { ...rules, skills: [{ name: 'go', essential: false, importance: 3 }] } } }, student({ resume_text: 'Ready to go the extra mile.' }));
  assert.equal(ambiguous.details[0].credit, 0);
});

test('an essential skill found only in the resume is met, and an empty profile is not "needs information"', async () => {
  const { keywordScore } = await core;
  const essential = { ...rules, skills: [{ name: 'mongodb', essential: true, importance: 3 }] };
  const j = { applicationRequirements: { matching: essential } };
  const without = keywordScore(j, { matching_evidence: { career: { skills: [] } } });
  assert.equal(without.checks.find(c => /skill/i.test(c.label)).status, 'missing');
  const found = keywordScore(j, { matching_evidence: { career: { skills: [] } }, resume_text: 'Projects: MongoDB, Express.js' });
  assert.equal(found.checks.find(c => /skill/i.test(c.label)).status, 'met');
  assert.equal(found.score, 100);
});

test('the engine reads resumes before scoring and the candidate message names the resume', async () => {
  const { createAutomaticReview } = await core;
  const asked = [];
  const engine = createAutomaticReview({ semanticReviewer: null, downloadResume: async p => { asked.push(p); return new Uint8Array(); } });
  assert.ok(engine.load);
  const rows = await engine.load({ key: 'j', job, fetchPage: async () => ({ total: 1, rows: [{ id: 'a1', resume_url: 'u/cv.pdf', matching_evidence: { career: { skills: ['React'] } } }] }) });
  assert.deepEqual(asked, ['u/cv.pdf']);
  assert.equal(rows.length, 1);
  const reason = UI.candidateReason({ resume_text: 'x', ai_result: { checks: [{ label: 'Technical skill', status: 'missing', required: 'mongodb' }] } });
  assert.match(reason, /profile or resume/);
});

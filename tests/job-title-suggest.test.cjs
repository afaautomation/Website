const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const context = vm.createContext({});
vm.runInContext(fs.readFileSync('js/job-title-suggest.js', 'utf8'), context);
const { match, titlesFor, TITLES } = context.JobTitleSuggest;
// The script runs in its own context, so copy its results into this context's arrays before comparing.
const titles = (list, q) => Array.from(match(list, q), m => m.title);

test('titles that start with what was typed come first, then titles with a word that starts with it', () => {
  const list = ['Junior Python Developer', 'Python Developer', 'Data Analyst', 'Copywriter', 'Python Trainer'];
  assert.deepEqual(titles(list, 'py'), ['Python Trainer', 'Python Developer', 'Junior Python Developer'], 'not "Copywriter": letters inside a word do not count');
  assert.deepEqual(titles(list, 'dev'), ['Python Developer', 'Junior Python Developer']);
  assert.deepEqual(titles(list, 'py dev'), ['Python Developer', 'Junior Python Developer'], 'the starts of several words');
  assert.deepEqual(titles(list, 'PYTHON  developer'), ['Junior Python Developer'], 'case and spaces do not matter; the exact title is not suggested back');
  assert.deepEqual(titles(list, ''), []);
  assert.deepEqual(titles(list, 'zz'), []);
});

test('each title appears once, at most eight, with the typed parts marked', () => {
  assert.deepEqual(titles(['HR Manager', 'hr manager', 'HR Executive'], 'hr'), ['HR Manager', 'HR Executive']);
  assert.equal(match(TITLES, 'e').length, 8);
  const [first] = match(['Junior Python Developer'], 'py dev');
  assert.deepEqual(JSON.parse(JSON.stringify(first.ranges)), [[7, 9], [14, 17]]);
});

test('internships get intern titles, never senior or managing roles', () => {
  const interns = titlesFor('internship');
  assert.ok(interns.includes('Python Developer Intern') && interns.includes('HR Intern') && interns.includes('Graduate Trainee'));
  assert.ok(!interns.some(t => /manager|senior|lead/i.test(t)), 'no "HR Manager Intern"');
  assert.ok(!interns.some(t => /(intern|trainee) intern$/i.test(t)), 'no "Trainee Accountant Intern"');
  assert.ok(titlesFor('job').includes('HR Manager') && !titlesFor('job').some(t => / Intern$/.test(t)));
});

test('both post forms use the suggestions', () => {
  for (const [page, field] of [['admin.html', 'titleInput'], ['employer.html', "$('j-title')"]]) {
    const html = fs.readFileSync(page, 'utf8');
    assert.ok(html.includes('<script src="js/job-title-suggest.js"></script>'), page + ' loads the script');
    assert.ok(html.includes('JobTitleSuggest.attach(' + field), page + ' attaches it to the title field');
  }
  assert.doesNotMatch(fs.readFileSync('js/job-title-suggest.js', 'utf8'), /innerHTML|insertAdjacentHTML/, 'titles are shown as text');
});

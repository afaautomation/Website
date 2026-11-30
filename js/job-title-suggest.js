/* Job title suggestions for the "Post a job" forms (HR console and employer portal).
   As someone types, matching titles drop down: titles that start with the typed letters first, then titles
   with a word that starts with them ("dev" finds "Python Developer"). Letters in the middle of a word do not
   count ("py" does not suggest "Copywriter"). Typing the start of several words works too ("py dev").
   Any other title can still be typed.
   To add or change suggestions, edit TITLES below. */
(function (root) {
  const TITLES = [
    // Technology
    'Software Developer', 'Software Engineer', 'Junior Software Developer', 'Trainee Software Engineer', 'Python Developer', 'Java Developer',
    'Full Stack Developer', 'Frontend Developer', 'Backend Developer', 'Web Developer', 'React Developer', 'Angular Developer',
    'Node.js Developer', 'PHP Developer', '.NET Developer', 'Django Developer', 'Flutter Developer', 'Android Developer', 'iOS Developer',
    'Mobile App Developer', 'UI Developer', 'UI/UX Designer', 'Graphic Designer', 'QA Engineer', 'Software Tester', 'Manual Tester',
    'Automation Test Engineer', 'DevOps Engineer', 'Junior DevOps Engineer', 'Cloud Engineer', 'AWS Engineer', 'System Administrator',
    'Network Engineer', 'IT Support Engineer', 'Desktop Support Engineer', 'Technical Support Executive', 'Cyber Security Analyst',
    'Security Engineer', 'Data Analyst', 'Junior Data Analyst', 'Business Analyst', 'Data Scientist', 'Data Engineer',
    'Machine Learning Engineer', 'AI Engineer', 'Generative AI Engineer', 'Prompt Engineer', 'Power BI Developer', 'MIS Executive',
    'Database Administrator', 'SQL Developer', 'Embedded Engineer', 'Game Developer', 'Salesforce Developer', 'SAP Consultant',
    'ERP Consultant', 'Technical Writer', 'Product Manager', 'Project Manager', 'Scrum Master', 'Solutions Architect', 'Tech Lead',
    // HR, management and administration
    'HR Executive', 'HR Manager', 'HR Generalist', 'HR Recruiter', 'Talent Acquisition Executive', 'Talent Acquisition Specialist',
    'Recruitment Executive', 'HR Operations Executive', 'Payroll Executive', 'HR Business Partner', 'Training Coordinator',
    'Learning and Development Executive', 'Office Administrator', 'Admin Executive', 'Operations Executive', 'Operations Manager',
    'Business Development Executive', 'Business Development Manager', 'Project Coordinator', 'Executive Assistant',
    'Front Office Executive', 'Receptionist', 'Office Manager', 'Management Trainee', 'Graduate Trainee',
    // Sales, service and marketing
    'Sales Executive', 'Sales Manager', 'Inside Sales Executive', 'Sales Engineer', 'Technical Sales Executive', 'Pre-Sales Executive',
    'Field Sales Executive', 'Area Sales Manager', 'Relationship Manager', 'Account Manager', 'Key Account Manager',
    'Customer Success Executive', 'Customer Support Executive', 'Customer Service Executive', 'Telecaller', 'Tele Sales Executive',
    'Digital Marketing Executive', 'Digital Marketing Manager', 'SEO Executive', 'SEO Analyst', 'Social Media Executive',
    'Social Media Manager', 'Content Writer', 'Copywriter', 'Content Strategist', 'Marketing Executive', 'Marketing Manager',
    'Brand Manager', 'Performance Marketing Executive', 'Email Marketing Executive', 'Video Editor', 'Motion Graphics Designer',
    // Finance and accounts
    'Accountant', 'Junior Accountant', 'Trainee Accountant', 'Accounts Executive', 'Finance Executive', 'Financial Analyst',
    'Tally Operator', 'GST Executive', 'Audit Assistant', 'Billing Executive', 'Banking Associate', 'Insurance Advisor',
    // Operations, education and others
    'Data Entry Operator', 'Back Office Executive', 'Logistics Executive', 'Supply Chain Executive', 'Purchase Executive',
    'Store Keeper', 'Quality Analyst', 'Technical Trainer', 'Corporate Trainer', 'Faculty', 'Academic Counsellor',
    'Career Counsellor', 'Admission Counsellor', 'Teacher', 'Content Developer', 'Instructional Designer'
  ];
  // Internships: the same roles as "... Intern" (not senior or managing ones), plus titles used only for internships.
  const SENIOR = /\b(senior|manager|lead|head|director|architect|partner|master|consultant|administrator|receptionist|teacher|faculty|counsellor|advisor|associate)\b/i;
  const INTERN_ONLY = ['Software Development Intern', 'Web Development Intern', 'Data Science Intern', 'Machine Learning Intern',
    'HR Intern', 'Marketing Intern', 'Sales Intern', 'Finance Intern', 'Research Intern', 'Content Writing Intern', 'Graphic Design Intern',
    'Management Trainee', 'Graduate Trainee', 'Trainee Software Engineer', 'Trainee Accountant'];

  function titlesFor(kind) {
    if (kind !== 'internship') return TITLES.slice();
    return INTERN_ONLY.concat(TITLES.filter(t => !SENIOR.test(t) && !/intern|trainee/i.test(t)).map(t => t + ' Intern'));
  }

  const norm = s => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const isWordStart = (text, at) => at === 0 || /[^a-z0-9]/.test(text[at - 1]);

  // Where a typed word starts one of the title's words, or null.
  function find(text, word) {
    for (let at = text.indexOf(word); at >= 0; at = text.indexOf(word, at + 1)) if (isWordStart(text, at)) return { at };
    return null;
  }

  // The best few titles for what was typed, each with the ranges to show in bold.
  function match(list, query, max = 8) {
    const q = norm(query);
    if (!q) return [];
    const words = q.split(' ');
    const seen = new Set(), out = [];
    (list || []).forEach(title => {
      const t = String(title || '').trim(), key = norm(t);
      if (!t || key === q || seen.has(key)) return;
      seen.add(key);
      const hits = words.map(w => find(key, w));
      if (hits.some(h => !h)) return;
      const rank = key.startsWith(q) ? 0 : 1;
      out.push({ title: t, rank, ranges: hits.map((h, i) => [h.at, h.at + words[i].length]) });
    });
    return out.sort((a, b) => a.rank - b.rank || a.title.length - b.title.length || a.title.localeCompare(b.title)).slice(0, max);
  }

  // The title as text with the typed parts in bold (built from text nodes, never markup).
  function marked(doc, item) {
    const parts = [], ranges = item.ranges.slice().sort((a, b) => a[0] - b[0]);
    let pos = 0;
    ranges.forEach(([from, to]) => {
      if (to <= pos) return;
      from = Math.max(from, pos);
      if (from > pos) parts.push(doc.createTextNode(item.title.slice(pos, from)));
      const m = doc.createElement('mark');
      m.textContent = item.title.slice(from, to);
      parts.push(m);
      pos = to;
    });
    if (pos < item.title.length) parts.push(doc.createTextNode(item.title.slice(pos)));
    return parts;
  }

  const CSS = `
    .ts-wrap { position: relative; }
    .ts-list { position: absolute; z-index: 40; left: 0; right: 0; top: calc(100% + 4px); max-height: 288px; overflow-y: auto; margin: 0; padding: 6px; list-style: none;
      background: #fff; border: 1px solid rgba(15, 23, 42, .14); border-radius: 12px; box-shadow: 0 18px 40px -18px rgba(15, 23, 42, .45); }
    .ts-list[hidden] { display: none; }
    .ts-item { padding: 9px 12px; border-radius: 8px; color: #0B1226; font-size: 14.5px; font-weight: 500; line-height: 1.3; cursor: pointer; }
    .ts-item:hover, .ts-item[aria-selected="true"] { background: #EEF3FF; }
    .ts-item mark { background: none; color: inherit; font-weight: 800; }`;
  let styled = false, uid = 0;

  // Turns a text input into a combobox with a suggestion list. titles: an array, or a function returning one.
  function attach(input, opts = {}) {
    if (!input || input.dataset.titleSuggest) return null;
    const doc = input.ownerDocument;
    input.dataset.titleSuggest = '1';
    if (!styled) { const s = doc.createElement('style'); s.textContent = CSS; doc.head.append(s); styled = true; }
    const id = 'title-suggest-' + (++uid);
    const wrap = doc.createElement('div');
    wrap.className = 'ts-wrap';
    input.before(wrap);
    wrap.append(input);
    const list = doc.createElement('ul');
    list.className = 'ts-list'; list.id = id; list.hidden = true;
    list.setAttribute('role', 'listbox');
    list.setAttribute('aria-label', 'Suggested job titles');
    wrap.append(list);
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-expanded', 'false');
    input.setAttribute('aria-controls', id);
    input.setAttribute('autocomplete', 'off');

    let shown = [], active = -1;
    function close() {
      list.hidden = true; shown = []; active = -1;
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
    }
    function highlight(i) {
      active = i;
      [...list.children].forEach((li, n) => li.setAttribute('aria-selected', String(n === i)));
      if (i < 0) { input.removeAttribute('aria-activedescendant'); return; }
      input.setAttribute('aria-activedescendant', id + '-' + i);
      if (list.children[i].scrollIntoView) list.children[i].scrollIntoView({ block: 'nearest' });
    }
    function choose(i) {
      const item = shown[i];
      if (!item) return;
      input.value = item.title;
      close();
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }
    function update() {
      const pool = typeof opts.titles === 'function' ? opts.titles() : opts.titles;
      shown = match(pool, input.value, opts.max || 8);
      if (!shown.length) { close(); return; }
      list.replaceChildren(...shown.map((item, i) => {
        const li = doc.createElement('li');
        li.id = id + '-' + i; li.className = 'ts-item';
        li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', 'false');
        li.append(...marked(doc, item));
        // mousedown, so the field keeps focus and the list does not close before the choice
        li.addEventListener('mousedown', e => { e.preventDefault(); choose(i); });
        return li;
      }));
      list.hidden = false;
      active = -1;
      input.setAttribute('aria-expanded', 'true');
    }

    input.addEventListener('input', update);
    input.addEventListener('blur', close);
    input.addEventListener('keydown', e => {
      const open = !list.hidden;
      if (e.key === 'ArrowDown') { e.preventDefault(); if (!open) update(); else highlight(Math.min(active + 1, shown.length - 1)); }
      else if (e.key === 'ArrowUp' && open) { e.preventDefault(); highlight(Math.max(active - 1, 0)); }
      else if (e.key === 'Enter' && open && active >= 0) { e.preventDefault(); choose(active); }
      else if (e.key === 'Escape' && open) { e.preventDefault(); e.stopPropagation(); close(); }
      else if (e.key === 'Tab') close();
    });
    return { update, close };
  }

  root.JobTitleSuggest = { TITLES, titlesFor, match, attach };
})(typeof window !== 'undefined' ? window : globalThis);

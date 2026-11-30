(function (root) {
  'use strict';
  const terms = root.MatchingTerms || (typeof require === 'function' ? require('./matching-terms.js') : null);
  const norm = value => String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const list = value => [...new Set(String(value || '').split(',').map(norm).filter(Boolean))];
  // Skill importance is a 1–5 star rating. Scoring only uses each skill's share of the total,
  // so older rules saved on the 1–100 scale are scaled down proportionally when shown.
  const MAX_STARS = 5, DEFAULT_STARS = 3;
  const REQUIREMENTS = [['preferred', 'Preferred'], ['essential', 'Essential']];
  function parse(values) {
    const parseSkills = text => String(text || '').split('\n').filter(x => x.trim()).map(line => {
      const [name, requirement, importance, ...extra] = line.split('|').map(x => x.trim());
      if (!name || !['essential', 'preferred'].includes(requirement) || !Number.isInteger(Number(importance)) || Number(importance) < 1 || Number(importance) > MAX_STARS || extra.length) {
        throw new Error('Use one skill per line: Python | essential | 3. Importance must be 1 to 5 stars.');
      }
      return { name: norm(name), essential: requirement === 'essential', importance: Number(importance) };
    });
    const skills = parseSkills(values.skills), softSkills = parseSkills(values.softSkills);
    if (skills.length + softSkills.length > 30) throw new Error('Use at most 30 technical and soft skill requirements combined.');
    if (softSkills.length > 30 || new Set(softSkills.map(s => s.name)).size !== softSkills.length) throw new Error('Use unique soft skills.');
    if (values.careerField && !values.careerArea) throw new Error('Select a career interest for the field.');
    if (skills.length > 30 || new Set(skills.map(s => s.name)).size !== skills.length) throw new Error('Use up to 30 unique skills.');
    const weights = Object.fromEntries(['skills', 'academics', 'experience'].map(k => [k, Number(values[k + 'Weight'])]));
    if (Object.values(weights).some(n => !Number.isInteger(n) || n < 0) || Object.values(weights).reduce((a, b) => a + b, 0) !== 100) throw new Error('Ranking weights must be non-negative whole numbers and total 100.');
    const minimum = Number(values.minimum || 0), preferred = Number(values.preferred || 0);
    if (![minimum, preferred].every(n => Number.isInteger(n) && n >= 0 && n <= 600)) throw new Error('Experience must be 0–600 whole months.');
    if ((minimum || preferred) && !String(values.experienceScope || '').trim()) throw new Error('Describe the relevant experience and accepted types (for example Python projects, internships and employment).');
    const rules = { version: 2, source: 'career_preferences', careerArea: values.careerArea || '', careerField: values.careerField || '', skills, softSkills, weights,
      semesters: list(values.semesters), graduationYears: list(values.graduationYears), qualifications: list(values.qualifications), specialisations: list(values.specialisations),
      preferredQualifications: list(values.preferredQualifications), preferredSpecialisations: list(values.preferredSpecialisations),
      minimumMonths: minimum, preferredMonths: preferred, experienceScope: String(values.experienceScope || '').trim() };
    if (!rules.careerArea && !rules.careerField && !softSkills.length && !skills.length && !rules.semesters.length && !rules.graduationYears.length && !rules.qualifications.length && !rules.specialisations.length && !minimum && !preferred && !rules.preferredQualifications.length && !rules.preferredSpecialisations.length) throw new Error('Tick at least one skill (or set a course or experience) so applicants can be scored.');
    if (rules.semesters.some(x => !/^(1[0-9]|20|[1-9])$/.test(x)) || rules.graduationYears.some(x => !/^(19|20|21)[0-9]{2}$/.test(x))) throw new Error('Use semesters 1–20 and four-digit completion years (1900–2199).');
    // Expand known spelling aliases for compatibility with older database matchers.
    for (const key of ['qualifications','preferredQualifications','specialisations','preferredSpecialisations']) {
      if (terms) rules[key] = terms.expand(rules[key], key.toLowerCase().includes('qualifications') ? 'qualification' : 'specialisation');
    }
    return rules;
  }
  // The listing's skills line, from the skills picked on the form: technical then soft, essentials first,
  // whole names only within the 400 characters a listing keeps.
  function skillsLine(container, max = 400) {
    const ticked = [...container.querySelectorAll('[data-skill-group]')].filter(row => row.querySelector('input[type="checkbox"]').checked);
    const names = ['skills', 'softSkills'].flatMap(key => ticked.filter(row => row.dataset.skillGroup === key)
      .sort((a, b) => (b.dataset.requirement === 'essential') - (a.dataset.requirement === 'essential')))
      .map(row => row.querySelector('input[type="checkbox"]').value);
    let line = '';
    for (const name of names) { const next = line ? line + ', ' + name : name; if (next.length > max) break; line = next; }
    return line;
  }
  // The listing's experience line, from the months set on the form. With no months set it keeps `fallback`
  // (an older listing's own wording), so editing a listing never silently rewrites it.
  const plural = (n, unit) => n + ' ' + unit + (n === 1 ? '' : 's');
  const duration = m => m % 12 === 0 ? plural(m / 12, 'year') : m > 12 && m % 6 === 0 ? (m / 12) + ' years' : plural(m, 'month');
  function experienceText(rules, fallback = '') {
    const min = Number(rules?.minimumMonths) || 0, target = Number(rules?.preferredMonths) || 0;
    if (min) return 'At least ' + duration(min) + (target > min ? ', ' + duration(target) + ' preferred' : '');
    if (target) return 'Freshers welcome, ' + duration(target) + ' preferred';
    return String(fallback || '').trim() || 'Freshers welcome';
  }
  // Older listings kept a free-text skills line beside their rules. Skills on it that the rules do not cover
  // count as Preferred with the default stars, so the form shows them ticked and the score counts them.
  function withListedSkills(rules, text) {
    const r = rules && typeof rules === 'object' ? rules : {};
    const have = new Set([...(r.skills || []), ...(r.softSkills || [])].map(s => norm(s.name)));
    const room = Math.max(0, 30 - have.size);
    const extra = String(text || '').split(',').map(s => s.replace(/\s+/g, ' ').trim())
      .filter(s => s && s.length <= 60 && !/[|<>]/.test(s) && !have.has(norm(s)) && have.add(norm(s))).slice(0, room);
    if (!extra.length) return r;
    const soft = new Set((root.CareerCatalog?.softSkills || []).map(norm));
    // On the listing's own scale, so a listing still on the old 1–100 scale shows them as 3 stars too.
    const top = Math.max(MAX_STARS, ...[...(r.skills || []), ...(r.softSkills || [])].map(s => Number(s.importance) || 1));
    const importance = DEFAULT_STARS * top / MAX_STARS;
    const pick = isSoft => extra.filter(s => soft.has(norm(s)) === isSoft).map(name => ({ name, essential: false, importance }));
    return { ...r, skills: [...(r.skills || []), ...pick(false)], softSkills: [...(r.softSkills || []), ...pick(true)] };
  }
  // [key, label, input type, hint, placeholder, wide]
  const sections = [
    { title: 'Education', subtitle: 'Leave a box empty to accept anyone. Applicants need only one of the courses or specialisations listed in a box.', fields: [
      ['qualifications', 'Required courses', 'text', 'Applicants with a different course are marked Not matched.', 'e.g. BCA, BTech, BSc Computer Science'],
      ['preferredQualifications', 'Preferred courses', 'text', 'Applicants with one of these score higher.', 'e.g. MCA, MTech'],
      ['specialisations', 'Required specialisations', 'text', 'Applicants with a different specialisation are marked Not matched.', 'e.g. Computer Science, IT'],
      ['preferredSpecialisations', 'Preferred specialisations', 'text', 'Applicants with one of these score higher.', 'e.g. Data Science, AI'],
      ['semesters', 'Current semester (students)', 'text', 'Optional, comma-separated.', 'e.g. 4, 5, 6'],
      ['graduationYears', 'Course completion year', 'text', 'Optional, comma-separated.', 'e.g. 2027, 2028']
    ] },
    { title: 'Experience', subtitle: 'Applicants tell you their months of this experience when they apply. The listing shows it as, for example, "At least 1 year".', fields: [
      ['minimum', 'Minimum (months)', 'number', '0 = freshers welcome. Applicants with fewer months are marked Not matched.'],
      ['preferred', 'Full points at (months)', 'number', 'Applicants score higher up to this many months. 0 = same as the minimum.'],
      ['experienceScope', 'What counts as relevant experience', 'text', 'Needed when either number is above 0. Applicants see this when they apply.', 'e.g. Python projects, internships or employment', true]
    ] },
    { title: 'Scoring weights', subtitle: 'How much each part counts towards the score out of 100. The usual 70 / 20 / 10 suits most roles.', weights: true, collapsed: true, fields: [
      ['skillsWeight', 'Skills', 'number'], ['academicsWeight', 'Education', 'number'], ['experienceWeight', 'Experience', 'number']
    ] }
  ];
  let mountCount = 0;
  function mount(container, rules) {
    const r = rules || {};
    const uid = 'mc' + (++mountCount);
    const values = { ...r, minimum: r.minimumMonths || 0, preferred: r.preferredMonths || 0, skillsWeight: r.weights?.skills ?? 70, academicsWeight: r.weights?.academics ?? 20, experienceWeight: r.weights?.experience ?? 10 };
    for (const key of ['qualifications','preferredQualifications','specialisations','preferredSpecialisations']) {
      if (terms) values[key] = terms.compact(values[key],key.toLowerCase().includes('qualifications') ? 'qualification' : 'specialisation');
    }
    const el = (tag, className, text) => { const node = document.createElement(tag); if (className) node.className = className; if (text != null) node.textContent = text; return node; };
    container.classList.add('mc');
    container.replaceChildren();

    // Groups of one form, not separate boxes. A collapsed group (scoring weights) opens on demand.
    function section(title, subtitle, collapsed) {
      const box = el(collapsed ? 'details' : 'section', 'mc-section' + (collapsed ? ' mc-collapsible' : ''));
      const head = el(collapsed ? 'summary' : 'header', 'mc-section-head');
      const text = el('div');
      text.append(el('h4', 'mc-section-title', title));
      if (subtitle) text.append(el('p', 'mc-section-sub', subtitle));
      head.append(text); box.append(head); container.append(box);
      return { box, head };
    }
    function field(parent, key, label, hint, wide) {
      const wrap = el('div', 'field mc-field' + (wide ? ' mc-wide' : ''));
      const lab = el('label', '', label); lab.htmlFor = uid + '-' + key;
      wrap.append(lab); parent.append(wrap);
      return input => { input.id = lab.htmlFor; input.dataset.matchField = key; wrap.append(input); if (hint) wrap.append(el('p', 'field-hint', hint)); };
    }

    const catalog = root.CareerCatalog || { areas: {}, softSkills: [] };
    const selectors = {};
    const target = section('Field of work', 'Choosing a field suggests its skills below. Applicants who chose a different field in their profile are marked Not matched, so leave it as Any to consider everyone.');
    const targetGrid = el('div', 'mc-grid'); target.box.append(targetGrid);
    for (const [key, label] of [['careerArea', 'Career area'], ['careerField', 'Field']]) {
      const select = document.createElement('select'); selectors[key] = select;
      field(targetGrid, key, label)(select);
    }
    function options(select, items, value) {
      select.replaceChildren(new Option('Any', ''), ...items.map(x => new Option(x, x)));
      select.value = value || '';
    }
    options(selectors.careerArea, Object.keys(catalog.areas), r.careerArea);
    options(selectors.careerField, Object.keys(catalog.areas[selectors.careerArea.value] || {}), r.careerField);

    const skillGroups = {};
    const clampStars = value => Math.min(MAX_STARS, Math.max(1, Math.round(Number(value) || DEFAULT_STARS)));
    // Saved rules are converted once; rows rebuilt later (field change) already hold star values.
    const savedTop = Math.max(MAX_STARS, ...[...(r.skills || []), ...(r.softSkills || [])].map(s => Number(s.importance) || 1));
    const savedStars = rules => (rules || []).map(s => ({ ...s, importance: clampStars((Number(s.importance) || 1) * MAX_STARS / savedTop) }));
    const starIcon = () => {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', 'M12 2.6l2.9 5.9 6.5.95-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.05 1.1-6.5-4.7-4.6 6.5-.95z');
      svg.append(path);
      return svg;
    };
    function updateCount(key) {
      const g = skillGroups[key]; if (!g) return;
      const n = g.list.querySelectorAll('input[type="checkbox"]:checked').length;
      g.count.textContent = n ? n + ' selected' : 'None selected';
      g.count.classList.toggle('is-active', n > 0);
    }
    function skillRows(key, selected = []) {
      const g = skillGroups[key]; if (!g) return;
      const available = key === 'softSkills' ? catalog.softSkills : (catalog.areas[selectors.careerArea.value]?.[selectors.careerField.value] || []);
      g.list.replaceChildren();
      const names = [...new Set([...available, ...selected.map(s => s.name)])].filter((name, index, all) => all.findIndex(x => norm(x) === norm(name)) === index);
      if (!names.length) {
        g.list.append(el('p', 'mc-empty', key === 'skills' ? 'Choose a career area and field above to see suggested skills, or add your own below.' : 'No soft skills available. Add your own below.'));
      }
      names.forEach(name => skillRow(key, name, selected.find(s => norm(s.name) === norm(name))));
      updateCount(key);
    }
    // A choice made of buttons in an ARIA radio group, not radio inputs, so the admin form's FormData never picks it up.
    // Arrow keys, Home and End move the choice; only the chosen button is a Tab stop. Returns pick(index, focus).
    function radioGroup(group, label, buttons, onPick) {
      let current = 0;
      group.setAttribute('role', 'radiogroup'); group.setAttribute('aria-label', label);
      const pick = (index, focus) => {
        current = index;
        buttons.forEach((button, i) => { button.setAttribute('aria-checked', String(i === index)); button.tabIndex = i === index ? 0 : -1; });
        onPick(index);
        if (focus) buttons[index].focus();
      };
      buttons.forEach((button, i) => {
        button.type = 'button'; button.setAttribute('role', 'radio');
        button.addEventListener('click', () => pick(i, true));
        group.append(button);
      });
      group.addEventListener('keydown', e => {
        const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key], jump = { Home: 0, End: buttons.length - 1 }[e.key];
        if (step === undefined && jump === undefined) return;
        e.preventDefault();
        pick(jump ?? Math.min(buttons.length - 1, Math.max(0, current + step)), true);
      });
      return pick;
    }
    function skillRow(key, name, rule) {
      const g = skillGroups[key];
      const row = el('div', 'mc-skill'); row.dataset.skillGroup = key;
      const label = el('label', 'mc-skill-name'), check = document.createElement('input');
      check.type = 'checkbox'; check.value = name; check.checked = !!rule; check.defaultChecked = !!rule;
      label.append(check, el('span', '', name));
      const controls = el('div', 'mc-skill-controls');
      // Preferred | Essential toggle
      const kind = el('div', 'mc-kind');
      const kindButtons = REQUIREMENTS.map(([value, text]) => { const button = el('button', 'mc-kind-option', text); button.dataset.value = value; return button; });
      const pickKind = radioGroup(kind, name + ' requirement', kindButtons, i => { row.dataset.requirement = REQUIREMENTS[i][0]; sync(); });
      // 1–5 star importance
      const impWrap = el('div', 'mc-importance'); impWrap.append(el('span', 'mc-importance-label', 'Importance'));
      const stars = el('div', 'mc-stars');
      const starButtons = Array.from({ length: MAX_STARS }, (_, i) => {
        const button = el('button', 'mc-star'); button.title = (i + 1) + ' of ' + MAX_STARS;
        button.setAttribute('aria-label', (i + 1) + ' of ' + MAX_STARS + ' stars'); button.append(starIcon());
        return button;
      });
      const pickStars = radioGroup(stars, name + ' importance', starButtons, i => {
        row.dataset.importance = i + 1;
        starButtons.forEach((button, j) => button.classList.toggle('is-lit', j <= i));
      });
      impWrap.append(stars);
      controls.append(kind, impWrap);
      function sync() {
        row.classList.toggle('is-on', check.checked);
        row.classList.toggle('is-essential', check.checked && row.dataset.requirement === 'essential');
        [...kindButtons, ...starButtons].forEach(button => { button.disabled = !check.checked; });
      }
      pickKind(rule?.essential ? 1 : 0);
      pickStars((rule ? clampStars(rule.importance) : DEFAULT_STARS) - 1);
      check.addEventListener('change', () => { sync(); updateCount(key); });
      row.append(label, controls); g.list.append(row);
      return row;
    }
    // "Add more": a skill that isn't in the list is added ticked; one that is gets ticked instead of duplicated.
    function addSkill(key, raw) {
      const g = skillGroups[key];
      const name = String(raw || '').replace(/\s+/g, ' ').trim().slice(0, 60);
      if (!name) { g.error.textContent = 'Type a skill name first.'; return false; }
      if (name.includes('|')) { g.error.textContent = 'Skill names cannot contain “|”.'; return false; }
      const existing = [...g.list.querySelectorAll('input[type="checkbox"]')].find(c => norm(c.value) === norm(name));
      const check = existing || skillRow(key, name).querySelector('input[type="checkbox"]');
      g.list.querySelector('.mc-empty')?.remove();
      if (!check.checked) { check.checked = true; check.dispatchEvent(new Event('change')); }
      check.closest('.mc-skill').scrollIntoView({ block: 'nearest' });
      g.error.textContent = '';
      return true;
    }
    for (const [key, title, example] of [['skills', 'Technical skills', 'TensorFlow'], ['softSkills', 'Soft skills', 'Public speaking']]) {
      const s = section(title, key === 'skills'
        ? 'Tick what the job needs. Essential means must have: applicants who have not listed it are marked Needs information for you to check. Stars set how much each skill counts.'
        : 'Tick the ones that matter for this role, the same way.');
      const count = el('span', 'mc-count');
      s.head.append(count);
      const list = el('div', 'mc-skill-grid'); s.box.append(list);
      const add = el('div', 'mc-add-skill');
      const input = document.createElement('input'); input.type = 'text'; input.maxLength = 60;
      input.placeholder = 'Add more ' + (key === 'skills' ? 'skills' : 'soft skills') + ', e.g. ' + example;
      input.setAttribute('aria-label', 'Add more ' + title.toLowerCase());
      const button = el('button', 'mc-add-skill-btn', '+ Add'); button.type = 'button';
      const error = el('p', 'mc-add-skill-error'); error.setAttribute('role', 'status');
      add.append(input, button); s.box.append(add, error);
      skillGroups[key] = { list, count, error };
      const submit = () => { if (addSkill(key, input.value)) input.value = ''; input.focus(); };
      button.addEventListener('click', submit);
      // Enter adds the skill instead of submitting the job form
      input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
      skillRows(key, savedStars(r[key]));
    }
    // Ticked technical skills (including ones HR typed in) stay ticked when the interest or field changes.
    const tickedSkills = () => [...skillGroups.skills.list.querySelectorAll('.mc-skill')].filter(row => row.querySelector('input[type="checkbox"]').checked)
      .map(row => ({ name: row.querySelector('input[type="checkbox"]').value, essential: row.dataset.requirement === 'essential', importance: Number(row.dataset.importance) || DEFAULT_STARS }));
    selectors.careerArea.addEventListener('change', () => { options(selectors.careerField, Object.keys(catalog.areas[selectors.careerArea.value] || {})); skillRows('skills', tickedSkills()); });
    selectors.careerField.addEventListener('change', () => skillRows('skills', tickedSkills()));

    sections.forEach(def => {
      const s = section(def.title, def.subtitle, def.collapsed);
      const grid = el('div', 'mc-grid' + (def.weights ? ' mc-grid-3' : '')); s.box.append(grid);
      const weightInputs = [];
      def.fields.forEach(([key, label, type, hint, placeholder, wide]) => {
        const input = document.createElement('input'); input.type = type;
        if (type === 'number') { input.min = '0'; input.max = def.weights ? '100' : '600'; input.step = '1'; }
        if (placeholder) input.placeholder = placeholder;
        input.value = Array.isArray(values[key]) ? values[key].join(', ') : values[key] ?? '';
        input.defaultValue = input.value;
        field(grid, key, label, hint, wide)(input);
        if (def.weights) weightInputs.push(input);
      });
      if (def.weights) {
        const total = el('span', 'mc-count');
        s.head.append(total);
        const update = () => {
          const sum = weightInputs.reduce((a, i) => a + (Number(i.value) || 0), 0);
          total.textContent = 'Total ' + sum + ' / 100';
          total.classList.toggle('is-active', sum === 100);
          total.classList.toggle('is-error', sum !== 100);
          if (sum !== 100 && def.collapsed) s.box.open = true;
        };
        weightInputs.forEach(i => i.addEventListener('input', update));
        update();
      }
    });
  }
  function read(container) {
    const values = Object.fromEntries([...container.querySelectorAll('[data-match-field]')].map(i => [i.dataset.matchField, i.value]));
    for (const key of ['skills','softSkills']) {
      values[key] = [...container.querySelectorAll('[data-skill-group="' + key + '"]')].filter(row => row.querySelector('input[type="checkbox"]').checked).map(row => [row.querySelector('input[type="checkbox"]').value,row.dataset.requirement,row.dataset.importance].join(' | ')).join('\n');
    }
    const rules = parse(values);
    // A career field alone gives no score, so the form asks for something applicants can be scored on.
    if (!rules.skills.length && !rules.softSkills.length && !rules.qualifications.length && !rules.specialisations.length &&
        !rules.preferredQualifications.length && !rules.preferredSpecialisations.length && !rules.minimumMonths && !rules.preferredMonths) {
      throw new Error('Tick at least one skill (or set a course or experience) so applicants can be scored.');
    }
    return rules;
  }
  const labels = { matched: 'Matched', needs_information: 'Needs information', not_matched: 'Requirement not met — HR review', unconfigured: 'Rules not configured', pending: 'Matching in progress', processing_failed: 'Matching failed' };
  function banner(result, escape) {
    const r = result || { status: 'pending' };
    const components = r.components || {};
    const breakdown = Object.entries(components).map(([key, c]) => `${key}: ${c.points} / ${c.weight}`).join(' · ');
    return `<div class="app-match-banner ${r.status === 'matched' ? 'high' : 'medium'}" style="display:block"><strong>${escape(labels[r.status] || r.status)}${typeof r.score === 'number' && Number.isFinite(r.score) ? ' — ' + escape(String(r.score)) + '% job match' : ''}</strong><div>${escape(breakdown)}</div><details><summary>Why this result?</summary>${(r.reasons || []).map(x => '<div>' + escape(x) + '</div>').join('')}<p>${r.profileUpdatedAt ? 'Uses updated profile information; the original submission is retained.' : 'Uses submitted information.'} Candidate-provided evidence. Score measures configured job fit, not hiring probability. Hiring decisions remain with HR.</p></details></div>`;
  }
  root.ApplicantMatching = { parse, mount, read, banner, labels, skillsLine, experienceText, withListedSkills };
  if (typeof module !== 'undefined') module.exports = root.ApplicantMatching;
})(typeof window === 'undefined' ? globalThis : window);

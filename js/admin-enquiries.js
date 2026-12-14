/* HR console: Enquiries. Every form people send from the site, shown like a spreadsheet.
   Reads consultation_requests, course_enrollments, dyf_seat_requests and genai_enquiries, which only
   staff can read (is_admin() policies). Staff can set a follow-up status on the forms that have one,
   search, filter, and download the rows as an Excel file with one sheet per form.
   Everything people typed is shown as text, never as markup. */
(function () {
  const SOURCES = {
    consultation: {
      label: 'Career consultation', sheet: 'Consultation', table: 'consultation_requests', tone: 'blue', followUp: true,
      details: r => r.situation, cols: [['situation', 'I am a']]
    },
    course: {
      label: 'Course enrolment', sheet: 'Course enrolment', table: 'course_enrollments', tone: 'amber', followUp: false,
      details: r => [r.enrolled_course, r.learning_mode].filter(Boolean).join(' · '),
      cols: [['enrolled_course', 'Course'], ['qualification', 'Qualification'], ['status', 'Current status'],
        ['learning_mode', 'Mode'], ['batch_time', 'Batch'], ['comments', 'Comments', 'wrap']]
    },
    dyf: {
      label: 'Design Your Future', sheet: 'Design Your Future', table: 'dyf_seat_requests', tone: 'violet', followUp: true,
      details: r => r.situation, cols: [['situation', 'I am a']]
    },
    genai: {
      label: 'GenAI course', sheet: 'GenAI course', table: 'genai_enquiries', tone: 'green', followUp: true,
      details: r => r.python_level, cols: [['python_level', 'Python level']]
    }
  };
  // Follow-up steps for the forms that have a status column (new by default).
  const FOLLOW = [['new', 'New'], ['contacted', 'Contacted'], ['converted', 'Converted'], ['not_interested', 'Not interested']];
  const followLabel = v => (FOLLOW.find(([k]) => k === v) || [v, v || ''])[1];
  const PAGE = 200;

  let rows = [], failed = [], sheet = 'all', shown = PAGE, token = 0;
  const $ = id => document.getElementById(id);
  function el(tag, text, cls) {
    const n = document.createElement(tag);
    if (text != null) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  }
  const client = () => (typeof supabaseClient !== 'undefined' ? supabaseClient : null);

  function pagePath(url) {
    if (!url) return '';
    try { return new URL(url).pathname.replace(/\.html$/, '') || '/'; } catch (e) { return String(url).slice(0, 80); }
  }
  // A readable "where on the site" for a form's page address, e.g. "Enrol page (data-analytics)".
  const PAGE_NAMES = {
    '/career-consultation': 'Career consultation page', '/enroll': 'Enrol page', '/job-portal': 'Job portal page',
    '/': 'Home page', '/index': 'Home page', '/finishing-school': 'Finishing school page', '/tech-school': 'Tech school page',
    '/b-school': 'B-school page', '/placements': 'Placements page', '/our-story': 'Our story page', '/talent-hunt': 'Talent hunt page'
  };
  function enquiredFrom(url) {
    if (!url) return '';
    try {
      const u = new URL(url), path = u.pathname.replace(/\.html$/, '').replace(/(.)\/$/, '$1') || '/';
      let name = PAGE_NAMES[path] || (/course-details$/.test(path) ? 'Course page: ' + path.slice(1) : 'Page: ' + path);
      const course = u.searchParams.get('course');
      if (course) name += ' (' + course + ')';
      if (/kompetenzentech\.com$/i.test(u.hostname)) name += ' - old kompetenzentech.com address';
      return name;
    } catch (e) { return String(url).slice(0, 80); }
  }
  function entry(source, r) {
    const s = SOURCES[source];
    return {
      source, id: r.id, at: r.created_at, name: r.name || '', phone: r.phone || '', email: r.email || '',
      details: s.details(r) || '', page: enquiredFrom(r.page_url) || pagePath(r.page_url), url: r.page_url || '',
      follow: s.followUp ? (r.status || 'new') : null, raw: r
    };
  }
  // "28 Nov, 11:06 am" this year, "28 Nov 2025, 11:06 am" before.
  function when(at) {
    if (!at) return '';
    const d = new Date(at), thisYear = d.getFullYear() === new Date().getFullYear();
    return d.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: thisYear ? undefined : 'numeric', hour: 'numeric', minute: '2-digit' });
  }

  // ---------- loading ----------
  async function load() {
    const db = client();
    if (!db || !$('enq-sheet')) return;
    const my = ++token;
    $('enq-summary').textContent = 'Loading enquiries…';
    const results = await Promise.all(Object.entries(SOURCES).map(async ([key, s]) => {
      try {
        const { data, error } = await db.from(s.table).select('*').order('created_at', { ascending: false }).limit(2000);
        return { key, data: Array.isArray(data) ? data : [], error };
      } catch (error) { return { key, data: [], error }; }
    }));
    if (my !== token) return;
    rows = []; failed = [];
    results.forEach(({ key, data, error }) => {
      if (error) failed.push(key);
      else data.forEach(r => rows.push(entry(key, r)));
    });
    rows.sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')));
    const badge = $('enq-counter-badge');
    if (badge) badge.textContent = String(rows.length);
    render();
  }

  function clear() {
    token++;
    rows = []; failed = [];
    if ($('enq-sheet')) $('enq-sheet').replaceChildren();
    const badge = $('enq-counter-badge');
    if (badge) badge.textContent = '0';
  }

  // ---------- what is shown ----------
  function visible(source) {
    const q = ($('enq-search').value || '').trim().toLowerCase(), f = $('enq-follow').value;
    return rows.filter(r => (source === 'all' || r.source === source)
      && (!f || r.follow === f)
      && (!q || [r.name, r.phone, r.email, r.details, SOURCES[r.source].label].join(' ').toLowerCase().includes(q)));
  }

  function phoneLink(phone) {
    const digits = String(phone || '').replace(/\D/g, '');
    if (digits.length < 10) return phone || '';
    const a = el('a', phone);
    a.href = 'https://wa.me/' + digits; a.target = '_blank'; a.rel = 'noopener noreferrer';
    a.title = 'Open a WhatsApp chat';
    return a;
  }
  function mailLink(email) {
    if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email || '')) return email || '';
    const a = el('a', email);
    a.href = 'mailto:' + encodeURIComponent(email).replace(/%40/g, '@');
    return a;
  }
  function formChip(source) {
    const s = SOURCES[source];
    const c = el('span', null, 'form-chip tone-' + s.tone);
    c.append(el('i'), el('span', s.label));
    return c;
  }
  function followCell(r) {
    if (r.follow === null) { const d = el('span', '–', 'dim'); d.title = 'This form has no follow-up status'; return d; }
    const select = el('select', null, 'follow f-' + r.follow);
    select.setAttribute('aria-label', 'Follow-up for ' + (r.name || 'this enquiry'));
    FOLLOW.forEach(([k, label]) => select.append(new Option(label, k, false, k === r.follow)));
    if (!FOLLOW.some(([k]) => k === r.follow)) select.append(new Option(r.follow, r.follow, true, true));
    select.addEventListener('change', () => setFollow(r, select));
    return select;
  }

  function columns(source) {
    const cols = [{ head: 'Received', cell: r => when(r.at) }];
    if (source === 'all') cols.push({ head: 'Form', cell: r => formChip(r.source) });
    cols.push({ head: 'Name', cell: r => r.name, cls: 'strong' });
    cols.push({ head: source === 'course' ? 'Phone' : source === 'all' ? 'Phone / WhatsApp' : 'WhatsApp', cell: r => phoneLink(r.phone) });
    // Follow-up early, so it is on screen without scrolling sideways.
    if (source === 'all' || SOURCES[source].followUp) cols.push({ head: 'Follow-up', cell: followCell });
    if (source === 'all' || source === 'course') cols.push({ head: 'Email', cell: r => mailLink(r.email) });
    if (source === 'all') cols.push({ head: 'Details', cell: r => r.details, cls: 'wrap' });
    else SOURCES[source].cols.forEach(([key, head, cls]) => cols.push({ head, cell: r => r.raw[key] || '', cls }));
    cols.push({ head: 'Enquired from', cell: r => { const t = el('span', r.page); if (r.url) t.title = r.url; return t; }, cls: 'dim' });
    return cols;
  }

  function summarise(list) {
    const scope = sheet === 'all' ? rows : rows.filter(r => r.source === sheet);
    const weekAgo = Date.now() - 7 * 864e5;
    $('enq-summary').textContent = list.length + ' shown · ' + scope.filter(r => r.follow === 'new').length + ' new · '
      + scope.filter(r => r.at && new Date(r.at).getTime() >= weekAgo).length + ' in the last 7 days';
  }

  function render() {
    if (!$('enq-sheet')) return;
    // Sheet tabs with each form's total.
    const tabs = [['all', 'All forms', null]].concat(Object.entries(SOURCES).map(([k, s]) => [k, s.label, s.tone]));
    $('enq-tabs').replaceChildren(...tabs.map(([key, label, tone]) => {
      const b = el('button', null, 'enq-tab' + (tone ? ' tone-' + tone : ''));
      b.type = 'button';
      b.setAttribute('aria-pressed', String(sheet === key));
      if (tone) b.append(el('i'));
      b.append(el('span', label), el('span', String(key === 'all' ? rows.length : rows.filter(r => r.source === key).length), 'n'));
      b.addEventListener('click', () => { sheet = key; shown = PAGE; render(); });
      return b;
    }));

    const note = $('enq-note');
    note.hidden = !failed.length;
    note.textContent = failed.length ? 'Could not load ' + failed.map(k => SOURCES[k].label).join(', ') + '. Its table may not be set up in the database yet; the other forms are shown.' : '';

    const list = visible(sheet);
    const scope = sheet === 'all' ? rows : rows.filter(r => r.source === sheet);
    summarise(list);

    const empty = $('enq-empty');
    empty.style.display = list.length ? 'none' : 'block';
    empty.textContent = scope.length ? 'No enquiries match the search or follow-up filter.' : 'No enquiries from this form yet.';

    const cols = columns(sheet);
    const table = el('table', null, 'sheet');
    const head = el('tr');
    head.append(el('th', '#', 'rn'), ...cols.map(c => el('th', c.head)));
    const thead = el('thead'); thead.append(head);
    const tbody = el('tbody');
    list.slice(0, shown).forEach((r, i) => {
      const tr = el('tr');
      tr.append(el('td', String(i + 1), 'rn'));
      cols.forEach(c => {
        const td = el('td', null, c.cls || '');
        const v = c.cell(r);
        if (v instanceof Node) td.append(v);
        else { td.textContent = v == null ? '' : String(v); if (td.textContent.length > 30) td.title = td.textContent; }
        tr.append(td);
      });
      tbody.append(tr);
    });
    table.append(thead, tbody);
    $('enq-sheet').replaceChildren(table);
    $('enq-sheet').hidden = !list.length;
    $('enq-more').hidden = list.length <= shown;
    $('enq-more').textContent = 'Show ' + Math.min(PAGE, list.length - shown) + ' more';
  }

  // ---------- follow-up ----------
  async function setFollow(r, select) {
    const value = select.value, before = r.follow;
    select.disabled = true;
    try {
      const { data, error } = await client().from(SOURCES[r.source].table).update({ status: value }).eq('id', r.id).select('id');
      if (error) throw error;
      if (!Array.isArray(data) || !data.length) throw new Error('This enquiry could not be updated. Please refresh.');
      r.follow = value; r.raw.status = value;
      select.className = 'follow f-' + value;
      if ($('enq-follow').value) render(); // it may no longer match the filter
      else summarise(visible(sheet)); // keep the table (and the focus) as it is; just recount
    } catch (e) {
      select.value = before;
      alert('Could not save the follow-up: ' + ((e && e.message) || e));
    } finally { select.disabled = false; }
  }

  // ---------- Excel ----------
  function download() {
    if (!window.XLSX) { alert('The Excel download is not available right now. Please refresh the page and try again.'); return; }
    const book = XLSX.utils.book_new();
    if (sheet === 'all') { // one combined sheet first, so nothing is missed by opening only the first tab
      const all = visible('all').map(r => ({
        Received: r.at ? new Date(r.at) : '', Form: SOURCES[r.source].label, Name: r.name, 'Phone / WhatsApp': r.phone, Email: r.email,
        Details: r.details, 'Other details': r.source === 'course' ? [r.raw.qualification, r.raw.status, r.raw.batch_time, r.raw.comments].filter(Boolean).join(' · ') : '',
        'Enquired from': r.page, 'Page address': r.url, 'Follow-up': r.follow === null ? '' : followLabel(r.follow)
      }));
      const wsAll = XLSX.utils.json_to_sheet(all.length ? all : [{ Received: '', Form: 'No enquiries' }], { cellDates: true, dateNF: 'dd mmm yyyy hh:mm' });
      const hs = Object.keys(all[0] || { Received: '', Form: '' });
      wsAll['!cols'] = hs.map(h => ({ wch: Math.min(48, Math.max(h.length + 2, ...all.map(o => String(o[h] instanceof Date ? 'dd mmm yyyy hh:mm' : o[h] || '').length + 2))) }));
      XLSX.utils.book_append_sheet(book, wsAll, 'All enquiries');
    }
    (sheet === 'all' ? Object.keys(SOURCES) : [sheet]).forEach(key => {
      const s = SOURCES[key];
      const data = visible(key).map(r => {
        const o = { Received: r.at ? new Date(r.at) : '', Name: r.name, [key === 'course' ? 'Phone' : 'WhatsApp']: r.phone };
        if (key === 'course') o.Email = r.email;
        s.cols.forEach(([k, head]) => { o[head] = r.raw[k] || ''; });
        o['Enquired from'] = r.page;
        o['Page address'] = r.raw.page_url || '';
        if (s.followUp) o['Follow-up'] = followLabel(r.follow);
        return o;
      });
      const ws = XLSX.utils.json_to_sheet(data.length ? data : [{ Received: '', Name: 'No enquiries' }], { cellDates: true, dateNF: 'dd mmm yyyy hh:mm' });
      const heads = Object.keys(data[0] || { Received: '', Name: '' });
      ws['!cols'] = heads.map(h => ({ wch: Math.min(48, Math.max(h.length + 2, ...data.map(o => String(o[h] instanceof Date ? 'dd mmm yyyy hh:mm' : o[h] || '').length + 2))) }));
      XLSX.utils.book_append_sheet(book, ws, s.sheet.slice(0, 31));
    });
    XLSX.writeFile(book, 'kompetenzen-enquiries-' + sheet + '-' + new Date().toISOString().slice(0, 10) + '.xlsx');
  }

  // ---------- wiring ----------
  document.addEventListener('DOMContentLoaded', () => {
    if (!$('enq-sheet')) return;
    $('enq-search').addEventListener('input', () => { shown = PAGE; render(); });
    $('enq-follow').addEventListener('change', () => { shown = PAGE; render(); });
    $('enq-refresh').addEventListener('click', load);
    $('enq-download').addEventListener('click', download);
    $('enq-more').addEventListener('click', () => { shown += PAGE; render(); });
  });

  // The staff gate calls renderLeads() after sign-in and clearLeads() when the console locks.
  window.renderLeads = load;
  window.clearLeads = clear;
})();

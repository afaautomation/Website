(function (root) {
  'use strict';
  const normalize = value => String(value ?? '').normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ');
  // Spelling aliases only. Different qualifications, disciplines and skills remain distinct.
  const groups = {
    qualification: [
      ['BSc', 'B.Sc', 'B.Sc.', 'B Sc', 'Bachelor of Science'],
      ['BTech', 'B.Tech', 'B.Tech.', 'B Tech', 'Bachelor of Technology'],
      ['BE', 'B.E', 'B.E.', 'B E', 'Bachelor of Engineering'],
      ['ME', 'M.E', 'M.E.', 'M E', 'Master of Engineering'],
      ['BCA', 'B.C.A', 'B.C.A.', 'Bachelor of Computer Applications'],
      ['MSc', 'M.Sc', 'M.Sc.', 'M Sc', 'Master of Science'],
      ['MTech', 'M.Tech', 'M.Tech.', 'M Tech', 'Master of Technology'],
      ['MCA', 'M.C.A', 'M.C.A.', 'Master of Computer Applications'],
      ['BCom', 'B.Com', 'B.Com.', 'B Com', 'Bachelor of Commerce'],
      ['MCom', 'M.Com', 'M.Com.', 'M Com', 'Master of Commerce'],
      ['BA', 'B.A', 'B.A.', 'Bachelor of Arts'],
      ['MA', 'M.A', 'M.A.', 'Master of Arts'],
      ['BBA', 'B.B.A.', 'Bachelor of Business Administration'],
      ['MBA', 'M.B.A.', 'Master of Business Administration'],
      ['BEd', 'B.Ed', 'B.Ed.', 'Bachelor of Education'],
      ['MEd', 'M.Ed', 'M.Ed.', 'Master of Education'],
      ['BSW', 'B.S.W.', 'Bachelor of Social Work'],
      ['MSW', 'M.S.W.', 'Master of Social Work'],
      ['LLB', 'LL.B', 'LL.B.', 'Bachelor of Laws'],
      ['LLM', 'LL.M', 'LL.M.', 'Master of Laws'],
      ['BPharm', 'B.Pharm', 'B.Pharm.', 'Bachelor of Pharmacy'],
      ['MPharm', 'M.Pharm', 'M.Pharm.', 'Master of Pharmacy'],
      ['BDS', 'B.D.S.', 'Bachelor of Dental Surgery'],
      ['MBBS', 'M.B.B.S.']
    ],
    specialisation: [
      ['Computer Science', 'CS'], ['Artificial Intelligence', 'AI'], ['Information Technology', 'IT'],
      ['Computer Science and Engineering', 'CSE'], ['Electronics and Communication Engineering', 'Electronics & Communication Engineering', 'ECE'],
      ['Electrical and Electronics Engineering', 'Electrical & Electronics Engineering', 'EEE'],
      ['Artificial Intelligence and Machine Learning', 'Artificial Intelligence & Machine Learning', 'AI & ML', 'AI and ML', 'AI/ML', 'AIML']
    ],
    skills: [['JavaScript', 'JS'], ['PostgreSQL', 'Postgres'], ['Excel', 'Microsoft Excel'], ['Power BI', 'PowerBI']],
    softSkills: [['Problem-solving', 'Problem solving'], ['Teamwork', 'Team work'], ['Time management', 'Time-management']]
  };
  // Free-text job keywords may describe skills, subjects or career fields.
  // Keep these aliases separate from strict qualification/eligibility checks.
  groups.keywords = [...groups.skills, ...groups.softSkills, ...groups.specialisation, ...groups.qualification,
    ['Machine Learning', 'ML'], ['Natural Language Processing', 'NLP'],
    ['Human Resources', 'HR'], ['Search Engine Optimization', 'Search Engine Optimisation', 'SEO'],
    ['Computer Aided Design', 'Computer-Aided Design', 'CAD'],
    ['Customer Relationship Management', 'CRM'], ['Quality Assurance', 'QA']];
  // Each spelling → its normalised group, built once. Looking groups up by scanning and re-normalising every
  // spelling on each call made scoring take about 5 ms per applicant; this makes it a single map lookup.
  // When a spelling is in two groups, the first group wins, as the scan did.
  const index = {};
  for (const [kind, list] of Object.entries(groups)) {
    const map = new Map();
    for (const group of list) {
      const spellings = group.map(normalize);
      for (const spelling of spellings) if (!map.has(spelling)) map.set(spelling, spellings);
    }
    index[kind] = map;
  }
  const groupOf = (text, kind) => (index[kind] && index[kind].get(text)) || null;
  function canonical(value, kind) {
    const text = normalize(value);
    const group = groupOf(text, kind);
    return group ? group[0] : text;
  }
  function expand(values, kind) {
    const result = [];
    for (const value of values || []) {
      const text = normalize(value);
      result.push(...(groupOf(text, kind) || [text]));
    }
    return [...new Set(result.filter(Boolean))];
  }
  function compact(values, kind) {
    return [...new Set((values || []).map(v => canonical(v, kind)).filter(Boolean))];
  }
  root.MatchingTerms = { canonical, expand, compact };
  if (typeof module !== 'undefined') module.exports = root.MatchingTerms;
})(typeof window === 'undefined' ? globalThis : window);

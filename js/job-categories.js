/* Categories of job and internship listings: the one list used by the HR console (admin.html) and the public
 * jobs and internships pages. To add one, add a line here: [value saved in the database, full name, short name].
 * Values are lowercase letters and hyphens only. Never change or remove a value that listings already use. */
window.JOB_CATEGORIES = [
  ['tech', 'Tech', 'Technical'],
  ['hr', 'HR & Management', 'HR'],
  ['sales', 'Sales', 'Sales'],
  ['marketing', 'Marketing', 'Marketing'],
  ['finance', 'Finance & Accounting', 'Finance'],
  ['design', 'Design & Creative', 'Design'],
  ['support', 'Customer Support', 'Support'],
  ['operations', 'Operations & Admin', 'Operations'],
  ['engineering', 'Core Engineering', 'Engineering'],
  ['healthcare', 'Healthcare', 'Healthcare'],
  ['education', 'Education & Training', 'Education'],
  ['hospitality', 'Hospitality & Tourism', 'Hospitality'],
  ['logistics', 'Logistics & Supply Chain', 'Logistics'],
  ['other', 'Other', 'Other']
];
window.JOB_CATEGORY_LABELS = Object.fromEntries(window.JOB_CATEGORIES.map(function (c) { return [c[0], c[1]]; }));

(function (root) {
  'use strict';
  let worker, cancel, generation = 0, cachedKey, pending, cachedRows = [];
  const labels = { matched: 'Matched', not_matched: 'Not matched', needs_information: 'Needs information', unconfigured: 'Matching not configured' };
  function reset() {
    generation++;
    worker?.terminate(); worker = null;
    cancel?.(); cancel = null; cachedKey = null; pending = null; cachedRows = [];
  }
  function score(rules, applicants, onProgress) {
    return new Promise((resolve, reject) => {
      const active = new Worker('/js/local-ai-worker.mjs', { type: 'module' });
      worker = active;
      const finish = () => { active.terminate(); if (worker === active) { worker = null; cancel = null; } };
      cancel = () => { finish(); reject(Error('Review cancelled')); };
      active.onerror = () => { finish(); reject(Error('AI could not start. Check the installed model files and retry.')); };
      active.onmessage = ({ data }) => {
        if (worker !== active) return;
        if (data.type === 'status') onProgress(data.text);
        if (data.type === 'error') { finish(); reject(Error(data.message)); }
        if (data.type === 'complete') { finish(); resolve(data.results); }
      };
      active.postMessage({ type: 'score', rules, applicants: applicants.map(a => {
        const e = a.matching_evidence || {}, c = e.career || {};
        return { id: a.id, evidence: { qualification: e.qualification, specialisation: e.specialisation,
          relevantMonths:e.relevantMonths, experienceScope:e.experienceScope, semester:e.semester, graduationYear:e.graduationYear,
          career: { area: c.area, field: c.field, skills: c.skills, softSkills: c.softSkills } } };
      }) });
    });
  }
  async function load({ key, rules, fetchPage, onProgress = () => {} }) {
    if (cachedKey === key && pending) return pending;
    reset(); cachedKey = key;
    const run = generation;
    pending = (async () => {
      const { makePlan, collectApplicants, resolveRules } = await import('./local-ai-core.mjs');
      const current = () => generation === run;
      if (!current()) throw Error('Review cancelled');
      onProgress('Loading applicants…');
      const applicants = await collectApplicants(fetchPage, current);
      const currentRules = resolveRules(applicants,rules);
      if (!applicants.length || (!makePlan(currentRules).length && !currentRules.preferredMonths && !currentRules.minimumMonths)) return applicants;
      try {
        const output = await score(currentRules, applicants, onProgress);
        if (!current()) throw Error('Review cancelled');
        const byId = new Map(output.map(r => [r.id, r.result]));
        if (byId.size !== applicants.length || applicants.some(a => !byId.has(a.id))) throw Error('AI returned incomplete results. Retry the analysis.');
        return applicants.map(a => ({ ...a, ai_result: byId.get(a.id) }));
      } catch (error) {
        if (!current()) throw error;
        return applicants.map(a => ({ ...a, ai_error: error.message }));
      }
    })();
    const rows = await pending;
    if (generation === run) cachedRows = rows;
    return rows;
  }
  function setHRStatus(id, status) {
    const row = cachedRows.find(a => String(a.id) === String(id));
    if (row) row.hr_status = status;
  }
  // One requirement check in plain words, for HR and companies.
  function plain(c) {
    if (c.label === 'Field of work') return c.reason;
    const has = c.provided && c.provided !== 'not provided' ? c.provided : 'nothing given';
    if (c.status === 'missing') return `${c.label}: not given in their profile (this job needs ${c.required}).`;
    switch (c.label) {
      case 'Technical skill': case 'Soft skill': return `Needs ${c.required}, which is not in their profile.`;
      case 'Required course': return `Needs ${c.required}; they have ${has}.`;
      case 'Required specialisation': return `Needs ${c.required}; they studied ${has}.`;
      case 'Relevant experience': return `Needs ${c.required} of relevant experience; they have ${has}.`;
      case 'Semester': return `Takes semester ${c.required}; they are in semester ${has}.`;
      case 'Completion year': return `Takes course completion in ${c.required}; theirs is ${has}.`;
      default: return `${c.label}: needs ${c.required}; they have ${has}.`;
    }
  }
  const joinList = items => items.length < 2 ? items.join('') : items.slice(0, -1).join(', ') + ' and ' + items[items.length - 1];
  const options = { infoAsNotMatched: false, candidateWording: false };
  // The reason a not-matched applicant is told, in plain words for the candidate (the WhatsApp {{reason}}).
  // Built from this listing's own requirements and what the applicant's profile does not show.
  const ACRONYMS = new Set(['hr', 'sql', 'mba', 'gst', 'crm', 'seo', 'erp', 'ms', 'it', 'ui', 'ux', 'api', 'aws', 'ai', 'bpo', 'kyc']);
  const NAMES = { python: 'Python', git: 'Git', canva: 'Canva', mongodb: 'MongoDB', excel: 'Excel', tally: 'Tally', figma: 'Figma', java: 'Java', javascript: 'JavaScript', react: 'React', linux: 'Linux', oop: 'OOP', 'ms office': 'MS Office' };
  // Skill names in a sentence: lower case, except acronyms and product names.
  const nice = t => { const x = String(t || '').trim().toLowerCase();
    return NAMES[x] || x.split(/\s+/).map(w => ACRONYMS.has(w) ? w.toUpperCase() : NAMES[w] || w).join(' '); };
  const andList = items => items.length < 2 ? items.join('') : items.slice(0, -1).join(', ') + ' and ' + items[items.length - 1];
  function candidateReason(app, wasInfo) {
    const ai = app.ai_result || {};
    const checks = (ai.checks || []).filter(c => c.status === 'unmet' || c.status === 'missing')
      .sort((a, b) => (a.status === 'unmet' ? 0 : 1) - (b.status === 'unmet' ? 0 : 1));
    const skillOf = c => nice(c.required);
    const skillChecks = checks.filter(c => /skill$/i.test(c.label));
    const other = checks.find(c => !/skill$/i.test(c.label));
    const skillLine = (names, soft) => {
      const shown = names.slice(0, 3), more = names.length > 3 ? ', plus a few other skills' : '';
      return `This role needs ${soft ? (names.length === 1 ? 'the soft skill ' : 'the soft skills ') : ''}${andList(shown)}${more}, which we couldn't see in your profile.`;
    };
    if (other && !skillChecks.length) {
      const req = nice(other.required);
      switch (other.label) {
        case 'Required course': return `This role is open to candidates with a ${req} background, which isn't in your profile yet.`;
        case 'Required specialisation': return `This role prefers candidates who studied ${req}, which isn't in your profile yet.`;
        case 'Relevant experience': return `This role needs about ${other.required} of relevant experience, and your profile shows less.`;
        case 'Semester': return `This role is open to candidates in semester ${other.required} of their course.`;
        case 'Completion year': return `This role is open to candidates completing their course in ${other.required}.`;
        case 'Field of work': return `This role is in ${req}, and your course and interests are in a different field.`;
      }
    }
    if (skillChecks.length) {
      const tech = skillChecks.filter(c => !/^soft/i.test(c.label)).map(skillOf), soft = skillChecks.filter(c => /^soft/i.test(c.label)).map(skillOf);
      return tech.length ? skillLine([...tech, ...soft], false) : skillLine(soft, true);
    }
    const gaps = (ai.details || []).filter(d => !d.credit && ['skills', 'softSkills', 'keywords'].includes(d.kind) && d.source !== 'Job title')
      .sort((a, b) => (a.kind === 'softSkills') - (b.kind === 'softSkills') || (b.weight || 0) - (a.weight || 0));
    if (gaps.length) {
      const soft = gaps.every(d => d.kind === 'softSkills');
      return skillLine([...new Set(gaps.map(d => nice(d.target)))], soft);
    }
    const bg = (ai.details || []).find(d => d.kind === 'background');
    if (bg && bg.credit === 0 && !wasInfo) return 'This role is in a different field from your course and interests.';
    if (wasInfo) return 'Your profile is missing some skills and course details, so we could not match it to this role.';
    return "Your skills and course don't closely match what this role needs right now.";
  }
  function review(app, minimum = 60) {
    const cutoff = Number.isFinite(Number(minimum)) ? Math.max(0, Math.min(100, Number(minimum))) : 60;
    const ai = app.ai_result;
    const score = Number.isFinite(ai?.score) && ai.score >= 0 && ai.score <= 100 ? ai.score : null;
    const eligibility = ai?.engine === 'keywords' && ai.eligibilityChecked ? 'matched' : app.match_result?.status || 'pending';
    const failed = (ai?.checks || []).filter(c => c.status === 'unmet');
    const missing = (ai?.checks || []).filter(c => c.status === 'missing');
    const storedFailures = (app.match_result?.reasons || []).filter(x => /does not meet|below essential|outside configured|explicitly not selected/i.test(x));
    let status, explanation;
    if (eligibility === 'unconfigured') {
      status = 'unconfigured'; explanation = 'Set this job’s skills or field of work to score its applicants.';
    } else if (eligibility === 'not_matched' || failed.length) {
      status = 'not_matched'; explanation = failed.length ? failed.slice(0,2).map(plain).join(' ') : storedFailures.slice(0,2).join(' ') || 'An essential requirement of this job is not met.';
    } else if(ai?.agent?.reviewNeeded) {
      status='needs_information';explanation=ai.agent.concerns.slice(0,2).join(' ');
    } else if (eligibility !== 'matched' || missing.length || ai?.hasEvidence === false || ai?.missingEvidence?.length) {
      status = 'needs_information'; explanation = missing.length ? missing.slice(0,2).map(plain).join(' ')
        : ai?.missingEvidence?.length ? `Their profile lists no skills yet, so ${joinList(ai.missingEvidence.slice(0,3))} cannot be checked. Ask them before deciding.`
        : ai?.hasEvidence === false ? 'Their profile has no skills, course or career interest yet.' : 'Their eligibility for this job has not been confirmed yet.';
    } else if (score === null) {
      status = 'needs_information'; explanation = app.ai_error ? 'Analysis is unavailable. It will retry automatically.' : 'This job has nothing to score applicants on yet. Add skills to the listing.';
    } else if (score < cutoff) {
      status = 'not_matched'; explanation = `${ai?.engine === 'keywords' ? 'Job fit' : 'Profile fit'} is ${score}/100; ${cutoff} is needed to match.`;
      const gaps = (ai?.engine === 'keywords' ? ai.missingKeywords || [] : []).slice(0,3);
      if (gaps.length) explanation += ` Not in their profile: ${joinList(gaps)}.`;
      const background = (ai?.details || []).find(d => d.kind === 'background');
      const field = (ai?.checks || []).find(c => c.label === 'Field of work' && c.status === 'met');
      if (field) explanation += ' ' + field.reason;
      else if (background && background.credit === 0) explanation += ' Their course and career interest are outside this job’s field.';
    } else {
      status = 'matched'; explanation = ai?.engine === 'keywords' ? `Job fit is ${score}/100 (${cutoff} needed)${(ai.checks || []).length ? ' and every requirement is met' : ''}.` : `Essential requirements are met and profile fit reaches ${cutoff}/100.`;
    }
    // The HR console treats an applicant who cannot be fully checked as Not matched (set by admin.html).
    // The employer portal leaves this off and keeps its Needs information review state.
    const wasInfo = status === 'needs_information';
    if (options.infoAsNotMatched && wasInfo) status = 'not_matched';
    if (options.candidateWording && status === 'not_matched') explanation = candidateReason(app, wasInfo);
    return { status, label: labels[status], score, minimum: cutoff, explanation };
  }

  // What the score rests on, in groups both the HR console and the employer portal show the same way:
  // [title, items, tone] where tone is 'ok' (has it), 'half' (part of the points), 'no' (missing) or 'q' (not given).
  function evidenceGroups(ai) {
    if (ai?.engine !== 'keywords') return [];
    const checks = Array.isArray(ai.checks) ? ai.checks : [], details = Array.isArray(ai.details) ? ai.details : [];
    const name = d => d.kind === 'background' ? 'Course and career interest in ' + d.target.replace(/^Background in /, '')
      : ['qualification', 'specialisation'].includes(d.kind) ? d.label + ': ' + d.target : d.target;
    const part = d => d.evidence === 'applied' ? `${d.target} (ticked when applying, not in their profile)`
      : d.evidence === 'related' ? `${name(d)} (related course: ${d.closest})`
      : d.kind === 'background' ? `${name(d)} (${d.closest})`
      : d.kind === 'experience' ? `${d.target} (has ${d.closest})` : d.target;
    // Short chips: the full sentence for the first unmet requirement is already the profile's headline reason.
    const unmet = c => c.label + ': ' + c.required + (c.label === 'Field of work' || /skill$/i.test(c.label) || !c.provided || c.provided === 'not provided' ? '' : ` (has ${c.provided})`);
    return [
      ['Requirements not met', checks.filter(c => c.status === 'unmet').map(unmet), 'no'],
      ['Has', details.filter(d => d.credit >= 1).map(name), 'ok'],
      ['Counts for part of the points', details.filter(d => d.credit > 0 && d.credit < 1).map(part), 'half'],
      ['Missing', details.filter(d => !d.credit && !d.unknown).map(name), 'no'],
      ['Not given in their profile', [...checks.filter(c => c.status === 'missing').map(c => c.label + ': ' + c.required),
        ...details.filter(d => !d.credit && d.unknown).map(name)], 'q']
    ].filter(([, items]) => items.length);
  }
  function page(applicants, { status = 'all', minimum = 60, offset = 0, limit = 25 } = {}) {
    const rows = applicants.map(a => ({ ...a, ai_review: review(a, minimum) }));
    const counts = { all: rows.length, matched: 0, not_matched: 0, needs_information: 0, unconfigured: 0 };
    rows.forEach(a => counts[a.ai_review.status]++);
    const filtered = rows.filter(a => status === 'all' || a.ai_review.status === status)
      .sort((a, b) => (b.ai_review.score ?? -1) - (a.ai_review.score ?? -1) ||
        String(a.created_at || '').localeCompare(String(b.created_at || '')) || String(a.id).localeCompare(String(b.id)));
    const start = Math.max(0, Math.min(Math.floor(Math.max(0, Number(offset) || 0) / limit) * limit,
      Math.max(0, Math.ceil(filtered.length / limit) - 1) * limit));
    return { rows: filtered.slice(start, start + limit), counts, total: filtered.length, offset: start };
  }
  function banner(app, escape) {
    const r = app.ai_review || review(app), ai = app.ai_result;
    if(ai?.engine === 'keywords') {
      // The same simple view as the employer portal: what they have and lack (the verdict and its one plain reason
      // sit in the profile's header). The point-by-point working is folded away for anyone checking the arithmetic.
      const agent=ai.agent || {};
      const chips=(items,tone)=>`<div class="fit-chips">${items.map(x=>`<span class="${tone}">${escape(x)}</span>`).join('')}</div>`;
      const groups=evidenceGroups(ai).map(([title,items,tone])=>`<div class="fit-sub">${escape(title)}</div>${chips(items.slice(0,30),tone)}`).join('');
      const concerns=(agent.concerns || []).filter(c=>!r.explanation.includes(c)).map(c=>`<p class="fit-why">${escape(c)}</p>`).join('');
      const hints=(agent.semanticHints || []).length ? `<div class="fit-sub">Related skills to check (suggested by the on-device AI, no score points added)</div>${chips(agent.semanticHints.map(h=>h.requirement+' ↔ '+h.evidence),'q')}` : '';
      const unavailable=agent.semanticStatus==='unavailable' ? `<p class="fit-note">${escape(agent.semanticError)}</p>` : '';
      const questions=(agent.questions || []).length ? `<div class="fit-sub">Questions you could ask</div><ul class="fit-questions">${agent.questions.map(q=>'<li>'+escape(q)+'</li>').join('')}</ul>` : '';
      // Where each requirement was found, so HR can see why two applicants with the same skills score differently.
      const same = (a,b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
      const found = d => !d.closest ? (d.unknown ? 'their profile lists no skills' : 'not in their profile')
        : d.evidence === 'applied' ? 'ticked when applying, not in their profile, so half points'
        : d.evidence === 'related' ? 'related course ' + d.closest + ', so half points'
        : d.evidence === 'background' ? d.closest
        : same(d.closest,d.target) ? 'in their profile' : 'in their profile as ' + d.closest;
      const points = n => String(Math.round(n*10)/10);
      const breakdown = ai.details.map(d=>`<li>${escape(d.target)}: ${points(d.weight*d.credit)} of ${points(d.weight)} points (${escape(found(d))})</li>`).join('');
      const method = ai.mode === 'rules'
        ? 'Scored on the skills (weighted by their stars), courses and experience set for this listing, using its weights. Profile skills earn full points; skills only ticked when applying earn half. With no course set, Education scores how the applicant\'s course (60%) and career interest (40%) fit the listing\'s field.'
        : 'This listing has no skills set, so it is scored on the skills named in its text (requirements count most, soft skills least) and on how well the applicant\'s course and career interest fit its field.';
      const tone = {matched:'is-matched',needs_information:'is-info',not_matched:'is-not'}[r.status] || '';
      return `<div class="fit-box ${tone}">${concerns}${groups || '<p class="fit-why">Nothing to compare yet.</p>'}${hints}${unavailable}${questions}<details class="fit-more"><summary>How the score was worked out</summary><ul>${breakdown}</ul><p>${method} This compares what the profile declares; it does not verify ability. HR makes the hiring decision.</p></details></div>`;
    }
    const reasons = [r.explanation, ...(app.match_result?.reasons || [])];
    if (app.ai_error) reasons.push(app.ai_error);
    const details = (ai?.details || []).map(d => `<li>${escape(d.label)}: ${escape(d.target)} — ${escape(d.missing ? 'not provided; no points' :
      d.exact ? 'reported match (including recognised spelling aliases): ' + d.closest : 'not reported; no points. AI-related evidence to review: ' + d.closest + ' (' + d.similarity + '/100 text similarity)')}</li>`).join('');
    const breakdown = Object.entries(ai?.components || {}).map(([key,c])=>`${key}: ${c.points} / ${c.weight}`).join(' · ');
    const experience = ai?.experience ? `<p>Relevant experience: ${escape(ai.experience.reportedMonths == null ? 'not confirmed for this role' : String(ai.experience.reportedMonths) + ' months')} / ${escape(String(ai.experience.targetMonths))} target months. ${escape(ai.experience.scope || '')}</p>` : '';
    return `<div class="app-match-banner ${r.status === 'matched' ? 'high' : 'medium'}" style="display:block"><strong>${escape(r.label)}${r.score === null ? '' : ' — ' + r.score + '/100 profile fit'}</strong><p>${escape(r.explanation)}</p><p>${escape(breakdown)}</p><details open><summary>Match analysis</summary>${reasons.slice(1).map(x => '<p>' + escape(x) + '</p>').join('')}${details ? '<ul>' + details + '</ul>' : ''}${experience}<p>${ai ? 'Evidence coverage: ' + escape(String(ai.coverage)) + '%. ' : ''}Points follow the job’s configured weights and self-reported evidence. AI text similarity is a review hint, not proof of an unreported skill. HR makes the hiring decision.</p></details></div>`;
  }
  root.LocalApplicantAI = { options, candidateReason, load, reset, review, page, banner, setHRStatus, evidenceGroups, plain };
  if (typeof module !== 'undefined') module.exports = root.LocalApplicantAI;
})(typeof window === 'undefined' ? globalThis : window);

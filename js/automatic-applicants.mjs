import './matching-terms.js';
import './career-catalog.js';
import './applicant-matching.js';
import { collectApplicants, makePlan, relevantMonths, requirementChecks, resolveRules, sameCourse } from './local-ai-core.mjs';
import { agentReview } from './applicant-agent.mjs';
import { createAgentReviewer } from './applicant-agent-client.mjs';
import { createResumeReader } from './resume-text.mjs';

const { canonical, expand } = globalThis.MatchingTerms;
const stop = new Set(('a an the and or of in on at to for with by from as is are be been being will would should can must have has had we our you your us they their this that these those it its into through across within per ' +
  'job jobs role roles candidate candidates applicant applicants vacancy hiring wanted seeking looking join team company organisation organization work working workplace opportunity opportunities ' +
  'required requirement requirements preferred preference essential desirable knowledge ability able strong good excellent basic advanced proven relevant experience experienced fresher freshers internship intern trainee junior senior ' +
  'year years month months day days hour hours full part time permanent contract remote hybrid onsite salary pay benefits competitive apply application applications responsibilities responsibility include includes including skills skill qualification qualifications degree diploma bachelor bachelors master masters ' +
  'no not only without needed necessary age aged gender male female man woman men women religion religious caste race racial ethnic ethnicity nationality citizen citizenship married unmarried marital disability disabled pregnant pregnancy young old sex sexual orientation date birth college university school prestigious prestige').split(/\s+/));
const text = (value,limit=20000) => typeof value === 'string' ? value.slice(0,limit).replace(/<[^>]*>/g,' ').replace(/&(?:amp|nbsp);/g,' ').replace(/&#?\w+;/g,' ') : '';
const tokens = value => (text(value).normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}][\p{L}\p{N}+#.]*|\.net/gu) || []).map(t=>t.replace(/\.+$/,'')).filter(Boolean);
const norm = value => tokens(value).join(' ');
const known = value => typeof value === 'string' && value.trim() && !/^i don[’']t know yet$/i.test(value.trim());
const list = value => (Array.isArray(value) ? value : typeof value === 'string' ? value.split(/[,;\n|]/) : []).filter(known).map(v=>v.trim());
// A text split into the clauses a negation can reach ("no experience in Java, but strong Python"), as word lists.
const segmentsOf = (value,limit) => text(value,limit).replace(/\b(?:haven't|hasn't|don't|doesn't|can't)\b/gi,'not').split(/(?:[.!?](?=\s|$)|[;\n]|\bbut\b|\bhowever\b)/i).map(tokens);
const inSegments = (segments,term) => term.length>0 && segments.some(words=>words.some((_,i)=>term.every((t,j)=>words[i+j]===t) &&
    !/\b(no|never|without|not(?! only\b)|unable)\b/.test(words.slice(Math.max(0,i-6),i).join(' ')) &&
    !/^(?:(?:is|are) )?(?:not (?:required|needed|necessary|known)|no experience)/.test(words.slice(i+term.length,i+term.length+4).join(' '))));
const contains = (value,target) => inSegments(segmentsOf(value),tokens(target));
const dictionary = [...new Set([...Object.values(globalThis.CareerCatalog.areas).flatMap(a=>Object.values(a).flat()), ...globalThis.CareerCatalog.softSkills])];
const softSkills = new Set(globalThis.CareerCatalog.softSkills.map(norm));
const vocabulary = new Set(dictionary.map(norm));
// A skill a profile can show: one in the catalogue, or a known alias of one (ML = Machine Learning).
const knownSkill = value => vocabulary.has(norm(value)) || expand([value],'keywords').some(a=>vocabulary.has(norm(a)));
const TEXT_SOURCES = ['Job title','Requirements','Responsibilities','Description'];
const isSoft = k => k.alternatives.every(a=>softSkills.has(norm(a)));

// Any skill HR lists counts, so occupations the catalogue does not know still work. From the listing's own text,
// only skills a profile can show count: the catalogue's skills and soft skills. Ordinary words such as "ensure",
// "similar" or "systems" are not skills anyone can declare, so counting them only pulled every score down.
export function jobKeywords(job, rules = {}) {
  const entries = new Map();
  const add = (target,weight,source,alternatives=[target],kind='keywords') => {
    if(!norm(target) || !tokens(target).some(t=>!stop.has(t) && !/^\d+$/.test(t) && t.length>1)) return;
    const key = alternatives.map(v=>canonical(v,kind)).sort().join('|');
    const old = entries.get(key);
    if(!old || old.weight < weight) entries.set(key,{target,alternatives,kind,weight,source});
  };
  // Career area and field are not keywords: the listing's field is scored as the applicant's background.
  for(const c of makePlan(rules)) if(c.group!=='interests') add(c.target,Math.max(3,c.importance*3),c.label,c.alternatives || [c.target],c.kind);
  // Parse simple alternatives as one requirement. AND/commas remain separate. In the listing's text an "or" counts
  // only between short options that name a known skill ("Python or Java"), not between places or phrases
  // ("Kochi or Trivandrum", "travel issues or flight disruptions").
  const alternatives = (value,weight,source,fromText) => text(value).split(/(?:[.!?](?=\s|$)|[;\n])/).map(clause=>{
    return clause.split(/\s+and\s+|,/i).map(segment=>{
      if(!/\s+or\s+/i.test(segment)) return segment;
      // Preserve words inside skill names: "Time management", "Attention to
      // detail" and "Machine Learning" are not boilerplate or future intent.
      const options=segment.split(/\s+or\s+/i).map(s=>norm(s.trim()
        .replace(/^(?:either\s+)?(?:(?:experience|knowledge|proficiency|skills|familiarity)\s+(?:in|of|with)\s+)?/i,'')
        .replace(/\s+(?:(?:is|are)\s+)?(?:required|preferred|essential|desirable)$/i,'')));
      if(options.length<2 || options.some(s=>!s || tokens(s).length>(fromText ? 3 : 5)) || /\b(no|not|never|without|willing|want to learn|plan to learn)\b/i.test(segment)) return segment;
      if(fromText && !options.some(knownSkill)) return segment;
      add(options.join(' OR '),weight,source,options);return '';
    }).join(', ');
  }).join('; ');
  for(const skill of list(alternatives(job.skills,4,'Listed skill',false))) add(skill,4,'Listed skill');
  // Skills named in the requirements count more than those in the duties or description; soft skills count least,
  // because most applicants tick every soft skill. When the listing's field is known, a skill found in its text must
  // belong to that field: "assessment" or "research" in a software job's text is not a teaching or research skill.
  const domain=jobDomain(job,rules);
  const fieldSkills=domain && new Set(Object.values(globalThis.CareerCatalog.areas[domain.area] || {}).flat().map(norm));
  for(const [source,value,weight] of [['Job title',job.title,1],['Requirements',job.requirements,3],['Responsibilities',job.responsibilities,2],['Description',job.description,2]]) {
    const remaining=alternatives(value,weight,source,true);
    for(const term of dictionary) {
      const soft=softSkills.has(norm(term));
      if((soft || !fieldSkills || fieldSkills.has(norm(term))) && contains(remaining,term)) add(term,soft ? 1 : weight,source);
    }
  }
  const result=[...entries.values()].sort((a,b)=>b.weight-a.weight || a.target.localeCompare(b.target)).slice(0,150);
  // When HR listed skills, those lead: skills only found in the text count for at most a quarter of the points.
  const listed=result.filter(k=>!TEXT_SOURCES.includes(k.source)).reduce((n,k)=>n+k.weight,0);
  const fromText=result.filter(k=>TEXT_SOURCES.includes(k.source)).reduce((n,k)=>n+k.weight,0);
  if(listed && fromText>listed/3) for(const k of result.filter(k=>TEXT_SOURCES.includes(k.source))) k.weight=k.weight*listed/(3*fromText);
  return result;
}

// The resume's text as word lists, worked out once per applicant. Only a skill the job asks for is looked for in it.
const RESUME_LIMIT=30000, resumeCache=new WeakMap();
function resumeSegments(app) {
  if(typeof app.resume_text!=='string' || !app.resume_text.trim()) return [];
  const hit=resumeCache.get(app);
  if(hit && hit.source===app.resume_text) return hit.segments;
  const segments=segmentsOf(app.resume_text,RESUME_LIMIT);
  resumeCache.set(app,{source:app.resume_text,segments});
  return segments;
}
// Short words that are also everyday words ("c", "go", "it"): a resume saying them proves nothing about the skill.
const AMBIGUOUS_IN_TEXT = new Set(['c','r','go','it']);
const inResume = (evidence,terms) => evidence.resumeSegments.length>0 &&
  terms.find(t=>{const w=tokens(t);return w.length>0 && !(w.length===1 && AMBIGUOUS_IN_TEXT.has(w[0])) && inSegments(evidence.resumeSegments,w);});

export function professionalEvidence(app) {
  const e = app.matching_evidence || {}, c=e.career || {};
  // Legacy snapshots use null for fields they never collected. An explicit
  // empty array or "I don't know yet" is an answer and must not revive old data.
  const profileSkills = c.skills != null ? list(c.skills) : list(e.skills ?? app.skills);
  const softSkills = list(c.softSkills);
  // Skills the applicant ticked in this job's "Skills check" are part of their application too, but the ones
  // that are not in their profile were claimed while looking at this listing's own list, so they count for less.
  const own = new Set([...profileSkills, ...softSkills].map(s => s.toLowerCase()));
  const appliedOnlySkills = [...new Set(list(app.matched_skills))].filter(s => !own.has(s.toLowerCase()));
  const skills = [...profileSkills, ...appliedOnlySkills];
  const degree = text(e.qualification ?? app.degree).split(/\s*[·|]\s*/).map(v=>v.trim());
  const specialisation = e.specialisation ?? app.course_name ?? (degree.slice(1).join(' · ') || undefined);
  return { ...e, career:{...c,skills,softSkills}, appliedOnlySkills, resumeSegments:resumeSegments(app),
    qualification:degree[0] || undefined, specialisation };
}

// A skill found only among the ones ticked while applying earns this share of its points; one in the profile
// earns all of them. Applicants tick most of a listing's own skills, so full credit made most scores identical.
export const APPLIED_ONLY_CREDIT = 0.5;
// A skill the resume names earns the same as one in the profile (HR still sees which of the two it came from).
export const RESUME_CREDIT = 1;
function findSkill(evidence, alternatives, kind) {
  const aliases=alternatives.flatMap(t=>expand([t],kind));
  // Also a listed skill that names the applicant's catalogue skill inside it: "Core Java" for Java, and
  // "C / C++ / Java / Python / C#" for Python. Only catalogue skills, so free text such as "C" cannot match "C++".
  const hit=v=>aliases.some(t=>contains(v,t) || canonical(v,kind)===canonical(t,kind)) || (knownSkill(v) && alternatives.some(t=>contains(t,v)));
  const applied=new Set(evidence.appliedOnlySkills.map(s=>s.toLowerCase()));
  const all=[...evidence.career.skills,...evidence.career.softSkills].filter(known);
  const fromProfile=all.find(v=>!applied.has(v.toLowerCase()) && hit(v));
  if(fromProfile) return {closest:fromProfile,credit:1,evidence:'profile'};
  // The resume is evidence too: a skill named in it counts as much as one ticked in the profile.
  const fromResume=inResume(evidence,aliases);
  if(fromResume) return {closest:fromResume,credit:RESUME_CREDIT,evidence:'resume'};
  const fromApplying=all.find(v=>applied.has(v.toLowerCase()) && hit(v));
  if(fromApplying) return {closest:fromApplying,credit:APPLIED_ONLY_CREDIT,evidence:'applied'};
  return {closest:null,credit:0,evidence:null};
}

// Which career areas a course prepares for: [pattern, area it trains for, areas it is related to].
// Read from the qualification and specialisation together, so "B.Tech · Computer Science" is Technology.
const COURSE_AREAS = [
  [/\b(computer|computing|software|information technology|it|cse|cs|bca|mca|artificial intelligence|ai|aiml|ai ?& ?ml|machine learning|data science|data analytics|cyber|cloud)\b/, 'Technology & Data', []],
  [/\b(electronics|electrical|ece|eee|eie|instrumentation|telecommunication|communication engineering|embedded)\b/, 'Engineering & Construction', ['Technology & Data']],
  [/\b(mechanical|civil|automobile|aeronautical|aerospace|chemical|production|industrial|mechatronics|robotics|architecture|barch|construction|marine)\b/, 'Engineering & Construction', []],
  [/\b(btech|be|mtech|me|engineering)\b/, null, ['Engineering & Construction', 'Technology & Data']],
  [/\b(finance|financial|commerce|accounting|accounts|accountancy|banking|taxation|actuarial|bcom|mcom|ca|acca|cma|economics|insurance)\b/, 'Finance & Accounting', ['Business & Management']],
  [/\b(marketing|sales|advertising)\b/, 'Marketing & Sales', ['Business & Management']],
  [/\b(business|management|administration|bba|mba|bbm|human resources?|hrm|hr|entrepreneurship|operations)\b/, 'Business & Management', ['Marketing & Sales', 'Finance & Accounting']],
  [/\b(hotel|hospitality|tourism|travel|culinary|catering|aviation)\b/, 'Hospitality, Travel & Service', ['Business & Management']],
  [/\b(logistics|supply chain|shipping|retail)\b/, 'Logistics, Retail & Supply Chain', ['Business & Management']],
  [/\b(design|animation|multimedia|fine arts|bfa|mfa|visual|fashion|film|journalism|mass communication|media|graphic|photography|english|literature)\b/, 'Design & Media', ['Marketing & Sales']],
  [/\b(education|bed|med|teaching|social work|bsw|msw|psychology|sociology)\b/, 'Education & Social Impact', ['Business & Management']],
  [/\b(mathematics|maths|statistics|physics)\b/, null, ['Technology & Data', 'Finance & Accounting']]
];
// Area → 1 for the areas a course trains for, 0.5 for related ones.
export function courseAreas(value) {
  const course=text(Array.isArray(value) ? value.join(' ') : value).normalize('NFKC').toLowerCase().replace(/\./g,'');
  const areas=new Map();
  for(const [pattern,area,related] of COURSE_AREAS) if(pattern.test(course)) {
    if(area) areas.set(area,1);
    for(const r of related) if(!areas.has(r)) areas.set(r,0.5);
  }
  return areas;
}

// Job titles that name a field, for listings whose skills do not.
const TITLE_AREAS = [
  [/\b(hr|human resources?|recruit\w*|talent acquisition|payroll)\b/, 'Business & Management', 'Human Resources & Recruitment'],
  [/\bbusiness analy\w*\b/, 'Business & Management', 'Business Analysis'],
  [/\b(digital marketing|seo|social media|performance marketing)\b/, 'Marketing & Sales', 'Digital Marketing'],
  [/\b(sales|business development|bde|bdm)\b/, 'Marketing & Sales', 'Sales & Business Development'],
  [/\b(marketing|brand|content)\b/, 'Marketing & Sales', ''],
  [/\b(data analy\w*|power bi)\b/, 'Technology & Data', 'Data Analytics'],
  [/\b(machine learning|ml|ai|data scien\w*)\b/, 'Technology & Data', 'AI & Machine Learning'],
  [/\b(cyber|security analyst|soc analyst)\b/, 'Technology & Data', 'Cyber Security'],
  [/\b(it support|technical support|support engineer|network\w*|system admin\w*|cloud|devops)\b/, 'Technology & Data', 'Cloud & IT Support'],
  [/\b(developer|software|full ?stack|front ?end|back ?end|mern|mean|web|programmer|python|java|react|node|flutter|android|ios|qa|tester|testing)\b/, 'Technology & Data', 'Software Development'],
  [/\b(account\w*|finance|financial|tax|audit\w*|bank\w*)\b/, 'Finance & Accounting', ''],
  [/\b(writer|journalis\w*|copywriter)\b/, 'Design & Media', 'Journalism & Writing'],
  [/\b(ui|ux|designer|graphic|video|animat\w*|editor|motion)\b/, 'Design & Media', ''],
  [/\b(mechanical|civil|electrical|site engineer|autocad|design engineer)\b/, 'Engineering & Construction', ''],
  [/\b(teacher|trainer|tutor|faculty|lecturer)\b/, 'Education & Social Impact', 'Teaching & Training'],
  [/\b(customer support|customer service|support executive|front office|guest|hotel|chef|hospitality)\b/, 'Hospitality, Travel & Service', ''],
  [/\b(logistics|warehouse|supply chain|procurement|retail)\b/, 'Logistics, Retail & Supply Chain', '']
];
// The career area (and field, when clear) a listing hires for: the one HR chose, else the catalogue field that
// owns most of its skills (a skill shared by many fields, like Excel, counts for less), else its title.
export function jobDomain(job = {}, rules = {}) {
  const areas=globalThis.CareerCatalog.areas;
  if(known(rules.careerArea) && areas[rules.careerArea])
    return {area:rules.careerArea,field:known(rules.careerField) && areas[rules.careerArea][rules.careerField] ? rules.careerField : '',source:'listing'};
  const fields=Object.entries(areas).flatMap(([area,f])=>Object.entries(f).map(([field,skills])=>({area,field,skills:skills.map(norm)})));
  const names=new Set([...(rules.skills || []).map(s=>s?.name),...list(job.skills)].map(norm).filter(Boolean));
  const byField=new Map(), byArea=new Map();
  for(const name of names) {
    const owners=fields.filter(f=>f.skills.includes(name));
    for(const f of owners) byField.set(f,(byField.get(f) || 0)+1/owners.length);
    const owningAreas=new Set(owners.map(f=>f.area));
    for(const a of owningAreas) byArea.set(a,(byArea.get(a) || 0)+1/owningAreas.size);
  }
  const top=map=>{const r=[...map].sort((a,b)=>b[1]-a[1]);return r.length && r[0][1]>=1 && (r.length===1 || r[0][1]>r[1][1]) ? r[0][0] : null;};
  const field=top(byField);
  if(field) return {area:field.area,field:field.field,source:'skills'};
  const area=top(byArea);
  if(area) return {area,field:'',source:'skills'};
  const title=norm(job.title);
  for(const [pattern,a,f] of TITLE_AREAS) if(pattern.test(title)) return {area:a,field:f,source:'title'};
  return null;
}

// How well the applicant's course and chosen career interest fit the listing's field, from 0 to 1.
// The course counts 60%, the interest 40%; when only one is known it counts alone.
// A course the table cannot place (a bare "B.Sc." or "Diploma") is unknown, not a miss.
const courseText = evidence => [evidence.qualification,evidence.specialisation].filter(known).join(' · ');
function courseFitFor(area, course) {
  const areas=course ? courseAreas(course) : new Map();
  return areas.size ? areas.get(area) || 0 : null;
}
function backgroundFit(domain, evidence) {
  const c=evidence.career || {};
  const course=courseText(evidence);
  const courseFit=courseFitFor(domain.area,course);
  const interestFit=!known(c.area) ? null : domain.field && c.field===domain.field ? 1 : c.area===domain.area ? (domain.field ? 0.6 : 1) : 0;
  const credit=courseFit!==null && interestFit!==null ? 0.6*courseFit+0.4*interestFit : courseFit ?? interestFit ?? 0;
  const interest=known(c.field) ? c.field : known(c.area) ? c.area : '';
  const shown=[course && 'course: '+course, interest && 'interest: '+interest].filter(Boolean).join('; ');
  return {credit:Math.round(credit*100)/100,closest:shown || null,unknown:courseFit===null && interestFit===null};
}

// The field of work HR set for a listing is a requirement. An applicant is in it when their course trains for it
// (or for a related field) or their career interest is in it. Comparing the career interest alone marked a Tourism
// graduate who had picked "Business Analysis" as outside a ticketing job's field.
export function fieldCheck(rules = {}, evidence = {}) {
  const area=known(rules.careerArea) ? rules.careerArea.trim() : '';
  if(!area) return null;
  const c=evidence.career || {}, course=courseText(evidence);
  const courseFit=courseFitFor(area,course);
  const interest=[c.area,c.field].filter(known).join(' / ');
  const status=courseFit>0 || (known(c.area) && c.area===area) ? 'met' : courseFit===null && !known(c.area) ? 'missing' : 'unmet';
  const theirs=[course && `course (${course})`, interest && `career interest (${interest})`].filter(Boolean);
  const reason=status==='met' ? (known(c.area) && c.area===area && courseFit!==1 ? `Their career interest (${interest}) is in this job's field, ${area}.`
      : `Their course (${course}) ${courseFit===1 ? 'is in' : 'is related to'} this job's field, ${area}.`)
    : status==='missing' ? `Their profile has no course or career interest to compare with this job's field, ${area}.`
    : `Their ${theirs.join(' and ')} ${theirs.length>1 ? 'are' : 'is'} outside this job's field, ${area}.`;
  return {label:'Field of work',required:area,provided:theirs.join('; ') || 'not provided',status,reason};
}
// The listing's requirement checks, with its field judged by course or interest instead of the interest alone.
// An essential skill missing from the profile is met when the resume names it.
const listingChecks = (rules, evidence) => [...requirementChecks({...rules,careerArea:'',careerField:''},evidence).map(c=>{
  if(c.status==='met' || !/skill$/i.test(c.label)) return c;
  const found=inResume(evidence,expand([c.required],'keywords'));
  return found ? {...c,status:'met',provided:'found in resume',reason:`${c.label}: requires ${c.required}; found in the resume.`} : c;
}), fieldCheck(rules,evidence)].filter(Boolean);

// A listing whose rules name skills, courses or an experience target is scored on those rules alone.
// Rules that only name a career field (or no rules) fall back to keywords from the listing text.
const GROUPS = ['skills','academics','experience'];
const targetMonths = rules => Math.max(Number(rules.preferredMonths) || 0, Number(rules.minimumMonths) || 0);
export const hasRuleCriteria = (rules = {}) => makePlan(rules).some(c => c.group !== 'interests') || targetMonths(rules) > 0;
const fullWeights = w => w && GROUPS.every(g => Number.isInteger(w[g]) && w[g] >= 0) && GROUPS.reduce((n,g) => n + w[g],0) === 100;

// Points follow the listing's weights: skills by their stars, courses and specialisations equally, and
// experience in proportion up to the target. A part with nothing set passes its weight to the first part
// that has something (skills, then education, then experience), as the database score does. The listing's
// prose is not scored, so words like "growing" or "customers" can no longer pull a strong applicant down.
// The listing's plan and field are the same for every applicant, so they are worked out once per listing.
const listingCache=new WeakMap();
function listingPlan(job, rules) {
  const key=String(job.skills || '')+'\n'+String(job.title || '');
  const hit=listingCache.get(rules);
  if(hit && hit.key===key) return hit;
  const value={key,plan:makePlan(globalThis.ApplicantMatching.withListedSkills(rules,job.skills)).filter(p=>p.group!=='interests'),domain:jobDomain(job,rules)};
  listingCache.set(rules,value);
  return value;
}

function ruleScore(job, app, rules) {
  const evidence=professionalEvidence(app), c=evidence.career;
  const values=[...c.skills,...c.softSkills,evidence.qualification,evidence.specialisation,c.area,c.field].filter(known);
  const {plan,domain}=listingPlan(job,rules);
  const details=plan.map(p=>{
    const skill=p.group==='skills', alternatives=p.alternatives || [p.target];
    const base={target:p.target,alternatives,kind:p.kind,group:p.group,source:p.label,label:p.label,essential:p.essential,importance:p.importance};
    if(skill) {
      // Skills use the wider keyword aliases (ML = Machine Learning) and count by where the applicant showed them.
      const unknown=![...c.skills,...c.softSkills].some(known) && !evidence.resumeSegments.length;
      const {closest,credit,evidence:from}=findSkill(evidence,alternatives,'keywords');
      return {...base,exact:credit===1,closest,evidence:from,missing:credit<1,unknown,credit};
    }
    const actual=known(evidence[p.kind]) ? evidence[p.kind] : null;
    if(actual && alternatives.some(t=>sameCourse(actual,t,p.kind))) return {...base,exact:true,closest:actual,evidence:'profile',missing:false,unknown:false,credit:1};
    // A preferred course earns half when the applicant's course trains for the same area (BCA for a preferred MCA).
    // A required course stays exact: it decides eligibility, which a related course does not meet.
    const wanted=[...courseAreas(alternatives)].filter(([,v])=>v===1).map(([a])=>a);
    const related=actual && p.label.startsWith('Preferred') && wanted.some(a=>courseAreas([evidence.qualification,evidence.specialisation].filter(known)).get(a)===1);
    return {...base,exact:false,closest:related ? actual : null,evidence:related ? 'related' : null,missing:true,unknown:!actual,credit:related ? 0.5 : 0};
  });
  // With no course set for the listing, Education is scored on how well the applicant's course and career
  // interest fit the listing's field, instead of passing its points to skills (which made skills decide everything).
  if(domain && !details.some(d=>d.group==='academics')) {
    const fit=backgroundFit(domain,evidence);
    details.push({target:`Background in ${domain.field || domain.area}`,alternatives:[],kind:'background',group:'academics',source:'Course and career interest',
      label:'Background',essential:false,importance:1,exact:fit.credit===1,closest:fit.closest,evidence:'background',missing:fit.credit<1,unknown:fit.unknown,credit:fit.credit});
  }
  const target=targetMonths(rules);
  if(target) {
    const months=relevantMonths(rules,evidence), credit=Math.min((months ?? 0)/target,1);
    details.push({target:`${target} months of relevant experience`,alternatives:[],kind:'experience',group:'experience',source:'Experience',label:'Experience',
      essential:Number(rules.minimumMonths)>0,importance:1,exact:credit>=1,closest:months==null ? null : months+' months',missing:credit<1,unknown:months==null,credit});
  }
  const base=fullWeights(rules.weights) ? rules.weights : {skills:70,academics:20,experience:10};
  const active=GROUPS.filter(g=>details.some(d=>d.group===g));
  const unused=GROUPS.filter(g=>!active.includes(g)).reduce((n,g)=>n+base[g],0);
  const components={};
  for(const group of active) {
    const rows=details.filter(d=>d.group===group), total=rows.reduce((n,d)=>n+d.importance,0);
    const weight=base[group]+(group===active[0] ? unused : 0);
    rows.forEach(d=>{d.weight=weight*d.importance/total;});
    components[group]={points:Math.round(rows.reduce((n,d)=>n+d.weight*d.credit,0)*10)/10,weight};
  }
  const score=Math.round(details.reduce((n,d)=>n+d.weight*d.credit,0)*10)/10;
  // Months are asked for when applying; an older application without them scores 0 there but is not held back.
  // Background is a ranking aid, not a requirement, so a profile without a course or interest is not held back for it.
  const missingEvidence=details.filter(d=>d.unknown && d.kind!=='experience' && d.kind!=='background');
  return {engine:'keywords',mode:'rules',version:6,score,details,checks:listingChecks(rules,evidence),eligibilityChecked:true,
    hasEvidence:values.length>0 || evidence.resumeSegments.length>0,missingEvidence:missingEvidence.map(d=>d.target),components,
    matchedKeywords:details.filter(d=>d.exact).map(d=>d.target),missingKeywords:details.filter(d=>!d.exact && d.kind!=='background').map(d=>d.target),
    coverage:details.length?Math.round(details.filter(d=>d.exact).length/details.length*100):0,reviewRequired:true};
}

export function keywordScore(job, app, rules = job.applicationRequirements?.matching || job.application_requirements?.matching || {}, keywords) {
  if(hasRuleCriteria(rules || {})) return ruleScore(job,app,rules);
  keywords ??= jobKeywords(job,rules);
  const evidence=professionalEvidence(app), c=evidence.career;
  const values=[...c.skills,...c.softSkills,evidence.qualification,evidence.specialisation,c.area,c.field].filter(known);
  const details=keywords.map(k=>{
    const aliases=k.alternatives.flatMap(t=>expand([t],k.kind));
    const skill=!['qualification','specialisation','careerArea','careerField'].includes(k.kind) && k.source!=='Job title';
    const candidates=(k.kind==='qualification' ? [evidence.qualification] : k.kind==='specialisation' ? [evidence.specialisation] :
      k.kind==='careerArea' ? [c.area] : k.kind==='careerField' ? [c.field] :
      k.source==='Job title' ? values : [...c.skills,...c.softSkills]).filter(known);
    if(skill) {
      const {closest,credit,evidence:from}=findSkill(evidence,k.alternatives,k.kind);
      return {...k,label:k.source,exact:credit===1,closest,evidence:from,missing:credit<1,unknown:!candidates.length,credit};
    }
    const closest=candidates.find(v=>aliases.some(t=>contains(v,t) || canonical(v,k.kind)===canonical(t,k.kind)));
    return {...k,label:k.source,exact:!!closest,closest:closest || null,missing:!closest,unknown:!candidates.length,credit:closest?1:0};
  });
  // How well the course and career interest fit the listing's field (HR's, else worked out from its skills or title):
  // 30% of the score, or 60% when its text only names soft skills, which most applicants tick. Skills HR listed
  // always lead, soft or not. A profile whose course and interest cannot be placed is not held back for it.
  const domain=jobDomain(job,rules), fit=domain && backgroundFit(domain,evidence);
  if(fit && !fit.unknown) {
    const skillWeight=details.reduce((n,d)=>n+d.weight,0);
    const softTextOnly=details.every(d=>TEXT_SOURCES.includes(d.source) && isSoft(d));
    const share=!skillWeight ? 1 : softTextOnly ? 0.6 : 0.3;
    details.push({target:`Background in ${domain.field || domain.area}`,alternatives:[],kind:'background',source:'Course and career interest',label:'Background',
      weight:share===1 ? 1 : skillWeight*share/(1-share),exact:fit.credit===1,closest:fit.closest,evidence:'background',missing:fit.credit<1,unknown:false,credit:fit.credit});
  }
  const total=details.reduce((n,d)=>n+d.weight,0), earned=details.reduce((n,d)=>n+d.weight*d.credit,0);
  const missingEvidence=details.filter(d=>d.unknown && d.source!=='Job title' && d.kind!=='background');
  return {engine:'keywords',version:5,score:total?Math.round(earned/total*1000)/10:null,
    details,checks:listingChecks(rules,evidence),eligibilityChecked:true,hasEvidence:values.length>0 || evidence.resumeSegments.length>0,
    missingEvidence:missingEvidence.map(d=>d.target),
    components:{keywords:{points:total?Math.round(earned/total*1000)/10:0,weight:100}},
    matchedKeywords:details.filter(d=>d.exact && d.kind!=='background').map(d=>d.target),missingKeywords:details.filter(d=>!d.exact && d.kind!=='background').map(d=>d.target),
    coverage:details.length?Math.round(details.filter(d=>d.exact).length/details.length*100):0,reviewRequired:true};
}

// Session-scoped, shared across job views. Sign-out discards data and pending work.
// The local AI's related-evidence hints depend only on the applicant's skills and the unmet criteria, so they are
// kept between the one-minute refreshes and the model stays loaded: a refresh re-runs it only for what changed.
const HINT_CACHE_LIMIT=5000;
// downloadResume(path) gives the resume file (a Blob) so its text can count as evidence; without it only the profile is used.
export function createAutomaticReview({semanticReviewer = typeof Worker === 'undefined' ? null : createAgentReviewer(), downloadResume = null, resumeReader = downloadResume ? createResumeReader({download:downloadResume}) : null} = {}) {
  let generation=0;
  const jobs=new Map(), hints=new Map();
  // keepModel: a routine refresh. Without it (sign-out, lock) the model and every cached hint are discarded too.
  function reset({keepModel=false}={}){generation++;jobs.clear();if(!keepModel){semanticReviewer?.reset();hints.clear();resumeReader?.reset();}}
  const hintKey=item=>JSON.stringify([item.skills,item.criteria]);
  function remember(key,value){hints.delete(key);hints.set(key,value);if(hints.size>HINT_CACHE_LIMIT)hints.delete(hints.keys().next().value);}
  function load({key,job,fetchPage,onProgress=()=>{}}) {
    if(jobs.has(key)) return jobs.get(key);
    const run=generation, current=()=>run===generation;
    const pending=(async()=>{
      let rows=await collectApplicants(fetchPage,current);
      if(resumeReader) {
        // Each applicant's resume is read once per session. A resume that cannot be read just adds no evidence.
        const texts=await resumeReader.readAll(rows.map(r=>r.resume_url),onProgress);
        if(!current()) throw Error('Review cancelled');
        rows=rows.map(r=>texts.get(r.resume_url) ? {...r,resume_text:texts.get(r.resume_url)} : r);
      }
      const rules=resolveRules(rows,job.applicationRequirements?.matching || job.application_requirements?.matching || {});
      const keywords=jobKeywords(job,rules), output=[];
      for(let i=0;i<rows.length;i++){
        if(!current()) throw Error('Review cancelled');
        const ai_result=keywordScore(job,rows[i],rules,keywords);
        ai_result.agent=agentReview(job,ai_result,professionalEvidence(rows[i]));
        output.push({...rows[i],ai_result});
        if(i%50===49) {onProgress(`Scoring ${i+1} of ${rows.length} applicants…`);await new Promise(resolve=>setTimeout(resolve,0));}
      }
      if(!current()) throw Error('Review cancelled');
      // Semantic suggestions are additional evidence to inspect, never score bonuses.
      const items=output.map((row,id)=>({id,skills:[...professionalEvidence(row).career.skills,...professionalEvidence(row).career.softSkills],
        criteria:row.ai_result.details.filter(d=>!d.credit && !['qualification','specialisation','careerArea','careerField','experience','background'].includes(d.kind) && d.source!=='Job title')
          .slice(0,30).map(d=>({target:d.target,alternatives:d.alternatives}))})).filter(i=>i.skills.length && i.criteria.length);
      if(semanticReviewer && items.length) {
        try {
          // Only applicants whose skills or gaps changed since the last refresh go to the model.
          const todo=items.filter(i=>!hints.has(hintKey(i)));
          const reviews=todo.length ? await semanticReviewer.review(todo,onProgress) : [];
          if(!current())throw Error('Review cancelled');
          if(reviews.length!==todo.length || new Set(reviews.map(r=>r.id)).size!==todo.length || todo.some(i=>!reviews.some(r=>r.id===i.id)))throw Error('Incomplete AI review');
          for(const r of reviews)remember(hintKey(todo.find(i=>i.id===r.id)),r.hints);
          for(const i of items)Object.assign(output[i.id].ai_result.agent,{semanticStatus:'complete',semanticHints:hints.get(hintKey(i))});
        } catch(error) {
          if(!current())throw error;
          for(const i of items)Object.assign(output[i.id].ai_result.agent,{semanticStatus:'unavailable',semanticError:'Local AI comparison unavailable. The evidence-based score is still shown.'});
        }
      }
      if(!current())throw Error('Review cancelled');
      return output;
    })();
    jobs.set(key,pending);
    pending.catch(()=>{if(current() && jobs.get(key)===pending)jobs.delete(key);});
    return pending;
  }
  function setHRStatus(id,status) {
    const run=generation;
    for(const pending of jobs.values()) pending.then(rows=>{
      if(run!==generation)return;
      const row=rows.find(a=>String(a.id)===String(id));if(row)row.hr_status=status;
    }).catch(()=>{});
  }
  return {load,reset,setHRStatus};
}

const test=require('node:test');
const assert=require('node:assert/strict');
const core=import('../js/automatic-applicants.mjs');
const UI=require('../js/local-ai-ui.js');
const applicant=(skills,extra={})=>({matching_evidence:{career:{skills},...extra}});

test('all career fields score without manually configured rules',async()=>{
  const {keywordScore}=await core;
  for(const area of Object.values(globalThis.CareerCatalog.areas)) {
    for(const [field,skills] of Object.entries(area)) {
      const result=keywordScore({skills:skills.join(', ')},applicant(skills));
      assert.equal(result.score,100,field);
      assert.equal(UI.review({match_result:{status:'unconfigured'},ai_result:result}).status,'matched',field);
    }
  }
  const unknown=keywordScore({skills:'TIG welding, brazing'},applicant(['TIG welding','brazing']));
  assert.equal(unknown.score,100,'Novel occupations also work when HR lists their skills');
  // In the listing's text only catalogue skills count: other words are not skills a profile can declare.
  assert.equal(keywordScore({requirements:'TIG welding, brazing'},applicant(['TIG welding','brazing'])).score,null);
});

test('keyword boundaries, aliases, missing evidence and explanations are accurate',async()=>{
  const {keywordScore}=await core;
  assert.equal(keywordScore({skills:'Java'},applicant(['JavaScript'])).score,0);
  assert.equal(keywordScore({skills:'C++'},applicant(['C#'])).score,0);
  assert.equal(keywordScore({skills:'JavaScript'},applicant(['JS'])).score,100);
  assert.equal(keywordScore({skills:'Python'},applicant(['No experience in Python'])).score,0);
  assert.equal(keywordScore({requirements:'Python is not required. SQL'},applicant(['SQL'])).score,100);
  const unknown=keywordScore({skills:'Python'},applicant(["I don't know yet"]));
  assert.equal(unknown.score,0);
  assert.equal(UI.review({ai_result:unknown}).status,'needs_information');
  assert.equal(keywordScore({},applicant(['Python'])).score,null);
  const result=keywordScore({skills:'Python, SQL'},applicant(['Python']));
  assert.equal(result.score,50);
  assert.deepEqual(result.matchedKeywords,['Python']);assert.deepEqual(result.missingKeywords,['SQL']);
  const banner=UI.banner({ai_result:result},s=>String(s).replaceAll('<','&lt;'));
  assert.match(banner,/Has<\/div><div class="fit-chips"><span class="ok">Python<\/span>/);
  assert.match(banner,/Missing<\/div><div class="fit-chips"><span class="no">SQL<\/span>/);
  assert.match(banner,/SQL: 0 of 4 points \(not in their profile\)/);
  assert.equal(UI.review({ai_result:result}).explanation,'Job fit is 50/100; 60 is needed to match. Not in their profile: SQL.');
});

test('keywords use professional evidence only; explicit eligibility still gates high scores',async()=>{
  const {keywordScore}=await core;
  const job={skills:'Python',applicationRequirements:{matching:{qualifications:['BSc'],specialisations:['Computer Science']}}};
  const a=applicant(['Python'],{qualification:'B.Sc.',specialisation:'Computer Science'});
  assert.equal(UI.review({ai_result:keywordScore(job,a)}).status,'matched');
  const wrong=applicant(['Python'],{qualification:'MBA',specialisation:'Computer Science'});
  assert.equal(UI.review({ai_result:keywordScore(job,wrong)}).status,'not_matched');
  const base=keywordScore({skills:'Python'},applicant([]));
  assert.deepEqual(keywordScore({skills:'Python'},{...applicant([]),name:'Python',college:'Python',gender:'Python',skills:'Python'}),base);
  // The resume is evidence (see resume-matching.test.cjs); personal details still never are.
  assert.equal(keywordScore({skills:'Python'},{...applicant([]),resume_text:'Python'}).score,100);
  assert.equal(keywordScore({skills:'Python'},{skills:'Python'}).score,100,'Legacy profiles use professional skill text');
});

test('job keyword weights are independent of applicant pool and repeated text',async()=>{
  const {jobKeywords,keywordScore}=await core;
  assert.deepEqual(jobKeywords({requirements:'SQL SQL SQL'}),jobKeywords({requirements:'SQL'}));
  const job={skills:'Python',description:'SQL'};
  assert.ok(keywordScore(job,applicant(['Python'])).score>keywordScore(job,applicant(['SQL'])).score);
});

test('local analysis handles alternatives, negative evidence and independent required skills',async()=>{
  const {keywordScore}=await core;
  for(const source of ['skills','requirements']) {
    for(const option of ['Python','Java']) assert.equal(keywordScore({[source]:'Python or Java'},applicant([option])).score,100);
    assert.equal(keywordScore({[source]:'.NET or Java'},applicant(['.NET'])).score,100);
    assert.equal(keywordScore({[source]:'Python or Java, SQL'},applicant(['Python'])).score,50);
    assert.equal(keywordScore({[source]:'Python and SQL'},applicant(['Python','SQL'])).score,100);
  }
  // An "or" in the listing's text counts only when an option is a known skill: places and phrases are not requirements.
  assert.equal(keywordScore({skills:'C++ or C#'},applicant(['C#'])).score,100);
  assert.equal(keywordScore({requirements:'C++ or C#'},applicant(['C#'])).score,null,'unknown words in the text: HR lists them as skills');
  assert.equal(keywordScore({requirements:'Based in Kochi or Trivandrum. Python'},applicant(['Python'])).score,100);
  for(const negative of ['I have never used Python',"I don't know Python",'Python: no experience']) {
    assert.equal(keywordScore({skills:'Python'},applicant([negative])).score,0);
  }
  assert.equal(keywordScore({skills:'SQL'},applicant(['Never used Python but SQL is familiar'])).score,100);
});

test('local analysis distinguishes unknown skills from interests and limits contextual prose',async()=>{
  const {keywordScore}=await core;
  for(const profile of [applicant([],{qualification:'B.Sc.'}),{matching_evidence:{career:{skills:[],field:'Python'}}}]) {
    const ai_result=keywordScore({skills:'Python'},profile);
    assert.equal(ai_result.score,0);assert.equal(UI.review({ai_result}).status,'needs_information');
  }
  const scored=keywordScore({skills:'Python',description:'Build scalable reliable maintainable services deliver innovative solutions collaborate stakeholders'},applicant(['Python']));
  assert.equal(scored.score,100,'ordinary words in the description are not requirements');
  assert.ok(!scored.details.some(d=>d.source==='Description'));assert.equal(UI.review({ai_result:scored}).status,'matched');
});

test('legacy null career fields preserve saved skills and split course from specialisation',async()=>{
  const {professionalEvidence,keywordScore}=await core;
  const app={degree:'B.Sc. · Artificial Intelligence',course_name:null,skills:'HTML / CSS, Python, SQL, Testing',
    matching_evidence:{career:{area:null,field:null,skills:null,softSkills:null},qualification:null,specialisation:null}};
  const evidence=professionalEvidence(app);
  assert.deepEqual(evidence.career.skills,['HTML / CSS','Python','SQL','Testing']);
  assert.equal(evidence.qualification,'B.Sc.');assert.equal(evidence.specialisation,'Artificial Intelligence');
  assert.equal(keywordScore({skills:'Python, SQL, Testing'},app).score,100);
  const result=keywordScore({title:'AI Engineer',skills:'communication, Leadership, '},app);
  // The AI course fits the job's field (30%), but the two skills HR listed are missing (70%).
  assert.equal(result.score,30);
  assert.ok(result.details.some(d=>d.kind==='background' && d.credit===1));
  assert.ok(result.missingKeywords.includes('communication'));
  assert.equal(UI.review({ai_result:result}).status,'not_matched','Do not invent the missing listed skills to reach the threshold');
  const required={applicationRequirements:{matching:{qualifications:['bsc'],specialisations:['Artificial Intelligence']}}};
  assert.ok(keywordScore(required,app).checks.every(c=>c.status==='met'));
  for(const explicit of [[],["I don't know yet"]]) {
    // The old skill text is not revived: Python earns nothing; only the AI course's fit with the field counts.
    const none=keywordScore({skills:'Python'},{...app,matching_evidence:{...app.matching_evidence,career:{skills:explicit}}});
    assert.equal(none.details.find(d=>d.target==='Python').credit,0);assert.equal(none.score,30);
  }
});

test('job keyword abbreviations recognise professional full names without equating distinct subjects',async()=>{
  const {keywordScore}=await core;
  for(const [abbreviation,full] of [['AI','Artificial Intelligence'],['ML','Machine Learning'],['NLP','Natural Language Processing'],['HR','Human Resources'],['SEO','Search Engine Optimization']]) {
    assert.equal(keywordScore({skills:abbreviation},applicant([full])).score,100);
    assert.equal(keywordScore({skills:full},applicant([abbreviation])).score,100);
  }
  assert.equal(keywordScore({skills:'AI'},applicant(['Computer Science'])).score,0);
  assert.equal(keywordScore({skills:'ML'},applicant(['HTML / CSS'])).score,0);
});

test('all pages and jobs are scored once per refresh; cancellation and errors cannot poison cache',async()=>{
  const {createAutomaticReview}=await core;
  const engine=createAutomaticReview();let calls=0;
  const rows=Array.from({length:205},(_,i)=>({id:i,...applicant(['Python'])}));
  const request={key:'one',job:{skills:'Python'},fetchPage:async offset=>{calls++;return {total:205,rows:rows.slice(offset,offset+100)};}};
  const result=await engine.load(request);
  assert.equal(result.length,205);assert.ok(result.every(a=>a.ai_result.score===100));assert.equal(calls,3);
  assert.equal(await engine.load(request),result);assert.equal(calls,3);
  await engine.load({...request,key:'two'});assert.equal(calls,6);
  engine.reset();await engine.load(request);assert.equal(calls,9);
  let release;
  const pending=engine.load({...request,key:'pending',fetchPage:()=>new Promise(resolve=>{release=resolve;})});
  engine.reset();release({total:0,rows:[]});await assert.rejects(pending,/cancelled/);
  await assert.rejects(engine.load({...request,fetchPage:async()=>{throw Error('Offline');}}),/Offline/);
  assert.equal((await engine.load(request)).length,205);
});

test('skills ticked in the application skills check count as evidence, for half the points of profile skills',async()=>{
  const {keywordScore,APPLIED_ONLY_CREDIT}=await core;
  const job={title:'AI/ML Intern',skills:'ML, Python'};
  const ticked={...applicant(['JavaScript']),matched_skills:['Python','ML']};
  const result=keywordScore(job,ticked);
  for(const target of ['Python','ML']) {
    const d=result.details.find(x=>x.target===target);
    assert.equal(d.evidence,'applied',target);assert.equal(d.credit,APPLIED_ONLY_CREDIT,target);assert.ok(d.closest,target);
  }
  // Claimed while applying beats nothing, and the same skills already in the profile beat both.
  const none=keywordScore(job,applicant(['JavaScript'])).score, profile=keywordScore(job,applicant(['Python','ML'])).score;
  assert.ok(none<result.score && result.score<profile,JSON.stringify({none,ticked:result.score,profile}));
  // "None of these yet" (empty list) adds nothing, and duplicates are not counted twice
  assert.equal(keywordScore(job,{...applicant(['JavaScript']),matched_skills:[]}).score,keywordScore(job,applicant(['JavaScript'])).score);
  assert.deepEqual(keywordScore(job,{...applicant(['Python']),matched_skills:['python']}).details.map(d=>d.exact),keywordScore(job,applicant(['Python'])).details.map(d=>d.exact));
});

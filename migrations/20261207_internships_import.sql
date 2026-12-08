-- 8 internships from internships.xlsx ("Internship" sheet). Run in the Supabase SQL editor.
-- They go into hr_jobs with job_type 'internship', so they show on internships.html (not on jobs.html)
-- and can be edited or removed in admin like any listing posted there.
-- Safe to re-run: it removes these 8 listings first, then inserts them again.
-- For an internship, "experience" is the admin form's "Duration / Eligibility" field and "salary" is the stipend.
-- Order on the page (newest created_at first): best stipend first, then the better-known companies.
begin;

delete from public.hr_jobs
where job_type = 'internship'
  and (company, title) in (
    ('Vividus Hotels', 'HR Intern'),
    ('Vividus Hotels', 'Marketing Intern'),
    ('SE Mentor', 'HR Intern'),
    ('MyG', 'HR Trainee (Female candidates)'),
    ('Msquare Automations', 'Full Stack Developer Intern (MERN)'),
    ('Extreme Media', 'Digital Marketing Intern'),
    ('Catalyst Education', 'HR Intern'),
    ('Skin Secrets', 'HR Intern')
  );

insert into public.hr_jobs (title, category, company, location, job_type, experience, salary, skills, description, created_at)
values
($q$HR Intern$q$, 'hr', $q$Vividus Hotels$q$, $q$Bengaluru$q$, 'internship', 'Students / freshers',
 $q$₹10,000 / month + accommodation$q$,
 $q$Recruitment, HR operations, Communication, MS Office$q$,
 $q$Vividus Hotels is hiring HR interns for its Bengaluru team.
Openings: 2.
Stipend: 10,000 per month, with accommodation provided.$q$,
 now() - interval '1 minute'),

($q$Marketing Intern$q$, 'sales', $q$Vividus Hotels$q$, $q$Bengaluru$q$, 'internship', 'Students / freshers',
 $q$₹10,000 / month + accommodation$q$,
 $q$Marketing, Social media, Communication$q$,
 $q$Vividus Hotels is hiring marketing interns for its Bengaluru team.
Openings: 2.
Stipend: 10,000 per month, with accommodation provided.$q$,
 now() - interval '2 minutes'),

($q$HR Intern$q$, 'hr', $q$SE Mentor$q$, $q$Thiruvananthapuram$q$, 'internship', 'Students / freshers',
 $q$₹12,000 / month$q$,
 $q$Talent acquisition, Interview coordination, HR operations, Communication$q$,
 $q$SE Mentor is hiring HR interns in Thiruvananthapuram.
Openings: 2.

What you will do
- Identify and evaluate top talent.
- Coordinate interviews and keep clear communication with candidates.
- Support the HR team with day-to-day tasks and HR operations.

This is an opportunity to gain real-world HR experience, contribute to meaningful work and develop your professional skills.

Stipend: 12,000 per month.$q$,
 now() - interval '3 minutes'),

($q$HR Trainee (Female candidates)$q$, 'hr', $q$MyG$q$, $q$Kochi$q$, 'internship', 'Freshers · 3 months',
 $q$₹5,000 / month$q$,
 $q$Recruitment, Resume screening, Onboarding, HR records, MS Office$q$,
 $q$Urgent requirement. Duration: 3 months. Female candidates preferred.
Openings: 1.

We are looking for a motivated HR Trainee to support our Human Resources team in day-to-day operations. This internship offers hands-on experience in HR functions including recruitment, employee coordination and administrative support.

Key Responsibilities
- Assist in recruitment (screening resumes, scheduling interviews).
- Maintain and update employee records and HR databases.
- Support onboarding and documentation.
- Coordinate with candidates and internal teams.
- Support the HR team in daily operations and reporting.

Eligibility
- MBA (HR) / PGDM (HR) students or graduates.
- Strong communication and interpersonal skills.
- Basic knowledge of MS Office (Excel, Word).

Stipend: from 5,000 per month.$q$,
 now() - interval '4 minutes'),

($q$Full Stack Developer Intern (MERN)$q$, 'tech', $q$Msquare Automations$q$, $q$Kozhikode$q$, 'internship', 'Students / freshers',
 $q$₹5,000 / month$q$,
 $q$MongoDB, Express.js, React, Node.js, JavaScript$q$,
 $q$Msquare Automations is hiring Full Stack Developer interns (MERN stack: MongoDB, Express.js, React, Node.js) in Kozhikode.
Openings: 3.
Stipend: 5,000 per month.$q$,
 now() - interval '5 minutes'),

($q$Digital Marketing Intern$q$, 'sales', $q$Extreme Media$q$, $q$Thiruvananthapuram$q$, 'internship', 'Students / freshers',
 $q$₹5,000 / month$q$,
 $q$Social media, Content creation, Canva, SEO basics, AI tools$q$,
 $q$We are looking for a creative and enthusiastic Digital Marketing Intern who wants to learn and build practical experience in digital marketing. You will work with our marketing team on real-time projects, social media campaigns, content creation and digital marketing activities.
Openings: 2.

Roles and Responsibilities
- Assist in managing social media platforms like Instagram, Facebook and LinkedIn.
- Create engaging social media content, captions and post ideas.
- Assist in planning and running digital marketing campaigns.
- Do basic keyword research and competitor analysis.
- Support SEO activities and website content optimisation.
- Monitor social media performance, reach and engagement.
- Assist in creating content calendars and marketing reports.
- Stay updated with the latest digital marketing trends and tools.

Requirements
- Basic understanding of digital marketing and social media platforms.
- Good communication and creative thinking skills.
- Interest in content creation and social media trends.
- Basic knowledge of Canva or other design tools is an advantage.
- Knowledge of AI tools is an added advantage.
- Willingness to learn and work on real-time projects.

What We Offer
- Hands-on experience with real-time projects.
- Practical training in digital marketing.
- The chance to work with an experienced marketing team.
- Exposure to social media marketing, SEO and paid advertising.
- Career growth based on performance.

Stipend: 5,000 per month.$q$,
 now() - interval '6 minutes'),

($q$HR Intern$q$, 'hr', $q$Catalyst Education$q$, $q$Kochi$q$, 'internship', 'Students / freshers',
 $q$₹5,000 / month$q$,
 $q$Recruitment, Resume screening, Onboarding, MS Office, HR documentation$q$,
 $q$Catalyst Education is hiring HR interns in Kochi.
Openings: 4.

Key Responsibilities
- Assist in the recruitment and selection process.
- Post job vacancies on job portals and social media.
- Screen resumes and shortlist suitable candidates.
- Coordinate and schedule interviews.
- Assist with employee onboarding and documentation.
- Maintain and update employee records and HR databases.
- Support attendance and leave management.
- Help organise employee engagement activities and training programmes.
- Handle general HR administrative tasks and support the HR team day to day.

Requirements and Qualifications
- Pursuing or recently completed a degree in HR, Business Administration, Psychology or a related field.
- Good verbal and written communication skills.
- Basic knowledge of MS Office (Word, Excel and PowerPoint).
- Strong organisational and time-management skills.
- Ability to maintain confidentiality.
- Positive attitude, willingness to learn, and good interpersonal and teamwork skills.

Skills You Will Gain
- Recruitment and talent acquisition.
- Employee onboarding and HR operations.
- HR documentation and administration.
- Employee engagement and coordination.
- Professional communication and workplace management.

What We Offer
- Practical exposure to HR operations.
- Hands-on experience in recruitment and employee management.
- The chance to work with an experienced HR team.
- Professional development and learning opportunities.
- Internship certificate on successful completion.

Stipend: 5,000 per month.$q$,
 now() - interval '7 minutes'),

($q$HR Intern$q$, 'hr', $q$Skin Secrets$q$, $q$Kochi$q$, 'internship', 'Students / freshers',
 $q$₹5,000 / month$q$,
 $q$Recruitment, HR operations, Communication, MS Office$q$,
 $q$Skin Secrets is hiring an HR intern in Kochi.
Openings: 1.
Stipend: 5,000 per month.$q$,
 now() - interval '8 minutes');

commit;

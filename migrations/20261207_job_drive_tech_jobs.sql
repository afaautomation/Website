-- 4 more Job Drive jobs (all Tech). Run in the Supabase SQL editor AFTER 20261207_job_drive_import.sql.
-- Safe to re-run: it removes these 4 listings first, then inserts them again.
-- created_at is set so each job sits at the right place in the "highest package first" order.
begin;

delete from public.hr_jobs
where (company, title) in (
  ('Sioniq', 'Associate Product Support Engineer'),
  ('Fist Innovations', 'Junior Developer Trainee (Java)'),
  ('Exponential Minds', 'Associate Software Engineer Trainee'),
  ('Finahub', 'Java Developer')
);

insert into public.hr_jobs (title, category, company, location, job_type, experience, salary, skills, description, created_at)
values
($q$Associate Product Support Engineer$q$, 'tech', $q$Sioniq$q$, $q$Kochi$q$, 'full-time', 'Fresher',
 $q$3 LPA (in hand approx. 18,500/month)$q$,
 $q$ERP support, SQL, Java / Python / JavaScript basics, REST APIs, troubleshooting$q$,
 $q$Qualification: Bachelor's degree in Computer Science, Information Technology or a related field (IT background).
Experience: Freshers / 0-1 year.
Please note: weekend availability (Saturday and Sunday) is required. Any other weekday will be the week off. Shift hours: 10 am to 7 pm or 11 am to 8 pm.

Job Summary
We are looking for a motivated and technically oriented Associate Product Support Engineer to support customers using our ERP software. You will understand customer requirements, troubleshoot application issues, assist users, coordinate with the development and QA teams, and make sure customer-reported issues are resolved on time.

Key Responsibilities
Customer support and issue resolution
- Provide first-level technical and functional support to customers.
- Understand customer-reported issues and find the root cause.
- Assist customers with application usage, configurations and workflows.
- Troubleshoot issues in inventory, sales, purchase, accounts, production and other ERP modules.
- Follow up on support tickets until they are resolved.

Product knowledge
- Build a strong understanding of ERP modules, business workflows and transaction processes.
- Guide customers on correct usage and best practices; assist with product demonstrations and user training.
- Run basic SQL queries to investigate data-related issues.
- Analyse application errors and capture screenshots, logs and error details.
- Identify whether an issue comes from configuration, user operation, data or application functionality.
- Coordinate with developers and QA engineers for bug fixes and verification.

Ticket and process management
- Create, update and manage tickets in the CRM, with clear notes on issues and troubleshooting steps.
- Keep tickets updated with the right status, priority and resolution details.

Coordination and quality
- Work with the development, QA, implementation and product teams.
- Verify resolved issues before closing them with the customer.
- Spot recurring issues and suggest product improvements.

Required Skills
- Bachelor's degree in Computer Science, IT or a related field.
- Basic knowledge of a programming language such as Java, Python, JavaScript or PHP.
- Basic understanding of SQL and databases.
- Basic debugging and troubleshooting skills; good analytical and problem-solving skills.
- HTML, CSS, JavaScript and API knowledge is an advantage.

Preferred Skills
- SQL Server and basic database troubleshooting; C#, JavaScript or TypeScript.
- REST APIs and tools like Postman; browser developer tools and application logs.
- Bug tracking and ticket management tools.
- Knowledge of ERP applications and business workflows; jewellery business operations (inventory, sales, purchase, manufacturing, accounting) is an added advantage.

What We Expect
- Strong interest in software applications, technical support and troubleshooting.
- Willingness to learn new technologies and jewellery business processes.
- Attention to detail, logical thinking, teamwork and good communication.
- Ownership of assigned issues through to resolution.

Terms of Employment
- Agreement (bond) period: 3 years from the date of joining, including probation.
- Probation: 6 months, with a 6-day working week. After probation, a 5-day week.
- Regular performance reviews during probation for confirmation and growth planning.
- Salary: 25,000 per month CTC (3 LPA), net in hand around 18,500. This includes a performance variable pay of 2,500/month, released yearly based on performance. Salary revision after 1 year.$q$,
 now() - interval '5.5 minutes'),

($q$Junior Developer Trainee (Java)$q$, 'tech', $q$Fist Innovations$q$, $q$Thiruvananthapuram$q$, 'full-time', 'Fresher',
 $q$0.6 LPA during 6-month trainee period (5,000/month stipend), then full-time with a performance-based hike$q$,
 $q$Java, Spring Boot, React.js, HTML, CSS, JavaScript, REST APIs, SQL / PostgreSQL$q$,
 $q$About Fist Innovations
Fist Innovations Private Limited is a technology company specialising in custom software development, ERP systems, CRM platforms, mobile applications, GIS solutions and AI-driven automation. We build scalable enterprise applications for clients across multiple industries. We are looking for motivated candidates to join as Junior Developer (Trainee) and grow into full-time Software Developers.

Interview process: 1) Technical, 2) HR.

Roles and Responsibilities
- Assist in developing applications using Java, Spring Boot and React.
- Support backend API development and database integration.
- Assist in frontend development using React.js.
- Write clean, maintainable and efficient code.
- Debug, test and fix issues under guidance.
- Work on real-time client projects.
- Learn and follow development best practices.

Required Skills
Mandatory:
- Good knowledge of Java
- Understanding of Spring Boot
- Basic knowledge of React.js
- Knowledge of HTML, CSS and JavaScript
- Basic understanding of REST APIs
- Knowledge of SQL or PostgreSQL
- Strong willingness to learn and grow
Preferred:
- Knowledge of Git
- Familiarity with Linux
- Understanding of the software development lifecycle

Eligibility
- B.Tech / B.E / MCA / BCA / M.Sc Computer Science or a related field (IT background).
- Freshers or candidates with up to 1 year of experience.
- Good logical and problem-solving skills.

Stipend and Career Growth
- Stipend: 5,000 per month for the 6-month trainee period.
- Based on performance, candidates will be offered a full-time Junior Developer position, with a standard industry hike based on performance after confirmation.$q$,
 now() - interval '44 minutes'),

($q$Associate Software Engineer Trainee$q$, 'tech', $q$Exponential Minds$q$, $q$Thiruvananthapuram$q$, 'full-time', 'Fresher',
 $q$2.16 LPA (18,000/month; first 3 months training, then based on performance)$q$,
 $q$C / C++ / Java / Python / C#, OOP, data structures, SQL, Git$q$,
 $q$Urgent requirement.
Qualification: B.Tech / B.E. in Computer Science, IT, AI, Electronics or related branches.
Experience: Freshers (0-1 year). Employment type: Full-time. Department: Software Development.
Openings: 5.

Job Summary
We are looking for enthusiastic and motivated B.Tech graduates to join our software development team as Associate Software Engineer Trainees. Candidates should have good programming knowledge, analytical skills and logical thinking. We expect candidates who are eager to learn, take initiative, solve problems and work towards results. The ideal candidate has a strong interest in software development and can learn new technologies quickly.

Roles and Responsibilities
- Learn programming languages, tools and new technologies.
- Work on software development tasks and mini-projects.
- Write, test and debug application code.
- Understand technical requirements and develop solutions.
- Work with databases and write basic SQL queries.
- Identify problems and find suitable solutions.
- Research and learn new technical concepts independently.
- Complete assigned tasks within the given timelines.
- Work with team members and follow development guidelines.
- Take responsibility for assigned work and keep improving your skills.

Technical Skills
- Knowledge of at least one programming language such as C, C++, Java, Python or C#.
- Good understanding of programming basics and OOP concepts.
- Basic knowledge of data structures and algorithms.
- Good logical and problem-solving skills.
- Basic knowledge of SQL and databases.
- Basic understanding of web technologies is an advantage.
- Knowledge of Git and development tools is preferred.

Required Skills and Attitude
- Strong analytical and logical thinking, quick learning, and good problem-solving ability.
- Strong interest in programming and technology; self-motivated and willing to take initiative.
- Positive attitude towards learning; able to work independently and in a team.
- Willingness to take up challenging tasks, good communication skills, and commitment to assigned work.

Candidate Expectations
We expect candidates who enjoy solving technical and logical problems, think independently, are eager to learn new technologies, take initiative instead of waiting for instructions, are ambitious and focused on results, and can adapt to new situations.

Training and Evaluation
Selected candidates undergo technical training and work on practical assignments and mini-projects. Performance is evaluated on programming and technical knowledge, analytical and logical thinking, problem-solving ability, speed of learning, quality of work, task completion and ownership, and attitude and teamwork.

Selection Process
1. Aptitude and logical reasoning test
2. Programming and technical assessment
3. Technical interview
4. Practical coding assignment
5. HR interview

Salary: 18,000 per month. The first 3 months are training; after that, pay is based on performance.$q$,
 now() - interval '20.5 minutes'),

($q$Java Developer$q$, 'tech', $q$Finahub$q$, $q$Kochi$q$, 'full-time', 'Fresher',
 $q$2.4 LPA$q$,
 $q$Core Java, OOP, Spring / Spring Boot, REST APIs, SQL, Git$q$,
 $q$Qualification: IT background. No backlogs.

Key Responsibilities
- Develop and maintain applications using Java.
- Work with frameworks such as Spring / Spring Boot.
- Write clean, efficient and reusable code.
- Integrate APIs and backend services.
- Debug and troubleshoot application issues.
- Participate in code reviews and documentation.

Required Skills
- Strong knowledge of Core Java
- Understanding of OOP concepts
- Basic knowledge of Spring / Spring Boot
- Familiarity with REST APIs
- Basic knowledge of SQL / databases
- Knowledge of Git / version control

Salary: 20,000 per month.$q$,
 now() - interval '12.5 minutes');

commit;

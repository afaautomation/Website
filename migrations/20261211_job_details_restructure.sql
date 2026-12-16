-- Cleans up the Job Drive listings. Run once in the Supabase SQL editor.
--   1. Splits each listing's single big "description" into description / key responsibilities /
--      requirements / about the company, so job pages look right.
--   2. Salary: any listing whose salary is not already in LPA gets the LPA figure.
--   3. Fills "Field of work" (career area + field) so applicants from a different field are filtered out.
--   4. Removes listings that have no job description at all ... but NEVER one that has an application.
-- Nothing is re-inserted, so listing ids, applications, saved jobs and alerts stay linked.
--
-- Safety rules built in:
--   * only staff-posted listings (employer_id is null) created on/after 5 Dec 2026 are touched;
--   * step 1 skips a listing that already has responsibilities, requirements or about-company text
--     (anything you fixed by hand in the admin panel is kept);
--   * step 3 skips a listing that already has matching rules, and skips every listing that already has
--     applications, so nobody's existing score or "Not matched" status changes. No skills are set, so the
--     filter only separates fields; tick skills in the admin panel later if you want scores out of 100;
--   * step 4 deletes a listing only if it still has just the "Openings: N." placeholder AND no row in
--     job_applications points to it. Salary, location and skills are never overwritten otherwise.
-- Safe to run twice: the second run changes nothing.
begin;

create temp table _job_fix (
  company text, title text, description text, responsibilities text, requirements text, about_company text,
  salary text, career_area text, career_field text
) on commit drop;
insert into _job_fix values
  ($q$Ozone Overseas$q$, $q$Reservation & Ticketing$q$, $q$We are seeking a detail-oriented Reservation and Ticketing Executive to manage, book, and confirm travel arrangements for clients. The ideal candidate will efficiently handle flight reservations, hotel bookings, and cancellations, while offering exceptional customer service to ensure a seamless travel experience.$q$, $q$Booking Management: Process international and domestic flight bookings, including PNR creation, ticketing, and re-issuance using GDS systems like Amadeus or Galileo.
Customer Service: Handle inbound calls, emails, and, if applicable, WhatsApp messages regarding travel queries, availability, and bookings.
Itinerary Planning: Assist clients in planning itineraries, including accommodation, transport, and tours.
Amendments & Cancellations: Manage booking modifications, cancellations, and provide solutions for travel issues or flight disruptions.
Payment Processing: Securely accept payments and process deposits, ensuring accuracy in financial transactions.
Documentation: Maintain accurate client records, booking logs, and payment summaries.$q$, $q$Proven experience as a Reservation Agent, Ticketing Executive, or in a similar travel industry role.
Proficiency in GDS systems (Amadeus, Galileo, Sabre) is required.
Excellent communication skills (written and verbal).
Strong attention to detail to ensure accuracy in bookings.$q$, $q$$q$, $q$4.2 LPA$q$, $q$Hospitality, Travel & Service$q$, $q$Hospitality & Tourism$q$),
  ($q$Sales Pitcher$q$, $q$Sales Executive (Ireland based firm)$q$, $q$What we offer: • Competitive base salary plus performance incentives (Uncapped commission) • Exposure to international B2B markets • Training in sales techniques, objection handling, and consultative selling • Career growth opportunities within the sales organization$q$, $q$Make outbound B2B calls to decision-makers in target industries (Irish market).
Build rapport and engage with potential clients to understand their business needs.
Present and pitch company solutions, emphasizing business value and ROI.
Collect accurate client details and maintain updated records in the CRM.
Overcome objections using consultative sales techniques.
Book qualified meetings/appointments for the senior sales team or account managers.
Achieve weekly/monthly targets for calls, leads, and appointments.
Collaborate with internal teams to provide feedback and improve sales strategies.$q$, $q$Prior experience in B2B telesales/lead generation/appointment booking (preferred in international markets).
Excellent communication and interpersonal skills, with a professional telephone manner.
Strong business acumen and ability to engage with C-level executives and decision-makers.
Target-driven and self-motivated with a results-oriented mindset.
Proficiency in CRM systems and MS Office tools.
Proactive approach and good objection handling.
Willingness to work flexible shift
B2B Sales & Lead Generation
Appointment Booking & Qualification
Objection Handling & Negotiation
CRM Data Management
Strong Business Communication$q$, $q$$q$, $q$Fresher 3 LPA / Experienced 4.2 LPA$q$, $q$Marketing & Sales$q$, $q$Sales & Business Development$q$),
  ($q$Boscolyn$q$, $q$HR Executive cum administration$q$, $q$In hiring tutors and staff, running payroll accurately and on time, and keeping day-to-day administration organised. You will be one of the first members of our core team and will help set up HR processes from the ground up.$q$, $q$Recruitment & Onboarding:
Manage end-to-end hiring for tutors (Class 1 to Plus Two) and internal staff: sourcing, screening, scheduling demo classes and interviews, and closing offers
Post openings and source candidates on LinkedIn, Naukri, Indeed, social media and through referrals
Maintain a talent pipeline and candidate database for high-volume tutor hiring
Prepare offer letters and appointment letters and handle onboarding documentation
Coordinate induction and orientation for new tutors and staff
Payroll & Compensation:
Process monthly payroll for full-time staff and session-based payouts for tutors
Track attendance, leave, class hours and deductions
Ensure timely salary disbursement and maintain payroll records
Handle statutory compliance where applicable (PF, ESI, TDS, professional tax)
Respond to salary and payout queries from employees and tutors
HR Administration:
Maintain employee and tutor records, contracts and personnel files
Draft HR policies, the employee handbook and standard documents
Manage exit formalities, experience letters and full-and-final settlements
Support performance reviews and tutor feedback tracking
Handle general office and operational administration as needed
Employee Engagement:
Act as the first point of contact for employee and tutor concerns
Plan engagement activities and recognition for the team
Help build a positive, supportive work culture$q$, $q$Bachelor’s degree in any discipline; MBA/PGDM in HR is a plus
0–3 years of experience in HR, recruitment or payroll. Freshers with a degree in a relevant field (HR, Business Administration, Commerce or Psychology) are welcome to apply
Experience in high-volume or education-sector hiring is an advantage
Working knowledge of payroll processing and Indian labour compliance
Proficient in MS Excel / Google Sheets; familiarity with Tally or payroll software is an advantage
Excellent communication in English and Malayalam (Hindi is a plus)$q$, $q$$q$, $q$3.6 LPA$q$, $q$Business & Management$q$, $q$Human Resources & Recruitment$q$),
  ($q$Sutherland$q$, $q$Customer support voice$q$, $q$Position: Associate - Customer Support (Voice/Non-Voice based on communication skills)

Registration Link: https://smrtr.io/zPBgy$q$, $q$$q$, $q$Immediate joiners required.
Excellent verbal communication skills in English.
Freshers and tenured candidates with 6 months of work experience can apply.
Willingness to work night/rotational shifts with rotational weekly offs
Strong written and verbal communication skills (mandatory)
One-way cab service with transport allowance provided$q$, $q$$q$, $q$2.28 - 3 LPA$q$, $q$Hospitality, Travel & Service$q$, $q$Customer Support$q$),
  ($q$Sutherland$q$, $q$Insurance back office$q$, $q$We are looking for candidates with excellent English communication skills for our Insurance Operations process.

The role involves supporting insurance-related activities, including claims support, verification, documentation and coordination with relevant stakeholders.$q$, $q$Assist with insurance claims processing and verification activities.
Review and validate insurance-related information and documents.
Handle queries and communicate with relevant stakeholders.
Ensure accurate documentation and follow process guidelines.
Maintain clear and professional communication throughout the process.$q$, $q$Excellent English communication skills (B2 level or above preferred).
Strong verbal and written communication.
Good fluency, vocabulary and sentence formation.
Ability to understand information and communicate clearly.
Good attention to detail and willingness to learn.
Freshers with excellent communication skills are welcome.
Previous experience in healthcare, insurance, claims support or related operations is an added advantage.
Immediate joiners preferred. Candidates must be comfortable working from office in Kochi and rotational night shifts.$q$, $q$$q$, $q$2.28 - 3 LPA$q$, $q$Finance & Accounting$q$, $q$Banking & Financial Services$q$),
  ($q$Malabar group$q$, $q$Management Trainee (prefer MBA candidates)$q$, $q$To effectively manage the sales, operations, marketing & administration of the Showroom & understand sales, profitability and other business targets and the achievement methodology.$q$, $q$Involve in counter sales to understand sales, product, customer purchase behaviour, market trends etc.
Understand the sales data analysis process of the showroom.
Suggest sales efficiency, quality improvements and cost optimization benchmarking leading practices.
Maintain the stock level and its replenishment as per the sales and customer preferences.
Interact with customers and understand their requirements, buying patterns and ensure that they are served as per the Brand Promise.
Understand the company Standard Operating Procedures (SOPs).
Suggest measures for cost savings through implementation of process improvement initiatives.$q$, $q$$q$, $q$$q$, $q$3 LPA$q$, $q$Business & Management$q$, $q$Operations & Entrepreneurship$q$),
  ($q$Ozone Overseas$q$, $q$BD$q$, $q$BD at Ozone Overseas, Thiruvananthapuram.$q$, $q$Make and receive professional calls with prospective and existing clients.
Build and maintain strong relationships with clients through effective communication.
Support the client onboarding process by coordinating documentation, follow-ups, and account setup.
Assist the business development team in identifying new business opportunities.
Coordinate with internal recruitment teams to support international and overseas hiring requirements.
Communicate with candidates and overseas clients regarding recruitment processes, interview schedules, and documentation.
Maintain accurate records of client interactions, recruitment activities, and follow-ups in CRM or internal systems.
Prepare reports, presentations, and business correspondence as required.
Ensure timely responses to client queries and provide excellent customer service.
Collaborate with cross-functional teams to ensure smooth execution of business and recruitment activities.
Stay updated on market trends, client requirements, and international recruitment practices.$q$, $q$$q$, $q$$q$, $q$1.8 - 3 LPA$q$, $q$Marketing & Sales$q$, $q$Sales & Business Development$q$),
  ($q$Ozone Overseas$q$, $q$Accountant$q$, $q$Ozone Travel & Tourism – OTT Enterprises is hiring 2 Accountants for its Kazhakoottam office. We are looking for a detail-oriented and reliable professional to manage financial records, prepare reports, and ensure compliance with accounting standards. The ideal candidate has strong analytical skills, working knowledge of accounting software, and the ability to handle financial transactions accurately.$q$, $q$Maintain accurate books of accounts and financial records.
Ensure compliance with applicable statutory accounting policies, accounting standards, and tax regulations.
Handle GST, TDS, and other statutory filings and compliance requirements, as applicable.
Prepare monthly, quarterly, and annual financial statements.
Perform bank reconciliations, ledger scrutiny, and account reconciliations.
Assist in statutory audits, internal audits, and tax audits.
Monitor accounts payable, accounts receivable, and general ledger entries.
Ensure timely submission of statutory returns and financial reports.
Coordinate with auditors, tax consultants, and other relevant authorities.$q$, $q$Bachelor’s degree in Accounting, Finance, Commerce, or a related field.
Proven experience as an Accountant (preferred).
Knowledge of accounting software such as Tally, QuickBooks, Zoho Books, or similar.
Strong knowledge of GST, income tax, and financial regulations in India.
Good analytical and problem-solving skills.$q$, $q$$q$, $q$3 LPA$q$, $q$Finance & Accounting$q$, $q$Accounting & Taxation$q$),
  ($q$Popular Hyundai$q$, $q$Sales executive (showroom & field)$q$, $q$The Sales Consultant is responsible for managing the end-to-end sales process by engaging customers, understanding their requirements, and recommending suitable vehicles. The role focuses on achieving sales targets, delivering an excellent customer experience, and building long-term customer relationships to drive repeat and referral business.$q$, $q$Customer Engagement
Greet customers in a friendly and professional manner
Understand customer needs, preferences, and budget to recommend suitable vehicles
Build and maintain strong relationships to encourage repeat business and referrals
Product Knowledge
Maintain up-to-date knowledge of vehicles, including features, specifications, pricing, and promotions
Explain and promote vehicle accessories such as add-ons, Extended Warranty, SOT, upgrades, and customization options
Provide clear demonstrations of both vehicles
Stay informed about competitor offerings and market trends
Sales Process Management
Assist customers in selecting the right vehicle based on their requirements and budget
Conduct test drives and explain features and benefits
Actively promote accessories and value-added products to enhance customer experience and increase sales value
Negotiate pricing, trade-in values, and financing options within company guidelines
Prepare and complete all necessary sales documentation
Coordinate with the finance and insurance team for smooth transaction processing
Finance & Upselling
Educate customers on available finance options, loan schemes, and insurance products
Encourage customers to opt for Inhouse finance and additional products
Maximize revenue through accessories and finance penetration
Customer Service & After-Sales Support
Follow up with customers post-delivery to ensure satisfaction
Provide information on after-sales services, maintenance, and warranties
Handle customer concerns and resolve issues professionally$q$, $q$$q$, $q$$q$, $q$1.44 - 2.4 LPA (performance based)$q$, $q$Marketing & Sales$q$, $q$Sales & Business Development$q$),
  ($q$ESAF$q$, $q$BDO$q$, $q$Responsible for increasing the Branch's Sales volume, exceptional customer services, acquisition of new customers and business development.$q$, $q$$q$, $q$$q$, $q$$q$, $q$2.4 LPA$q$, $q$Marketing & Sales$q$, $q$Sales & Business Development$q$),
  ($q$Nippon Toyota$q$, $q$Sales Executive$q$, $q$The Automotive Sales Officer is responsible for promoting and selling automotive products, spare parts, accessories or vehicles, developing new customers, maintaining customer relationships and achieving sales targets.$q$, $q$Identify and approach potential customers and dealers.
Promote and sell automotive products, spare parts and accessories.
Generate new business opportunities and sales leads.
Visit garages, workshops, automobile dealers and retailers.
Maintain good relationships with existing customers.
Explain product features, specifications, quality and pricing.
Follow up on customer enquiries and convert them into sales.
Achieve monthly and yearly sales targets.$q$, $q$$q$, $q$$q$, $q$1.8 - 2.4 LPA + incentives$q$, $q$Marketing & Sales$q$, $q$Sales & Business Development$q$),
  ($q$Teknika$q$, $q$Operations Executive (Female candidates)$q$, $q$Hiring Operations Executive – Day Shift Preferring Female Candidates

We are looking for a proactive and detail-oriented Operations Executive to join our team in Thiruvananthapuram.

Experience: 0–1year (Freshers can apply) · Shift: Day Shift · Joining: Immediate joiners only preferred

How to apply: Send your resume to hr@teknikasolutions.org along with the following details;

• Fresher / Experienced:

• Immediate Joiner (Yes/No):

• Current Location:

• If located outside Trivandrum, are you willing to relocate? (Yes/No):

• Current Salary (if applicable):

• Expected Salary:

• Notice Period (if applicable): Subject line: Application for Operations Executive – Day Shift$q$, $q$Coordinate day-to-day operational activities during the day shift.
Monitor workflows and ensure timely completion of assigned tasks.
Maintain accurate records and operational reports.
Communicate effectively with internal teams and stakeholders.
Identify and escalate operational issues when required.
Support process improvement initiatives and ensure adherence to company policies.$q$, $q$Any graduate can apply.
Training will be provided.
Good communication and coordination skills.
Basic knowledge of MS Excel/ Google Workspace.
Willingness to work in Day shifts.
Ability to work independently and in a team environment.$q$, $q$$q$, $q$1.8 - 2.4 LPA$q$, $q$Business & Management$q$, $q$Operations & Entrepreneurship$q$),
  ($q$Wayvida$q$, $q$BD$q$, $q$We are looking for a dynamic and enthusiastic Business Development Associate to join our growing team at Wayvida Technologies.

The ideal candidate will be responsible for generating leads, engaging with prospective customers, maintaining client relationships, and supporting business growth initiatives.

Fresh MBA graduates specializing in Marketing, as well as candidates with relevant Inside Sales or Business Development experience, are encouraged to apply.

How to apply:

Interested candidates can share their updated resumes through: Email: Athira.at@wayvida.com or Contact: 7594833885 We look forward to welcoming enthusiastic candidates to the Wayvida Technologies team!$q$, $q$Identify and generate potential business leads through various channels.
Connect with prospective customers through calls, emails, and other communication platforms.
Understand customer requirements and present suitable products or services.
Follow up with potential clients and nurture leads throughout the sales process.
Maintain strong customer relationships and update lead information in the CRM.
Achieve assigned sales targets and contribute to business growth.$q$, $q$MBA (Marketing) freshers or candidates with relevant Inside Sales experience are welcome to apply.
Excellent verbal and written communication skills in English and Hindi.
Strong interest in Inside Sales, Lead Generation, Business Development, and Customer Engagement.
Basic understanding of sales processes, CRM, and lead nurturing.
Ability to identify potential clients, initiate conversations, and convert leads into business opportunities.
Strong interpersonal, negotiation, and relationship-building skills.
Self-motivated, target-oriented, and eager to learn in a fast-paced environment.
Proficiency in MS Office; familiarity with CRM tools is an added advantage.$q$, $q$$q$, $q$1.8 - 2.4 LPA$q$, $q$Marketing & Sales$q$, $q$Sales & Business Development$q$),
  ($q$Catalyst education$q$, $q$Sales$q$, $q$Experience: 0–2 years (Freshers can also apply)

Catalyst Education is looking for enthusiastic and target-oriented Business Development Executives to join our growing team. The ideal candidate should have excellent communication and interpersonal skills, along with a passion for connecting with people and driving business growth.

What we offer: • Attractive salary package • Professional learning and development opportunities • Supportive and friendly working environment • Career growth opportunities$q$, $q$Identify and generate new business opportunities and potential leads.
Connect with prospective students and clients through calls and other communication channels.
Understand customer requirements and explain the company's services effectively.
Follow up with potential customers and convert leads into successful business opportunities.
Build and maintain strong relationships with clients.
Achieve monthly sales and business development targets.
Maintain accurate records of customer interactions and follow-ups.$q$, $q$Good verbal and written communication skills.
Strong interpersonal and convincing skills.
Ability to handle customer queries professionally.
Positive attitude and willingness to learn.
Ability to work independently and as part of a team.
Target-oriented mindset.
Freshers and candidates with 0–2 years of experience are welcome.$q$, $q$$q$, $q$1.8 - 2.4 LPA$q$, $q$Marketing & Sales$q$, $q$Sales & Business Development$q$),
  ($q$Pixel Media$q$, $q$Marketing Executive$q$, $q$We are looking for an enthusiastic and result-oriented Marketing Executive to join our team and support business growth through client acquisition, relationship management and marketing activities.

Compensation & benefits: • Competitive fixed monthly salary • Performance-based incentives and commissions • Travel allowance for approved official visits • Career growth opportunities • Opportunity to work with a growing professional event production company$q$, $q$Identify and generate new business leads through various channels.
Reach out to potential clients, event organisers, corporate companies and agencies.
Build and maintain strong relationships with existing and prospective clients.
Arrange client meetings and present the company's services and solutions.
Promote PXL Media's services through social media, digital marketing and other promotional activities.
Understand client requirements and coordinate with the internal operations team to prepare quotations and proposals.
Follow up with clients, negotiate business opportunities and support deal closures.
Maintain a database of leads, client interactions and sales activities.
Research market trends, competitor activities and new business opportunities.
Achieve assigned marketing and business development targets.$q$, $q$Bachelor's degree in Marketing, Business Administration or a related field.
Good communication and interpersonal skills.
Strong presentation and negotiation abilities.
Basic knowledge of digital marketing and social media platforms.
Ability to identify business opportunities and generate leads.
Good follow-up and client relationship management skills.
Basic knowledge of MS Office, Excel and Google Workspace.
Willingness to travel for client meetings and business development activities.
Fluency in English and Malayalam; Hindi is an added advantage.
Self-motivated, confident and target-oriented.
Interested in marketing, sales and the event industry.
Able to work independently and as part of a team.
Positive attitude with a willingness to learn and grow.$q$, $q$PXL Media is a leading audio-visual technology and event production company, providing professional AV solutions for major events across India, including live concerts, award nights, festivals, corporate events and regional programmes.$q$, $q$1.8 - 2.4 LPA + incentives$q$, $q$Marketing & Sales$q$, $q$Sales & Business Development$q$),
  ($q$Helixo$q$, $q$Product specialist$q$, $q$What we offer: • Competitive salary aligned with experience and market • Remote team with flexible working hours • Paid leave and retirement savings benefits • Profit share and bonuses • Opportunities for leadership and professional development • High-impact work with innovative global clients • A values-led team that works with purpose and ambition$q$, $q$Act as the first point of contact for customer queries and product-related issues
Assist in onboarding new users and educating them about product features.
Gather customer feedback and communicate insights to the product team.
Collaborate with cross-functional teams (support, sales, marketing, and engineering) to resolve issues and enhance product experience.
Prepare product documentation, FAQs, and knowledge base articles.
Conduct basic product testing and report bugs or usability issues.
Stay updated on new product features and industry trends.$q$, $q$$q$, $q$$q$, $q$1.44 - 2.16 LPA$q$, $q$Technology & Data$q$, $q$Cloud & IT Support$q$),
  ($q$Aegous Healthcare Pvt Ltd$q$, $q$BD$q$, $q$BD at Aegous Healthcare Pvt Ltd, Kochi.$q$, $q$Sales & Promotion: Promote medical equipment and healthcare solutions within the assigned territory under the guidance of senior sales professionals.
Customer Acquisition: Identify potential business opportunities with hospitals, diagnostic centres and healthcare institutions.
Relationship Management: Develop and maintain professional relationships with doctors, hospital administrators, biomedical engineers and procurement teams.
Sales Support: Assist in preparing proposals, quotations and other sales-related documentation.
Product Knowledge: Participate in product training programmes and develop a thorough understanding of the company's product portfolio.
Market Visits: Conduct regular field visits to generate leads, identify customer requirements and promote company products.
Customer Follow-up: Follow up on enquiries, quotations and potential business opportunities.
Coordination: Coordinate with sales, service and application teams to ensure customer satisfaction.
Reporting: Maintain daily and weekly sales activity reports and regularly update the CRM system.
Market Intelligence: Collect information on market trends, customer requirements and competitor activities.
Collections Support: Assist in payment follow-ups in accordance with company policies.$q$, $q$$q$, $q$$q$, $q$2.16 LPA$q$, $q$Marketing & Sales$q$, $q$Sales & Business Development$q$),
  ($q$My G$q$, $q$Sales executive$q$, $q$The Showroom Sales Executive is responsible for assisting customers in the showroom, promoting products, and achieving sales targets while delivering excellent customer service. The role includes product demonstration, customer engagement, and maintaining showroom standards.$q$, $q$Welcome and assist customers visiting the showroom in a professional manner.
Understand customer requirements and recommend suitable products.
Explain product features, benefits, and ongoing offers to customers.
Achieve individual sales targets to earn additional incentives.
Maintain proper product display and ensure showroom cleanliness and organization.
Stay updated on product knowledge, brand promotions, and offers.
Assist customers during billing and ensure smooth sales transactions.
Build strong customer relationships to encourage repeat business.
Follow company policies and showroom operational procedures.
Support stock checking and coordination with the inventory team when required.$q$, $q$$q$, $q$$q$, $q$1.92 LPA$q$, $q$Marketing & Sales$q$, $q$Sales & Business Development$q$),
  ($q$Xylem learning$q$, $q$BD$q$, $q$BD at Xylem learning, Kozhikode.$q$, $q$Lead Management & Student Engagement:
Connect with prospective students through calls, WhatsApp, emails, and follow-ups generated via marketing campaigns.
Understand student requirements and recommend suitable academic programs.
Maintain a high level of responsiveness and professionalism in all student interactions.
Academic counselling:
Confidently pitch academic programs, highlighting features, benefits, and career outcomes.
Handle objections related to fees, eligibility, course structure, and value proposition.
Convert inquiries into confirmed enrollments by meeting daily, weekly, and monthly targets.
Follow-ups & Closures:
Ensure consistent and timely follow-ups with interest leads until successful closure.
Guide students through admission, documentation, and payment process.
CRM & Data Management:
Update and manage lead details, follow-up notes, and conversion status using Lead Squared and CRM systems.
Maintain accurate records to ensure data integrity and smooth handovers across teams.
Track lead progress and performance metrics through CRM dashboards and reports.
Team Coordination:
Collaborate closely with admissions, operations, and academic teams to ensure seamless post-enrollment onboarding.$q$, $q$$q$, $q$$q$, $q$1.92 LPA + incentives$q$, $q$Marketing & Sales$q$, $q$Sales & Business Development$q$),
  ($q$Malabar group$q$, $q$Sales Executive (Male candidates)$q$, $q$Understand sales techniques by observing sales staff, acquire product knowledge and supportin completing the sales transaction.$q$, $q$Greet and receive customers in a welcoming manner and engage with them to understand their requirements.
Learn & understand the sales procedures and acquire product knowledge.
Be punctual in the work, strictly follow the code of conduct of the company and get familiar with personnel duties.
Observe sales representatives and emulate their sales management processes to meet set targets.
Help superiors in sales and follow their instructions.
To proactively identify and assist the Sales executives and other managers to obtain real and sustained, continuous improvement, throughout the business and execute same in a timely manner.
Demonstrates models and Introduce various product offering to the customers and facilitate customer buying decision.
Assist the customer when there is a sales return or repair work.
Prepare the estimate of the products selected and complete the sales transaction.
Achieve category wise sales target for the allocated section.$q$, $q$$q$, $q$$q$, $q$1.56 - 1.8 LPA$q$, $q$Marketing & Sales$q$, $q$Sales & Business Development$q$),
  ($q$Kfone$q$, $q$L1 Support$q$, $q$We are looking for ideal candidates to join as L1 Support Engineers to our team in Thiruvananthapuram. They will be responsible for providing first-level technical support to customers via phone, remote tools like Any Desk, and other communication channels. This role includes handling customer queries, resolving network issues, and supporting call centre operations.$q$, $q$Provide call centre-based technical support, managing inbound and outbound support calls efficiently and professionally.
Take ownership of customer issues from initial contact through resolution, ensuring timely and effective support.
Handle remote troubleshooting and diagnostics using tools like Any Desk or similar remote access software.
Follow standard operating procedures for escalation and ensure proper handover to L2/L3 support teams when required.
Diagnose, troubleshoot, and resolve basic to moderate network-related issues.
Log and track all customer interactions, issues, and resolutions in the Call Handling Database or ticketing system.
Maintain accurate documentation of technical issues and their resolutions for future reference.
Provide periodic updates to customers on open issues and ensure high customer satisfaction.
Use internal knowledge bases and external resources to provide accurate solutions.
Collaborate with internal teams for faster issue resolution and contribute to continuous improvement.
Work proactively to meet individual and team-level performance goals and service level agreements (SLAs).
Perform installation, configuration, maintenance, and minor upgradation of network devices as required.
Ensure timely invocation of escalation procedures within defined SLAs when necessary.$q$, $q$Any graduate ,with no back paper. Freshers can also apply for this post.
Ability to provide technical support, preferably in a call center or help desk environment.
Strong verbal and written communication skills.
Basic understanding of networking concepts and troubleshooting (e.g., LAN/WAN, routers, switches).
Familiarity with remote desktop support tools (e.g., AnyDesk, TeamViewer).
Ability to multitask and prioritize in a fast-paced environment.
Willingness to work in rotational shifts.$q$, $q$$q$, $q$1.8 LPA$q$, $q$Technology & Data$q$, $q$Cloud & IT Support$q$),
  ($q$Rich Innovations$q$, $q$BD & Sales$q$, $q$What you will gain: • Practical experience in business development and client acquisition • Exposure to the digital marketing and digital solutions industry • Direct experience in client interaction and business networking • Opportunities to develop sales, negotiation, and presentation skills • Performance-based incentives and earning opportunities • Career growth opportunities based on performance • Professional experience in sales, marketing, and business development$q$, $q$$q$, $q$Good communication and interpersonal skills.
Strong sales and business development abilities.
Confident in communicating with business owners and decision-makers.
Good negotiation, presentation, and client-handling skills.
Strong lead-generation and follow-up skills.
Target-oriented and self-motivated approach.
Willingness to travel for field visits and client meetings.
Basic knowledge of digital marketing is an advantage.
Candidates from Kerala are preferred.$q$, $q$$q$, $q$1.8 LPA + incentives$q$, $q$Marketing & Sales$q$, $q$Sales & Business Development$q$),
  ($q$Sofitech$q$, $q$Voice process$q$, $q$SOFiTECH PVT. LTD. — WE ARE HIRING

Voice Process Executive - Digital Marketing

Join our Digital Marketing team to handle client calls, explain services and convert leads.

What we offer: • Training shall be provided (selected interns) • Target based Stipend provided during this training period

Probation period: • Probation Period: 1 Month - Target basedStipend shall be provided during probation period • During Probation: You will get complete training, live call practice, performance monitoring, daily feedback & mentoring • After Probation: Performance review - If selected, you become a confirmed employee and get salary and incentives for their skills • Note: Selection after probation is based on attendance, communication, call quality & performance$q$, $q$Handle inbound/outbound calls for digital marketing enquiries
Explain SEO, Social Media Marketing, Google Ads, Meta Ads, Content & Branding in simple language
Follow up leads from Instagram, Facebook, Google, WhatsApp & website
Understand client business needs and coordinate with SEO, Ads & Design teams
Solve client queries about campaigns, reports and services
Maintain lead details, call logs and follow-up status in CRM/sheets
Meet daily/weekly call, follow-up and conversion targets$q$, $q$Good communication in Malayalam & English
Interest in Digital Marketing
Confident speaking, good listening skills
Basic computer & social media knowledge
Freshers only can apply.$q$, $q$$q$, $q$1.8 LPA + incentives$q$, $q$Marketing & Sales$q$, $q$Sales & Business Development$q$),
  ($q$HDFC$q$, $q$Sales officer$q$, $q$We currently have vacancies for the position of Sales Officer – Corporate Salary at HDFC Bank, Trivandrum. We are looking for both freshers and experienced candidates (Male & Female).

Additional benefits: • Performance-based incentives • Staff Medical Insurance • Important: This is a field-based, target-oriented sales role. Candidates should be comfortable with regular field visits, corporate acquisition and handling targets across multiple banking products

Salary Structure (Based on Experience): Experience| Annual CTC - Please find the attachment Interested candidates may contact me directly at the earliest. Selection will be purely at the discretion of HDFC Bank Ltd.$q$, $q$Corporate Salary Account acquisition and identifying new corporates for salary relationships.
Cross-selling multiple banking products, including Retail Assets (Personal/Business Loans, Home Loans, Auto Loans, Two-Wheeler Loans etc.), Deposits, Demat, Insurance, Family Accounts and Social Security Schemes.
Achieving assigned targets across multiple products.$q$, $q$Mandatory 3-year degree from a recognised university.
Two-wheeler and a valid driving licence are mandatory.
For experienced candidates, only experience gained after graduation will be considered.
Previous salary slips and relieving letter are mandatory for experienced candidates.$q$, $q$$q$, $q$1.74 LPA$q$, $q$Finance & Accounting$q$, $q$Banking & Financial Services$q$),
  ($q$Incheon Kia$q$, $q$Sales$q$, $q$Benefits & perks: • Comprehensive Product Training • Attractive Performance-Based Incentives • Provident Fund (PF) Benefits • Employee State Insurance (ESI) Benefits • Group Health Insurance Coverage • Group Life Insurance Coverage • Healthy Work-Life Balance$q$, $q$Welcome customers and understand their vehicle requirements.
Explain vehicle features, specifications, pricing and offers.
Conduct vehicle demonstrations and arrange test drives.
Generate sales leads and follow up with prospective customers.
Convert enquiries into sales and achieve assigned targets.
Maintain customer relationships and ensure customer satisfaction.$q$, $q$Freshers are welcome to apply.
Good communication and interpersonal skills.
Passion for automobiles and interest in sales.
Positive attitude and willingness to learn.
Four-wheeler driving licence preferred.$q$, $q$$q$, $q$1.68 LPA + incentives$q$, $q$Marketing & Sales$q$, $q$Sales & Business Development$q$),
  ($q$Incheon Kia$q$, $q$HR$q$, $q$Department: Human Resources · Experience: Fresher / 0–2 Years

Benefits & perks: • Comprehensive Job Training • Career Growth and Development Opportunities • Provident Fund (PF) Benefits • Employee State Insurance (ESI) Benefits • Group Health Insurance Coverage • Group Life Insurance Coverage • Healthy Work-Life Balance$q$, $q$Coordinate end-to-end recruitment activities, including sourcing, screening, interview scheduling and follow-up with candidates.
Support onboarding activities, joining formalities, documentation and employee induction.
Maintain and update employee records, personal files and HR databases.
Monitor attendance, leave records and related HR inputs; coordinate payroll-related information with the concerned team.
Coordinate employee communication, engagement activities, training programmes and HR initiatives.
Support performance management, employee feedback and grievance coordination.
Prepare and maintain HR reports, manpower data and other periodic MIS reports.
Coordinate with department heads and showroom teams on manpower requirements and HR-related matters.
Ensure proper documentation and timely implementation of HR policies and procedures.$q$, $q$Industry: Automobile Dealership
Employment Type: Full-Time
MBA / PGDM in Human Resources, MSW, BBA or any relevant degree.
Freshers may apply; 0–2 years of HR experience is preferred.
Basic understanding of recruitment, HR operations and employee documentation.
Good communication, interpersonal and coordination skills.
Basic knowledge of MS Office, especially Excel and Word.
Good organisational skills, attention to detail and ability to manage multiple tasks.
Ability to maintain confidentiality and handle employee information responsibly.
Willingness to travel to dealership locations when required.
Positive attitude, initiative and willingness to learn.$q$, $q$$q$, $q$1.44 - 1.8 LPA + incentives$q$, $q$Business & Management$q$, $q$Human Resources & Recruitment$q$),
  ($q$Bagmo Pvt Ltd$q$, $q$HR & Admin trainee$q$, $q$We are looking for enthusiastic and motivated MBA freshers to join our team as HR & Admin Trainees. This role offers hands-on experience in human resources, administrative operations, and business support functions. The ideal candidate should have robust problem-solving abilities and good mathematical/analytical skills.

What we offer: • Hands-on industry experience • Learning and development prospects • Career growth in HR and operations$q$, $q$HR Functions
Assist in recruitment processes (sourcing, screening, scheduling interviews)
Maintain employee records and HR databases
Support onboarding and induction activities
Help in attendance, leave management, and payroll coordination
Assist in employee engagement activities
Administrative Functions
Support daily office operations and coordination
Manage documentation and internal communications
Assist in vendor coordination and office logistics
Monitor office supplies and inventory$q$, $q$Strong problem-solving and analytical skills
Good mathematical aptitude
Excellent communication and interpersonal skills
Basic knowledge of HR processes
Proficiency in MS Excel and office tools
Ability to multitask and work in a fast-paced workplace
MBA freshers (HR / Operations / General Management)
Candidates with internship experience in HR/Admin will have an added advantage$q$, $q$$q$, $q$1.44 LPA$q$, $q$Business & Management$q$, $q$Human Resources & Recruitment$q$),
  ($q$Future Green Solutions$q$, $q$Sales Executive (field)$q$, $q$Sales Executive (field) at Future Green Solutions, Thiruvananthapuram.$q$, $q$Identify and generate new sales leads through field visits, referrals, and digital platforms
Meet residential and commercial clients to explain solar solutions and benefits
Conduct site visits and coordinate with the technical team for feasibility
Prepare and present proposals, quotations, and cost-benefit analysis
Follow up with leads and convert them into customers
Achieve monthly and quarterly sales targets
Maintain customer relationships and ensure high levels of satisfaction$q$, $q$$q$, $q$$q$, $q$1.2 LPA$q$, $q$Marketing & Sales$q$, $q$Sales & Business Development$q$),
  ($q$Sioniq$q$, $q$Associate Product Support Engineer$q$, $q$Qualification: Bachelor's degree in Computer Science, Information Technology or a related field (IT background). · Experience: Freshers / 0-1 year. · Please note: weekend availability (Saturday and Sunday) is required. Any other weekday will be the week off. Shift hours: 10 am to 7 pm or 11 am to 8 pm.

We are looking for a motivated and technically oriented Associate Product Support Engineer to support customers using our ERP software. You will understand customer requirements, troubleshoot application issues, assist users, coordinate with the development and QA teams, and make sure customer-reported issues are resolved on time.

Terms of employment: • Agreement (bond) period: 3 years from the date of joining, including probation • Probation: 6 months, with a 6-day working week. After probation, a 5-day week • Regular performance reviews during probation for confirmation and growth planning • Salary: 25,000 per month CTC (3 LPA), net in hand around 18,500. This includes a performance variable pay of 2,500/month, released yearly based on performance. Salary revision after 1 year$q$, $q$Customer support and issue resolution:
Provide first-level technical and functional support to customers.
Understand customer-reported issues and find the root cause.
Assist customers with application usage, configurations and workflows.
Troubleshoot issues in inventory, sales, purchase, accounts, production and other ERP modules.
Follow up on support tickets until they are resolved.
Product knowledge:
Build a strong understanding of ERP modules, business workflows and transaction processes.
Guide customers on correct usage and best practices; assist with product demonstrations and user training.
Run basic SQL queries to investigate data-related issues.
Analyse application errors and capture screenshots, logs and error details.
Identify whether an issue comes from configuration, user operation, data or application functionality.
Coordinate with developers and QA engineers for bug fixes and verification.
Ticket and process management:
Create, update and manage tickets in the CRM, with clear notes on issues and troubleshooting steps.
Keep tickets updated with the right status, priority and resolution details.
Coordination and quality:
Work with the development, QA, implementation and product teams.
Verify resolved issues before closing them with the customer.
Spot recurring issues and suggest product improvements.$q$, $q$Bachelor's degree in Computer Science, IT or a related field.
Basic knowledge of a programming language such as Java, Python, JavaScript or PHP.
Basic understanding of SQL and databases.
Basic debugging and troubleshooting skills; good analytical and problem-solving skills.
HTML, CSS, JavaScript and API knowledge is an advantage.
SQL Server and basic database troubleshooting; C#, JavaScript or TypeScript.
REST APIs and tools like Postman; browser developer tools and application logs.
Bug tracking and ticket management tools.
Knowledge of ERP applications and business workflows; jewellery business operations (inventory, sales, purchase, manufacturing, accounting) is an added advantage.
Strong interest in software applications, technical support and troubleshooting.
Willingness to learn new technologies and jewellery business processes.
Attention to detail, logical thinking, teamwork and good communication.
Ownership of assigned issues through to resolution.$q$, $q$$q$, $q$3 LPA (in hand approx. 18,500/month)$q$, $q$Technology & Data$q$, $q$Cloud & IT Support$q$),
  ($q$Fist Innovations$q$, $q$Junior Developer Trainee (Java)$q$, $q$Stipend and career growth: • Stipend: 5,000 per month for the 6-month trainee period • Based on performance, candidates will be offered a full-time Junior Developer position, with a standard industry hike based on performance after confirmation$q$, $q$Assist in developing applications using Java, Spring Boot and React.
Support backend API development and database integration.
Assist in frontend development using React.js.
Write clean, maintainable and efficient code.
Debug, test and fix issues under guidance.
Work on real-time client projects.
Learn and follow development best practices.$q$, $q$Good knowledge of Java
Understanding of Spring Boot
Basic knowledge of React.js
Knowledge of HTML, CSS and JavaScript
Basic understanding of REST APIs
Knowledge of SQL or PostgreSQL
Strong willingness to learn and grow
Knowledge of Git
Familiarity with Linux
Understanding of the software development lifecycle
B.Tech / B.E / MCA / BCA / M.Sc Computer Science or a related field (IT background).
Freshers or candidates with up to 1 year of experience.
Good logical and problem-solving skills.$q$, $q$Fist Innovations Private Limited is a technology company specialising in custom software development, ERP systems, CRM platforms, mobile applications, GIS solutions and AI-driven automation. We build scalable enterprise applications for clients across multiple industries. We are looking for motivated candidates to join as Junior Developer (Trainee) and grow into full-time Software Developers.

Interview process: 1) Technical, 2) HR.$q$, $q$0.6 LPA during 6-month trainee period (5,000/month stipend), then full-time with a performance-based hike$q$, $q$Technology & Data$q$, $q$Software Development$q$),
  ($q$Exponential Minds$q$, $q$Associate Software Engineer Trainee$q$, $q$Urgent requirement. Qualification: B.Tech / B.E. in Computer Science, IT, AI, Electronics or related branches. Experience: Freshers (0-1 year). Employment type: Full-time. Department: Software Development.

We are looking for enthusiastic and motivated B.Tech graduates to join our software development team as Associate Software Engineer Trainees. Candidates should have good programming knowledge, analytical skills and logical thinking. We expect candidates who are eager to learn, take initiative, solve problems and work towards results. The ideal candidate has a strong interest in software development and can learn new technologies quickly.

Training and evaluation: • Selected candidates undergo technical training and work on practical assignments and mini-projects. Performance is evaluated on programming and technical knowledge, analytical and logical thinking, problem-solving ability, speed of learning, quality of work, task completion and ownership, and attitude and teamwork

Selection process: • Aptitude and logical reasoning test • Programming and technical assessment • Technical interview • Practical coding assignment • HR interview$q$, $q$Learn programming languages, tools and new technologies.
Work on software development tasks and mini-projects.
Write, test and debug application code.
Understand technical requirements and develop solutions.
Work with databases and write basic SQL queries.
Identify problems and find suitable solutions.
Research and learn new technical concepts independently.
Complete assigned tasks within the given timelines.
Work with team members and follow development guidelines.
Take responsibility for assigned work and keep improving your skills.$q$, $q$Knowledge of at least one programming language such as C, C++, Java, Python or C#.
Good understanding of programming basics and OOP concepts.
Basic knowledge of data structures and algorithms.
Good logical and problem-solving skills.
Basic knowledge of SQL and databases.
Basic understanding of web technologies is an advantage.
Knowledge of Git and development tools is preferred.
Strong analytical and logical thinking, quick learning, and good problem-solving ability.
Strong interest in programming and technology; self-motivated and willing to take initiative.
Positive attitude towards learning; able to work independently and in a team.
Willingness to take up challenging tasks, good communication skills, and commitment to assigned work.
We expect candidates who enjoy solving technical and logical problems, think independently, are eager to learn new technologies, take initiative instead of waiting for instructions, are ambitious and focused on results, and can adapt to new situations.$q$, $q$$q$, $q$2.16 LPA (18,000/month; first 3 months training, then based on performance)$q$, $q$Technology & Data$q$, $q$Software Development$q$),
  ($q$Finahub$q$, $q$Java Developer$q$, $q$Qualification: IT background. No backlogs.$q$, $q$Develop and maintain applications using Java.
Work with frameworks such as Spring / Spring Boot.
Write clean, efficient and reusable code.
Integrate APIs and backend services.
Debug and troubleshoot application issues.
Participate in code reviews and documentation.$q$, $q$Strong knowledge of Core Java
Understanding of OOP concepts
Basic knowledge of Spring / Spring Boot
Familiarity with REST APIs
Basic knowledge of SQL / databases
Knowledge of Git / version control$q$, $q$$q$, $q$2.4 LPA$q$, $q$Technology & Data$q$, $q$Software Development$q$);

create temp table _job_remove (company text, title text) on commit drop;
insert into _job_remove values
  ($q$Bharath Motors (Kamala TVS)$q$, $q$Sales Executive$q$),
  ($q$Cokonet$q$, $q$HR Executive$q$),
  ($q$Cokonet$q$, $q$Marketing Executive$q$),
  ($q$High accord advisory$q$, $q$BD$q$),
  ($q$High accord advisory$q$, $q$HR Executive$q$),
  ($q$Hilite Business Park$q$, $q$Sales$q$),
  ($q$Liveas Technologies$q$, $q$Sales Executive$q$),
  ($q$Malabar group$q$, $q$AFM$q$),
  ($q$Malabar group$q$, $q$Accounts$q$),
  ($q$Phoenix Volkswagen$q$, $q$Marketing Executive$q$),
  ($q$Popular Hyundai$q$, $q$HR -Talent Acquisition$q$),
  ($q$SMO Connect Clinical Research Services$q$, $q$HR Trainee$q$),
  ($q$Signet ID Automation Systems$q$, $q$Sales Executive$q$),
  ($q$Technohub$q$, $q$Business Development$q$),
  ($q$TeknogenX$q$, $q$BD$q$);

-- 1 + 2: details and LPA salary
update public.hr_jobs j
   set description      = case when coalesce(j.responsibilities,'') = '' and coalesce(j.requirements,'') = ''
                                and coalesce(j.about_company,'') = '' then f.description else j.description end,
       responsibilities = case when coalesce(j.responsibilities,'') = '' and coalesce(j.requirements,'') = ''
                                and coalesce(j.about_company,'') = '' then nullif(f.responsibilities,'') else j.responsibilities end,
       requirements     = case when coalesce(j.responsibilities,'') = '' and coalesce(j.requirements,'') = ''
                                and coalesce(j.about_company,'') = '' then nullif(f.requirements,'') else j.requirements end,
       about_company    = case when coalesce(j.responsibilities,'') = '' and coalesce(j.requirements,'') = ''
                                and coalesce(j.about_company,'') = '' then nullif(f.about_company,'') else j.about_company end,
       salary           = case when coalesce(j.salary,'') ilike '%lpa%' then j.salary else f.salary end
  from _job_fix f
 where j.company = f.company and j.title = f.title
   and j.employer_id is null and j.created_at >= date '2026-12-05';

-- 3: field of work, only where there are no applications yet and no rules are set
update public.hr_jobs j
   set application_requirements = coalesce(j.application_requirements, '{}'::jsonb) || jsonb_build_object('matching',
         jsonb_build_object('version', 2, 'source', 'career_preferences',
           'careerArea', f.career_area, 'careerField', f.career_field,
           'skills', '[]'::jsonb, 'softSkills', '[]'::jsonb,
           'weights', jsonb_build_object('skills', 70, 'academics', 20, 'experience', 10),
           'semesters', '[]'::jsonb, 'graduationYears', '[]'::jsonb,
           'qualifications', '[]'::jsonb, 'specialisations', '[]'::jsonb,
           'preferredQualifications', '[]'::jsonb, 'preferredSpecialisations', '[]'::jsonb,
           'minimumMonths', 0, 'preferredMonths', 0, 'experienceScope', ''))
  from _job_fix f
 where j.company = f.company and j.title = f.title
   and j.employer_id is null and j.created_at >= date '2026-12-05'
   and (j.application_requirements -> 'matching') is null
   and not exists (select 1 from public.job_applications a where a.job_id = j.id);

-- 4: remove listings with no job description, unless anyone applied
with gone as (
  delete from public.hr_jobs j
   using _job_remove r
   where j.company = r.company and j.title = r.title
     and j.employer_id is null and j.created_at >= date '2026-12-05'
     and coalesce(j.responsibilities,'') = '' and coalesce(j.requirements,'') = '' and coalesce(j.about_company,'') = ''
     and char_length(coalesce(j.description,'')) < 60
     and not exists (select 1 from public.job_applications a where a.job_id = j.id)
  returning j.id
)
select (select count(*) from gone) as listings_removed,
       (select count(*) from public.hr_jobs j join _job_remove r on j.company = r.company and j.title = r.title
         where j.employer_id is null and j.created_at >= date '2026-12-05') as no_jd_listings_kept_because_applied_or_edited;

commit;

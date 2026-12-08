-- REPLACES the Job Drive import: salaries shown in LPA, best packages / top companies listed first.
-- Run this once in the Supabase SQL editor. It first removes the earlier import, then inserts 44 full-time jobs (no internships).
-- Listings are sorted newest-first on the site, so created_at is staggered by 1 minute to keep this order (highest package first, bigger brands first on ties).
-- NOTE: any edits you already made to the old imported rows are replaced. Jobs posted from admin.html by other companies are not touched.
begin;

delete from public.hr_jobs
where created_at >= date '2026-12-07'
  and job_type = 'full-time' and experience = 'Fresher'
  and company in ($q$Aegous Healthcare Pvt Ltd$q$, $q$Bagmo Pvt Ltd$q$, $q$Bharath Motors (Kamala TVS)$q$, $q$Bharath Motors(Kamala TVS)$q$, $q$Boscolyn$q$, $q$Catalyst education$q$, $q$Cokonet$q$, $q$ESAF$q$, $q$Future Green Solutions$q$, $q$HDFC$q$, $q$Helixo$q$, $q$High accord advisory$q$, $q$High accord advisory (consulting firm, for a client)$q$, $q$Hilite Business Park$q$, $q$Incheon Kia$q$, $q$Kfone$q$, $q$Liveas Technologies$q$, $q$Malabar group$q$, $q$My G$q$, $q$Nippon Toyota$q$, $q$Ozone Overseas$q$, $q$Phoenix Volkswagen$q$, $q$Pixel Media$q$, $q$Popular Hyundai$q$, $q$Rich Innovations$q$, $q$SMO Connect Clinical Research Services$q$, $q$Sales Pitcher$q$, $q$Signet ID Automation Systems$q$, $q$Sofitech$q$, $q$Sutherland$q$, $q$Technohub$q$, $q$Teknika$q$, $q$Teknika (female )$q$, $q$TeknogenX$q$, $q$Wayvida$q$, $q$Xylem learning$q$);

insert into public.hr_jobs (title, category, company, location, job_type, experience, salary, description, created_at)
values
  ($q$Reservation & Ticketing$q$, 'hr', $q$Ozone Overseas$q$, $q$Thiruvananthapuram$q$, 'full-time', 'Fresher', $q$4.2 LPA$q$, $q$We are seeking a detail-oriented Reservation and Ticketing Executive to manage, book, and confirm travel arrangements for clients. The ideal candidate will efficiently handle flight reservations, hotel bookings, and cancellations, while offering exceptional customer service to ensure a seamless travel experience.
Key Responsibilities
•	Booking Management: Process international and domestic flight bookings, including PNR creation, ticketing, and re-issuance using GDS systems like Amadeus or Galileo.
•	Customer Service: Handle inbound calls, emails, and, if applicable, WhatsApp messages regarding travel queries, availability, and bookings.
•	Itinerary Planning: Assist clients in planning itineraries, including accommodation, transport, and tours.
•	Amendments & Cancellations: Manage booking modifications, cancellations, and provide solutions for travel issues or flight disruptions.
•	Payment Processing: Securely accept payments and process deposits, ensuring accuracy in financial transactions.
•	Documentation: Maintain accurate client records, booking logs, and payment summaries.
Required Skills & Qualifications
•	Proven experience as a Reservation Agent, Ticketing Executive, or in a similar travel industry role.
•	Proficiency in GDS systems (Amadeus, Galileo, Sabre) is required.
•	Excellent communication skills (written and verbal).
•	Strong attention to detail to ensure accuracy in bookings.

Openings: 2.$q$, now() - interval '0 minutes'),
  ($q$Sales Executive (Ireland based firm)$q$, 'sales', $q$Sales Pitcher$q$, $q$Kochi$q$, 'full-time', 'Fresher', $q$Fresher 3 LPA / Experienced 4.2 LPA$q$, $q$Make outbound B2B calls to decision-makers in target industries (Irish market).
Build rapport and engage with potential clients to understand their business needs.
Present and pitch company solutions, emphasizing business value and ROI.
Collect accurate client details and maintain updated records in the CRM.
Overcome objections using consultative sales techniques.
Book qualified meetings/appointments for the senior sales team or account managers.
Achieve weekly/monthly targets for calls, leads, and appointments.
Collaborate with internal teams to provide feedback and improve sales strategies.

• Requirements:

Prior experience in B2B telesales/lead generation/appointment booking (preferred in
international markets).
Excellent communication and interpersonal skills, with a professional telephone manner.
Strong business acumen and ability to engage with C-level executives and decision-makers.
Target-driven and self-motivated with a results-oriented mindset.
Proficiency in CRM systems and MS Office tools.
Proactive approach and good objection handling.
Willingness to work flexible shift

• Skills:

B2B Sales & Lead Generation
Appointment Booking & Qualification
Objection Handling & Negotiation
CRM Data Management
Strong Business Communication

• What We Offer:

Competitive base salary plus performance incentives (Uncapped commission).
Exposure to international B2B markets.
Training in sales techniques, objection handling, and consultative selling.
Career growth opportunities within the sales organization.

Openings: 5.$q$, now() - interval '1 minutes'),
  ($q$HR Executive cum administration$q$, 'hr', $q$Boscolyn$q$, $q$Kochi$q$, 'full-time', 'Fresher', $q$3.6 LPA$q$, $q$JD
In hiring tutors and staff, running payroll accurately and on time, and keeping day-to-day administration organised. You will be one of the first members of our core team and will help set up HR processes from the ground up. Key Responsibilities *Recruitment & Onboarding * - Manage end-to-end hiring for tutors (Class 1 to Plus Two) and internal staff: sourcing, screening, scheduling demo classes and interviews, and closing offers - Post openings and source candidates on LinkedIn, Naukri, Indeed, social media and through referrals - Maintain a talent pipeline and candidate database for high-volume tutor hiring - Prepare offer letters and appointment letters and handle onboarding documentation - Coordinate induction and orientation for new tutors and staff *Payroll & Compensation * - Process monthly payroll for full-time staff and session-based payouts for tutors - Track attendance, leave, class hours and deductions - Ensure timely salary disbursement and maintain payroll records - Handle statutory compliance where applicable (PF, ESI, TDS, professional tax) - Respond to salary and payout queries from employees and tutors *HR Administration * - Maintain employee and tutor records, contracts and personnel files - Draft HR policies, the employee handbook and standard documents - Manage exit formalities, experience letters and full-and-final settlements - Support performance reviews and tutor feedback tracking - Handle general office and operational administration as needed *Employee Engagement * - Act as the first point of contact for employee and tutor concerns - Plan engagement activities and recognition for the team - Help build a positive, supportive work culture Requirements - Bachelor’s degree in any discipline; MBA/PGDM in HR is a plus - 0–3 years of experience in HR, recruitment or payroll. Freshers with a degree in a relevant field (HR, Business Administration, Commerce or Psychology) are welcome to apply - Experience in high-volume or education-sector hiring is an advantage - Working knowledge of payroll processing and Indian labour compliance - Proficient in MS Excel / Google Sheets; familiarity with Tally or payroll software is an advantage - Excellent communication in English and Malayalam (Hindi is a plus)

Openings: 2.$q$, now() - interval '2 minutes'),
  ($q$Customer support voice$q$, 'tech', $q$Sutherland$q$, $q$Kochi$q$, 'full-time', 'Fresher', $q$2.28 - 3 LPA$q$, $q$Job Location: Kochi


Position: Associate - Customer Support (Voice/Non-Voice based on communication skills)

Registration Link: https://smrtr.io/zPBgy


Job Criteria:

1) Immediate joiners required.

2) Excellent verbal communication skills in English.

3) Freshers and tenured candidates with 6 months of work experience can apply.

4)Willingness to work night/rotational shifts with rotational weekly offs


Requirements:

- Strong written and verbal communication skills (mandatory)

- Willingness to work night/rotational shifts with rotational weekly offs

- One-way cab service with transport allowance provided

"Sutherland never requests payment or favors in exchange for job opportunities. Please report suspicious activity immediately to

Openings: 60+.$q$, now() - interval '3 minutes'),
  ($q$Insurance back office$q$, 'hr', $q$Sutherland$q$, $q$Kochi$q$, 'full-time', 'Fresher', $q$2.28 - 3 LPA$q$, $q$We are looking for candidates with excellent English communication skills for our Insurance Operations process.

The role involves supporting insurance-related activities, including claims support, verification, documentation and coordination with relevant stakeholders.



Key Responsibilities

- Assist with insurance claims processing and verification activities.
- Review and validate insurance-related information and documents.
- Handle queries and communicate with relevant stakeholders.
- Ensure accurate documentation and follow process guidelines.
- Maintain clear and professional communication throughout the process.



Candidate Requirements

- Excellent English communication skills (B2 level or above preferred).
- Strong verbal and written communication.
- Good fluency, vocabulary and sentence formation.
- Ability to understand information and communicate clearly.
- Good attention to detail and willingness to learn.
- Freshers with excellent communication skills are welcome.
- Previous experience in healthcare, insurance, claims support or related operations is an added advantage.



Immediate joiners preferred. Candidates must be comfortable working from office in Kochi and rotational night shifts.

Openings: 40+.$q$, now() - interval '4 minutes'),
  ($q$Management Trainee (prefer MBA candidates)$q$, 'hr', $q$Malabar group$q$, $q$Thiruvananthapuram$q$, 'full-time', 'Fresher', $q$3 LPA$q$, $q$To effectively manage the sales, operations, marketing & administration of the Showroom & understand sales, profitability and other business targets and the achievement methodology.
- Involve in counter sales to understand sales, product, customer purchase behaviour, market trends etc.
- Understand the sales data analysis process of the showroom.
- Suggest sales efficiency, quality improvements and cost optimization benchmarking leading practices.
- Maintain the stock level and its replenishment as per the sales and customer preferences.
- Interact with customers and understand their requirements, buying patterns and ensure that they are served as per the Brand Promise.
- Understand the company Standard Operating Procedures (SOPs).
- Suggest measures for cost savings through implementation of process improvement initiatives.

Openings: 3.$q$, now() - interval '5 minutes'),
  ($q$BD$q$, 'sales', $q$Ozone Overseas$q$, $q$Thiruvananthapuram$q$, 'full-time', 'Fresher', $q$1.8 - 3 LPA$q$, $q$Make and receive professional calls with prospective and existing clients.
•     Build and maintain strong relationships with clients through effective communication.
•     Support the client onboarding process by coordinating documentation, follow-ups, and account setup.
•     Assist the business development team in identifying new business opportunities.
•     Coordinate with internal recruitment teams to support international and overseas hiring requirements.
•     Communicate with candidates and overseas clients regarding recruitment processes, interview schedules, and documentation.
•     Maintain accurate records of client interactions, recruitment activities, and follow-ups in CRM or internal systems.
•     Prepare reports, presentations, and business correspondence as required.
•     Ensure timely responses to client queries and provide excellent customer service.
•     Collaborate with cross-functional teams to ensure smooth execution of business and recruitment activities.
•     Stay updated on market trends, client requirements, and international recruitment practices.

Openings: 2.$q$, now() - interval '6 minutes'),
  ($q$Accountant$q$, 'hr', $q$Ozone Overseas$q$, $q$Thiruvananthapuram$q$, 'full-time', 'Fresher', $q$3 LPA$q$, $q$Ozone Travel & Tourism – OTT Enterprises is hiring 2 Accountants for its Kazhakoottam office. We are looking for a detail-oriented and reliable professional to manage financial records, prepare reports, and ensure compliance with accounting standards. The ideal candidate has strong analytical skills, working knowledge of accounting software, and the ability to handle financial transactions accurately.
Key Responsibilities
•        Maintain accurate books of accounts and financial records.
•        Ensure compliance with applicable statutory accounting policies, accounting standards, and tax regulations.
•        Handle GST, TDS, and other statutory filings and compliance requirements, as applicable.
•        Prepare monthly, quarterly, and annual financial statements.
•        Perform bank reconciliations, ledger scrutiny, and account reconciliations.
•        Assist in statutory audits, internal audits, and tax audits.
•        Monitor accounts payable, accounts receivable, and general ledger entries.
•        Ensure timely submission of statutory returns and financial reports.
•        Coordinate with auditors, tax consultants, and other relevant authorities.
Requirements & Qualifications
•        Bachelor’s degree in Accounting, Finance, Commerce, or a related field.
•        Proven experience as an Accountant (preferred).
•        Knowledge of accounting software such as Tally, QuickBooks, Zoho Books, or similar.
•        Strong knowledge of GST, income tax, and financial regulations in India.
•        Good analytical and problem-solving skills.

Openings: 2.$q$, now() - interval '7 minutes'),
  ($q$Sales executive (showroom & field)$q$, 'sales', $q$Popular Hyundai$q$, $q$Kochi, Thiruvananthapuram, Kozhikode$q$, 'full-time', 'Fresher', $q$1.44 - 2.4 LPA (performance based)$q$, $q$Job Overview:
The Sales Consultant is responsible for managing the end-to-end sales process by engaging
customers, understanding their requirements, and recommending suitable vehicles. The role
focuses on achieving sales targets, delivering an excellent customer experience, and building
long-term customer relationships to drive repeat and referral business.
Key Responsibilities:
1. Customer Engagement
* Greet customers in a friendly and professional manner
* Understand customer needs, preferences, and budget to recommend suitable vehicles
* Build and maintain strong relationships to encourage repeat business and referrals
2. Product Knowledge
* Maintain up-to-date knowledge of vehicles, including features, specifications, pricing,
and promotions
* Explain and promote vehicle accessories such as add-ons, Extended Warranty, SOT,
upgrades, and customization options
* Provide clear demonstrations of both vehicles
* Stay informed about competitor offerings and market trends
3. Sales Process Management
* Assist customers in selecting the right vehicle based on their requirements and budget

 Conduct test drives and explain features and benefits
* Actively promote accessories and value-added products to enhance customer
experience and increase sales value
* Negotiate pricing, trade-in values, and financing options within company guidelines
* Prepare and complete all necessary sales documentation
* Coordinate with the finance and insurance team for smooth transaction processing
4. Finance & Upselling
* Educate customers on available finance options, loan schemes, and insurance
products
* Encourage customers to opt for Inhouse finance and additional products
* Maximize revenue through accessories and finance penetration
5. Customer Service & After-Sales Support
* Follow up with customers post-delivery to ensure satisfaction
* Provide information on after-sales services, maintenance, and warranties
* Handle customer concerns and resolve issues professionally

Openings: 70+.$q$, now() - interval '8 minutes'),
  ($q$HR -Talent Acquisition$q$, 'hr', $q$Popular Hyundai$q$, $q$Kochi$q$, 'full-time', 'Fresher', $q$1.8 - 2.4 LPA (performance based)$q$, $q$Openings: 3.$q$, now() - interval '9 minutes'),
  ($q$BDO$q$, 'sales', $q$ESAF$q$, $q$Thiruvananthapuram$q$, 'full-time', 'Fresher', $q$2.4 LPA$q$, $q$Job Description:

Responsible for increasing the Branch's Sales volume, exceptional customer services, acquisition of new customers and business development.

Openings: 15.$q$, now() - interval '10 minutes'),
  ($q$Sales Executive$q$, 'sales', $q$Nippon Toyota$q$, $q$Thiruvananthapuram & Kochi$q$, 'full-time', 'Fresher', $q$1.8 - 2.4 LPA + incentives$q$, $q$Job Summary

The Automotive Sales Officer is responsible for promoting and selling automotive products, spare parts, accessories or vehicles, developing new customers, maintaining customer relationships and achieving sales targets.

Roles and Responsibilities

Identify and approach potential customers and dealers.
Promote and sell automotive products, spare parts and accessories.
Generate new business opportunities and sales leads.
Visit garages, workshops, automobile dealers and retailers.
Maintain good relationships with existing customers.
Explain product features, specifications, quality and pricing.
Follow up on customer enquiries and convert them into sales.
Achieve monthly and yearly sales targets.

Openings: 25.$q$, now() - interval '11 minutes'),
  ($q$AFM$q$, 'hr', $q$Malabar group$q$, $q$Thiruvananthapuram$q$, 'full-time', 'Fresher', $q$2.16 - 2.4 LPA$q$, $q$Openings: 2.$q$, now() - interval '12 minutes'),
  ($q$Operations Executive (Female candidates)$q$, 'hr', $q$Teknika$q$, $q$Thiruvananthapuram$q$, 'full-time', 'Fresher', $q$1.8 - 2.4 LPA$q$, $q$Hiring Operations Executive – Day Shift
Preferring Female Candidates

We are looking for a proactive and detail-oriented Operations Executive to join our team in Thiruvananthapuram.

Experience: 0–1year (Freshers can apply)
Location: Thiruvananthapuram
Shift: Day Shift
Joining: Immediate joiners only preferred

Key Responsibilities
•Coordinate day-to-day operational activities during the day shift.
•Monitor workflows and ensure timely completion of assigned tasks.
•Maintain accurate records and operational reports.
•Communicate effectively with internal teams and stakeholders.
•Identify and escalate operational issues when required.
•Support process improvement initiatives and ensure adherence to company policies.

Requirements
•Any graduate can apply. 
•Training will be provided.
•Good communication and coordination skills.
•Basic knowledge of MS Excel/ Google Workspace.
•Willingness to work in Day shifts.
•Ability to work independently and in a team environment.

How to Apply
Send your resume to hr@teknikasolutions.org along with the following details;
• Fresher / Experienced:
• Immediate Joiner (Yes/No):
• Current Location:
• If located outside Trivandrum, are you willing to relocate? (Yes/No):
• Current Salary (if applicable):
• Expected Salary:
• Notice Period (if applicable):

Subject line: Application for Operations Executive – Day Shift

Openings: 2.$q$, now() - interval '13 minutes'),
  ($q$BD$q$, 'sales', $q$High accord advisory$q$, $q$Kozhikode$q$, 'full-time', 'Fresher', $q$2.4 LPA$q$, $q$Openings: 1.$q$, now() - interval '14 minutes'),
  ($q$BD$q$, 'sales', $q$High accord advisory$q$, $q$Chennai$q$, 'full-time', 'Fresher', $q$2.4 LPA$q$, $q$Openings: 2.$q$, now() - interval '15 minutes'),
  ($q$BD$q$, 'sales', $q$Wayvida$q$, $q$Thiruvananthapuram$q$, 'full-time', 'Fresher', $q$1.8 - 2.4 LPA$q$, $q$We are looking for a dynamic and enthusiastic Business Development Associate to join our growing team at Wayvida Technologies.

The ideal candidate will be responsible for generating leads, engaging with prospective customers, maintaining client relationships, and supporting business growth initiatives.

Fresh MBA graduates specializing in Marketing, as well as candidates with relevant Inside Sales or Business Development experience, are encouraged to apply.

Key Responsibilities
- Identify and generate potential business leads through various channels.
- Connect with prospective customers through calls, emails, and other communication platforms.
- Understand customer requirements and present suitable products or services.
- Follow up with potential clients and nurture leads throughout the sales process.
- Maintain strong customer relationships and update lead information in the CRM.
- Achieve assigned sales targets and contribute to business growth.
Qualifications & Requirements
- MBA (Marketing) freshers or candidates with relevant Inside Sales experience are welcome to apply.
- Excellent verbal and written communication skills in English and Hindi.
- Strong interest in Inside Sales, Lead Generation, Business Development, and Customer Engagement.
- Basic understanding of sales processes, CRM, and lead nurturing.
- Ability to identify potential clients, initiate conversations, and convert leads into business opportunities.
- Strong interpersonal, negotiation, and relationship-building skills.
- Self-motivated, target-oriented, and eager to learn in a fast-paced environment.
- Proficiency in MS Office; familiarity with CRM tools is an added advantage.
How to Apply

Interested candidates can share their updated resumes through:
- Email: Athira.at@wayvida.com or Contact: 7594833885
We look forward to welcoming enthusiastic candidates to the Wayvida Technologies team!

Openings: 3.$q$, now() - interval '16 minutes'),
  ($q$Sales$q$, 'sales', $q$Catalyst education$q$, $q$Thrissur, Palakkad$q$, 'full-time', 'Fresher', $q$1.8 - 2.4 LPA$q$, $q$Company:** Catalyst Education  
**Location:** Thrissur, Kerala  
**Job Type:** Full-time | On-site  
**Salary:** ₹15,000 – ₹25,000 per month  
**Experience:** 0–2 years (Freshers can also apply)


### Job Description


Catalyst Education is looking for enthusiastic and target-oriented Business Development Executives to join our growing team. The ideal candidate should have excellent communication and interpersonal skills, along with a passion for connecting with people and driving business growth.


### Key Responsibilities
- Identify and generate new business opportunities and potential leads.
- Connect with prospective students and clients through calls and other communication channels.
- Understand customer requirements and explain the company's services effectively.
- Follow up with potential customers and convert leads into successful business opportunities.
- Build and maintain strong relationships with clients.
- Achieve monthly sales and business development targets.
- Maintain accurate records of customer interactions and follow-ups.


### Requirements
- Good verbal and written communication skills.
- Strong interpersonal and convincing skills.
- Ability to handle customer queries professionally.
- Positive attitude and willingness to learn.
- Ability to work independently and as part of a team.
- Target-oriented mindset.
- Freshers and candidates with 0–2 years of experience are welcome.


### What We Offer
- Attractive salary package.
- Professional learning and development opportunities.
- Supportive and friendly working environment.
- Career growth opportunities.


**Job Location:** Kochi, Kerala

Openings: 30.$q$, now() - interval '17 minutes'),
  ($q$Marketing Executive$q$, 'sales', $q$Pixel Media$q$, $q$Kochi$q$, 'full-time', 'Fresher', $q$1.8 - 2.4 LPA + incentives$q$, $q$PXL Media is a leading audio-visual technology and event production company, providing professional AV solutions for major events across India, including live concerts, award nights, festivals, corporate events and regional programmes.


We are looking for an enthusiastic and result-oriented Marketing Executive to join our team and support business growth through client acquisition, relationship management and marketing activities.


Key Responsibilities


Identify and generate new business leads through various channels.
Reach out to potential clients, event organisers, corporate companies and agencies.
Build and maintain strong relationships with existing and prospective clients.
Arrange client meetings and present the company's services and solutions.
Promote PXL Media's services through social media, digital marketing and other promotional activities.
Understand client requirements and coordinate with the internal operations team to prepare quotations and proposals.


Follow up with clients, negotiate business opportunities and support deal closures.
Maintain a database of leads, client interactions and sales activities.
Research market trends, competitor activities and new business opportunities.
Achieve assigned marketing and business development targets.


Required Skills & Qualifications
Bachelor's degree in Marketing, Business Administration or a related field.
Good communication and interpersonal skills.
Strong presentation and negotiation abilities.
Basic knowledge of digital marketing and social media platforms.
Ability to identify business opportunities and generate leads.
Good follow-up and client relationship management skills.
Basic knowledge of MS Office, Excel and Google Workspace.
Willingness to travel for client meetings and business development activities.
Fluency in English and Malayalam; Hindi is an added advantage.


Preferred Candidate Profile
Self-motivated, confident and target-oriented.
Interested in marketing, sales and the event industry.
Able to work independently and as part of a team.
Positive attitude with a willingness to learn and grow.


Compensation & Benefits
Competitive fixed monthly salary.
Performance-based incentives and commissions.
Travel allowance for approved official visits.
Career growth opportunities.
Opportunity to work with a growing professional event production company.

Openings: 1.$q$, now() - interval '18 minutes'),
  ($q$Sales Executive$q$, 'sales', $q$Signet ID Automation Systems$q$, $q$Kochi$q$, 'full-time', 'Fresher', $q$2.4 LPA$q$, $q$Openings: 2.$q$, now() - interval '19 minutes'),
  ($q$Accounts$q$, 'hr', $q$Malabar group$q$, $q$Thiruvananthapuram$q$, 'full-time', 'Fresher', $q$2.16 LPA$q$, $q$Openings: 1.$q$, now() - interval '20 minutes'),
  ($q$Product specialist$q$, 'tech', $q$Helixo$q$, $q$Kochi$q$, 'full-time', 'Fresher', $q$1.44 - 2.16 LPA$q$, $q$Job Description
Key Responsibilities

Act as the first point of contact for customer queries and product-related issues
Assist in onboarding new users and educating them about product features.
Gather customer feedback and communicate insights to the product team.
Collaborate with cross-functional teams (support, sales, marketing, and engineering) to resolve issues and enhance product experience.
Prepare product documentation, FAQs, and knowledge base articles.
Conduct basic product testing and report bugs or usability issues.
Stay updated on new product features and industry trends.

What we offer
Competitive salary aligned with experience and market
Remote team with flexible working hours
Paid leave and retirement savings benefits
Profit share and bonuses
Opportunities for leadership and professional development
High-impact work with innovative global clients
A values-led team that works with purpose and ambition.

Openings: 5.$q$, now() - interval '21 minutes'),
  ($q$BD$q$, 'sales', $q$Aegous Healthcare Pvt Ltd$q$, $q$Kochi$q$, 'full-time', 'Fresher', $q$2.16 LPA$q$, $q$Key Responsibilities
•	Sales & Promotion: Promote medical equipment and healthcare solutions within the assigned territory under the guidance of senior sales professionals.
•	Customer Acquisition: Identify potential business opportunities with hospitals, diagnostic centres and healthcare institutions.
•	Relationship Management: Develop and maintain professional relationships with doctors, hospital administrators, biomedical engineers and procurement teams.
•	Sales Support: Assist in preparing proposals, quotations and other sales-related documentation.
•	Product Knowledge: Participate in product training programmes and develop a thorough understanding of the company's product portfolio.
•	Market Visits: Conduct regular field visits to generate leads, identify customer requirements and promote company products.
•	Customer Follow-up: Follow up on enquiries, quotations and potential business opportunities.
•	Coordination: Coordinate with sales, service and application teams to ensure customer satisfaction.
•	Reporting: Maintain daily and weekly sales activity reports and regularly update the CRM system.
•	Market Intelligence: Collect information on market trends, customer requirements and competitor activities.
•	Collections Support: Assist in payment follow-ups in accordance with company policies.

Openings: 5.$q$, now() - interval '22 minutes'),
  ($q$Sales$q$, 'sales', $q$Hilite Business Park$q$, $q$Kochi$q$, 'full-time', 'Fresher', $q$1.8 - 2.16 LPA$q$, $q$Openings: 5.$q$, now() - interval '23 minutes'),
  ($q$BD$q$, 'sales', $q$TeknogenX$q$, $q$Kochi$q$, 'full-time', 'Fresher', $q$1.56 - 2.04 LPA$q$, $q$Openings: 3.$q$, now() - interval '24 minutes'),
  ($q$Sales executive$q$, 'sales', $q$My G$q$, $q$Kochi$q$, 'full-time', 'Fresher', $q$1.92 LPA$q$, $q$The Showroom Sales Executive is responsible for assisting customers in the showroom, promoting products, and achieving sales targets while delivering excellent customer service. The role includes product demonstration, customer engagement, and maintaining showroom standards.

Key Responsibilities

Welcome and assist customers visiting the showroom in a professional manner.
Understand customer requirements and recommend suitable products.
Explain product features, benefits, and ongoing offers to customers.
Achieve individual sales targets to earn additional incentives.
Maintain proper product display and ensure showroom cleanliness and organization.
Stay updated on product knowledge, brand promotions, and offers.
Assist customers during billing and ensure smooth sales transactions.
Build strong customer relationships to encourage repeat business.
Follow company policies and showroom operational procedures.
Support stock checking and coordination with the inventory team when required.

Openings: 12.$q$, now() - interval '25 minutes'),
  ($q$BD$q$, 'sales', $q$Xylem learning$q$, $q$Kozhikode$q$, 'full-time', 'Fresher', $q$1.92 LPA + incentives$q$, $q$Key Responsibilities:
Lead Management & Student Engagement
·       Connect with prospective students through calls, WhatsApp, emails, and follow-ups generated via marketing campaigns.
·       Understand student requirements and recommend suitable academic programs.
·       Maintain a high level of responsiveness and professionalism in all student interactions.
Academic counselling
·       Confidently pitch academic programs, highlighting features, benefits, and career outcomes.
·       Handle objections related to fees, eligibility, course structure, and value proposition.
·       Convert inquiries into confirmed enrollments by meeting daily, weekly, and monthly targets.
Follow-ups & Closures
·       Ensure consistent and timely follow-ups with interest leads until successful closure.
·       Guide students through admission, documentation, and payment process.
CRM & Data Management
·       Update and manage lead details, follow-up notes, and conversion status using Lead Squared and CRM systems.
·       Maintain accurate records to ensure data integrity and smooth handovers across teams.
·       Track lead progress and performance metrics through CRM dashboards and reports.
Team Coordination
·       Collaborate closely with admissions, operations, and academic teams to ensure seamless post-enrollment onboarding.
The Showroom Sales Executive is responsible for assisting customers in the showroom, promoting products, and achieving sales targets while delivering excellent customer service. The role includes product demonstration, customer engagement, and maintaining showroom standards.

Openings: 35.$q$, now() - interval '26 minutes'),
  ($q$Sales Executive (Male candidates)$q$, 'sales', $q$Malabar group$q$, $q$Thiruvananthapuram$q$, 'full-time', 'Fresher', $q$1.56 - 1.8 LPA$q$, $q$Understand sales techniques by observing sales staff, acquire product knowledge and supportin completing the sales transaction.
 Greet and receive customers in a welcoming manner and engage with them to
understand their requirements.
 Learn & understand the sales procedures and acquire product knowledge.
 Be punctual in the work, strictly follow the code of conduct of the company and get
familiar with personnel duties.
 Observe sales representatives and emulate their sales management processes to meet
set targets.
Help superiors in sales and follow their instructions.
To proactively identify and assist the Sales executives and other managers to obtain
real and sustained, continuous improvement, throughout the business and execute
same in a timely manner.
 Demonstrates models and Introduce various product offering to the customers and
facilitate customer buying decision.
 Assist the customer when there is a sales return or repair work.
 Prepare the estimate of the products selected and complete the sales transaction.
Achieve category wise sales target for the allocated section.

Openings: 4.$q$, now() - interval '27 minutes'),
  ($q$Marketing Executive$q$, 'sales', $q$Phoenix Volkswagen$q$, $q$Malappuram$q$, 'full-time', 'Fresher', $q$1.8 LPA$q$, $q$Openings: 2.$q$, now() - interval '28 minutes'),
  ($q$L1 Support$q$, 'tech', $q$Kfone$q$, $q$Thiruvananthapuram$q$, 'full-time', 'Fresher', $q$1.8 LPA$q$, $q$Job description: We are looking for ideal candidates to join as L1 Support Engineers to our team in Thiruvananthapuram. They will be responsible for providing first-level technical support to customers via phone, remote tools like Any Desk, and other communication channels. This role includes handling customer queries, resolving network issues, and supporting call centre operations.
Roles and Roles and responsibilities: 
Key Responsibilities
Provide call centre-based technical support, managing inbound and outbound support calls efficiently and professionally.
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
Ensure timely invocation of escalation procedures within defined SLAs when necessary.

Eligibility criteria: 
Any graduate ,with no back paper. Freshers can also apply for this post.
Skills Required:
Ability to provide technical support, preferably in a call center or help desk environment.
Strong verbal and written communication skills.
Basic understanding of networking concepts and troubleshooting (e.g., LAN/WAN, routers, switches).
Familiarity with remote desktop support tools (e.g., AnyDesk, TeamViewer).
Ability to multitask and prioritize in a fast-paced environment.
Willingness to work in rotational shifts.

Openings: 30.$q$, now() - interval '29 minutes'),
  ($q$BD & Sales$q$, 'sales', $q$Rich Innovations$q$, $q$Thiruvananthapuram$q$, 'full-time', 'Fresher', $q$1.8 LPA + incentives$q$, $q$Good communication and interpersonal skills.
Strong sales and business development abilities.
Confident in communicating with business owners and decision-makers.
Good negotiation, presentation, and client-handling skills.
Strong lead-generation and follow-up skills.
Target-oriented and self-motivated approach.
Willingness to travel for field visits and client meetings.
Basic knowledge of digital marketing is an advantage.
Candidates from Kerala are preferred.

What You Will Gain
Practical experience in business development and client acquisition.
Exposure to the digital marketing and digital solutions industry.
Direct experience in client interaction and business networking.
Opportunities to develop sales, negotiation, and presentation skills.
Performance-based incentives and earning opportunities.
Career growth opportunities based on performance.
Professional experience in sales, marketing, and business development.

Openings: 2.$q$, now() - interval '30 minutes'),
  ($q$Voice process$q$, 'hr', $q$Sofitech$q$, $q$Remote (company based in Thiruvananthapuram)$q$, 'full-time', 'Fresher', $q$1.8 LPA + incentives$q$, $q$*SOFiTECH PVT. LTD. — WE ARE HIRING*

*Job Description: Voice Process Executive - Digital Marketing*

*Job Overview:*
Join our Digital Marketing team to handle client calls, explain services and convert leads.

*Responsibilities:*
- Handle inbound/outbound calls for digital marketing enquiries
- Explain SEO, Social Media Marketing, Google Ads, Meta Ads, Content & Branding in simple language
- Follow up leads from Instagram, Facebook, Google, WhatsApp & website
- Understand client business needs and coordinate with SEO, Ads & Design teams
- Solve client queries about campaigns, reports and services
- Maintain lead details, call logs and follow-up status in CRM/sheets
- Meet daily/weekly call, follow-up and conversion targets

*Skills Required:*
- Good communication in Malayalam & English
- Interest in Digital Marketing
- Confident speaking, good listening skills
- Basic computer & social media knowledge

*Who Can Apply*

•   Freshers only can apply.

*What We Offer:*

•   Training shall be provided (selected interns)

-  Target based Stipend provided during this training period

*Probation Period:*
- Probation Period: 1 Month - Target basedStipend shall be provided during probation period
- During Probation: You will get complete training, live call practice, performance monitoring, daily feedback & mentoring
- After Probation: Performance review - If selected, you become a confirmed employee and get salary and incentives for their skills.

- Note: Selection after probation is based on attendance, communication, call quality & performance.

Openings: 5.$q$, now() - interval '31 minutes'),
  ($q$HR Executive$q$, 'hr', $q$Cokonet$q$, $q$Thiruvananthapuram$q$, 'full-time', 'Fresher', $q$1.8 LPA$q$, $q$Openings: 1.$q$, now() - interval '32 minutes'),
  ($q$Marketing Executive$q$, 'sales', $q$Cokonet$q$, $q$Thiruvananthapuram$q$, 'full-time', 'Fresher', $q$1.8 LPA$q$, $q$Openings: 1.$q$, now() - interval '33 minutes'),
  ($q$Business Development$q$, 'sales', $q$Technohub$q$, $q$Kozhikode, Thrissur, Kochi, Thiruvananthapuram$q$, 'full-time', 'Fresher', $q$1.8 LPA$q$, $q$Openings: 15.$q$, now() - interval '34 minutes'),
  ($q$Sales officer$q$, 'sales', $q$HDFC$q$, $q$Thiruvananthapuram & Kochi$q$, 'full-time', 'Fresher', $q$1.74 LPA$q$, $q$We currently have vacancies for the position of Sales Officer – Corporate Salary at HDFC Bank, Trivandrum. We are looking for both freshers and experienced candidates (Male & Female).

Job Responsibilities:

- Corporate Salary Account acquisition and identifying new corporates for salary relationships.
- Cross-selling multiple banking products, including Retail Assets (Personal/Business Loans, Home Loans, Auto Loans, Two-Wheeler Loans etc.), Deposits, Demat, Insurance, Family Accounts and Social Security Schemes.
- Achieving assigned targets across multiple products.

Eligibility Criteria:

- Mandatory 3-year degree from a recognised university.
- Two-wheeler and a valid driving licence are mandatory.
- For experienced candidates, only experience gained after graduation will be considered.
- Previous salary slips and relieving letter are mandatory for experienced candidates.

Salary Structure (Based on Experience): Experience| Annual CTC - Please find the attachment 

Additional Benefits:

- Performance-based incentives.
- Staff Medical Insurance.

Important: This is a field-based, target-oriented sales role. Candidates should be comfortable with regular field visits, corporate acquisition and handling targets across multiple banking products.

Interested candidates may contact me directly at the earliest.

Selection will be purely at the discretion of HDFC Bank Ltd.

Openings: Tvm - 4, Kochi -6.$q$, now() - interval '35 minutes'),
  ($q$Sales$q$, 'sales', $q$Incheon Kia$q$, $q$Thiruvananthapuram to Palakkad$q$, 'full-time', 'Fresher', $q$1.68 LPA + incentives$q$, $q$Job Responsibilities
Welcome customers and understand their vehicle requirements.
Explain vehicle features, specifications, pricing and offers.
Conduct vehicle demonstrations and arrange test drives.
Generate sales leads and follow up with prospective customers.
Convert enquiries into sales and achieve assigned targets.
Maintain customer relationships and ensure customer satisfaction.
Requirements
Freshers are welcome to apply.
Good communication and interpersonal skills.
Passion for automobiles and interest in sales.
Positive attitude and willingness to learn.
Four-wheeler driving licence preferred.
Benefits & Perks
Comprehensive Product Training
Attractive Performance-Based Incentives
Provident Fund (PF) Benefits
Employee State Insurance (ESI) Benefits
Group Health Insurance Coverage
Group Life Insurance Coverage
Healthy Work-Life Balance

Openings: 30.$q$, now() - interval '36 minutes'),
  ($q$Sales Executive$q$, 'sales', $q$Bharath Motors (Kamala TVS)$q$, $q$Kottayam$q$, 'full-time', 'Fresher', $q$1.44 - 1.68 LPA$q$, $q$Openings: 10.$q$, now() - interval '37 minutes'),
  ($q$HR$q$, 'hr', $q$Incheon Kia$q$, $q$Aluva$q$, 'full-time', 'Fresher', $q$1.44 - 1.8 LPA + incentives$q$, $q$Company: Incheon Motors Pvt. Ltd. (Incheon KIA)
Department: Human Resources
Experience: Fresher / 0–2 Years
Qualification: MBA / PGDM in HR
Industry: Automobile Dealership
Employment Type: Full-Time
Remuneration: As per Company Standards
Job Locations: Thrissur/ Ernakulum (2 open positions)


Job Responsibilities
Coordinate end-to-end recruitment activities, including sourcing, screening, interview scheduling and follow-up with
candidates.
Support onboarding activities, joining formalities, documentation and employee induction.
Maintain and update employee records, personal files and HR databases.
Monitor attendance, leave records and related HR inputs; coordinate payroll-related information with the concerned
team.
Coordinate employee communication, engagement activities, training programmes and HR initiatives.
Support performance management, employee feedback and grievance coordination.
Prepare and maintain HR reports, manpower data and other periodic MIS reports.
Coordinate with department heads and showroom teams on manpower requirements and HR-related matters.
Ensure proper documentation and timely implementation of HR policies and procedures.
Requirements
MBA / PGDM in Human Resources, MSW, BBA or any relevant degree.
Freshers may apply; 0–2 years of HR experience is preferred.
Basic understanding of recruitment, HR operations and employee documentation.
Good communication, interpersonal and coordination skills.
Basic knowledge of MS Office, especially Excel and Word.
Good organisational skills, attention to detail and ability to manage multiple tasks.
Ability to maintain confidentiality and handle employee information responsibly.
Willingness to travel to dealership locations when required.
Positive attitude, initiative and willingness to learn.
Benefits & Perks
Comprehensive Job Training
Career Growth and Development Opportunities
Provident Fund (PF) Benefits
Employee State Insurance (ESI) Benefits
Group Health Insurance Coverage
Group Life Insurance Coverage
Healthy Work-Life Balance

Openings: 1.$q$, now() - interval '38 minutes'),
  ($q$HR & Admin trainee$q$, 'hr', $q$Bagmo Pvt Ltd$q$, $q$Kochi$q$, 'full-time', 'Fresher', $q$1.44 LPA$q$, $q$We are looking for enthusiastic and motivated MBA freshers to join our team as HR & Admin Trainees. This role offers hands-on experience in human resources, administrative operations, and business support functions. The ideal candidate should have robust problem-solving abilities and good mathematical/analytical skills. Key Responsibilities HR Functions Assist in recruitment processes (sourcing, screening, scheduling interviews) Maintain employee records and HR databases Support onboarding and induction activities Help in attendance, leave management, and payroll coordination Assist in employee engagement activities Administrative Functions Support daily office operations and coordination Manage documentation and internal communications Assist in vendor coordination and office logistics Monitor office supplies and inventory Required Skills & Competencies: Strong problem-solving and analytical skills Good mathematical aptitude Excellent communication and interpersonal skills Basic knowledge of HR processes Proficiency in MS Excel and office tools Ability to multitask and work in a fast-paced workplace Preferred Profile MBA freshers (HR / Operations / General Management) Candidates with internship experience in HR/Admin will have an added advantage What We Offer Hands-on industry experience Learning and development prospects Career growth in HR and operations

Openings: 1.$q$, now() - interval '39 minutes'),
  ($q$HR Executive$q$, 'hr', $q$High accord advisory$q$, $q$Nagercoil$q$, 'full-time', 'Fresher', $q$1.44 LPA$q$, $q$Openings: 1.$q$, now() - interval '40 minutes'),
  ($q$HR Trainee$q$, 'hr', $q$SMO Connect Clinical Research Services$q$, $q$Kochi$q$, 'full-time', 'Fresher', $q$1.44 LPA$q$, $q$Openings: 2.$q$, now() - interval '41 minutes'),
  ($q$Sales Executive (field)$q$, 'sales', $q$Future Green Solutions$q$, $q$Thiruvananthapuram$q$, 'full-time', 'Fresher', $q$1.2 LPA$q$, $q$JD

Identify and generate new sales leads through field visits, referrals, and digital platforms
Meet residential and commercial clients to explain solar solutions and benefits
Conduct site visits and coordinate with the technical team for feasibility
Prepare and present proposals, quotations, and cost-benefit analysis
Follow up with leads and convert them into customers
Achieve monthly and quarterly sales targets
Maintain customer relationships and ensure high levels of satisfaction

Openings: 3.$q$, now() - interval '42 minutes'),
  ($q$Sales Executive$q$, 'sales', $q$Liveas Technologies$q$, $q$Kollam$q$, 'full-time', 'Fresher', $q$$q$, $q$Openings: 6.$q$, now() - interval '43 minutes');

commit;

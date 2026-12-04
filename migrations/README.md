# Admin workflow update

## Candidate and employer accounts are separate (2026-12-04)

Run `20261204_separate_employer_accounts.sql` **after** the employer migrations (`20261124_employer_portal.sql` to `20261202_company_logos.sql`) and **before** publishing the updated `employer.html` and `supabase-config.js`; the employer page asks the database for the account's kind (`my_account_kind()`), and an older database answers "Could not load your account". Every account is now exactly one kind, kept in `public.account_kinds`, which browsers can read (their own) but never write: **employer** for accounts created on `/employer` (the page sends `account_type: 'employer'` at signup), **candidate** for everyone else (WhatsApp signups, Google, staff invitations). A candidate account is refused by every `employer_*` function (`employer_user()`), cannot own a company (trigger on `employer_companies`) or upload company documents or logos. An employer account cannot create or edit a candidate profile, apply for a job (triggers on `candidate_profiles` and `job_applications`, so `apply_to_job()` is covered too) or upload a resume. In the browser, `employer.html` loads `supabase-config.js` with `data-auth-scope="employer"` and keeps its sign-in under its own name (`kz-employer-auth-token`), so a candidate signed in on the main site is not signed in on the portal and the other way round; a candidate account that signs in on the portal is signed out there with a message, and an employer account found on a candidate page is signed out there with a notice. Existing accounts: company owners, and email-only signups since the portal opened that have no phone, name, candidate profile or application and are not staff, become employers; everyone else is a candidate (an account with both a company and a candidate profile becomes an employer and keeps the profile only as a record). One email address is one account, so someone who is both needs two emails. To change an account's kind by hand: `update public.account_kinds set kind = 'employer' where user_id = (select id from auth.users where email = '...');`. Re-running `20261124_employer_portal.sql`, `20261202_company_logos.sql`, `20261029_restore_auth_storage_rules.sql` or `20261010_security_hardening.sql` afterwards brings back their older functions and policies; run this file again after them (the table triggers stay either way). Regression test: `node --test tests/account-separation.test.cjs`. This migration has not been applied to production.

## Company logos on listings (2026-12-02)

Run `20261202_company_logos.sql` **after** `20261124_employer_portal.sql` and **before** publishing the updated pages: `jobs.html`, `internships.html` and `job-portal.html` now ask for the new `hr_jobs.company_logo` column, and an older database refuses that request, so the listings would not load. Staff add a logo to any listing from the job form in `admin.html` (it is uploaded into `staff/` of the new public bucket `company-logos`; a company name that already has a logo on another listing picks it up automatically). A company adds its logo under **Company details** in `employer.html`, or while registering; `employer_set_logo()` puts it on the company (`employer_companies.logo_path`) and on every one of its listings at once, new listings get it from a trigger, and the previous file is deleted. Every logo is trimmed and fitted into a 256 x 256 WebP in the browser before upload (`js/company-logo.js`), and pages show it with `companyLogoUrl()` from `supabase-config.js`. A listing stores only a path inside the bucket (checked by `hr_jobs_company_logo_check`), never a web address. Only registered companies (into their own folder, at most 10 files) and staff can upload. Staff can take a company's logo down from **Hiring Companies** in `admin.html` (`admin_employer_remove_logo()`), and every change is written to `employer_events`. The job page's JobPosting data now includes the logo (`hiringOrganization.logo`). Regression test: `node --test tests/company-logos.test.cjs`. This migration has not been applied to production.

## Employer hiring steps notify candidates (2026-12-01)

Run `20261201_employer_status_notifications.sql` **after** `20261130_employer_pause_listings.sql` and the notification migrations (`20261015_notifications.sql`, `20261103_notification_details.sql`), and **before** publishing the updated `employer.html` (the page now sends `p_notify`). When a company moves an applicant to **Shortlisted** or **Selected**, the candidate gets the same "Application update" email and WhatsApp message a staff status change sends (event `hr_status`, approved template `application_status_update_v2`; no new template is needed). **Rejected** sends the "Not Selected" update only when the company ticks "Let them know" in the confirmation that Reject now opens. **New**, **Contacted** and **Interview** send nothing (2026-12-01: Interview no longer sends; re-run this file to apply). Moving someone back a step and forward again does not repeat an update they already have (`job_applications.employer_notified_status`). Only candidates who turned on email or WhatsApp are messaged, and `employer_events` records `candidate_told` for each change. Older pages that call the function without the flag keep working (it defaults to not notifying a rejection). Running `20261129_employer_applicant_stages.sql` again afterwards brings back its two-argument function; run this file again after it. Regression test: `node --test tests/employer-applicants.test.cjs`. This migration has not been applied to production.

## Employer listings can be paused (2026-11-30)

Run `20261130_employer_pause_listings.sql` **after** `20261129_employer_applicant_stages.sql` and **before** publishing the updated `employer.html`. Each listing on the employer page has a three-dot menu with **Pause listing** (or **Resume listing**) and **Close listing**. A paused listing is hidden the same way as a suspended company's listings (`hr_jobs.held`): the jobs pages, `job_details()` and new applications skip it, while candidates who already applied can still open it. The new `hr_jobs.paused` column keeps the company's own choice, so suspending and approving the company again does not resume it. Closing a listing ends its pause, closed listings cannot be paused, paused listings still count towards the 50 open listings, and every pause, resume and close is written to `employer_events`. Job digests (`queue_job_digests`, from the notifications migrations) still check only the last date, so a listing paused right after it was posted can appear in a digest; this is the same for a suspended company's listings. Regression test: `node --test tests/employer-applicants.test.cjs`. This migration has not been applied to production.

## Employer applicant stages: Contacted, Interview and Selected (2026-11-29)

Run `20261129_employer_applicant_stages.sql` **before** publishing the updated `employer.html`; the page asks for the new filters, and an older database answers "Invalid status filter". It contains everything from `20261128_employer_applicant_scoring.sql` (and so from 20261126 and 20261127), so running only this file is enough. An applicant's status can now be New, Shortlisted, Contacted, Interview, Selected or Rejected: the Applicants list has a filter and a count for each, every card offers the next step, Reject and a button to go back a step, the applicant's profile page can set any status, and every change is still written to `employer_events`. Each applicant row now also says when its status last changed (`status_at`). A listing's "shortlisted" count now includes the people the company has contacted, is interviewing or selected. The statuses are only for the company's own workflow; candidates are not told. Regression test: `node --test tests/employer-applicants.test.cjs`. This migration has not been applied to production.

## Employer applicant scoring (2026-11-28)

Run `20261128_employer_applicant_scoring.sql` **before** publishing the updated `employer.html`. It contains everything from `20261126_employer_applicant_profile.sql` and `20261127_employer_applicant_contact.sql`, so running only this file is enough. It adds each applicant's professional scoring snapshot (`matching_evidence`: career interest and field, chosen skills, qualification, specialisation, semester, completion year, relevant months) and the rule snapshot, so the employer page computes the same "Keyword match" score and Matched / Needs information / Not matched verdict as the HR console (`js/automatic-applicants.mjs`, threshold 60/100). The score is computed in the company's browser; no AI model is downloaded. Regression tests: `node --test tests/employer-applicants.test.cjs tests/employer-scoring.test.cjs`. This migration has not been applied to production.

## Employer sees contact details and resumes (2026-11-27)

Run `20261127_employer_applicant_contact.sql` after `20261126_employer_applicant_profile.sql` and **before** publishing the updated `employer.html`. It replaces the earlier rule that released contact details and resumes only after shortlisting: an approved company now sees email, WhatsApp number, portfolio link and resume for everyone who applied to its own listings. Still enforced: own listings only, approved companies only, at most 100 rows per request, one-minute resume links that storage issues only for applicants to the company's own jobs, and an audit log of shortlists and rejections. The apply form and `privacy.html` say so. Regression test: `node --test tests/employer-applicants.test.cjs`. This migration has not been applied to production.

## Employer applicant profile (2026-11-26)

Run `20261126_employer_applicant_profile.sql` after `20261125_employer_applicants.sql` and **before** publishing the updated `employer.html`. It adds a `profile` object to each applicant (career stage, qualification, specialisation, semester, recent role, industry, preferred roles, career interest and the skills the candidate chose) for the "View profile" panel. Contact details and the resume are still released only after shortlisting; the candidate's private "challenges" answers, career priorities and offer preference are never included. Regression test: `node --test tests/employer-applicants.test.cjs`. This migration has not been applied to production.

## Employer applicant view (2026-11-25)

Run `20261125_employer_applicants.sql` after `20261124_employer_portal.sql` and **before** publishing the updated `employer.html`. Approved companies can then open an **Applicants** list for their own listings, sort and filter by the fit score, and shortlist or reject people. Companies can also turn on the same screening rules our staff use (skills, qualifications, experience, weights) when posting, so each applicant gets a score.

Privacy rules, enforced in the database: a company sees only applicants to its own listings and only while approved. Before shortlisting it sees a summary (education, college, experience, skills, its own screening answers, score and reasons). Email, WhatsApp number, portfolio link and the resume are released only for shortlisted applicants, and resumes open through one-minute links that storage issues only for those files. At most 100 rows per request; every shortlist or rejection is written to `employer_events`. The apply form and `privacy.html` tell candidates this. Regression test: `node --test tests/employer-applicants.test.cjs`. This migration has not been applied to production.

## Employer portal (2026-11-24)

Run `20261124_employer_portal.sql` in the Supabase SQL Editor (re-runnable) **before** publishing `employer.html` and the updated `admin.html`, and after `20261103_listing_expiry.sql` (it uses `hr_job_open()`). Companies register at `/employer`, staff approve them in the HR console's **Hiring Companies** tab, and only then do their jobs appear on the site.

How it is locked down:
- Companies, their audit trail and their listings are written only through security-definer functions. Browsers have no INSERT/UPDATE/DELETE on `employer_companies` or `employer_events`, and the existing `hr_jobs` policies still allow only staff to write directly.
- A company can post only while its status is `approved`. Suspending or rejecting it sets `hr_jobs.held` on every listing, which hides them from visitors, `job_details()` and the apply trigger. Approving again restores them.
- The contact email is taken from the verified sign-in, never from the form. Text from companies is trimmed, stripped of `<` `>` and control characters, and length-limited. A listing cannot carry an outside apply link, matching rules, or another company's name.
- Limits: one company per account, 10 new listings a day, 50 open listings, 3 screening questions, a last date within 120 days, 5 uploads per account.
- Registration documents go to the private `company-docs` bucket (PDF/JPG/PNG, 5 MB), readable by the owner and staff only. Staff open them through one-minute signed links.
- Candidates still apply through `apply_to_job()`: their details land in `job_applications` and resumes in the private `resumes` bucket. Companies only see an applicant count, never who applied.

Do these in the Supabase dashboard too:
1. Authentication > Providers > Email: keep **Confirm email** ON (the portal also refuses accounts whose email is unverified). Use a minimum password length of 10 or more.
2. Authentication > URL configuration: add `https://www.kompetenzen.in/employer` (and the kompetenzentech.com and pages.dev equivalents) to the redirect URLs, so confirmation and reset links come back to the portal.
3. Authentication > Attack protection: turn on CAPTCHA (Cloudflare Turnstile) and keep the default rate limits.

Regression test: `node --test tests/employer-portal.test.cjs`. This migration has not been applied to production.

## Security hardening (2026-11-16)

Run `20261116_resume_upload_signed_in_only.sql` and `20261116_security_hardening.sql` in the Supabase SQL Editor (either order, both re-runnable), and deploy the Resume Builder backend from the same day. The first lets only signed-in users upload an application resume. The second makes every Resume Builder resume readable by its owner only (the unused "public resume" policy let anyone list resumes marked public), limits how much one account can store (100 resumes, 50 versions per resume, 20 import records, size limits per row), and accepts a candidate resume link only when it points at `applications/` or the candidate's own folder. Regression test: `node --test tests/security-hardening.test.cjs`. These migrations have not been applied to production.

## Notification wording with name and company (2026-11-03)

Run `20261103_notification_details.sql` **after** `20261103_listing_expiry.sql` (it uses `hr_job_open()`). It adds the candidate's name and the hiring company to every new notification, and company, location and experience to each digest job; digests also skip expired listings. Re-running the older `20261015_notifications.sql` would restore the old functions, so run this one again after it if that ever happens. Then get the five `_v2` WhatsApp templates in `NOTIFICATIONS_SETUP.md` approved and only after that deploy `notification-worker`. Notifications queued before the migration greet "Hi there" and leave out the company. This migration has not been applied to production.

## Listing expiry dates (2026-11-03)

Run `20261103_listing_expiry.sql` in the Supabase SQL Editor **before** publishing the updated `admin.html`, `jobs.html`, `internships.html` and `job-details.html`: the listing pages request the new `expires_on` column, so publishing them first makes the public lists fail to load. The migration adds an optional `hr_jobs.expires_on` date, the last day to apply in India time. From the next day the listing is hidden from visitors (row-level security and `job_details()`), and new applications are refused by a trigger on `job_applications`. The listing and all its applications stay in the database and in the admin console; staff and candidates who already applied can still open the details page. Staff set the date when posting and can change or clear it on each saved listing. Regression test: `node --test tests/listing-expiry.test.cjs`. This migration has not been applied to production.

## Alumni showcase (2026-11-02)

Run `20261102_alumni_showcase.sql` in the Supabase SQL Editor before adding alumni from the marketing console. It allows the `kompetenzen_alumni` key in `site_content`; alumni photos are uploaded to the existing `site-media` bucket under `alumni/`. Until it is applied, adding an alumnus fails with a constraint error, and the alumni section on `placements.html` stays hidden. This migration has not been applied to production.

## GenAI course enquiries (2026-10-30)

Run `20261030_genai_enquiries.sql` in the Supabase SQL Editor before publishing `genai-course-details.html`. It adds `genai_enquiries` (name, WhatsApp number, Python experience), which works like `dyf_seat_requests`: visitors can only insert, staff (`is_admin`) can read, update and delete, and a trigger validates each enquiry and limits repeats and floods. Until it is applied, the enquiry popup shows an error and points visitors to WhatsApp. This migration has not been applied to production.

## Design Your Future seat reservations (2026-10-30)

Run `20261030_dyf_seat_requests.sql` in the Supabase SQL Editor before publishing the updated `finishing-school.html`. It adds `dyf_seat_requests`, which works like `consultation_requests`: visitors can only insert, staff (`is_admin`) can read, update and delete, and a trigger validates each request and limits repeats and floods. Until it is applied, the Reserve My Seat popup shows an error and points visitors to WhatsApp. This migration has not been applied to production.

## Local profile scoring (2026-10-20)

Apply `20261020_local_profile_scoring.sql` after the career matching and profile education migrations, then publish `admin.html` and `js/applicant-matching.js`. This change is prepared locally; it has not been applied to production.

The local expert rules engine uses no AI API, external model, or training data. It computes an explainable fit score for every applicant to a configured job, including applicants with unmet requirements or missing information. Eligibility and fit are separate: a high score does not override a missing essential requirement, and neither result makes a hiring decision. Unconfigured jobs still show no score rather than an invented assessment.

Career area and field determine eligibility. Technical and soft skills share weighted skill points. Required and preferred course/specialisation groups now share academic points equally. Explicitly scoped relevant experience retains its existing weight. Unavailable evidence earns no points; missing essential evidence remains “Needs information.” Optional accepted semesters and completion years filter intake eligibility without adding points. College is retained and displayed as context, with no prestige scoring. Experience stage and career priority remain excluded.

Common dotted course spellings such as `B.Tech` and `BTech` match. There is no inferred degree equivalence or fuzzy skill matching. Existing jobs retain their configured weights; academic scores can change because required academic groups now contribute. Review the configured requirements before using the results.

The migration recalculates existing applications, preserves original submitted evidence, and refreshes results when relevant profile fields or job rules change. Regression coverage runs the migration twice and checks non-selected/unknown scores, intake filters, course normalization, profile refreshes, snapshots, staff access, and existing admin workflows:

```text
node --test tests/applicant-matching.test.cjs tests/admin-workflows.test.cjs
```

The sections below describe earlier versions; the scoring behavior above supersedes the earlier eligible-only scoring policy.

## Career-based matching (2026-10-15, latest)

After `20261015_applicant_matching.sql`, run **`20261015_career_matching.sql`** in Supabase SQL Editor. This switches existing results to the four approved career fields and recalculates them. Publish `create-profile.html`, `job-details.html`, `admin.html`, `js/career-catalog.js`, `js/career-preferences.js`, and `js/applicant-matching.js` together. The new migration has not been applied to production by this task.

The old Key skills picker is removed. Matching reads only `career_preferences.area`, `.field`, `.skills` and `.softSkills` for career/skill evidence. Old `skills` values and application skill-checkbox answers never substitute for these fields. Candidates missing the new information need to complete their career profile; existing legacy skill data is not automatically treated as new evidence. Academics and actual relevant experience retain their existing configured rules.

HR uses the same career/field catalogue as candidates. Selected interest and field are essential requirements; leaving them at Any imposes no restriction. HR selects technical and soft skills, marks each essential/preferred, and assigns importance. Both types share the existing skills ranking weight; there are no hidden extra points for interest or field. An unknown response earns no skill points and leaves essential skills unresolved. Neither experience stage nor offer/career priority affects matching. Editing these excluded fields does not trigger recalculation.

Original submitted evidence remains preserved. Relevant profile changes recalculate the current results; changing only the legacy Key skills column has no effect. The database regression test also executes the new migration twice and verifies these exclusions.

## Automatic applicant matching (2026-10-15)

Apply `20261015_applicant_matching.sql` after the existing onboarding and application-requirements migrations, then publish `admin.html`, `job-details.html`, and `js/applicant-matching.js`. No live migration or deployment is performed by the local implementation. Existing listings are deliberately marked **Rules not configured** until staff configures their requirements.

In **Post & Manage Jobs**, enable automatic filtering and enter structured skills, essential academic alternatives, preferred academic criteria and relevant experience targets. Existing listings: open the job's applicants and choose **Edit this job’s matching rules**. Exact names are case-insensitive and whitespace-normalized; aliases must be entered consistently. No fuzzy matching, degree hierarchy or institution prestige is used.

Only eligible applicants receive a score. Default weights are skills 70, academics 20, experience 10. An inactive category's weight moves to skills, then academics, then experience, choosing the first active category. With no ranking criteria, eligible applicants tie at zero. Preferred qualification and specialisation groups receive equal shares of academic points; each group accepts any listed alternative. Experience earns `min(relevant months / preferred months, 1)` of its points, using the job's explicit experience scope. Candidates are told not to double-count overlapping periods. All evidence is self-declared.

The database calculates matching transactionally on application writes, rule edits and relevant profile edits. No background service is required. A computation error rolls back the write and is reported to the caller; there is no separate retry queue. Rule changes recalculate the job's applications in the same transaction. This is intended for the current site's workload; large bulk edits should be load-tested before deployment. Results retain the exact rules and calculation time. Original submitted matching evidence is retained separately; updated profiles are labelled in the explanation. Changing the experience scope makes earlier experience evidence unknown instead of reusing it for a different criterion.

The HR results default to matched applicants, descending score, then earliest application time and ID. Status filtering and 25-row pagination run in the database with staff access checks. Overview queries return aggregate counts, not candidate profiles. The manual criteria panel has been removed. Name/email/phone search and CSV export apply to the current results page without changing automatic ranking. Matching never changes hiring decisions or deletes applications. Experience-stage and career-priority answers are excluded entirely.

Local validation (synthetic data only):

```text
npm install --prefix tmp/matching-tests --no-save --ignore-scripts @electric-sql/pglite
node --test tests/applicant-matching.test.cjs tests/admin-workflows.test.cjs
```

The PostgreSQL test executes the real migration twice and tests submission, eligibility, the four example scores, weight redistribution, unknown vs explicit failure, profile/rule recalculation, preserved evidence, pagination and staff restrictions. It does not connect to Supabase. Set `PGLITE_MODULE` to a different installed module path if necessary.

## Latest cleanup (2026-10-14)

See `DATABASE_AUDIT_20261014.md` for the live-schema audit and deployment order.
Publish the updated profile page, then run `20261014_remove_obsolete_profile_fields.sql`
to remove only `candidate_profiles.company_tenure` and `candidate_profiles.preferred_roles`.
All 13 tables remain in use. Do not rerun older profile migrations after this cleanup.

Apply `20261007_admin_workflows.sql` in the Supabase project's SQL Editor before using the updated admin page. Run this migration, rather than re-running the whole schema file, to avoid unrelated schema changes.

This adds shared course content and two protected admin functions. Reel replacement runs in one transaction; insertion failures preserve the previous list. Existing job, application, and reel records are preserved when this migration is applied.

Staff sign in using their existing Supabase email and password. Their `profiles.role` must already be `admin`; ordinary accounts cannot unlock the console. No shared page password is used.

Course dates and students previously saved only in a staff browser remain available there as a fallback when no published row exists. Use the course controls to publish that content into the shared database. Public pages read the shared database.

After applying the migration, verify with an authorized staff account that applications load, a test listing retains its details, and published course/reel changes appear in a separate browser. Local tests use simulated database responses and do not change live records.

Run the regression checks from the project folder:

```text
node --test tests/admin-workflows.test.cjs
```

# Security hardening (2026-10-10)

Apply `20261010_security_hardening.sql` in the SQL Editor. The live database allowed anonymous visitors to insert job listings; this migration drops every policy on the main-site tables and recreates only the intended ones, removes the blank test listing, rate-limits enrollments per IP instead of globally, and caps resume uploads at 5 MB (PDF/DOC/DOCX). It is safe to re-run and preserves existing records.

Afterwards, run the verification query at the end of the file. Also in the Supabase dashboard: Authentication → Providers → Email → turn on "Confirm email".

# Candidate onboarding (2026-10-11)

Apply `20261011_candidate_onboarding.sql` **before** publishing the new `create-profile.html`; the page saves to these columns and saving fails without them. It adds career stage, qualification, institution, recent role, industry, preferred roles (up to 2) and career-challenge answers (up to 2) to `candidate_profiles`. Existing profiles, applications and `apply_to_job()` are unchanged.

# Job and internship application requirements (2026-10-11)

Apply `20261011_application_requirements.sql` **after** `20261011_candidate_onboarding.sql`, and before publishing the updated `admin.html`, `job-details.html` and `create-profile.html`. Staff tick, per job or internship, what the application form asks (resume, college, availability, skills check, portfolio link, expected salary, current location and willingness to relocate, up to 5 extra questions). `apply_to_job()` now checks those answers on the server and stores them on the application. Listings without requirements apply in one click as before. Existing jobs and applications are preserved.

# Staff Domain Admin Role (2026-10-11)

Apply `20261011_staff_domain_admin.sql` in the Supabase SQL Editor. This updates the `handle_new_user()` trigger so that any staff member who signs up or registers with a `@kompetenzen.in` email address (e.g. `name@kompetenzen.in`) automatically gets the `admin` role in `public.profiles`. It also promotes any existing accounts matching that domain.

# Profile education and company tenure (2026-10-13)

Apply `20261013_profile_education_details.sql` after the candidate onboarding migration and before publishing the updated profile form. It adds `semester` and `company_tenure`; existing total experience remains unchanged. The college directory is a bundled snapshot of Kerala CEE and Higher Education Department lists, retrieved 2026-10-13, with an Other entry for missing colleges.

# Career interests (2026-10-13)
Apply 20261013_career_preferences.sql before publishing the expanded profile step 3. It stores career area, field, technical and soft skills, self-described experience, offer preference, and the displayed offer order in career_preferences. These are self-reported preferences, not assessment scores.

# Staff email allowlist (2026-10-14)

Apply `20261014_staff_email_allowlist.sql` in the Supabase SQL Editor. It replaces the `@kompetenzen.in` rule from `20261011_staff_domain_admin.sql`. Anyone can sign up on the staff page, but only emails listed in `public.staff_emails` can open the console. To grant access, add a row in Table Editor → `staff_emails` (just the email). To revoke, delete the row. Changes apply on the next sign-in. The migration seeds the table with every current admin and `afaautomations@gmail.com`.


## Invite-only admin login (current)

The staff allowlist signup flow above is superseded by `20261014_invite_only_admin.sql`. Deploy the website and backend changes, then follow [ADMIN_LOGIN_SETUP.md](ADMIN_LOGIN_SETUP.md). Do not rerun the domain-admin or old allowlist migrations after this migration. Invitations and password setup now verify email ownership; there is no public staff signup.

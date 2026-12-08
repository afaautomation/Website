# Moving www.kompetenzen.in to Cloudflare

The domain `kompetenzen.in` is registered at **GoDaddy**. Its DNS and the old website are run by a separate hosting company, **TeqZero** (nameservers `ns1.teqzero.com` and `ns2.teqzero.com`, web server `91.204.209.6`). Company email runs on **Google Workspace**. The new website runs on **Cloudflare Pages**: today in the project `kompetenzen` (`kompetenzen.pages.dev`), shown at `kompetenzentech.com`. Phase 0 creates a fresh Pages project for `kompetenzen.in` from the same code. This guide moves the domain's DNS to Cloudflare ahead of time, keeps Google Workspace email working, and switches the domain to the new website on the day of the launch event.

**No login to the old server or to TeqZero is needed.** Changing the nameservers at GoDaddy takes the DNS away from TeqZero. The old website keeps working until launch day because Cloudflare keeps pointing at the same server. **The domain stays registered at GoDaddy**; only its DNS (the address book that says which server answers) moves to Cloudflare.

**What you do need:** the login to the **GoDaddy account that owns kompetenzen.in**. If an agency or former staff member bought it under their own account, ask them to do step 1.4 for you, or to move the domain into your own GoDaddy account first.

| When | What | Visitors see |
|---|---|---|
| **Phase 0**: any time before Phase 2 | Create the new Pages project | Old website |
| **Phase 1**: 3+ days before | Move DNS to Cloudflare | Old website |
| **Phase 2**: 1–2 days before | Rehearse, prepare every setting | Old website |
| **Phase 3**: launch day, 30–45 min before the announcement | Switch the domain to the new website | New website |
| **Phase 4**: after the event | Tidy up and tune | New website |

---

## Phase 0: Create the new Pages project

> **Skipped at launch (8 December 2026).** `www.kompetenzen.in` and `kompetenzen.in` were added as custom domains to the existing project `kompetenzen` instead, which now serves both domains. Wherever this guide says "the new project", read `kompetenzen`. The steps below remain for reference if a separate project is ever wanted.

The new project is built from the same GitHub repository as the old one. Both deploy on every push to `main`, and the old project keeps serving `kompetenzentech.com` until section 4.4.

**Create it in the Cloudflare account that will hold `kompetenzen.in`** (the account used in section 1.2). Pages can attach the bare `kompetenzen.in` only when the domain is in the same account as the project. If this is a different account from the old project's, buy **Workers Paid** on it too before a big push (`DEPLOY.md` section 5); plans are per account.

### 0.1 Note the old project's settings

In the old project (**Workers & Pages → kompetenzen → Settings**), write down:

- **Builds:** build command, build output directory, root directory.
- **Variables and Secrets** (Production): every name. Text values are shown; secret values never are (see 0.3).

### 0.2 Create the project

1. **dash.cloudflare.com → Workers & Pages → Create → Pages → Import an existing Git repository.**
2. Connect **GitHub** if asked, choose `afaautomation/Website`, and click **Begin setup**.
3. **Project name:** for example `kompetenzen-in`. This becomes the test address `https://kompetenzen-in.pages.dev`. The name `kompetenzen` is taken by the old project.
4. Build settings:

   | Field | Value |
   |---|---|
   | Production branch | `main` |
   | Framework preset | None |
   | Build command | `node scripts/build-pages.cjs` |
   | Build output directory | `dist` |
   | Root directory | leave empty |

5. Click **Save and Deploy**. The first build takes a few minutes. The `functions/` folder (the `/sb`, `/api`, `/Resume` proxies and job pages) is picked up automatically.

### 0.3 Add the variables and secrets

**New project → Settings → Variables and Secrets → Add**, for **Production**:

| Name | Type | Value | Without it |
|---|---|---|---|
| `RESUME_BACKEND_URL` | Text | Copy it from the old project, or from Cloud Run (service `resume-api` → URL) | Resume Builder pages fail |
| `RESUME_PROXY_SECRET` | Secret | `gcloud secrets versions access latest --secret=resume-proxy-secret` | Resume Builder pages fail |
| `EDGE_PROXY_SECRET` | Secret | The same value as the Supabase secret of that name (`SECURITY.md`). Add it for **Preview** too | WhatsApp sign-up codes are refused |
| Any other name from 0.1 | Same | Same value as the old project | |

Cloudflare and Supabase never show a secret again after it is saved. If nobody kept the `EDGE_PROXY_SECRET` value, make a new one (`SECURITY.md` step 2) and set it in this order: the new project, the old project, then Supabase:

```powershell
npx supabase secrets set --project-ref lmimmujaqznybtcinwdo 'EDGE_PROXY_SECRET=<the new value>'
```

Variables only reach new builds: **Deployments → latest → ⋯ → Retry deployment.**

### 0.4 Test on the new address

Open `https://<project name>.pages.dev` and check the homepage, jobs list, a job page, `/Resume/`, Google sign-in and staff login. The address is kept out of Google automatically (`_headers`).

**WhatsApp sign-up codes are refused on this address** ("Website not authorised"), because the sign-up functions accept only the addresses listed in `supabase/functions/_shared/otp.mjs`. Test sign-up on `www.kompetenzen.in` on launch day, or add the new address to that list and redeploy `whatsapp-otp` and `phone-signup`.

If Google sign-in returns to the wrong page, check that **Supabase → Authentication → URL Configuration → Redirect URLs** includes `https://*.pages.dev/**`.

---

## Phase 1: Move DNS to Cloudflare (3 or more days before)

### 1.1 The records that exist today

These are the DNS records of `kompetenzen.in` on 8 December 2026, read from TeqZero's own nameserver and matched against the cPanel **Domains** list (2 CNAME, 5 MX and 7 TXT, as Cloudflare's scan found, plus 14 A records). Use this table to check Cloudflare's copy (1.3) and to roll back.

| Type | Name | Value | What it is |
|---|---|---|---|
| A | `@` (`kompetenzen.in`) | `91.204.209.6` | Old website |
| CNAME | `www` | `kompetenzen.in` | Old website |
| A | `info`, `www.info` | `91.204.209.6` | Password-protected area on the old server (answers 401); find out what it is before 4.3 |
| A | `n8n`, `www.n8n`, `techschool`, `www.techschool` | `91.204.209.6` | Empty subdomains (answer 404) |
| CNAME | `mail` | `kompetenzen.in` | Old server's mail page |
| A | `webmail`, `cpanel`, `whm`, `webdisk`, `ftp`, `cpcalendars`, `cpcontacts` | `91.204.209.6` | Old server's control panel, file upload and cPanel extras |
| MX | `@` | `aspmx.l.google.com` (priority 1), `alt1.aspmx.l.google.com` (5), `alt2.aspmx.l.google.com` (5), `alt3.aspmx.l.google.com` (10), `alt4.aspmx.l.google.com` (10) | **Google Workspace email** |
| TXT | `google._domainkey` | `v=DKIM1; k=rsa; p=…` (**two** records) | Google Workspace email signature (DKIM) |
| TXT | `default._domainkey` | `v=DKIM1; k=rsa; p=…` | Old server's email signature |
| TXT | `_dmarc` | `v=DMARC1; p=none;` | Email policy |
| TXT | `@` | `v=spf1 ip4:91.204.209.6 include:spf.hostns.io +a +mx -all` | Servers allowed to send email (fixed in 1.3) |
| TXT | `_cpanel-dcv-test-record`, `_acme-challenge` | (long codes) | Old SSL certificate checks; harmless, can stay |

DNSSEC is **off** (the `.in` registry has no DS record for the domain), so there is nothing to switch off before the nameserver change.

Before step 1.4, back up the old website from cPanel (**Files → Backup → Download a Full Account Backup**, or **File Manager** → `public_html` → Compress → Download). After the nameserver change, the cPanel **Zone Editor** no longer has any effect; every DNS change is made in Cloudflare.

### 1.2 Add the domain to Cloudflare

1. **dash.cloudflare.com → Add → Connect a domain.**
2. Enter `kompetenzen.in`, choose **Quick scan for DNS records**, and click **Continue**.
3. Choose the **Free** plan.

### 1.3 Review the copied DNS records

1. Compare the list with the table in 1.1 and add anything missing. The five Google **MX** records and the `google._domainkey` record matter most: if they are missing, company email stops after step 1.4.
2. **Keep** the records for `@` and `www`. They still point to the old website, so visitors notice nothing.
3. Set **every A and CNAME record** to **DNS only** (grey cloud): click **Edit** on the row, switch **Proxy status** off, **Save**. The scan marks them all **Proxied**, but all of them point at the old server; DNS only makes visitors reach it exactly as before, using its own SSL certificate. `ftp`, `cpcalendars` and `cpcontacts` do not work at all through the proxy.
4. Edit `@` and `www` and set **TTL** to the lowest value offered (1 min, otherwise **Auto**). This makes the switch on launch day spread quickly.
5. Change `mail` from a CNAME to `kompetenzen.in` into an **A** record `91.204.209.6`, so it stays on the old server when `kompetenzen.in` moves on launch day.
6. Replace the SPF **TXT** record for `@` with:

   ```
   v=spf1 ip4:91.204.209.6 include:spf.hostns.io include:_spf.google.com ~all
   ```

   The current record does not list Google's sending servers, so mail sent from Google Workspace (and the website's Gmail notifications) can land in spam. The first two parts keep the old server's mail working until it is shut down (section 4.3).
7. Two `google._domainkey` records is one too many. **Google Admin console → Apps → Google Workspace → Gmail → Authenticate email** shows the correct value; keep the record that matches it and delete the other.
8. **Do not** turn on Cloudflare **Email Routing**. It replaces the MX records and would cut off every Google Workspace mailbox. Create `info@kompetenzen.in` in the Google Admin console instead (as a user, an alias of an existing user, or a group).
9. Click **Continue**. Cloudflare shows **two nameservers** (for example `xxx.ns.cloudflare.com` and `yyy.ns.cloudflare.com`). Copy them.

### 1.4 Point GoDaddy at Cloudflare

1. Sign in at **godaddy.com → My Products → kompetenzen.in → DNS → Nameservers → Change Nameservers**. It currently lists `ns1.teqzero.com` and `ns2.teqzero.com`.
2. Choose **I'll use my own nameservers**, replace the two TeqZero names with the two Cloudflare nameservers, click **Save**, and confirm the warning.
3. Back in Cloudflare, click **Check nameservers now**.

### 1.5 Wait for activation

Cloudflare emails **"kompetenzen.in is now active on a Cloudflare Free plan"**, usually within a few hours (up to 24). Until then, change nothing else. Open `https://www.kompetenzen.in`: it should still show the old website.

To check from PowerShell, the answer should list the two Cloudflare names instead of TeqZero:

```powershell
Resolve-DnsName kompetenzen.in -Type NS -Server 1.1.1.1
```

### 1.6 Check that email still works

From an outside account (a personal Gmail, for example), send a message to a Google Workspace address at `kompetenzen.in`, then reply from that address. Both should arrive as before. If mail stops, compare the MX and `google._domainkey` records in Cloudflare with the table in 1.1.

---

## Phase 2: Rehearse and prepare (1–2 days before)

### 2.1 Rehearse with a test address

1. **Workers & Pages → the new project (Phase 0) → Custom domains → Set up a custom domain.**
2. Enter `test.kompetenzen.in` → **Continue** → **Activate domain**.
3. Wait until it shows **Active** and note how long it took. Open `https://test.kompetenzen.in`: it should show the new website.
4. Remove `test.kompetenzen.in` from **Custom domains** (and its CNAME from **DNS → Records**).

### 2.2 Add the new domain everywhere

Adding it early is harmless; the old address keeps working.

| Where | Add |
|---|---|
| **Supabase → Authentication → URL Configuration → Redirect URLs** | `https://www.kompetenzen.in/**` (do **not** change Site URL yet) |
| **Google Cloud Console → APIs & Services → Credentials → OAuth client → Authorized JavaScript origins** | `https://www.kompetenzen.in` |
| **Meta developer app → App settings → Basic → App domains** | `kompetenzen.in` |

### 2.3 Prepare the root-to-www redirect

1. **kompetenzen.in → Rules → Redirect Rules → Create rule.**
2. Name: `Root to www`.
3. **If incoming requests match:** Custom filter expression, **Hostname** equals `kompetenzen.in`.
4. **Then:** Type **Dynamic**, expression:

   ```
   concat("https://www.kompetenzen.in", http.request.uri.path)
   ```

   Status code **301**, tick **Preserve query string**.
5. Click **Save as Draft** (not Deploy). It is turned on at launch.

### 2.4 Publish and test the final website

Publish the final version to Cloudflare Pages and test it on the new project's `https://<project name>.pages.dev` address: homepage, sign up with WhatsApp OTP, sign in, staff login, job application, consultation booking, privacy page.

### 2.5 One address for everything

The website's single address is **`https://www.kompetenzen.in`**. Every page's canonical tag, `sitemap.xml`, `robots.txt`, `llms.txt` and share image already use it, so keep it as the main one. Every other way of reaching the site must end up there with a permanent (301) redirect, so Google counts all visits, links and rankings for one address:

| Someone types or clicks | What happens | Set up by |
|---|---|---|
| `https://www.kompetenzen.in/...` | The website. This is the one real address. | Custom domain (Phase 3, step 2) |
| `https://kompetenzen.in/...` | 301 to `https://www.kompetenzen.in/...`, same page and query | Redirect Rule **Root to www** (section 2.3) |
| `http://` versions of both | Forced to `https://` first | **Always Use HTTPS** (section 4.1) |
| An old page such as `kompetenzen.in/about` or `/courses/java-full-stack-ai` | 301 to the nearest new page (`/our-story`, `/java-course-details`) | `_redirects` file, already in the repository (14 old addresses) |
| Any `*.pages.dev` address | Stays as a private test copy and is hidden from Google | `_headers`, already in the repository |
| `kompetenzentech.com` and its `www` | 301 to `https://www.kompetenzen.in/...` | Section 4.4, after launch |

A Redirect Rule only runs for the domain (zone) it is created in, so another domain needs its own rule in its own zone; editing **Root to www** does not cover it.

**Check it after launch** (PowerShell, each line should print `301` and the `https://www.kompetenzen.in` address):

```powershell
curl.exe -sI http://kompetenzen.in/jobs | Select-String "HTTP|location"
curl.exe -sI https://kompetenzen.in/about | Select-String "HTTP|location"
curl.exe -sI https://www.kompetenzen.in/about | Select-String "HTTP|location"
```

The first two take two hops (to `www`, then to the new page); that is fine. Then in **Google Search Console**, add the **Domain** property `kompetenzen.in` (it covers `www` and the bare address together), and expect the old addresses to drop out of search and the new ones to appear over a few weeks.

---

## Phase 3: Launch day (start 30–45 minutes before the announcement)

1. **DNS → Records:** delete the old `@` A record (`91.204.209.6`) and the `www` CNAME. Keep every other record (email records and the old server's subdomains).
2. **Workers & Pages → the new project (Phase 0) → Custom domains → Set up a custom domain:**
   - `www.kompetenzen.in` → **Activate domain**
   - `kompetenzen.in` → **Activate domain**

   Wait until both show **Active** (usually 2–15 minutes; compare with the rehearsal).
3. **Rules → Redirect Rules:** deploy **Root to www**.
4. **Supabase:**
   - **Authentication → URL Configuration → Site URL:** `https://www.kompetenzen.in` → Save.
   - In PowerShell:

     ```powershell
     npx supabase secrets set --project-ref lmimmujaqznybtcinwdo 'SITE_URL=https://www.kompetenzen.in'
     ```
5. **Meta → App settings → Basic:** Privacy policy URL and Data deletion instructions URL → `https://www.kompetenzen.in/privacy` → Save.
6. **Test on a phone using mobile data** (office Wi-Fi may still remember the old site):
   - [ ] `https://www.kompetenzen.in` shows the new homepage with the padlock
   - [ ] `kompetenzen.in` jumps to `https://www.kompetenzen.in`
   - [ ] Sign in (WhatsApp OTP and Google)
   - [ ] Consultation booking form saves
   - [ ] `https://www.kompetenzen.in/privacy` opens
7. Announce.

### Rollback

If something goes wrong and cannot be fixed quickly:

1. **Custom domains:** remove `www.kompetenzen.in` and `kompetenzen.in`.
2. **DNS → Records:** re-add A `@` → `91.204.209.6` and CNAME `www` → `kompetenzen.in`, both **DNS only** (table in 1.1).
3. **Redirect Rules:** turn off **Root to www**.

The old website returns within minutes. Email keeps working throughout.

---

## Phase 4: After the event

### 4.1 Recommended Cloudflare settings

| Where | Setting |
|---|---|
| SSL/TLS → Overview | **Full (strict)** |
| SSL/TLS → Edge Certificates | **Always Use HTTPS**: on · **Minimum TLS version**: 1.2 |
| Speed → Optimization | **HTTP/3**, **Early Hints**: on |
| Speed → Optimization | **Rocket Loader**: **off** (it breaks the page scripts) |
| Security → Bots | **Bot Fight Mode**: on |

### 4.2 Search engines

The site is set up for search with `www.kompetenzen.in` as its address: every page's canonical tag, `sitemap.xml`, `robots.txt` and `llms.txt` use it, and `_headers` already keeps the `kompetenzen.pages.dev` copies out of Google. Do these steps on launch day, after **Root to www** is live:

1. **Google Search Console** (search.google.com/search-console) → **Add property** → **Domain** `kompetenzen.in` → verify with the TXT record it gives you (add it in Cloudflare **DNS → Records**).
2. Search Console → **Sitemaps** → submit `https://www.kompetenzen.in/sitemap.xml` and `https://www.kompetenzen.in/sitemap-jobs.xml` (the second lists open jobs and updates itself).
3. Search Console → **URL inspection** → request indexing for, in this order: `/`, `/career-consultation`, `/finishing-school`, `/genai-course-details`, `/jobs`, `/Resume/`.
4. **Bing Webmaster Tools** (bing.com/webmasters) → **Import from Google Search Console**. Bing also feeds ChatGPT search and Copilot.
5. **Cloudflare → AI Crawl Control** (or **Security → Bots**): make sure AI crawlers such as GPTBot, OAI-SearchBot, ClaudeBot and PerplexityBot are **allowed**, and turn **off** "Block AI bots" and any Cloudflare-managed robots.txt. Otherwise ChatGPT, Claude and Perplexity cannot read the site to recommend it.
6. **Google Business Profile** (business.google.com): claim or update both centres (Vyttila, Kochi and Palayam, Thiruvananthapuram) with the website `https://www.kompetenzen.in/career-consultation`, category *Career guidance service*, phone numbers, photos and opening hours. Ask happy students for Google reviews. This is what puts Kompetenzen in the map results for "career counselling near me".
7. After a week, check Search Console → **Pages** (indexed pages) and **Enhancements → Job postings / FAQ / Breadcrumbs** for errors, and test a job page at search.google.com/test/rich-results.

### 4.3 GoDaddy and the old hosting

- **Keep** the domain registration at GoDaddy with **auto-renew on**. If it expires, the website and email stop.
- Keep the nameservers at GoDaddy pointing to Cloudflare.
- After a week of everything working, the old TeqZero hosting can be cancelled if nothing else uses it. Check first what the password-protected `info.kompetenzen.in` is, because it stops with the hosting. Then, in Cloudflare **DNS → Records**, delete every record that points at `91.204.209.6`, plus `mail`, `default._domainkey`, `_cpanel-dcv-test-record` and `_acme-challenge`, and change the SPF record for `@` to:

  ```
  v=spf1 include:_spf.google.com ~all
  ```

### 4.4 The old project and kompetenzentech.com

After a week of `www.kompetenzen.in` working, send everyone who still uses the old address to the new one:

1. In the Cloudflare account that holds `kompetenzentech.com`: **kompetenzentech.com → Rules → Redirect Rules → Create rule.**
   - Name: `Old domain to kompetenzen.in`
   - **If incoming requests match:** **Hostname** *is in* `kompetenzentech.com`, `www.kompetenzentech.com`
   - **Then:** Type **Dynamic**, expression `concat("https://www.kompetenzen.in", http.request.uri.path)`, status **301**, tick **Preserve query string** → **Deploy**.
2. Check: `https://kompetenzentech.com/jobs` should land on `https://www.kompetenzen.in/jobs`.
3. **Workers & Pages → kompetenzen → Custom domains:** remove `kompetenzentech.com` and `www.kompetenzentech.com` (leave `www.kompetenzen.in` and `kompetenzen.in`).
4. **kompetenzentech.com → DNS → Records:** delete the CNAME records that pointed to `kompetenzen.pages.dev`, and add two placeholder records so Cloudflare still answers and the redirect keeps working:
   - **AAAA** `@` → `100::`, **Proxied** (orange cloud)
   - **AAAA** `www` → `100::`, **Proxied**
5. Leave the `kompetenzen` project and its automatic deployments **on**: it is the live website for `www.kompetenzen.in`. (Only if a separate project was created in Phase 0 would the old one be switched off; never delete it, because that frees the name `kompetenzen.pages.dev` for anyone to claim, and the WhatsApp sign-up functions still trust that address.)
6. Keep `kompetenzentech.com` registered for at least a year, while old links and search results still point to it.

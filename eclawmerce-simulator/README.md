# Eclawmerce Simulator

Analyze any business for AI readiness, automation priorities, transformation, ROI, and get a printable executive report.

Built with Next.js 15 (App Router) and React 19. No database is needed.

## What it does

- **Readiness**: a score out of 100 across six areas: digital presence, customer interaction, operations, data & CRM, marketing automation, and team & process.
- **Priorities**: up to 8 automations on an impact-versus-effort matrix (quick wins, strategic bets, fill-ins), with hours saved, setup cost and tool cost.
- **Transformation**: each workflow today next to the automated version, plus total hours and FTE freed.
- **ROI**: sliders for adoption, setup cost and revenue upside; net yearly gain, payback month, 12-month ROI, 3-year net and a 36-month chart.
- **Proposal**: Good / Better / Best packages side by side, each with eclawmerce and FreshEyes line items, first month, monthly after and payback. The recommended package is highlighted.
- **Executive report**: co-branded cover (eclawmerce × FreshEyes), summary, readiness, recommendations, data map, financials, 90-day roadmap, your options, the $10,000 assessment deliverables and terms, and risks. Print or save as PDF (A4 or Letter), or copy as text.
- **Connected apps (Stage 2)**: an optional section of the form to tick the apps a member has connected read-only and enter real volumes (emails, leads, invoices, tickets, orders, appointments). Volumes replace the headcount-based estimate. Members read how to connect at `/connect`.

There are two ways to analyze:
- **Analyze with Claude**: a real analysis via the Claude API. It needs `ANTHROPIC_API_KEY`.
- **Quick estimate**: built-in rules for each industry. Works with no key and no internet.

The last analysis is saved in the browser (localStorage). With a database set up you can also **save assessments** (status Draft / Shared / Proposal sent / Won / Lost and the package the member chose), find them again at `/assessments`, and send the member a read-only report link (`/r/...`) that needs no login.

## Login and saved assessments

The simulator and `/assessments` are internal and need a login. The member guide (`/connect`) and client report links (`/r/...`) are public.

1. **Database (Neon).** Create a free project at https://neon.tech, open **Connect**, and copy the connection string (it starts with `postgresql://` and ends with `?sslmode=require`). Put it in `DATABASE_URL`. The tables are created automatically the first time the app uses them.
2. **Login.** Put your email in `ADMIN_EMAIL` and your password (at least 12 characters) in `ADMIN_PASSWORD`. On Vercel, tick **Sensitive** for it so nobody can read it back.
   If you'd rather not store the password itself, use `ADMIN_PASSWORD_HASH` instead: run `npm run hash-password -- "your password"`, open `ADMIN_PASSWORD_HASH.txt` in Notepad and copy the line from there.
3. Restart the app.

Locally, `npm run dev` works without any of this (no login, browser-only saving). `npm start` and the live site stay locked until `ADMIN_EMAIL` and `ADMIN_PASSWORD` (or `ADMIN_PASSWORD_HASH`) are set.

**Lite Assessment (`/lite`, public, no login).** A visitor enters their website; the server reads the homepage and up to 3 key pages (contact, booking, services), checks them against the 12-point eclawmerce playbook (`PLAYBOOK` in `lib/engine.js`) and shows a score plus the top finding. The rest is blurred until they give their name and email; then it is saved as a lead (source `lite`, tagged in Assessments with where it came from, e.g. `/lite?src=book` for the book's QR code), they see their full report at their client link, and Resend emails them the link and notifies you. Scans: 10 per connection per hour, `LITE_DAILY_LIMIT` per day overall. The scanner only reads public websites (no internal or private addresses, 8 s and 1.5 MB per page).

**Deleting and clearing.** Each saved assessment has a Delete button (in the list and on its page; the client link stops working). On the home page, **Clear all** empties the form and current results; saved assessments are not touched.

**Leads and Numbers (admins only).** `/leads` lists every Lite and Convene lead with its source, score, stage (New, Contacted, Call booked, Assessment Pro, Won, Lost), next step and last activity; change the stage right in the list. Each lead has its own page with the scan summary, an activity history (scan, report email, report opens, stage changes), team notes, and **Open in simulator** to turn it into a full assessment. `/numbers` shows scans → leads → calls → Pro → won for 7 days, 30 days, this quarter or all time, and by source (book QR code, website, LinkedIn, Convene…). Scan counting starts from the first scan after this was released. Everyone who is not an admin gets "not found" on these pages.

**One link (`/`).** Visitors who are not logged in get a public start page with three choices: the free Lite Assessment, the free book and the Convene offer, plus a "Team log in" button. Logged-in users get the simulator at the same address. Add `?src=book` (QR code in the book), `?src=site` (website) or `?src=linkedin` and it is passed on, so Leads and Numbers still show where people came from; with `?src=book` the Lite Assessment comes first. The other pages (`/lite`, `/book`, `/convene`, `/login`) still work.

**Free book (`/book`).** A public page where readers give their name and email (business and website optional) and download the book. Each request becomes a lead marked **Book download**, the reader gets an email with their personal download link (`/book/get/<link>`, which notes on the lead when they open it) and a link to the Lite Assessment, and the team gets an alert. Set `BOOK_PDF_URL` (e.g. `/book.pdf` for a file in `public/`, or an `https://` link) and `BOOK_TITLE` in Vercel; until `BOOK_PDF_URL` is set, the page still takes requests and the alert asks the team to send the book by hand. Link the website's "free book" button to `/book?src=site`.

**Export.** Admins get an **Export CSV** button on Leads (follows the stage filter; includes contact details, source, score, stage, next step and notes) and on Assessments (every saved assessment, newest 500).

**Accounts.** Anyone can create their own account at `/signup` (name, email, password; stored hashed in the database, so you never add users yourself). Each person sees only the assessments they saved; the `ADMIN_EMAIL` account, and any account listed in `EXTRA_ADMIN_EMAILS`, sees everything, including Convene intakes and Lite leads. Extra admins sign up with their own password first; only then add their email (signup does not verify email addresses, so adding it first would let someone else claim it). Signups are limited to 5 per connection per hour; set `SIGNUP_ENABLED=false` to close them.

Claude analysis is limited to 20 per user per hour (change with `ANALYZE_LIMIT_PER_HOUR`), and login attempts to 10 per 15 minutes.

## Convene offer pages (public)

- `/convene`: the landing page for Convene members, with the $10,000 assessment, how it works, spots left this quarter, terms, FAQ and the Stage 1 intake form. A submitted intake is scored with the built-in rules (Claude is never used for public visitors), saved as a **Draft** assessment marked "Convene", and the member sees their readiness score, top 3 automations and a link to book the review call (calendly.com/eclawmerce).
- `/privacy-assessment`: the plain-language data-handling note.
- **Spots left** = `ASSESSMENT_CAP` (default 10) minus Convene intakes since the start of the current quarter. Assessments you create yourself in the simulator do not use up spots. Once the spots are gone, new intakes are still saved but marked "waitlist".
- Intakes are limited to 5 an hour per connection, and a hidden field filters out simple spam bots.

**Email alerts (Resend).** Each new intake emails `NOTIFY_EMAIL` (default admin@eclawmerce.com) with the business, contact, score, top automations and a link to the assessment. Replying goes straight to the member.
1. Create an account at https://resend.com and an API key. Put it in `RESEND_API_KEY`.
2. In Resend, add and verify the domain eclawmerce.com (it gives you DNS records to add), then set `EMAIL_FROM`, for example `eclawmerce Simulator <simulator@eclawmerce.com>`.
   Until the domain is verified you can leave `EMAIL_FROM` empty: Resend's test sender then works, but only delivers to the email address your Resend account was created with.
If the email fails, the intake is still saved; check `/assessments`.

## Run it on your computer

1. Install **Node.js 20 or newer** from https://nodejs.org (LTS).
2. Unzip this folder and open a terminal in it.
3. Install dependencies:
   ```bash
   npm install
   ```
4. (Optional) To turn on Claude analysis, copy `.env.example` to `.env.local` and add your key:
   ```
   ANTHROPIC_API_KEY=sk-ant-...
   ```
   To get a key, go to https://console.anthropic.com → API Keys.
5. Start it:
   ```bash
   npm run dev
   ```
   Then open http://localhost:3000.

For a production build on your machine, run `npm run build` and then `npm start`.

## Put it live (Vercel, free tier)

The full step-by-step checklist, with every environment variable, the DNS record for simulator.eclawmerce.com and a smoke test, is in [docs/DEPLOY.md](docs/DEPLOY.md).

1. Push the folder to a new **private** GitHub repo:
   ```bash
   git init && git add . && git commit -m "Eclawmerce Simulator"
   git branch -M main
   git remote add origin https://github.com/<you>/eclawmerce-simulator.git
   git push -u origin main
   ```
2. Go to https://vercel.com/new, import the repo, and keep the defaults (Next.js is detected automatically).
3. Under **Environment Variables**, add `ANTHROPIC_API_KEY`, `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `RESEND_API_KEY` and `EMAIL_FROM` (and optionally `NOTIFY_EMAIL`, `ASSESSMENT_CAP`, `ANTHROPIC_MODEL`, `SESSION_SECRET`, `ANALYZE_LIMIT_PER_HOUR`). Tip: Vercel's Neon integration can fill in `DATABASE_URL` for you.
4. Click **Deploy**. You'll get a `*.vercel.app` link, and you can attach your own domain (for example `simulator.eclawmerce.com`) under **Settings → Domains**.

Every push to `main` redeploys automatically.

> Only logged-in users can run Claude analyses, and each user is rate-limited. Client report links are unguessable but anyone who has one can open it, so share them only with the member.

## Project structure

```
app/
  layout.js            fonts and page shell
  page.js              home page → Simulator (shows the FreshEyes logo if public/fresheyes-logo.png exists)
  connect/page.js      member guide: connect apps read-only through Composio, and revoke
  login/page.js        login form (internal pages)
  assessments/         saved assessments: list with search and status filter; [id] opens one in the simulator
  r/[token]/page.js    read-only client report link (no login)
  convene/page.js      public Convene landing page with the Stage 1 intake (components/ConveneIntake.jsx)
  privacy-assessment/  public data-handling note
  api/intake/          public intake: score, save as Draft, email via Resend
  api/assessments/     save and update assessments
  api/auth/            log in / log out (httpOnly session cookie)
middleware.js          sends logged-out visitors of internal pages to /login
  globals.css          all styles (light/dark, mobile, print)
  api/analyze/route.js server route that calls the Claude API (key stays on the server)
components/
  Simulator.jsx        form, tabs, readiness/priorities/transformation/ROI/proposal/report views, save bar
  ClientReport.jsx     report view used by the client link
  Charts.jsx           impact-effort matrix and ROI payback chart (SVG)
lib/
  engine.js            automation library, Stage 2 apps and volumes, scoring rules, ROI maths, Claude prompt + sanitizer
  packages.js          packages and prices (DRAFT), recommendation rule, pilot, $10,000 assessment, brand/contact
  db.js                Neon / Postgres: assessments table, queries, rate-limit events
  session.js           signed login cookie; password.js: scrypt password hashing
  ratelimit.js         per-user limits (database, or memory without one)
  email.js             new-intake email through Resend; intake.js: validates public intakes
scripts/
  hash-password.mjs    npm run hash-password -- "password" → ADMIN_PASSWORD_HASH (optional alternative to ADMIN_PASSWORD)
```

## Customising

- **Convene steps, time needed and spot count**: `CONVENE` and `ASSESSMENT` in `lib/packages.js`; the live cap is `ASSESSMENT_CAP`.
- **Package prices, line items and the recommendation rule**: `lib/packages.js` (prices are drafts until agreed with FreshEyes).
- **FreshEyes logo**: drop `fresheyes-logo.png` into `public/` and rebuild; otherwise the report shows the text "FreshEyes".
- **Connected apps and volume rules**: `APPS`, `VOLUMES` and the `v` field of `LIB` in `lib/engine.js`.
- **Automations, hours and costs**: edit `LIB` in `lib/engine.js`.
- **Readiness scoring**: edit `localAnalyze` in `lib/engine.js`.
- **ROI assumptions** (52 weeks, 30% margin on extra revenue): edit `computeRoi` in `lib/engine.js`.
- **Claude instructions**: edit `buildPrompt` in `lib/engine.js`.
- **Colours and fonts**: edit the variables at the top of `app/globals.css`.

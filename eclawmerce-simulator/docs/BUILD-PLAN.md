# eclawmerce Simulator — complete build plan

Owner: AWAN (Ejaz Awan), co-founder of eclawmerce (eclawmerce.com, admin@eclawmerce.com). Partner on this offer: Justin, FreshEyes.

Work through the phases in order. After each phase: run `npm run build`, run the acceptance checklist (section 10), show AWAN what changed, and wait for the go-ahead before the next phase.

---

## 1. Business context

**Product.** The eclawmerce Simulator analyzes any business and shows: AI readiness, which automations to build first, how each workflow changes, the ROI, and a client-ready executive report. eclawmerce sells an AI Agent Management System: Claw HQ (AI office platform), Jarv-ish (meeting platform that turns meetings into agent tasks), the Approval Desk (humans approve agent actions) and Composio (app connections).

**The Convene offer (what this build is for).**
1. Offer Convene (a business group) members a free AI assessment valued at $10,000. First 10 members this quarter.
2. Stage 1, no logins (10 min): member fills in the intake; the simulator scores readiness, ranks automations and estimates ROI.
3. Stage 2, deep assessment (opt-in): member creates their own Composio account and connects key apps read-only; we map their tools, volumes and workflows.
4. Review call (60 min): FreshEyes leads, eclawmerce joins; present the report and Good / Better / Best options.
5. Member picks a package. Good can start through the 30-day Claw HQ pilot.

**Who does what / who bills what.**
| Area | eclawmerce | FreshEyes |
|---|---|---|
| Relationship and sales lead | Technical partner | Owns (proposed) |
| Stage 1 assessment | Runs the simulator, prepares the report | Sends invite, reviews findings |
| Composio onboarding | Walks member through read-only connections | — |
| Analysis and sizing | Maps tools/workflows, sizes packages | Adds strategy recommendations |
| Review call | Explains platform and build plan | Leads, presents strategy and options |
| Platform (Claw HQ, Jarv-ish, Approval Desk) | Provides and bills | — |
| Agent building and tech support | Builds, maintains, bills | — |
| Strategy and growth plan | — | Owns and bills |
| Customer-facing tasks | Agents do the work behind the scenes | Owns and bills |
| Invoicing | Invoices its own line items | Invoices its own line items |

The member sees ONE team and ONE proposal with two line items.

**Packages (DRAFT prices, USD — source of truth will be `lib/packages.js`).** Built on Full Claw HQ = $998/month.
| Package | Includes | eclawmerce setup (one-off) | eclawmerce monthly | FreshEyes monthly | First month | Monthly after |
|---|---|---|---|---|---|---|
| Good: Start | Claw HQ, Approval Desk, 1–2 quick-win workflows; monthly strategy check-in | 1,500 | 998 | 750 | 3,248 | 1,748 |
| Better: Grow | Claw HQ, Jarv-ish, 5–8 agents, app integrations, managed support; strategy + some customer-facing tasks | 4,000 | 1,998 (998 + 1,000 managed) | 2,000 | 7,998 | 3,998 |
| Best: Scale | Full AI office, custom agents, ongoing optimisation; FreshEyes runs strategy and customer-facing work | 7,500 | 3,498 (998 + 2,500 managed) | 4,500 | 15,498 | 7,998 |

Notes to show with packages: AI usage is billed by OpenRouter directly to the member's own account with a spending limit they set; Composio starts on its free plan. Claw HQ 30-day pilot: $499 until Dec 31 2026, $998 from Jan 1 (eclawmerce.com/pages/clawhq-pilot).

**What the $10,000 assessment includes.**
| Deliverable | Who | Value |
|---|---|---|
| AI readiness audit across six areas | eclawmerce | 1,500 |
| Map of connected tools, data and workflows (Composio, read-only) | eclawmerce | 2,500 |
| Ranked automation roadmap with hours saved and ROI per automation | eclawmerce | 2,500 |
| 60-minute strategy session | FreshEyes | 1,500 |
| Executive report with Good / Better / Best proposal and 90-day plan | Both | 2,000 |
| Total | | 10,000 |

Terms: first 10 Convene members this quarter; member owns the Composio account and can revoke access any time; read-only access; data deleted within 30 days unless they become a client; NDA on request; members in healthcare keep patient data out of the assessment.

---

## 2. Existing functionality — MUST KEEP (regression list)

**Form (left column)**
- Fields: Website, Business name, Industry (8 options: E-commerce, Medical practice / billing, Professional services, Home services / contractor, Restaurant / hospitality, Real estate, SaaS / tech, Other local business), Employees, Staff cost/hour ($), Monthly revenue ($, optional), "What the business and website do" (paste homepage text), "Biggest time sinks / pain points", "Already in use" chips (CRM, Email marketing, Website chat, Online booking, Help desk, Accounting software, Online checkout, Social scheduling, Written SOPs), Team comfort (low / med / high).
- Buttons: **Analyze with Claude** (POST /api/analyze; label becomes "Analyze" when no API key) and **Quick estimate** (local rules, no network). Live status line with elapsed seconds while Claude runs.
- If Claude fails, is rate-limited or has no key → falls back to Quick estimate and says why.

**Analysis engine (`lib/engine.js`)**
- 15-automation library with hours, setup cost, monthly cost, impact, effort, revenue lift, before/after text, industry filter, pain keywords, "already owned" tool.
- Scaling by employees (sqrt(emp/5), clamped 0.6–4); owned tool cuts hours 55% and impact by 2; pain-keyword match adds 25% hours and +1 impact. Top 8 by score = impact×2 − effort + hours/2.
- Readiness: six dimensions (Digital presence, Customer interaction, Operations, Data & CRM, Marketing automation, Team & process), each 5–95 with a note; overall = average; levels Early stage <40, Emerging <60, Ready <80, Advanced.
- Quadrants: Quick win (impact ≥7, effort ≤4), Strategic bet (impact ≥7, effort >4), Fill-in (impact <7, effort ≤4), Later.
- ROI: hours×adoption; labour = hours×rate×52; revenue upside = monthly revenue×12×min(10%, Σlift)×adoption×30% margin; setup = Σsetup×scale; tools = Σmonthly×12; net = labour + upside − tools; payback months, 12-month ROI, 3-year net.
- Claude prompt returns JSON (summary, six readiness scores with notes, 6–8 opportunities, risks); `sanitizeAnalysis` clamps every number and string and fills gaps from the local result. Needs ≥3 opportunities.
- 90-day roadmap: days 1–30 quick wins, 31–60 strategic bets, 61–90 the rest.

**Results (right column)**
- Source tag: "Analysis by Claude" or "Quick estimate · built-in rules"; "Sample business (made up)" note while the sample (Northside Family Dental) is shown.
- Tabs with URL hash routing (#readiness, #priorities, #transformation, #roi, #report):
  - Readiness: huge overall score, level tag, summary text, six bars with notes (low scores highlighted).
  - Priorities: impact × effort SVG matrix (numbered dots, quick-win zone shaded, overlap offset), legend, table (#, automation + area/impact/effort, type, hrs/wk, setup, tools/mo).
  - Transformation: today vs with eclawmerce per workflow, hours saved at adoption, total row, KPIs (FTE freed, hours back per year, revenue lift assumed).
  - ROI: sliders Adoption (20–100%), Setup cost scale (0.5–2×), Count revenue upside checkbox; KPIs (net yearly gain, setup, payback, 12-month ROI, 3-year net); breakdown line; 36-month cumulative chart with payback marker; formula note.
  - Executive report: Print / save as PDF (window.print with print CSS showing only the report), Copy report text; sections Summary, Readiness, Recommended automations, Financial impact, 90-day roadmap, Risks & assumptions; branded header with date.
- Last analysis, inputs and slider settings saved in localStorage and restored on load.
- Responsive: stacks under 980px; tables become labelled stacks under 600px; light and dark mode; print styles.

**Brand (keep and extend)**
- Logo: claw mark (blue gradient) + "eclawmerce" wordmark, always lowercase. Files in `public/`.
- Colours: ink navy `#121828`, gradient `#5DC1F5 → #2D6BF4` (135deg), accent `#2D6BF4` (dark mode `#5DC1F5`), soft `#EEF4FF`, line `#D9E1EE`, muted `#5A6478`, warning `#F59E0B`. Dark background `#0B1020`.
- Font: Inter (next/font), headings 800 weight with tight letter-spacing. Rounded inputs/buttons (10px), pill chips/tags, 14px card radius, gradient top bar and primary buttons.
- Taglines from eclawmerce.com: "Agents don't make money. Managed agents do." / "Agents do the work. Humans stay accountable."
- Contact: www.eclawmerce.com · admin@eclawmerce.com · Office No 202, Paris Business Center, Soan Gardens, Islamabad.

---

## 3. Phase 0 — Health check
1. `npm install`, then `npm run build`; fix any build or lint errors.
2. Confirm `next` is a patched 15.x (≥15.5.31) and React 19.x; run `npm audit` and fix only non-breaking issues.
3. Run the app and walk through every item in section 2. Report anything broken before starting Phase 1.

## 4. Phase 1 — Packages, pricing and the partner split
1. Create `lib/packages.js` with the three packages from section 1 (name, tagline, includes list, eclawmerce setup, eclawmerce monthly with platform + managed split, FreshEyes monthly), the pilot price/date, pass-through notes, and the $10,000 deliverables table + terms. Export helpers for first-month and monthly totals.
2. Recommend a package from the analysis: Good if total hours saved/week < 20 or ≤3 opportunities; Best if hours ≥ 60 or employees ≥ 50; otherwise Better. Keep the rule in `lib/packages.js`, easy to edit.
3. New tab **Proposal** (#proposal) between ROI and Executive report: three cards side by side (stack on mobile), recommended one highlighted with the gradient; each shows includes, eclawmerce line items, FreshEyes line items, first month, monthly after, and payback using that package's costs vs the analysis net gain.
4. Executive report: add "Your options" section (three packages, two line items each, recommended marked) and "Assessment deliverables" (the $10,000 table + terms).
5. Copy-report text includes the new sections.

## 5. Phase 2 — Co-branding and report polish
1. Report header: eclawmerce logo + "in partnership with FreshEyes". Use `public/fresheyes-logo.png` if present, otherwise the text "FreshEyes". AWAN will supply the logo.
2. Report footer: eclawmerce contact line and tagline. Page breaks so each major section starts cleanly when printed (A4 and Letter). Print shows the gradient bar (print-color-adjust: exact).
3. Add a cover block: business name, website, industry, staff, date, "Prepared for <business> by eclawmerce × FreshEyes".

## 6. Phase 3 — Stage 2 deep assessment (connected apps)
1. Add a "Connected apps (Stage 2)" section to the form, collapsed by default: checkbox list of common apps (Gmail, Outlook, Google Calendar, Google Drive, Slack, Microsoft Teams, HubSpot, Salesforce, Pipedrive, QuickBooks, Xero, Stripe, Shopify, WooCommerce, Calendly, Zendesk, Intercom, Instagram, Facebook, LinkedIn) and optional monthly volumes (emails/week, new leads/month, invoices/month, support tickets/week, orders/month, appointments/week).
2. Feed apps and volumes into both engines: local rules raise/lower hours for matching automations (volumes override the employee-based estimate when given); the Claude prompt includes them.
3. Add a "Data map" block to the report: apps connected, what each is used for, automation opportunities per app.
4. Optional live Composio integration behind `COMPOSIO_API_KEY`: a server route that lists a member's connected accounts (read-only) to pre-fill the checklist. CHECK THE CURRENT COMPOSIO API DOCS FIRST — do not guess endpoints or SDK names. If the key is absent, the manual checklist is used. Never store or log member tokens.
5. A member-facing guide page `/connect` explaining how to create their own Composio account and connect apps read-only, and how to revoke access.

## 7. Phase 4 — Saved assessments, login and safety
1. Storage: save each assessment (inputs, result, slider settings, chosen package, created date, status: Draft / Shared / Proposal sent / Won / Lost). Use a hosted Postgres (Neon or Supabase) via `DATABASE_URL`; ask AWAN which before coding. Keep localStorage as an offline fallback.
2. Pages: `/assessments` (list, search, status filter), `/assessments/[id]` (the full simulator view), `/r/[token]` (read-only client report link with an unguessable token, no login).
3. Login for the internal pages: simple email + password from env (`ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`) via middleware and an httpOnly session cookie, or NextAuth if AWAN prefers. `/api/analyze` requires login.
4. Rate limit `/api/analyze` (e.g. 20 per hour per user) and cap input sizes (already done in `normalizeInput`).

## 8. Phase 5 — Convene landing page
1. `/convene`: hero ("Free AI assessment for Convene members — valued at $10,000"), the five deliverables, how it works (the 5 steps), spots left (from `ASSESSMENT_CAP` minus assessments created this quarter), the terms, FAQ (data access, what it costs afterwards, time needed), and a CTA.
2. CTA: Stage 1 intake form (same fields as the simulator, member-friendly wording) → creates a Draft assessment, shows the member their readiness score and top 3 automations, and offers booking the review call at https://calendly.com/eclawmerce.
3. Email notification to admin@eclawmerce.com on each new intake (use Resend or similar via env; ask first).
4. `/privacy-assessment`: plain-language data-handling note (read-only, member-owned Composio, 30-day deletion, NDA on request, no patient data).

## 9. Phase 6 — Deploy
1. Ask AWAN for permission, then create a private GitHub repo `eclawmerce-simulator` and push.
2. Vercel: import the repo, set env vars (`ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD_HASH`, `COMPOSIO_API_KEY` if used, `ASSESSMENT_CAP`), deploy.
3. Custom domain: `simulator.eclawmerce.com` (CNAME to Vercel). Give AWAN the exact DNS record to add.
4. Smoke-test the live site with the checklist below.

## 10. Acceptance checklist (run after every phase)
- [ ] `npm run build` passes with no errors.
- [ ] Every item in section 2 still works (form, both analyze buttons, fallback, all tabs, hash routing, sliders, charts, print, copy, localStorage restore, mobile layout, dark mode).
- [ ] Quick estimate works with no API key and no internet.
- [ ] Claude analysis works with a key; a bad key shows a clear message and falls back.
- [ ] Numbers match: proposal totals = sum of line items; report numbers = tab numbers.
- [ ] Printed report: logo, gradient bar, no cut tables, no app chrome.
- [ ] No secret appears in client code, logs or the repo.

## 11. Open decisions (ask AWAN; do not decide alone)
- Final package prices and each company's share (drafts above).
- Whether FreshEyes is the front door; referral/revenue share.
- Database provider; email provider; whether to integrate Composio live or keep the manual checklist.
- FreshEyes logo file.

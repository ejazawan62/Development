# eclawmerce Simulator — notes for Claude Code

Read `docs/BUILD-PLAN.md` before changing anything. It is the full spec: what exists (must not break), the brand, and the phased work still to do.

## Project
- Next.js 15 (App Router, JavaScript, no TypeScript) + React 19. No UI library; all styles in `app/globals.css`.
- `lib/engine.js` = all business logic (automation library, readiness scoring, ROI maths, Claude prompt, sanitizer). Keep logic here, not in components.
- `app/api/analyze/route.js` = server route that calls the Claude Messages API with `ANTHROPIC_API_KEY` (never expose the key to the browser).
- `components/Simulator.jsx` = form (incl. Stage 2 connected apps) + tabs (Readiness, Priorities, Transformation, ROI, Proposal, Executive report). `lib/packages.js` = packages, prices, recommendation rule, assessment deliverables, brand details. `app/connect/page.js` = member guide. `components/Charts.jsx` = SVG impact/effort matrix and ROI payback chart.
- Phase 4: Neon Postgres via `DATABASE_URL` using the `pg` driver (`lib/db.js`, tables auto-created). Login = `ADMIN_EMAIL` + `ADMIN_PASSWORD` (plain, Vercel Sensitive var; wins if both set) or `ADMIN_PASSWORD_HASH` (scrypt, `npm run hash-password`), signed httpOnly cookie (`lib/session.js`), enforced in `middleware.js` and again in API routes. Public routes: `/login`, `/signup`, `/connect`, `/r/[token]`, `/api/auth/*`.
- Accounts: anyone can sign up at `/signup` (`users` table, scrypt hashes; `SIGNUP_ENABLED=false` closes it). `lib/access.js`: the `ADMIN_EMAIL` account (or `local` in dev) is admin and sees all assessments; other users see only rows where `created_by` is their email (list, detail page and API all check this).
- Phase 5: public `/convene` (+ `components/ConveneIntake.jsx`) and `/privacy-assessment`; `/api/intake` scores with local rules only, saves `source='convene'` Drafts, emails via Resend (`lib/email.js`, `RESEND_API_KEY`). Spots = `ASSESSMENT_CAP` − Convene intakes this quarter.
- Lite Assessment: public `/lite` (`components/LiteFunnel.jsx`) → `/api/lite/scan` (`lib/lite-scan.js` reads the site with SSRF guards; `lib/lite.js` scores it with `PLAYBOOK`/`liteScore` in `lib/engine.js`; result waits in `lite_scans`) → `/api/lite/claim` (name + email → assessment with `source='lite'`, `lite` jsonb, emails via `sendLiteEmails`) → `/r/[token]` renders `components/LiteReport.jsx` when `lite` is set. Copy and compare table in `LITE` (`lib/packages.js`). `LITE_ALLOW_PRIVATE=true` is for local tests only.
- Assessments can be deleted (`DELETE /api/assessments/[id]`, owner or admin; `components/DeleteAssessment.jsx`). Home page has Clear all. Public pages show "Back to simulator" when logged in (`SiteHeader` `user` prop).
- Brand assets: `public/eclawmerce-logo.png` (full logo), `public/eclawmerce-mark.png` (claw mark), `app/icon.png` (favicon).

## Commands (Windows, run in the project folder)
- `npm install` · `npm run dev` (http://localhost:3000) · `npm run build` · `npm start`
- The owner's PC has Windows Smart App Control: downloaded `.bat`/`.ps1` scripts are blocked. Never ask them to run a script file; use npm commands.
- Node v26 is installed. Next must stay on a patched 15.x (>= 15.5.31 is installed). Never run `npm audit fix --force`.

## Rules
- Do not remove any feature listed under "Existing functionality" in the build plan. Run the acceptance checklist after each phase.
- Every user-facing number must come from `lib/engine.js` or `lib/packages.js`, never hard-coded in JSX.
- Escape nothing by hand: render text through React. Never use `dangerouslySetInnerHTML` with model or user text.
- Secrets only in `.env.local` (local) and Vercel env vars (live). `.env*.local` is git-ignored.
- Prices in `lib/packages.js` are drafts until AWAN and Justin (FreshEyes) agree them; keep them in that one file.
- Ask before: deleting files, changing prices, pushing to GitHub, or deploying.

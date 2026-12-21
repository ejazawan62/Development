# Deploying to Vercel (Phase 6)

Everything here is done in your browser. No scripts to run.

## 1. Import the repo
1. Go to https://vercel.com/new and sign in with GitHub.
2. Import **ejazawan62/eclawmerce-simulator**. If it isn't listed, click "Adjust GitHub App permissions" and give Vercel access to this repo.
3. Keep the defaults (Framework: Next.js). Don't deploy yet: add the environment variables first.

## 2. Environment variables
In the import screen (or later under **Settings → Environment Variables**), add:

| Name | Value | Needed for |
|---|---|---|
| `ADMIN_EMAIL` | your login email | Login (required: the site stays locked without it) |
| `ADMIN_PASSWORD` | your login password (tick **Sensitive**) | Login (required, or use `ADMIN_PASSWORD_HASH` instead) |
| `ADMIN_PASSWORD_HASH` | optional: output of `npm run hash-password -- "your password"`, copied from `ADMIN_PASSWORD_HASH.txt` | Login without storing the password itself |
| `DATABASE_URL` | Neon connection string (`postgresql://…?sslmode=require`) | Saved assessments, client links, Convene intakes |
| `ANTHROPIC_API_KEY` | from console.anthropic.com | "Analyze with Claude" |
| `RESEND_API_KEY` | from resend.com | Intake email alerts |
| `EMAIL_FROM` | e.g. `eclawmerce Simulator <simulator@eclawmerce.com>` (domain verified in Resend) | Intake email alerts |
| `ASSESSMENT_CAP` | `10` | Convene spots per quarter (optional, default 10) |
| `ANTHROPIC_MODEL` | optional | Claude model (default in `.env.example`) |
| `NOTIFY_EMAIL` | optional, default admin@eclawmerce.com; several addresses separated by commas | Who gets intake and lead alerts, and replies to the visitor report email |
| `SESSION_SECRET` | optional long random string | Signs login cookies |
| `LITE_DAILY_LIMIT` | optional, default 500 | Lite Assessment scans per day (all visitors) |
| `SIGNUP_ENABLED` | optional, default on; `false` closes `/signup` | Self-service accounts |
| `EXTRA_ADMIN_EMAILS` | optional, comma-separated; add only after that person has signed up | More admins with full access |
| `ANALYZE_LIMIT_PER_HOUR` | optional, default 20 | Claude analyses per user per hour |

Tip: under **Storage → Connect Database**, Vercel's Neon integration can create the database and fill in `DATABASE_URL` for you. Tables are created automatically on first use.

Then click **Deploy**. Changing an environment variable later needs a redeploy (Deployments → ⋯ → Redeploy).

## 3. Custom domain: simulator.eclawmerce.com
1. In the project: **Settings → Domains → Add**, enter `simulator.eclawmerce.com`.
2. Vercel shows the DNS record to add. It is a **CNAME** record:
   - Type: `CNAME`
   - Name / Host: `simulator`
   - Value / Target: the exact value Vercel shows (often `cname.vercel-dns.com`)
3. Add it where eclawmerce.com's DNS is managed (your domain registrar or Cloudflare). If you use Cloudflare, set the record to **DNS only** (grey cloud).
4. Vercel issues the HTTPS certificate automatically once the record is live (usually minutes, sometimes up to a few hours).

## 4. Smoke test (after each deploy)
- [ ] `/` redirects to `/login`; logging in works; Log out works.
- [ ] Quick estimate works; Analyze with Claude works (or says clearly why not and falls back).
- [ ] All tabs, the ROI sliders, Proposal cards, Print / save as PDF, Copy report text.
- [ ] Save assessment → appears in `/assessments`; change status → Save changes; Copy client link opens the report in a private window without login.
- [ ] `/convene` shows the right number of spots; a test intake shows the score and top 3, appears in `/assessments` tagged Convene, and the alert email arrives.
- [ ] `/connect` and `/privacy-assessment` open without login.
- [ ] Test intakes use up this quarter's Convene spots. The app has no delete button yet; to remove a test, open Neon's **SQL Editor** and run `DELETE FROM assessments WHERE name = 'Your test business';`

Every push to `main` redeploys automatically.

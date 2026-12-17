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

The last analysis is saved in the browser (localStorage).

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

1. Push the folder to a new **private** GitHub repo:
   ```bash
   git init && git add . && git commit -m "Eclawmerce Simulator"
   git branch -M main
   git remote add origin https://github.com/<you>/eclawmerce-simulator.git
   git push -u origin main
   ```
2. Go to https://vercel.com/new, import the repo, and keep the defaults (Next.js is detected automatically).
3. Under **Environment Variables**, add `ANTHROPIC_API_KEY` (and optionally `ANTHROPIC_MODEL`).
4. Click **Deploy**. You'll get a `*.vercel.app` link, and you can attach your own domain (for example `simulator.eclawmerce.com`) under **Settings → Domains**.

Every push to `main` redeploys automatically.

> Once it's public, anyone with the link can use your API key through the Analyze button. Before sharing widely, add a login or a rate limit. You can also leave the key out and use the Quick estimate only.

## Project structure

```
app/
  layout.js            fonts and page shell
  page.js              home page → Simulator (shows the FreshEyes logo if public/fresheyes-logo.png exists)
  connect/page.js      member guide: connect apps read-only through Composio, and revoke
  globals.css          all styles (light/dark, mobile, print)
  api/analyze/route.js server route that calls the Claude API (key stays on the server)
components/
  Simulator.jsx        form, tabs, readiness/priorities/transformation/ROI/report views
  Charts.jsx           impact-effort matrix and ROI payback chart (SVG)
lib/
  engine.js            automation library, Stage 2 apps and volumes, scoring rules, ROI maths, Claude prompt + sanitizer
  packages.js          packages and prices (DRAFT), recommendation rule, pilot, $10,000 assessment, brand/contact
```

## Customising

- **Package prices, line items and the recommendation rule**: `lib/packages.js` (prices are drafts until agreed with FreshEyes).
- **FreshEyes logo**: drop `fresheyes-logo.png` into `public/` and rebuild; otherwise the report shows the text "FreshEyes".
- **Connected apps and volume rules**: `APPS`, `VOLUMES` and the `v` field of `LIB` in `lib/engine.js`.
- **Automations, hours and costs**: edit `LIB` in `lib/engine.js`.
- **Readiness scoring**: edit `localAnalyze` in `lib/engine.js`.
- **ROI assumptions** (52 weeks, 30% margin on extra revenue): edit `computeRoi` in `lib/engine.js`.
- **Claude instructions**: edit `buildPrompt` in `lib/engine.js`.
- **Colours and fonts**: edit the variables at the top of `app/globals.css`.

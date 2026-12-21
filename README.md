# Stronger After 40 — Your Personal Fitness & Learning Companion

A complete, multi-user fitness, nutrition, recovery and education platform for adults aged 40 and above, built from the original **Stronger After 40 — The Complete No-Gym Edition** material (book, workbook labs, videos, comics, stories and the planner toolkit).

Built with **Next.js App Router · React 19 · TypeScript · Tailwind CSS · shadcn/ui · Clerk · Neon PostgreSQL · Drizzle ORM**, deployable to **Vercel** in under an hour — including for someone who has never deployed a web app before.

---

## Table of contents

- [What you get](#what-you-get)
- [Quick overview of the deployment](#quick-overview-of-the-deployment)
- [Step 1 — Extract the ZIP](#step-1--extract-the-zip)
- [Step 2 — Create a GitHub repository](#step-2--create-a-github-repository)
- [Step 3 — Create a Neon PostgreSQL database](#step-3--create-a-neon-postgresql-database)
- [Step 4 — Create a Clerk application](#step-4--create-a-clerk-application)
- [Step 5 — Configure your local environment](#step-5--configure-your-local-environment)
- [Step 6 — Deploy to Vercel](#step-6--deploy-to-vercel)
- [Step 7 — Initialise the database](#step-7--initialise-the-database)
- [Step 8 — Configure Clerk for production](#step-8--configure-clerk-for-production)
- [Step 9 — Test the live application](#step-9--test-the-live-application)
- [Step 10 — Future updates](#step-10--future-updates)
- [Troubleshooting](#troubleshooting)
- [Local development & testing](#local-development--testing)
- [Free-tier limits, honestly stated](#free-tier-limits-honestly-stated)

---

## What you get

| Module | What it does |
| --- | --- |
| Personal dashboard | Goals, today's workout, weekly completion, protein snapshot, journey position |
| Fitness assessment | Guided 6-step onboarding; editable any time; explicitly not a medical tool |
| Training planner | 4/8/12-week plans generated from your assessment, every week validated by the original schedule validator (`E_STRENGTH_CONSECUTIVE`, `W_TOO_MUCH_HARD`, …) |
| Guided workouts | Per-exercise check-off, sets/tempo/rest, narrated form videos, traffic-light cues, RPE logging |
| Progress tracking | Weight, measurements, resting HR, milestones, consistency charts |
| Nutrition & protein | The original protein calculator (1.2–1.6 g/kg, 25–40 g per meal), daily logging, food reference, hand method |
| Recovery | Daily habit tracker (sleep, water, mobility, balance, wind-down), recovery-day checklist, weekly targets |
| Six learning academies | The full book + workbook labs + videos + comics + stories as structured lessons with knowledge-check quizzes and progress tracking |
| 12-week journey | Week-by-week objectives, tasks, habits, reflections and checkpoints |
| FormForge 3D | The original React Three Fiber Chair-to-Stand tempo game |
| AI study assistant | Optional, off unless you configure a provider; server-side only, rate-limited |
| Data ownership | Data export (JSON) and full account deletion in Settings |

## Quick overview of the deployment

1. Extract the ZIP.
2. Push the project to a GitHub repository.
3. Create a free Neon PostgreSQL database (you get a connection string).
4. Create a free Clerk application (you get two keys).
5. Import the GitHub repo into Vercel and paste the keys + connection string.
6. Run the database migration + seed commands once against Neon.
7. Switch Clerk to production keys for your live domain.
8. Test everything with the checklist.

Everything below walks through each step in full detail.

---

## Step 1 — Extract the ZIP

**Windows:** right-click `stronger-after-40-vercel.zip` → *Extract All…* → choose a folder you can find again (for example `C:\Users\you\Projects\`) → *Extract*.

**macOS:** double-click the ZIP in Finder → it creates a folder next to it.

Inside, the **project root** is the `stronger-after-40/` folder — the one containing `package.json`, `README.md` (this file), `src/`, `public/` and `drizzle/`. Everything happens from that folder.

> Do **not** delete `package-lock.json` — it guarantees the exact tested dependency versions install on your machine and on Vercel.

## Step 2 — Create a GitHub repository

**Option A — web upload (no command line):**

1. Go to [github.com](https://github.com) and sign in (a free account is fine).
2. Click the **+** in the top-right corner → **New repository**.
3. Repository name: `stronger-after-40` (or anything you like).
4. Visibility: **Private** is recommended — the code works either way, but private keeps your project yours. There is **no secret inside the project files**, so Public is also safe if you want to share it.
5. Leave "Add a README" **unchecked** (the project already has one). Click **Create repository**.
6. On the next page click **uploading an existing file**, then drag the *contents* of the `stronger-after-40` folder (not the folder itself) into the browser. Wait for all files to upload (there are ~250, including book PDFs — it may take a few minutes).
7. Click **Commit changes**. When the file list appears, confirm you can see `package.json`, `src/`, `public/content/` and `drizzle/`.

**Option B — command line Git:**

```bash
cd path/to/stronger-after-40
git init
git add .
git commit -m "Stronger After 40 — initial deployment"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/stronger-after-40.git
git push -u origin main
```

Refresh the GitHub page — the files should all be listed.

> Never paste real keys into GitHub. All secrets live in Vercel/Clerk/Neon dashboards, entered in Step 6.

## Step 3 — Create a Neon PostgreSQL database

1. Go to [neon.com](https://neon.com) → **Sign up** (free; GitHub sign-in works).
2. After sign-in you land on your **Projects** page. Click **Create project** (or **New project**).
3. Project name: `stronger-after-40`. Postgres version: the default is fine. Cloud region: pick the one nearest you (or your users). Click **Create project**.
4. Neon shows a **Connection string** panel immediately. Make sure the toggle **Pooled connection** (also called *pooled connection string*, containing `-pooler` in the hostname) is **on** for the app.
5. Click **Copy**. It looks like:
   ```
   postgresql://USER:PASSWORD@EP-NAME-pooler.REGION.aws.neon.tech/neondb?sslmode=require
   ```
6. **Keep it private.** This string is the full access to your database. Do not email it, do not put it in GitHub, do not paste it into chat. You will paste it into Vercel (Step 6) and your local `.env.local` (Step 5) only.

> You can always re-copy it later: Neon dashboard → your project → **Dashboard** → *Connection string* / **Connect** button. Full details in [`DATABASE.md`](./DATABASE.md).

## Step 4 — Create a Clerk application

1. Go to [clerk.com](https://clerk.com) → **Sign up** (free; GitHub sign-in works).
2. Click **Create application** (or **Add application**). Name: `Stronger After 40`.
3. Sign-in options: tick **Email address** + **Password** (this is what this guide and the E2E checklist use; Google/other social logins can be added later in the Clerk dashboard under sign-in configuration). Click **Create application**.
4. Clerk opens the API keys page automatically. Copy the two values shown under **API keys**:
   - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` — starts with `pk_test_…` — safe for browsers.
   - `CLERK_SECRET_KEY` — starts with `sk_test_…` — **server-only secret**. Never put it in any file that ships to the browser or into Git.
5. **Development vs production:** while you follow this guide, the `pk_test_`/`sk_test_` pair is your *development* credential set and works on `localhost` and on Vercel's `*.vercel.app` preview URLs. In Step 8 you generate a separate *production* pair (`pk_live_`/`sk_live_`) bound to your real domain.
6. Local configuration: in the project folder, copy `.env.example` to `.env.local` and paste your keys (next step).

## Step 5 — Configure your local environment

In the project folder:

```bash
cp .env.example .env.local    # macOS/Linux
copy .env.example .env.local  # Windows
```

Open `.env.local` and fill in:

```
DATABASE_URL="postgresql://…neon.tech/neondb?sslmode=require"     ← from Step 3
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_test_…"                     ← from Step 4
CLERK_SECRET_KEY="sk_test_…"                                      ← from Step 4
NEXT_PUBLIC_CLERK_SIGN_IN_URL="/sign-in"
NEXT_PUBLIC_CLERK_SIGN_UP_URL="/sign-up"
NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL="/dashboard"
NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL="/assessment"
```

Optional: `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL` enable the AI study assistant. Leave them empty to keep the assistant switched off — everything else works without it.

Test locally (optional but recommended before deploying):

```bash
npm install
npm run dev
```

Open `http://localhost:3000` — the landing page should load, and sign-up should show Clerk's sign-up card. Stop with `Ctrl+C`.

> `.env.local` is listed in `.gitignore` and is **excluded from the ZIP** — it never leaves your machine.

## Step 6 — Deploy to Vercel

1. Go to [vercel.com](https://vercel.com) → **Sign up** with your GitHub account (free *Hobby* plan).
2. Click **Add New… → Project**. Find your `stronger-after-40` repository and click **Import**.
3. Framework preset: Vercel detects **Next.js** automatically. Do not change build settings — the defaults (`npm run build`) are correct.
4. Open **Environment Variables** and add each variable below (name → value). Copy the *names exactly*:

   | Name | Value | Notes |
   | --- | --- | --- |
   | `DATABASE_URL` | your Neon pooled connection string | from Step 3 |
   | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | `pk_test_…` | from Step 4 |
   | `CLERK_SECRET_KEY` | `sk_test_…` | from Step 4 |
   | `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | `/sign-in` | fixed value |
   | `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | `/sign-up` | fixed value |
   | `NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL` | `/dashboard` | fixed value |
   | `NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL` | `/assessment` | fixed value |

5. Click **Deploy**. The first build takes 2–4 minutes.
6. When it finishes, click **Build Logs** if anything looks wrong (see [Troubleshooting](#troubleshooting)), otherwise click the generated URL (e.g. `https://stronger-after-40.vercel.app`) to open your live app.
7. Click **Deployments** in the project menu any time to see build and deployment logs.

> The first deploy works with development (`pk_test_`) credentials on the `*.vercel.app` domain. Step 8 upgrades this to production credentials.

## Step 7 — Initialise the database

The Vercel deployment does not create the database tables — you run two one-time commands from your computer. They connect to Neon using the `DATABASE_URL` in your local `.env.local`.

```bash
# one-time: create all 22 tables from the committed migration
npm run db:migrate

# one-time: fill the exercise library, academies, courses, lessons and quizzes
npm run db:seed
```

**Confirm it worked:**

- `db:migrate` prints that the migration was applied (or "already applied" if re-run) and exits 0.
- `db:seed` prints counts like `exercises: 30, academies: 6, lessons: 27, quizzes: 27 — seed complete — user data untouched`.
- In the Neon dashboard → your project → **Tables** (sidebar), you should see `academies`, `courses`, `lessons`, `quizzes`, `exercises`, `profiles`, `workout_sessions` and their sibling tables, with rows in the content tables.

The seed is **idempotent**: re-running it refreshes content and never touches user data. Re-run it after you update the app's content files.

> If you create a *new* Neon project later, just run these two commands again against its connection string. Full schema documentation in [`DATABASE.md`](./DATABASE.md).

## Step 8 — Configure Clerk for production

Until now the app uses Clerk **development** credentials. For your real domain, Clerk requires **production** keys:

1. In the Clerk dashboard, open your application → **Configure** → **Domains**.
2. Add your production domain: the `*.vercel.app` URL from Step 6, and your own domain later if you add one (e.g. `strongerafter40.com`). Clerk may ask you to verify domain ownership with a DNS record for custom domains.
3. Go to **API keys** and switch the key-type toggle from *Development* to **Production**. Copy the new `pk_live_…` publishable key and `sk_live_…` secret key.
4. In Vercel → your project → **Settings → Environment Variables**: update `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` to the `_live_` values (replace the old ones; use the *Production* environment scope).
5. **Redeploy**: Vercel → *Deployments* → newest deployment → **⋯** → **Redeploy** (environment variables only apply after a redeploy).
6. **Verify on the live domain:**
   - Open the site → **Get started** → create a real account → you should land on `/assessment`.
   - Sign out (top-right avatar) → sign back in → the dashboard should show.
   - The avatar menu → *Manage account* opens Clerk's profile page where users can change email/password (account recovery is handled there).

> Production keys do **not** work on `localhost`; keep the development keys in `.env.local` for local work. Never commit either pair to Git.

## Step 9 — Test the live application

Run through this checklist on your deployed URL:

- [ ] Register a new account (email + password) → you land on the assessment.
- [ ] Log out → log back in → the dashboard shows your data again.
- [ ] Complete the fitness assessment (all six steps) → **Save assessment**.
- [ ] On *My Training Plan* → **Generate my training plan** → a week-by-week plan appears.
- [ ] Open *Workouts* → open the next guided session → tick exercises → **Complete session**.
- [ ] *Nutrition & Protein* → enter weight → **Save as my target** → log a protein entry.
- [ ] *Progress* → log a weight measurement → the chart draws a point.
- [ ] *Learning Academies* → open any lesson → answer the knowledge check → progress badge updates.
- [ ] *Recovery* → tick today's habits → the history table updates.
- [ ] *12-Week Journey* → tick a task → the week fills in.
- [ ] *Settings* → **Export my data (JSON)** → a file downloads containing your records.
- [ ] Log out. Register a **second** account with a different email.
- [ ] The second account's dashboard shows no data from the first (no plan, no measurements, no protein logs).
- [ ] (Optional but recommended) In the first account again, confirm its data is intact — accounts are fully independent.

Automated versions of the isolation guarantee live in `tests/isolation.test.ts` (39 automated tests total; see [Local development & testing](#local-development--testing)).

## Step 10 — Future updates

1. Make changes locally and check them with `npm run dev`.
2. Commit and push:

   ```bash
   git add .
   git commit -m "Describe your change"
   git push
   ```

3. Vercel detects the push and **deploys automatically**. Watch *Deployments*; when it says *Ready*, the change is live.
4. If the change touched `src/lib/db/schema.ts` (database shape), also run locally:

   ```bash
   npm run db:generate   # creates a new SQL migration in drizzle/
   git add drizzle && git commit && git push   # ship the migration with the code
   npm run db:migrate    # apply it to your Neon database
   ```

   Migrations apply incrementally and are never destructive by default — read the generated SQL in `drizzle/` before applying anything unusual.

## Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Vercel build fails with `DATABASE_URL is not set` | Missing env var | Add every variable from the Step 6 table; redeploy. |
| Build or runtime error mentioning `publishableKey` | Clerk key missing or misspelled | Check `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` exactly; redeploy. |
| "Clerk: … production instance" error on the live site | Production domain not added in Clerk, or still using `pk_test_` keys | Do Step 8 fully (domain + `_live_` keys + redeploy). |
| Sign-in loop on the live domain | Clerk domain mismatch | In Clerk → Domains, add the exact URL you are visiting (including `https://`). |
| Pages load but every query errors | Database not initialised, or wrong connection string | Run `npm run db:migrate` and `npm run db:seed` locally with the same `DATABASE_URL` you gave Vercel. |
| Neon connection errors / TLS errors | Direct (non-pooled) string, or password with special characters unquoted | Re-copy the **pooled** connection string from Neon; make sure `sslmode=require` is present. |
| `git push` rejected | Repo created with an initial README | `git pull --rebase origin main` then `git push`, or start over without the initial README. |
| Upload to GitHub is slow / times out | The repo includes ~28 MB of books/videos | Let it finish; GitHub handles files up to 100 MB. |
| Academies pages are empty | Seed not run | `npm run db:seed`. |
| AI assistant says "not configured" | Optional provider env vars unset | This is by design. Add `AI_BASE_URL`, `AI_API_KEY`, `AI_MODEL` in Vercel to enable it. |

## Local development & testing

```bash
npm install
npm run dev            # http://localhost:3000
npm run typecheck      # TypeScript, strict
npm run lint           # ESLint
npm run test           # 39 Vitest tests — planner engine, content integrity, and
                       # the multi-user data-isolation suite on a real Postgres
npm run test:e2e       # Playwright specs (public pages + auth journey; see below)
npm run db:generate    # new migration after schema.ts changes
npm run db:migrate     # apply migrations to your Neon database
npm run db:seed        # refresh shared content (idempotent)
npm run db:studio      # browse the database in Drizzle Studio
```

The isolation suite runs the **real** data-access layer against a bundled Postgres (PGlite) with the real migrations — it proves that user B cannot read or mutate user A's records without needing your Neon database.

`npm run test:e2e` needs a production build first (`npm run build`) and serves it locally. The public-page specs run without credentials; the multi-user spec activates only when you export `E2E_CLERK_EMAIL_A`/`E2E_CLERK_PASSWORD_A` (create those accounts in your Clerk dashboard first).

## Free-tier limits, honestly stated

No deployment can promise "free forever regardless of usage". The practical shape of the free tiers at the time of writing:

- **Vercel Hobby**: generous but rate-limited serverless function executions and bandwidth; one user seat; fair-use limits. A personal-scale audience fits comfortably; a viral spike would eventually require the Pro plan.
- **Neon Free**: one project, a fixed amount of storage (gigabytes, not terabytes) and compute hours; idle branches auto-suspend. Growth means the Scale plan.
- **Clerk Free**: a fixed monthly allowance of monthly active users (MAU) for development and production instances. A growing community eventually requires their Pro tier.
- **AI assistant**: whatever quota your chosen AI provider (OpenAI, Groq, OpenRouter, Ollama…) gives you; the app rate-limits each user to 30 messages/day to protect your quota. The feature is optional and off by default.

Plan for paid tiers when your community outgrows the free allowances — the application code does not change.

## Documentation map

- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — how the app is structured and why
- [`DATABASE.md`](./DATABASE.md) — schema, migrations and connection guidance
- [`SECURITY.md`](./SECURITY.md) — authentication, authorisation, data isolation, limits
- [`LICENSES.md`](./LICENSES.md) — dependency licences and third-party asset attribution
- [`.env.example`](./.env.example) — every environment variable, documented

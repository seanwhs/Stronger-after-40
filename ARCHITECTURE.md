# Architecture — Stronger After 40

This document explains how the application is structured, which parts were ported from the original repository, and why the main decisions were made. See `README.md` for deployment and `SECURITY.md` for the security model.

## Stack (and why)

| Layer | Choice | Rationale |
| --- | --- | --- |
| Framework | Next.js 16 (App Router, Turbopack) | Current stable release; server components + server actions give one codebase for UI and trusted logic. `cacheComponents` is deliberately left off in favour of the classic per-route dynamic model. |
| UI | React 19 + TypeScript | Matched stable pair (Clerk 7 supports `next ^16` and `react ~19.3`). |
| Styling | Tailwind CSS 4 | Utility-first with CSS-variable design tokens; shadcn/ui components live in-repo. |
| Components | shadcn/ui (`radix-nova` base, 35 components) | Open-source, accessible primitives whose source is vendored into `src/components/ui` — no paid kit, full customisation. The retired `form` wrapper was replaced by the current `field` component set. |
| Icons | lucide-react | FOSS, consistent with the shadcn preset. |
| Charts | recharts via the shadcn `chart` wrapper | FOSS line charts for progress/consistency data. |
| Auth | Clerk 7 | Explicitly authorised proprietary exception. Identity lives entirely in Clerk; the app never stores credentials. |
| Database | Neon PostgreSQL (serverless HTTP driver) | Statelessness fits Vercel functions; no pooling to manage at app scale. |
| ORM | Drizzle ORM + drizzle-kit | Typed schema-as-code, SQL migrations in `drizzle/`, first-class serverless support. |
| Validation | Zod 4 | One schema language across forms, server actions and DB-read validation. |
| Forms | React Hook Form + @hookform/resolvers | Current API, integrated with shadcn `field`. |
| Tests | Vitest (+ PGlite for integration) and Playwright | Fast unit/integration tests including a real-Postgres data-isolation suite; Playwright specs for browser journeys. |

All application dependencies are FOSS (MIT/Apache-2/ISC/BSD-class — see `LICENSES.md`). Clerk is the single authorised proprietary exception, and the app degrades gracefully without it being configured beyond the two required keys.

## Repository layout

```
src/
  proxy.ts                  Clerk middleware (Next 16 proxy convention) — protects app routes
  app/
    (public routes)         / , /product, /privacy, /terms  (statically prerendered)
    sign-in/, sign-up/      Clerk hosted-UI pages
    (app)/                  authenticated shell: layout runs requirePageUser() + ensureProfile()
      dashboard … settings  one folder per product module
    api/
      export/               personal-data JSON download (GET)
      assistant/            optional AI chat endpoint (POST, env-gated)
  lib/
    auth.ts                 verified-session helpers; the ONLY place user ids are produced
    db/                     schema.ts (22 tables), neon-http client, seed-all.ts
    data/                   data-access layer — every query filtered by verified clerkUserId
    planner/                ported planner toolkit + plan generator
    actions.ts              all server actions ("use server") — validate → authorise → mutate
    validation.ts           Zod schemas for every mutation input
    content/                educational content modules + generated book JSON
  components/
    ui/                     shadcn/ui component source (in-repo)
    app/                    product components (forms, charts, players, quiz, chat)
  game/                     FormForge 3D (ported React Three Fiber game)
  content/                  educational content modules + generated book JSON
drizzle/                    SQL migrations + journal (0000_init.sql)
scripts/seed.ts             CLI seed (delegates to src/lib/db/seed-all.ts)
tests/                      Vitest suites + Playwright specs
public/content/             books, videos, comics, form images, docs (original assets)
```

## Request lifecycle (authenticated page)

1. `src/proxy.ts` runs `clerkMiddleware` for every request; `auth.protect()` bounces unauthenticated visitors to `/sign-in` (and would 401 non-browser API calls).
2. The `(app)` layout calls `requirePageUser()` — the user id comes **only** from Clerk's verified session — then `ensureProfile()` idempotently creates the `profiles` + `user_preferences` rows.
3. Page-level server components call the data-access layer, which filters every query by that id.
4. Mutations go through Server Actions: parse input with Zod → re-verify the session → mutate through the ownership-checked data layer → `revalidatePath()`.

There is no client-side database access anywhere; no user id is ever accepted from the client as an authority (see `SECURITY.md`).

## Content pipeline (original material → app)

The original repository shipped the book as HTML exports (`main-book.json`, `companion-workbook.json`) generated from the `.docx` sources, plus markdown docs/stories. The one-off converter (`scripts/convert-book-content.mjs` at the repository root of this delivery's history) parsed that HTML into structured JSON blocks — headings, paragraphs (with a strict `strong/em/code` inline subset), lists, tables, callouts, figures — validated at runtime by `src/content/types.ts` (Zod).

`src/content/academies.ts` then maps the material into **six academies → courses → lessons**, each with hand-written knowledge-check quizzes:

| Academy | Original material |
| --- | --- |
| Strength | Ch 1–3, Form School videos + Lab 3, Workbook Labs 1–2 |
| Cardio, Flow & Combat | Ch 4–6, Workbook Lab 4 |
| Nutrition & Protein | Ch 7, Workbook Lab 5 |
| Recovery & Healthy Ageing | Ch 8, recovery-day protocol, "Kiko Learns to Rest" |
| Consistency & Habits | Ch 9, Workbook Lab 6, both comics, "The Two-Day Rule" |
| Planning & Singapore Playbook | Ch 10–11, Workbook Labs 7–8, source manual |

The seed (`src/lib/db/seed-all.ts`) upserts this content into the `academies/courses/lessons/quizzes/exercises` tables. Lesson rendering validates the stored JSON with the same Zod schema before display, and inline text is mapped to React elements (no `dangerouslySetInnerHTML`). Books also remain available as original PDF/DOCX downloads in `Library`.

## Ported original code (what was reused, not rewritten)

- `src/lib/planner/types.ts`, `protein.ts`, `schedule.ts` — **verbatim ports** of `tutorials/planner/src/*` (the shared vocabulary, protein calculator and schedule validator). Only import specifiers changed.
- `tests/planner.test.ts` — the original 15-test suite ported to Vitest (13 algorithm tests here; the 2 logger/CLI tests remain with the CLI in the original repository, which this web app does not embed).
- `tests/fixtures/*` — the original beginner/intermediate/overloaded week fixtures.
- `src/game/engine.ts` + `FormForge.tsx` — the original 3D game, logic verbatim, UI re-skinned to this app's shadcn tokens.
- `public/content/*` — the original books (PDF/DOCX), videos, comics, form illustrations, docs and stories.

New code built **on top of** the ported engine: `src/lib/planner/generate.ts` (assessment → 4/8/12-week plan from the book's weekly blueprint, with deload weeks) — and its test suite proves every generated week passes the original validator.

## Design system

- Brand tokens live in `src/app/globals.css` (oklch): evergreen primary, warm amber accent, high-contrast neutrals; full light/dark themes.
- Readability for 40+ users: 17–18px base font, generous line height, large touch targets, `text-wrap: balance` headings.
- The traffic-light rule appears as shared data (`TRAFFIC_LIGHTS` in the planner module) and is rendered consistently across workouts, recovery and the landing page.

## Testing strategy

| Suite | What it proves |
| --- | --- |
| `tests/planner.test.ts` | The ported engine behaves exactly as the original tests demanded. |
| `tests/generator.test.ts` | Every generated week (5 day-counts × 3 experience levels × 3 lengths) passes the original validator; 80/20 respected; deloads correct. |
| `tests/content.test.ts` | All lessons resolve from the book JSON and validate; ids unique; assets exist on disk; Strength Six complete with 4 videos. |
| `tests/isolation.test.ts` | The security core: two users exercised through the real data layer on a real Postgres (PGlite + real migrations); B cannot read or mutate A's rows anywhere; export contains only the caller's rows; deletion cascades and spares the other user. |
| `tests/e2e/*` | Playwright specs for public pages, auth redirects and the full multi-user journey (auth spec activates with real Clerk credentials). |

## Known trade-offs

- Educational content is stored in the database (seeded, version-controlled as TS modules). Content updates require `npm run db:seed` — chosen so lesson content, quizzes and progress are one relational system, with the seed fully idempotent.
- The AI assistant keeps conversations in Postgres with a per-user daily cap (30 messages) rather than an external rate-limiting service — no extra vendor, documented in `SECURITY.md`.
- Neon's HTTP driver executes one statement per request; the data layer batches where it matters (plan generation uses sequential inserts at generation time, a rare operation).

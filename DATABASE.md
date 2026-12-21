# Database — Stronger After 40

Neon PostgreSQL + Drizzle ORM. This document covers the schema, migrations, seeding, and connection guidance. For deployment steps see `README.md` Step 3 and Step 7.

## Connection basics

- **App runtime** uses Neon's **pooled** connection string (`…-pooler…`) with the serverless HTTP driver (`drizzle-orm/neon-http`): every query is a stateless HTTPS request — ideal for Vercel functions, no connection pool to tune, no idle connections to exhaust.
- **Migrations & seed** (`npm run db:migrate`, `npm run db:seed`) work with either the pooled or the direct connection string; they run from your machine, not from Vercel.
- The connection string is the full credential for your database. It lives only in `.env.local` (never committed) and in Vercel's encrypted environment variables.

`src/lib/db/index.ts` fails fast with a friendly message when `DATABASE_URL` is missing.

## Schema overview (22 tables)

Identity lives in Clerk. Neon stores only application data, keyed by the verified Clerk user id (`clerk_user_id`). Every user-owned table has an `ON DELETE CASCADE` foreign key to `profiles.clerk_user_id`, so **one `DELETE FROM profiles` removes all personal records**.

### Identity & preferences
| Table | Purpose |
| --- | --- |
| `profiles` | One row per Clerk user (unique `clerk_user_id`), display name, units, onboarding timestamp |
| `user_preferences` | Theme, week start, AI-assistant toggle (unique per user, cascade) |

### Assessment & goals
| Table | Purpose |
| --- | --- |
| `assessments` | Assessment snapshots (age range, experience, activity, goals, days, equipment, considerations); history kept, latest used |
| `goals` | User-defined goals with category, target date, status |

### Training plans & workouts
| Table | Purpose |
| --- | --- |
| `training_plans` | Generated plans: duration, track, assessment snapshot (`source_profile` JSONB), full plan + validator findings (`plan_data` JSONB), status |
| `plan_weeks` | One row per week (unique per plan+week), focus, deload flag |
| `workout_sessions` | Every scheduled session for every week of a plan (discipline, minutes, intensity, exercises JSONB, status) |
| `workout_completions` | Completion records (one per session): minutes, RPE, per-exercise completion, notes |

### Shared content (seeded, not user-owned)
| Table | Purpose |
| --- | --- |
| `exercises` | The exercise library — the Strength Six, low-impact cardio five, balance drills, mobility five, movement-library cards |
| `academies` / `courses` / `lessons` | The six academies, their courses and lessons (lesson bodies are validated JSONB content blocks) |
| `quizzes` | Knowledge-check questions per lesson (unique per lesson) |

### Progress, nutrition, recovery
| Table | Purpose |
| --- | --- |
| `progress_measurements` | Dated weight / body fat / circumference / resting-HR entries |
| `milestones` | Personal capability records |
| `nutrition_logs` | Per-meal protein entries |
| `protein_targets` | The user's saved Chapter-7 target (unique per user) |
| `habit_records` | Daily habit values; unique per (user, date, habit key) |

### Learning progress & journey (user-owned)
| Table | Purpose |
| --- | --- |
| `lesson_progress` | Per-user lesson status, unique per (user, lesson) |
| `quiz_attempts` | Scores, pass flag, answers |
| `journey_task_completions` | 12-week journey tasks, unique per (user, week, task) |
| `journey_reflections` | One reflection per week per user |

### Optional AI assistant
| Table | Purpose |
| --- | --- |
| `ai_conversations` / `ai_messages` | Chat history (cascade from profiles) |
| `ai_usage_daily` | Per-user daily message counter for abuse protection |

Indexes cover every user-scoped access path (e.g. `workout_sessions(user, week, day)`, `nutrition_logs(user, logged_on)`, `lesson_progress(user, status)`). All text keys used by FKs are `UNIQUE` where referenced.

## Migrations

- Schema source of truth: `src/lib/db/schema.ts` (Drizzle).
- Migration files: `drizzle/0000_init.sql` + `drizzle/meta/_journal.json` (committed — applied with `npm run db:migrate`).
- **Creating** a new migration after schema changes: `npm run db:generate` (offline; never connects).
- **Applying**: `npm run db:migrate` (connects with `DATABASE_URL`). The Vercel deployment never runs migrations automatically — destructive changes are always a deliberate local step.
- **Checking** consistency: `npm run db:check`.
- **Inspecting**: `npm run db:studio` (Drizzle Studio).

Rollbacks are not generated automatically; review the SQL in `drizzle/` before applying anything unusual, and take a Neon branch/snapshot before destructive changes.

## Seeding shared content

```bash
npm run db:seed
```

- Upserts `exercises`, `academies`, `courses`, `lessons`, `quizzes` from `src/content/*` (idempotent — safe to re-run any time).
- **Never touches user-owned rows.** No demo users, no fake data.
- Confirms with counts, e.g. `exercises: 30, academies: 6, lessons: 27, quizzes: 27 — seed complete — user data untouched`.

The seed logic (`src/lib/db/seed-all.ts`) accepts any Drizzle Postgres handle, which is how the automated test-suite seeds an in-memory Postgres (PGlite) with the exact same content your production database gets.

## Testing against a real Postgres without Neon

`npm run test` uses `@electric-sql/pglite` (Postgres compiled to WASM, FOSS) with the **real migration files** and the **real data-access layer** (see `tests/helpers/test-db.ts` and `tests/isolation.test.ts`). Schema changes are therefore validated by CI-able tests before they ever touch your Neon project.

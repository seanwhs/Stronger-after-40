# Security — Stronger After 40

## Threat model summary

The application serves independent users who must never see or modify each other's records. The highest-value assets are per-user health-adjacent training data and the platform secrets. The trust boundary is: **the browser is untrusted**; every decision that matters happens on the server.

## Authentication (Clerk)

- **Clerk owns identity.** Registration, login, logout, sessions, password recovery, email verification and account management are Clerk's hosted flows (`/sign-in`, `/sign-up`, the `UserButton` account menu).
- **The user id always comes from the verified session.** `src/lib/auth.ts` (`getVerifiedUserId`, `requireUserId`, `requirePageUser`) is the single producer of user identities. No route, form field, query parameter or JSON body is ever accepted as a user id.
- **Route protection** lives in `src/proxy.ts` (Next 16's middleware convention): `clerkMiddleware` + `auth.protect()` on every non-public route. Public routes are exactly: `/`, `/product`, `/privacy`, `/terms`, `/sign-in(.*)`, `/sign-up(.*)`.
- The publishable key (`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`) is public by design; the secret key (`CLERK_SECRET_KEY`) is server-only and never imported into client code.
- Password/account recovery is Clerk's hosted account management (avatar → *Manage account*). The app never sees or stores credentials.

## Authorisation & data isolation (the core guarantee)

Every user-owned row carries `clerk_user_id`, and every query in `src/lib/data/*` filters by the id obtained from `requireUserId()`:

- Reads: `where(clerkUserId = verifiedId)` — a foreign id returns empty/null, never another user's data.
- Writes/updates/deletes: the ownership predicate is part of the same `WHERE` clause — mutating a foreign row matches zero rows and returns null.
- Nested resources (e.g. workout completions by session id) are reached **only after** the parent is resolved through an ownership filter.
- Server Actions re-verify the session on every invocation and validate input with Zod before touching the database (`src/lib/actions.ts`).
- API routes (`/api/export`, `/api/assistant`) start with `getVerifiedUserId()` and return 401/redirect when absent.

**Automated proof:** `tests/isolation.test.ts` runs the real data layer on a real Postgres (PGlite with the production migrations) and asserts, for two independent users, that assessments, plans, sessions, measurements, milestones, nutrition, protein targets, habits, lesson progress, quizzes, journey tasks and reflections are all strictly partitioned — including foreign-id mutations returning null, the export containing only the caller's rows, and account deletion cascading without touching the other user.

## Input validation

- Every mutation input is parsed by a Zod schema (`src/lib/validation.ts`) **server-side**, again, even if the client validated it. Bounds are explicit (e.g. weight 30–300 kg, RPE 1–10, max lengths on free text).
- Structured lesson content is validated with Zod on **every read** from the database before rendering (`lessonContentSchema`), so a corrupt row can never inject markup.
- Inline text in lessons allows only `<strong>/<em>/<code>` and is mapped to React elements — `dangerouslySetInnerHTML` is not used anywhere.

## Secrets handling

- `.env.local` is git-ignored and excluded from the deliverable ZIP; `.env.example` documents every variable with public/secret classification and no real values.
- Vercel environment variables are encrypted at rest and only injected into the server runtime.
- Nothing in `public/` is secret; nothing secret is in `public/`.
- Error messages returned to clients contain field-level validation text only — no stack traces, SQL, or internal identifiers.

## Database security

- Parameterised queries only, through Drizzle (no string-concatenated SQL anywhere in the app).
- Neon requires TLS (`sslmode=require` in the connection string).
- Foreign keys with `ON DELETE CASCADE` from `profiles` guarantee complete account deletion; `SECURITY.md`'s deletion path also documents Clerk-side account deletion by the user.

## AI assistant (optional feature)

- **Off by default.** If `AI_BASE_URL`/`AI_API_KEY`/`AI_MODEL` are unset, the endpoint answers 503 and the UI explains the feature is not configured. The whole app works without it.
- All provider communication is server-side (`/api/assistant`); keys never reach the browser.
- Per-user daily cap (30 messages) enforced in Postgres (`ai_usage_daily`) — no external rate-limiting vendor.
- A hard system prompt forbids diagnosis/treatment; users describing red-light symptoms are told to stop and consult a clinician. Responses are labelled AI-generated educational guidance.
- Users can switch the assistant off in Settings (`user_preferences.ai_assistant_enabled`).

## Rate limiting & abuse

- The AI endpoint is the only unbounded-cost surface and is capped per user per day as above.
- All other mutations require an authenticated session and are inexpensive database writes; Vercel's platform-level DDoS protection applies.
- If you later need IP-level throttling, a FOSS-compatible option is documenting Upstash Redis (free tier) with a sliding-window check in `proxy.ts` — intentionally not added to keep the stack dependency-light.

## User-generated content & uploads

The application deliberately does **not** accept user file uploads (the original site's browser-local uploader was not carried over). All served media is repository-owned static content; the only user-authored text is short, length-limited notes/reflections rendered as plain text/React elements.

## Known limitations

- **In-memory state is per-instance**: if you add server-side rate limiting beyond the AI counter, remember serverless functions are stateless.
- **Clerk is a third party**: their uptime/privacy terms govern identity data (see their DPA). The app ships no analytics, no ads, no trackers.
- **Neon/PII**: the database holds health-adjacent but non-diagnostic data (optional, user-entered); Neon encrypts at rest and in transit, but the operator (you) is the data controller — the privacy policy in-app reflects a self-hosted deployment.
- The AI provider you configure (if any) receives the conversation text you send; choose a provider whose terms you accept for that data.

## Reporting issues

This is an open-source project — if you self-host it, add a security contact to your repository (GitHub's *Security policy*), and keep dependencies patched with `npm audit` / `npm outdated` as part of your update routine.

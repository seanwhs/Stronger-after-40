# Licences & attribution

## Application licence

The Stronger After 40 application code in this repository is released under the **MIT Licence** (see `LICENSE`). You own your deployment; the licence only asks that the copyright and permission notice travel with the code.

## The authorised proprietary exception: Clerk

| Component | Role | Licence / terms |
| --- | --- | --- |
| Clerk (clerk.com) | Authentication & identity | Proprietary SaaS; free tier available. The **SDK** (`@clerk/nextjs`) is MIT-licensed. |

Clerk is the single explicitly-authorised proprietary service. If you ever want a fully FOSS identity stack, the authentication boundary is isolated in `src/lib/auth.ts` + `src/proxy.ts` and could be ported to an open-source IdP — but as delivered, Clerk is the supported path.

## Dependency licences (verified against the installed versions in `package-lock.json`)

| Package | Version | Licence |
| --- | --- | --- |
| next | 16.5.3 | MIT |
| react / react-dom | 19.3.1 | MIT |
| tailwindcss (+ @tailwindcss/turbopack) | 4.3.3 | MIT |
| tw-animate-css | 1.5.0 | MIT |
| @clerk/nextjs (SDK) | 7.15.3 | MIT (service terms apply) |
| drizzle-orm | 0.45.4 | Apache-2.0 |
| drizzle-kit | 0.31.11 | MIT |
| @neondatabase/serverless | 1.2.2 | MIT (service terms apply for Neon hosting) |
| zod | 4.6.7 | MIT |
| react-hook-form | 7.94.0 | MIT |
| @hookform/resolvers | 7.0.24 | MIT |
| recharts | 3.8.0 | MIT |
| lucide-react | 1.94.0 | ISC |
| next-themes | 0.4.6 | MIT |
| sonner | 2.0.8 | MIT |
| radix-ui (primitives used by shadcn/ui) | 1.9.1 | MIT |
| class-variance-authority | 0.7.1 | Apache-2.0 |
| cmdk | 1.1.1 | MIT |
| three | 0.188.0 | MIT |
| @react-three/fiber | 9.8.2 | MIT |
| @react-three/drei | 10.7.9 | MIT |
| typescript | 5.9.3 | Apache-2.0 |
| eslint (+ eslint-config-next) | 10.17.0 | MIT |
| vitest | 5.1.2 | MIT |
| @playwright/test | 1.66.1 | Apache-2.0 |
| @electric-sql/pglite (dev/test) | 0.6.3 | Apache-2.0 |
| tsx (dev) | 4.23.16 | MIT |
| dotenv (dev) | 18.0.10 | BSD-2-Clause |
| @types/* (dev) | — | MIT |

shadcn/ui component source (in `src/components/ui`) is generated from the shadcn registry (MIT) and is vendored into this repository under the same MIT licence as the project.

**No paid UI kits, commercial component libraries, or proprietary frameworks are used.** Clerk and the hosting services (Vercel, Neon) are the only third-party *services*, each with a free tier (see `README.md` → "Free-tier limits").

## Third-party content attribution (original repository material)

All educational content and artwork below originates from the supplied **stronger-after-40-repo.zip** by **Sean Wong** and is redistributed here as part of this project, unchanged in substance:

| Asset | Location in this repo | Notes |
| --- | --- | --- |
| Main Book (PDF + DOCX), 11 chapters + appendices | `public/content/books/main-book.*` | Also rendered as structured lessons in the Strength/Cardio/Nutrition/Recovery/Consistency/Planning academies |
| Companion Workbook (PDF + DOCX), Labs 1–8 + answer key | `public/content/books/companion-workbook.*` | Labs rendered as lessons; answer key stays in the PDF/DOCX |
| Form School videos (chair squat, incline push-up, glute bridge, dead bug) | `public/content/videos/*.mp4` | Embedded in Form School lessons and the guided workout player |
| Comics ("The Weekend Hero", "Traffic Light") | `public/content/comics/*.png` | Lessons in the Consistency academy |
| Stories ("Kiko Learns to Rest", "The Two-Day Rule") | `public/content/stories/*.md` | Lessons in Recovery / Consistency academies |
| Form illustration sets (`v-chair-squat-*`, `v-bridge-*`, `v-pushup-*`, `v-deadbug-*`) | `public/content/forms/` | Used as lesson hero images |
| Chapter illustrations & diagrams (pillars radar, 80/20 donut, protein ranges, recovery seesaw, weekly heatmap, progression staircase, covers) | `public/content/books/html/img/`, `public/content/img/` | Rendered inside lessons and on the landing/product pages |
| Reference docs (Source Manual, About the Author) | `public/content/docs/` | Rendered as the Quick Reference lesson |
| Tutorial series parts 0–5 | `public/content/tutorials/` | Downloadable in the Library (the planner CLI they teach lives in the original repository) |
| Planner toolkit (types, protein, schedule) + its tests and fixtures | `src/lib/planner/`, `tests/` | Ported verbatim from `tutorials/planner/` (same vocabulary and algorithms) |
| FormForge 3D game | `src/game/` | Ported from the original website; UI re-skinned to this app's design tokens |

The original repository labels the books as "Draft Edition"; that label is preserved on the covers and in the Library descriptions. The original author is Sean Wong (Singapore) — the `About the Author` note is served unchanged.

## Fonts

- Geist & Geist Mono (Vercel, via `next/font/google`) — SIL Open Font License 1.1.

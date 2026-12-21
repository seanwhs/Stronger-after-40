import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PublicFooter, PublicHeader } from "@/components/public-chrome";
import { ACADEMIES } from "@/content/academies";
import { EXERCISES, STRENGTH_SIX_SLUGS } from "@/content/exercises";
import { JOURNEY } from "@/content/journey";

export const metadata = { title: "Product overview" };

const MODULES = [
  {
    title: "Personal dashboard",
    body: "Goals, today's workout, weekly completion, protein snapshot, habit reminders and your position in the 12-week journey — on one calm screen.",
  },
  {
    title: "Fitness assessment & onboarding",
    body: "Guided, judgement-free questions: experience, activity, days available, equipment on hand, and any movement considerations. Sensitive questions are optional; the app is explicit that it is not a medical tool.",
  },
  {
    title: "Training planner + validator",
    body: "4/8/12-week plans generated from your assessment on the book's Mon/Thu/Sat pattern, checked by the original schedule validator (E_STRENGTH_CONSECUTIVE, W_TOO_MUCH_HARD and friends) before you ever see a session.",
  },
  {
    title: "Guided workouts",
    body: "Strength Six sessions with sets, tempo work/rest windows, narrated form videos, per-exercise check-off, RPE logging and session history.",
  },
  {
    title: "Progress tracking",
    body: "Weight, measurements, resting heart rate, milestones and consistency charts — capability markers over vanity metrics.",
  },
  {
    title: "Nutrition & protein",
    body: "The original protein calculator (1.2–1.6 g/kg, 5 g rounding, 25–40 g per meal), daily logging, food reference and the hand method.",
  },
  {
    title: "Recovery & healthy ageing",
    body: "Sleep, hydration, mobility, balance and wind-down habit tracking with the recovery-day checklist and deload guidance.",
  },
  {
    title: "12-week journey",
    body: "Objectives, tasks, habit goals, reflection prompts and checkpoints for each week of the book's 90-day arc — form, then volume, then identity.",
  },
  {
    title: "FormForge 3D",
    body: "The original React Three Fiber tempo game, scoring your Chair-to-Stand rhythm with the same traffic lights.",
  },
  {
    title: "Optional AI study buddy",
    body: "An env-gated assistant for explaining the academy material — off unless you configure a provider, rate-limited per user, and never a diagnostic tool.",
  },
];

export default function ProductPage() {
  const totalLessons = ACADEMIES.reduce((n, a) => n + a.courses.reduce((m, c) => m + c.lessons.length, 0), 0);
  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader />
      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <Badge variant="secondary">What&apos;s inside</Badge>
          <h1 className="mt-4 text-4xl font-bold tracking-tight">A complete coaching product, not a dashboard</h1>
          <p className="mt-4 max-w-3xl text-lg text-muted-foreground">
            Ten modules built from the original Stronger After 40 material — the book&apos;s rules,
            the workbook&apos;s labs, the video series, the comics and the planner toolkit — wrapped
            in a modern, accessible app for adults 40+.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild><Link href="/sign-up">Start now</Link></Button>
            <Button variant="outline" asChild><Link href="/academies">Preview the academies</Link></Button>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
          <div className="grid gap-5 sm:grid-cols-2">
            {MODULES.map((m) => (
              <Card key={m.title}>
                <CardHeader>
                  <CardTitle className="text-xl">{m.title}</CardTitle>
                </CardHeader>
                <CardContent className="text-muted-foreground">{m.body}</CardContent>
              </Card>
            ))}
          </div>
        </section>

        <section className="border-y border-border/60 bg-muted/40">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 md:grid-cols-2">
            <div>
              <h2 className="text-3xl font-bold tracking-tight">The Strength Six, with videos</h2>
              <p className="mt-3 text-muted-foreground">
                Squat, push, pull, hinge, core, single-leg — every entry with a starting position,
                execution, breathing, common mistakes, a regression and a progression. Four of the
                six have narrated form videos from the original site.
              </p>
              <ul className="mt-4 grid grid-cols-2 gap-2 text-sm">
                {STRENGTH_SIX_SLUGS.map((slug) => {
                  const ex = EXERCISES.find((e) => e.slug === slug);
                  return (
                    <li key={slug} className="flex items-center gap-2 rounded-lg border border-border/60 bg-card px-3 py-2">
                      {ex?.videoUrl ? <span className="tl-dot green" aria-label="has video" /> : <span className="tl-dot yellow" aria-label="image only" />}
                      {ex?.name}
                    </li>
                  );
                })}
              </ul>
              <p className="mt-4 text-sm text-muted-foreground">
                Plus {EXERCISES.length - STRENGTH_SIX_SLUGS.length} more movement-library entries: the low-impact cardio five,
                balance drills and the daily mobility five.
              </p>
            </div>
            <Image
              src="/content/books/html/img/main-book-fig08.png"
              alt="Chair-to-Stand form illustration"
              width={640}
              height={480}
              className="w-full rounded-3xl border border-border/60"
            />
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 className="text-3xl font-bold tracking-tight">The 12-week journey</h2>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            Week by week: training objectives, learning objectives, practical tasks, habit goals,
            a reflection prompt and a checkpoint.
          </p>
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {JOURNEY.map((w) => (
              <Card key={w.weekNumber} className="bg-card/70">
                <CardHeader className="pb-2">
                  <CardDescription className="text-xs font-medium uppercase tracking-wide text-primary">
                    Week {w.weekNumber}
                  </CardDescription>
                  <CardTitle className="text-lg">{w.title}</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">{w.theme}</CardContent>
              </Card>
            ))}
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            {totalLessons} lessons across {ACADEMIES.length} academies, {JOURNEY.length} journey weeks, and every rule of the
            book encoded in the planner.
          </p>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}

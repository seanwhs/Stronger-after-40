import Link from "next/link";
import { ArrowRight, CalendarCheck2, GraduationCap, Moon, Salad } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { PageHeader, StatCard, EmptyState, SectionCard } from "@/components/app/ui";
import { requirePageUser } from "@/lib/auth";
import { DAYS, type Day } from "@/lib/planner/types";
import * as core from "@/lib/data/core";
import * as learning from "@/lib/data/learning";
import { JOURNEY } from "@/content/journey";
import { getDb } from "@/lib/db";
import { workoutSessions } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";

export const metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { userId } = await requirePageUser();
  const db = getDb();

  const [plan, latestAssessment, proteinTarget, weekCompletions, lessonsDone, journeyTasks, todaySessions] =
    await Promise.all([
      core.getActivePlan(userId),
      core.getLatestAssessment(userId),
      core.getProteinTarget(userId),
      core.getWeeklyStats(userId, 1),
      learning.getLessonProgress(userId),
      learning.getJourneyCompletions(userId),
      db
        .select()
        .from(workoutSessions)
        .where(and(eq(workoutSessions.clerkUserId, userId), eq(workoutSessions.status, "planned")))
        .limit(1),
    ]);

  const lessonsCompleted = lessonsDone.filter((l) => l.status === "completed").length;
  const journeyDone = journeyTasks.length;
  const journeyTotal = JOURNEY.reduce((n, w) => n + w.tasks.length, 0);
  const currentWeek = Math.min(12, Math.max(1, Math.floor(journeyDone / 5) + 1));
  const weekJourney = JOURNEY[currentWeek - 1];


  const nextSession = todaySessions[0] ?? null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="Your training week, learning progress and recovery signals at a glance."
        actions={
          <Button asChild variant="outline">
            <Link href="/workouts">Go to workouts <ArrowRight className="ml-1 size-4" /></Link>
          </Button>
        }
      />

      {!latestAssessment ? (
        <EmptyState
          title="Start with your fitness assessment"
          body="Ten minutes of honest questions builds your starting profile and unlocks your personalised training plan, protein target and journey."
          actionHref="/assessment"
          actionLabel="Complete assessment"
        />
      ) : (
        <>
          {/* Top stats */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="This week's workouts"
              value={weekCompletions.length}
              hint="Completed sessions in the last 7 days"
            />
            <StatCard
              label="Protein today's target"
              value={proteinTarget ? `${proteinTarget.minGramsPerDay}–${proteinTarget.maxGramsPerDay} g` : "Not set"}
              hint={proteinTarget ? `${proteinTarget.perMealGrams} g per meal · ${proteinTarget.goal}` : "Set it in Nutrition & Protein"}
            />
            <StatCard
              label="Lessons completed"
              value={lessonsCompleted}
              hint="Across all six academies"
            />
            <StatCard
              label="Journey progress"
              value={`${journeyDone}/${journeyTotal}`}
              hint={`Currently in week ${currentWeek}`}
            />
          </div>

          {/* Today + week */}
          <div className="grid gap-5 lg:grid-cols-2">
            <SectionCard
              title="Today's workout"
              description={
                nextSession
                  ? `${nextSession.discipline === "rest" ? "Rest day" : nextSession.discipline} · ${nextSession.minutes} minutes`
                  : "No planned sessions waiting — check the plan for your next week."
              }
            >
              {nextSession ? (
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold">{nextSession.title}</p>
                    <p className="text-sm text-muted-foreground">
                      Week {nextSession.weekNumber} · {nextSession.day}
                    </p>
                  </div>
                  <Button asChild>
                    <Link href={`/workouts/${nextSession.id}`}>Open <ArrowRight className="ml-1 size-4" /></Link>
                  </Button>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  {plan
                    ? "All caught up. Visit Workouts to review completed sessions or see what is planned next."
                    : "Generate your first plan from your assessment in the Training Plan page."}
                </p>
              )}
            </SectionCard>

            <SectionCard
              title={plan ? plan.name : "No active training plan"}
              description={plan ? `Track: ${plan.trackLabel} · ${plan.durationWeeks} weeks` : "Take the assessment, then generate a plan."}
            >
              <div className="space-y-3">
                {plan ? (
                  <>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Plan progress</span>
                      <Badge variant="secondary">{plan.status}</Badge>
                    </div>
                    <Button asChild variant="outline" size="sm">
                      <Link href="/plan"><CalendarCheck2 className="mr-1 size-4" /> Open the plan</Link>
                    </Button>
                  </>
                ) : (
                  <Button asChild size="sm">
                    <Link href="/plan">Create my plan</Link>
                  </Button>
                )}
              </div>
            </SectionCard>
          </div>

          {/* Journey + learning */}
          <div className="grid gap-5 lg:grid-cols-2">
            <SectionCard
              title={`Journey — week ${currentWeek}: ${weekJourney?.title ?? ""}`}
              description={weekJourney?.theme}
            >
              <Progress value={(journeyDone / journeyTotal) * 100} className="mb-3" />
              <ul className="space-y-1.5 text-sm text-muted-foreground">
                {weekJourney?.tasks.slice(0, 4).map((t) => (
                  <li key={t.key} className="flex items-start gap-2">
                    <span className="tl-dot yellow mt-1.5" />
                    {t.label}
                  </li>
                ))}
              </ul>
              <Button asChild variant="ghost" size="sm" className="mt-3">
                <Link href="/journey">Open journey <ArrowRight className="ml-1 size-4" /></Link>
              </Button>
            </SectionCard>

            <SectionCard title="Recommended next lessons" description="Continue where you left off in the academies.">
              <div className="space-y-2 text-sm">
                {weekJourney?.tasks
                  .filter((t) => t.kind === "learning")
                  .slice(0, 3)
                  .map((t) => (
                    <p key={t.key} className="flex items-center gap-2">
                      <GraduationCap className="size-4 text-primary" />
                      {t.label}
                    </p>
                  ))}
              </div>
              <Button asChild variant="ghost" size="sm" className="mt-3">
                <Link href="/academies">Browse academies <ArrowRight className="ml-1 size-4" /></Link>
              </Button>
            </SectionCard>
          </div>

          {/* Recovery + nutrition reminders */}
          <div className="grid gap-5 sm:grid-cols-2">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-lg"><Moon className="size-5 text-primary" /> Recovery reminders</CardTitle>
                <CardDescription>Log tonight&apos;s sleep and mobility in Recovery.</CardDescription>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                Sleep 7–8 hours · 2–3 litres of water · 5–15 minutes of mobility · balance drill 2–5 minutes on strength days.
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-lg"><Salad className="size-5 text-primary" /> Nutrition snapshot</CardTitle>
                <CardDescription>
                  {proteinTarget
                    ? `${proteinTarget.minGramsPerDay}–${proteinTarget.maxGramsPerDay} g/day · ${proteinTarget.perMealGrams} g per meal across ${proteinTarget.mealsPerDay} meals`
                    : "Compute your protein target from Chapter 7's ranges."}
                </CardDescription>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                {proteinTarget
                  ? "Log your next protein anchor in Nutrition & Protein."
                  : "The quick method: weight in lb ÷ 2.2 × 1.4."}
              </CardContent>
            </Card>
          </div>

          {/* Week preview strip */}
          {plan ? (() => {
            type PlanSnapshot = { weeks?: { weekNumber: number; plan: { sessions: { day: string; title: string; minutes: number }[] } }[] };
            const planData = plan.planData as unknown as PlanSnapshot;
            const weekOne = planData.weeks?.[0];
            const preview: { day: string; title: string; minutes: number }[] = weekOne?.plan.sessions ?? [];
            return (
            <SectionCard title="Week 1 schedule preview" description="Generated from your assessment by the planner.">
              <div className="space-y-2 text-sm">
                {preview
                  .slice()
                  .sort((a, b) => DAYS.indexOf(a.day as Day) - DAYS.indexOf(b.day as Day))
                  .map((s, i) => (
                    <p key={i} className="flex flex-wrap items-baseline gap-2">
                      <span className="w-10 shrink-0 font-semibold">{s.day}</span>
                      <span className="flex-1">{s.title}</span>
                      <span className="text-muted-foreground">{s.minutes} min</span>
                    </p>
                  ))}
              </div>
            </SectionCard>
            );
          })() : null}

        </>
      )}
    </div>
  );
}

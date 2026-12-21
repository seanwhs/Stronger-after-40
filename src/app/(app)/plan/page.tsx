import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader, StatCard, EmptyState, SectionCard, DayStrip } from "@/components/app/ui";
import { GeneratePlanPanel, WeekNavigator } from "@/components/app/plan-client";
import { requirePageUser } from "@/lib/auth";
import * as core from "@/lib/data/core";
import { PLAN_DAYS, type Day, type WeekPlan } from "@/lib/planner";

export const metadata = { title: "My Training Plan" };
export const dynamic = "force-dynamic";

export default async function PlanPage({ searchParams }: PageProps<"/plan">) {
  const { userId } = await requirePageUser();
  const params = await searchParams;
  const [assessment, plan] = await Promise.all([core.getLatestAssessment(userId), core.getActivePlan(userId)]);

  if (!plan) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <PageHeader
          title="My Training Plan"
          description="Generate a 4, 8 or 12-week programme from your assessment. The planner uses the book's weekly blueprint and validates every week before showing it."
        />
        {assessment ? (
          <SectionCard title="Ready to generate" description={`Latest assessment: ${assessment.experienceLevel} · ${assessment.trainingDaysPerWeek} days/week`}>
            <GeneratePlanPanel hasAssessment />
          </SectionCard>
        ) : (
          <EmptyState
            title="Assessment needed"
            body="The plan generator reads your fitness assessment. Complete it first — it takes about ten minutes."
            actionHref="/assessment"
            actionLabel="Take the assessment"
          />
        )}
      </div>
    );
  }

  const selectedWeek = Math.min(
    Math.max(1, Number(params.week ?? 1) || 1),
    plan.durationWeeks,
  );

  const [weeks, sessions] = await Promise.all([
    core.getPlanWeeks(userId, plan.id),
    core.getSessionsForWeek(userId, plan.id, selectedWeek),
  ]);

  const weekMeta = weeks.find((w) => w.weekNumber === selectedWeek);

  // The plan snapshot carries the validator's findings per week (from the
  // original validateWeekPlan) — surface them as transparency, not decoration.
  const planData = plan.planData as { weeks?: { weekNumber: number; plan: WeekPlan }[] } | undefined;
  const weekPlan = planData?.weeks?.find((w) => w.weekNumber === selectedWeek)?.plan;
  const counts = Object.fromEntries(
    PLAN_DAYS.map((d) => [d, weekPlan?.sessions.filter((s) => s.day === d).length ?? 0]),
  ) as Partial<Record<(typeof PLAN_DAYS)[number], number>>;

  const completedInWeek = sessions.filter((s) => s.status === "completed").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title={plan.name}
        description={`${plan.trackLabel} · generated from your assessment · every week passed the schedule validator`}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Duration" value={`${plan.durationWeeks} weeks`} />
        <StatCard label="Week selected" value={`Week ${selectedWeek}`} hint={weekMeta?.focus} />
        <StatCard label="Sessions this week" value={`${sessions.length}`} hint={`${completedInWeek} completed`} />
      </div>

      <SectionCard title="Generate a new plan" description="Regenerating archives the current plan. 4, 8 or 12 weeks — always built from your latest assessment.">
        <GeneratePlanPanel hasAssessment />
      </SectionCard>

      <SectionCard title="Weeks" description={weekMeta?.isDeload ? "Deload week — volume reduced 30–40% so adaptation catches up." : "Select a week to view its schedule."}>
        <WeekNavigator durationWeeks={plan.durationWeeks} selected={selectedWeek} />
      </SectionCard>

      {weekPlan ? (
        <SectionCard title={`Week ${selectedWeek} — ${weekPlan.name}`} description="Straight from the planner, in the book's vocabulary.">
          <div className="space-y-2 text-sm">
            {weekPlan.sessions
              .slice()
              .sort((a, b) => PLAN_DAYS.indexOf(a.day as Day) - PLAN_DAYS.indexOf(b.day as Day))
              .map((s, i) => (
                <p key={i} className="flex flex-wrap items-baseline gap-2">
                  <span className="w-10 shrink-0 font-semibold">{s.day}</span>
                  <span className="flex-1">{s.title}</span>
                  <span className="text-muted-foreground">{s.minutes} min · {s.intensity}</span>
                </p>
              ))}
          </div>
        </SectionCard>
      ) : null}

      <SectionCard title="Guided sessions" description="Open a session to run it with per-exercise check-off and video demonstrations.">
        <div className="mb-4">
          <DayStrip counts={counts} />
        </div>
        {sessions.length === 0 ? (
          <p className="text-sm text-muted-foreground">No sessions recorded for this week.</p>
        ) : (
          <div className="space-y-2">
            {sessions
              .slice()
              .sort((a, b) => PLAN_DAYS.indexOf(a.day as Day) - PLAN_DAYS.indexOf(b.day as Day))
              .map((s) => (
                <Card key={s.id} className="bg-card/60">
                  <CardContent className="flex flex-wrap items-center justify-between gap-3 py-4">
                    <div className="min-w-56 flex-1">
                      <div className="flex items-center gap-2">
                        <Badge variant={s.status === "completed" ? "default" : s.status === "skipped" ? "outline" : "secondary"}>
                          {s.status}
                        </Badge>
                        <span className="text-sm font-medium text-muted-foreground">{s.day}</span>
                      </div>
                      <p className="mt-1 font-semibold">{s.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {s.discipline} · {s.minutes} min · {s.intensity}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Link
                        href={`/workouts/${s.id}`}
                        className="inline-flex items-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                      >
                        {s.status === "completed" ? "Review" : "Start"}
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader, EmptyState, StatCard } from "@/components/app/ui";
import { requirePageUser } from "@/lib/auth";
import * as core from "@/lib/data/core";
import { getDb } from "@/lib/db";
import { workoutSessions } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";
import { PLAN_DAYS } from "@/lib/planner";

export const metadata = { title: "Workouts" };
export const dynamic = "force-dynamic";

export default async function WorkoutsPage() {
  const { userId } = await requirePageUser();
  const db = getDb();
  const plan = await core.getActivePlan(userId);

  const sessions = plan
    ? await db
        .select()
        .from(workoutSessions)
        .where(and(eq(workoutSessions.clerkUserId, userId), eq(workoutSessions.planId, plan.id)))
        .orderBy(workoutSessions.weekNumber)
    : [];

  const completedCount = sessions.filter((s) => s.status === "completed").length;
  const nextSession = sessions.find((s) => s.status === "planned") ?? null;

  // Group by week for the history view.
  const byWeek = new Map<number, typeof sessions>();
  for (const s of sessions.slice().sort((a, b) => PLAN_DAYS.indexOf(a.day as never) - PLAN_DAYS.indexOf(b.day as never))) {
    const list = byWeek.get(s.weekNumber) ?? [];
    list.push(s);
    byWeek.set(s.weekNumber, list);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Workouts"
        description="Guided sessions with per-exercise check-off, video demonstrations and completion tracking."
      />

      {!plan ? (
        <EmptyState
          title="No active training plan"
          body="Generate a plan first — your sessions are created from it."
          actionHref="/plan"
          actionLabel="Go to My Training Plan"
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Total sessions" value={sessions.length} />
            <StatCard label="Completed" value={completedCount} />
            <StatCard
              label="Next up"
              value={nextSession ? `Week ${nextSession.weekNumber} · ${nextSession.day}` : "—"}
              hint={nextSession?.title}
            />
          </div>

          {nextSession ? (
            <Card className="border-primary/40 bg-primary/5">
              <CardContent className="flex flex-wrap items-center justify-between gap-4 py-5">
                <div>
                  <Badge>Next session</Badge>
                  <p className="mt-2 text-lg font-semibold">{nextSession.title}</p>
                  <p className="text-sm text-muted-foreground">
                    Week {nextSession.weekNumber} · {nextSession.day} · {nextSession.minutes} min
                  </p>
                </div>
                <Link
                  href={`/workouts/${nextSession.id}`}
                  className="inline-flex items-center rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                >
                  Open guided workout
                </Link>
              </CardContent>
            </Card>
          ) : null}

          {[...byWeek.entries()].map(([week, list]) => (
            <section key={week} className="space-y-2">
              <h2 className="text-lg font-semibold">Week {week}</h2>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((s) => (
                  <Link key={s.id} href={`/workouts/${s.id}`} className="block">
                    <Card className={`h-full transition hover:border-primary/50 ${s.status === "completed" ? "bg-primary/5" : ""}`}>
                      <CardContent className="py-4">
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant={s.status === "completed" ? "default" : s.status === "skipped" ? "outline" : "secondary"}>
                            {s.status}
                          </Badge>
                          <span className="text-xs text-muted-foreground">{s.day}</span>
                        </div>
                        <p className="mt-2 line-clamp-2 font-medium">{s.title}</p>
                        <p className="text-sm text-muted-foreground">{s.minutes} min · {s.discipline}</p>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </>
      )}

      <section className="pt-2">
        <h2 className="text-lg font-semibold">Recent completions</h2>
        <RecentCompletions userId={userId} />
      </section>
    </div>
  );
}

async function RecentCompletions({ userId }: { userId: string }) {
  const completions = await core.getWeeklyStats(userId, 12);
  if (completions.length === 0) {
    return <p className="mt-2 text-sm text-muted-foreground">No completed sessions yet.</p>;
  }
  return (
    <div className="mt-3 space-y-1.5 text-sm">
      {completions
        .slice(-8)
        .reverse()
        .map((c, i) => (
          <p key={i} className="flex flex-wrap items-baseline gap-2">
            <span className="text-muted-foreground">{new Date(c.completedAt).toLocaleDateString()}</span>
            <span className="flex-1">{c.discipline} session</span>
            <span className="text-muted-foreground">{c.actualMinutes ?? "—"} min{c.perceivedEffort ? ` · RPE ${c.perceivedEffort}` : ""}</span>
          </p>
        ))}
    </div>
  );
}

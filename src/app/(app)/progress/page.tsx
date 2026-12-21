import { PageHeader, StatCard, SectionCard, EmptyState } from "@/components/app/ui";
import { MeasurementForm, MilestoneForm, ProgressCharts, WeeklyConsistencyChart, type MeasurementPoint } from "@/components/app/progress-client";
import { requirePageUser } from "@/lib/auth";
import * as core from "@/lib/data/core";
import { Card, CardContent } from "@/components/ui/card";

export const metadata = { title: "Progress" };
export const dynamic = "force-dynamic";

export default async function ProgressPage() {
  const { userId } = await requirePageUser();
  const [measurements, milestones, weeklyStats] = await Promise.all([
    core.listMeasurements(userId, 120),
    core.listMilestones(userId, 20),
    core.getWeeklyStats(userId, 8),
  ]);

  const points: MeasurementPoint[] = measurements.map((m) => ({
    recordedOn: m.recordedOn,
    weightKg: m.weightKg != null ? Number(m.weightKg) : null,
    waistCm: m.waistCm != null ? Number(m.waistCm) : null,
    restingHr: m.restingHr ?? null,
  }));

  const latest = points[0] ?? null;
  const first = points[points.length - 1] ?? null;
  const weightDelta =
    latest?.weightKg != null && first?.weightKg != null
      ? Math.round((latest.weightKg - first.weightKg) * 10) / 10
      : null;

  // Weekly consistency: count completions per ISO week for the last 8 weeks.
  const weekBuckets = new Map<string, number>();
  for (const c of weeklyStats) {
    const d = new Date(c.completedAt);
    const monday = new Date(d);
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
    const key = monday.toISOString().slice(5, 10);
    weekBuckets.set(key, (weekBuckets.get(key) ?? 0) + 1);
  }
  const weekData = [...weekBuckets.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([label, sessions]) => ({ label, sessions }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Progress"
        description="Capability markers and consistency — the honest numbers the book tracks. Not vanity metrics."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Measurements logged" value={measurements.length} />
        <StatCard
          label="Latest weight"
          value={latest?.weightKg != null ? `${latest.weightKg} kg` : "—"}
          hint={weightDelta != null ? `${weightDelta > 0 ? "+" : ""}${weightDelta} kg since first entry` : undefined}
        />
        <StatCard label="Milestones" value={milestones.length} hint="Personal records worth remembering" />
      </div>

      <SectionCard title="Measurement history" description="Weight, waist and resting heart rate over time.">
        <ProgressCharts points={points} />
      </SectionCard>

      <SectionCard title="Workout consistency" description="Completed sessions per week (last 8 weeks with data).">
        {weekData.length === 0 ? (
          <p className="text-sm text-muted-foreground">Complete your first workout to start the consistency chart.</p>
        ) : (
          <WeeklyConsistencyChart weeks={weekData} />
        )}
      </SectionCard>

      <SectionCard title="Log a measurement" description="Everything optional except the date — log what you know, skip what you don't.">
        <MeasurementForm />
      </SectionCard>

      <SectionCard title="Milestones" description="From Lab 1's six baseline tests to carrying all the groceries in one trip.">
        {milestones.length > 0 ? (
          <div className="space-y-2">
            {milestones.map((m) => (
              <Card key={m.id} className="bg-card/60">
                <CardContent className="flex flex-wrap items-baseline justify-between gap-2 py-3">
                  <div>
                    <p className="font-medium">{m.title}</p>
                    {m.notes ? <p className="text-sm text-muted-foreground">{m.notes}</p> : null}
                  </div>
                  <span className="text-sm text-muted-foreground">
                    {m.category} · {m.achievedOn}
                  </span>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No milestones yet — your first baseline re-test belongs here.</p>
        )}
        <div className="mt-5 border-t border-border/60 pt-5">
          <MilestoneForm />
        </div>
      </SectionCard>

      {measurements.length === 0 ? (
        <EmptyState
          title="Start your baseline"
          body="Workbook Lab 1's six capability tests make excellent first milestones: Chair-to-Stand reps in 45 s, Incline Push-Up reps, Band/Towel Row reps, Glute Bridge hold, Dead Bug reps and Single-Leg Stance seconds."
        />
      ) : null}
    </div>
  );
}

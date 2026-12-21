import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { PageHeader, SectionCard, StatCard } from "@/components/app/ui";
import { JourneyTaskList, ReflectionBox } from "@/components/app/journey-client";
import { requirePageUser } from "@/lib/auth";
import * as learning from "@/lib/data/learning";
import { JOURNEY } from "@/content/journey";

export const metadata = { title: "12-Week Journey" };
export const dynamic = "force-dynamic";

export default async function JourneyPage({ searchParams }: PageProps<"/journey">) {
  const { userId } = await requirePageUser();
  const params = await searchParams;
  const [completions, reflections] = await Promise.all([
    learning.getJourneyCompletions(userId),
    learning.getJourneyReflections(userId),
  ]);
  const completedKeys = completions.map((c) => `${c.weekNumber}:${c.taskKey}`);
  const doneSet = new Set(completedKeys);

  const totalTasks = JOURNEY.reduce((n, w) => n + w.tasks.length, 0);
  const doneTasks = completions.length;
  const firstIncompleteWeek = JOURNEY.find((w) => w.tasks.some((t) => !doneSet.has(`${w.weekNumber}:${t.key}`)));
  const selectedWeek = Math.min(
    Math.max(1, Number(params.week ?? firstIncompleteWeek?.weekNumber ?? 1) || 1),
    12,
  );
  const week = JOURNEY[selectedWeek - 1];
  const weekCompletedKeys = week.tasks.filter((t) => doneSet.has(`${week.weekNumber}:${t.key}`)).map((t) => t.key);
  const reflection = reflections.find((r) => r.weekNumber === selectedWeek);
  const weekDone = JOURNEY.filter((w) => w.tasks.every((t) => doneSet.has(`${w.weekNumber}:${t.key}`))).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="12-Week Transformation Journey"
        description="The book's 90-day arc: form (weeks 1–4), volume (5–8), identity (9–12). Track each week's tasks, habits and reflections."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Tasks completed" value={`${doneTasks}/${totalTasks}`} />
        <StatCard label="Weeks fully complete" value={`${weekDone}/12`} />
        <StatCard label="Reflections written" value={reflections.length} hint="One prompt per week" />
      </div>

      <SectionCard title="Journey overview" description="Green weeks are complete. Click any week to open it.">
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6 lg:grid-cols-12">
          {JOURNEY.map((w) => {
            const complete = w.tasks.every((t) => doneSet.has(`${w.weekNumber}:${t.key}`));
            const partial = w.tasks.some((t) => doneSet.has(`${w.weekNumber}:${t.key}`));
            return (
              <Link
                key={w.weekNumber}
                href={`/journey?week=${w.weekNumber}`}
                className={`rounded-lg border p-2 text-center text-sm transition ${
                  selectedWeek === w.weekNumber
                    ? "border-primary bg-primary text-primary-foreground"
                    : complete
                      ? "border-primary/60 bg-primary/15"
                      : partial
                        ? "border-primary/40 bg-primary/5"
                        : "border-border/60 hover:border-primary/50"
                }`}
                title={w.title}
              >
                <span className="block font-bold">{w.weekNumber}</span>
              </Link>
            );
          })}
        </div>
        <Progress className="mt-4" value={(doneTasks / totalTasks) * 100} />
      </SectionCard>

      <Card>
        <CardContent className="space-y-6 py-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <Badge variant="secondary">Week {week.weekNumber} of 12</Badge>
              <h2 className="mt-2 text-2xl font-bold tracking-tight">{week.title}</h2>
              <p className="text-muted-foreground">{week.theme}</p>
            </div>
            {weekDone > 0 ? <Badge>{weekDone} week{weekDone === 1 ? "" : "s"} complete</Badge> : null}
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Training objectives</h3>
              <ul className="mt-2 ml-5 list-disc space-y-1 text-sm">
                {week.trainingObjectives.map((o, i) => <li key={i}>{o}</li>)}
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Learning objectives</h3>
              <ul className="mt-2 ml-5 list-disc space-y-1 text-sm">
                {week.learningObjectives.map((o, i) => <li key={i}>{o}</li>)}
              </ul>
            </div>
          </div>

          <div>
            <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">This week&apos;s tasks</h3>
            <JourneyTaskList weekNumber={week.weekNumber} tasks={week.tasks} completedKeys={weekCompletedKeys} />
          </div>

          <div>
            <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Habit goals</h3>
            <div className="grid gap-2 sm:grid-cols-3">
              {week.habits.map((h) => (
                <div key={h.habitKey} className="rounded-xl border border-border/60 p-3 text-sm">
                  <p className="font-medium">{h.label}</p>
                  <p className="text-muted-foreground">Target: {h.target}</p>
                </div>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Log the daily values on the <Link href="/recovery" className="underline">Recovery</Link> page.
            </p>
          </div>

          <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 text-sm">
            <p className="font-semibold">Checkpoint</p>
            <p className="mt-1 text-muted-foreground">{week.checkpoint}</p>
          </div>

          <div>
            <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Reflection</h3>
            <p className="mb-2 text-sm text-muted-foreground">{week.reflectionPrompt}</p>
            <ReflectionBox weekNumber={week.weekNumber} initialResponse={reflection?.response ?? ""} />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/app/ui";
import { WorkoutPlayer, type PlayerExercise } from "@/components/app/workout-player";
import { requirePageUser } from "@/lib/auth";
import * as core from "@/lib/data/core";
import { getExercise } from "@/content/exercises";
import { getDb } from "@/lib/db";
import { workoutCompletions } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export default async function WorkoutDetailPage({ params }: PageProps<"/workouts/[sessionId]">) {
  const { userId } = await requirePageUser();
  const { sessionId } = await params;
  const session = await core.getSession(userId, sessionId);
  if (!session) notFound();

  const db = getDb();
  const completionRows = await db
    .select()
    .from(workoutCompletions)
    .where(and(eq(workoutCompletions.sessionId, sessionId), eq(workoutCompletions.clerkUserId, userId)))
    .limit(1);
  const completion = completionRows[0] ?? null;

  const plannedExercises = (session.exercises ?? []) as {
    slug: string;
    name: string;
    sets: number;
    reps: string;
    restSec: number;
    cue: string | null;
  }[];

  const exercises: PlayerExercise[] = plannedExercises.map((planned) => {
    const def = getExercise(planned.slug);
    const isRow = planned.slug === "band-towel-row";
    const name = isRow && def
      ? def.name.replace("Towel / Band", planned.name.startsWith("Band") ? "Band" : "Towel")
      : def?.name ?? planned.name;
    return {
      slug: planned.slug,
      name,
      sets: planned.sets ?? def?.defaultSets ?? 3,
      reps: planned.reps ?? def?.defaultReps ?? "10",
      restSec: planned.restSec ?? def?.defaultRestSec ?? 30,
      cue: planned.cue ?? def?.cue ?? null,
      videoUrl: def?.videoUrl ?? null,
      imageUrl: def?.imageUrl ?? null,
      description: def?.description ?? "",
      regression: def?.regression ?? null,
      progression: def?.progression ?? null,
    };
  });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title={session.title}
        description={`Week ${session.weekNumber} · ${session.day} · ${session.discipline} · ${session.minutes} min · ${session.intensity === "hard" ? "hard (the 20%)" : "easy"}`}
        actions={<Badge variant={session.status === "completed" ? "default" : session.status === "skipped" ? "outline" : "secondary"}>{session.status}</Badge>}
      />
      <WorkoutPlayer
        sessionId={session.id}
        exercises={exercises}
        plannedMinutes={session.minutes}
        alreadyCompleted={session.status === "completed"}
      />
      {completion ? (
        <p className="text-sm text-muted-foreground">
          Last completed {new Date(completion.completedAt).toLocaleString()}
          {completion.actualMinutes ? ` · ${completion.actualMinutes} min` : ""}
          {completion.perceivedEffort ? ` · RPE ${completion.perceivedEffort}` : ""}
          {completion.exercisesDone.length ? ` · ${completion.exercisesDone.length}/${plannedExercises.length} exercises` : ""}
        </p>
      ) : null}
    </div>
  );
}

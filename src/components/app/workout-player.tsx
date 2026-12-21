"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, CircleSlash, Loader2, PlayCircle } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { completeWorkoutAction, setWorkoutStatusAction } from "@/lib/actions";

export interface PlayerExercise {
  slug: string;
  name: string;
  sets: number;
  reps: string;
  restSec: number;
  cue: string | null;
  videoUrl: string | null;
  imageUrl: string | null;
  description: string;
  regression: string | null;
  progression: string | null;
}

export function WorkoutPlayer({
  sessionId,
  exercises,
  plannedMinutes,
  alreadyCompleted,
}: {
  sessionId: string;
  exercises: PlayerExercise[];
  plannedMinutes: number;
  alreadyCompleted: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [done, setDone] = useState<Set<string>>(new Set(alreadyCompleted ? exercises.map((e) => e.slug) : []));
  const [minutes, setMinutes] = useState(String(plannedMinutes));
  const [effort, setEffort] = useState("5");
  const [notes, setNotes] = useState("");

  const allDone = exercises.length > 0 && done.size === exercises.length;

  function toggle(slug: string) {
    setDone((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  }

  function complete() {
    startTransition(async () => {
      const result = await completeWorkoutAction({
        sessionId,
        actualMinutes: Number(minutes) || plannedMinutes,
        perceivedEffort: Number(effort),
        exercisesDone: [...done],
        notes: notes || null,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Session completed — streak safe, see you next scheduled day.");
      router.refresh();
    });
  }

  function skip() {
    startTransition(async () => {
      const result = await setWorkoutStatusAction({ sessionId, status: "skipped" });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast("Session skipped — the schedule resumes at the next session, never at a punishment.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      {exercises.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            This is a guided-flow session (walk, mobility, yoga, HIIT or rest). Follow the title as
            written — the book&apos;s Ready-to-Use Workouts chapter covers each format in detail.
          </CardContent>
        </Card>
      ) : (
        exercises.map((ex) => (
          <Card key={ex.slug} className={done.has(ex.slug) ? "border-primary/60 bg-primary/5" : ""}>
            <CardContent className="space-y-3 py-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <Checkbox
                    id={`ex-${ex.slug}`}
                    checked={done.has(ex.slug)}
                    onCheckedChange={() => toggle(ex.slug)}
                    aria-label={`Mark ${ex.name} complete`}
                    className="mt-1"
                  />
                  <div>
                    <Label htmlFor={`ex-${ex.slug}`} className="cursor-pointer text-base font-semibold">
                      {ex.name}
                    </Label>
                    <p className="text-sm text-muted-foreground">
                      {ex.sets} sets · {ex.reps} · rest {ex.restSec}s
                    </p>
                    {ex.cue ? <p className="mt-0.5 text-sm italic text-muted-foreground">&ldquo;{ex.cue}&rdquo;</p> : null}
                  </div>
                </div>
                <Badge variant="secondary">{done.has(ex.slug) ? "done" : "to do"}</Badge>
              </div>
              <p className="text-sm text-muted-foreground">{ex.description}</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {ex.videoUrl ? (
                  <video src={ex.videoUrl} controls preload="none" className="w-full rounded-xl border border-border/60" />
                ) : ex.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={ex.imageUrl} alt={`${ex.name} form illustration`} className="w-full max-w-xs rounded-xl border border-border/60" />
                ) : null}
                <div className="space-y-1.5 text-sm">
                  {ex.regression ? (
                    <p><span className="font-medium">Regression (yellow light):</span> <span className="text-muted-foreground">{ex.regression}</span></p>
                  ) : null}
                  {ex.progression ? (
                    <p><span className="font-medium">Progression:</span> <span className="text-muted-foreground">{ex.progression}</span></p>
                  ) : null}
                  <p className="text-xs text-muted-foreground">
                    <span className="tl-dot green" /> muscle burn, deep stretch, breathe through it — continue
                    <br />
                    <span className="tl-dot yellow" /> pinching or dry joints — reduce range or regress
                    <br />
                    <span className="tl-dot red" /> sharp, catching, radiating pain — stop
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))
      )}

      <Card>
        <CardContent className="grid gap-4 py-5 sm:grid-cols-3">
          <div>
            <Label htmlFor="minutes">Actual minutes</Label>
            <Input id="minutes" type="number" inputMode="numeric" value={minutes} onChange={(e) => setMinutes(e.target.value)} className="mt-1.5" />
          </div>
          <div>
            <Label htmlFor="effort">Perceived effort (RPE 1–10)</Label>
            <Select value={effort} onValueChange={setEffort}>
              <SelectTrigger id="effort" className="mt-1.5"><SelectValue /></SelectTrigger>
              <SelectContent>
                {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                  <SelectItem key={n} value={String(n)}>{n}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="sm:col-span-3">
            <Label htmlFor="notes">Notes <span className="text-muted-foreground">(optional)</span></Label>
            <Textarea id="notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="How did it feel? Any yellow lights?" className="mt-1.5" />
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <Button size="lg" onClick={complete} disabled={pending || alreadyCompleted}>
          {pending ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Check className="mr-2 size-4" />}
          {alreadyCompleted ? "Completed" : allDone ? "Complete session" : `Complete (${done.size}/${exercises.length})`}
        </Button>
        {!alreadyCompleted ? (
          <Button variant="outline" onClick={skip} disabled={pending}>
            <CircleSlash className="mr-2 size-4" /> Skip today
          </Button>
        ) : null}
        {allDone && !alreadyCompleted ? (
          <p className="text-sm text-primary">All exercises checked — nice work.</p>
        ) : null}
      </div>
    </div>
  );
}

export function ResumeButton({ sessionId, label }: { sessionId: string; label?: string }) {
  return (
    <Button asChild size="sm">
      <a href={`/workouts/${sessionId}`}>
        <PlayCircle className="mr-1 size-4" />
        {label ?? "Open"}
      </a>
    </Button>
  );
}

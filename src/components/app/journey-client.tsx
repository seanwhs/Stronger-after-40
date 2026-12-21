"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { saveJourneyReflectionAction, toggleJourneyTaskAction } from "@/lib/actions";

export function JourneyTaskList({
  weekNumber,
  tasks,
  completedKeys,
}: {
  weekNumber: number;
  tasks: { key: string; label: string; kind: string; lessonIds?: string[] }[];
  completedKeys: string[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [optimistic, setOptimistic] = useState<Set<string>>(new Set(completedKeys));

  function toggle(taskKey: string) {
    const wasCompleted = optimistic.has(taskKey);
    setOptimistic((prev) => {
      const next = new Set(prev);
      if (next.has(taskKey)) next.delete(taskKey);
      else next.add(taskKey);
      return next;
    });
    startTransition(async () => {
      const result = await toggleJourneyTaskAction({ weekNumber, taskKey });
      if (!result.ok) {
        setOptimistic((prev) => {
          const next = new Set(prev);
          if (wasCompleted) next.add(taskKey);
          else next.delete(taskKey);
          return next;
        });
        toast.error(result.error);
        return;
      }
      router.refresh();
    });
  }

  const doneCount = tasks.filter((t) => optimistic.has(t.key)).length;

  return (
    <div className="space-y-2">
      {tasks.map((t) => {
        const done = optimistic.has(t.key);
        return (
          <button
            key={t.key}
            type="button"
            onClick={() => toggle(t.key)}
            disabled={pending}
            aria-pressed={done}
            className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
              done ? "border-primary bg-primary/10" : "border-border/60 hover:border-primary/50"
            }`}
          >
            <span
              className={`grid size-6 shrink-0 place-items-center rounded-full border ${
                done ? "border-primary bg-primary text-primary-foreground" : "border-border"
              }`}
            >
              {done ? <Check className="size-4" /> : null}
            </span>
            <span className="flex-1 text-sm">{t.label}</span>
            <span className="text-xs uppercase tracking-wide text-muted-foreground">{t.kind}</span>
          </button>
        );
      })}
      <p className="text-xs text-muted-foreground">
        {doneCount}/{tasks.length} tasks complete for week {weekNumber}
      </p>
    </div>
  );
}

export function ReflectionBox({
  weekNumber,
  initialResponse,
}: {
  weekNumber: number;
  initialResponse: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [value, setValue] = useState(initialResponse);

  function save() {
    startTransition(async () => {
      const result = await saveJourneyReflectionAction({ weekNumber, response: value });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Reflection saved — this is the part that compounds.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-3">
      <Textarea
        rows={4}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Write honestly — future you will read this."
      />
      <Button onClick={save} disabled={pending}>
        {pending ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Save className="mr-2 size-4" />}
        Save reflection
      </Button>
    </div>
  );
}

"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { generatePlanAction } from "@/lib/actions";

export function GeneratePlanPanel({ hasAssessment }: { hasAssessment: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [length, setLength] = useState<4 | 8 | 12>(4);

  function generate() {
    if (!hasAssessment) {
      toast.error("Complete the fitness assessment first — the plan is generated from it.");
      return;
    }
    startTransition(async () => {
      const result = await generatePlanAction({ durationWeeks: length });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Plan generated — every week validated against the book's rules.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        {[4, 8, 12].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setLength(n as 4 | 8 | 12)}
            aria-pressed={length === n}
            className={`rounded-xl border p-4 text-center transition ${
              length === n ? "border-primary bg-primary/10" : "border-border/60 hover:border-primary/50"
            }`}
          >
            <span className="block text-2xl font-bold">{n}</span>
            <span className="text-sm text-muted-foreground">weeks</span>
          </button>
        ))}
      </div>
      <Button size="lg" className="w-full" onClick={generate} disabled={pending}>
        {pending ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Sparkles className="mr-2 size-4" />}
        {hasAssessment ? "Generate my training plan" : "Assessment needed first"}
      </Button>
      <p className="text-sm text-muted-foreground">
        Generated programmes are general fitness guidance, not medical prescriptions. Every week is
        checked by the schedule validator: strength days non-consecutive, HIIT never back-to-back,
        ~80% of minutes easy, one mobility session minimum.
      </p>
    </div>
  );
}

export function WeekNavigator({
  durationWeeks,
  selected,
}: {
  durationWeeks: number;
  selected: number;
}) {
  const router = useRouter();
  return (
    <div className="flex flex-wrap gap-1.5">
      {Array.from({ length: durationWeeks }, (_, i) => i + 1).map((w) => (
        <button
          key={w}
          type="button"
          onClick={() => router.push(`/plan?week=${w}`)}
          aria-pressed={selected === w}
          className={`min-w-11 rounded-lg border px-3 py-2 text-sm font-semibold transition ${
            selected === w ? "border-primary bg-primary text-primary-foreground" : "border-border/60 hover:border-primary/50"
          }`}
        >
          {w}
        </button>
      ))}
    </div>
  );
}

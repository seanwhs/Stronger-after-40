"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { setHabitAction } from "@/lib/actions";

export const HABIT_DEFS = [
  { key: "sleep_hours", label: "Sleep hours", hint: "7–8 hours target", unit: "h", type: "number" },
  { key: "morning_mobility", label: "Morning mobility", hint: "5–15 minutes", unit: "done", type: "done" },
  { key: "water_litres", label: "Water", hint: "2–3 litres", unit: "L", type: "number" },
  { key: "balance_drill", label: "Balance drill", hint: "2–5 minutes", unit: "done", type: "done" },
  { key: "evening_winddown", label: "Evening wind-down", hint: "15-Min De-Stress Stretch", unit: "done", type: "done" },
  { key: "steps", label: "Steps / walk", hint: "Brisk walk today", unit: "done", type: "done" },
] as const;

export type HabitKey = (typeof HABIT_DEFS)[number]["key"];

export function HabitDayForm({
  initial,
}: {
  initial: Partial<Record<HabitKey, string>>;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [values, setValues] = useState<Partial<Record<HabitKey, string>>>(() => {
    const base: Partial<Record<HabitKey, string>> = {};
    for (const h of HABIT_DEFS) base[h.key] = initial[h.key] ?? "";
    return base;
  });
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));

  const filled = useMemo(() => Object.values(values).filter((v) => v && v.length > 0).length, [values]);

  function save() {
    startTransition(async () => {
      const entries = HABIT_DEFS.map((h) => ({ habitKey: h.key, value: values[h.key] ?? "" })).filter(
        (e) => e.value.length > 0,
      );
      for (const entry of entries) {
        const result = await setHabitAction({ loggedOn: date, habitKey: entry.habitKey, value: entry.value });
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
      }
      toast.success(`Saved ${entries.length} habit${entries.length === 1 ? "" : "s"} for ${date}.`);
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="hb-date">Date</Label>
        <Input id="hb-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mt-1.5 max-w-48" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {HABIT_DEFS.map((h) => (
          <div key={h.key} className="rounded-xl border border-border/60 p-3">
            <Label htmlFor={`hb-${h.key}`} className="font-medium">{h.label}</Label>
            <p className="text-xs text-muted-foreground">{h.hint}</p>
            {h.type === "number" ? (
              <Input
                id={`hb-${h.key}`}
                type="number"
                inputMode="decimal"
                min="0"
                max="24"
                step="0.5"
                placeholder={h.unit === "L" ? "2.5" : "7.5"}
                value={values[h.key] ?? ""}
                onChange={(e) => setValues((v) => ({ ...v, [h.key]: e.target.value }))}
                className="mt-2"
              />
            ) : (
              <label className="mt-2 flex cursor-pointer items-center gap-2 text-sm">
                <input
                  id={`hb-${h.key}`}
                  type="checkbox"
                  className="size-4 accent-[var(--primary)]"
                  checked={values[h.key] === "done"}
                  onChange={(e) => setValues((v) => ({ ...v, [h.key]: e.target.checked ? "done" : "" }))}
                />
                Done today
              </label>
            )}
          </div>
        ))}
      </div>
      <Button onClick={save} disabled={pending || filled === 0}>
        {pending ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Save className="mr-2 size-4" />}
        Save habits ({filled} filled)
      </Button>
    </div>
  );
}

export function HabitHistory({ history }: { history: { loggedOn: string; habitKey: string; value: string }[] }) {
  const byDate = useMemo(() => {
    const map = new Map<string, Map<string, string>>();
    for (const h of history) {
      const inner = map.get(h.loggedOn) ?? new Map<string, string>();
      inner.set(h.habitKey, h.value);
      map.set(h.loggedOn, inner);
    }
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0])).slice(0, 14);
  }, [history]);

  if (byDate.length === 0) {
    return <p className="text-sm text-muted-foreground">No habit records yet — log your first evening above.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-125 border-collapse text-sm">
        <thead>
          <tr>
            <th className="px-2 py-1.5 text-left font-medium text-muted-foreground">Date</th>
            {HABIT_DEFS.map((h) => (
              <th key={h.key} className="px-2 py-1.5 text-center font-medium text-muted-foreground">
                {h.label.split(" ")[0]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {byDate.map(([date, habits]) => (
            <tr key={date} className="border-t border-border/50">
              <td className="px-2 py-1.5 whitespace-nowrap">{date}</td>
              {HABIT_DEFS.map((h) => {
                const v = habits.get(h.key);
                return (
                  <td key={h.key} className="px-2 py-1.5 text-center">
                    {v == null ? (
                      <span className="text-border">·</span>
                    ) : h.type === "number" ? (
                      `${v}${h.unit}`
                    ) : (
                      <span className="tl-dot green inline-block" aria-label="done" />
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

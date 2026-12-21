"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Trophy } from "lucide-react";
import { toast } from "sonner";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { addMeasurementAction, addMilestoneAction } from "@/lib/actions";

const chartConfig = {
  weightKg: { label: "Weight (kg)", color: "var(--chart-1)" },
  waistCm: { label: "Waist (cm)", color: "var(--chart-2)" },
  restingHr: { label: "Resting HR", color: "var(--chart-3)" },
} satisfies ChartConfig;

export interface MeasurementPoint {
  recordedOn: string;
  weightKg: number | null;
  waistCm: number | null;
  restingHr: number | null;
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function MeasurementForm() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [form, setForm] = useState({
    recordedOn: today(),
    weightKg: "",
    bodyFatPct: "",
    waistCm: "",
    hipsCm: "",
    chestCm: "",
    armCm: "",
    thighCm: "",
    restingHr: "",
    notes: "",
  });

  function set(key: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function submit() {
    startTransition(async () => {
      const payload: Record<string, unknown> = { recordedOn: form.recordedOn };
      for (const key of ["weightKg", "bodyFatPct", "waistCm", "hipsCm", "chestCm", "armCm", "thighCm", "restingHr"] as const) {
        if (form[key] !== "") payload[key] = Number(form[key]);
      }
      if (form.notes) payload.notes = form.notes;
      const result = await addMeasurementAction(payload);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Measurement logged.");
      setForm((f) => ({ ...f, weightKg: "", bodyFatPct: "", waistCm: "", hipsCm: "", chestCm: "", armCm: "", thighCm: "", restingHr: "", notes: "" }));
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <Label htmlFor="m-date">Date</Label>
          <Input id="m-date" type="date" value={form.recordedOn} onChange={(e) => set("recordedOn", e.target.value)} className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="m-weight">Weight (kg)</Label>
          <Input id="m-weight" type="number" inputMode="decimal" value={form.weightKg} onChange={(e) => set("weightKg", e.target.value)} placeholder="—" className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="m-bf">Body fat % <span className="text-muted-foreground">(optional)</span></Label>
          <Input id="m-bf" type="number" inputMode="decimal" value={form.bodyFatPct} onChange={(e) => set("bodyFatPct", e.target.value)} placeholder="—" className="mt-1.5" />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-5">
        {(["waistCm", "hipsCm", "chestCm", "armCm", "thighCm"] as const).map((key) => (
          <div key={key}>
            <Label htmlFor={`m-${key}`}>{key.replace("Cm", " (cm)")}</Label>
            <Input id={`m-${key}`} type="number" inputMode="decimal" value={form[key]} onChange={(e) => set(key, e.target.value)} placeholder="—" className="mt-1.5" />
          </div>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="m-hr">Resting heart rate <span className="text-muted-foreground">(optional)</span></Label>
          <Input id="m-hr" type="number" inputMode="numeric" value={form.restingHr} onChange={(e) => set("restingHr", e.target.value)} placeholder="—" className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="m-notes">Notes</Label>
          <Input id="m-notes" value={form.notes} onChange={(e) => set("notes", e.target.value)} placeholder="e.g. measured before breakfast" className="mt-1.5" />
        </div>
      </div>
      <Button onClick={submit} disabled={pending}>
        {pending ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Plus className="mr-2 size-4" />}
        Log measurement
      </Button>
    </div>
  );
}

export function MilestoneForm() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("strength");
  const [achievedOn, setAchievedOn] = useState(today());
  const [notes, setNotes] = useState("");

  function submit() {
    startTransition(async () => {
      const result = await addMilestoneAction({ title, category, achievedOn, notes: notes || null });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Milestone recorded — capability markers beat vanity metrics.");
      setTitle("");
      setNotes("");
      router.refresh();
    });
  }

  return (
    <div className="grid gap-3 sm:grid-cols-4">
      <div className="sm:col-span-2">
        <Label htmlFor="ms-title">Milestone</Label>
        <Input id="ms-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. 18 chair-to-stands in 45 s" className="mt-1.5" />
      </div>
      <div>
        <Label htmlFor="ms-cat">Category</Label>
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger id="ms-cat" className="mt-1.5"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="strength">Strength</SelectItem>
            <SelectItem value="mobility">Mobility</SelectItem>
            <SelectItem value="endurance">Endurance</SelectItem>
            <SelectItem value="habit">Habit</SelectItem>
            <SelectItem value="life">Life</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label htmlFor="ms-date">Date</Label>
        <Input id="ms-date" type="date" value={achievedOn} onChange={(e) => setAchievedOn(e.target.value)} className="mt-1.5" />
      </div>
      <div className="sm:col-span-4">
        <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes (optional)" />
      </div>
      <div className="sm:col-span-4">
        <Button onClick={submit} disabled={pending || title.trim().length < 2}>
          {pending ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Trophy className="mr-2 size-4" />}
          Record milestone
        </Button>
      </div>
    </div>
  );
}

export function ProgressCharts({ points }: { points: MeasurementPoint[] }) {
  const data = useMemo(
    () =>
      points
        .slice()
        .sort((a, b) => a.recordedOn.localeCompare(b.recordedOn))
        .map((p) => ({
          date: p.recordedOn.slice(5),
          weightKg: p.weightKg,
          waistCm: p.waistCm,
          restingHr: p.restingHr,
        })),
    [points],
  );

  if (data.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Log your first measurement to see the trend lines. Numbers beat feelings when motivation negotiates.
      </p>
    );
  }

  return (
    <Tabs defaultValue="weight">
      <TabsList>
        <TabsTrigger value="weight">Weight</TabsTrigger>
        <TabsTrigger value="waist">Waist</TabsTrigger>
        <TabsTrigger value="hr">Resting HR</TabsTrigger>
      </TabsList>
      {(
        [
          ["weight", "weightKg"],
          ["waist", "waistCm"],
          ["hr", "restingHr"],
        ] as const
      ).map(([tab, key]) => (
        <TabsContent key={tab} value={tab}>
          <ChartContainer config={chartConfig} className="h-64 w-full">
            <LineChart data={data} margin={{ left: 12, right: 12 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis tickLine={false} axisLine={false} width={42} domain={["auto", "auto"]} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Line
                dataKey={key}
                type="monotone"
                stroke={`var(--color-${key})`}
                strokeWidth={2}
                dot={false}
                connectNulls
              />
            </LineChart>
          </ChartContainer>
        </TabsContent>
      ))}
    </Tabs>
  );
}

export function WeeklyConsistencyChart({ weeks }: { weeks: { label: string; sessions: number }[] }) {
  const config = { sessions: { label: "Sessions", color: "var(--chart-1)" } } satisfies ChartConfig;
  return (
    <ChartContainer config={config} className="h-48 w-full">
      <LineChart data={weeks} margin={{ left: 12, right: 12 }}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={30} domain={[0, "auto"]} />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Line dataKey="sessions" type="monotone" stroke="var(--color-sessions)" strokeWidth={2} dot />
      </LineChart>
    </ChartContainer>
  );
}

export function ChartCard({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">{title}</CardTitle>
        {description ? <CardDescription>{description}</CardDescription> : null}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

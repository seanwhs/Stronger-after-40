"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Calculator, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  addNutritionLogAction,
  deleteNutritionLogAction,
  setProteinTargetAction,
} from "@/lib/actions";
import { calculateProteinTargets } from "@/lib/planner/protein";
import { HAND_METHOD, NUTRITION_EDUCATION_NOTES, PROTEIN_FOODS } from "@/content/foods";

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function ProteinCalculator({
  savedWeightKg,
  savedGoal,
  savedMealsPerDay,
  savedRange,
}: {
  savedWeightKg?: number | null;
  savedGoal?: string | null;
  savedMealsPerDay?: number | null;
  savedRange?: { min: number; max: number; perMeal: number } | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [weight, setWeight] = useState(savedWeightKg ? String(savedWeightKg) : "");
  const [goal, setGoal] = useState(savedGoal ?? "maintain");
  const [meals, setMeals] = useState(String(savedMealsPerDay ?? 3));

  const estimate = useMemo(() => {
    const w = Number(weight);
    if (!Number.isFinite(w) || w <= 0) return null;
    try {
      return calculateProteinTargets({ weight: w, unit: "kg", goal: goal as "maintain", mealsPerDay: Number(meals) || 3 });
    } catch {
      return null;
    }
  }, [weight, goal, meals]);

  function save() {
    startTransition(async () => {
      const result = await setProteinTargetAction({ weightKg: Number(weight), goal, mealsPerDay: Number(meals) || 3 });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Protein target saved — log meals against it below.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      {savedRange ? (
        <p className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">
          <strong>Your saved target:</strong> {savedRange.min}–{savedRange.max} g/day · ~{savedRange.perMeal} g per meal
        </p>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <Label htmlFor="pc-weight">Weight (kg)</Label>
          <Input id="pc-weight" type="number" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="73" className="mt-1.5" />
        </div>
        <div>
          <Label htmlFor="pc-goal">Goal</Label>
          <Select value={goal} onValueChange={setGoal}>
            <SelectTrigger id="pc-goal" className="mt-1.5"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="maintain">Maintain</SelectItem>
              <SelectItem value="fat-loss">Fat loss</SelectItem>
              <SelectItem value="strength-gain">Strength gain</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="pc-meals">Meals per day</Label>
          <Select value={meals} onValueChange={setMeals}>
            <SelectTrigger id="pc-meals" className="mt-1.5"><SelectValue /></SelectTrigger>
            <SelectContent>
              {[2, 3, 4, 5].map((n) => (
                <SelectItem key={n} value={String(n)}>{n}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      {estimate ? (
        <div className="rounded-xl border border-border/60 bg-muted/40 p-4 text-sm">
          <p className="font-semibold">
            Daily range: {estimate.minGramsPerDay}–{estimate.maxGramsPerDay} g ({estimate.minGramsPerKg}–{estimate.maxGramsPerKg} g/kg) · ≈{estimate.perMealGrams} g per meal
          </p>
          <ul className="mt-2 ml-5 list-disc space-y-1 text-muted-foreground">
            {estimate.notes.map((n, i) => <li key={i}>{n}</li>)}
          </ul>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Enter your weight to see the Chapter 7 estimate.</p>
      )}
      <Button onClick={save} disabled={pending || !estimate}>
        {pending ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Calculator className="mr-2 size-4" />}
        Save as my target
      </Button>
      <p className="text-xs text-muted-foreground">
        Educational estimates from the book — not medical or dietetic advice. If you manage a medical
        condition, ask a registered dietitian.
      </p>
    </div>
  );
}

export function ProteinLogForm() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [loggedOn, setLoggedOn] = useState(today());
  const [mealSlot, setMealSlot] = useState("breakfast");
  const [proteinG, setProteinG] = useState("");

  function submit() {
    startTransition(async () => {
      const result = await addNutritionLogAction({ loggedOn, mealSlot, proteinG: Number(proteinG) });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(`Logged ${proteinG} g protein.`);
      setProteinG("");
      router.refresh();
    });
  }

  return (
    <div className="grid gap-3 sm:grid-cols-4">
      <div>
        <Label htmlFor="nl-date">Date</Label>
        <Input id="nl-date" type="date" value={loggedOn} onChange={(e) => setLoggedOn(e.target.value)} className="mt-1.5" />
      </div>
      <div>
        <Label htmlFor="nl-slot">Meal</Label>
        <Select value={mealSlot} onValueChange={setMealSlot}>
          <SelectTrigger id="nl-slot" className="mt-1.5"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="breakfast">Breakfast</SelectItem>
            <SelectItem value="lunch">Lunch</SelectItem>
            <SelectItem value="dinner">Dinner</SelectItem>
            <SelectItem value="snack">Snack</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label htmlFor="nl-g">Protein (g)</Label>
        <Input id="nl-g" type="number" inputMode="decimal" value={proteinG} onChange={(e) => setProteinG(e.target.value)} placeholder="30" className="mt-1.5" />
      </div>
      <div className="flex items-end">
        <Button className="w-full" onClick={submit} disabled={pending || !proteinG}>
          {pending ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Plus className="mr-2 size-4" />}
          Log
        </Button>
      </div>
    </div>
  );
}

export function DeleteLogButton({ id }: { id: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Delete log entry"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await deleteNutritionLogAction(id);
          router.refresh();
        })
      }
    >
      <Trash2 className="size-4" />
    </Button>
  );
}

export function DayProgress({ proteinSoFar, target }: { proteinSoFar: number; target: { min: number; max: number } | null }) {
  const max = target ? target.max : Math.max(proteinSoFar, 100);
  const pct = Math.min(100, (proteinSoFar / max) * 100);
  const inBand = target ? proteinSoFar >= target.min : false;
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-semibold">{Math.round(proteinSoFar)} g today</span>
        <span className={target ? (inBand ? "text-primary" : "text-muted-foreground") : "text-muted-foreground"}>
          {target ? `target ${target.min}–${target.max} g` : "set a target above"}
        </span>
      </div>
      <Progress value={pct} />
    </div>
  );
}

export function FoodReferenceTable() {
  return (
    <div className="overflow-x-auto rounded-xl border border-border/60">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Food</TableHead>
            <TableHead>Serving</TableHead>
            <TableHead>Protein</TableHead>
            <TableHead>Best slot</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {PROTEIN_FOODS.map((f) => (
            <TableRow key={f.name}>
              <TableCell className="font-medium">
                {f.name}
                {f.note ? <span className="block text-xs text-muted-foreground">{f.note}</span> : null}
              </TableCell>
              <TableCell>{f.serving}</TableCell>
              <TableCell className="font-semibold">{f.proteinG} g</TableCell>
              <TableCell className="text-muted-foreground">{f.slot.join(", ")}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function HandMethodCard() {
  return (
    <Card>
      <CardContent className="py-5">
        <h3 className="font-semibold">The hand method (Chapter 7.3)</h3>
        <p className="mt-1 text-sm text-muted-foreground">Your hand is a portion guide calibrated to your body — it travels everywhere and never needs charging.</p>
        <dl className="mt-3 space-y-2 text-sm">
          {HAND_METHOD.map((h) => (
            <div key={h.part} className="flex flex-wrap gap-2">
              <dt className="w-40 shrink-0 font-semibold">{h.part}</dt>
              <dd className="flex-1 text-muted-foreground">{h.what}</dd>
            </div>
          ))}
        </dl>
        <ul className="mt-4 ml-5 list-disc space-y-1 text-xs text-muted-foreground">
          {NUTRITION_EDUCATION_NOTES.map((n, i) => <li key={i}>{n}</li>)}
        </ul>
      </CardContent>
    </Card>
  );
}

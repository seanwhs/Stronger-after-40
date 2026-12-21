import { PageHeader, SectionCard, StatCard } from "@/components/app/ui";
import {
  DayProgress,
  DeleteLogButton,
  FoodReferenceTable,
  HandMethodCard,
  ProteinCalculator,
  ProteinLogForm,
} from "@/components/app/nutrition-client";
import { requirePageUser } from "@/lib/auth";
import * as core from "@/lib/data/core";
import { daysAgoIso, todayIso } from "@/lib/dates";

export const metadata = { title: "Nutrition & Protein" };
export const dynamic = "force-dynamic";

export default async function NutritionPage() {
  const { userId } = await requirePageUser();
  const today = todayIso();
  const weekAgo = daysAgoIso(6);

  const [target, logs] = await Promise.all([
    core.getProteinTarget(userId),
    core.getNutritionLogsForRange(userId, weekAgo, today),
  ]);

  const todayLogs = logs.filter((l) => l.loggedOn === today);
  const proteinSoFar = todayLogs.reduce((sum, l) => sum + Number(l.proteinG), 0);
  const targetRange = target
    ? { min: target.minGramsPerDay, max: target.maxGramsPerDay, perMeal: target.perMealGrams }
    : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Nutrition & Protein"
        description="The book's protein-first system: your daily range from Chapter 7, daily logging, and food references that make it practical."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Today's protein"
          value={`${Math.round(proteinSoFar)} g`}
          hint={targetRange ? `Target ${targetRange.min}–${targetRange.max} g` : "No target set yet"}
        />
        <StatCard
          label="Per-meal aim"
          value={targetRange ? `${targetRange.perMeal} g` : "—"}
          hint="The 25–40 g band per feeding"
        />
        <StatCard
          label="Logged this week"
          value={`${logs.length} entries`}
          hint={`${Math.round(logs.reduce((s, l) => s + Number(l.proteinG), 0))} g total`}
        />
      </div>

      <SectionCard title="Today's progress" description="Protein anchors at every meal — spreading beats cramming (anabolic resistance).">
        <DayProgress proteinSoFar={proteinSoFar} target={targetRange ? { min: targetRange.min, max: targetRange.max } : null} />
        <div className="mt-5 border-t border-border/60 pt-5">
          <ProteinLogForm />
        </div>
        {todayLogs.length > 0 ? (
          <div className="mt-4 space-y-1 text-sm">
            {todayLogs.map((l) => (
              <p key={l.id} className="flex items-baseline gap-2">
                <span className="w-20 text-muted-foreground">{l.mealSlot}</span>
                <span className="flex-1">{Number(l.proteinG).toFixed(0)} g</span>
                <DeleteLogButton id={l.id} />
              </p>
            ))}
          </div>
        ) : null}
      </SectionCard>

      <SectionCard
        title="Protein calculator"
        description="The original planner calculator: 1.2–1.6 g/kg with 5 g rounding; the floor rises to 1.4 for fat-loss and strength blocks."
      >
        <ProteinCalculator
          savedWeightKg={target ? Number(target.weightKg) : null}
          savedGoal={target?.goal}
          savedMealsPerDay={target?.mealsPerDay}
          savedRange={targetRange}
        />
      </SectionCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard title="Protein-forward foods" description="From the book's meal templates (Table 7.2) — pick one anchor per slot.">
          <FoodReferenceTable />
        </SectionCard>
        <HandMethodCard />
      </div>
    </div>
  );
}

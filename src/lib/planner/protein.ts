// Pure protein-math — no IO, no logging, fully deterministic.
// Ported verbatim from the original repository's tutorials/planner/src/protein.ts
// (which the website's protein calculator also mirrors).
//
// All numbers come from Chapter 7 ("Protein-First Nutrition") of the book:
// active adults 40+ need roughly 1.2–1.6 g of protein per kg of body weight,
// spread across meals of 25–40 g each to beat anabolic resistance.

import {
  PROTEIN_GOALS,
  ValidationError,
  type ProteinGoal,
  type ProteinInput,
  type ProteinTargets,
} from "./types";

const LB_PER_KG = 2.2046226218;

/** Grams per kilogram range for each goal preset (book, Chapter 7). */
const GOAL_RANGES: Record<ProteinGoal, { min: number; max: number }> = {
  maintain: { min: 1.2, max: 1.6 },
  // A mild deficit raises the per-kg floor to protect lean mass.
  "fat-loss": { min: 1.4, max: 1.6 },
  // Strength blocks sit at the high end because training creates
  // extra tissue turnover that protein must repair.
  "strength-gain": { min: 1.4, max: 1.6 },
};

/** Round to the nearest multiple of `step` (targets read better in 5 g steps). */
export function roundTo(value: number, step = 5): number {
  return Math.round(value / step) * step;
}

/** Convert any supported unit into kilograms. Throws ValidationError on junk input. */
export function toKilograms(weight: number, unit: "kg" | "lb"): number {
  if (!Number.isFinite(weight) || weight <= 0) {
    throw new ValidationError(
      `weight must be a positive number, received: ${String(weight)}`,
      "weight",
    );
  }
  if (unit !== "kg" && unit !== "lb") {
    throw new ValidationError(`unit must be "kg" or "lb", received: ${String(unit)}`, "unit");
  }
  const kg = unit === "kg" ? weight : weight / LB_PER_KG;
  if (kg < 30 || kg > 300) {
    // Outside plausible adult body weights — almost certainly a unit mix-up.
    throw new ValidationError(
      `weight of ${weight} ${unit} is outside the plausible adult range (30–300 kg); check the unit`,
      "weight",
    );
  }
  return Math.round(kg * 100) / 100;
}

/**
 * Calculate the daily protein targets for a 40+ trainee.
 *
 * - Daily range: 1.2–1.6 g/kg (tightened by the goal preset).
 * - Per-meal aim: daily midpoint split across meals, rounded to 5 g,
 *   which lands most adults in the book's 25–40 g per-meal band.
 */
export function calculateProteinTargets(input: ProteinInput): ProteinTargets {
  const goal: ProteinGoal = input.goal ?? "maintain";
  const mealsPerDay = input.mealsPerDay ?? 3;

  if (!PROTEIN_GOALS.includes(goal)) {
    throw new ValidationError(
      `goal must be one of ${PROTEIN_GOALS.join(", ")}, received: ${String(goal)}`,
      "goal",
    );
  }
  if (!Number.isInteger(mealsPerDay) || mealsPerDay < 1 || mealsPerDay > 8) {
    throw new ValidationError(
      `mealsPerDay must be an integer between 1 and 8, received: ${String(input.mealsPerDay)}`,
      "mealsPerDay",
    );
  }

  const weightKg = toKilograms(input.weight, input.unit);
  const { min, max } = GOAL_RANGES[goal];

  const minGramsPerDay = roundTo(weightKg * min);
  const maxGramsPerDay = roundTo(weightKg * max);
  const midpoint = (weightKg * min + weightKg * max) / 2;
  const perMealGrams = roundTo(midpoint / mealsPerDay);

  const notes: string[] = [
    "Spread protein across the day — 3–4 protein feedings beat one large dinner (anabolic resistance, Chapter 7).",
    `Aim for roughly ${perMealGrams} g per meal; the book's healthy band is 25–40 g per meal.`,
    "Pair each protein anchor with 8–10 g of fiber from vegetables, berries, or beans.",
  ];
  if (goal === "fat-loss") {
    notes.push("In a calorie deficit, keep protein at the upper end to protect lean mass and tame rebound hunger.");
  }
  if (goal === "strength-gain") {
    notes.push("On strength days, eat a light digestible carb 45–90 minutes before training for crisp power.");
  }

  return {
    weightKg,
    minGramsPerKg: min,
    maxGramsPerKg: max,
    minGramsPerDay,
    maxGramsPerDay,
    perMealGrams,
    mealsPerDay,
    goal,
    notes,
  };
}

// Shared vocabulary for the Stronger After 40 planner.
//
// Ported verbatim (algorithms and vocabulary unchanged) from the original
// repository's tutorials/planner/src/types.ts — the planner toolkit that
// Part 0–5 of the tutorial series builds. The book's Part V documents this
// exact vocabulary; the website, the workbook labs and the validator all
// share it. Only the import specifier style changed (bundler resolution).
//
// Every other file imports from here so concepts stay consistent
// with the book (Part I–III) and the training planner UI.

/** The movement disciplines used across the book's weekly blueprint. */
export const DISCIPLINES = [
  "strength",
  "walking",
  "jogging",
  "hiit",
  "yoga",
  "kickboxing",
  "mobility",
  "balance",
  "rest",
] as const;
export type Discipline = (typeof DISCIPLINES)[number];

/** Short day codes used in every WeekPlan JSON file. */
export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
export type Day = (typeof DAYS)[number];

/** "easy" maps to conversational Zone 2 effort; "hard" maps to HIIT-style effort. */
export type Intensity = "easy" | "hard";

export interface Session {
  day: Day;
  title: string;
  discipline: Discipline;
  minutes: number;
  intensity: Intensity;
}

export interface WeekPlan {
  name: string;
  sessions: Session[];
}

export type Severity = "error" | "warning" | "info";

export interface Issue {
  severity: Severity;
  /** Stable machine-readable code, e.g. "E_STRENGTH_CONSECUTIVE". */
  code: string;
  message: string;
  day?: Day;
}

export interface WeekSummary {
  totalMinutes: number;
  hardMinutes: number;
  easyMinutes: number;
  hardShare: number; // 0..1 — the share of hard minutes (80/20 rule)
  strengthSessions: number;
  aerobicMinutes: number; // walking + jogging + hiit + kickboxing
  perDiscipline: Record<Discipline, number>;
}

/** Protein goal presets — mirrors Chapter 7 of the book. */
export const PROTEIN_GOALS = ["maintain", "fat-loss", "strength-gain"] as const;
export type ProteinGoal = (typeof PROTEIN_GOALS)[number];

export interface ProteinInput {
  /** Body weight; unit decides how it is read. */
  weight: number;
  unit: "kg" | "lb";
  /** Protein goal preset. Default: "maintain". */
  goal?: ProteinGoal;
  /** Meals per day used to spread the daily target. Default: 3. */
  mealsPerDay?: number;
}

export interface ProteinTargets {
  weightKg: number;
  /** Grams of protein per kilogram of body weight, lower bound. */
  minGramsPerKg: number;
  /** Grams of protein per kilogram of body weight, upper bound. */
  maxGramsPerKg: number;
  minGramsPerDay: number;
  maxGramsPerDay: number;
  /** Practical per-meal aim, rounded to 5 g (the 25–40 g rule from the book). */
  perMealGrams: number;
  mealsPerDay: number;
  goal: ProteinGoal;
  notes: string[];
}

/** Thrown when user input or a JSON plan fails structural validation. */
export class ValidationError extends Error {
  readonly field: string;
  constructor(message: string, field: string) {
    super(message);
    this.name = "ValidationError";
    this.field = field;
  }
}

/** The book's traffic-light rule (Chapter 1.3), as data. */
export const TRAFFIC_LIGHTS = [
  {
    light: "green" as const,
    label: "Green — go",
    feelsLike: "Muscle burn, deep stretch, steady breathing effort, mild next-day stiffness that eases as you move.",
    action: "Continue. This is adaptation happening.",
  },
  {
    light: "yellow" as const,
    label: "Yellow — slow down",
    feelsLike: "Tightness or pinching at the end of a range of motion; a joint that feels dry or grumpy.",
    action: "Reduce range, slow the tempo, or switch to the exercise's regression. Reassess next session.",
  },
  {
    light: "red" as const,
    label: "Red — stop",
    feelsLike: "Sharp, catching, radiating, or swelling joint pain — pain that makes you wince or change your walk.",
    action: "Stop that movement immediately. Persistent red lights go to a qualified clinician.",
  },
];

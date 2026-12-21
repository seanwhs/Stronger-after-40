// Personalised plan generator — built on the ported planner engine.
//
// New code (not present in the original repository), but every rule it applies
// comes from the book: the Mon/Thu/Sat strength pattern and the beginner /
// intermediate week tables (Chapter 2), the ten-workout session menu
// (Chapter 4), the five-discipline portfolio (Chapter 5), the Strength Six
// circuit (Chapter 3/4.3) and the progression staircase with deload weeks
// (Chapter 2.6). Generated weeks are checked with the original validator.

import { validateWeekPlan } from "./schedule";
import { DAYS, type Day, type Discipline, type Issue, type Session, type WeekPlan } from "./types";

export type ExperienceLevel = "new" | "returning" | "experienced";
export type PlanLength = 4 | 8 | 12;

export interface AssessmentProfile {
  durationWeeks: PlanLength;
  trainingDaysPerWeek: number; // 2–6
  experienceLevel: ExperienceLevel;
  primaryGoals: string[]; // e.g. ["strength", "mobility", "energy", "fat-loss"]
  equipment: string[]; // slugs from the $0 kit + optional upgrades
  preferredDisciplines: Discipline[];
}

export interface PlannedExercise {
  slug: string;
  name: string;
  sets: number;
  reps: string;
  restSec: number;
  cue: string | null;
  /** Alternate-side slots (Dead Bug / Split Squat rotate across strength days). */
  alternate?: boolean;
}

export interface GeneratedSession extends Session {
  /** Structured exercise list for guided strength sessions. */
  exercises: PlannedExercise[];
}

export interface GeneratedWeek {
  weekNumber: number;
  focus: string;
  isDeload: boolean;
  plan: WeekPlan;
  sessions: GeneratedSession[];
}

export interface GeneratedPlan {
  name: string;
  durationWeeks: PlanLength;
  trackLabel: string;
  weeks: GeneratedWeek[];
  /** Result of running the original validator over every generated week. */
  validatorIssues: { weekNumber: number; issues: Issue[] }[];
}

// ── The Strength Six (Chapter 3) — exercise slugs live in src/content/exercises.ts ──

const STRENGTH_SIX: { slug: string; name: string; cue: string }[] = [
  { slug: "chair-to-stand", name: "Chair-to-Stand", cue: "Hinge back, tap, drive up" },
  { slug: "incline-push-up", name: "Incline Push-Up", cue: "Straight line, elbows 45°" },
  { slug: "band-towel-row", name: "Band/Towel Row", cue: "Squeeze the blades one second" },
  { slug: "glute-bridge", name: "Glute Bridge", cue: "Heels drive, ribs down" },
  { slug: "dead-bug", name: "Dead Bug", cue: "Back stays glued to the floor" },
  { slug: "assisted-split-squat", name: "Assisted Split Squat", cue: "Front shin vertical" },
];

function hasBand(equipment: string[]): boolean {
  return equipment.includes("band");
}

/** Pick the row variant the trainee can actually load (book, 3.2 #3). */
function rowName(equipment: string[]): string {
  return hasBand(equipment) ? "Band Row" : "Towel Row";
}

function strengthExercises(profile: AssessmentProfile, weekNumber: number, isDeload: boolean): PlannedExercise[] {
  const { experienceLevel } = profile;
  // Beginner track: 30 s work / 45 s rest, 2–3 rounds (book, 4.3).
  // Intermediate+: 45 s work / 30 s rest, 3–4 rounds; tempo lever from week 3.
  const base = experienceLevel === "new" ? 2 : experienceLevel === "returning" ? 3 : 3;
  const rounds = isDeload ? Math.max(2, base - 1) : Math.min(base + Math.floor((weekNumber - 1) / 3), base + 1);
  const work = experienceLevel === "new" ? 30 : 45;
  const rest = experienceLevel === "new" ? 45 : 30;
  const tempo = !isDeload && weekNumber >= 3 && experienceLevel !== "new";

  const tempoNote = tempo ? " · 3–4 s lowering" : "";
  const half = Math.ceil(STRENGTH_SIX.length / 2);
  // Chapter 4.3: Dead Bug and Assisted Split Squat alternate between the two
  // strength days of the week — the generator marks day variants instead.
  return STRENGTH_SIX.map((ex, index) => {
    const name = ex.slug === "band-towel-row" ? rowName(profile.equipment) : ex.name;
    return {
      slug: ex.slug,
      name,
      sets: rounds,
      reps: `${work}s work / ${rest}s rest${tempoNote}`,
      restSec: rest,
      cue: ex.cue,
      // Slots 5 and 6 alternate: strength day variant passed via `alternate`.
      alternate: index >= half,
    };
  });
}

type DayTemplate = {
  day: Day;
  discipline: Discipline;
  title: string;
  minutes: number;
  intensity: "easy" | "hard";
  exercises?: "strength";
};

/**
 * Weekly skeleton by training-days-per-week, following the book's beginner
 * week (Table 2.2) and intermediate week (Table 2.3) with the five
 * disciplines of Chapter 5 filling the remaining days.
 */
function weekSkeleton(profile: AssessmentProfile): DayTemplate[] {
  const days = Math.min(6, Math.max(2, Math.round(profile.trainingDaysPerWeek)));
  const exp = profile.experienceLevel;
  const likes = profile.preferredDisciplines;

  const morningMobility: DayTemplate = {
    day: "Tue", discipline: "mobility",
    title: "15-Min Morning Mobility + 20-Min Brisk Walk", minutes: 35, intensity: "easy",
  };
  const activeRecovery: DayTemplate = {
    day: "Wed", discipline: "yoga",
    title: exp === "new" ? "Active Recovery — Evening De-Stress Stretch + easy stroll" : "20-Min Mobility & Restore Yoga Flow + easy stroll",
    minutes: exp === "new" ? 25 : 30, intensity: "easy",
  };
  const hiit: DayTemplate = {
    day: "Fri", discipline: "hiit",
    title: "18-Min Zero-Jump HIIT Circuit + Mobility", minutes: 20, intensity: "hard",
  };
  const cardio: DayTemplate = {
    day: "Fri", discipline: "walking",
    title: "20-Min Low-Impact Cardio Circuit", minutes: 20, intensity: "easy",
  };
  const outdoor: DayTemplate = {
    day: "Sat", discipline: "walking",
    title: "Outdoor Walk / Family Activity + Mobility", minutes: 40, intensity: "easy",
  };
  const jog: DayTemplate = {
    day: "Sat", discipline: "jogging",
    title: "20-Min Walk-to-Jog Foundation", minutes: 20, intensity: "easy",
  };
  const kickboxing: DayTemplate = {
    day: "Wed", discipline: "kickboxing",
    title: "20-Min Stress-Busting Kickboxing Flow", minutes: 20, intensity: "easy",
  };
  const rest: DayTemplate = { day: "Sun", discipline: "rest", title: "Full rest & reset (light stretching optional)", minutes: 10, intensity: "easy" };

  switch (days) {
    case 2: {
      // Table 2.2 beginner week minus the third strength day.
      const third = likes.includes("kickboxing") ? kickboxing : likes.includes("jogging") ? jog : cardio;
      return [
        { day: "Mon", discipline: "strength", title: "30-Min Full-Body Strength (Track A) + 10-Min Walk", minutes: 40, intensity: "easy", exercises: "strength" },
        morningMobility, activeRecovery,
        { day: "Thu", discipline: "strength", title: "30-Min Full-Body Strength (Track A) + Balance drill", minutes: 32, intensity: "easy", exercises: "strength" },
        third,
        rest,
      ];
    }
    case 3: {
      return [
        { day: "Mon", discipline: "strength", title: `30-Min Full-Body Strength (Track ${exp === "new" ? "A" : "B"}) + 15-Min Walk`, minutes: 45, intensity: "easy", exercises: "strength" },
        morningMobility, activeRecovery,
        { day: "Thu", discipline: "strength", title: `30-Min Full-Body Strength (Track ${exp === "new" ? "A" : "B"}) + Single-Leg Balance Finisher`, minutes: 35, intensity: "easy", exercises: "strength" },
        exp === "new" ? cardio : hiit,
        { day: "Sat", discipline: "strength", title: `Combo Day — Strength (Track ${exp === "new" ? "A" : "B"}) + 10-Min Shadow Kickboxing`, minutes: 40, intensity: "easy", exercises: "strength" },
        rest,
      ];
    }
    case 4: {
      return [
        { day: "Mon", discipline: "strength", title: `30-Min Full-Body Strength (Track B) + 15-Min Walk`, minutes: 45, intensity: "easy", exercises: "strength" },
        morningMobility, activeRecovery,
        { day: "Thu", discipline: "strength", title: "30-Min Full-Body Strength (Track B) + Single-Leg Balance Finisher", minutes: 35, intensity: "easy", exercises: "strength" },
        hiit,
        { day: "Sat", discipline: "strength", title: "Combo Day — Strength (Track B) + 10-Min Shadow Kickboxing", minutes: 40, intensity: "easy", exercises: "strength" },
        rest,
      ];
    }
    default: {
      // 5–6 days: the full intermediate week of Table 2.3.
      const extra: DayTemplate | null =
        days >= 6 ? (likes.includes("jogging") ? jog : outdoor) : null;
      const base: DayTemplate[] = [
        { day: "Mon", discipline: "strength", title: "30-Min Full-Body Strength (Track B) + 15-Min Walk", minutes: 45, intensity: "easy", exercises: "strength" },
        morningMobility, activeRecovery,
        { day: "Thu", discipline: "strength", title: "30-Min Full-Body Strength (Track B) + Single-Leg Balance Finisher", minutes: 35, intensity: "easy", exercises: "strength" },
        hiit,
        { day: "Sat", discipline: "strength", title: "Combo Day — Strength (Track B) + 10-Min Shadow Kickboxing", minutes: 40, intensity: "easy", exercises: "strength" },
      ];
      if (extra) base.push(rest);
      else base.push({ day: "Sun", discipline: "yoga", title: "Active Recovery — Restorative Yoga & Walk", minutes: 30, intensity: "easy" });
      return base;
    }
  }
}

const FOCUS_LADDER: { upto: number; label: string }[] = [
  { upto: 2, label: "Form first" },
  { upto: 5, label: "Build the base" },
  { upto: 7, label: "Progress one lever" },
  { upto: 10, label: "Own the tempo" },
  { upto: 12, label: "Peak & re-test" },
];

function focusFor(weekNumber: number): string {
  for (const step of FOCUS_LADDER) {
    if (weekNumber <= step.upto) return step.label;
  }
  return "Steady state";
}

/** Shrink minutes 30–40% on deload weeks (book, Chapter 8 deload protocol). */
function deloadMinutes(minutes: number): number {
  return Math.max(10, Math.round(minutes * 0.65));
}

export function generatePlan(profile: AssessmentProfile): GeneratedPlan {
  const skeleton = weekSkeleton(profile);
  const trackLabel =
    profile.experienceLevel === "new" ? "Track A — Form First" :
    profile.experienceLevel === "returning" ? "Track B — Build" :
    "Track C — Progress";

  const weeks: GeneratedWeek[] = [];
  for (let w = 1; w <= profile.durationWeeks; w += 1) {
    const deload = w % 6 === 0 && w < profile.durationWeeks;
    const sessions: GeneratedSession[] = skeleton.map((tpl) => ({
      day: tpl.day,
      discipline: tpl.discipline,
      title: deload ? `${tpl.title} (deload — 30–40% lighter)` : tpl.title,
      minutes: deload ? deloadMinutes(tpl.minutes) : tpl.minutes,
      intensity: tpl.intensity,
      exercises:
        tpl.exercises === "strength"
          ? strengthExercises(profile, w, deload)
          : [],
    }));

    const plan: WeekPlan = {
      name: `Week ${w} — ${focusFor(w)}${deload ? " (deload)" : ""}`,
      sessions: sessions.map((session) => ({
        day: session.day,
        title: session.title,
        discipline: session.discipline,
        minutes: session.minutes,
        intensity: session.intensity,
      })),
    };
    weeks.push({ weekNumber: w, focus: focusFor(w), isDeload: deload, plan, sessions });
  }

  // Sanity: the generated weeks must satisfy the book's own validator.
  const validatorIssues = weeks
    .map((week) => ({ weekNumber: week.weekNumber, issues: validateWeekPlan(week.plan) }))
    .filter((entry) => entry.issues.some((issue) => issue.severity === "error" || issue.severity === "warning"));

  const name = `Stronger After 40 — ${profile.durationWeeks}-Week ${trackLabel}`;
  return { name, durationWeeks: profile.durationWeeks, trackLabel, weeks, validatorIssues };
}

/** All day codes the scheduler can emit — re-exported for UI week strips. */
export const PLAN_DAYS = DAYS;

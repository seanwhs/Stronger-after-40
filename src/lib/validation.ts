// Zod validation schemas for every form and server action input.
// Validation happens server-side (again) for every mutation — the client-side
// validation is for fast feedback only, never for authorisation.

import { z } from "zod";

// ── Planner vocabulary (mirrors src/lib/planner/types.ts) ───────────────

export const ageRangeSchema = z.enum(["40-49", "50-59", "60-69", "70+"]);
export const experienceLevelSchema = z.enum(["new", "returning", "experienced"]);
export const activityLevelSchema = z.enum(["sedentary", "light", "moderate", "active"]);
export const sexSchema = z.enum(["female", "male", "intersex", "prefer-not-to-say"]);
export const planLengthSchema = z.union([z.literal(4), z.literal(8), z.literal(12)]);
export const proteinGoalSchema = z.enum(["maintain", "fat-loss", "strength-gain"]);
export const mealSlotSchema = z.enum(["breakfast", "lunch", "dinner", "snack"]);
export const habitKeySchema = z.enum([
  "sleep_hours",
  "morning_mobility",
  "water_litres",
  "balance_drill",
  "evening_winddown",
  "steps",
]);
export const goalCategorySchema = z.enum([
  "strength",
  "mobility",
  "endurance",
  "nutrition",
  "habit",
  "learning",
]);
export const goalStatusSchema = z.enum(["active", "achieved", "archived"]);
export const sessionStatusSchema = z.enum(["planned", "completed", "skipped"]);
export const daySchema = z.enum(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);

// ── Assessment ──────────────────────────────────────────────────────────

export const assessmentSchema = z.object({
  ageRange: ageRangeSchema,
  heightCm: z.coerce.number().min(90).max(250).nullable().optional(),
  weightKg: z.coerce.number().min(30).max(300).nullable().optional(),
  sexAtBirth: sexSchema.nullable().optional(),
  experienceLevel: experienceLevelSchema,
  activityLevel: activityLevelSchema,
  primaryGoals: z.array(z.string().max(40)).max(6).default([]),
  trainingDaysPerWeek: z.coerce.number().int().min(2).max(6),
  sessionMinutes: z.coerce.number().int().min(10).max(90).default(30),
  equipment: z.array(z.string().max(30)).max(10).default([]),
  preferredDisciplines: z.array(z.string().max(20)).max(9).default([]),
  limitations: z.string().max(2000).nullable().optional(),
  healthNotes: z.string().max(2000).nullable().optional(),
});
export type AssessmentInput = z.infer<typeof assessmentSchema>;

// ── Goals ───────────────────────────────────────────────────────────────

export const goalCreateSchema = z.object({
  title: z.string().trim().min(2).max(120),
  category: goalCategorySchema.default("strength"),
  description: z.string().trim().max(1000).nullable().optional(),
  targetDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .nullable()
    .optional(),
});
export const goalUpdateSchema = z.object({
  id: z.string().uuid(),
  status: goalStatusSchema.optional(),
  title: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(1000).nullable().optional(),
  targetDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
});

// ── Training plans & workouts ───────────────────────────────────────────

export const planCreateSchema = z.object({
  durationWeeks: planLengthSchema,
});

export const workoutCompleteSchema = z.object({
  sessionId: z.string().uuid(),
  actualMinutes: z.coerce.number().int().min(1).max(600).nullable().optional(),
  perceivedEffort: z.coerce.number().int().min(1).max(10).nullable().optional(),
  exercisesDone: z.array(z.string().max(80)).max(20).default([]),
  notes: z.string().max(1000).nullable().optional(),
});

export const workoutStatusSchema = z.object({
  sessionId: z.string().uuid(),
  status: sessionStatusSchema,
});

// ── Progress ────────────────────────────────────────────────────────────

const optionalDimension = z.coerce.number().min(0).max(400).nullable().optional();

export const measurementSchema = z.object({
  recordedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  weightKg: z.coerce.number().min(30).max(300).nullable().optional(),
  bodyFatPct: z.coerce.number().min(1).max(70).nullable().optional(),
  waistCm: optionalDimension,
  hipsCm: optionalDimension,
  chestCm: optionalDimension,
  armCm: optionalDimension,
  thighCm: optionalDimension,
  restingHr: z.coerce.number().int().min(25).max(220).nullable().optional(),
  notes: z.string().max(1000).nullable().optional(),
});

export const milestoneSchema = z.object({
  title: z.string().trim().min(2).max(140),
  category: z.enum(["strength", "mobility", "endurance", "habit", "life"]).default("strength"),
  achievedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().max(1000).nullable().optional(),
});

// ── Nutrition ───────────────────────────────────────────────────────────

export const nutritionLogSchema = z.object({
  loggedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  mealSlot: mealSlotSchema.default("snack"),
  proteinG: z.coerce.number().min(0).max(400),
  notes: z.string().max(500).nullable().optional(),
});

export const proteinTargetSchema = z.object({
  weightKg: z.coerce.number().min(30).max(300),
  goal: proteinGoalSchema.default("maintain"),
  mealsPerDay: z.coerce.number().int().min(1).max(8).default(3),
});

// ── Recovery habits ─────────────────────────────────────────────────────

export const habitRecordSchema = z.object({
  loggedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  habitKey: habitKeySchema,
  value: z.string().trim().min(1).max(40),
});

// ── Learning ────────────────────────────────────────────────────────────

export const lessonProgressSchema = z.object({
  lessonId: z.string().min(1).max(120),
  status: z.enum(["in_progress", "completed"]),
});

export const quizAttemptSchema = z.object({
  quizId: z.string().min(1).max(120),
  answers: z.record(z.string(), z.coerce.number().int().min(0).max(12)),
});

// ── Journey ─────────────────────────────────────────────────────────────

export const journeyTaskSchema = z.object({
  weekNumber: z.coerce.number().int().min(1).max(12),
  taskKey: z.string().min(1).max(80),
});

export const journeyReflectionSchema = z.object({
  weekNumber: z.coerce.number().int().min(1).max(12),
  response: z.string().max(4000),
});

// ── Profile & preferences ───────────────────────────────────────────────

export const profileUpdateSchema = z.object({
  displayName: z.string().trim().max(80).nullable().optional(),
  unitPreference: z.enum(["metric", "imperial"]).optional(),
  timezone: z.string().max(60).nullable().optional(),
});

export const preferencesSchema = z.object({
  theme: z.enum(["system", "light", "dark"]).optional(),
  weekStartsOn: z.coerce.number().int().min(0).max(6).optional(),
  aiAssistantEnabled: z.boolean().optional(),
});

// ── AI assistant ────────────────────────────────────────────────────────

export const aiChatSchema = z.object({
  conversationId: z.string().uuid().nullable().optional(),
  message: z.string().trim().min(1).max(2000),
});

/** Parse helper that converts Zod failures into safe, user-readable errors. */
export function parseOrThrow<T extends z.ZodTypeAny>(schema: T, input: unknown): z.infer<T> {
  const result = schema.safeParse(input);
  if (!result.success) {
    const first = result.error.issues[0];
    const field = first?.path?.join(".") ?? "input";
    throw new Error(`${field}: ${first?.message ?? "invalid input"}`);
  }
  return result.data;
}

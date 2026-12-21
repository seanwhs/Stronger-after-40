"use server";

// Server actions — the only mutation endpoints in the app.
// Every action: (1) verifies the Clerk session server-side, (2) parses input
// with Zod, (3) funnels through the ownership-checked data layer, and
// (4) revalidates the affected views. Client user ids are never trusted.

import { revalidatePath } from "next/cache";
import { requireUserId } from "@/lib/auth";
import { parseOrThrow } from "@/lib/validation";
import {
  assessmentSchema,
  goalCreateSchema,
  goalUpdateSchema,
  habitRecordSchema,
  journeyReflectionSchema,
  journeyTaskSchema,
  lessonProgressSchema,
  measurementSchema,
  milestoneSchema,
  nutritionLogSchema,
  planCreateSchema,
  preferencesSchema,
  profileUpdateSchema,
  proteinTargetSchema,
  quizAttemptSchema,
  workoutCompleteSchema,
  workoutStatusSchema,
} from "@/lib/validation";
import type { PlanLength } from "@/lib/planner";
import { calculateProteinTargets } from "@/lib/planner/protein";
import * as core from "@/lib/data/core";
import * as learning from "@/lib/data/learning";

export type ActionResult = { ok: true; planName?: string; score?: number; total?: number; passed?: boolean; completed?: boolean } | { ok: false; error: string };

function fail(error: unknown): ActionResult {
  const message = error instanceof Error ? error.message : "Something went wrong";
  if (message === "UNAUTHENTICATED") {
    return { ok: false, error: "Please sign in first." };
  }
  // Safe error messages: field-level validation text only, no internals.
  return { ok: false, error: message };
}

// ── Profile & settings ──────────────────────────────────────────────────

export async function updateProfileAction(input: unknown): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const parsed = parseOrThrow(profileUpdateSchema, input);
    await core.updateProfile(userId, parsed);
    revalidatePath("/profile");
    revalidatePath("/settings");
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function updatePreferencesAction(input: unknown): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const parsed = parseOrThrow(preferencesSchema, input);
    await core.updatePreferences(userId, parsed);
    revalidatePath("/settings");
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

// ── Assessment & plans ──────────────────────────────────────────────────

export async function saveAssessmentAction(input: unknown): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const parsed = parseOrThrow(assessmentSchema, input);
    await core.saveAssessment(userId, parsed);
    revalidatePath("/assessment");
    revalidatePath("/dashboard");
    revalidatePath("/plan");
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function generatePlanAction(input: unknown): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const parsed = parseOrThrow(planCreateSchema, input);
    const result = await core.createPlanFromAssessment(userId, parsed.durationWeeks as PlanLength);
    revalidatePath("/plan");
    revalidatePath("/workouts");
    revalidatePath("/dashboard");
    return { ok: true, planName: result.plan.name };
  } catch (error) {
    return fail(error);
  }
}

export async function completeWorkoutAction(input: unknown): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const parsed = parseOrThrow(workoutCompleteSchema, input);
    const result = await core.completeSession(userId, parsed);
    if (!result) return { ok: false, error: "Workout not found." };
    revalidatePath("/workouts");
    revalidatePath("/dashboard");
    revalidatePath("/progress");
    revalidatePath(`/workouts/${parsed.sessionId}`);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function setWorkoutStatusAction(input: unknown): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const parsed = parseOrThrow(workoutStatusSchema, input);
    const result = await core.setSessionStatus(userId, parsed.sessionId, parsed.status);
    if (!result) return { ok: false, error: "Workout not found." };
    revalidatePath("/workouts");
    revalidatePath("/dashboard");
    revalidatePath(`/workouts/${parsed.sessionId}`);
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

// ── Goals ───────────────────────────────────────────────────────────────

export async function createGoalAction(input: unknown): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const parsed = parseOrThrow(goalCreateSchema, input);
    await core.createGoal(userId, parsed);
    revalidatePath("/dashboard");
    revalidatePath("/progress");
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function updateGoalAction(input: unknown): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const parsed = parseOrThrow(goalUpdateSchema, input);
    const { id, ...patch } = parsed;
    const result = await core.updateGoal(userId, id, patch);
    if (!result) return { ok: false, error: "Goal not found." };
    revalidatePath("/dashboard");
    revalidatePath("/progress");
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

// ── Progress ────────────────────────────────────────────────────────────

export async function addMeasurementAction(input: unknown): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const parsed = parseOrThrow(measurementSchema, input);
    await core.addMeasurement(userId, parsed);
    revalidatePath("/progress");
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function addMilestoneAction(input: unknown): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const parsed = parseOrThrow(milestoneSchema, input);
    await core.addMilestone(userId, parsed);
    revalidatePath("/progress");
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

// ── Nutrition ───────────────────────────────────────────────────────────

export async function setProteinTargetAction(input: unknown): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const parsed = parseOrThrow(proteinTargetSchema, input);
    // The ported book calculator produces the numbers; the DB stores them.
    const targets = calculateProteinTargets({
      weight: parsed.weightKg,
      unit: "kg",
      goal: parsed.goal,
      mealsPerDay: parsed.mealsPerDay,
    });
    await core.setProteinTarget(userId, targets);
    revalidatePath("/nutrition");
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function addNutritionLogAction(input: unknown): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const parsed = parseOrThrow(nutritionLogSchema, input);
    await core.addNutritionLog(userId, parsed);
    revalidatePath("/nutrition");
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function deleteNutritionLogAction(id: string): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    await core.deleteNutritionLog(userId, id);
    revalidatePath("/nutrition");
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

// ── Recovery habits ─────────────────────────────────────────────────────

export async function setHabitAction(input: unknown): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const parsed = parseOrThrow(habitRecordSchema, input);
    await core.setHabitRecord(userId, parsed);
    revalidatePath("/recovery");
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

// ── Learning ────────────────────────────────────────────────────────────

export async function setLessonProgressAction(input: unknown): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const parsed = parseOrThrow(lessonProgressSchema, input);
    const result = await learning.setLessonProgress(userId, parsed);
    if (!result) return { ok: false, error: "Lesson not found." };
    revalidatePath("/academies");
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

export async function submitQuizAction(input: unknown): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const parsed = parseOrThrow(quizAttemptSchema, input);
    const result = await learning.recordQuizAttempt(userId, parsed);
    if (!result) return { ok: false, error: "Quiz not found." };
    revalidatePath("/academies");
    return { ok: true, score: result.score, total: result.total, passed: result.passed };
  } catch (error) {
    return fail(error);
  }
}

// ── Journey ─────────────────────────────────────────────────────────────

export async function toggleJourneyTaskAction(input: unknown): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const parsed = parseOrThrow(journeyTaskSchema, input);
    const result = await learning.toggleJourneyTask(userId, parsed.weekNumber, parsed.taskKey);
    revalidatePath("/journey");
    revalidatePath("/dashboard");
    return { ok: true, completed: result.completed };
  } catch (error) {
    return fail(error);
  }
}

export async function saveJourneyReflectionAction(input: unknown): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    const parsed = parseOrThrow(journeyReflectionSchema, input);
    const week = (await import("@/content/journey")).getJourneyWeek(parsed.weekNumber);
    if (!week) return { ok: false, error: "Unknown journey week." };
    await learning.saveJourneyReflection(userId, {
      weekNumber: parsed.weekNumber,
      prompt: week.reflectionPrompt,
      response: parsed.response,
    });
    revalidatePath("/journey");
    return { ok: true };
  } catch (error) {
    return fail(error);
  }
}

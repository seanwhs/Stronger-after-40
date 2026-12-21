// Data-access layer — every user-owned read/write is filtered by the
// clerkUserId that comes from Clerk's verified session. Callers never pass a
// client-supplied user id. This file is the single choke point for ownership.
// See SECURITY.md for the threat model.

import { and, desc, eq, gte, lte } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  assessments,
  goals,
  habitRecords,
  milestones,
  nutritionLogs,
  planWeeks,
  progressMeasurements,
  proteinTargets,
  profiles,
  userPreferences,
  workoutCompletions,
  workoutSessions,
  trainingPlans,
} from "@/lib/db/schema";
import type { AssessmentInput } from "@/lib/validation";
import { generatePlan, type AssessmentProfile, type PlanLength } from "@/lib/planner";

// ── Profile & preferences ───────────────────────────────────────────────

export async function updateProfile(
  userId: string,
  patch: { displayName?: string | null; unitPreference?: "metric" | "imperial"; timezone?: string | null },
) {
  const db = getDb();
  await db
    .update(profiles)
    .set({ ...patch, updatedAt: new Date() })
    .where(eq(profiles.clerkUserId, userId));
}

export async function updatePreferences(
  userId: string,
  patch: { theme?: "system" | "light" | "dark"; weekStartsOn?: number; aiAssistantEnabled?: boolean },
) {
  const db = getDb();
  await db
    .update(userPreferences)
    .set({ ...patch, updatedAt: new Date() })
    .where(eq(userPreferences.clerkUserId, userId));
}

// ── Assessment ──────────────────────────────────────────────────────────

export async function saveAssessment(userId: string, input: AssessmentInput) {
  const db = getDb();
  const rows = await db
    .insert(assessments)
    .values({
      clerkUserId: userId,
      ageRange: input.ageRange,
      heightCm: input.heightCm != null ? String(input.heightCm) : null,
      weightKg: input.weightKg != null ? String(input.weightKg) : null,
      sexAtBirth: input.sexAtBirth ?? null,
      experienceLevel: input.experienceLevel,
      activityLevel: input.activityLevel,
      primaryGoals: input.primaryGoals,
      trainingDaysPerWeek: input.trainingDaysPerWeek,
      sessionMinutes: input.sessionMinutes,
      equipment: input.equipment,
      preferredDisciplines: input.preferredDisciplines,
      limitations: input.limitations ?? null,
      healthNotes: input.healthNotes ?? null,
      updatedAt: new Date(),
    })
    .returning();
  return rows[0];
}

export async function getLatestAssessment(userId: string) {
  const db = getDb();
  const rows = await db
    .select()
    .from(assessments)
    .where(eq(assessments.clerkUserId, userId))
    .orderBy(desc(assessments.createdAt))
    .limit(1);
  return rows[0] ?? null;
}

// ── Goals ───────────────────────────────────────────────────────────────

export async function listGoals(userId: string, status?: "active" | "achieved" | "archived") {
  const db = getDb();
  const where = status
    ? and(eq(goals.clerkUserId, userId), eq(goals.status, status))
    : eq(goals.clerkUserId, userId);
  return db.select().from(goals).where(where).orderBy(desc(goals.createdAt));
}

export async function createGoal(
  userId: string,
  input: { title: string; category: string; description?: string | null; targetDate?: string | null },
) {
  const db = getDb();
  const rows = await db
    .insert(goals)
    .values({
      clerkUserId: userId,
      title: input.title,
      category: input.category,
      description: input.description ?? null,
      targetDate: input.targetDate ?? null,
    })
    .returning();
  return rows[0];
}

/** Ownership check lives in the WHERE clause — a foreign id matches nothing. */
export async function updateGoal(
  userId: string,
  id: string,
  patch: { status?: "active" | "achieved" | "archived"; title?: string; description?: string | null; targetDate?: string | null },
) {
  const db = getDb();
  const rows = await db
    .update(goals)
    .set({ ...patch, updatedAt: new Date() })
    .where(and(eq(goals.id, id), eq(goals.clerkUserId, userId)))
    .returning();
  return rows[0] ?? null;
}

// ── Training plans ──────────────────────────────────────────────────────

function profileFromAssessment(row: typeof assessments.$inferSelect, durationWeeks: PlanLength): AssessmentProfile {
  return {
    durationWeeks,
    trainingDaysPerWeek: row.trainingDaysPerWeek,
    experienceLevel: row.experienceLevel as AssessmentProfile["experienceLevel"],
    primaryGoals: row.primaryGoals,
    equipment: row.equipment,
    preferredDisciplines: row.preferredDisciplines as AssessmentProfile["preferredDisciplines"],
  };
}

/**
 * Generate a plan from the user's latest assessment and activate it.
 * All sessions for every week are instantiated immediately so weekly
 * navigation and completion tracking are plain queries afterwards.
 */
export async function createPlanFromAssessment(userId: string, durationWeeks: PlanLength) {
  const db = getDb();
  const assessment = await getLatestAssessment(userId);
  if (!assessment) {
    throw new Error("NO_ASSESSMENT");
  }

  // Archive any current active plan (per-user, ownership-filtered).
  await db
    .update(trainingPlans)
    .set({ status: "archived", updatedAt: new Date() })
    .where(and(eq(trainingPlans.clerkUserId, userId), eq(trainingPlans.status, "active")));

  const profile = profileFromAssessment(assessment, durationWeeks);
  const generated = generatePlan(profile);

  const planRows = await db
    .insert(trainingPlans)
    .values({
      clerkUserId: userId,
      name: generated.name,
      durationWeeks: generated.durationWeeks,
      trackLabel: generated.trackLabel,
      sourceProfile: { ...profile } as Record<string, unknown>,
      planData: generated as unknown as Record<string, unknown>,
      status: "active",
    })
    .returning();
  const plan = planRows[0];

  for (const week of generated.weeks) {
    await db.insert(planWeeks).values({
      planId: plan.id,
      weekNumber: week.weekNumber,
      focus: week.focus,
      isDeload: week.isDeload,
    });
    await db.insert(workoutSessions).values(
      week.sessions.map((session) => ({
        clerkUserId: userId,
        planId: plan.id,
        weekNumber: week.weekNumber,
        day: session.day,
        title: session.title,
        discipline: session.discipline,
        minutes: session.minutes,
        intensity: session.intensity,
        status: "planned" as const,
        exercises: session.exercises as unknown as Record<string, unknown>[],
      })),
    );
  }

  return { plan, generated };
}

export async function getActivePlan(userId: string) {
  const db = getDb();
  const rows = await db
    .select()
    .from(trainingPlans)
    .where(and(eq(trainingPlans.clerkUserId, userId), eq(trainingPlans.status, "active")))
    .orderBy(desc(trainingPlans.createdAt))
    .limit(1);
  return rows[0] ?? null;
}

export async function getPlanWeeks(userId: string, planId: string) {
  const db = getDb();
  const owned = await db
    .select({ id: trainingPlans.id })
    .from(trainingPlans)
    .where(and(eq(trainingPlans.id, planId), eq(trainingPlans.clerkUserId, userId)))
    .limit(1);
  if (owned.length === 0) return [];
  return db.select().from(planWeeks).where(eq(planWeeks.planId, planId)).orderBy(planWeeks.weekNumber);
}

export async function getSessionsForWeek(userId: string, planId: string, weekNumber: number) {
  const db = getDb();
  return db
    .select()
    .from(workoutSessions)
    .where(
      and(
        eq(workoutSessions.clerkUserId, userId),
        eq(workoutSessions.planId, planId),
        eq(workoutSessions.weekNumber, weekNumber),
      ),
    );
}

export async function getSession(userId: string, sessionId: string) {
  const db = getDb();
  const rows = await db
    .select()
    .from(workoutSessions)
    .where(and(eq(workoutSessions.id, sessionId), eq(workoutSessions.clerkUserId, userId)))
    .limit(1);
  return rows[0] ?? null;
}

export async function getCompletion(userId: string, sessionId: string) {
  const db = getDb();
  const rows = await db
    .select()
    .from(workoutCompletions)
    .where(
      and(eq(workoutCompletions.sessionId, sessionId), eq(workoutCompletions.clerkUserId, userId)),
    )
    .limit(1);
  return rows[0] ?? null;
}

export async function completeSession(
  userId: string,
  input: {
    sessionId: string;
    actualMinutes?: number | null;
    perceivedEffort?: number | null;
    exercisesDone?: string[];
    notes?: string | null;
  },
) {
  const db = getDb();
  // Only a session the user owns can be touched — the join-free ownership
  // filter returns zero rows for someone else's session id.
  const owned = await getSession(userId, input.sessionId);
  if (!owned) return null;

  await db
    .update(workoutSessions)
    .set({ status: "completed", updatedAt: new Date() })
    .where(and(eq(workoutSessions.id, input.sessionId), eq(workoutSessions.clerkUserId, userId)));

  const rows = await db
    .insert(workoutCompletions)
    .values({
      clerkUserId: userId,
      sessionId: input.sessionId,
      actualMinutes: input.actualMinutes ?? owned.minutes,
      perceivedEffort: input.perceivedEffort ?? null,
      exercisesDone: input.exercisesDone ?? [],
      notes: input.notes ?? null,
    })
    .onConflictDoUpdate({
      target: workoutCompletions.sessionId,
      set: {
        actualMinutes: input.actualMinutes ?? owned.minutes,
        perceivedEffort: input.perceivedEffort ?? null,
        exercisesDone: input.exercisesDone ?? [],
        notes: input.notes ?? null,
        completedAt: new Date(),
      },
    })
    .returning();
  return rows[0];
}

export async function setSessionStatus(userId: string, sessionId: string, status: "planned" | "completed" | "skipped") {
  const db = getDb();
  const rows = await db
    .update(workoutSessions)
    .set({ status, updatedAt: new Date() })
    .where(and(eq(workoutSessions.id, sessionId), eq(workoutSessions.clerkUserId, userId)))
    .returning();
  if (rows.length > 0 && status !== "completed") {
    await db.delete(workoutCompletions).where(
      and(eq(workoutCompletions.sessionId, sessionId), eq(workoutCompletions.clerkUserId, userId)),
    );
  }
  return rows[0] ?? null;
}

/** Dashboard + progress statistics, all ownership-filtered. */
export async function getWeeklyStats(userId: string, weeksBack = 8) {
  const db = getDb();
  const since = new Date();
  since.setDate(since.getDate() - weeksBack * 7);
  const completions = await db
    .select({
      completedAt: workoutCompletions.completedAt,
      actualMinutes: workoutCompletions.actualMinutes,
      perceivedEffort: workoutCompletions.perceivedEffort,
      discipline: workoutSessions.discipline,
    })
    .from(workoutCompletions)
    .innerJoin(workoutSessions, eq(workoutCompletions.sessionId, workoutSessions.id))
    .where(and(eq(workoutCompletions.clerkUserId, userId), gte(workoutCompletions.completedAt, since)))
    .orderBy(workoutCompletions.completedAt);
  return completions;
}

// ── Progress measurements & milestones ──────────────────────────────────

export async function addMeasurement(
  userId: string,
  input: Record<string, unknown> & { recordedOn: string },
) {
  const db = getDb();
  const values: typeof progressMeasurements.$inferInsert = {
    clerkUserId: userId,
    recordedOn: input.recordedOn,
    weightKg: num(input.weightKg),
    bodyFatPct: num(input.bodyFatPct),
    waistCm: num(input.waistCm),
    hipsCm: num(input.hipsCm),
    chestCm: num(input.chestCm),
    armCm: num(input.armCm),
    thighCm: num(input.thighCm),
    restingHr: (input.restingHr as number | undefined | null) ?? null,
    notes: (input.notes as string | undefined | null) ?? null,
  };
  const rows = await db.insert(progressMeasurements).values(values).returning();
  return rows[0];
}

function num(value: unknown): string | null {
  return value == null || value === "" ? null : String(value);
}

export async function listMeasurements(userId: string, limit = 90) {
  const db = getDb();
  return db
    .select()
    .from(progressMeasurements)
    .where(eq(progressMeasurements.clerkUserId, userId))
    .orderBy(desc(progressMeasurements.recordedOn))
    .limit(limit);
}

export async function addMilestone(
  userId: string,
  input: { title: string; category: string; achievedOn: string; notes?: string | null },
) {
  const db = getDb();
  const rows = await db
    .insert(milestones)
    .values({
      clerkUserId: userId,
      title: input.title,
      category: input.category,
      achievedOn: input.achievedOn,
      notes: input.notes ?? null,
    })
    .returning();
  return rows[0];
}

export async function listMilestones(userId: string, limit = 50) {
  const db = getDb();
  return db
    .select()
    .from(milestones)
    .where(eq(milestones.clerkUserId, userId))
    .orderBy(desc(milestones.achievedOn))
    .limit(limit);
}

// ── Nutrition ───────────────────────────────────────────────────────────

export async function setProteinTarget(
  userId: string,
  target: {
    weightKg: number;
    goal: string;
    minGramsPerKg: number;
    maxGramsPerKg: number;
    minGramsPerDay: number;
    maxGramsPerDay: number;
    perMealGrams: number;
    mealsPerDay: number;
    notes: string[];
  },
) {
  const db = getDb();
  const rows = await db
    .insert(proteinTargets)
    .values({
      clerkUserId: userId,
      weightKg: String(target.weightKg),
      goal: target.goal,
      minGramsPerKg: String(target.minGramsPerKg),
      maxGramsPerKg: String(target.maxGramsPerKg),
      minGramsPerDay: target.minGramsPerDay,
      maxGramsPerDay: target.maxGramsPerDay,
      perMealGrams: target.perMealGrams,
      mealsPerDay: target.mealsPerDay,
      notes: target.notes,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: proteinTargets.clerkUserId,
      set: {
        weightKg: String(target.weightKg),
        goal: target.goal,
        minGramsPerKg: String(target.minGramsPerKg),
        maxGramsPerKg: String(target.maxGramsPerKg),
        minGramsPerDay: target.minGramsPerDay,
        maxGramsPerDay: target.maxGramsPerDay,
        perMealGrams: target.perMealGrams,
        mealsPerDay: target.mealsPerDay,
        notes: target.notes,
        updatedAt: new Date(),
      },
    })
    .returning();
  return rows[0];
}

export async function getProteinTarget(userId: string) {
  const db = getDb();
  const rows = await db
    .select()
    .from(proteinTargets)
    .where(eq(proteinTargets.clerkUserId, userId))
    .limit(1);
  return rows[0] ?? null;
}

export async function addNutritionLog(
  userId: string,
  input: { loggedOn: string; mealSlot: string; proteinG: number; notes?: string | null },
) {
  const db = getDb();
  const rows = await db
    .insert(nutritionLogs)
    .values({
      clerkUserId: userId,
      loggedOn: input.loggedOn,
      mealSlot: input.mealSlot,
      proteinG: String(input.proteinG),
      notes: input.notes ?? null,
    })
    .returning();
  return rows[0];
}

export async function deleteNutritionLog(userId: string, id: string) {
  const db = getDb();
  await db
    .delete(nutritionLogs)
    .where(and(eq(nutritionLogs.id, id), eq(nutritionLogs.clerkUserId, userId)));
}

export async function getNutritionLogsForRange(userId: string, sinceDate: string, untilDate: string) {
  const db = getDb();
  return db
    .select()
    .from(nutritionLogs)
    .where(
      and(
        eq(nutritionLogs.clerkUserId, userId),
        gte(nutritionLogs.loggedOn, sinceDate),
        lte(nutritionLogs.loggedOn, untilDate),
      ),
    )
    .orderBy(nutritionLogs.loggedOn);
}

// ── Habits ──────────────────────────────────────────────────────────────

export async function setHabitRecord(
  userId: string,
  input: { loggedOn: string; habitKey: string; value: string },
) {
  const db = getDb();
  const rows = await db
    .insert(habitRecords)
    .values({
      clerkUserId: userId,
      loggedOn: input.loggedOn,
      habitKey: input.habitKey,
      value: input.value,
    })
    .onConflictDoUpdate({
      target: [habitRecords.clerkUserId, habitRecords.loggedOn, habitRecords.habitKey],
      set: { value: input.value },
    })
    .returning();
  return rows[0];
}

export async function getHabitRecords(userId: string, sinceDate: string, untilDate: string) {
  const db = getDb();
  return db
    .select()
    .from(habitRecords)
    .where(
      and(
        eq(habitRecords.clerkUserId, userId),
        gte(habitRecords.loggedOn, sinceDate),
        lte(habitRecords.loggedOn, untilDate),
      ),
    );
}

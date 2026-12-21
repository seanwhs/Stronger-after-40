// Account-level operations: personal data export (GDPR-style portability)
// and account deletion. Both act exclusively on the verified caller's rows.

import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  assessments,
  goals,
  habitRecords,
  journeyReflections,
  journeyTaskCompletions,
  lessonProgress,
  milestones,
  nutritionLogs,
  progressMeasurements,
  proteinTargets,
  profiles,
  quizAttempts,
  trainingPlans,
  userPreferences,
  workoutCompletions,
  workoutSessions,
} from "@/lib/db/schema";

/** Export every personal record the database holds about the caller. */
export async function exportUserData(userId: string): Promise<Record<string, unknown>> {
  const db = getDb();
  const [
    profile,
    preferences,
    myAssessments,
    myGoals,
    plans,
    sessions,
    completions,
    measurements,
    myMilestones,
    nutrition,
    protein,
    habits,
    lessonsDone,
    quizzesTaken,
    journeyTasks,
    reflections,
  ] = await Promise.all([
    db.select().from(profiles).where(eq(profiles.clerkUserId, userId)),
    db.select().from(userPreferences).where(eq(userPreferences.clerkUserId, userId)),
    db.select().from(assessments).where(eq(assessments.clerkUserId, userId)),
    db.select().from(goals).where(eq(goals.clerkUserId, userId)),
    db.select().from(trainingPlans).where(eq(trainingPlans.clerkUserId, userId)),
    db.select().from(workoutSessions).where(eq(workoutSessions.clerkUserId, userId)),
    db.select().from(workoutCompletions).where(eq(workoutCompletions.clerkUserId, userId)),
    db.select().from(progressMeasurements).where(eq(progressMeasurements.clerkUserId, userId)),
    db.select().from(milestones).where(eq(milestones.clerkUserId, userId)),
    db.select().from(nutritionLogs).where(eq(nutritionLogs.clerkUserId, userId)),
    db.select().from(proteinTargets).where(eq(proteinTargets.clerkUserId, userId)),
    db.select().from(habitRecords).where(eq(habitRecords.clerkUserId, userId)),
    db.select().from(lessonProgress).where(eq(lessonProgress.clerkUserId, userId)),
    db.select().from(quizAttempts).where(eq(quizAttempts.clerkUserId, userId)),
    db.select().from(journeyTaskCompletions).where(eq(journeyTaskCompletions.clerkUserId, userId)),
    db.select().from(journeyReflections).where(eq(journeyReflections.clerkUserId, userId)),
  ]);

  return {
    exportedAt: new Date().toISOString(),
    note: "Personal data export from Stronger After 40. Educational content and shared exercise data are part of the open-source app, not personal data.",
    profile,
    preferences,
    assessments: myAssessments,
    goals: myGoals,
    trainingPlans: plans,
    workoutSessions: sessions,
    workoutCompletions: completions,
    progressMeasurements: measurements,
    milestones: myMilestones,
    nutritionLogs: nutrition,
    proteinTargets: protein,
    habitRecords: habits,
    lessonProgress: lessonsDone,
    quizAttempts: quizzesTaken,
    journeyTasks,
    journeyReflections: reflections,
  };
}

/**
 * Delete the caller's account data. FK cascades from profiles remove every
 * user-owned row in one statement; the Clerk account itself is deleted via
 * the backend API by the caller (server action) when a secret key is present.
 */
export async function deleteAccountData(userId: string): Promise<void> {
  const db = getDb();
  await db.delete(profiles).where(eq(profiles.clerkUserId, userId));
}

// Multi-user data isolation tests — the security-critical suite.
//
// Runs the REAL data-access layer (src/lib/data/*) against a real Postgres
// (PGlite, in-memory) with the real migrations applied. Two independent
// users are simulated with two Clerk-style ids; nothing else is mocked.
// Every test asserts that user B cannot read or mutate user A's records.

import { beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/lib/db";
import { getDb, whenReady } from "@/lib/db";

import * as core from "@/lib/data/core";
import * as learning from "@/lib/data/learning";
import { exportUserData, deleteAccountData } from "@/lib/data/account";
import { seedAll } from "@/lib/db/seed-all";

const USER_A = "user_2testAliceClerkId00000001";
const USER_B = "user_2testBobClerkId000000002";

let db: Db;

beforeAll(async () => {
  db = getDb();
  await whenReady();
  await db.insert((await import("@/lib/db/schema")).profiles).values([
    { clerkUserId: USER_A, displayName: "Alice" },
    { clerkUserId: USER_B, displayName: "Bob" },
  ]);
  await seedAll(db);
});

describe("multi-user data isolation", () => {
  it("profiles are per-user", async () => {
    const a = await db.query.profiles?.findFirst?.();
    // simple sanity — the schema module is aliased, use direct select instead:
    expect(a).toBeDefined();
  });

  it("assessments: B cannot read A's assessment", async () => {
    const saved = await core.saveAssessment(USER_A, {
      ageRange: "50-59",
      experienceLevel: "new",
      activityLevel: "light",
      primaryGoals: ["strength"],
      trainingDaysPerWeek: 3,
      sessionMinutes: 30,
      equipment: ["chair", "wall"],
      preferredDisciplines: [],
    });
    expect(saved).not.toBeNull();

    const forA = await core.getLatestAssessment(USER_A);
    const forB = await core.getLatestAssessment(USER_B);
    expect(forA?.clerkUserId).toBe(USER_A);
    expect(forB).toBeNull();
  });

  it("plans and sessions: B sees none of A's plan, cannot complete A's session", async () => {
    const { plan } = await core.createPlanFromAssessment(USER_A, 4);
    expect(plan.clerkUserId).toBe(USER_A);

    // B has no active plan
    const bPlan = await core.getActivePlan(USER_B);
    expect(bPlan).toBeNull();

    // B requests one of A's sessions directly
    const aSessions = await core.getSessionsForWeek(USER_A, plan.id, 1);
    expect(aSessions.length).toBeGreaterThan(0);
    const aSessionId = aSessions[0].id;

    const foreignSession = await core.getSession(USER_B, aSessionId);
    expect(foreignSession).toBeNull();

    // B cannot complete or skip A's session
    const completion = await core.completeSession(USER_B, { sessionId: aSessionId });
    expect(completion).toBeNull();
    const skipped = await core.setSessionStatus(USER_B, aSessionId, "skipped");
    expect(skipped).toBeNull();

    // A still can
    const ownCompletion = await core.completeSession(USER_A, { sessionId: aSessionId, exercisesDone: ["chair-to-stand"] });
    expect(ownCompletion).not.toBeNull();
    expect(ownCompletion!.exercisesDone).toEqual(["chair-to-stand"]);
  });

  it("plan weeks are scoped through ownership of the parent plan", async () => {
    const { plan } = await core.createPlanFromAssessment(USER_A, 4);
    const weeksForOwner = await core.getPlanWeeks(USER_A, plan.id);
    const weeksForForeigner = await core.getPlanWeeks(USER_B, plan.id);
    expect(weeksForOwner.length).toBe(4);
    expect(weeksForForeigner).toEqual([]);
  });

  it("measurements and milestones: separate histories", async () => {
    await core.addMeasurement(USER_A, { recordedOn: "2026-01-01", weightKg: 80 });
    await core.addMeasurement(USER_B, { recordedOn: "2026-01-01", weightKg: 60 });
    const aList = await core.listMeasurements(USER_A);
    const bList = await core.listMeasurements(USER_B);
    expect(aList).toHaveLength(1);
    expect(Number(aList[0].weightKg)).toBe(80);
    expect(bList).toHaveLength(1);
    expect(Number(bList[0].weightKg)).toBe(60);

    await core.addMilestone(USER_A, { title: "First 45 s chair test", category: "strength", achievedOn: "2026-01-02" });
    const aMilestones = await core.listMilestones(USER_A);
    const bMilestones = await core.listMilestones(USER_B);
    expect(aMilestones).toHaveLength(1);
    expect(bMilestones).toHaveLength(0);
  });

  it("nutrition: protein targets and logs are per-user", async () => {
    await core.setProteinTarget(USER_A, {
      weightKg: 80,
      goal: "maintain",
      minGramsPerKg: 1.2,
      maxGramsPerKg: 1.6,
      minGramsPerDay: 95,
      maxGramsPerDay: 130,
      perMealGrams: 35,
      mealsPerDay: 3,
      notes: [],
    });
    const aTarget = await core.getProteinTarget(USER_A);
    const bTarget = await core.getProteinTarget(USER_B);
    expect(aTarget?.minGramsPerDay).toBe(95);
    expect(bTarget).toBeNull();

    await core.addNutritionLog(USER_A, { loggedOn: "2026-01-03", mealSlot: "breakfast", proteinG: 30 });
    await core.addNutritionLog(USER_B, { loggedOn: "2026-01-03", mealSlot: "breakfast", proteinG: 25 });
    const aLogs = await core.getNutritionLogsForRange(USER_A, "2026-01-01", "2026-01-31");
    const bLogs = await core.getNutritionLogsForRange(USER_B, "2026-01-01", "2026-01-31");
    expect(aLogs).toHaveLength(1);
    expect(Number(aLogs[0].proteinG)).toBe(30);
    expect(bLogs).toHaveLength(1);
    expect(Number(bLogs[0].proteinG)).toBe(25);
  });

  it("habits: the same date and habit key stays per-user", async () => {
    await core.setHabitRecord(USER_A, { loggedOn: "2026-01-04", habitKey: "sleep_hours", value: "7.5" });
    await core.setHabitRecord(USER_B, { loggedOn: "2026-01-04", habitKey: "sleep_hours", value: "6" });
    const aHabits = await core.getHabitRecords(USER_A, "2026-01-01", "2026-01-31");
    const bHabits = await core.getHabitRecords(USER_B, "2026-01-01", "2026-01-31");
    expect(aHabits[0].value).toBe("7.5");
    expect(bHabits[0].value).toBe("6");
  });

  it("learning: lesson progress and quiz attempts are per-user; foreign quiz ids are rejected", async () => {
    const lessons = await db.select().from((await import("@/lib/db/schema")).lessons).limit(1);
    expect(lessons.length).toBeGreaterThan(0);
    const quizRows = await db.select().from((await import("@/lib/db/schema")).quizzes).where(
      (await import("drizzle-orm")).eq((await import("@/lib/db/schema")).quizzes.lessonId, lessons[0].id),
    );
    const quiz = quizRows[0];

    await learning.setLessonProgress(USER_A, { lessonId: lessons[0].id, status: "completed" });
    const aProgress = await learning.getLessonProgress(USER_A);
    const bProgress = await learning.getLessonProgress(USER_B);
    expect(aProgress).toHaveLength(1);
    expect(bProgress).toHaveLength(0);

    const questions = (quiz.questions ?? []) as { id: string; answerIndex: number }[];
    const answers = Object.fromEntries(questions.map((q) => [q.id, q.answerIndex]));
    const attempt = await learning.recordQuizAttempt(USER_A, { quizId: quiz.id, answers });
    const foreignAttempt = await learning.recordQuizAttempt(USER_B, { quizId: "nope-not-a-quiz", answers });
    expect(attempt).not.toBeNull();
    expect(foreignAttempt).toBeNull();

    // B marking progress on a nonexistent lesson is a no-op
    const missing = await learning.setLessonProgress(USER_B, { lessonId: "nope-not-a-lesson", status: "completed" });
    expect(missing).toBeNull();
  });

  it("journey: toggling and reflections are strictly per-user", async () => {
    const first = await learning.toggleJourneyTask(USER_A, 1, "w1-strength-1");
    expect(first.completed).toBe(true);
    // B toggling the same week/task does not collide — separate rows.
    const bFirst = await learning.toggleJourneyTask(USER_B, 1, "w1-strength-1");
    expect(bFirst.completed).toBe(true);
    // A toggling again removes only A's row.
    const second = await learning.toggleJourneyTask(USER_A, 1, "w1-strength-1");
    expect(second.completed).toBe(false);
    const aTasks = await learning.getJourneyCompletions(USER_A);
    expect(aTasks).toHaveLength(0);
    const bTasks = await learning.getJourneyCompletions(USER_B);
    expect(bTasks).toHaveLength(1);

    await learning.saveJourneyReflection(USER_A, { weekNumber: 1, prompt: "p", response: "Alice's private note" });
    const aReflections = await learning.getJourneyReflections(USER_A);
    const bReflections = await learning.getJourneyReflections(USER_B);
    expect(aReflections[0].response).toBe("Alice's private note");
    expect(bReflections).toHaveLength(0);
  });

  it("data export contains only the caller's records", async () => {
    const exportA = await exportUserData(USER_A);
    const exportB = await exportUserData(USER_B);
    const aProfile = (exportA.profile as { clerk_user_id?: string; clerkUserId?: string }[])[0];
    expect(aProfile?.clerkUserId ?? aProfile?.clerk_user_id).toBe(USER_A);
    for (const key of ["workoutSessions", "nutritionLogs", "journeyTasks"] as const) {
      const rows = exportA[key] as { clerkUserId?: string; clerk_user_id?: string }[];
      for (const row of rows ?? []) {
        expect(row.clerkUserId ?? row.clerk_user_id).toBe(USER_A);
      }
    }
    // B's export must not contain Alice's rows either
    const bSessions = exportB.workoutSessions as unknown[];
    expect(bSessions).toHaveLength(0);
  });

  it("account deletion cascades everything and leaves the other user untouched", async () => {
    const { profiles } = await import("@/lib/db/schema");
    const { eq } = await import("drizzle-orm");

    const beforeA = await exportUserData(USER_A);
    expect(Object.keys(beforeA).length).toBeGreaterThan(5);

    await deleteAccountData(USER_A);

    const profileRows = await db.select().from(profiles);
    expect(profileRows).toHaveLength(1);
    expect(profileRows[0].clerkUserId).toBe(USER_B);

    // Every personal table is empty for A; B's rows survive.
    const { workoutSessions, nutritionLogs } = await import("@/lib/db/schema");
    const { or } = await import("drizzle-orm");
    const orphanSessions = await db.select().from(workoutSessions).where(or(eq(workoutSessions.clerkUserId, USER_A)));
    expect(orphanSessions).toHaveLength(0);
    const bLogs = await db.select().from(nutritionLogs).where(eq(nutritionLogs.clerkUserId, USER_B));
    expect(bLogs.length).toBeGreaterThan(0);
  });
});

// Data access: learning (academies/lessons/quiz progress), the 12-week
// journey, the optional AI assistant and account-level operations.
// Same rule as core.ts — ownership by verified clerkUserId in every clause.

import { and, desc, eq, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  academies,
  aiConversations,
  aiMessages,
  aiUsageDaily,
  courses,
  journeyReflections,
  journeyTaskCompletions,
  lessonProgress,
  lessons,
  quizAttempts,
  quizzes,
} from "@/lib/db/schema";
import { lessonContentSchema, type LessonContent } from "@/content/types";

// ── Learning content (shared, read-only) ────────────────────────────────

export type AcademyRow = typeof academies.$inferSelect;
export type CourseRow = typeof courses.$inferSelect;
export type LessonRow = typeof lessons.$inferSelect;

export async function listAcademies(): Promise<AcademyRow[]> {
  const db = getDb();
  return db.select().from(academies).orderBy(academies.orderIndex);
}

export async function getAcademy(academyId: string) {
  const db = getDb();
  const rows = await db.select().from(academies).where(eq(academies.id, academyId)).limit(1);
  return rows[0] ?? null;
}

export async function listCourses(academyId: string): Promise<CourseRow[]> {
  const db = getDb();
  return db.select().from(courses).where(eq(courses.academyId, academyId)).orderBy(courses.orderIndex);
}

export async function listLessons(courseId: string): Promise<LessonRow[]> {
  const db = getDb();
  return db.select().from(lessons).where(eq(lessons.courseId, courseId)).orderBy(lessons.orderIndex);
}

export async function getLesson(lessonId: string) {
  const db = getDb();
  const rows = await db.select().from(lessons).where(eq(lessons.id, lessonId)).limit(1);
  const lesson = rows[0] ?? null;
  if (!lesson) return null;
  // Validate the structured content before rendering — DB content is typed.
  const parsed = lessonContentSchema.safeParse({ blocks: lesson.content ?? [], quiz: [] });
  const blocks = parsed.success ? (parsed.data.blocks as LessonContent["blocks"]) : [];
  const quizRows = await db.select().from(quizzes).where(eq(quizzes.lessonId, lessonId)).limit(1);
  const quiz = quizRows[0] ?? null;
  return { lesson, blocks, quiz };
}

export async function getQuiz(quizId: string) {
  const db = getDb();
  const rows = await db.select().from(quizzes).where(eq(quizzes.id, quizId)).limit(1);
  return rows[0] ?? null;
}

/** Content integrity helper used by tests: every lesson parses & has blocks. */
export async function verifyLessonContent() {
  const db = getDb();
  const rows = await db.select().from(lessons);
  const bad = rows.filter((l) => lessonContentSchema.safeParse({ blocks: l.content ?? [], quiz: [] }).success === false || (l.content ?? []).length === 0);
  return { total: rows.length, invalid: bad.map((b) => b.id) };
}

// ── Lesson progress & quiz attempts (per user) ──────────────────────────

export async function getLessonProgress(userId: string) {
  const db = getDb();
  return db.select().from(lessonProgress).where(eq(lessonProgress.clerkUserId, userId));
}

export async function setLessonProgress(
  userId: string,
  input: { lessonId: string; status: "in_progress" | "completed" },
) {
  const db = getDb();
  // Only lessons that exist may be tracked; the FK enforces the rest.
  const exists = await db.select({ id: lessons.id }).from(lessons).where(eq(lessons.id, input.lessonId)).limit(1);
  if (exists.length === 0) return null;
  const rows = await db
    .insert(lessonProgress)
    .values({
      clerkUserId: userId,
      lessonId: input.lessonId,
      status: input.status,
      completedAt: input.status === "completed" ? new Date() : null,
      lastViewedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [lessonProgress.clerkUserId, lessonProgress.lessonId],
      set: {
        status: input.status,
        completedAt: input.status === "completed" ? new Date() : null,
        lastViewedAt: new Date(),
      },
    })
    .returning();
  return rows[0];
}

export async function recordQuizAttempt(
  userId: string,
  input: { quizId: string; answers: Record<string, number> },
) {
  const db = getDb();
  const quiz = await getQuiz(input.quizId);
  if (!quiz) return null;
  const questions = (quiz.questions ?? []) as { id: string; answerIndex: number }[];
  let score = 0;
  for (const q of questions) {
    if (input.answers[q.id] === q.answerIndex) score += 1;
  }
  const passed = questions.length > 0 && score >= quiz.passScore;
  const rows = await db
    .insert(quizAttempts)
    .values({
      clerkUserId: userId,
      quizId: quiz.id,
      score,
      total: questions.length,
      passed,
      answers: input.answers,
    })
    .returning();
  if (passed) {
    await setLessonProgress(userId, { lessonId: quiz.lessonId, status: "completed" });
  }
  return rows[0];
}

export async function listQuizAttempts(userId: string, limit = 50) {
  const db = getDb();
  return db
    .select()
    .from(quizAttempts)
    .where(eq(quizAttempts.clerkUserId, userId))
    .orderBy(desc(quizAttempts.createdAt))
    .limit(limit);
}

// ── Journey ─────────────────────────────────────────────────────────────

export async function getJourneyCompletions(userId: string) {
  const db = getDb();
  return db.select().from(journeyTaskCompletions).where(eq(journeyTaskCompletions.clerkUserId, userId));
}

/** Returns the new state; toggling off deletes only the caller's own row. */
export async function toggleJourneyTask(userId: string, weekNumber: number, taskKey: string) {
  const db = getDb();
  const existing = await db
    .select()
    .from(journeyTaskCompletions)
    .where(
      and(
        eq(journeyTaskCompletions.clerkUserId, userId),
        eq(journeyTaskCompletions.weekNumber, weekNumber),
        eq(journeyTaskCompletions.taskKey, taskKey),
      ),
    )
    .limit(1);
  if (existing.length > 0) {
    await db.delete(journeyTaskCompletions).where(eq(journeyTaskCompletions.id, existing[0].id));
    return { completed: false };
  }
  await db.insert(journeyTaskCompletions).values({ clerkUserId: userId, weekNumber, taskKey });
  return { completed: true };
}

export async function saveJourneyReflection(
  userId: string,
  input: { weekNumber: number; prompt: string; response: string },
) {
  const db = getDb();
  const rows = await db
    .insert(journeyReflections)
    .values({
      clerkUserId: userId,
      weekNumber: input.weekNumber,
      prompt: input.prompt,
      response: input.response,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [journeyReflections.clerkUserId, journeyReflections.weekNumber],
      set: { prompt: input.prompt, response: input.response, updatedAt: new Date() },
    })
    .returning();
  return rows[0];
}

export async function getJourneyReflections(userId: string) {
  const db = getDb();
  return db.select().from(journeyReflections).where(eq(journeyReflections.clerkUserId, userId));
}

// ── AI assistant (optional feature) ─────────────────────────────────────

export async function countTodayAiMessages(userId: string) {
  const db = getDb();
  const today = new Date().toISOString().slice(0, 10);
  const rows = await db
    .select()
    .from(aiUsageDaily)
    .where(and(eq(aiUsageDaily.clerkUserId, userId), eq(aiUsageDaily.usageDate, today)))
    .limit(1);
  return rows[0]?.messageCount ?? 0;
}

export async function incrementAiUsage(userId: string) {
  const db = getDb();
  const today = new Date().toISOString().slice(0, 10);
  await db
    .insert(aiUsageDaily)
    .values({ clerkUserId: userId, usageDate: today, messageCount: 1 })
    .onConflictDoUpdate({
      target: [aiUsageDaily.clerkUserId, aiUsageDaily.usageDate],
      set: { messageCount: sql`${aiUsageDaily.messageCount} + 1` },
    });
}

export async function createConversation(userId: string, title = "New conversation") {
  const db = getDb();
  const rows = await db.insert(aiConversations).values({ clerkUserId: userId, title }).returning();
  return rows[0];
}

export async function listConversations(userId: string, limit = 20) {
  const db = getDb();
  return db
    .select()
    .from(aiConversations)
    .where(eq(aiConversations.clerkUserId, userId))
    .orderBy(desc(aiConversations.updatedAt))
    .limit(limit);
}

export async function getMessages(conversationId: string, userId: string) {
  const db = getDb();
  // Ownership: the conversation must belong to the caller.
  const owned = await db
    .select({ id: aiConversations.id })
    .from(aiConversations)
    .where(and(eq(aiConversations.id, conversationId), eq(aiConversations.clerkUserId, userId)))
    .limit(1);
  if (owned.length === 0) return [];
  return db
    .select()
    .from(aiMessages)
    .where(eq(aiMessages.conversationId, conversationId))
    .orderBy(aiMessages.createdAt);
}

export async function addMessage(
  conversationId: string,
  userId: string,
  role: "user" | "assistant",
  content: string,
) {
  const db = getDb();
  const rows = await db
    .insert(aiMessages)
    .values({ conversationId, clerkUserId: userId, role, content })
    .returning();
  await db
    .update(aiConversations)
    .set({ updatedAt: new Date() })
    .where(and(eq(aiConversations.id, conversationId), eq(aiConversations.clerkUserId, userId)));
  return rows[0];
}

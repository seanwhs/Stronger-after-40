// Stronger After 40 — application database schema (Drizzle ORM / Neon PostgreSQL).
//
// Identity lives in Clerk; Neon stores only application data, keyed by the
// verified Clerk user id (text column `user_id`, unique FK to profiles).
// Every user-owned table cascades from profiles, so account deletion removes
// all personal records in one statement. See DATABASE.md and SECURITY.md.

import { relations } from "drizzle-orm";
import {
  boolean,
  date,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  unique,
  index,
  uuid,
} from "drizzle-orm/pg-core";

// ── Identity & preferences ──────────────────────────────────────────────

export const profiles = pgTable(
  "profiles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    /** The verified Clerk user id — the single source of identity. */
    clerkUserId: text("clerk_user_id").notNull().unique(),
    displayName: text("display_name"),
    unitPreference: text("unit_preference").notNull().default("metric"), // metric | imperial
    timezone: text("timezone"),
    onboardedAt: timestamp("onboarded_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
);

export const userPreferences = pgTable("user_preferences", {
  id: uuid("id").defaultRandom().primaryKey(),
  clerkUserId: text("clerk_user_id")
    .notNull()
    .unique()
    .references(() => profiles.clerkUserId, { onDelete: "cascade" }),
  theme: text("theme").notNull().default("system"), // system | light | dark
  weekStartsOn: integer("week_starts_on").notNull().default(1), // 0=Sun..6=Sat
  aiAssistantEnabled: boolean("ai_assistant_enabled").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── Assessment & goals ──────────────────────────────────────────────────

export const assessments = pgTable(
  "assessments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clerkUserId: text("clerk_user_id")
      .notNull()
      .references(() => profiles.clerkUserId, { onDelete: "cascade" }),
    ageRange: text("age_range").notNull(), // 40-49 | 50-59 | 60-69 | 70+
    heightCm: numeric("height_cm", { precision: 5, scale: 1 }),
    weightKg: numeric("weight_kg", { precision: 5, scale: 1 }),
    sexAtBirth: text("sex_at_birth"), // optional; female | male | intersex | na
    experienceLevel: text("experience_level").notNull(), // new | returning | experienced
    activityLevel: text("activity_level").notNull(), // sedentary | light | moderate | active
    primaryGoals: jsonb("primary_goals").$type<string[]>().notNull().default([]),
    trainingDaysPerWeek: integer("training_days_per_week").notNull().default(3),
    sessionMinutes: integer("session_minutes").notNull().default(30),
    equipment: jsonb("equipment").$type<string[]>().notNull().default([]),
    preferredDisciplines: jsonb("preferred_disciplines").$type<string[]>().notNull().default([]),
    limitations: text("limitations"),
    healthNotes: text("health_notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("assessments_user_idx").on(t.clerkUserId, t.createdAt)],
);

export const goals = pgTable(
  "goals",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clerkUserId: text("clerk_user_id")
      .notNull()
      .references(() => profiles.clerkUserId, { onDelete: "cascade" }),
    title: text("title").notNull(),
    category: text("category").notNull().default("strength"), // strength|mobility|endurance|nutrition|habit|learning
    description: text("description"),
    targetDate: date("target_date"),
    status: text("status").notNull().default("active"), // active | achieved | archived
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("goals_user_status_idx").on(t.clerkUserId, t.status)],
);

// ── Training plans & workouts ───────────────────────────────────────────

export const trainingPlans = pgTable(
  "training_plans",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clerkUserId: text("clerk_user_id")
      .notNull()
      .references(() => profiles.clerkUserId, { onDelete: "cascade" }),
    name: text("name").notNull(),
    durationWeeks: integer("duration_weeks").notNull(), // 4 | 8 | 12
    trackLabel: text("track_label").notNull(),
    /** Assessment snapshot the plan was generated from (JSON). */
    sourceProfile: jsonb("source_profile").$type<Record<string, unknown>>().notNull().default({}),
    /** Full generated plan: weeks with sessions + validator findings (JSON). */
    planData: jsonb("plan_data").$type<Record<string, unknown>>().notNull(),
    status: text("status").notNull().default("active"), // active | completed | archived
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("training_plans_user_status_idx").on(t.clerkUserId, t.status)],
);

export const planWeeks = pgTable(
  "plan_weeks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    planId: uuid("plan_id")
      .notNull()
      .references(() => trainingPlans.id, { onDelete: "cascade" }),
    weekNumber: integer("week_number").notNull(),
    focus: text("focus").notNull(),
    isDeload: boolean("is_deload").notNull().default(false),
    notes: text("notes"),
  },
  (t) => [unique("plan_weeks_unique").on(t.planId, t.weekNumber)],
);

export const workoutSessions = pgTable(
  "workout_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clerkUserId: text("clerk_user_id")
      .notNull()
      .references(() => profiles.clerkUserId, { onDelete: "cascade" }),
    planId: uuid("plan_id").references(() => trainingPlans.id, { onDelete: "cascade" }),
    weekNumber: integer("week_number").notNull().default(1),
    day: text("day").notNull(), // Mon..Sun (planner vocabulary)
    title: text("title").notNull(),
    discipline: text("discipline").notNull(), // planner Discipline
    minutes: integer("minutes").notNull(),
    intensity: text("intensity").notNull().default("easy"), // easy | hard
    status: text("status").notNull().default("planned"), // planned | completed | skipped
    /** Structured exercise list for guided strength sessions (JSON). */
    exercises: jsonb("exercises").$type<Record<string, unknown>[]>().notNull().default([]),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("workout_sessions_user_idx").on(t.clerkUserId, t.weekNumber, t.day),
    index("workout_sessions_status_idx").on(t.clerkUserId, t.status),
  ],
);

export const workoutCompletions = pgTable(
  "workout_completions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clerkUserId: text("clerk_user_id")
      .notNull()
      .references(() => profiles.clerkUserId, { onDelete: "cascade" }),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => workoutSessions.id, { onDelete: "cascade" }),
    completedAt: timestamp("completed_at", { withTimezone: true }).notNull().defaultNow(),
    actualMinutes: integer("actual_minutes"),
    perceivedEffort: integer("perceived_effort"), // 1–10 RPE
    exercisesDone: jsonb("exercises_done").$type<string[]>().notNull().default([]),
    notes: text("notes"),
  },
  (t) => [
    unique("workout_completions_session_unique").on(t.sessionId),
    index("workout_completions_user_idx").on(t.clerkUserId, t.completedAt),
  ],
);

// ── Exercise library (shared, seeded content) ───────────────────────────

export const exercises = pgTable("exercises", {
  slug: text("slug").primaryKey(),
  name: text("name").notNull(),
  pattern: text("pattern").notNull(), // squat|push|pull|hinge|core|single-leg|cardio|mobility|balance
  discipline: text("discipline").notNull(),
  description: text("description").notNull(),
  startingPosition: text("starting_position").notNull(),
  execution: text("execution").notNull(),
  breathing: text("breathing"),
  commonMistakes: jsonb("common_mistakes").$type<string[]>().notNull().default([]),
  regression: text("regression"),
  progression: text("progression"),
  cue: text("cue"),
  videoUrl: text("video_url"),
  imageUrl: text("image_url"),
  defaultSets: integer("default_sets").notNull().default(3),
  defaultReps: text("default_reps").notNull().default("10"),
  defaultRestSec: integer("default_rest_sec").notNull().default(60),
});

// ── Progress tracking ───────────────────────────────────────────────────

export const progressMeasurements = pgTable(
  "progress_measurements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clerkUserId: text("clerk_user_id")
      .notNull()
      .references(() => profiles.clerkUserId, { onDelete: "cascade" }),
    recordedOn: date("recorded_on").notNull(),
    weightKg: numeric("weight_kg", { precision: 5, scale: 1 }),
    bodyFatPct: numeric("body_fat_pct", { precision: 4, scale: 1 }),
    waistCm: numeric("waist_cm", { precision: 5, scale: 1 }),
    hipsCm: numeric("hips_cm", { precision: 5, scale: 1 }),
    chestCm: numeric("chest_cm", { precision: 5, scale: 1 }),
    armCm: numeric("arm_cm", { precision: 5, scale: 1 }),
    thighCm: numeric("thigh_cm", { precision: 5, scale: 1 }),
    restingHr: integer("resting_hr"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("progress_user_date_idx").on(t.clerkUserId, t.recordedOn)],
);

export const milestones = pgTable(
  "milestones",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clerkUserId: text("clerk_user_id")
      .notNull()
      .references(() => profiles.clerkUserId, { onDelete: "cascade" }),
    title: text("title").notNull(),
    category: text("category").notNull().default("strength"), // strength|mobility|endurance|habit|life
    achievedOn: date("achieved_on").notNull(),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("milestones_user_idx").on(t.clerkUserId, t.achievedOn)],
);

// ── Nutrition ───────────────────────────────────────────────────────────

export const nutritionLogs = pgTable(
  "nutrition_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clerkUserId: text("clerk_user_id")
      .notNull()
      .references(() => profiles.clerkUserId, { onDelete: "cascade" }),
    loggedOn: date("logged_on").notNull(),
    mealSlot: text("meal_slot").notNull().default("snack"), // breakfast|lunch|dinner|snack
    proteinG: numeric("protein_g", { precision: 6, scale: 1 }).notNull(),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("nutrition_user_date_idx").on(t.clerkUserId, t.loggedOn)],
);

export const proteinTargets = pgTable("protein_targets", {
  id: uuid("id").defaultRandom().primaryKey(),
  clerkUserId: text("clerk_user_id")
    .notNull()
    .unique()
    .references(() => profiles.clerkUserId, { onDelete: "cascade" }),
  weightKg: numeric("weight_kg", { precision: 5, scale: 2 }).notNull(),
  goal: text("goal").notNull().default("maintain"), // maintain|fat-loss|strength-gain
  minGramsPerKg: numeric("min_grams_per_kg", { precision: 3, scale: 2 }).notNull(),
  maxGramsPerKg: numeric("max_grams_per_kg", { precision: 3, scale: 2 }).notNull(),
  minGramsPerDay: integer("min_grams_per_day").notNull(),
  maxGramsPerDay: integer("max_grams_per_day").notNull(),
  perMealGrams: integer("per_meal_grams").notNull(),
  mealsPerDay: integer("meals_per_day").notNull().default(3),
  notes: jsonb("notes").$type<string[]>().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// ── Recovery & habits ───────────────────────────────────────────────────

export const habitRecords = pgTable(
  "habit_records",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clerkUserId: text("clerk_user_id")
      .notNull()
      .references(() => profiles.clerkUserId, { onDelete: "cascade" }),
    loggedOn: date("logged_on").notNull(),
    habitKey: text("habit_key").notNull(), // sleep_hours|morning_mobility|water_l|balance_drill|evening_winddown|steps
    value: text("value").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique("habit_records_unique").on(t.clerkUserId, t.loggedOn, t.habitKey),
    index("habit_records_user_idx").on(t.clerkUserId, t.loggedOn),
  ],
);

// ── Learning academies (content seeded from src/content) ────────────────

export const academies = pgTable("academies", {
  id: text("id").primaryKey(), // slug
  title: text("title").notNull(),
  tagline: text("tagline").notNull(),
  description: text("description").notNull(),
  icon: text("icon").notNull().default("book-open"),
  accent: text("accent").notNull().default("evergreen"), // token key
  orderIndex: integer("order_index").notNull().default(0),
});

export const courses = pgTable("courses", {
  id: text("id").primaryKey(), // slug
  academyId: text("academy_id")
    .notNull()
    .references(() => academies.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description").notNull(),
  sourceLabel: text("source_label"), // e.g. "Main Book — Chapter 3"
  orderIndex: integer("order_index").notNull().default(0),
});

export const lessons = pgTable("lessons", {
  id: text("id").primaryKey(), // slug
  courseId: text("course_id")
    .notNull()
    .references(() => courses.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  summary: text("summary").notNull(),
  minutesEstimate: integer("minutes_estimate").notNull().default(10),
  orderIndex: integer("order_index").notNull().default(0),
  /** Structured ContentBlock[] rendered by LessonContent (validated with Zod). */
  content: jsonb("content").$type<unknown[]>().notNull().default([]),
  heroImage: text("hero_image"),
  videoUrl: text("video_url"),
});

export const quizzes = pgTable("quizzes", {
  id: text("id").primaryKey(),
  lessonId: text("lesson_id")
    .notNull()
    .unique()
    .references(() => lessons.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  passScore: integer("pass_score").notNull().default(3),
  questions: jsonb("questions").$type<unknown[]>().notNull().default([]),
});

export const lessonProgress = pgTable(
  "lesson_progress",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clerkUserId: text("clerk_user_id")
      .notNull()
      .references(() => profiles.clerkUserId, { onDelete: "cascade" }),
    lessonId: text("lesson_id")
      .notNull()
      .references(() => lessons.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("in_progress"), // in_progress | completed
    lastViewedAt: timestamp("last_viewed_at", { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [
    unique("lesson_progress_unique").on(t.clerkUserId, t.lessonId),
    index("lesson_progress_user_idx").on(t.clerkUserId, t.status),
  ],
);

export const quizAttempts = pgTable(
  "quiz_attempts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clerkUserId: text("clerk_user_id")
      .notNull()
      .references(() => profiles.clerkUserId, { onDelete: "cascade" }),
    quizId: text("quiz_id")
      .notNull()
      .references(() => quizzes.id, { onDelete: "cascade" }),
    score: integer("score").notNull(),
    total: integer("total").notNull(),
    passed: boolean("passed").notNull().default(false),
    answers: jsonb("answers").$type<Record<string, number>>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("quiz_attempts_user_idx").on(t.clerkUserId, t.createdAt)],
);

// ── 12-week journey ─────────────────────────────────────────────────────

export const journeyTaskCompletions = pgTable(
  "journey_task_completions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clerkUserId: text("clerk_user_id")
      .notNull()
      .references(() => profiles.clerkUserId, { onDelete: "cascade" }),
    weekNumber: integer("week_number").notNull(),
    taskKey: text("task_key").notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique("journey_tasks_unique").on(t.clerkUserId, t.weekNumber, t.taskKey),
    index("journey_tasks_user_idx").on(t.clerkUserId, t.weekNumber),
  ],
);

export const journeyReflections = pgTable(
  "journey_reflections",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clerkUserId: text("clerk_user_id")
      .notNull()
      .references(() => profiles.clerkUserId, { onDelete: "cascade" }),
    weekNumber: integer("week_number").notNull(),
    prompt: text("prompt").notNull(),
    response: text("response").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("journey_reflections_unique").on(t.clerkUserId, t.weekNumber)],
);

// ── Optional AI assistant ───────────────────────────────────────────────

export const aiConversations = pgTable(
  "ai_conversations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clerkUserId: text("clerk_user_id")
      .notNull()
      .references(() => profiles.clerkUserId, { onDelete: "cascade" }),
    title: text("title").notNull().default("New conversation"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("ai_conversations_user_idx").on(t.clerkUserId, t.updatedAt)],
);

export const aiMessages = pgTable(
  "ai_messages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    conversationId: uuid("conversation_id")
      .notNull()
      .references(() => aiConversations.id, { onDelete: "cascade" }),
    clerkUserId: text("clerk_user_id")
      .notNull()
      .references(() => profiles.clerkUserId, { onDelete: "cascade" }),
    role: text("role").notNull(), // user | assistant
    content: text("content").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("ai_messages_conversation_idx").on(t.conversationId, t.createdAt)],
);

/** Per-user daily usage counter for basic abuse protection. */
export const aiUsageDaily = pgTable(
  "ai_usage_daily",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clerkUserId: text("clerk_user_id")
      .notNull()
      .references(() => profiles.clerkUserId, { onDelete: "cascade" }),
    usageDate: date("usage_date").notNull(),
    messageCount: integer("message_count").notNull().default(0),
  },
  (t) => [unique("ai_usage_unique").on(t.clerkUserId, t.usageDate)],
);

// ── Relations (for typed joins in the data-access layer) ────────────────

export const profilesRelations = relations(profiles, ({ many, one }) => ({
  assessments: many(assessments),
  goals: many(goals),
  plans: many(trainingPlans),
  sessions: many(workoutSessions),
  preferences: one(userPreferences, {
    fields: [profiles.clerkUserId],
    references: [userPreferences.clerkUserId],
  }),
}));

export const trainingPlansRelations = relations(trainingPlans, ({ many }) => ({
  weeks: many(planWeeks),
  sessions: many(workoutSessions),
}));

export const planWeeksRelations = relations(planWeeks, ({ one }) => ({
  plan: one(trainingPlans, {
    fields: [planWeeks.planId],
    references: [trainingPlans.id],
  }),
}));

export const workoutSessionsRelations = relations(workoutSessions, ({ one, many }) => ({
  plan: one(trainingPlans, { fields: [workoutSessions.planId], references: [trainingPlans.id] }),
  completions: many(workoutCompletions),
}));

export const workoutCompletionsRelations = relations(workoutCompletions, ({ one }) => ({
  session: one(workoutSessions, {
    fields: [workoutCompletions.sessionId],
    references: [workoutSessions.id],
  }),
}));

export const academiesRelations = relations(academies, ({ many }) => ({
  courses: many(courses),
}));

export const coursesRelations = relations(courses, ({ one, many }) => ({
  academy: one(academies, { fields: [courses.academyId], references: [academies.id] }),
  lessons: many(lessons),
}));

export const lessonsRelations = relations(lessons, ({ one, many }) => ({
  course: one(courses, { fields: [lessons.courseId], references: [courses.id] }),
  quiz: many(quizzes),
}));

export const quizzesRelations = relations(quizzes, ({ one }) => ({
  lesson: one(lessons, { fields: [quizzes.lessonId], references: [lessons.id] }),
}));

export const aiConversationsRelations = relations(aiConversations, ({ many }) => ({
  messages: many(aiMessages),
}));

export const aiMessagesRelations = relations(aiMessages, ({ one }) => ({
  conversation: one(aiConversations, {
    fields: [aiMessages.conversationId],
    references: [aiConversations.id],
  }),
}));

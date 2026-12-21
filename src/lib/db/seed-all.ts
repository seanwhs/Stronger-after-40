// Seed logic shared by the CLI seed script (scripts/seed.ts) and the
// integration test-suite. Takes any Drizzle Postgres database handle — Neon in
// production, PGlite in tests — and upserts all shared content. Idempotent.

import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import type { NeonHttpDatabase } from "drizzle-orm/neon-http";
import type { PgliteDatabase } from "drizzle-orm/pglite";
import { lessonContentSchema } from "@/content/types";
import type { ContentBlock } from "@/content/types";
import { ACADEMIES } from "@/content/academies";
import { EXERCISES } from "@/content/exercises";
import * as schema from "@/lib/db/schema";
import mainBookJson from "@/content/generated/main-book.json";
import workbookJson from "@/content/generated/companion-workbook.json";
import refDocsJson from "@/content/generated/reference-docs.json";

type ChapterJson = { id: string; title: string; blocks: unknown[] };

const chapters = new Map<string, unknown[]>();
for (const ch of (mainBookJson as { chapters: ChapterJson[] }).chapters) {
  chapters.set(ch.id, ch.blocks);
}
for (const ch of (workbookJson as { chapters: ChapterJson[] }).chapters) {
  chapters.set(ch.id, ch.blocks);
}
for (const doc of (refDocsJson as { docs: ChapterJson[] }).docs) {
  chapters.set(doc.id, doc.blocks);
}

function resolveBlocks(
  sourceChapter: string | undefined,
  prefixBlocks: ContentBlock[] | undefined,
  lessonId: string,
): ContentBlock[] {
  const blocks: ContentBlock[] = [...(prefixBlocks ?? [])];
  if (sourceChapter) {
    const source = chapters.get(sourceChapter);
    if (!source) {
      throw new Error(`lesson "${lessonId}" references unknown chapter "${sourceChapter}"`);
    }
    blocks.push(...(source as ContentBlock[]));
  }
  if (blocks.length === 0) {
    throw new Error(`lesson "${lessonId}" has no content`);
  }
  return blocks;
}

/** Drizzle Postgres database handles used by the seed (Neon HTTP or PGlite). */
type SeedDb = NeonHttpDatabase<typeof schema> | PgliteDatabase<typeof schema>;

export async function seedAll(db: SeedDb): Promise<{ exercises: number; lessons: number; quizzes: number; academies: number }> {
  for (const ex of EXERCISES) {
    await db
      .insert(schema.exercises)
      .values({ ...ex, commonMistakes: ex.commonMistakes })
      .onConflictDoUpdate({ target: schema.exercises.slug, set: { ...ex, commonMistakes: ex.commonMistakes } });
  }

  let lessonCount = 0;
  let quizCount = 0;
  for (const academy of ACADEMIES) {
    await db
      .insert(schema.academies)
      .values({
        id: academy.id,
        title: academy.title,
        tagline: academy.tagline,
        description: academy.description,
        icon: academy.icon,
        accent: academy.accent,
        orderIndex: academy.orderIndex,
      })
      .onConflictDoUpdate({
        target: schema.academies.id,
        set: {
          title: academy.title,
          tagline: academy.tagline,
          description: academy.description,
          icon: academy.icon,
          accent: academy.accent,
          orderIndex: academy.orderIndex,
        },
      });

    let courseIndex = 0;
    for (const course of academy.courses) {
      courseIndex += 1;
      await db
        .insert(schema.courses)
        .values({
          id: course.id,
          academyId: academy.id,
          title: course.title,
          description: course.description,
          sourceLabel: course.sourceLabel,
          orderIndex: courseIndex,
        })
        .onConflictDoUpdate({
          target: schema.courses.id,
          set: {
            academyId: academy.id,
            title: course.title,
            description: course.description,
            sourceLabel: course.sourceLabel,
            orderIndex: courseIndex,
          },
        });

      let lessonIndex = 0;
      for (const lesson of course.lessons) {
        lessonIndex += 1;
        const blocks = resolveBlocks(lesson.sourceChapter, lesson.prefixBlocks, lesson.id);
        const parsed = lessonContentSchema.safeParse({ blocks, quiz: lesson.quiz });
        if (!parsed.success) {
          const issue = parsed.error.issues[0];
          throw new Error(
            `lesson "${lesson.id}" content failed validation: ${issue.path.join(".")} — ${issue.message}`,
          );
        }
        await db
          .insert(schema.lessons)
          .values({
            id: lesson.id,
            courseId: course.id,
            title: lesson.title,
            summary: lesson.summary,
            minutesEstimate: lesson.minutesEstimate,
            orderIndex: lessonIndex,
            content: parsed.data.blocks,
            heroImage: lesson.heroImage ?? null,
            videoUrl: lesson.videoUrl ?? null,
          })
          .onConflictDoUpdate({
            target: schema.lessons.id,
            set: {
              courseId: course.id,
              title: lesson.title,
              summary: lesson.summary,
              minutesEstimate: lesson.minutesEstimate,
              orderIndex: lessonIndex,
              content: parsed.data.blocks,
              heroImage: lesson.heroImage ?? null,
              videoUrl: lesson.videoUrl ?? null,
            },
          });
        lessonCount += 1;

        await db
          .insert(schema.quizzes)
          .values({
            id: `${lesson.id}-quiz`,
            lessonId: lesson.id,
            title: `${lesson.title} — knowledge check`,
            passScore: Math.max(1, Math.ceil(lesson.quiz.length * 0.6)),
            questions: lesson.quiz,
          })
          .onConflictDoUpdate({
            target: schema.quizzes.id,
            set: {
              lessonId: lesson.id,
              title: `${lesson.title} — knowledge check`,
              passScore: Math.max(1, Math.ceil(lesson.quiz.length * 0.6)),
              questions: lesson.quiz,
            },
          });
        quizCount += 1;
      }
    }
  }

  return { exercises: EXERCISES.length, lessons: lessonCount, quizzes: quizCount, academies: ACADEMIES.length };
}

/** CLI entry: seed the configured Neon database. */
export async function seedNeonFromEnv(): Promise<void> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    console.error("DATABASE_URL is not set. Copy .env.example to .env.local and fill it in.");
    process.exit(2);
  }
  const db = drizzle(neon(connectionString), { schema, casing: "snake_case" });
  const result = await seedAll(db);
  console.log(
    `exercises: ${result.exercises}, academies: ${result.academies}, lessons: ${result.lessons}, quizzes: ${result.quizzes}`,
  );
  console.log("seed complete — user data untouched");
}

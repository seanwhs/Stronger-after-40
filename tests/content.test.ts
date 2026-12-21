// Content integrity tests: every lesson resolves from the generated book
// JSON, validates against the Zod content schema, and the academy tree is
// internally consistent. Exercises referenced by the planner exist.

import { describe, expect, it } from "vitest";
import { lessonContentSchema } from "@/content/types";
import mainBookJson from "@/content/generated/main-book.json";
import workbookJson from "@/content/generated/companion-workbook.json";
import refDocsJson from "@/content/generated/reference-docs.json";
import { ACADEMIES, allLessons } from "@/content/academies";
import { EXERCISES, STRENGTH_SIX_SLUGS, getExercise } from "@/content/exercises";
import { JOURNEY } from "@/content/journey";
import { PROTEIN_FOODS } from "@/content/foods";
import { LIBRARY_ITEMS, VIDEO_ITEMS } from "@/content/library";
import { existsSync } from "node:fs";
import { join } from "node:path";

describe("content integrity", () => {
  it("every lesson resolves and validates against the content schema", () => {
    const chapters = new Map<string, unknown[]>();
    type ChapterList = { id: string; blocks: unknown[] }[];
    const sources: ChapterList[] = [
      (mainBookJson as { chapters?: ChapterList }).chapters ?? [],
      (workbookJson as { chapters?: ChapterList }).chapters ?? [],
      (refDocsJson as { docs?: ChapterList }).docs ?? [],
    ];
    for (const list of sources) {
      for (const item of list) chapters.set(item.id, item.blocks);
    }

    for (const { lesson } of allLessons()) {
      const blocks = [...(lesson.prefixBlocks ?? []), ...(lesson.sourceChapter ? (chapters.get(lesson.sourceChapter) ?? []) : [])];
      expect(blocks.length, lesson.id).toBeGreaterThan(0);
      const parsed = lessonContentSchema.safeParse({ blocks, quiz: lesson.quiz });
      expect(parsed.success, `${lesson.id}: ${parsed.success ? "" : parsed.error!.issues[0].message}`).toBe(true);
    }
  });

  it("academy/course/lesson ids are unique and well-formed", () => {
    const academyIds = ACADEMIES.map((a) => a.id);
    expect(new Set(academyIds).size).toBe(academyIds.length);
    expect(academyIds).toHaveLength(6);
    const lessonIds = allLessons().map((l) => l.lesson.id);
    expect(new Set(lessonIds).size).toBe(lessonIds.length);
  });

  it("there are exactly six academies covering the original material", () => {
    const titles = ACADEMIES.map((a) => a.title);
    expect(titles).toEqual([
      "Strength Academy",
      "Cardio, Flow & Combat Academy",
      "Nutrition & Protein Academy",
      "Recovery & Healthy Ageing Academy",
      "Consistency & Habits Academy",
      "Planning & Singapore Playbook Academy",
    ]);
  });

  it("every quiz question has a valid answer index", () => {
    for (const { lesson } of allLessons()) {
      for (const q of lesson.quiz) {
        expect(q.answerIndex).toBeLessThan(q.options.length);
        expect(q.options.length).toBeGreaterThanOrEqual(2);
        expect(q.explanation.length).toBeGreaterThan(0);
      }
    }
  });

  it("every lesson image, hero image and referenced asset exists on disk", () => {
    const pub = join(process.cwd(), "public");
    for (const { lesson } of allLessons()) {
      if (lesson.heroImage) {
        expect(existsSync(join(pub, lesson.heroImage)), lesson.heroImage).toBe(true);
      }
      if (lesson.videoUrl) {
        expect(existsSync(join(pub, lesson.videoUrl)), lesson.videoUrl).toBe(true);
      }
    }
    for (const item of [...LIBRARY_ITEMS, ...VIDEO_ITEMS]) {
      expect(existsSync(join(pub, item.url)), item.url).toBe(true);
    }
  });

  it("the Strength Six exist with full instruction cards and four have videos", () => {
    for (const slug of STRENGTH_SIX_SLUGS) {
      const ex = getExercise(slug);
      expect(ex, slug).toBeDefined();
      expect(ex!.startingPosition.length).toBeGreaterThan(20);
      expect(ex!.execution.length).toBeGreaterThan(40);
      expect(ex!.regression).toBeTruthy();
      expect(ex!.progression).toBeTruthy();
    }
    const withVideo = STRENGTH_SIX_SLUGS.filter((slug) => getExercise(slug)!.videoUrl);
    expect(withVideo).toHaveLength(4);
  });

  it("the exercise library covers every planner discipline", () => {
    for (const discipline of ["strength", "walking", "jogging", "hiit", "yoga", "kickboxing", "mobility", "balance"] as const) {
      expect(EXERCISES.some((e) => e.discipline === discipline), discipline).toBe(true);
    }
  });

  it("the 12-week journey is complete and every learning task maps to a real lesson", () => {
    expect(JOURNEY).toHaveLength(12);
    const lessonIds = new Set(allLessons().map((l) => l.lesson.id));
    const taskKeys = new Set<string>();
    for (const week of JOURNEY) {
      expect(week.tasks.length).toBeGreaterThanOrEqual(4);
      for (const task of week.tasks) {
        const key = `${week.weekNumber}:${task.key}`;
        expect(taskKeys.has(key), key).toBe(false);
        taskKeys.add(key);
        for (const lessonId of task.lessonIds ?? []) {
          expect(lessonIds.has(lessonId), `${task.key} → ${lessonId}`).toBe(true);
        }
      }
      expect(week.reflectionPrompt.length).toBeGreaterThan(20);
      expect(week.habits.length).toBeGreaterThan(0);
    }
  });

  it("protein foods reference carries at least a dozen practical anchors", () => {
    expect(PROTEIN_FOODS.length).toBeGreaterThanOrEqual(12);
    for (const food of PROTEIN_FOODS) {
      expect(food.proteinG).toBeGreaterThan(0);
      expect(food.slot.length).toBeGreaterThan(0);
    }
  });
});

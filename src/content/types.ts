// Educational content types shared by content modules, the seed script and
// the lesson renderer. The JSON in src/content/generated is validated against
// these shapes with Zod before it reaches the database.

import { z } from "zod";

/** Inline markup subset allowed inside paragraph text: <strong>, <em>, <code>. */
export const inlineHtmlSchema = z
  .string()
  .max(8000)
  .refine(
    (value) => !/<\s*(script|iframe|object|embed|form|img)\b/i.test(value),
    "disallowed tag in inline text",
  );

export const contentBlockSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("heading"), level: z.number().int().min(2).max(4), text: z.string().min(1).max(300) }),
  z.object({ type: z.literal("paragraph"), text: inlineHtmlSchema }),
  z.object({ type: z.literal("list"), ordered: z.boolean(), items: z.array(inlineHtmlSchema).min(1).max(30) }),
  z.object({ type: z.literal("table"), rows: z.array(z.array(z.string().max(2000)).min(1).max(6)).min(1).max(60) }),
  z.object({
    type: z.literal("callout"),
    title: z.string().max(200),
    entries: z.array(z.object({ q: z.string().max(300), a: z.string().max(4000) })).min(1).max(12),
  }),
  z.object({ type: z.literal("image"), src: z.string().regex(/^\/content\//), alt: z.string().max(300) }),
  z.object({ type: z.literal("divider") }),
]);
export type ContentBlock = z.infer<typeof contentBlockSchema>;

export const quizQuestionSchema = z.object({
  id: z.string().min(1).max(60),
  prompt: z.string().min(3).max(400),
  options: z.array(z.string().min(1).max(200)).min(2).max(6),
  answerIndex: z.number().int().min(0).max(5),
  explanation: z.string().max(600),
});
export type QuizQuestion = z.infer<typeof quizQuestionSchema>;

export const lessonContentSchema = z.object({
  blocks: z.array(contentBlockSchema).min(1).max(200),
  quiz: z.array(quizQuestionSchema).max(8).default([]),
});
export type LessonContent = z.infer<typeof lessonContentSchema>;

/** Structured definition used for both the seed script and the UI fallback. */
export interface AcademyDef {
  id: string;
  title: string;
  tagline: string;
  description: string;
  icon: string;
  accent: string;
  orderIndex: number;
  courses: {
    id: string;
    title: string;
    description: string;
    sourceLabel: string | null;
    lessons: {
      id: string;
      title: string;
      summary: string;
      minutesEstimate: number;
      /** Chapter ids from the generated book/workbook JSON + extra blocks. */
      sourceChapter?: string;
      /** Extra blocks appended before the chapter content (e.g. comics). */
      prefixBlocks?: ContentBlock[];
      videoUrl?: string;
      heroImage?: string;
      quiz: QuizQuestion[];
    }[];
  }[];
}

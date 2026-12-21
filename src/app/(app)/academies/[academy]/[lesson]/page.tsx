import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { MarkLessonButton, QuizBlock } from "@/components/app/quiz-block";
import { LessonBlocks } from "@/components/app/lesson-blocks";
import { PageHeader } from "@/components/app/ui";
import { requirePageUser } from "@/lib/auth";
import * as learning from "@/lib/data/learning";
import type { QuizQuestion } from "@/content/types";

export const dynamic = "force-dynamic";

export default async function LessonPage({ params }: PageProps<"/academies/[academy]/[lesson]">) {
  const { userId } = await requirePageUser();
  const { academy: academyId, lesson: lessonId } = await params;

  const result = await learning.getLesson(lessonId);
  if (!result) notFound();
  const { lesson, blocks, quiz } = result;

  const [progress, academy] = await Promise.all([
    learning.getLessonProgress(userId),
    learning.getAcademy(academyId),
  ]);
  const completed = progress.find((p) => p.lessonId === lessonId)?.status === "completed";
  const quizQuestions = (quiz?.questions ?? []) as QuizQuestion[];
  const { courseId } = lesson;
  const siblings = await learning.listLessons(courseId);
  const index = siblings.findIndex((l) => l.id === lessonId);
  const prevLesson = siblings[index - 1] ?? null;
  const nextLesson = siblings[index + 1] ?? null;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title={lesson.title}
        description={`${lesson.minutesEstimate} min · ${academy?.title ?? ""}`}
        actions={<Badge variant={completed ? "default" : "secondary"}>{completed ? "completed" : "in progress"}</Badge>}
      />

      {lesson.heroImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={lesson.heroImage} alt={`${lesson.title} illustration`} className="w-full rounded-2xl border border-border/60" />
      ) : null}
      {lesson.videoUrl ? (
        <video src={lesson.videoUrl} controls preload="metadata" className="w-full rounded-2xl border border-border/60" />
      ) : null}

      <LessonBlocks blocks={blocks} />

      {quizQuestions.length > 0 && quiz ? (
        <section className="pt-2">
          <h2 className="mb-3 text-xl font-bold">Knowledge check</h2>
          <QuizBlock quizId={quiz.id} questions={quizQuestions} />
        </section>
      ) : (
        <div className="flex justify-center">
          <MarkLessonButton lessonId={lesson.id} completed={completed} />
        </div>
      )}

      <nav className="flex items-center justify-between border-t border-border/60 pt-4 text-sm">
        {prevLesson ? (
          <Link href={`/academies/${academyId}/${prevLesson.id}`} className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-4" /> {prevLesson.title}
          </Link>
        ) : (
          <Link href={`/academies/${academyId}`} className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-4" /> {academy?.title ?? "Academy"}
          </Link>
        )}
        {nextLesson ? (
          <Link href={`/academies/${academyId}/${nextLesson.id}`} className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground">
            {nextLesson.title} <ArrowRight className="size-4" />
          </Link>
        ) : null}
      </nav>
    </div>
  );
}

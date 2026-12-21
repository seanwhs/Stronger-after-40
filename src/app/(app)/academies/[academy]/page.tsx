import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/app/ui";
import { requirePageUser } from "@/lib/auth";
import * as learning from "@/lib/data/learning";

export const dynamic = "force-dynamic";

export default async function AcademyPage({ params }: PageProps<"/academies/[academy]">) {
  const { userId } = await requirePageUser();
  const { academy: academyId } = await params;
  const academy = await learning.getAcademy(academyId);
  if (!academy) notFound();

  const [courses, progress] = await Promise.all([learning.listCourses(academyId), learning.getLessonProgress(userId)]);
  const completed = new Set(progress.filter((p) => p.status === "completed").map((p) => p.lessonId));

  const coursesWithLessons = await Promise.all(
    courses.map(async (course) => ({ course, lessons: await learning.listLessons(course.id) })),
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title={academy.title}
        description={academy.description}
        actions={
          <Link href="/academies" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-4" /> All academies
          </Link>
        }
      />
      <p className="rounded-xl border border-primary/30 bg-primary/5 p-3 text-sm italic">{academy.tagline}</p>

      {coursesWithLessons.map(({ course, lessons }) => (
        <section key={course.id} className="space-y-3">
          <div>
            <h2 className="text-xl font-semibold">{course.title}</h2>
            <p className="text-sm text-muted-foreground">
              {course.description}
              {course.sourceLabel ? <span className="ml-2 italic">({course.sourceLabel})</span> : null}
            </p>
          </div>
          <div className="grid gap-2">
            {lessons.map((lesson) => (
              <Link key={lesson.id} href={`/academies/${academyId}/${lesson.id}`} className="block">
                <Card className={`transition hover:border-primary/50 ${completed.has(lesson.id) ? "bg-primary/5" : ""}`}>
                  <CardHeader className="py-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <CardTitle className="text-base font-semibold">{lesson.title}</CardTitle>
                      {completed.has(lesson.id) ? (
                        <Badge><CheckCircle2 className="mr-1 size-3" /> completed</Badge>
                      ) : (
                        <Badge variant="secondary">{lesson.minutesEstimate} min</Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{lesson.summary}</p>
                  </CardHeader>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

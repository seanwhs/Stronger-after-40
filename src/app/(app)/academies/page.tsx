import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { PageHeader } from "@/components/app/ui";
import { requirePageUser } from "@/lib/auth";
import * as learning from "@/lib/data/learning";
import { ACADEMIES } from "@/content/academies";

export const metadata = { title: "Learning Academies" };
export const dynamic = "force-dynamic";

export default async function AcademiesPage() {
  const { userId } = await requirePageUser();
  const [dbAcademies, progress] = await Promise.all([learning.listAcademies(), learning.getLessonProgress(userId)]);

  const completed = new Set(progress.filter((p) => p.status === "completed").map((p) => p.lessonId));
  const totalLessons = ACADEMIES.reduce((n, a) => n + a.courses.reduce((m, c) => m + c.lessons.length, 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Learning Academies"
        description={`${ACADEMIES.length} academies · ${totalLessons} lessons · the complete original book, workbook labs, videos, comics and stories — with knowledge checks.`}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        {dbAcademies.map((a) => {
          const lessonsInAcademy =
            ACADEMIES.find((x) => x.id === a.id)?.courses.reduce((m, c) => m + c.lessons.length, 0) ?? 0;
          const doneCount = ACADEMIES.find((x) => x.id === a.id)?.courses
            .flatMap((c) => c.lessons)
            .filter((l) => completed.has(l.id)).length ?? 0;
          return (
            <Link key={a.id} href={`/academies/${a.id}`} className="block">
              <Card className="h-full transition hover:border-primary/50">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-xl">{a.title}</CardTitle>
                    <Badge variant="secondary">{doneCount}/{lessonsInAcademy}</Badge>
                  </div>
                  <CardDescription>{a.tagline}</CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">{a.description}</p>
                  <Progress className="mt-4" value={lessonsInAcademy ? (doneCount / lessonsInAcademy) * 100 : 0} />
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

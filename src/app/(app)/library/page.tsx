import Image from "next/image";
import Link from "next/link";
import { BookOpen, Download, FileText, ImageIcon, Video } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/app/ui";
import { LIBRARY_ITEMS, VIDEO_ITEMS } from "@/content/library";
import { ACADEMIES } from "@/content/academies";

function academyForLesson(lessonId: string | undefined): string | null {
  if (!lessonId) return null;
  for (const a of ACADEMIES) {
    if (a.courses.some((c) => c.lessons.some((l) => l.id === lessonId))) return a.id;
  }
  return null;
}

export const metadata = { title: "Library" };
export const dynamic = "force-dynamic";

const TYPE_ICON = { book: BookOpen, doc: FileText, tutorial: FileText, comic: ImageIcon, video: Video, story: BookOpen } as const;

function ItemGrid({
  items,
}: {
  items: (typeof LIBRARY_ITEMS)[number][];
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => {
        const Icon = TYPE_ICON[item.type];
        return (
          <Card key={item.id} className="flex h-full flex-col">
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between gap-2">
                <CardTitle className="text-base leading-snug">{item.title}</CardTitle>
                <Icon className="mt-1 size-4 shrink-0 text-primary" aria-hidden />
              </div>
              <CardDescription className="line-clamp-3">{item.description}</CardDescription>
            </CardHeader>
            <CardContent className="mt-auto space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {item.tags.map((t) => (
                  <Badge key={t} variant="secondary" className="text-[11px]">{t}</Badge>
                ))}
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground">{item.format.toUpperCase()} · {item.sizeLabel}</span>
                <a
                  href={item.url}
                  download={item.format !== "mp4"}
                  target={item.format === "mp4" ? undefined : "_blank"}
                  rel="noreferrer"
                  className="inline-flex items-center rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90"
                >
                  {item.format === "mp4" ? <Video className="mr-1.5 size-3.5" /> : <Download className="mr-1.5 size-3.5" />}
                  {item.format === "mp4" ? "Play" : "Open / download"}
                </a>
              </div>
              {item.lessonId && academyForLesson(item.lessonId) ? (
                <Link href={`/academies/${academyForLesson(item.lessonId)}/${item.lessonId}`} className="block text-xs text-primary underline">
                  Read as a lesson in the academies →
                </Link>
              ) : null}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

export default function LibraryPage() {
  const books = LIBRARY_ITEMS.filter((i) => i.type === "book");
  const docs = LIBRARY_ITEMS.filter((i) => i.type === "doc" || i.type === "tutorial");
  const fun = LIBRARY_ITEMS.filter((i) => i.type === "comic" || i.type === "story");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Library"
        description="The complete original material: both books, the six-part engineering tutorial series, comics, stories and the Form School videos."
      />

      <Tabs defaultValue="books">
        <TabsList>
          <TabsTrigger value="books">Books</TabsTrigger>
          <TabsTrigger value="docs">Docs & tutorials</TabsTrigger>
          <TabsTrigger value="comics">Comics & stories</TabsTrigger>
          <TabsTrigger value="videos">Form videos</TabsTrigger>
        </TabsList>
        <TabsContent value="books" className="mt-4"><ItemGrid items={books} /></TabsContent>
        <TabsContent value="docs" className="mt-4"><ItemGrid items={docs} /></TabsContent>
        <TabsContent value="comics" className="mt-4"><ItemGrid items={fun} /></TabsContent>
        <TabsContent value="videos" className="mt-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {VIDEO_ITEMS.map((v) => (
              <Card key={v.id}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">{v.title}</CardTitle>
                  <CardDescription>{v.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <video src={v.url} controls preload="none" className="w-full rounded-xl border border-border/60" />
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      <Card className="border-dashed">
        <CardContent className="flex items-center gap-4 py-5">
          <Image src="/content/img/cover-workbook.png" alt="Companion workbook cover" width={72} height={96} className="rounded-lg border border-border/60" />
          <p className="text-sm text-muted-foreground">
            The books are also fully readable as structured lessons inside the{" "}
            <Link href="/academies" className="text-primary underline">Learning Academies</Link> — with progress
            tracking and knowledge checks. The PDFs here are the original print-ready exports.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

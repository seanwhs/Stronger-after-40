"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { setLessonProgressAction, submitQuizAction } from "@/lib/actions";

export interface QuizQuestionView {
  id: string;
  prompt: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

export function QuizBlock({ quizId, questions }: { quizId: string; questions: QuizQuestionView[] }) {
  const router = useRouter();
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<{ score: number; total: number; passed: boolean } | null>(null);
  const [pending, startTransition] = useTransition();

  const allAnswered = questions.every((q) => answers[q.id] !== undefined);

  function submit() {
    startTransition(async () => {
      const res = await submitQuizAction({ quizId, answers });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      const outcome = { score: res.score ?? 0, total: res.total ?? questions.length, passed: res.passed ?? false };
      setResult(outcome);
      if (outcome.passed) {
        toast.success(`Passed — ${outcome.score}/${outcome.total}. Lesson marked complete.`);
        router.refresh();
      } else {
        toast(`Scored ${outcome.score}/${outcome.total} — read the explanations and try again.`);
      }
    });
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-5 py-5">
          {questions.map((q, qi) => (
            <div key={q.id}>
              <p className="font-semibold">
                {qi + 1}. {q.prompt}
              </p>
              <RadioGroup
                value={answers[q.id] !== undefined ? String(answers[q.id]) : undefined}
                onValueChange={(v) => setAnswers((a) => ({ ...a, [q.id]: Number(v) }))}
                className="mt-2 grid gap-2"
                disabled={result != null}
              >
                {q.options.map((opt, oi) => {
                  const chosen = answers[q.id] === oi;
                  const isCorrect = result != null && oi === q.answerIndex;
                  const isWrongChoice = result != null && chosen && oi !== q.answerIndex;
                  return (
                    <Label
                      key={oi}
                      htmlFor={`q-${q.id}-${oi}`}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border border-border/60 p-3 text-sm has-[button[data-state=checked]]:border-primary ${
                        isCorrect ? "border-primary bg-primary/10" : isWrongChoice ? "border-destructive bg-destructive/10" : ""
                      }`}
                    >
                      <RadioGroupItem id={`q-${q.id}-${oi}`} value={String(oi)} />
                      <span className="flex-1">{opt}</span>
                      {isCorrect ? <CheckCircle2 className="size-4 text-primary" /> : null}
                      {isWrongChoice ? <XCircle className="size-4 text-destructive" /> : null}
                    </Label>
                  );
                })}
              </RadioGroup>
              {result != null ? (
                <p className="mt-2 rounded-lg bg-muted/50 p-2 text-sm text-muted-foreground">{q.explanation}</p>
              ) : null}
            </div>
          ))}
          {result == null ? (
            <Button onClick={submit} disabled={pending || !allAnswered}>
              {pending ? <Loader2 className="mr-2 size-4 animate-spin" /> : null}
              {allAnswered ? "Submit answers" : "Answer every question first"}
            </Button>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <p className="font-semibold">
                Score: {result.score}/{result.total} {result.passed ? "— passed" : "— not yet"}
              </p>
              <Button variant="outline" onClick={() => { setResult(null); setAnswers({}); }}>
                Try again
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function MarkLessonButton({ lessonId, completed }: { lessonId: string; completed: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant={completed ? "outline" : "default"}
      disabled={pending || completed}
      onClick={() =>
        startTransition(async () => {
          const res = await setLessonProgressAction({ lessonId, status: "completed" });
          if (!res.ok) {
            toast.error(res.error);
            return;
          }
          toast.success("Lesson marked complete.");
          router.refresh();
        })
      }
    >
      <CheckCircle2 className="mr-2 size-4" />
      {completed ? "Completed" : "Mark as complete"}
    </Button>
  );
}

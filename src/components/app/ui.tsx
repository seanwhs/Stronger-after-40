import Link from "next/link";
import { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        {description ? <p className="mt-1.5 max-w-2xl text-muted-foreground">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  className,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  className?: string;
}) {
  return (
    <Card className={cn("bg-card/70", className)}>
      <CardContent className="py-4">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="mt-1 text-2xl font-bold tracking-tight">{value}</p>
        {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
      </CardContent>
    </Card>
  );
}

export function EmptyState({
  title,
  body,
  actionHref,
  actionLabel,
}: {
  title: string;
  body: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
        <p className="text-lg font-semibold">{title}</p>
        <p className="max-w-md text-sm text-muted-foreground">{body}</p>
        {actionHref && actionLabel ? (
          <Link
            href={actionHref}
            className="mt-1 inline-flex items-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            {actionLabel}
          </Link>
        ) : null}
      </CardContent>
    </Card>
  );
}

export function SectionCard({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn("bg-card/70", className)}>
      <CardContent className="py-5">
        <h2 className="text-lg font-semibold">{title}</h2>
        {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
        <div className="mt-4">{children}</div>
      </CardContent>
    </Card>
  );
}

const DAY_ORDER = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

/** Week strip used by plan/dashboard/workouts: dots per day with labels. */
export function DayStrip({ counts }: { counts: Partial<Record<(typeof DAY_ORDER)[number], number>> }) {
  return (
    <div className="grid grid-cols-7 gap-1.5" aria-label="Week schedule">
      {DAY_ORDER.map((d) => {
        const n = counts[d] ?? 0;
        return (
          <div key={d} className="rounded-lg border border-border/60 bg-muted/40 px-1 py-2 text-center">
            <p className="text-[11px] font-medium uppercase text-muted-foreground">{d}</p>
            <div className="mt-1 flex justify-center gap-0.5">
              {n === 0 ? (
                <span className="size-1.5 rounded-full bg-border" />
              ) : (
                Array.from({ length: Math.min(n, 3) }).map((_, i) => (
                  <span key={i} className="size-1.5 rounded-full bg-primary" />
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

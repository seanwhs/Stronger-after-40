import { PageHeader, SectionCard } from "@/components/app/ui";
import { HabitDayForm, HabitHistory, type HabitKey } from "@/components/app/recovery-client";
import { requirePageUser } from "@/lib/auth";
import * as core from "@/lib/data/core";
import { TRAFFIC_LIGHTS } from "@/lib/planner/types";
import { daysAgoIso, todayIso } from "@/lib/dates";

export const metadata = { title: "Recovery" };
export const dynamic = "force-dynamic";

const RECOVERY_CHECKLIST = [
  "An easy 20–30 minute walk",
  "10 minutes of mobility",
  "2–3 litres of water across the day",
  "Protein on target (three to four feedings)",
  "Lights-out on schedule",
];

const WEEKLY_TARGETS = [
  { pillar: "Cardio", target: "~150 min moderate (or 75 min vigorous)" },
  { pillar: "Strength", target: "2–3 non-consecutive days" },
  { pillar: "Balance", target: "3+ days, 2–5 min" },
  { pillar: "Mobility", target: "5–15 min daily" },
  { pillar: "Flexibility", target: "2–4+ sessions, 30–60 s holds" },
  { pillar: "Rest", target: "1–2 days, never two in a row" },
];

export default async function RecoveryPage() {
  const { userId } = await requirePageUser();
  const until = todayIso();
  const since = daysAgoIso(27);
  const history = await core.getHabitRecords(userId, since, until);

  const today = todayIso();
  const initial: Partial<Record<HabitKey, string>> = {};
  for (const record of history.filter((h) => h.loggedOn === today)) {
    initial[record.habitKey as HabitKey] = record.value;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recovery & Healthy Ageing"
        description="Training breaks tissue down; sleep rebuilds it. Track the daily habits and weekly targets that make the training work."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard
          title="Recovery-day checklist"
          description="A recovery day is a training day whose job is adaptation — scheduled, not leftover."
        >
          <ul className="ml-5 list-disc space-y-1.5 text-sm">
            {RECOVERY_CHECKLIST.map((item) => <li key={item}>{item}</li>)}
          </ul>
          <p className="mt-3 text-sm text-muted-foreground">
            What not to do: compensate with a hard session, or confuse stillness on the sofa with recovery.
            Every fourth to sixth week, run a deload — same rhythm, 30–40% less volume.
          </p>
        </SectionCard>

        <SectionCard title="Weekly targets (adults 40+)" description="From the Source Manual — the planner validates the scheduling rules for you.">
          <dl className="space-y-2 text-sm">
            {WEEKLY_TARGETS.map((t) => (
              <div key={t.pillar} className="flex flex-wrap gap-2">
                <dt className="w-24 shrink-0 font-semibold">{t.pillar}</dt>
                <dd className="flex-1 text-muted-foreground">{t.target}</dd>
              </div>
            ))}
          </dl>
        </SectionCard>
      </div>

      <SectionCard title="Daily habit tracker" description="Log what actually happened — the patterns over 4–6 weeks show what energises versus drains you.">
        <HabitDayForm initial={initial} />
      </SectionCard>

      <SectionCard title="History (last 14 days with data)" description="Green marks are done; numbers show sleep hours and water litres.">
        <HabitHistory history={history} />
      </SectionCard>

      <SectionCard title="The traffic-light rule" description="Act on the colour, not your ego — during workouts and during recovery.">
        <div className="grid gap-3 sm:grid-cols-3">
          {TRAFFIC_LIGHTS.map((tl) => (
            <div key={tl.light} className="rounded-xl border border-border/60 p-4 text-sm">
              <p className="font-semibold">
                <span className={`tl-dot ${tl.light}`} />
                {tl.label}
              </p>
              <p className="mt-1 text-muted-foreground">{tl.feelsLike}</p>
              <p className="mt-1 font-medium">{tl.action}</p>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

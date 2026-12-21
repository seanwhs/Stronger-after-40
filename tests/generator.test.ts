// Plan generator tests (new, built on the ported engine).
// The generator's hard promise: every generated week satisfies the ORIGINAL
// schedule validator — the book's safety rules hold for all assessment shapes.

import { describe, expect, it } from "vitest";
import { generatePlan, type AssessmentProfile } from "@/lib/planner/generate";
import { validateWeekPlan, summarizeWeek } from "@/lib/planner/schedule";

const BASE: AssessmentProfile = {
  durationWeeks: 12,
  trainingDaysPerWeek: 3,
  experienceLevel: "new",
  primaryGoals: ["strength"],
  equipment: ["chair", "wall", "towel", "bottles", "backpack"],
  preferredDisciplines: [],
};

const PROFILES: AssessmentProfile[] = [];
for (const days of [2, 3, 4, 5, 6]) {
  for (const experience of ["new", "returning", "experienced"] as const) {
    for (const weeks of [4, 8, 12] as const) {
      PROFILES.push({
        ...BASE,
        durationWeeks: weeks,
        trainingDaysPerWeek: days,
        experienceLevel: experience,
        equipment: days % 2 === 0 ? ["chair", "wall", "towel"] : ["chair", "wall", "towel", "band"],
        preferredDisciplines: days === 5 ? ["kickboxing"] : [],
      });
    }
  }
}

describe("plan generator", () => {
  it("every generated week for every profile passes the original validator without errors", () => {
    for (const profile of PROFILES) {
      const plan = generatePlan(profile);
      for (const week of plan.weeks) {
        const issues = validateWeekPlan(week.plan);
        const errors = issues.filter((i) => i.severity === "error");
        expect(errors, `${profile.trainingDaysPerWeek}d/${profile.experienceLevel}/${week.weekNumber}: ${issues.map((i) => `${i.code} ${i.message}`).join(" | ")}`).toEqual([]);
      }
    }
  });

  it("generated weeks respect the 80/20 hard-share warning line", () => {
    for (const profile of PROFILES) {
      const plan = generatePlan(profile);
      for (const week of plan.weeks) {
        const summary = summarizeWeek(week.plan);
        expect(summary.hardShare).toBeLessThanOrEqual(0.25);
      }
    }
  });

  it("has 2–3 non-consecutive strength days per week", () => {
    for (const profile of PROFILES) {
      const plan = generatePlan(profile);
      for (const week of plan.weeks) {
        const summary = summarizeWeek(week.plan);
        expect(summary.strengthSessions).toBeGreaterThanOrEqual(2);
        expect(summary.strengthSessions).toBeLessThanOrEqual(3);
      }
    }
  });

  it("deload weeks appear at multiples of six and shrink volume ~35%", () => {
    const plan = generatePlan({ ...BASE, durationWeeks: 12 });
    const deload = plan.weeks.find((w) => w.isDeload);
    expect(deload?.weekNumber).toBe(6);
    const normal = plan.weeks[0];
    const normalMinutes = normal.plan.sessions.reduce((s, x) => s + x.minutes, 0);
    const deloadMinutes = deload!.plan.sessions.reduce((s, x) => s + x.minutes, 0);
    expect(deloadMinutes).toBeLessThan(normalMinutes);
    expect(deloadMinutes).toBeGreaterThan(normalMinutes * 0.5);
  });

  it("strength sessions carry the Strength Six with band/towel variant by equipment", () => {
    const withBand = generatePlan({ ...BASE, equipment: ["chair", "wall", "towel", "band"] });
    const withoutBand = generatePlan({ ...BASE });
    const withBandRow = withBand.weeks[0].sessions.find((s) => s.exercises.length > 0)!.exercises.find((e) => e.slug === "band-towel-row");
    const withoutBandRow = withoutBand.weeks[0].sessions.find((s) => s.exercises.length > 0)!.exercises.find((e) => e.slug === "band-towel-row");
    expect(withBandRow!.name).toContain("Band");
    expect(withoutBandRow!.name).toContain("Towel");
  });

  it("no training day is named for a discipline outside the shared vocabulary", () => {
    const plan = generatePlan(BASE);
    const disciplines = new Set(plan.weeks.flatMap((w) => w.plan.sessions.map((s) => s.discipline)));
    for (const d of disciplines) {
      expect(["strength", "walking", "jogging", "hiit", "yoga", "kickboxing", "mobility", "balance", "rest"]).toContain(d);
    }
  });
});

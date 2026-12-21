// Planner engine tests — ported from the original repository's
// tutorials/planner/test/planner.test.ts (node:test → vitest). The algorithm
// tests are unchanged; the two logger/CLI tests live in the original repo,
// which ships the full CLI this web app does not embed.
// Fixtures are the original ones (tests/fixtures/*).

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

import { calculateProteinTargets, roundTo, toKilograms } from "@/lib/planner/protein";
import { isNextDay, parseWeekPlan, summarizeWeek, validateWeekPlan } from "@/lib/planner/schedule";
import { ValidationError, type WeekPlan } from "@/lib/planner/types";

function loadFixture(name: string): WeekPlan {
  const text = readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8");
  return parseWeekPlan(JSON.parse(text) as unknown);
}

// ── protein.ts ────────────────────────────────────────────────

describe("protein calculator (ported from the original suite)", () => {
  it("roundTo rounds to the nearest step", () => {
    expect(roundTo(87.4)).toBe(85);
    expect(roundTo(87.6)).toBe(90);
    expect(roundTo(32.5, 5)).toBe(35);
  });

  it("toKilograms converts pounds and rejects junk", () => {
    expect(toKilograms(160.5, "lb")).toBe(72.8);
    expect(toKilograms(73, "kg")).toBe(73);
    expect(() => toKilograms(0, "kg")).toThrow(ValidationError);
    expect(() => toKilograms(-5, "kg")).toThrow(ValidationError);
    expect(() => toKilograms(Number.NaN, "kg")).toThrow(ValidationError);
    // 73 lb is ~33 kg — plausible; 73 ton-like inputs are not.
    expect(() => toKilograms(900, "kg")).toThrow(ValidationError);
  });

  it("calculateProteinTargets: 73 kg maintain → 88–117 g/day", () => {
    const t = calculateProteinTargets({ weight: 73, unit: "kg" });
    expect(t.weightKg).toBe(73);
    expect(t.minGramsPerKg).toBe(1.2);
    expect(t.maxGramsPerKg).toBe(1.6);
    expect(t.minGramsPerDay).toBe(roundTo(73 * 1.2));
    expect(t.maxGramsPerDay).toBe(roundTo(73 * 1.6));
    expect(t.perMealGrams).toBeGreaterThanOrEqual(25);
    expect(t.perMealGrams).toBeLessThanOrEqual(45);
    expect(t.mealsPerDay).toBe(3);
    expect(t.notes.length).toBeGreaterThanOrEqual(3);
  });

  it("calculateProteinTargets: pounds conversion matches the quick method", () => {
    // Book quick method: weight in lb ÷ 2.2 × 1.4 ≈ daily goal midpoint.
    const t = calculateProteinTargets({ weight: 160, unit: "lb", goal: "fat-loss" });
    expect(t.weightKg).toBe(72.57);
    expect(t.maxGramsPerDay).toBeGreaterThanOrEqual(t.minGramsPerDay);
    expect(t.minGramsPerKg).toBe(1.4); // fat-loss raises the floor
  });

  it("calculateProteinTargets throws ValidationError on bad goal / meals", () => {
    expect(() => calculateProteinTargets({ weight: 70, unit: "kg", goal: "bulking" as never })).toThrow(
      expect.objectContaining({ field: "goal" }),
    );
    expect(() => calculateProteinTargets({ weight: 70, unit: "kg", mealsPerDay: 99 })).toThrow(
      expect.objectContaining({ field: "mealsPerDay" }),
    );
  });
});

// ── schedule.ts: parsing ──────────────────────────────────────

describe("schedule parsing (ported from the original suite)", () => {
  it("parseWeekPlan rejects malformed plans with friendly field paths", () => {
    expect(() =>
      parseWeekPlan({ name: "x", sessions: [{ day: "Funday", title: "t", discipline: "yoga", minutes: 10, intensity: "easy" }] }),
    ).toThrow(expect.objectContaining({ field: "sessions[0].day" }));
    expect(() => parseWeekPlan({ name: "", sessions: [] })).toThrow(
      expect.objectContaining({ field: "plan.name" }),
    );
    expect(() =>
      parseWeekPlan({ name: "x", sessions: [{ day: "Mon", title: "t", discipline: "yoga", minutes: -3, intensity: "easy" }] }),
    ).toThrow(expect.objectContaining({ field: "sessions[0].minutes" }));
  });

  it("isNextDay wraps around the week", () => {
    expect(isNextDay("Mon", "Tue")).toBe(true);
    expect(isNextDay("Sun", "Mon")).toBe(true);
    expect(isNextDay("Mon", "Thu")).toBe(false);
  });
});

// ── schedule.ts: validation rules ─────────────────────────────

describe("schedule validation (ported from the original suite)", () => {
  it("beginner week fixture: no errors", () => {
    const plan = loadFixture("beginner-week.json");
    const errors = validateWeekPlan(plan).filter((i) => i.severity === "error");
    expect(errors).toEqual([]);
  });

  it("intermediate week fixture: no errors", () => {
    const plan = loadFixture("intermediate-week.json");
    const errors = validateWeekPlan(plan).filter((i) => i.severity === "error");
    expect(errors).toEqual([]);
  });

  it("overloaded week fixture: consecutive strength, HIIT and rest violations", () => {
    const plan = loadFixture("overloaded-week.json");
    const codes = validateWeekPlan(plan).map((i) => i.code);
    expect(codes).toContain("E_STRENGTH_CONSECUTIVE");
    expect(codes).toContain("E_HIIT_CONSECUTIVE");
    expect(codes).toContain("W_TOO_MUCH_HARD");
    expect(codes).toContain("W_TWO_RESTS_IN_A_ROW");
  });

  it("validateWeekPlan flags a strength-free week", () => {
    const plan = parseWeekPlan({
      name: "Cardio only",
      sessions: [
        { day: "Mon", title: "Walk", discipline: "walking", minutes: 30, intensity: "easy" },
        { day: "Tue", title: "Yoga", discipline: "yoga", minutes: 20, intensity: "easy" },
      ],
    });
    const codes = validateWeekPlan(plan).map((i) => i.code);
    expect(codes).toContain("E_MISSING_STRENGTH");
  });

  it("issues come back sorted errors → warnings → infos", () => {
    const plan = loadFixture("overloaded-week.json");
    const issues = validateWeekPlan(plan);
    const order = issues.map((i) => i.severity);
    const firstInfo = order.indexOf("info");
    const firstError = order.indexOf("error");
    expect(firstError).not.toBe(-1);
    if (firstInfo !== -1) expect(firstError).toBeLessThan(firstInfo);
  });
});

// ── schedule.ts: summary ──────────────────────────────────────

describe("weekly summary (ported from the original suite)", () => {
  it("summarizeWeek totals minutes, hard share and strength count", () => {
    const plan = loadFixture("beginner-week.json");
    const sum = summarizeWeek(plan);
    const expectedTotal = plan.sessions.reduce((s, x) => s + x.minutes, 0);
    expect(sum.totalMinutes).toBe(expectedTotal);
    expect(sum.strengthSessions).toBe(2);
    expect(sum.hardMinutes).toBe(
      plan.sessions.filter((s) => s.intensity === "hard").reduce((s, x) => s + x.minutes, 0),
    );
    expect(sum.hardShare).toBeGreaterThanOrEqual(0);
    expect(sum.hardShare).toBeLessThanOrEqual(1);
  });
});

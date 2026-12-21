// Schedule parsing, validation and summarising.
// Ported verbatim from the original repository's tutorials/planner/src/schedule.ts.
//
// The rules encoded here come straight from the book:
//   Rule 1 (Ch 2): strength days are sacred — space them out.
//   Rule 2 (Ch 4): HIIT never on back-to-back days.
//   Rule 3 (Ch 2): never two full rest days in a row while strength training.
//   Rule 4 (Ch 4): the 80/20 intensity rule — ~80% of minutes easy.
//   Guideline (Ch 2): 2–3 strength sessions per week; daily mobility helps.

import {
  DAYS,
  DISCIPLINES,
  ValidationError,
  type Day,
  type Discipline,
  type Issue,
  type Session,
  type WeekPlan,
  type WeekSummary,
} from "./types";

const AEROBIC: readonly Discipline[] = ["walking", "jogging", "hiit", "kickboxing"];
const RECOVERY: readonly Discipline[] = ["yoga", "mobility"];

function isDay(value: unknown): value is Day {
  return typeof value === "string" && (DAYS as readonly string[]).includes(value);
}

function isDiscipline(value: unknown): value is Discipline {
  return typeof value === "string" && (DISCIPLINES as readonly string[]).includes(value);
}

function isIntensity(value: unknown): value is "easy" | "hard" {
  return value === "easy" || value === "hard";
}

function indexOfWeek(day: Day): number {
  return DAYS.indexOf(day);
}

/**
 * Parse an unknown JSON value into a WeekPlan, throwing a ValidationError
 * with a human-friendly message on the first structural problem found.
 */
export function parseWeekPlan(raw: unknown): WeekPlan {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw new ValidationError("plan must be a JSON object with name and sessions", "plan");
  }
  const obj = raw as Record<string, unknown>;
  if (typeof obj.name !== "string" || obj.name.trim().length === 0) {
    throw new ValidationError("plan.name must be a non-empty string", "plan.name");
  }
  if (!Array.isArray(obj.sessions)) {
    throw new ValidationError("plan.sessions must be an array", "plan.sessions");
  }

  const sessions: Session[] = obj.sessions.map((entry, index) => {
    if (typeof entry !== "object" || entry === null) {
      throw new ValidationError(`sessions[${index}] must be an object`, `sessions[${index}]`);
    }
    const s = entry as Record<string, unknown>;
    const where = `sessions[${index}]`;

    if (!isDay(s.day)) {
      throw new ValidationError(
        `${where}.day must be one of ${DAYS.join(", ")}, received: ${JSON.stringify(s.day)}`,
        `${where}.day`,
      );
    }
    if (typeof s.title !== "string" || s.title.trim().length === 0) {
      throw new ValidationError(`${where}.title must be a non-empty string`, `${where}.title`);
    }
    if (!isDiscipline(s.discipline)) {
      throw new ValidationError(
        `${where}.discipline must be one of ${DISCIPLINES.join(", ")}, received: ${JSON.stringify(s.discipline)}`,
        `${where}.discipline`,
      );
    }
    if (typeof s.minutes !== "number" || !Number.isFinite(s.minutes) || s.minutes <= 0) {
      throw new ValidationError(
        `${where}.minutes must be a positive number, received: ${JSON.stringify(s.minutes)}`,
        `${where}.minutes`,
      );
    }
    if (s.minutes > 600) {
      throw new ValidationError(
        `${where}.minutes looks like a typo (max 600 = 10 hours)`,
        `${where}.minutes`,
      );
    }
    if (!isIntensity(s.intensity)) {
      throw new ValidationError(
        `${where}.intensity must be "easy" or "hard", received: ${JSON.stringify(s.intensity)}`,
        `${where}.intensity`,
      );
    }

    return {
      day: s.day,
      title: s.title.trim(),
      discipline: s.discipline,
      minutes: Math.round(s.minutes),
      intensity: s.intensity,
    };
  });

  return { name: obj.name.trim(), sessions };
}

/** True when dayB is the calendar day immediately after dayA. */
export function isNextDay(a: Day, b: Day): boolean {
  return indexOfWeek(a) !== -1 && indexOfWeek(b) === (indexOfWeek(a) + 1) % 7;
}

/**
 * Validate a week plan against the book's safety rules.
 * Errors block execution; warnings and infos are advice.
 */
export function validateWeekPlan(plan: WeekPlan): Issue[] {
  const issues: Issue[] = [];
  const sessions = plan.sessions;

  if (sessions.length === 0) {
    issues.push({
      severity: "error",
      code: "E_EMPTY_PLAN",
      message: "The week has no sessions. Even the 10-Minute Busy Day routine counts.",
    });
    return issues;
  }

  const byDay = new Map<Day, Session[]>();
  for (const s of sessions) {
    const list = byDay.get(s.day) ?? [];
    list.push(s);
    byDay.set(s.day, list);
  }

  // Rule: 2–3 strength sessions per week (book, Chapter 2).
  const strengthDays = [...byDay.entries()]
    .filter(([, list]) => list.some((s) => s.discipline === "strength"))
    .map(([day]) => day);

  if (strengthDays.length === 0) {
    issues.push({
      severity: "error",
      code: "E_MISSING_STRENGTH",
      message: "No strength session found. Strength is the non-negotiable pillar after 40 (2–3 non-consecutive days).",
    });
  } else if (strengthDays.length > 3) {
    issues.push({
      severity: "warning",
      code: "W_STRENGTH_OVERLOAD",
      message: `${strengthDays.length} strength days scheduled. After 40, 2–3 non-consecutive days beat 4+ — tendons remodel slower than muscles.`,
    });
  }

  // Rule: strength days must not be adjacent (book, Chapter 2 — "space them").
  for (const day of strengthDays) {
    for (const other of strengthDays) {
      if (day !== other && isNextDay(day, other)) {
        issues.push({
          severity: "error",
          code: "E_STRENGTH_CONSECUTIVE",
          message: `Strength on ${day} is followed by strength on ${other}. Space strength days (e.g., Mon/Thu/Sat) so muscles can rebuild.`,
          day: other,
        });
      }
    }
  }

  // Rule: HIIT never on back-to-back days (book, Chapter 4).
  const hiitDays = sessions.filter((s) => s.discipline === "hiit").map((s) => s.day);
  for (const day of hiitDays) {
    for (const other of hiitDays) {
      if (day !== other && isNextDay(day, other)) {
        issues.push({
          severity: "error",
          code: "E_HIIT_CONSECUTIVE",
          message: `HIIT on ${day} and ${other} are back-to-back. Central nervous system resets need a day between intervals.`,
          day: other,
        });
      }
    }
  }

  // Rule: no two full rest days in a row (book, Chapter 2 Pro Tip).
  for (const day of DAYS) {
    const next = DAYS[(indexOfWeek(day) + 1) % 7] as Day;
    const dayIsRest = !(byDay.get(day) ?? []).some((s) => s.discipline !== "rest");
    const nextIsRest = !(byDay.get(next) ?? []).some((s) => s.discipline !== "rest");
    if (dayIsRest && nextIsRest) {
      issues.push({
        severity: "warning",
        code: "W_TWO_RESTS_IN_A_ROW",
        message: `${day} and ${next} are both rest days. Muscles grow when you rest, but the habit dies when you vanish — swap one for mobility.`,
      });
    }
  }

  // Rule: 80/20 intensity split (book, Chapter 4).
  const total = sessions.reduce((sum, s) => sum + s.minutes, 0);
  const hard = sessions.filter((s) => s.intensity === "hard").reduce((sum, s) => sum + s.minutes, 0);
  if (total > 0 && hard / total > 0.25) {
    issues.push({
      severity: "warning",
      code: "W_TOO_MUCH_HARD",
      message: `${Math.round((hard / total) * 100)}% of minutes are "hard". Keep roughly 80% easy and conversational; most 40+ set-ups fail from too much intensity, not too little.`,
    });
  }

  // Guideline: aerobic minutes heading toward ~150/week (book, Chapter 2).
  const aerobic = sessions
    .filter((s) => AEROBIC.includes(s.discipline))
    .reduce((sum, s) => sum + s.minutes, 0);
  if (aerobic > 0 && aerobic < 120) {
    issues.push({
      severity: "info",
      code: "I_AEROBIC_BUILDUP",
      message: `${aerobic} aerobic minutes this week. Fine for a starting block — build toward ~150 moderate minutes over 4–6 weeks.`,
    });
  } else if (aerobic === 0) {
    issues.push({
      severity: "warning",
      code: "W_NO_AEROBIC",
      message: "No walking, jogging, HIIT or kickboxing this week. Daily walks are the cheapest recovery tool in the book.",
    });
  }

  // Guideline: at least one recovery-style session (yoga or mobility).
  const recovery = sessions.filter((s) => RECOVERY.includes(s.discipline));
  if (recovery.length === 0) {
    issues.push({
      severity: "warning",
      code: "W_NO_MOBILITY",
      message: "No yoga or mobility session found. 5–15 minutes of daily mobility keeps hips and shoulders honest.",
    });
  }

  // Two sessions on the same day is legal (combo days exist) — just note it.
  for (const [day, list] of byDay) {
    if (list.length > 2) {
      issues.push({
        severity: "info",
        code: "I_DOUBLE_BOOKED",
        message: `${day} carries ${list.length} sessions — that is a full day. Consider merging into one combo session.`,
        day,
      });
    }
  }

  // Stable order: errors first, then warnings, then infos.
  const order: Record<Issue["severity"], number> = { error: 0, warning: 1, info: 2 };
  return issues.sort((a, b) => order[a.severity] - order[b.severity]);
}

/** Aggregate a plan into the numbers the book tracks weekly. */
export function summarizeWeek(plan: WeekPlan): WeekSummary {
  const perDiscipline = Object.fromEntries(DISCIPLINES.map((d) => [d, 0])) as Record<Discipline, number>;
  let total = 0;
  let hard = 0;

  for (const s of plan.sessions) {
    perDiscipline[s.discipline] += s.minutes;
    total += s.minutes;
    if (s.intensity === "hard") hard += s.minutes;
  }

  const aerobic = AEROBIC.reduce((sum, d) => sum + perDiscipline[d], 0);
  return {
    totalMinutes: total,
    hardMinutes: hard,
    easyMinutes: total - hard,
    hardShare: total === 0 ? 0 : Math.round((hard / total) * 100) / 100,
    strengthSessions: plan.sessions.filter((s) => s.discipline === "strength").length,
    aerobicMinutes: aerobic,
    perDiscipline,
  };
}

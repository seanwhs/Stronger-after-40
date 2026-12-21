# Part 3: Parsing & Validating a Weekly Plan

Status: Completed [Parts 0-2] | Active: [Part 3] | Next: [Part 4]

Part 2 taught a computer to do protein arithmetic. Today the toolkit meets its real subject: the **weekly training plan** — a JSON file describing seven days of sessions — and the safety rules from *Stronger After 40 — The Complete No-Gym Edition* by Sean Wong that decide whether a week is safe to train. Anyone can write a week plan, including a tired human at 11pm who schedules strength on Monday, Tuesday *and* Wednesday; the book is emphatic that this is exactly how 40+ trainees get hurt. Our job is to encode those rules as **executable code** that reads a plan and either accepts it or explains, precisely, what is wrong with it.

By the end of this part you will have `src/schedule.ts` (three pure functions: `parseWeekPlan`, `validateWeekPlan`, `summarizeWeek`), plus two new fixtures — `fixtures/intermediate-week.json`, a valid hybrid week, and `fixtures/overloaded-week.json`, a deliberately broken week we can watch the validator catch. One honest note up front: this part builds the **engine**, not the dashboard. The command-line interface that renders findings with friendly icons and exit codes is Part 4's subject, so today we verify with the compiler and a small scratch script — and the first concept section explains why that separation is deliberate. If you have not finished Parts 0–2, go back first: this part assumes `npm run build` already works and reuses `src/types.ts`, `src/protein.ts` and `fixtures/beginner-week.json` freely.

## Concept: Two Layers — Parse First, Then Validate

**The Concept**, before any code, because it shapes every line of the module: "bad input" is two completely different diseases, and they need two different cures. **Layer 1, structural parsing**, asks *is this even a week plan?* — is it an object, does it have a `name`, is every `day` spelled `Mon`…`Sun`? Questions of **shape and spelling**. **Layer 2, policy validation**, asks *given a genuine week plan, does it obey the book's rules?* — are strength days non-consecutive, is HIIT ever back-to-back, is roughly 80% of the minutes easy? Questions of **meaning and wisdom**. Keeping them apart is the classic **separation of concerns** move: each function does one job, so each can be understood, tested and reused alone.

```text
 raw JSON            parseWeekPlan           validateWeekPlan          summarizeWeek
┌───────────┐      ┌──────────────┐        ┌─────────────────┐      ┌──────────────┐
│ unknown   │ ───► │ WeekPlan     │ ─────► │ Issue[]         │      │ WeekSummary  │
│ value     │ throw│ (typed!)     │ return │ (error/warning/ │      │ (the numbers │
│ from disk │ on   │              │        │  info findings) │      │  for tables) │
└───────────┘ junk └──────────────┘        └─────────────────┘      └──────────────┘
   Layer 1: is it shaped like a plan?     Layer 2: is it a safe plan?
```

A helpful analogy is an airport. **Parsing is the passport check**: either your document is valid or you do not board — full stop, one clear reason. **Validation is the visa officer's interview**: you are definitely a person with a passport, but the officer may raise several separate concerns, and you want to hear *all* of them. That analogy explains the two functions' different failure styles: `parseWeekPlan` **throws** a `ValidationError` (Part 1's `Error` subclass that carries a `field` saying which part of the input was bad) on the first structural problem — one problem, one loud stop — while `validateWeekPlan` **never throws**; it collects every rule violation into an array of `Issue` objects and returns them sorted errors-first, because a trainee deserves the complete list of what to fix, not fix-re-run-discover-repeat. Watch what this buys in Part 5: parsing bugs get one style of test (expect a throw), policy bugs another (expect specific codes in a returned array). The layering is what makes the tests clean.

## Concept: Severity — Errors Block, Warnings Advise, Infos Teach

Every finding is an `Issue` with a `severity` field that must be `"error"`, `"warning"` or `"info"` — not decoration but the module's **judgement dial**, and each word has a strict meaning you should keep consistent across every rule you ever add:

| Severity | Meaning | Blocks the plan? | Example |
| -------- | ------- | ---------------- | ------- |
| `error`  | Breaks a rule the book treats as non-negotiable for safety. | Yes — the CLI (Part 4) will exit 1. | Strength on Mon **and** Tue |
| `warning`| Doable but drifting from the book's advice; likely to cause trouble over months. | No — a nudge. | 96% of minutes are "hard" |
| `info`   | Fine; context or a growth path. Pure teaching. | No — a note. | 60 aerobic minutes, build toward ~150 |

The mental model: a **driving instructor** beside a learner. An *error* is grabbing the wheel — "no, we are not merging into that truck." A *warning* is "you are drifting toward the lane edge, correct please." An *info* is "notice how much smoother that was when you looked further ahead." All three are valuable; only one stops the car. And severity drives **behavior** downstream: Part 4's CLI counts errors to choose its exit code (any `error` → exit 1) and sorts output errors-first. If a rule author marked a broken-plan situation `"info"` out of politeness, the CLI would happily exit 0 on an unsafe plan and every script relying on that exit code would be lied to. Severity is a promise, and we keep it.

## Concept: Stable Rule Codes as an API

Each `Issue` also carries a short uppercase `code` like `E_STRENGTH_CONSECUTIVE`. The human `message` is for **reading**; the `code` is for **machines and memory**: the website's Planner page will key its tooltips on codes, the book's Chapter 11 will document them in a reference table, and Part 5's tests will assert "the overloaded fixture produces `E_STRENGTH_CONSECUTIVE`" — an assertion that must not break when someone rewords the message. The code is a tiny **API contract**: once shipped, never renamed, never silently re-purposed. This is exactly how HTTP status codes, POSIX errno values and TypeScript compiler codes (TS2304) work — stable identifiers, evolving explanations.

The naming grammar is worth memorizing because you will extend it: a prefix that must always agree with the severity — `E_` errors (violations that block), `W_` warnings (watch-outs), `I_` infos (information) — followed by `SCREAMING_SNAKE_CASE` naming the rule as briefly as possible (`E_HIIT_CONSECUTIVE`, `W_TOO_MUCH_HARD`, `I_AEROBIC_BUILDUP`). A `W_`-coded issue with severity `"error"` is a bug, and it is the first thing we check when troubleshooting below. The complete catalogue of codes this module implements is the reference table at the bottom of this page — that table doubles as Chapter 11's source material later.

## Concept: Consecutive-Day Math and the % 7 Week Wrap

Two rules ("strength days must not be adjacent", "HIIT never back-to-back") need an answer to a deceptively simple question: **given two day names, is the second the calendar day immediately after the first?** Humans glance at "Thu" and "Sat" and just know; computers need arithmetic. The day names live in a fixed array from Part 1, so every day is secretly its index:

```text
index:   0     1     2     3     4     5     6
DAYS = [Mon,  Tue,  Wed,  Thu,  Fri,  Sat,  Sun]
```

"Is `b` the day after `a`?" becomes `indexOf(b) == indexOf(a) + 1` — with one wrinkle: **Sunday**. After Sunday comes Monday, but `indexOf("Sun") + 1` is `7` and there is no index 7 — the week wraps. Enter the **modulo operator** `%`: `a % b` is the remainder after dividing `a` by `b`, so `(index + 1) % 7` walks forward one day and *wraps back to Monday* at the edge — `(6 + 1) % 7 = 0` makes Sun→Mon work, `(3 + 1) % 7 = 4` handles the ordinary Thu→Fri. That is exactly what the helper below implements, with two details worth pausing on: `indexOfWeek` returns `-1` for a day that is not in the array, and the `!== -1` guard makes the function honestly answer `false` for junk input; and this one little function is the *only* place in the module that knows how weeks wrap — the strength rule, the HIIT rule and the two-rest-days rule all call it, so the tricky idea is right in exactly one place. Part 5 will test precisely the wrap case with `isNextDay("Sun", "Mon") === true`.

```ts
export function isNextDay(a: Day, b: Day): boolean {
  return indexOfWeek(a) !== -1 && indexOfWeek(b) === (indexOfWeek(a) + 1) % 7;
}
```

## Concept: The 80/20 Audit Is Just Arithmetic

Chapter 4's rule: **roughly 80% of weekly minutes should be "easy" (conversational effort), no more than ~20% "hard"** — most 40+ athletes invert that ratio, which is why most are exhausted. Encoding it sounds abstract; it is four lines of arithmetic: sum `minutes` over every session (**total**), sum `minutes` over only `intensity: "hard"` sessions (**hard**), divide (**hard share**, a number between 0 and 1), and fire `W_TOO_MUCH_HARD` if the share exceeds `0.25`. Worked example, the intermediate fixture we are about to create: 45 + 35 + 45 + 35 + 20 + 40 + 30 = **250 minutes**, of which exactly one session (Friday's 20-minute HIIT) is hard, so the share is 20 ÷ 250 = **8%** — far below the tripwire, no warning. The overloaded fixture is the mirror image: 240 of 250 minutes hard = **96%**, and the warning message will literally say "96% of minutes are 'hard'".

Two design details hide in those four lines. First, **why fire at 25% when the rule says 20%?** Because the rule is *roughly* 80/20 — a guideline with slack, not a statute; firing at exactly 0.2000001 would nag perfectly reasonable 78/22 weeks. The 25% tripwire says: up to a quarter of your minutes hard is tolerated, beyond that we speak up. Choosing where the tripwire sits — inside the spirit of the rule but outside honest noise — is the actual engineering judgment here. Second, **why compare a ratio of minutes, not a count of sessions?** Because sessions differ wildly in length; minutes are the honest currency of training load. The same sum-everything rhythm powers the aerobic-minutes guideline (walking + jogging + hiit + kickboxing, toward ~150 per week) and `summarizeWeek`, so you will see `.filter(...).reduce(...)` several times below — `filter` keeps what you care about, `reduce` folds a list into one number.

## Concept: Guard Rails at the Boundary

One last concept. Look ahead at what `parseWeekPlan` refuses: a plan named `""`, a session of `-3` minutes, a session of `700` minutes (more than a working day — almost certainly a typo), a `day` of `"Monday"` when the format says `"Mon"`. Some are shape problems, but `-3` and `700` are *numeric sanity* checks — what engineers call **guard rails**: cheap checks at the entrance of a system that stop nonsense from ever reaching the expensive rooms. The principle is **normalize at the boundary**: whatever crosses in from the outside world gets checked, cleaned and pinned to canonical form *once*, at the door. `parseWeekPlan` trims titles, rounds minutes to whole numbers, and rejects anything outside `1…600` minutes — after which no function deeper in the module ever wonders whether a title has trailing spaces or minutes might be fractional. The alternative — defensive checks sprinkled through every future consumer — is how codebases grow twenty lines of `if (!x) return;` per function and still get burned. One strict door beats twenty nervous rooms.

## Step 1: The Two New Fixtures

1. **The Target** — create `tutorials/planner/fixtures/intermediate-week.json`, a *valid* hybrid week (strength Mon/Thu/Sat, one HIIT session, mobility and yoga present, 250 minutes at 8% hard), and `tutorials/planner/fixtures/overloaded-week.json`, a *broken* week violating four rules at once, so we can watch the validator catch real violations and Part 5 can assert on them automatically. Both files live next to Part 2's `beginner-week.json`.

2. **The Concept** — a **fixture** is testing vocabulary for a fixed sample input you keep on disk and reuse; Part 2 introduced the idea, and here we complete the family. Three reasons to keep sample plans on disk instead of inline in tests: **reuse** (the same file is exercised by our scratch check today, the CLI in Part 4, and the test suite in Part 5 — one copy of the truth, three consumers), **realism** (a fixture on disk is exactly the artifact a user hands the tool, so we forever test the real input path, not a lookalike), and **documentation** — the broken fixture is the fastest way to explain the validator six months from now: run it and watch four rules light up. Note what "broken" means here: the overloaded fixture is *structurally perfect* (every field present, every day spelled right) and *politically awful* — the Layer-2 disease exactly, a live demonstration that parse and validate are different jobs.

3. **The Implementation** — create the file `tutorials/planner/fixtures/intermediate-week.json` with exactly this content:

```json
{
  "name": "Intermediate Week — Hybrid Engine",
  "sessions": [
    { "day": "Mon", "title": "30-Min Full-Body Strength (Track B) + 15-Min Walk", "discipline": "strength", "minutes": 45, "intensity": "easy" },
    { "day": "Tue", "title": "20-Min Low-Impact Cardio Circuit + 15-Min Evening Stretch", "discipline": "walking", "minutes": 35, "intensity": "easy" },
    { "day": "Wed", "title": "15-Min Morning Mobility + 30-Min Brisk Walk / Cycling", "discipline": "mobility", "minutes": 45, "intensity": "easy" },
    { "day": "Thu", "title": "30-Min Full-Body Strength (Track B) + Single-Leg Balance Finisher", "discipline": "strength", "minutes": 35, "intensity": "easy" },
    { "day": "Fri", "title": "20-Min Joint-Friendly HIIT Intervals + Mobility", "discipline": "hiit", "minutes": 20, "intensity": "hard" },
    { "day": "Sat", "title": "Combo Day — Strength (Track B) + 10-Min Shadow Kickboxing", "discipline": "strength", "minutes": 40, "intensity": "easy" },
    { "day": "Sun", "title": "Active recovery walk & restorative yoga", "discipline": "yoga", "minutes": 30, "intensity": "easy" }
  ]
}
```

   Then create the file `tutorials/planner/fixtures/overloaded-week.json` with exactly this content:

```json
{
  "name": "Overloaded Week — What Not To Do",
  "sessions": [
    { "day": "Mon", "title": "Heavy Full-Body Strength", "discipline": "strength", "minutes": 60, "intensity": "hard" },
    { "day": "Tue", "title": "Another Heavy Strength Day (back-to-back!)", "discipline": "strength", "minutes": 60, "intensity": "hard" },
    { "day": "Wed", "title": "Third Strength Day in a Row", "discipline": "strength", "minutes": 60, "intensity": "hard" },
    { "day": "Thu", "title": "HIIT Intervals 30-Min", "discipline": "hiit", "minutes": 30, "intensity": "hard" },
    { "day": "Fri", "title": "HIIT Again (back-to-back!)", "discipline": "hiit", "minutes": 30, "intensity": "hard" },
    { "day": "Sat", "title": "Full Rest", "discipline": "rest", "minutes": 5, "intensity": "easy" },
    { "day": "Sun", "title": "Second Full Rest Day in a Row", "discipline": "rest", "minutes": 5, "intensity": "easy" }
  ]
}
```

   Things to notice while the files are fresh. The intermediate week has strength on Mon, Thu **and** Sat — three strength days, the *top* of the book's 2–3 range and still legal, because Mon→Thu and Thu→Sat each skip at least one calendar day (adjacent means *next calendar day*, so Thu and Sat are two days apart). The overloaded week is the mirror image: strength Mon/Tue/Wed — three days but all adjacent — plus HIIT on Thu/Fri back-to-back, and Saturday + Sunday as two full rest days in a row. Every violation was placed on purpose; the preview table at the end lists exactly which ones fire.

4. **The Verification** — JSON is unforgiving about syntax (a trailing comma, a stray quote), so prove both files parse before moving on. All commands run inside `tutorials/planner`. First:

```bash
node -e "console.log(JSON.parse(require('fs').readFileSync('fixtures/intermediate-week.json','utf8')).name)"
```

   Expected output:

```text
Intermediate Week — Hybrid Engine
```

   Then the second fixture:

```bash
node -e "console.log(JSON.parse(require('fs').readFileSync('fixtures/overloaded-week.json','utf8')).name)"
```

   Expected output:

```text
Overloaded Week — What Not To Do
```

   Troubleshooting tips: `SyntaxError: … is not valid JSON` means a trailing comma or a wrong quote — the message names the line, compare it against the listing character by character. `ENOENT: no such file or directory` means the file is not inside `fixtures/` next to `src/`, or you are running from a directory other than `tutorials/planner` — relative paths resolve from *where you are*, not where the project is.

## Step 2: Create src/schedule.ts

1. **The Target** — create `tutorials/planner/src/schedule.ts`, the parsing, validation and summarising engine (~280 lines, the largest file in the project). After this step `npm run build` must succeed with zero errors.

2. **The Concept** — before pasting, here is the map of the file, top to bottom, so nothing surprises you. (1) Two membership lists, `AEROBIC` (walking, jogging, hiit, kickboxing) and `RECOVERY` (yoga, mobility) — the rules count these categories repeatedly, so naming them once keeps every rule readable and any future tweak a one-line change. (2) Three **type guards** (`isDay`, `isDiscipline`, `isIntensity`) — little functions ending in `value is Day` that TypeScript trusts: if one returns `true`, the compiler narrows the value's type inside the `if`, letting us check plain JSON strings against the `as const` arrays from Part 1 in a type-safe way. (3) `parseWeekPlan`, the strict boundary guard: throws a `ValidationError` with a precise field path (`sessions[2].minutes`) on the first structural problem and normalizes titles and minutes on the way in. (4) `isNextDay`, the `% 7` wrap helper you already understand. (5) `validateWeekPlan`, the rulebook: one comment-marked block per book rule, each pushing `Issue` objects into one array, a final sort errors-first — with sessions grouped by day into a `Map<Day, Session[]>` (a Map is JavaScript's proper key→value dictionary) so several rules can ask "what happens on Tuesday?" without re-filtering the array each time. (6) `summarizeWeek`, no judgement at all, just the weekly arithmetic the book tracks (`WeekSummary` from Part 1). One design sentence to hold onto: **the rules are data, not prose** — every rule is "compute a fact about the week, compare it to the book's threshold, push an `Issue` if it crosses," and that uniform shape is what makes the reference table and the Part 5 tests so mechanical.

3. **The Implementation** — create the file `tutorials/planner/src/schedule.ts` with exactly this content:

```ts
// Schedule parsing, validation and summarising.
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
} from "./types.js";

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
```

   Three spots deserve a second read before compiling. The strength-adjacency check uses **two nested loops over the same list** because adjacency is a *pairwise* fact: the loops visit every ordered pair, `day !== other` skips comparing a day with itself, and `isNextDay`'s asymmetry means only the true "followed by" direction fires — one finding per offending pair, each pointing at the later day. A "rest day" is defined as **a day with no non-rest session** (`!(byDay.get(day) ?? []).some((s) => s.discipline !== "rest")` reads as: no session whose discipline is anything other than rest), because a day holding a walk is an active day, not a rest day. And the **early `return`** inside the empty-plan check exists because zero sessions would make every other rule vacuous (zero strength days, zero hard minutes, every day "rest") — reporting the one root cause and stopping is kinder than a wall of seven follow-on complaints, the same fail-fast philosophy as the parser.

4. **The Verification** — compile the project from `tutorials/planner`:

```bash
npm run build
```

   Expected output — the npm banner, then silence, then exit code 0 (silence is success; `tsc`, the TypeScript compiler, only speaks up when something is wrong):

```text
> @stronger-after-40/planner@1.0.0 build
> tsc -p tsconfig.json
```

   To double-check the exit code:

```bash
npm run build; echo "exit=$?"
```

   Expected output ends with:

```text
exit=0
```

   Troubleshooting tips: `error TS2835: Relative import paths need explicit file extensions` — you wrote `from "./types"` instead of `from "./types.js"`; in this project's NodeNext setup the compiled output keeps the `.js` extension, so source imports must be written with it even though the file on disk is `.ts` (explained fully in Part 1). `Cannot find module './types.js'` — wrong build directory or a missing `src/types.ts`; both files sit side by side in `src/`. `error TS2305: … has no exported member 'WeekSummary'` — your Part 1 `types.ts` is out of date; this file imports `Day`, `Discipline`, `Issue`, `Session`, `WeekPlan`, `WeekSummary`, `DAYS`, `DISCIPLINES` and `ValidationError` from it.

## Step 3: A Scratch Import Check

1. **The Target** — proof that the engine actually *runs*: a temporary script that imports the compiled `parseWeekPlan` and `validateWeekPlan`, feeds it `fixtures/beginner-week.json`, and prints the parsed plan and findings as JSON. The file is scratch — deleted at the end of the step.

2. **The Concept** — a TypeScript file that *compiles* has passed type-checking but has not necessarily *run*: the compiler proves shapes, not behavior. Our usual shortcut for "run it" would be the CLI, but the CLI is Part 4's subject and does not exist yet — and importing a library function directly is the more precise probe anyway: it exercises exactly the function under test, with no interface in between. This is also your first taste of how Part 5's tests will call the module, just less formal. Two practical details make the script work: we import from `./dist/src/schedule.js`, the **compiled JavaScript**, because Node executes `.js`, not `.ts` (Part 1's `src → dist` layout); and the `.mjs` extension tells Node "treat this file as an ES module", so `import` works with zero configuration. The scratch script lives in the project root, so a plain relative path reaches the fixture — a luxury the real test file in Part 5 will not have, as you will see there.

3. **The Implementation** — create the file `tutorials/planner/scratch-parse.mjs` (project root, next to `package.json`) with exactly this content:

```js
// scratch-parse.mjs — temporary Part 3 check: parse + validate the beginner fixture.
// Delete this file after running it; the CLI takes over in Part 4.
import { readFile } from "node:fs/promises";
import { parseWeekPlan, validateWeekPlan } from "./dist/src/schedule.js";

const text = await readFile("./fixtures/beginner-week.json", "utf8");
const plan = parseWeekPlan(JSON.parse(text));

console.log(JSON.stringify(plan, null, 2));
console.log("issues:", JSON.stringify(validateWeekPlan(plan)));
```

4. **The Verification** — from `tutorials/planner` run:

```bash
node scratch-parse.mjs
```

   Expected output — the parsed plan pretty-printed, then the findings array (this is your parser's output, byte for byte):

```text
{
  "name": "Beginner Week — Form First",
  "sessions": [
    {
      "day": "Mon",
      "title": "30-Min Full-Body Strength (Track A) + 10-Min Walk",
      "discipline": "strength",
      "minutes": 40,
      "intensity": "easy"
    },
    {
      "day": "Tue",
      "title": "15-Min Morning Mobility + 20-Min Brisk Walk",
      "discipline": "mobility",
      "minutes": 35,
      "intensity": "easy"
    },
    {
      "day": "Wed",
      "title": "Active Recovery — Evening De-Stress Stretch + easy stroll",
      "discipline": "yoga",
      "minutes": 25,
      "intensity": "easy"
    },
    {
      "day": "Thu",
      "title": "30-Min Full-Body Strength (Track A) + Balance drill",
      "discipline": "strength",
      "minutes": 32,
      "intensity": "easy"
    },
    {
      "day": "Fri",
      "title": "20-Min Low-Impact Cardio Circuit",
      "discipline": "walking",
      "minutes": 20,
      "intensity": "easy"
    },
    {
      "day": "Sat",
      "title": "Outdoor walk / family activity",
      "discipline": "walking",
      "minutes": 40,
      "intensity": "easy"
    },
    {
      "day": "Sun",
      "title": "Full rest & reset",
      "discipline": "rest",
      "minutes": 10,
      "intensity": "easy"
    }
  ]
}
issues: [{"severity":"info","code":"I_AEROBIC_BUILDUP","message":"60 aerobic minutes this week. Fine for a starting block — build toward ~150 moderate minutes over 4–6 weeks."}]
```

   Read it honestly, line by line: the plan printed as a real typed `WeekPlan` — `day`, `title`, `discipline`, `minutes`, `intensity` on every session, exactly the shape Part 1 promised (the fixture was already clean, but had a title arrived as `"  Walk  "` it would now read `"Walk"`). The `issues:` line proves the validator ran and found exactly one finding — severity `"info"`, code `I_AEROBIC_BUILDUP`: the beginner week walks 20 + 40 = 60 aerobic minutes, below the ~150 target, so the validator files a gentle progress note and nothing else. One finding, no errors: precisely what a good beginner week should produce. Now delete the scratch file so it cannot rot into forgotten clutter:

```bash
rm scratch-parse.mjs
```

   Troubleshooting tips: `ERR_MODULE_NOT_FOUND … dist/src/schedule.js` — you have not compiled yet; run `npm run build` in `tutorials/planner`, confirm `dist/src/schedule.js` exists with `ls dist/src/`, retry. `ENOENT … './fixtures/beginner-week.json'` — the scratch script resolves paths relative to *where you run node from*, so `cd` into `tutorials/planner` first. The JSON prints but `issues:` is missing — the second `console.log` line was lost in copy-paste; both lines must be present, since the second line is the validator's verdict.

## What Each Fixture Will Report

Let's close the loop on behavior. The table below is the honest, computed verdict for each fixture — run the validator on all three files yourself (a one-line variant of Step 3's scratch script) and check your setup against reality. The friendly rendering (icons, severity labels, exit codes) is Part 4's job; today, code lists are the truth.

| Fixture | Findings | Codes (in the order the validator returns them) |
| ------- | -------- | ----------------------------------------------- |
| `beginner-week.json` | 1 | `I_AEROBIC_BUILDUP` (info) — 60 aerobic minutes, below the ~150 weekly target |
| `intermediate-week.json` | 1 | `I_AEROBIC_BUILDUP` (info) — 55 aerobic minutes (35 walking + 20 hiit), still in buildup territory |
| `overloaded-week.json` | 7 | `E_STRENGTH_CONSECUTIVE` (Mon→Tue), `E_STRENGTH_CONSECUTIVE` (Tue→Wed), `E_HIIT_CONSECUTIVE` (Thu→Fri), `W_TWO_RESTS_IN_A_ROW` (Sat+Sun), `W_TOO_MUCH_HARD` (96%), `W_NO_MOBILITY`, `I_AEROBIC_BUILDUP` (60 hiit minutes) |

It is worth tracing *why* the intermediate week — which looks busy — produces only a gentle info, because every check has a reason to stay silent: strength Mon/Thu/Sat is three days, allowed (2–3), and no pair is adjacent (Mon's next calendar day is Tue, Thu's is Fri, Sat's is Sun), so no `E_STRENGTH_CONSECUTIVE`; a single HIIT session cannot be back-to-back with anything; no two consecutive pure-rest days exist because every day carries at least one non-rest session (Sunday's yoga counts as activity); 8% hard minutes is far under the 25% tripwire; mobility and yoga are both present, and aerobic minutes are nonzero, so neither warning about them fires. The only honest observation left is that 55 aerobic minutes is below the ~150 guideline — hence the single `I_AEROBIC_BUILDUP` info, whose message even frames it kindly as a "starting block."

The overloaded week trips **seven** findings, three errors and four advisories: Mon/Tue/Wed strength gives two adjacent pairs (Mon→Tue and Tue→Wed — note Wed→Thu is strength→HIIT, a different rule's jurisdiction), Thu/Fri HIIT gives one adjacent HIIT pair, Sat/Sun are two consecutive full rest days, 240 of 250 minutes are hard (96% > 25%), there is no yoga or mobility anywhere, and the 60 minutes of HIIT are aerobic-but-below-target — sorted errors-first when returned. When Part 4's CLI prints this report, three `✗` lines will lead it.

## Troubleshooting Digest

These three mistakes account for nearly all Part 3 support questions.

**"Why is my finding a warning when I expected an error (or vice versa)?"** Severity is chosen by *the book*, rule by rule — not by how bad the situation *feels*. Two rest days in a row feels harmless but is a warning (you will not get hurt this week; you will quietly quit by week six). Back-to-back strength feels mild but is an error (tendon injury risk is real at 40+). Cross-check your expectation against the validation codes table below: prefix and severity always agree (`E_` errors, `W_` warnings, `I_` infos), and if an `Issue` disagrees with its own prefix, the prefix is the truth and the severity assignment is the bug.

**Day-code typos: `"Monday"` instead of `"Mon"`.** The format uses three-letter codes because that is what the fixtures, the website and the book's tables all use. Feed the parser `"Monday"` and it stops immediately with this exact message:

```text
sessions[0].day must be one of Mon, Tue, Wed, Thu, Fri, Sat, Sun, received: "Monday"
```

The message names the exact session (`sessions[0]`), the exact field (`day`), the exact legal values, and echoes your input back, so the fix is mechanical. Related traps: capitalization matters (`"mon"` fails the same way) and whitespace matters (`" Mon"` fails). If you build a week by hand, copy a day code from a working fixture rather than typing one.

**Minutes as strings: `"45"` instead of `45`.** JSON distinguishes numbers from strings, and quotes make it a string. The parser's `typeof s.minutes !== "number"` check catches it and echoes the value back safely:

```text
sessions[0].minutes must be a positive number, received: "45"
```

Notice the quotes inside the message — that is `JSON.stringify` showing you the value was text, not a number. Why not silently convert `"45"` to 45? Because auto-coercion trains your format to be sloppy and hides the one bug you actually want to see: some editor, script or human wrote this file with quotes everywhere, and the *next* field will be worse. Loud and early beats quiet and late — the boundary-guard philosophy of the whole part.

## Deep Dive & Reference

### Trade-off analysis: the decisions inside this part

**Fail-fast parsing vs collect-everything parsing.** `parseWeekPlan` stops at the first structural error; a fancier version would gather every field error and report them all at once. We chose fail-fast because structural errors are *authoring* mistakes — you fix them in seconds with the editor open, and the first error almost always explains the rest. Validation is the opposite: its findings are *judgment* calls about a real plan, and a user deserves the complete list in one pass, so `validateWeekPlan` collects and sorts. Same program, opposite strategies, because the reader and their patience differ.

**Returning `Issue[]` vs throwing exceptions for rule violations.** Some validators throw for every problem. We return a sorted array for three concrete reasons: the caller can count errors cheaply for exit codes (Part 4), render the list progressively in a UI (the website's Planner page), and add findings programmatically in tests (Part 5) — none of which are ergonomic with exceptions, which are designed for exceptional stops, not reports.

**The `Map<Day, Session[]>` grouping.** Building the day index is O(n) of extra work up front so per-day questions become O(1) lookups; the naive alternative — filtering the session array inside every rule — re-does the same scans per rule. With seven-day weeks either design is instant, but the pattern ("index once, query many") scales unchanged to the website's month-long views.

**One strict 600-minute cap.** The cap is arbitrary (ten hours!) and someone, someday, will legitimately want a 615-minute hiking day. We keep the guard rail because the cost of a false rejection is an easy `minutes` correction, while the cost of accepting `45000` minutes — a units mix-up — is a weekly summary claiming 750 hours of training, which quietly destroys trust in every number the tool prints. Guard rails should err toward the error that gets noticed.

### Reference: every validation code in `src/schedule.ts`

| Code | Severity | Fires when… | Book source |
| ---- | -------- | ----------- | ----------- |
| `E_EMPTY_PLAN` | error | `sessions` is an empty array | Ch 2 — even the 10-minute routine counts |
| `E_MISSING_STRENGTH` | error | Zero strength sessions in the week | Ch 2 — strength is the non-negotiable pillar (2–3 days) |
| `W_STRENGTH_OVERLOAD` | warning | More than 3 strength days | Ch 2 — tendons remodel slower than muscles |
| `E_STRENGTH_CONSECUTIVE` | error | Strength on adjacent days (one finding per offending pair, tagged with the later day) | Ch 2 — "space them", e.g. Mon/Thu/Sat |
| `E_HIIT_CONSECUTIVE` | error | HIIT on adjacent days (per pair) | Ch 4 — CNS resets need a day between intervals |
| `W_TWO_RESTS_IN_A_ROW` | warning | Two consecutive days contain no non-rest session | Ch 2 Pro Tip — swap one rest day for mobility |
| `W_TOO_MUCH_HARD` | warning | More than 25% of total minutes are `"hard"` | Ch 4 — the 80/20 intensity rule |
| `W_NO_AEROBIC` | warning | Zero aerobic minutes (walking/jogging/hiit/kickboxing) | Ch 2 — daily walks are the cheapest recovery tool |
| `I_AEROBIC_BUILDUP` | info | Between 1 and 119 aerobic minutes | Ch 2 — build toward ~150 moderate minutes over 4–6 weeks |
| `W_NO_MOBILITY` | warning | No yoga or mobility session | Ch 2 — 5–15 minutes of daily mobility |
| `I_DOUBLE_BOOKED` | info | Any single day carries 3 or more sessions | Ch 4 — combo days are legal; three-plus is a lot |

### Reference: every structural error `parseWeekPlan` can throw

| `field` path | Thrown when… |
| ------------ | ------------ |
| `plan` | The whole input is not an object (a list, a string, `null`…) |
| `plan.name` | Missing, not a string, or empty after trimming |
| `plan.sessions` | Missing or not an array |
| `sessions[i]` | Element `i` is not an object |
| `sessions[i].day` | Not one of `Mon Tue Wed Thu Fri Sat Sun` |
| `sessions[i].title` | Missing, not a string, or empty after trimming |
| `sessions[i].discipline` | Not one of the nine `DISCIPLINES` |
| `sessions[i].minutes` | Not a finite number, or ≤ 0, or greater than 600 |
| `sessions[i].intensity` | Not exactly `"easy"` or `"hard"` |

## Where we go next

The engine now exists — parsing, policy validation, weekly arithmetic, all pure functions with no interface attached, and that was deliberate. In [Part 4: The CLI, Logging & Exit Codes](./part-04-cli-and-logging.md) we attach the interface: a dependency-free command-line tool that prints these findings with `✗ ! ·` icons, keeps its log noise on stderr so the output stays pipe-friendly, and speaks to every shell script through a four-code exit contract. If you want to revise the protein module this engine sits beside, that is [Part 2: The Protein Calculator](./part-02-protein-calculator.md); the series overview lives in [Part 0: Introduction](./part-00-introduction.md).

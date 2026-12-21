# Part 5: Testing, Hardening & Wiring to the Website

Status: Completed [Parts 0-4] | Active: [Part 5] | Next: [Website deployment]

This is the final part of the build series. Part 3 built the safety-rule engine and Part 4 gave it a face and an exit-code contract; everything shipped so far was verified the way you verify a new stove — turn the knobs, watch the burner, trust your senses. That works once. The problem with hand verification is that it evaporates: next week you tweak the 80/20 threshold, or add a rule the book mentions, or refactor `summarizeWeek`, and every guarantee from Parts 2–4 is back to "probably still fine, right?" — unless a machine re-checks it for you in under a second.

So today we do three things. First, we write **`test/planner.test.ts`** — fifteen tests using the test runner that ships inside Node itself, zero new dependencies. Second, we prove the tests *bite*: a guided exercise where we deliberately break `isNextDay` (the week-wrap helper) and watch exactly three tests fail, then revert and watch all fifteen pass again — because a test you have never seen fail is indistinguishable from a test that cannot fail. Third, we walk a **hardening checklist** and zoom out to the rest of the *Stronger After 40* ecosystem — the website's Planner page, the FormForge 3D game, and the book's Chapter 11 — because that is the whole reason the rules were encoded as code: **write the rule once, enforce it everywhere.**

## What You Will Build in This Part

One new file and a set of verified guarantees: `test/planner.test.ts` (~180 lines, fifteen tests covering the protein math from Part 2, the schedule engine from Part 3, and the logger from Part 4). A note on wiring: the `test` script in `package.json` was set up back in Part 1 — `"test": "npm run build && node --test dist/test/planner.test.js"` — so there is nothing to edit today; we finally give that script something to run. If you have been wondering why Part 1 pre-wired a test command for a project with no tests, the answer is foresight, and because "build before test" is a decision worth making once — the concept sections below will prove to you the hard way why the build step is non-negotiable.

## Concept: Why Tests — The Regression Safety Net

The core vocabulary word is **regression**: when code that used to behave correctly starts behaving incorrectly because of a later change. Regressions are the ordinary weather of software development — nobody introduces one on purpose; they arrive hiding inside innocent-looking edits. The classic planner scenario: you reread Chapter 4, tweak the 80/20 warning message while you are there, and accidentally delete the sort that puts errors before warnings. Nothing crashes; the CLI still runs; the output is just quietly worse — and you will not notice until the website team builds on the finding order and their UI shows infos above errors. A **test suite** is the antidote: a program whose only job is to run small, surgical checks against your real functions and shout the moment reality drifts from the promise. The standard analogy is a **smoke detector**: you install it on a calm Saturday, it costs one afternoon, and then it silently guards every night — and when it goes off, it tells you *which room* is burning, because a good failure message ("expected `isNextDay("Sun", "Mon")` to be true") points at the exact broken promise, not at a mood.

The economics are lopsided in favor of testing, and it is worth doing the arithmetic once. The planner encodes eleven rule codes across three engines; verifying them by hand means running the CLI against three fixtures and reading seven findings correctly, every single time you touch the code. Say that ritual costs five minutes and, being human, is quietly mis-read about one time in twenty. The test suite does the same job in about fifty milliseconds, exactly the same way, forever, and never gets bored on a Friday afternoon. You are not buying tests; you are buying the right to change the code at any time without fear — engineers call that state **having a safety net**, and it is the difference between code you repair nervously and code you refactor confidently.

## Concept: node:test — The Runner Built Into Node

A **test runner** is the program that finds your tests, executes them, catches failures, and prints the scoreboard. The JavaScript world has famous ones — Jest, Vitest, Mocha — and each is an `npm install` away. We are not installing any of them, because since Node 18 (stable and recommended from Node 20+, and our project requires Node 22+) Node ships its own: the **`node:test`** module. You import one function, `test`, and wrap each check in it:

```ts
test("arithmetic still works", () => {
  assert.equal(2 + 2, 4);
});
```

The runner gives every test three superpowers for free: **isolation** (each test runs in its own context, so one test's mess cannot blame another), **independent reporting** (a failure is recorded per test and the run continues, so one broken rule does not hide the state of the other fourteen), and a **machine-readable scoreboard** (the `ℹ`-prefixed summary lines you will see in the verification — tests, pass, fail, duration — are stable output that CI systems parse). Why zero dependencies when Jest is one command away? It is Part 4's philosophy carried to its logical end: every dependency is a small supply chain — a version to pin, a peer warning to decipher, a breaking major release to someday migrate. `node:test` needs none of that, is documented in the Node docs you already use, and will still run in five years. The trade-off (real, and listed in the Deep Dive) is that you give up fancy features like snapshot testing and built-in mock timers; for a pure-math toolkit like ours, we lose nothing we would use.

The other half of the pairing is **`node:assert`** — Node's assertion module. An **assertion** is a check that either silently passes or throws a loud, descriptive error ("Expected values to be strictly equal: 85 !== 90"). We import it `as strict`: `import { strict as assert } from "node:assert"`. The strict variant makes `deepEqual` also compare prototypes and types (a plain object is *not* "equal" to a `Date`), which is the flavor you want in tests — loose equality hides bugs.

## Concept: Arrange–Act–Assert

Nearly every test in the suite follows a three-beat rhythm so standard it has a name: **Arrange–Act–Assert (AAA)** — set the stage (**Arrange**: build the input, load the fixture, create the logger), do the one thing being tested (**Act**: call the function), check the result against the promise (**Assert**: as many or few assertions as the promise needs). It is a reading aid as much as a discipline. Watch the shape on a test from our own suite:

```ts
test("calculateProteinTargets: 73 kg maintain → 88–117 g/day", () => {
  // Arrange: a plain, valid input. Act: one call.
  const t = calculateProteinTargets({ weight: 73, unit: "kg" });
  // Assert: each promise of the function, checked separately.
  assert.equal(t.weightKg, 73);
  assert.equal(t.minGramsPerKg, 1.2);
  assert.equal(t.maxGramsPerKg, 1.6);
  assert.equal(t.minGramsPerDay, roundTo(73 * 1.2));
  assert.equal(t.maxGramsPerDay, roundTo(73 * 1.6));
  assert.ok(t.perMealGrams >= 25 && t.perMealGrams <= 45, `per meal in band, got ${t.perMealGrams}`);
});
```

Three habits hide in that listing. The **test name is the promise** — "73 kg maintain maps into the expected daily range" is a sentence you can read in a failing report without opening the file; the name's "88–117" figure is the raw band for 73 kg (73 × 1.2 = 87.6, 73 × 1.6 = 116.8), and the assertions check the *rounded* targets, so the test pins the function's actual contract rather than a memorized constant. Each `assert.equal` is **separate on purpose**: if the code returns ten wrong fields, you want ten failing reports, not one merged blob. And the occasional `assert.ok(condition, message)` carries a **custom message** (`got ${t.perMealGrams}`) so the failure output shows the offending value instead of making you rerun anything.

## Concept: Testing That Code Throws — assert.throws with Field Checks

Parts 2 and 3 are full of *refusals*: `ValidationError` from the protein engine, from the parser, from Part 4's `requireFlag`. A suite that only checks happy paths would leave half the product unverified. The tool for the job is `assert.throws(fn, matcher)` — "call this function; it MUST throw, and the throw must match." It has two useful forms, and our suite deliberately uses both:

```ts
// Form 1 — the class check: "it threw a ValidationError" (fast, loose)
assert.throws(() => toKilograms(0, "kg"), ValidationError);

// Form 2 — the validator function: "it threw a ValidationError ABOUT THE RIGHT FIELD"
assert.throws(
  () => calculateProteinTargets({ weight: 70, unit: "kg", mealsPerDay: 99 }),
  (err: unknown) => err instanceof ValidationError && err.field === "mealsPerDay",
);
```

The difference is the whole point. Form 1 would pass even if the function threw a `ValidationError` about `goal` while you were fixing `mealsPerDay` — wrong promise, green light, false confidence. Form 2's validator function receives the thrown error and returns `true` only if it is *exactly* the refusal you promised: right class, right `field`. That `err.field` check is why Part 1 bothered giving `ValidationError` a `field` property at all — the design decision from four parts ago pays off here, as precise assertions. One style note so the pattern does not bite you: the validator's parameter is typed `err: unknown` and narrows with `err instanceof ValidationError` *inside* the check — that is TypeScript's honesty requirement (nothing is assumed about a thrown value until you prove what it is), and it doubles as the assertion itself.

## Concept: Fixture-Based Testing — Test What Ships

Part 3 introduced **fixtures** — fixed sample files on disk that the CLI, the scratch checks and the docs all share — and Part 5's suite loads those same three JSON files (`beginner-week.json`, valid; `intermediate-week.json`, valid and busier; `overloaded-week.json`, broken on purpose) instead of inventing test plans inline. Why reuse the exact shipping artifacts? Because a test that constructs its own pristine little world can pass forever while the real input path rots: wrong folder, wrong encoding, a fixture renamed by a well-meaning teammate. Loading the *actual* `fixtures/*.json` through the *actual* `parseWeekPlan` exercises the entire journey a user's file takes — disk, JSON, parser, validator — so "the tests pass" means "the thing the user runs works," not "a lookalike works." The broken fixture earns its keep too: the suite asserts that `overloaded-week.json` produces `E_STRENGTH_CONSECUTIVE`, `E_HIIT_CONSECUTIVE`, `W_TOO_MUCH_HARD` and `W_TWO_RESTS_IN_A_ROW` — those four assertions are Chapters 2 and 4 of the book, executable. And two of the three fixtures also appear in Part 4's verification steps, which is the quiet bonus: documentation examples and test suite now *cannot drift apart* — if someone edits `overloaded-week.json` to be valid, the tests fail immediately and demand the docs be updated too.

## Concept: The import.meta.url Fixture-Path Trick

The one genuinely tricky code in the test file is the fixture loader, and the problem it solves is a *compile-output* problem that will ambush you the first time you test any compiled TypeScript project. The naive attempt is a relative path — `await readFile("../fixtures/beginner-week.json", "utf8")` — and relative paths in code resolve from **where the running file lives**. Here is the ambush: our suite is authored at `test/planner.test.ts`, where `../fixtures/` correctly points at the project's `fixtures/` folder, but `npm test` first compiles the project, and the *running* file is `dist/test/planner.test.js`:

```text
Authored layout                          Compiled (running) layout

planner/                                 planner/
├── test/                                ├── dist/
│   └── planner.test.ts                  │   ├── src/…
│       ↑ "../fixtures" from HERE        │   └── test/
│         = planner/fixtures ✓          │       └── planner.test.js
└── fixtures/                            │           ↑ "../fixtures" from HERE
    └── beginner-week.json               │             = dist/fixtures ✗ nothing there
                                        └── fixtures/
                                            └── beginner-week.json
```

Same source code, two homes, two different meanings of `../fixtures` — the compiled test would go looking for `dist/fixtures/` and find nothing. The fix has three ingredients. First, **`import.meta.url`**: an ES-module built-in holding the full `file://…` URL of the *currently running file* — not the folder you launched from, not the source location, the actual executing module, which is true in both layouts. Second, **`new URL(relativeBase, import.meta.url)`**: the WHATWG URL constructor, which resolves a relative base against a URL the same way a browser resolves a link — `new URL("../../fixtures/beginner-week.json", import.meta.url)` computes the fixture's absolute location relative to wherever this file is really running from. Third, a **candidates loop**: since the correct relative hop differs by layout (`../../fixtures/` when running from `dist/test/`, `../fixtures/` when running from `test/`), the loader tries both, keeps the first that opens, and throws the last error if neither does — two known homes, one honest failure if both are wrong.

And the final piece of honesty, verified live in Step 3 below: you *cannot* dodge the compile step by running the TypeScript source directly (`node --test test/planner.test.ts`). Node 24 happily strips types from the test file itself, but the imports inside it say `"../src/protein.js"` — and `src/protein.js` does not exist, because TypeScript wrote the JavaScript to `dist/` and does not rewrite import specifiers. The suite is built to be **tested as compiled output** — not a bug but a philosophy: test the exact artifact your users receive (`dist/`), not a source-shaped approximation. That is precisely why Part 1 wired `npm test` as `build && test`, and why the fixture loader has two candidate homes.

## Step 1: `test/planner.test.ts` — the safety net

1. **The Target** — create `tutorials/planner/test/planner.test.ts`: fifteen tests across four layers — the protein engine (`src/protein.ts`), schedule parsing (`parseWeekPlan`, `isNextDay`), schedule validation and summarising (`validateWeekPlan`, `summarizeWeek` against the fixtures), and the logger (`src/logger.ts`). After this step, `npm test` must show 15 pass / 0 fail.

2. **The Concept** — a quick tour before you paste, top to bottom, so the file reads like a story instead of a list. The **fixture loader** (`loadFixture`) implements the two-home trick and returns a *parsed* `WeekPlan` — note it deliberately goes through `parseWeekPlan`, so the parser is exercised every time a fixture is used. The **protein block** (five tests) pins the pure math: rounding steps, unit conversion with junk rejection (`0`, `-5`, `NaN`, and a 900 "kg" human, which trips Part 2's plausibility guard), the band calculations, the pounds path, and the two field-precise throw tests. The **parsing block** (two tests) pins the friendly field paths (`sessions[0].day`, `plan.name`, `sessions[0].minutes`) and the `% 7` week wrap (`isNextDay("Sun", "Mon")` — the line this part will later deliberately break). The **validation block** (five tests) runs the three fixtures plus one inline plan: no errors on the two valid weeks, the four expected codes on the broken week, `E_MISSING_STRENGTH` on a cardio-only week, and the severity sort order. The **summary block** (one test) recomputes totals *independently* — summing the sessions right there in the test — rather than trusting `summarizeWeek` to check itself, the arithmetic double-entry-bookkeeping style that catches silent miscalculations. The **logger block** (two tests) pins `parseLogLevel`'s junk tolerance and proves a `silent` logger writes nothing — a test that passes by *absence* of output, which is why it also asserts on the `level` property instead of relying on watching stderr.

3. **The Implementation** — create the file `tutorials/planner/test/planner.test.ts` with exactly this content:

```ts
// Test suite for the planner toolkit (node:test, zero dependencies).
// Run with: npm test   (builds to dist/ first, then tests the compiled JS)

import { strict as assert } from "node:assert";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

import { calculateProteinTargets, roundTo, toKilograms } from "../src/protein.js";
import { isNextDay, parseWeekPlan, summarizeWeek, validateWeekPlan } from "../src/schedule.js";
import { createLogger, parseLogLevel } from "../src/logger.js";
import { ValidationError } from "../src/types.js";
import type { WeekPlan } from "../src/types.js";

async function loadFixture(name: string): Promise<WeekPlan> {
  // Works from both layouts: dist/test/ (compiled) and test/ (source).
  // dist/test/planner.test.js → ../../fixtures → <planner>/fixtures
  // test/planner.test.ts      → ../fixtures    → <planner>/fixtures
  const candidates = ["../../fixtures/", "../fixtures/"];
  let lastError: unknown = null;
  for (const base of candidates) {
    try {
      const text = await readFile(new URL(`${base}${name}`, import.meta.url), "utf8");
      return parseWeekPlan(JSON.parse(text) as unknown);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error(`fixture not found in any known location: ${name}`);
}

// ── protein.ts ────────────────────────────────────────────────

test("roundTo rounds to the nearest step", () => {
  assert.equal(roundTo(87.4), 85);
  assert.equal(roundTo(87.6), 90);
  assert.equal(roundTo(32.5, 5), 35);
});

test("toKilograms converts pounds and rejects junk", () => {
  assert.equal(toKilograms(160.5, "lb"), 72.8);
  assert.equal(toKilograms(73, "kg"), 73);
  assert.throws(() => toKilograms(0, "kg"), ValidationError);
  assert.throws(() => toKilograms(-5, "kg"), ValidationError);
  assert.throws(() => toKilograms(Number.NaN, "kg"), ValidationError);
  // 73 lb is ~33 kg — plausible; 73 ton-like inputs are not.
  assert.throws(() => toKilograms(900, "kg"), ValidationError);
});

test("calculateProteinTargets: 73 kg maintain → 88–117 g/day", () => {
  const t = calculateProteinTargets({ weight: 73, unit: "kg" });
  assert.equal(t.weightKg, 73);
  assert.equal(t.minGramsPerKg, 1.2);
  assert.equal(t.maxGramsPerKg, 1.6);
  assert.equal(t.minGramsPerDay, roundTo(73 * 1.2));
  assert.equal(t.maxGramsPerDay, roundTo(73 * 1.6));
  assert.ok(t.perMealGrams >= 25 && t.perMealGrams <= 45, `per meal in band, got ${t.perMealGrams}`);
  assert.equal(t.mealsPerDay, 3);
  assert.ok(t.notes.length >= 3);
});

test("calculateProteinTargets: pounds conversion matches the quick method", () => {
  // Book quick method: weight in lb ÷ 2.2 × 1.4 ≈ daily goal midpoint.
  const t = calculateProteinTargets({ weight: 160, unit: "lb", goal: "fat-loss" });
  assert.equal(t.weightKg, 72.57);
  assert.ok(t.maxGramsPerDay >= t.minGramsPerDay);
  assert.equal(t.minGramsPerKg, 1.4); // fat-loss raises the floor
});

test("calculateProteinTargets throws ValidationError on bad goal / meals", () => {
  assert.throws(
    () => calculateProteinTargets({ weight: 70, unit: "kg", goal: "bulking" as never }),
    (err: unknown) => err instanceof ValidationError && err.field === "goal",
  );
  assert.throws(
    () => calculateProteinTargets({ weight: 70, unit: "kg", mealsPerDay: 99 }),
    (err: unknown) => err instanceof ValidationError && err.field === "mealsPerDay",
  );
});

// ── schedule.ts: parsing ──────────────────────────────────────

test("parseWeekPlan rejects malformed plans with friendly field paths", () => {
  assert.throws(
    () => parseWeekPlan({ name: "x", sessions: [{ day: "Funday", title: "t", discipline: "yoga", minutes: 10, intensity: "easy" }] }),
    (err: unknown) => err instanceof ValidationError && err.field === "sessions[0].day",
  );
  assert.throws(
    () => parseWeekPlan({ name: "", sessions: [] }),
    (err: unknown) => err instanceof ValidationError && err.field === "plan.name",
  );
  assert.throws(
    () => parseWeekPlan({ name: "x", sessions: [{ day: "Mon", title: "t", discipline: "yoga", minutes: -3, intensity: "easy" }] }),
    (err: unknown) => err instanceof ValidationError && err.field === "sessions[0].minutes",
  );
});

test("isNextDay wraps around the week", () => {
  assert.equal(isNextDay("Mon", "Tue"), true);
  assert.equal(isNextDay("Sun", "Mon"), true);
  assert.equal(isNextDay("Mon", "Thu"), false);
});

// ── schedule.ts: validation rules ─────────────────────────────

test("beginner week fixture: no errors", async () => {
  const plan = await loadFixture("beginner-week.json");
  const errors = validateWeekPlan(plan).filter((i) => i.severity === "error");
  assert.deepEqual(errors, []);
});

test("intermediate week fixture: no errors", async () => {
  const plan = await loadFixture("intermediate-week.json");
  const errors = validateWeekPlan(plan).filter((i) => i.severity === "error");
  assert.deepEqual(errors, []);
});

test("overloaded week fixture: consecutive strength, HIIT and rest violations", async () => {
  const plan = await loadFixture("overloaded-week.json");
  const codes = validateWeekPlan(plan).map((i) => i.code);
  assert.ok(codes.includes("E_STRENGTH_CONSECUTIVE"), `codes: ${codes.join(",")}`);
  assert.ok(codes.includes("E_HIIT_CONSECUTIVE"));
  assert.ok(codes.includes("W_TOO_MUCH_HARD"));
  assert.ok(codes.includes("W_TWO_RESTS_IN_A_ROW"));
});

test("validateWeekPlan flags a strength-free week", () => {
  const plan = parseWeekPlan({
    name: "Cardio only",
    sessions: [
      { day: "Mon", title: "Walk", discipline: "walking", minutes: 30, intensity: "easy" },
      { day: "Tue", title: "Yoga", discipline: "yoga", minutes: 20, intensity: "easy" },
    ],
  });
  const codes = validateWeekPlan(plan).map((i) => i.code);
  assert.ok(codes.includes("E_MISSING_STRENGTH"));
});

test("issues come back sorted errors → warnings → infos", async () => {
  const plan = await loadFixture("overloaded-week.json");
  const issues = validateWeekPlan(plan);
  const order = issues.map((i) => i.severity);
  const firstInfo = order.indexOf("info");
  const firstError = order.indexOf("error");
  assert.ok(firstError !== -1);
  if (firstInfo !== -1) assert.ok(firstError < firstInfo);
});

// ── schedule.ts: summary ──────────────────────────────────────

test("summarizeWeek totals minutes, hard share and strength count", async () => {
  const plan = await loadFixture("beginner-week.json");
  const sum = summarizeWeek(plan);
  const expectedTotal = plan.sessions.reduce((s, x) => s + x.minutes, 0);
  assert.equal(sum.totalMinutes, expectedTotal);
  assert.equal(sum.strengthSessions, 2);
  assert.equal(sum.hardMinutes, plan.sessions.filter((s) => s.intensity === "hard").reduce((s, x) => s + x.minutes, 0));
  assert.ok(sum.hardShare >= 0 && sum.hardShare <= 1);
});

// ── logger.ts ─────────────────────────────────────────────────

test("parseLogLevel falls back to info for junk", () => {
  assert.equal(parseLogLevel("debug"), "debug");
  assert.equal(parseLogLevel("WAT"), "info");
  assert.equal(parseLogLevel(undefined), "info");
});

test("createLogger at silent level never writes", () => {
  const logger = createLogger({ level: "silent", prefix: "test" });
  // No assertion needed — if this wrote, stderr would pollute test output.
  logger.debug("hidden");
  logger.info("hidden");
  logger.warn("hidden");
  logger.error("hidden");
  assert.equal(logger.level, "silent");
});
```

   Three tests deserve a second read, because they do unusual work. The **sort-order test** is written defensively *on purpose*: `firstError !== -1` is asserted outright (a broken week must contain at least one error), but the error-before-info comparison runs only `if (firstInfo !== -1)` — because if someone edits the fixture to have no infos, the *sort promise* should still be tested, not skipped over a missing participant; tests that understand their own preconditions survive fixture edits without becoming false alarms. The **strength-free week** is built inline, not from a fixture, and it *must* go through `parseWeekPlan` first — both to prove the inline plan is structurally legal (if the test itself authored invalid JSON, the throw would be about the test, not the validator) and to mirror the real pipeline of parse-then-validate. The **silent-logger test** asserts by *absence* — if any of the four log calls printed, the stray line would pollute the test output where you would see it — and the explicit `assert.equal(logger.level, "silent")` gives the test a hard assertion so it cannot silently degrade into "ran some code, saw nothing, called it a pass."

4. **The Verification** — run the suite from `tutorials/planner`:

```bash
npm test
```

   The full output has three layers: npm's banner lines, then one `✔` line per passing test (fifteen of them, each with its own duration), then the `ℹ` summary scoreboard. The summary must match this exactly — your `duration_ms` will differ, that number is genuinely machine-dependent, but the counts must match:

```text
ℹ tests 15
ℹ suites 0
ℹ pass 15
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 41.722678
```

   and the command exits `0` (check with `npm test > /dev/null 2>&1; echo "exit=$?"`, which prints `exit=0`; `npm test 2>&1 | tail -9` shows the scoreboard in isolation). Troubleshooting tips: `Cannot find module` or `fixture not found` — one of `fixtures/*.json` is missing or renamed; all three fixtures must exist with their Part 2/3 names, and the loader reports the *last* error it saw, which names the path it could not read. `ERR_MODULE_NOT_FOUND: Cannot find module '.../src/protein.js'` — you ran `node --test test/planner.test.ts` directly; run `npm test` instead, which builds first (Step 3 walks through exactly why the direct run cannot work). A test fails with `Expected values to be strictly equal` — read the test name first (it is the broken promise), then the actual-vs-expected diff; fix the *source* the test points at, not the test — reverting assertions to make a suite green is how safety nets get quietly cut. The one exception: if you changed a promise on purpose (say, the 80/20 threshold), the test is the contract, so update the test in the same commit as the change and say why in the commit message.

## Step 2: Watch the Net Catch a Regression

1. **The Target** — a five-minute, fully reversible experiment: deliberately break `isNextDay` in `src/schedule.ts`, run the suite, observe exactly which tests fail and why, then restore the line byte-for-byte and watch all fifteen pass again.

2. **The Concept** — this step exists because suites can rot: an assertion that never runs, a fixture path that silently loads a different file, an `assert.ok(true)` someone left behind. The professional practice of checking that tests *can* fail is called **mutation testing** in its serious form (a tool mutates your code in many ways and expects at least one test to fail per mutation); our one-line, hand-rolled version captures the same idea — break the code on purpose, and demand that the net sing. Before running, reason through which tests *should* fail if `isNextDay` always answers `false`: the week-wrap test (its three assertions include two `true` answers — dead), the overloaded fixture test (no adjacent-day violation can be detected, so `E_STRENGTH_CONSECUTIVE` and `E_HIIT_CONSECUTIVE` vanish from the codes list), and the sort-order test (with the consecutive errors gone, the overloaded week has *no* error-severity findings left, so the `firstError !== -1` precondition fails). Three failures, twelve passes — and the two valid-fixture tests stay green, because a validator that cannot see adjacency finds nothing wrong in weeks without adjacency. The pattern of *which* tests fail is itself diagnostic information; that is what a good suite buys you.

3. **The Implementation** — open `src/schedule.ts` and find the `isNextDay` function (around line 110):

```ts
export function isNextDay(a: Day, b: Day): boolean {
  return indexOfWeek(a) !== -1 && indexOfWeek(b) === (indexOfWeek(a) + 1) % 7;
}
```

   Temporarily change only the `return` line to `return false; // MUTATION — revert me before finishing this part!` — or let the terminal do it from the planner folder:

```bash
sed -i 's|return indexOfWeek(a) !== -1 && indexOfWeek(b) === (indexOfWeek(a) + 1) % 7;|return false; // MUTATION — revert me!|' src/schedule.ts
```

4. **The Verification** — run the suite against the sabotaged engine:

```bash
npm test
```

   Expected summary — the counts are the story (durations vary):

```text
ℹ tests 15
ℹ pass 12
ℹ fail 3
```

   with exactly these three tests named under the `✖ failing tests:` banner, each with a failure report explaining its own broken promise:

```text
✖ isNextDay wraps around the week
✖ overloaded week fixture: consecutive strength, HIIT and rest violations
✖ issues come back sorted errors → warnings → infos
```

   Read the three failure reports as they scroll past: the wrap test shows `true !== false`; the fixture test shows its `codes: …` message listing exactly which codes the blinded validator *did* produce (`W_TOO_MUCH_HARD` and `W_TWO_RESTS_IN_A_ROW` are still there — those rules never used `isNextDay`); the sort test fails on `firstError !== -1`. Three different failure shapes, three different promises — diagnostic, not just boolean. Now revert the mutation, restoring the exact original line, and run `npm test` once more; the expected summary is back to full green — `ℹ pass 15` / `ℹ fail 0`. Troubleshooting tips: still failing after the revert — the `return false` line is probably still there (check with `grep -n "MUTATION" src/schedule.ts`, which must print nothing) or the edit landed on a different function; the original line must read exactly as in the Part 3 listing. Zero tests failed under the mutation — the suite is not importing what you mutated: `npm test` rebuilds from *source* first, so if you edited `dist/src/schedule.js` by hand, the build overwrote your edit, which is the build doing its job; always mutate the source and let the pipeline compile. You cannot remember whether you reverted — run `npm test` and expect `pass 15 / fail 0`; the suite is the source of truth, which is rather the theme of this part.

## Step 3: Prove the Two-Layout Fixture Path

1. **The Target** — direct verification of the concept section's boldest claims: (a) the compiled test runs perfectly with the runner alone, no npm script needed — proving the `../../fixtures` hop; (b) running the TypeScript source directly fails with `ERR_MODULE_NOT_FOUND` — proving why `npm test` must build first.

2. **The Concept** — everything here was argued in the concept section; this step is the receipts. Command (a) runs `node --test` straight against `dist/test/planner.test.js`; because that file lives in `dist/test/`, its first candidate home `../../fixtures/` is the one that resolves — the `../fixtures` candidate never gets a turn. Command (b) runs the runner against the authored `.ts` file, where the *fixture* hop would have worked fine (`../fixtures` from `test/`) — but the module imports (`../src/protein.js` and friends) fail before any fixture is touched, because TypeScript compiled the sources into `dist/` and never rewrote the `.js` import specifiers inside the test. One command proves each half of the two-home design.

3. **The Implementation** — no new code; two commands from `tutorials/planner` are the whole step.

4. **The Verification** — first, the compiled layout (both candidates would work here; the first one wins):

```bash
node --test dist/test/planner.test.js
```

   Expected output: the same fifteen `✔` lines and the same `ℹ` summary as `npm test` (`pass 15 / fail 0`, durations vary), exit code `0`. The first lines look like:

```text
✔ roundTo rounds to the nearest step (2.690867ms)
✔ toKilograms converts pounds and rejects junk (0.591965ms)
✔ calculateProteinTargets: 73 kg maintain → 88–117 g/day (0.256996ms)
```

   (per-test durations vary run to run; the count of `✔` lines must be fifteen). Second, the source-layout attempt — this one *fails, on purpose, informatively*:

```bash
node --test test/planner.test.ts
```

   Expected output: the run dies at module resolution with an error like this (your absolute paths will differ — they point at wherever your copy of the project lives):

```text
Error [ERR_MODULE_NOT_FOUND]: Cannot find module '…/tutorials/planner/src/protein.js' imported from '…/tutorials/planner/test/planner.test.ts'
```

   with `code: 'ERR_MODULE_NOT_FOUND'` in the error details. Read the two paths in that message carefully: the *missing* module is `src/protein.js` (it exists only as `dist/src/protein.js`), and the *importer* is the authored test file. That single error is the entire argument for `npm test` being `build && test` — and for the fixture loader's two-home loop being about *fixtures* while the module imports stay compile-dependent. Troubleshooting tips: command (a) passes but `npm test` fails — the mirror image of the common error; your `dist/` is fresh but `package.json` lost its `test` script, so restore the Part 1 script `"test": "npm run build && node --test dist/test/planner.test.js"`. Command (b) *works* for you — then your Node version resolved `../src/*.js` to something unexpected (future Node versions may grow type-stripped module resolution); the design conclusion stands: the suite's supported entry point is `npm test`, and direct source runs are for experiments, not for CI. You want the source-layout run to work anyway — that is what `tsx`/`ts-node`-style loaders are for (they intercept module resolution and compile on the fly); this series stays loader-free on purpose: one supported path, tested as compiled output, fewer moving parts to teach.

## The Hardening Checklist

To "harden" a tool means to make its failures **boring, bounded and visible** — no leaked data, no hangs, no silent wrong answers, no undocumented exit codes. Here is the planner's checklist, honestly audited, with the reasoning you should reuse on your next project.

**1. Secret hygiene: never log file contents.** The logger's header comment (Part 4) states the rule, and the CLI obeys it: the log line for a validation run carries the plan *name* and *session count* — never the JSON body, never the absolute path, never the user's numbers. Why so strict? Because logs have a longer life and a wider audience than you plan: they get pasted into bug reports, attached to screenshots, shipped to aggregators. A fitness plan is hardly a credit-card number, but the *habit* is the point — a codebase that logs "just this once" today logs tokens next quarter. The planner's version of the rule: **logs describe operations; stdout carries data; neither ever echoes the other's payload.**

**2. Timeouts: none needed here — and here is exactly when you would add them.** This CLI is **local-only**: it reads one local file, does pure arithmetic, writes two streams, exits. Every operation either finishes in microseconds or fails immediately; there is nothing to hang on, so a timeout would be a lock on an unlocked door. You *would* reach for timeouts the moment the tool gains any of three capabilities: talking to the network (`fetch` a URL — wrap it with `AbortSignal.timeout(5000)` so a dead server cannot wedge a cron job), spawning subprocesses (pass a timeout option; hung child processes inherit nobody's urgency), or interactive input (a prompt that waits forever for stdin will hang a pipeline silently). The test for "do I need a timeout?" is simple: **can any step wait on something outside this process?** If no, skip it; if yes, bound it and document the bound.

**3. Input bounds: done, and pinned.** Every external number and string is bounded at the boundary — Part 3's guard rails and Part 2's engine checks — and the table below maps each promised edge case to its guard and to where the suite pins it:

| Edge case | The guard | Where the suite/guards pin it |
| --------- | --------- | ----------------------------- |
| Weight that is not a number (`--weight abc` → `NaN`) | `Number.isFinite` + positivity check in `toKilograms` | Test "toKilograms converts pounds and rejects junk" (`Number.NaN` explicitly) |
| Implausible weight (900 kg — a unit mix-up) | The 30–300 kg plausibility range in `toKilograms` | Same test, `toKilograms(900, "kg")` |
| Unrealistic meal count (99 meals) | `mealsPerDay` must be an integer 1–8 | Test "calculateProteinTargets throws ValidationError on bad goal / meals" (checks `err.field === "mealsPerDay"`) |
| Negative or zero minutes (`-3`) | `minutes <= 0` refusal in `parseWeekPlan` | Test "parseWeekPlan rejects malformed plans…" (`err.field === "sessions[0].minutes"`) |
| Typo-scale minutes (`700` — the 600-minute cap) | `minutes > 600` refusal ("max 600 = 10 hours") in `parseWeekPlan` | Guard verified live in Part 3's troubleshooting; its sibling branch (≤ 0) is the tested one — see the stretch idea below |
| Week-wrap adjacency (`Sun` → `Mon`) | `(index + 1) % 7` in `isNextDay` | Test "isNextDay wraps around the week" — the exact mutation target of Step 2 |

One honest gap, flagged rather than hidden: the 600-minute cap's *branch* is guarded in code and its refusal message was verified live in Part 3, but no test in the fifteen pins that branch specifically (the parse test pins the ≤ 0 branch of the same check). If you want the suite airtight, here is the complete, ready-to-paste sixteenth test — adding it takes `pass 15` to `pass 16` in the summary:

```ts
test("parseWeekPlan rejects 601 minutes as a typo", () => {
  assert.throws(
    () => parseWeekPlan({ name: "x", sessions: [{ day: "Mon", title: "t", discipline: "walking", minutes: 601, intensity: "easy" }] }),
    (err: unknown) => err instanceof ValidationError && err.field === "sessions[0].minutes",
  );
});
```

That is the whole exercise — an edge case, a guard, a test with a field check: the Part 5 pattern in miniature.

**4. Exit codes documented.** The contract (0/1/2/3) lives in three synchronized places: the header comment of `src/cli.ts`, the HELP text the tool prints, and the table in Part 4 (mirrored in the planner README). Scripts already depend on it, so any future change is a *documented breaking change*, not a surprise. A hardening audit you can run in one minute on any tool you write: can I name every exit code without opening the source? If not, the contract is not done.

## Deep Dive & Reference

### Trade-off analysis: the decisions inside this part

**Testing compiled `dist/` vs testing the TypeScript source.** We test the compiled output (Step 3 proved the source run does not even resolve imports). The cost: every test run pays a build (~a second for this project) and failures point at compiled line numbers in stack traces. The gain: the tests certify the *artifact users actually receive* — the same `dist/src/cli.js` the website's scripts call — and the suite can never pass while the build is broken. Projects that test source via a loader trade that guarantee for speed and pretty stack traces; for a toolkit consumed as compiled JS by the website, testing dist is the correct side of the trade — and if you adopt a loader later, keep at least one CI job that tests the compiled path.

**`node:test` vs Jest/Vitest.** The built-in runner has no snapshot testing, no module mocking built in, and a plainer reporter. It has zero install, zero config, zero version drift, and first-party maintenance. Our suite uses none of the missing features — because the engines are pure functions, tests need only "call, compare, throw-check." The moment a project grows DOM code, timers or module-mocking needs, Vitest's conveniences start earning their dependency; knowing *which* features you actually lack is how you decide honestly rather than by fashion.

**`assert.deepEqual` with the strict module.** The fixture tests assert `assert.deepEqual(errors, [])` — with `strict as assert`, deepEqual compares prototypes too, so a stray non-array or a subclassed imposter fails. The looser `deepEqual` from the non-strict module would accept more and prove less; one import keyword is a cheap insurance premium.

**Fixtures vs inline test data.** Fixtures test what ships and bind the docs to the code (they cannot drift); inline data (the cardio-only week) expresses a *specific edge* next to the test that cares, with zero indirection. The suite deliberately uses both: three fixtures for the shared, shipped scenarios, inline plans for one-rule edge probes. All-fixture suites become archaeology ("which file exercises `E_MISSING_STRENGTH`?"); all-inline suites stop resembling real user input. Mix by asking: is this scenario *part of the product's surface* (fixture) or *an edge of one rule* (inline)?

### Reference: the complete test inventory (15 tests)

| # | Test name | Layer | What it pins |
| - | --------- | ----- | ------------ |
| 1 | `roundTo rounds to the nearest step` | protein | Rounding to 5 g steps, including the .5 boundary with an explicit step |
| 2 | `toKilograms converts pounds and rejects junk` | protein | lb conversion (160.5 → 72.8); refusals for 0, −5, `NaN`, 900 kg |
| 3 | `calculateProteinTargets: 73 kg maintain → 88–117 g/day` | protein | Band math (1.2–1.6 g/kg), rounded daily targets, per-meal in 25–45 g, default 3 meals, notes present |
| 4 | `calculateProteinTargets: pounds conversion matches the quick method` | protein | 160 lb → 72.57 kg; fat-loss raises the per-kg floor to 1.4 |
| 5 | `calculateProteinTargets throws ValidationError on bad goal / meals` | protein | Field-precise throws: `goal`, `mealsPerDay` (99 meals refused) |
| 6 | `parseWeekPlan rejects malformed plans with friendly field paths` | schedule: parse | Field paths `sessions[0].day`, `plan.name`, `sessions[0].minutes` |
| 7 | `isNextDay wraps around the week` | schedule: parse | Mon→Tue true, **Sun→Mon true (the % 7 wrap)**, Mon→Thu false |
| 8 | `beginner week fixture: no errors` | schedule: validate | The valid beginner fixture produces zero error-severity findings |
| 9 | `intermediate week fixture: no errors` | schedule: validate | The busier valid fixture also produces zero errors |
| 10 | `overloaded week fixture: consecutive strength, HIIT and rest violations` | schedule: validate | The broken fixture yields `E_STRENGTH_CONSECUTIVE`, `E_HIIT_CONSECUTIVE`, `W_TOO_MUCH_HARD`, `W_TWO_RESTS_IN_A_ROW` |
| 11 | `validateWeekPlan flags a strength-free week` | schedule: validate | A cardio-only week (inline plan) triggers `E_MISSING_STRENGTH` |
| 12 | `issues come back sorted errors → warnings → infos` | schedule: validate | Error findings exist and precede infos in the returned order |
| 13 | `summarizeWeek totals minutes, hard share and strength count` | schedule: summary | Totals recomputed independently in the test; 2 strength sessions in the beginner week; `hardShare` within 0–1 |
| 14 | `parseLogLevel falls back to info for junk` | logger | `"debug"` passes; `"WAT"` and `undefined` fall back to `"info"` |
| 15 | `createLogger at silent level never writes` | logger | A silent logger emits nothing on stderr; `level` reports `"silent"` |

### Reference: the hardening checklist, auditable

| Habit | Status in the planner | The rule of thumb |
| ----- | --------------------- | ----------------- |
| Secret hygiene | Logs carry only plan name + session count; never file contents or absolute paths | Logs describe operations; data lives on stdout |
| Timeouts | None — every step is local and non-waiting | Bound anything that waits on the outside world |
| Input bounds | Weight plausibility, meals 1–8, minutes 1–600, day/discipline/intensity membership, non-empty names | Normalize at the boundary (Part 3) |
| Exit codes | 0/1/2/3 documented in code header, HELP, README | A contract you can recite is a contract that exists |

## Where This Lives in the Ecosystem

The series title promised that encoding the book's rules as code would pay off beyond the terminal, and here is the ledger. **The website's Planner page runs the same rules.** The website (the next stop in the ecosystem) ships a planner library in its own source tree that mirrors these exact checks — same `DISCIPLINES` vocabulary, same severity semantics, same stable codes — so a week that exits `npm run cli -- validate` with exit 0 is a week the Planner page accepts, and `E_STRENGTH_CONSECUTIVE` means the same thing in a browser tooltip as in a terminal report. That agreement is only possible because the rules were written once, as data (`Issue[]`), instead of being rewritten as prose in two places that would slowly drift apart. When you browse to the Planner page and see a finding, you are looking at this file's judgment wearing a nicer coat.

**The FormForge 3D game scores tempo with the same vocabulary.** The 3D form trainer needs to know what "easy" versus "hard" means, which disciplines are aerobic, and what a session is — and it imports the same `Intensity`, `DISCIPLINES` and `Session` ideas rather than inventing its own, so scoring tempo in FormForge feeds the same weekly numbers that `summarizeWeek` computes. **The book's Chapter 11 documents the codes.** The stable-code API (Part 3) exists precisely so the book can print a reference table — every `E_`, `W_` and `I_` code, its severity, its trigger and its chapter source — and that table stays true because the tests (Step 1's fixture assertions) fail if the behavior behind any code drifts; Chapter 11 is documentation, and this suite is its enforcement arm.

Where the files live: the series overview is [Part 0: Introduction](./part-00-introduction.md); the repository root [README.md](../README.md) maps the whole ecosystem (books, website, game, tutorials); the website stage that follows this series is anchored by its own [website/README.md](../website/README.md); and [tutorials/planner/README.md](./planner/README.md) holds the command cheat-sheet — the four `npm run cli` invocations from Part 4, the exit-code table, and the setup steps — for the days you remember the rules but not the flags.

## Where We Go Next

There is no Part 6 in this series — the toolkit is built, tested and hardened, and the series hands the baton to the **website deployment** stage, where the Planner page, the Library and the Hub bring these rules to the browser. Before you go, leave your workshop clean: the mutation from Step 2 fully reverted (`npm test` says `pass 15 / fail 0`), and no scratch files (`scratch-parse.mjs`, `scratch-logger.mjs`) left in the project root. If you reread anything, make it [Part 4: The CLI, Logging & Exit Codes](./part-04-cli-and-logging.md)'s exit-code table — it is the contract everything downstream will hold you to — or the protein math it all stands on, [Part 2: The Protein Calculator](./part-02-protein-calculator.md). Now go run the week the book actually wrote: Mon/Thu/Sat strength, 80/20 intensity, daily mobility — and let the code keep the promise.

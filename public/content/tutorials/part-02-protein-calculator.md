# Part 2: The Protein Calculator

Status: Completed [Parts 0-1] | Active: [Part 2] | Next: [Part 3]

Part 1 gave the planner a manifest, a compiler contract, and a vocabulary. Today the vocabulary gets its first behavior: `src/protein.ts`, the module that turns a body weight into the book's Chapter 7 protein prescription — a daily range in grams, a practical per-meal aim, and coach-style notes. You will also create the series' first fixture file, `fixtures/beginner-week.json`, the sample week that Part 3's validator and Part 5's tests will chew on.

This is deliberately the *easiest* module in the planner, and that is the point: protein math is pure calculation with no files, no clock, no network. It is the perfect place to learn the discipline that makes all the later modules trustworthy — writing functions that cannot lie.

## The Big Idea First: Pure Functions

**The Concept**, before any code, because one sentence of it shapes every line you will write today: the protein calculator is built entirely from **pure functions**. A pure function is a function with two promises attached: given the same inputs, it always returns the same output (deterministic), and it touches nothing outside itself while doing so — no console, no files, no network, no global variables it sneaks off to update. Those "touches" are called **side effects**, and **IO** (input/output: anything that reads or writes the world outside the function — files, terminals, network) is where side effects live.

Why does a fitness tool care? Because a trainee runs the planner when tired and hungry, and a function whose answer changes depending on hidden state produces advice nobody can audit. Diagrammed, a pure function is a sealed pipe:

```text
      input (the only door in)                output (the only door out)
   +---------------------------+          +---------------------------+
   | weight: 73                |          | minGramsPerDay: 90        |
   | unit: "kg"                |  ----->  | maxGramsPerDay: 115       |
   | goal: "maintain"          |   pure   | perMealGrams: 35          |
   | mealsPerDay: 3            | function | notes: 3 coaching notes   |
   +---------------------------+          +---------------------------+
                                          +---------------------------+
```

(Illustrative; the real notes are quoted verbatim from Chapter 7 later in this part.)

Three concrete payoffs fall out of that sealed pipe, and each one arrives later in the series:

- **Testability.** A pure function needs no setup and no cleanup — call it with an input, assert the output. Part 5's test suite is short precisely because `protein.ts` made this easy on purpose.
- **Debuggability.** When an output looks wrong, there is exactly one suspect: the function and its inputs. No "did some other module mutate the config?" detective work.
- **Reusability.** The website imports the same compiled functions later. Pure code has no assumptions about *where* it runs, so the browser can run the identical bytes the terminal ran.

The contrast is worth naming too. Impure code is not evil — Part 4's CLI will read process arguments and print to the terminal, which is pure IO and unavoidable. The rule of the series is **keep the purity boundary sharp**: all the *math and decisions* live in pure modules like today's; all the *world-touching* is quarantined at the edges (`cli.ts`, `logger.ts`) where it is thin, obvious, and easy to replace.

The whole data flow of today's module fits in one picture, and every box on it is either a guard, a lookup, or arithmetic — nothing else:

```mermaid
flowchart LR
    IN["ProteinInput:<br/>weight, unit, goal, mealsPerDay"] --> GUARD{"input guards pass?"}
    GUARD -- "no" --> ERR["throw ValidationError<br/>with a field name"]
    GUARD -- "yes" --> CONV["toKilograms:<br/>convert unit,<br/>apply 30-300 kg guard"]
    CONV --> RANGE["look up the goal band<br/>in GOAL_RANGES"]
    RANGE --> ROUND["multiply, midpoint,<br/>roundTo 5 g"]
    ROUND --> OUT["ProteinTargets:<br/>daily range, per-meal aim, notes"]
```

## Step 1: `src/protein.ts` — Chapter 7 as Code

**1. The Target** — create `tutorials/planner/src/protein.ts`: three exported functions (`roundTo`, `toKilograms`, `calculateProteinTargets`) that together convert a `ProteinInput` (from Part 1's types) into a `ProteinTargets` answer, throwing `ValidationError` the moment any input is not what the book can responsibly work with.

**2. The Concept** — four ideas do all the work here, and each comes straight out of the book's Chapter 7 ("Protein-First Nutrition"):

**Idea one: the goal-range table.** Chapter 7's headline number is a *range*, not a target: active adults 40-plus need roughly **1.2–1.6 grams of protein per kilogram of body weight per day**. The module tightens that range per goal preset — a preset is a named intention like `fat-loss` — because the book raises the per-kilogram floor in a calorie deficit (to protect lean mass and tame rebound hunger) and keeps it high during strength blocks (training creates tissue turnover that protein must repair). The whole rule is one small table:

| Goal preset | Min g/kg | Max g/kg | Why the book draws it there |
| --- | --- | --- | --- |
| `maintain` | 1.2 | 1.6 | the general active-adult band for 40+ |
| `fat-loss` | 1.4 | 1.6 | a mild deficit raises the floor: defend muscle, blunt hunger |
| `strength-gain` | 1.4 | 1.6 | the same raised floor; turnover repair during training blocks |

Note what the table implies: the *ceiling* never moves; only the floor rises. Encoding that asymmetry in a lookup table — rather than in scattered `if` statements — means Part 5 can test the entire rule set by testing one object.

**Idea two: rounding to 5 grams.** The raw math produces decimals: 73 kg times 1.2 is 87.6 grams per day. But a tired person does not weigh out 87.6 g of chicken, and pretending one-gram precision is honest would be false precision anyway — the g/kg band itself is an estimate across populations. So the module rounds every displayed target to the nearest 5 grams, using `roundTo(value, step)`: divide by the step, round to the nearest whole number, multiply back. Targets become scannable numbers (90, 115, 35) that match how food labels and meal-prep portions actually work, while the per-kilogram range stays raw and honest in the output.

**Idea three: unit conversion, normalized at the boundary.** The book works in kilograms; half the world does not. The module accepts `kg` or `lb` and converts pounds using the fixed constant 2.2046226218 pounds per kilogram. The design rule: convert **once, at the edge** (`toKilograms`), and let every computation downstream live in one unit. A single conversion point means a unit bug has exactly one place to hide — and we will hunt it in the troubleshooting section.

**Idea four: the plausible-range guard.** Unit mix-ups are the classic self-tracking bug: 161 lb typed as 161 kg turns a 73 kg trainee into a 161 kg one, and the calculator would happily prescribe accordingly. So `toKilograms` refuses any result outside **30–300 kg** — the plausible adult body-weight range — and throws a `ValidationError` whose message says what to check. This is a **guard clause**: an early `if (bad input) throw` at the top of a function that refuses nonsense before any real work happens. Guards are why the function's happy path can stay flat and readable — every line after the guards can assume the input is sane.

And when the guard fires, it throws the `ValidationError` class from Part 1 — the module's only runtime failure mode, always carrying a `field` name (`"weight"`, `"unit"`, `"goal"`, `"mealsPerDay"`) so Part 4's CLI can point at the exact bad input.

**3. The Implementation** — create the file `tutorials/planner/src/protein.ts` with exactly this content:

```ts
// Pure protein-math — no IO, no logging, fully deterministic.
// All numbers come from Chapter 7 ("Protein-First Nutrition") of the book:
// active adults 40+ need roughly 1.2–1.6 g of protein per kg of body weight,
// spread across meals of 25–40 g each to beat anabolic resistance.

import {
  PROTEIN_GOALS,
  ValidationError,
  type ProteinGoal,
  type ProteinInput,
  type ProteinTargets,
} from "./types.js";

const LB_PER_KG = 2.2046226218;

/** Grams per kilogram range for each goal preset (book, Chapter 7). */
const GOAL_RANGES: Record<ProteinGoal, { min: number; max: number }> = {
  maintain: { min: 1.2, max: 1.6 },
  // A mild deficit raises the per-kg floor to protect lean mass.
  "fat-loss": { min: 1.4, max: 1.6 },
  // Strength blocks sit at the high end because training creates
  // extra tissue turnover that protein must repair.
  "strength-gain": { min: 1.4, max: 1.6 },
};

/** Round to the nearest multiple of `step` (targets read better in 5 g steps). */
export function roundTo(value: number, step = 5): number {
  return Math.round(value / step) * step;
}

/** Convert any supported unit into kilograms. Throws ValidationError on junk input. */
export function toKilograms(weight: number, unit: "kg" | "lb"): number {
  if (!Number.isFinite(weight) || weight <= 0) {
    throw new ValidationError(
      `weight must be a positive number, received: ${String(weight)}`,
      "weight",
    );
  }
  if (unit !== "kg" && unit !== "lb") {
    throw new ValidationError(`unit must be "kg" or "lb", received: ${String(unit)}`, "unit");
  }
  const kg = unit === "kg" ? weight : weight / LB_PER_KG;
  if (kg < 30 || kg > 300) {
    // Outside plausible adult body weights — almost certainly a unit mix-up.
    throw new ValidationError(
      `weight of ${weight} ${unit} is outside the plausible adult range (30–300 kg); check the unit`,
      "weight",
    );
  }
  return Math.round(kg * 100) / 100;
}

/**
 * Calculate the daily protein targets for a 40+ trainee.
 *
 * - Daily range: 1.2–1.6 g/kg (tightened by the goal preset).
 * - Per-meal aim: daily midpoint split across meals, rounded to 5 g,
 *   which lands most adults in the book's 25–40 g per-meal band.
 */
export function calculateProteinTargets(input: ProteinInput): ProteinTargets {
  const goal: ProteinGoal = input.goal ?? "maintain";
  const mealsPerDay = input.mealsPerDay ?? 3;

  if (!PROTEIN_GOALS.includes(goal)) {
    throw new ValidationError(
      `goal must be one of ${PROTEIN_GOALS.join(", ")}, received: ${String(goal)}`,
      "goal",
    );
  }
  if (!Number.isInteger(mealsPerDay) || mealsPerDay < 1 || mealsPerDay > 8) {
    throw new ValidationError(
      `mealsPerDay must be an integer between 1 and 8, received: ${String(input.mealsPerDay)}`,
      "mealsPerDay",
    );
  }

  const weightKg = toKilograms(input.weight, input.unit);
  const { min, max } = GOAL_RANGES[goal];

  const minGramsPerDay = roundTo(weightKg * min);
  const maxGramsPerDay = roundTo(weightKg * max);
  const midpoint = (weightKg * min + weightKg * max) / 2;
  const perMealGrams = roundTo(midpoint / mealsPerDay);

  const notes: string[] = [
    "Spread protein across the day — 3–4 protein feedings beat one large dinner (anabolic resistance, Chapter 7).",
    `Aim for roughly ${perMealGrams} g per meal; the book's healthy band is 25–40 g per meal.`,
    "Pair each protein anchor with 8–10 g of fiber from vegetables, berries, or beans.",
  ];
  if (goal === "fat-loss") {
    notes.push("In a calorie deficit, keep protein at the upper end to protect lean mass and tame rebound hunger.");
  }
  if (goal === "strength-gain") {
    notes.push("On strength days, eat a light digestible carb 45–90 minutes before training for crisp power.");
  }

  return {
    weightKg,
    minGramsPerKg: min,
    maxGramsPerKg: max,
    minGramsPerDay,
    maxGramsPerDay,
    perMealGrams,
    mealsPerDay,
    goal,
    notes,
  };
}
```

A guided tour of the decisions inside, top to bottom:

- **The import line ends in `.js`** — `"./types.js"`, not `"./types"`. This is the `NodeNext` rule from Part 1 in action: the compiler does not rewrite import paths when it emits JavaScript, and the emitted file must import the real file name it will sit next to (`dist/src/protein.js` importing `dist/src/types.js`). You write `.ts`, you import `.js`.
- **`GOAL_RANGES` is typed `Record<ProteinGoal, { min, max }>`** — the compiler guarantees one entry per goal preset. Forget `"strength-gain"` and the compile fails before any trainee is affected; that is the "validator is only as trustworthy as its types" claim, keeping its promise.
- **`input.goal ?? "maintain"`** — the nullish-coalescing operator: use the provided value, but if it is `undefined` (the field was absent), fall back to the book's default. Same for 3 meals. This is where the optional fields from Part 1's interface become real defaults.
- **The four guards.** Weight must be a finite positive number; unit must be exactly `"kg"` or `"lb"` (in TypeScript this check looks redundant for typed callers, but Part 4 feeds the function strings parsed from the command line, where nothing is trustworthy); the converted kilogram result must land in 30–300; goal must be one of the three presets; meals per day must be a whole number from 1 to 8. Each failure throws `ValidationError` with a message that echoes the received value — an error you can diagnose from the message alone.
- **The midpoint trick.** The per-meal aim is not the minimum split across meals (that would underfeed) nor the maximum (that would overprescribe) but the midpoint of the daily range, divided by meals per day and rounded to 5 g. The result lands most adults inside the book's 25–40 g per-meal band — the anti-anabolic-resistance dose from Part 0 — and the second note says so in the same breath.
- **Notes are data, not logging.** The advice strings are returned in the output object, in the book's own words, so the CLI (Part 4), the website, and the tests all receive identical advice from the identical source. `calculateProteinTargets` never prints; it answers.

**4. The Verification** — three stages: type-check, compile, then run the real functions from the command line. All commands run inside `tutorials/planner`.

Stage one, the compiler:

```bash
npx tsc --noEmit
```

Expected output — again nothing, the sound of success:

```text
```

Stage two, the real build. `npm run build` runs the compile for real and emits `dist/src/protein.js`:

```bash
npm run build
```

Expected output (npm echoes the script it is about to run; the compiler stays silent on success):

```text
> @stronger-after-40/planner@1.0.0 build
> tsc -p tsconfig.json
```

```bash
ls dist/src
```

Expected output:

```text
protein.d.ts  protein.js  types.d.ts  types.js
```

Stage three, run the calculator with no CLI installed yet — a one-liner that imports the compiled function and pretty-prints the result as JSON. (`--input-type=module` tells Node the `-e` snippet is an ES module, so `import` works; `-e` means "execute this string"):

```bash
node --input-type=module -e "import {calculateProteinTargets} from './dist/src/protein.js'; console.log(JSON.stringify(calculateProteinTargets({weight:73,unit:'kg'}), null, 2))"
```

Expected output — a 73 kg trainee on the default `maintain` goal, exactly:

```json
{
  "weightKg": 73,
  "minGramsPerKg": 1.2,
  "maxGramsPerKg": 1.6,
  "minGramsPerDay": 90,
  "maxGramsPerDay": 115,
  "perMealGrams": 35,
  "mealsPerDay": 3,
  "goal": "maintain",
  "notes": [
    "Spread protein across the day — 3–4 protein feedings beat one large dinner (anabolic resistance, Chapter 7).",
    "Aim for roughly 35 g per meal; the book's healthy band is 25–40 g per meal.",
    "Pair each protein anchor with 8–10 g of fiber from vegetables, berries, or beans."
  ]
}
```

Check the math you just watched happen: 73 times 1.2 is 87.6, which rounds to the nearest 5 g as **90**; 73 times 1.6 is 116.8, which rounds as **115**; the midpoint (87.6 + 116.8) divided by 2 is 102.2, split across 3 meals is 34.07, which rounds as **35** — inside the book's 25–40 g per-meal band, as promised.

Now two error-path checks, because a validator you have never seen fail is an untested validator. First, the plausible-range guard catching a unit mix-up (55 lb converts to about 24.9 kg — not a plausible adult weight):

```bash
node --input-type=module -e "import {toKilograms} from './dist/src/protein.js'; try { toKilograms(55, 'lb'); } catch (err) { console.log(err.name + ' | ' + err.field + ' | ' + err.message); }"
```

Expected output:

```text
ValidationError | weight | weight of 55 lb is outside the plausible adult range (30–300 kg); check the unit
```

Second, a goal that is not one of the three presets — possible at runtime even though the compiler would reject it in TypeScript, because values arriving from JSON or CLI flags skip the compiler entirely:

```bash
node --input-type=module -e "import {calculateProteinTargets} from './dist/src/protein.js'; try { calculateProteinTargets({weight:73, unit:'kg', goal:'recomp'}); } catch (err) { console.log(err.name + ' | ' + err.field + ' | ' + err.message); }"
```

Expected output:

```text
ValidationError | goal | goal must be one of maintain, fat-loss, strength-gain, received: recomp
```

Note what the error object gave you: `name` (`ValidationError`), `field` (`goal`), and a message that lists the legal values. That trio is exactly what Part 4's CLI needs to print a helpful apology instead of a stack trace.

Troubleshooting: if stage three dies with `ERR_MODULE_NOT_FOUND`, you skipped stage two — see the troubleshooting digest below. If the JSON prints but `perMealGrams` is not 35, check that your `GOAL_RANGES` still says `1.2` and `1.6` for `maintain`; the most common silent edit is "helpfully" rounding the table itself.

## Step 2: `fixtures/beginner-week.json` — the First Sample Week

**1. The Target** — create `tutorials/planner/fixtures/beginner-week.json`: a seven-day training week in the `WeekPlan` shape from Part 1, taken from the book's beginner template ("Form First"). A **fixture** is testing vocabulary for a known, fixed sample input — a small, deliberately boring file that later parts always agree on, like a photograph of a standard specimen.

**2. The Concept** — why create a *week* file inside the protein part? Two reasons. First, pacing: the fixture introduces JSON data and the `WeekPlan` shape while Part 3's validator (the code that actually consumes weeks) is still one part away, so Part 3 can open straight into rule logic instead of file plumbing. Second, honesty about the ecosystem: the protein module and the week validator both read real trainee data, and fixture files are where the book's templates become concrete machine-readable artifacts. A fixture is valid JSON — the same format the ecosystem uses for week plans everywhere (CLI flag, website uploader, test input) — and this particular week embodies the beginner blueprint's most important property: everything is deliberately **easy**. In traffic-light terms, a beginner week is all green: every session's `intensity` is `"easy"`, strength appears on non-consecutive days (Monday and Thursday), there is no HIIT anywhere, and Sunday is the week's single full rest day.

Reading the sessions against Part 1's `Session` interface, each entry carries `day`, `title`, `discipline`, `minutes`, and `intensity`. The two strength days are the book's Track A full-body routine — the Chair-to-Stand, Incline Push-Up, Band/Towel Row, Glute Bridge, Dead Bug, and Assisted Split Squat menu from Part 0 — and the `minutes` field already includes the short walks written into the session titles. Part 3's `WeekSummary` will count exactly these numbers.

**3. The Implementation** — create the file `tutorials/planner/fixtures/beginner-week.json` with exactly this content:

```json
{
  "name": "Beginner Week — Form First",
  "sessions": [
    { "day": "Mon", "title": "30-Min Full-Body Strength (Track A) + 10-Min Walk", "discipline": "strength", "minutes": 40, "intensity": "easy" },
    { "day": "Tue", "title": "15-Min Morning Mobility + 20-Min Brisk Walk", "discipline": "mobility", "minutes": 35, "intensity": "easy" },
    { "day": "Wed", "title": "Active Recovery — Evening De-Stress Stretch + easy stroll", "discipline": "yoga", "minutes": 25, "intensity": "easy" },
    { "day": "Thu", "title": "30-Min Full-Body Strength (Track A) + Balance drill", "discipline": "strength", "minutes": 32, "intensity": "easy" },
    { "day": "Fri", "title": "20-Min Low-Impact Cardio Circuit", "discipline": "walking", "minutes": 20, "intensity": "easy" },
    { "day": "Sat", "title": "Outdoor walk / family activity", "discipline": "walking", "minutes": 40, "intensity": "easy" },
    { "day": "Sun", "title": "Full rest & reset", "discipline": "rest", "minutes": 10, "intensity": "easy" }
  ]
}
```

**4. The Verification** — parse the file with Node and print the three facts Part 3 will care about: the name, the session count, and the total minutes. (`readFileSync` from Node's built-in `fs` module reads a file into a string; `JSON.parse` turns JSON text into a live object, and throws on any syntax error — so a successful run doubles as a syntax check):

```bash
node --input-type=module -e "import {readFileSync} from 'node:fs'; const week = JSON.parse(readFileSync('fixtures/beginner-week.json', 'utf8')); console.log(week.name); console.log(week.sessions.length + ' sessions'); console.log(week.sessions.reduce((total, s) => total + s.minutes, 0) + ' total minutes');"
```

Expected output:

```text
Beginner Week — Form First
7 sessions
202 total minutes
```

Troubleshooting: `ENOENT: no such file or directory` means you are not running from `tutorials/planner` — the relative path `fixtures/beginner-week.json` resolves from wherever the command runs, so `pwd` first. A `SyntaxError` naming a line number means a comma or quote drifted while copying; the JSON block above is the exact source of truth.

## The Same Answer, Straight From the Book: 161 lb

The verification above used kilograms. Many readers will arrive with pounds, so here is the worked example from that side of the fence — a trainee at **161 lb** on the **fat-loss** goal — computed through the exact same functions. The arithmetic: 161 lb divided by 2.2046226218 is 73.03 kg (the module rounds the stored kilogram value to two decimals); the fat-loss band 1.4–1.6 g/kg gives 73.03 times 1.4 = 102.24 and 73.03 times 1.6 = 116.85, which round to **100** and **115** g per day; the midpoint 109.54 split across 3 meals is 36.51, which rounds to **35** g per meal. You can watch it happen:

```bash
node --input-type=module -e "import {calculateProteinTargets} from './dist/src/protein.js'; console.log(JSON.stringify(calculateProteinTargets({weight:161,unit:'lb',goal:'fat-loss'}), null, 2))"
```

Expected output — note `weightKg` confirms the conversion, and the fat-loss goal adds its fourth coaching note:

```json
{
  "weightKg": 73.03,
  "minGramsPerKg": 1.4,
  "maxGramsPerKg": 1.6,
  "minGramsPerDay": 100,
  "maxGramsPerDay": 115,
  "perMealGrams": 35,
  "mealsPerDay": 3,
  "goal": "fat-loss",
  "notes": [
    "Spread protein across the day — 3–4 protein feedings beat one large dinner (anabolic resistance, Chapter 7).",
    "Aim for roughly 35 g per meal; the book's healthy band is 25–40 g per meal.",
    "Pair each protein anchor with 8–10 g of fiber from vegetables, berries, or beans.",
    "In a calorie deficit, keep protein at the upper end to protect lean mass and tame rebound hunger."
  ]
}
```

Once Part 4 builds the CLI, that same answer becomes one human-friendly command. So you know where this is going, here is that future output — **what you will get in Part 4 once the CLI exists** — with the same numbers you just verified by hand:

```text
$ npm run cli -- protein --weight 161 --unit lb --goal fat-loss
Daily protein target (fat-loss, 73.03 kg):
  100–115 g per day  (1.4–1.6 g/kg)
  ≈ 35 g per meal across 3 meals

  • Spread protein across the day — 3–4 protein feedings beat one large dinner (anabolic resistance, Chapter 7).
  • Aim for roughly 35 g per meal; the book's healthy band is 25–40 g per meal.
  • Pair each protein anchor with 8–10 g of fiber from vegetables, berries, or beans.
  • In a calorie deficit, keep protein at the upper end to protect lean mass and tame rebound hunger.
```

Nothing in Part 2 produces that block — `cli.ts` does not exist yet — but every number and every sentence in it is already real, generated by the functions you built today. Part 4's job is presentation, not math.

## Troubleshooting Digest

**1. `ERR_MODULE_NOT_FOUND` — "forgot to build first."** The single most common stumble in the whole series. The verification imports `./dist/src/protein.js` — a *compiled* file. If you have written `protein.ts` but never run `npm run build`, `dist/` does not exist yet, and Node fails before your code even starts:

```text
node:internal/modules/esm/resolve:272
    throw new ERR_MODULE_NOT_FOUND(
          ^
Error [ERR_MODULE_NOT_FOUND]: Cannot find module '/home/you/code/stronger-after-40/tutorials/planner/dist/src/protein.js' imported from /home/you/code/stronger-after-40/tutorials/planner/[eval1]
```

(The path prefix will show your own project location.) The fix is one command: `npm run build`. Remember the division of labor from Part 1 — `npx tsc --noEmit` only *checks* your code and writes nothing; only `npm run build` (or `tsc` without `--noEmit`) produces the JavaScript in `dist/`. If the error names a *different* missing file, you may be running from the wrong directory — `pwd` should end in `tutorials/planner`.

**2. Unit mix-ups — the 73 vs 161 problem.** Suppose your weight is 161 lb, and you type `--weight 73 --unit lb` (grabbing the kilogram figure from an old note) — or the reverse, `--weight 161 --unit kg`. Which does the guard catch? Neither, and knowing why matters. 73 lb converts to 33.1 kg and 161 kg stays 161 kg — both land inside the plausible adult range 30–300 kg, so both pass the guard *silently* and produce confidently wrong answers (33.1 kg yields a floor of 40 g per day; 161 kg yields 193 g per day). The guard only catches conversions that produce *impossible* adult weights — a 55 lb entry (24.9 kg) or a 400 kg entry — because those are the only cases the math can be sure about. That is the honest limit of automated checks: a plausible-but-wrong input needs a human eyeball. This is exactly why every output in this series echoes the converted weight (`weightKg: 73.03`, and from Part 4, the line "Daily protein target (fat-loss, 73.03 kg)") — make glancing at the echoed unit a habit, and the silent mix-up gets caught by the only validator that can catch it: you.

**3. "Why does 73 kg maintain show 90, not 95?"** Because `roundTo` rounds to the *nearest* multiple of 5, not upward. The true floor is 73 times 1.2 = 87.6 g. The two nearest multiples of 5 are 85 and 90: 87.6 sits 2.6 above 85 and 2.4 below 90, so 90 wins. The next candidate up, 95, is 7.4 g away — rounding *up* to 95 would quietly overstate the book's minimum by more than 7 g; rounding to nearest keeps every displayed number honest. The same rule explains the ceiling: 116.8 is 1.8 away from 115 but 3.2 away from 120, so the maximum displays as 115. Notice the pleasing property that falls out: the displayed band (90–115) sits entirely *inside* the true band (87.6–116.8), so following the printed numbers can never stray outside the book's recommendation. If a future editor wanted printed numbers to never undercut the true floor, the code change would be rounding the minimum up (`Math.ceil` instead of `Math.round`) — a legitimate trade-off, revisited in the Deep Dive below.

**4. `ValidationError | mealsPerDay | mealsPerDay must be an integer between 1 and 8, received: 0`.** Expected behavior, not a bug: passing `mealsPerDay: 0` (or 9, or 2.5) hits the fourth guard. If you *wanted* the spread across two meals, pass `mealsPerDay: 2` — the accepted range is 1 to 8.

## Deep Dive & Reference

### Trade-off analysis: the decisions inside this part

- **Pure functions versus a `ProteinCalculator` class.** A class with stored state (last trainee, cached results) would feel object-oriented and buy nothing: there is no state to keep in protein math. Pure functions make the test suite trivial, make the website import painless, and make the module's honesty visible in its signature — everything in, everything out, nothing hidden. The one class in this file pair (`ValidationError`) earns its keep exactly because it *is* behavior: something you throw, catch, and inspect.
- **Rounding at the display, not in the math.** The code keeps `weightKg` and the g/kg band at full precision and rounds only the numbers a human reads (daily grams, per-meal grams). Rounding early would compound: convert 161 lb to a whole 73 kg and the fat-loss floor becomes 102 g instead of 100. The cost of this discipline is two lines of rounding at the end; the benefit is that every intermediate number is the true one.
- **Throwing versus returning a "result" object.** Some codebases return `{ ok: false, error }` objects instead of throwing. Throwing was chosen here because a bad protein input is *unsalvageable* — there is no useful answer to return — and because `ValidationError` with its `field` property gives Part 4 everything a friendly retry prompt needs. Week validation in Part 3 will *not* throw-and-stop, because a week with several rule violations should report all of them at once, not just the first — different problem shape, different failure strategy, both deliberate.
- **Nearest-5 rounding versus always-safe rounding.** `Math.round` to the nearest 5 g produces friendlier, tighter bands but means the printed floor can sit a hair above the true floor (87.6 prints as 90). A `Math.ceil`-based minimum and `Math.floor`-based maximum would guarantee printed advice never exceeds the book's band edges, at the cost of wider-looking, slightly more pessimistic numbers. The series ships nearest-5 because the band is guidance over a day, not a laboratory dose — but now you know exactly where in `roundTo`'s one line that policy lives.
- **Pounds converted at the boundary versus kept as a parallel unit.** Supporting both units all the way down would double every formula's test surface. Normalizing to kilograms the instant input arrives means exactly one conversion constant, one guard, and one place a unit bug can live — the smallest possible attack surface for the most common real-world data bug.

### Reference: the protein module API

| Function | Signature | Returns | Throws `ValidationError` when |
| --- | --- | --- | --- |
| `roundTo` | `(value: number, step?: number) => number` | `value` rounded to the nearest multiple of `step` (default 5) | never |
| `toKilograms` | `(weight: number, unit: "kg" or "lb") => number` | the weight in kilograms, rounded to 2 decimals | weight is not a finite positive number; unit is neither `"kg"` nor `"lb"`; converted weight falls outside 30–300 kg |
| `calculateProteinTargets` | `(input: ProteinInput) => ProteinTargets` | daily gram range, per-meal aim, goal, and coaching notes | goal is not one of the three presets; `mealsPerDay` is not an integer from 1 to 8; or any `toKilograms` guard fires |

### Reference: Chapter 7 constants as encoded

| Constant | Value in code | Source |
| --- | --- | --- |
| Maintenance protein band | 1.2–1.6 g/kg | Chapter 7 |
| Fat-loss protein band | 1.4–1.6 g/kg | Chapter 7 (deficit raises the floor) |
| Strength-gain protein band | 1.4–1.6 g/kg | Chapter 7 (turnover repair) |
| Per-meal healthy band | 25–40 g | Chapter 7 |
| Display rounding step | 5 g | series convention for honest readability |
| Plausible adult weight | 30–300 kg | series guard against unit mix-ups |
| Pounds per kilogram | 2.2046226218 | fixed conversion constant |

## Where we go next

The planner now has real, verified behavior: Chapter 7's protein rules run as pure functions, fail loudly on bad input, and your first fixture week exists on disk. Next, the star of the book's blueprint takes the stage: [Part 3: Parsing and Validating a Weekly Plan](./part-03-schedule-validation.md) builds `src/schedule.ts`, which parses `WeekPlan` files exactly like `beginner-week.json` and enforces the weekly rules — non-consecutive strength days, no back-to-back HIIT, no double rest days, the 80/20 intensity rule, and the ~150-minute aerobic floor — reporting every finding with a severity, a stable code, and a day. If you need to re-ground yourself in the project's config or vocabulary, [Part 1: Project Setup & Shared Types](./part-01-setup-and-types.md) is the reference.

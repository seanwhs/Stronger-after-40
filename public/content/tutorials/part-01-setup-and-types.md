# Part 1: Project Setup & Shared Types

Status: Completed [Part 0] | Active: [Part 1] | Next: [Part 2]

In Part 0 you mapped the ecosystem and created the empty workspace skeleton. Today you give the planner its skeleton-with-organs: a `package.json` that describes the project to npm, a `tsconfig.json` that configures the TypeScript compiler, and `src/types.ts` — the shared vocabulary file that every later module imports. When this part is done, the compiler runs clean over a real codebase, and every concept the planner will use (a discipline, a day, a session, an issue) has a precise, checkable definition.

By the end of this part, `npx tsc --noEmit` prints nothing and exits 0 — the quiet, satisfying silence of a type-safe project. That silence is the milestone for this part, and it is the foundation every later part stands on.

## Why TypeScript for a Fitness App?

Before any code, the honest question: the planner is a small tool — why not plain JavaScript and skip the ceremony?

Because of what the planner *is*. The planner makes safety claims about people's bodies: "your protein floor is 90 g," "this week stacks HIIT on back-to-back days," "your strength days are non-consecutive." A tool that enforces rules has to be more trustworthy than the rules it enforces, and trust in code comes from two places: the logic being correct, and the *shape* of the data being guaranteed. The first is testing's job (Part 5). The second is TypeScript's job.

Think of types as **executable documentation**. A comment that says `// days are Mon/Tue/Wed/Thu/Fri/Sat/Sun` can drift out of date the moment someone edits the code — comments are prose, and prose is unenforced. A type like `type Day = "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun"` cannot drift: the compiler mechanically rejects any value outside that list, everywhere, forever. The documentation and the enforcement are the same artifact. When the book says a strength day is a strength day, the type system makes lying impossible.

This leads to the series' central engineering claim, worth writing on a sticky note: **the validator is only as trustworthy as its types.** If a `Session` can sneak through with `minutes: "40"` (a string!) or `discipline: "HIIT"` (uppercase, not in the book's vocabulary), then any downstream rule — 80/20 checks, non-consecutive-day checks — is computing on corrupted data and its verdict is worthless. TypeScript closes those holes at compile time, before a trainee ever runs the tool. The runtime checks you will add in Part 2 (the `ValidationError` class) close the remaining holes that only appear when data arrives from the outside world: CLI flags and JSON files.

The price of all this is a compiler and a config file. That price is exactly what this part pays, flag by flag, so nothing in your `tsconfig.json` is a magic incantation.

## Step 1: `package.json` — the Project Manifest

**1. The Target** — create `tutorials/planner/package.json`, the manifest (a structured description) that tells npm what this project is named, how to build and run it, and what it depends on. npm is Node's package manager: it installs dependencies and runs scripts.

**2. The Concept** — npm projects are described by a single JSON file at the project root. You will normally meet it through `npm init`, npm's scaffolding command: `npm init` asks you a series of questions (name, version, description) and writes a starter `package.json`; `npm init -y` skips the questions and accepts every default. That flow is great for scratch experiments, but we are going to write the file by hand instead, and the reason is the same reason the book ships as a .docx rather than a pile of sticky notes: **the manifest is documentation**. A hand-written `package.json` with a real description and deliberately named scripts tells the next reader — including future-you at 9 p.m. before a training day — exactly what this project is and how to drive it, with zero mystery defaults. JSON (JavaScript Object Notation) is the format used here: a text format of keys and values that both humans and programs read comfortably. One JSON quirk matters: **JSON does not allow comments**, so this file's explanation lives in the table below rather than inside the file itself.

**3. The Implementation** — create the file `tutorials/planner/package.json` with exactly this content (it is reproduced verbatim later in the series, so treat these 18 lines as law):

```json
{
  "name": "@stronger-after-40/planner",
  "version": "1.0.0",
  "description": "Weekly training planner toolkit for Stronger After 40: protein targets, schedule validation, and a friendly CLI.",
  "type": "module",
  "engines": { "node": ">=22" },
  "scripts": {
    "build": "tsc -p tsconfig.json",
    "test": "npm run build && node --test dist/test/planner.test.js",
    "cli": "npm run build && node dist/src/cli.js",
    "demo": "npm run build && node dist/src/cli.js protein --weight 73 --unit kg && node dist/src/cli.js validate --plan fixtures/beginner-week.json && node dist/src/cli.js validate --plan fixtures/overloaded-week.json"
  },
  "devDependencies": {
    "typescript": "^5.7.2",
    "@types/node": "^22.10.0"
  }
}
```

Field by field, in plain English:

| Field | Value | Why it says that |
| --- | --- | --- |
| `name` | `@stronger-after-40/planner` | npm names can be *scoped* with an `@org/name` pattern; the scope keeps the project namespaced inside the ecosystem (the website, for example, could depend on `@stronger-after-40/planner` by exactly this name) |
| `version` | `1.0.0` | semantic versioning (major.minor.patch): breaking changes bump the first number, features the second, fixes the third |
| `description` | the long sentence | documentation for humans; shows up in `npm ls` output and on npm's site if the package is ever published |
| `type` | `module` | the single most load-bearing word in the file: every `.js` file this project produces is an ES module (the modern JavaScript module format with `import`/`export`), not the older CommonJS format. Part 2 leans on this when imports end in `.js` |
| `engines` | `node >=22` | documents the minimum Node version; matches Part 0's prerequisite and the Node-22 features the series relies on |
| `scripts.build` | `tsc -p tsconfig.json` | compiles TypeScript to JavaScript using the config created in Step 2; `-p` means "use this project's config file" |
| `scripts.test` | build, then `node --test dist/test/planner.test.js` | runs the test suite from Part 5 with Node's built-in test runner — no test framework to install |
| `scripts.cli` | build, then run `dist/src/cli.js` | the command users type from Part 4 onward; building first guarantees the CLI always runs fresh code |
| `scripts.demo` | three CLI invocations chained with `&&` | the one-command tour: protein answer, a valid week, and a broken week; `&&` runs the next command only if the previous one succeeded |
| `devDependencies` | `typescript ^5.7.2`, `@types/node ^22.10.0` | the two development tools the project needs. The `^` (caret) means "this version or any newer version that stays within 5.x / 22.x" — caret ranges accept feature updates but never breaking major bumps. `@types/node` is the type description of Node's own API so the compiler knows what `process`, `console`, and friends are. They are *dev* dependencies because compiled `.js` runs fine without them — only building needs them |

One honest note about `scripts.test`: it points at `dist/test/planner.test.js`, which does not exist until Part 5. Scripts are just stored commands — nothing runs until you invoke it — so referencing a not-yet-built file is harmless and keeps us from editing this file twice.

**4. The Verification** — from the `tutorials/planner` directory, install the two dev dependencies. npm downloads them into `node_modules/` (the folder where installed packages live — you never edit it) and records exact versions in `package-lock.json` so every future install is reproducible:

```bash
npm install
```

Expected output (the time will differ on your machine; "added 3 packages" is the part that matters — TypeScript, Node's type definitions, and one small helper package the type definitions use):

```text
added 3 packages, and audited 4 packages in 721ms

found 0 vulnerabilities
```

Confirm the artifacts exist:

```bash
ls
```

Expected output:

```text
node_modules  package-lock.json  package.json
```

Troubleshooting: if you see `npm error code EAI_AGAIN`, your machine could not reach the npm registry — check your network or corporate proxy. If `npm install` complains that `package.json` is invalid, the most common cause is a missing or extra comma; compare your file against the block above line by line, since JSON is unforgiving about trailing commas.

## Step 2: `tsconfig.json` — Teaching the Compiler the House Rules

**1. The Target** — create `tutorials/planner/tsconfig.json`, the configuration file that tells the TypeScript compiler (the program `tsc`, short for TypeScript compiler) three things: which files to check, how strictly to check them, and what kind of JavaScript to emit.

**2. The Concept** — a compiler is a translator with opinions: it reads your human-friendly TypeScript and emits browser-or-Node-friendly JavaScript, and on the way it *checks* your code against the types. TypeScript without a config file still works, but every project on your machine would then behave according to different defaults — which is how "it works on my machine" wars start. `tsconfig.json` is the shared contract: same config, same checks, same output for every reader of this series. Two vocabulary items before the file itself: **ES2022** is the edition of the JavaScript standard we target (Node 22 fully supports it), and **strict mode** is TypeScript's bundle of its most careful checking rules, which we will switch on deliberately.

The compiler's whole contract, in one picture — the two-step rhythm you will run dozens of times this series:

```mermaid
flowchart LR
    SRC["src/types.ts<br/>(what you write)"] --> TSC["tsc<br/>checks types,<br/>emits JavaScript"]
    TSC -- "success: silence,<br/>exit code 0" --> DIST["dist/src/types.js<br/>+ dist/src/types.d.ts"]
    TSC -- "any type error:<br/>red message,<br/>exit code 1" --> FAIL["nothing emitted,<br/>nothing breaks"]
```

**3. The Implementation** — create the file `tutorials/planner/tsconfig.json` with exactly this content:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "lib": ["ES2022"],
    "outDir": "dist",
    "rootDir": ".",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "exactOptionalPropertyTypes": false,
    "forceConsistentCasingInFileNames": true,
    "skipLibCheck": true,
    "declaration": true,
    "sourceMap": false
  },
  "include": ["src/**/*.ts", "test/**/*.ts"]
}
```

Every non-obvious flag, translated to plain English:

| Flag | What it actually does |
| --- | --- |
| `target: "ES2022"` | the JavaScript dialect the compiler emits. Node 22 runs ES2022 natively, so no older dialect is needed |
| `module: "NodeNext"` + `moduleResolution: "NodeNext"` | a matched pair. `module` says which module syntax to *emit*; `moduleResolution` says how to *find* the files that `import` statements point at. `NodeNext` means "behave exactly like Node does for this package" — and because `package.json` says `"type": "module"`, that means ES modules, with real file extensions in import paths (you will write `"./types.js"` in Part 2, and the reason is this flag) |
| `lib: ["ES2022"]` | which standard-library types exist (Math, String, Map, Promise). No `DOM` here — the planner runs in Node, not a browser |
| `outDir: "dist"` | compiled JavaScript lands in the `dist/` folder ("distribution": the output you actually run) |
| `rootDir: "."` | the root of the input tree. With `rootDir` at the project root and both `src/` and `test/` compiled, the output mirrors the input: `src/protein.ts` becomes `dist/src/protein.js` and `test/planner.test.ts` becomes `dist/test/planner.test.js` — which is exactly the layout the npm scripts in Step 1 expect |
| `strict: true` | the big one: switches on the whole family of careful checks (see the family table below). For a safety tool this is not optional in spirit — the compiler becomes the first validator your code meets |
| `noUncheckedIndexedAccess: true` | an extra-strict addition: reading a list item by position (for example `sessions[0]`) yields `Session | undefined`, because TypeScript cannot prove position 0 exists. Annoying for two lines, priceless when a session list is empty on a public holiday |
| `noImplicitOverride: true` | if a method overrides one from a parent class, the `override` keyword is required — so renaming a base method breaks loudly at compile time instead of silently leaving stale subclasses behind |
| `exactOptionalPropertyTypes: false` | optional properties (like `goal?`) may also be explicitly set to `undefined`. We keep this *off* deliberately: JSON files parsed with `JSON.parse` routinely carry absent-or-undefined fields, and strict JSON interop beats an exotic extra check here |
| `forceConsistentCasingInFileNames: true` | `Types.ts` and `types.ts` are different files on case-sensitive systems (Linux) and the same file on Windows; this flag makes the mismatch an error everywhere, so imports never break only on a teammate's Mac |
| `skipLibCheck: true` | do not re-type-check the type definitions of dependencies. Pragmatic speed win; your own code is still checked fully |
| `declaration: true` | also emit `.d.ts` files — type descriptions of your compiled code. The website project imports the planner later, and these files are what let it do so with full type safety |
| `sourceMap: false` | do not emit source maps (files that map compiled output back to source lines for debugging). We debug the TypeScript directly in this series, so we keep `dist/` minimal |
| `include` | the two globs of files to compile: everything under `src/` and `test/`. `test/planner.test.ts` does not exist yet — a glob may match nothing as long as some other glob matches, and `src/**/*.ts` starts matching in Step 3 |

The `strict` family, since one word switches on all of these:

| Strict sub-rule | The mistake it catches |
| --- | --- |
| `noImplicitAny` | values whose type TypeScript cannot infer — you must say what they are |
| `strictNullChecks` | using a possibly-missing value (`undefined`, `null`) as if it were always there |
| `strictFunctionTypes` | passing a function that accepts fewer capabilities than the caller will provide |
| `strictBindCallApply` | misusing `bind` / `call` / `apply` argument lists |
| `alwaysStrict` | emits JavaScript in strict mode, unlocking engine-level checks too |
| `noImplicitThis` | a lone `this` keyword whose meaning TypeScript cannot determine |
| `useUnknownInCatchVariables` | forces you to check *what* you caught before using it (Part 2's error handling leans on this) |

**4. The Verification** — first confirm the compiler npm just installed runs, then check the config is syntactically valid. `npx` is npm's tool for running executables that live in a project's `node_modules` — `npx tsc` runs *this project's* TypeScript, not whatever might be installed globally, which keeps every reader of this series on the same compiler version:

```bash
npx tsc --version
```

Expected output (the caret range in Step 1 means any 5.x at or above 5.7.2 is acceptable; this series was verified on 5.9.3):

```text
Version 5.9.3
```

```bash
npx tsc --noEmit
```

At this moment this command *fails on purpose* — there are no `.ts` files yet, and the compiler says so:

```text
error TS18003: No inputs were found in config file '/home/you/code/stronger-after-40/tutorials/planner/tsconfig.json'. Specified 'include' paths were '["src/**/*.ts","test/**/*.ts"]' and 'exclude' paths were '[]'.
```

That error is the config working correctly: it is looking for the files you have not created yet. The path prefix will show *your* project location. Step 3 makes this exact command go quiet — permanently.

Troubleshooting: `npx tsc: command not found` means Step 1's `npm install` did not run or was run in a different folder — `npx` finds executables only inside the current project's `node_modules`. If the JSON above triggers a parse error mentioning comments, you pasted a stray comment into the file; unlike `tsconfig`'s tolerant reader, this tutorial's copy-paste blocks are already comment-free, so compare byte for byte.

## Step 3: `src/types.ts` — the Shared Vocabulary

**1. The Target** — create `tutorials/planner/src/types.ts`: one file defining every concept the planner will ever mention — disciplines, days, sessions, week plans, issues, protein inputs and outputs, and the one error type the whole toolkit throws.

**2. The Concept** — the deepest idea in this part is in the file's first comment: every other file imports from here so concepts stay consistent with the book and the website. In a fitness context this is the *exercise library* principle: the book says "Band/Towel Row," the website's library entry is titled "Band/Towel Row," and the planner's type says `"strength"` — one name, everywhere, or the ecosystem starts contradicting itself. A shared types file is how code enforces that consistency. Three building blocks carry it, and each deserves a proper introduction before you read the code:

**Building block one: `as const` arrays.** A plain array of strings in TypeScript is typed as `string[]` — "an array of strings" — which is far too loose for a fixed vocabulary: the compiler would happily accept `"Strenth"` inside a `string[]`. The fix is `as const`, the *const assertion*: it freezes the array into a **readonly tuple** — TypeScript's name for an array with a fixed length and a fixed type at each position. Compare the two worlds:

```ts
// Without as const: the type is just "array of strings" — anything sneaks in.
const DAYS_LOOSE: string[] = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const dayLoose: string = DAYS_LOOSE[3];          // type: string — could be anything

// With as const: a frozen tuple, each slot remembers its exact literal.
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
const dayTight: "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun" = DAYS[3];
```

`DAYS_LOOSE` promises "some strings." `DAYS` promises "exactly these seven strings, in this order, and nobody may push or splice new ones in" (readonly means mutation is a compile error). That is why `DISCIPLINES` and `DAYS` are const arrays: they are not merely data, they are the *definition* of the vocabulary, and the frozen form is what lets the type system derive the vocabulary mechanically.

**Building block two: union types derived from the arrays.** TypeScript can compute a type *from* a value. `typeof DAYS` is the type of the array itself; indexing that type with `[number]` collects the type of every element into one union — a union type is "a value that is exactly one of several allowed literals." Diagrammed:

```text
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
                  |
                  |  (typeof DAYS)[number]   — "the type of any element of DAYS"
                  v
type Day = "Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun";
```

The payoff is single-sourcing: add a day or a discipline to the array and every type derived from it updates everywhere at once — there is no second list to forget. `type Discipline` works identically over the nine disciplines, so `day` and `discipline` fields become values the compiler checks against the book's vocabulary, not free-text strings. A `"Strenth"` typo is now a red squiggle before the file is even saved.

**Building block three: interfaces as contracts.** An **interface** is a named shape describing what a value must contain: which fields, of which types, and which are optional (the `?` suffix). Call it a contract in the legal sense: any object claiming to be a `Session` must provide exactly what `Session` demands, or the compiler rejects the claim at the place the claim is made — not three modules away where the missing field explodes. Interfaces document themselves (hover a name in an editor and the contract appears) and they compose: `WeekPlan` referencing `Session[]` means "a name plus a list of sessions, each already contract-checked."

**The special case: `ValidationError` as a class.** Everything above is *data* — shapes that describe values. The error is different: it is a thing the program *throws* at runtime when outside data (CLI flags, JSON files) breaks a contract the compiler could not see. It is a class — JavaScript's blueprint for objects with behavior — extending the built-in `Error`, so it carries a stack trace and works with `try`/`catch`. Two deliberate design decisions live in it. First, it has an explicit `field` property: when validation fails, the error names the exact input that failed (`"weight"`, `"goal"`, `"mealsPerDay"`), so Part 4's CLI can print *point-at-the-problem* messages instead of generic complaints. Second, the `field` is declared as a plain class field and assigned inside the constructor, rather than using TypeScript's shorthand **parameter property** (`constructor(public field: string)`). That shorthand is TypeScript-only sugar: Node 22's *type-stripping mode* (running `.ts` files directly by deleting the type annotations) removes types but does not transform that sugar, so code relying on it behaves differently under different runners. The plain field costs one extra line and keeps the class identical under every engine — for a safety tool, boring and portable wins.

**3. The Implementation** — create the file `tutorials/planner/src/types.ts` with exactly this content:

```ts
// Shared vocabulary for the Stronger After 40 planner.
// Every other file imports from here so concepts stay consistent
// with the book (Part I–III) and the website (src/lib/planner.ts).

/** The movement disciplines used across the book's weekly blueprint. */
export const DISCIPLINES = [
  "strength",
  "walking",
  "jogging",
  "hiit",
  "yoga",
  "kickboxing",
  "mobility",
  "balance",
  "rest",
] as const;
export type Discipline = (typeof DISCIPLINES)[number];

/** Short day codes used in every WeekPlan JSON file. */
export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
export type Day = (typeof DAYS)[number];

/** "easy" maps to conversational Zone 2 effort; "hard" maps to HIIT-style effort. */
export type Intensity = "easy" | "hard";

export interface Session {
  day: Day;
  title: string;
  discipline: Discipline;
  minutes: number;
  intensity: Intensity;
}

export interface WeekPlan {
  name: string;
  sessions: Session[];
}

export type Severity = "error" | "warning" | "info";

export interface Issue {
  severity: Severity;
  /** Stable machine-readable code, e.g. "E_STRENGTH_CONSECUTIVE". */
  code: string;
  message: string;
  day?: Day;
}

export interface WeekSummary {
  totalMinutes: number;
  hardMinutes: number;
  easyMinutes: number;
  hardShare: number; // 0..1 — the share of hard minutes (80/20 rule)
  strengthSessions: number;
  aerobicMinutes: number; // walking + jogging + hiit + kickboxing
  perDiscipline: Record<Discipline, number>;
}

/** Protein goal presets — mirrors Chapter 7 of the book. */
export const PROTEIN_GOALS = ["maintain", "fat-loss", "strength-gain"] as const;
export type ProteinGoal = (typeof PROTEIN_GOALS)[number];

export interface ProteinInput {
  /** Body weight; unit decides how it is read. */
  weight: number;
  unit: "kg" | "lb";
  /** Protein goal preset. Default: "maintain". */
  goal?: ProteinGoal;
  /** Meals per day used to spread the daily target. Default: 3. */
  mealsPerDay?: number;
}

export interface ProteinTargets {
  weightKg: number;
  /** Grams of protein per kilogram of body weight, lower bound. */
  minGramsPerKg: number;
  /** Grams of protein per kilogram of body weight, upper bound. */
  maxGramsPerKg: number;
  minGramsPerDay: number;
  maxGramsPerDay: number;
  /** Practical per-meal aim, rounded to 5 g (the 25–40 g rule from the book). */
  perMealGrams: number;
  mealsPerDay: number;
  goal: ProteinGoal;
  notes: string[];
}

/** Thrown when user input or a JSON plan fails structural validation. */
export class ValidationError extends Error {
  readonly field: string;
  // Declared explicitly: constructor parameter properties are not supported
  // by Node's type-stripping mode, and a plain field keeps engines aligned.
  constructor(message: string, field: string) {
    super(message);
    this.name = "ValidationError";
    this.field = field;
  }
}
```

A guided tour of what you just wrote, top to bottom:

- `DISCIPLINES` covers every movement category the book's blueprint uses, including `"rest"` — a rest day is a programmed part of the week, not the absence of a program. Each is exactly one word, lowercase, machine-friendly.
- `Session` is one training entry: which `day`, a human-readable `title` (like "30-Min Full-Body Strength (Track A)"), the `discipline`, the `minutes`, and the `intensity` — the `"easy"`/`"hard"` scale that carries the traffic-light joint rule from Part 0.
- `WeekPlan` is the JSON shape Part 3 will parse from fixture files: a `name` and a list of `sessions`.
- `Severity` and `Issue` define the reporting vocabulary: an `Issue` has a `severity` (how bad), a stable `code` (a machine-readable constant like `E_STRENGTH_CONSECUTIVE`, so tests and the website can react without parsing English), a `message` (the human sentence), and an optional `day` (where in the week it happened).
- `WeekSummary` is the numeric portrait of a week the validator computes: total, hard, and easy minutes; `hardShare` (a number from 0 to 1 that the 80/20 rule is judged against); `strengthSessions` (the non-consecutive rule needs the count and the days); `aerobicMinutes` (walking plus jogging plus HIIT plus kickboxing — the ~150-minute rule); and `perDiscipline`, a `Record<Discipline, number>` — TypeScript's "an object with exactly one entry per key" — guaranteeing one minute-count per discipline, no more, no fewer.
- `ProteinInput` and `ProteinTargets` are Part 2's contract: what goes in (weight, unit, optional goal and meal count) and what comes out (the per-kilogram range, the daily range, the per-meal aim, the chosen goal, and the coach-style `notes`). The optional `goal?` and `mealsPerDay?` encode the book's own defaults: maintain, and 3 meals.
- `ValidationError` closes the file as the toolkit's one deliberate runtime failure type.

**4. The Verification** — the milestone moment. Ask the compiler to check the project without emitting files (`--noEmit` means "check, do not write JavaScript"):

```bash
npx tsc --noEmit
```

Expected output — *nothing*. A clean type check prints no output at all:

```text
```

Silence is the success signal, and you can prove the exit code (the number a program returns to the shell — 0 means success) is 0:

```bash
echo $?
```

Expected output:

```text
0
```

Re-confirm the Node floor from Part 0 (any v22 or newer is fine; the series was verified on v22 and on v24):

```bash
node --version
```

Expected output:

```text
v22.14.0
```

As a bonus confidence check, compile for real and peek at the runtime values the compiler emitted — proof that `as const` arrays survive into plain JavaScript:

```bash
npm run build
```

Expected output (npm prints the script name before running it; the compiler itself is silent on success):

```text
> @stronger-after-40/planner@1.0.0 build
> tsc -p tsconfig.json
```

```bash
node --input-type=module -e "import {DAYS} from './dist/src/types.js'; console.log(DAYS.join(' | '));"
```

Expected output:

```text
Mon | Tue | Wed | Thu | Fri | Sat | Sun
```

Troubleshooting: if `npx tsc --noEmit` reports `error TS18003: No inputs were found`, you are in the wrong directory or `src/types.ts` is missing — run `ls src` to confirm. If it reports `Cannot find name 'console'`, `@types/node` was not installed — re-run `npm install`. If your editor shows red squiggles on `process` or `console` but the terminal check passes, the editor has not picked up `node_modules` yet — the "TypeScript: Restart TS Server" command in VS Code clears it. And if the bonus check prints nothing, make sure the `npm run build` before it succeeded: the runtime check imports the *compiled* file in `dist/`, not the TypeScript source.

## Troubleshooting Digest

- **`npx tsc` says `command not found` or tries to download something.** `npm install` was skipped or run elsewhere. `npx` looks in the current project's `node_modules/.bin` first; with TypeScript installed there, it runs instantly and offline.
- **`error TS18003: No inputs were found in config file`.** The `include` globs matched nothing. Either you are not inside `tutorials/planner`, or `src/types.ts` does not exist yet. This is also *expected* between Steps 2 and 3.
- **`error TS5058: The specified path does not exist` or strange config complaints.** A typo in `tsconfig.json` — most often a missing comma between flags. Compare with the Step 2 block.
- **`error TS2835: Relative import paths need explicit file extensions`.** A preview of Part 2's world, worth meeting early: under `NodeNext` with `"type": "module"`, imports must be written as `"./types.js"` — with the extension — because the compiler does not rewrite import paths when emitting, and Node's module loader requires real files in real places. The `.ts` you write imports its sibling as `.js`, the name of the *emitted* file.
- **Editor errors but terminal passes (or vice versa).** The editor and the terminal can disagree about which TypeScript and which `node_modules` they use. The terminal is the truth in this series; in VS Code, run the command "TypeScript: Select TypeScript Version" and pick "Use Workspace Version" to align them.

## Deep Dive & Reference

### Trade-off analysis: the decisions inside this part

- **`strict: true` versus a gentler compiler.** Strict mode rejects some code that would actually work at runtime — the compiler refuses `sessions[0]` without an existence check, for instance, even though in many weeks the list is not empty. The trade: a little more code (existence checks) in exchange for the compiler proving that no unchecked absence ever reaches the math. For a tool whose output is health advice, the asymmetry is total: extra checks cost minutes, a wrong verdict costs trust.
- **`as const` arrays versus enums.** TypeScript's `enum` keyword also creates a fixed set of values, and it is the first thing many tutorials reach for. We chose const arrays for three reasons. One: single-sourcing — the array is real runtime data (Part 2 iterates `PROTEIN_GOALS` to build an error message) *and* the type source, while an enum duplicates vocabulary into a second construct. Two: erasability — enums are one of the few TypeScript features that compile into real generated code, which Node's type-stripping runner cannot handle; const assertions are pure annotations that strip away cleanly. Three: JSON round-tripping — the strings in the array are exactly the strings allowed in the fixture files, with no `.valueOf()` conversions anywhere.
- **One shared `types.ts` versus types scattered per module.** Scattered types colocate nicely but invite two definitions of "a session" to exist; the shared file makes drift impossible by construction and mirrors the book's own glossary. The cost is that `types.ts` must stay dependency-free (it imports nothing), which is a healthy constraint: vocabulary should never depend on implementation.
- **Explicit `field` on `ValidationError` versus generic error objects.** A plain `throw new Error("bad weight")` would be fewer lines. The class with a typed `field` buys three things: `instanceof ValidationError` checks in `catch` blocks (Part 2), machine-addressable errors for the CLI (Part 4), and a place for tests to assert *which* input was rejected (Part 5). Structure at the failure point is what makes graceful handling possible downstream.
- **`declaration: true` today, consumed by the website tomorrow.** Emitting `.d.ts` files now costs nothing at runtime and means the website team can later `import { calculateProteinTargets } from "@stronger-after-40/planner"` with every type checked — the ecosystem's one-implementation promise, kept by the compiler instead of by good intentions.

### Reference: npm scripts of the planner

| Script | Command it runs | Purpose | Usable from |
| --- | --- | --- | --- |
| `npm run build` | `tsc -p tsconfig.json` | compile `src/` and `test/` into `dist/` with declarations | Part 1 |
| `npm test` | build, then `node --test dist/test/planner.test.js` | run the test suite with Node's built-in runner | Part 5 |
| `npm run cli` | build, then `node dist/src/cli.js` | run the CLI with whatever arguments follow `--` | Part 4 |
| `npm run demo` | build, then three chained CLI calls | the one-command tour: protein, valid week, overloaded week | Part 4 |
| `npx tsc --noEmit` | (direct) | type-check without emitting; the fast "is everything still consistent?" command | Part 1 |

### Reference: the files this part created

| File | Lines of consequence | What it decides forever |
| --- | --- | --- |
| `package.json` | 18 | module format (ESM), Node floor (22+), the four canonical scripts, the exact compiler and type versions |
| `tsconfig.json` | 22 | strictness level, output layout (`dist/` mirrors the source tree), what gets compiled |
| `src/types.ts` | 90-ish | the planner's entire vocabulary: disciplines, days, sessions, weeks, issues, protein contracts, and the one error class |

## Where we go next

The project now has a manifest, a compiler contract, and a vocabulary — and the compiler proves it, silently and in under a second. Next, you give the vocabulary its first *behavior*: [Part 2: The Protein Calculator](./part-02-protein-calculator.md) builds `src/protein.ts`, where the book's Chapter 7 numbers become pure, deterministic functions — unit conversion, goal-based ranges, honest 5-gram rounding, and the first real uses of `ValidationError`. If you want to revisit how the pieces fit together, [Part 0: Introduction & Blueprint Orientation](./part-00-introduction.md) has the full map.

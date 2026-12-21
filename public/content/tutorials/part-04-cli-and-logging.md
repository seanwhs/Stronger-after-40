# Part 4: The CLI, Logging & Exit Codes

Status: Completed [Parts 0-3] | Active: [Part 4] | Next: [Part 5]

Part 3 built the planner's engine — `parseWeekPlan`, `validateWeekPlan` and `summarizeWeek`, pure functions with no face. A library with no face is a wonderful thing for programmers and a useless thing for everyone else, and this series has bigger plans than pleasing programmers. Today the toolkit gets the simplest possible user interface, one built into every operating system on Earth: a **command-line interface (CLI)** — a program you start by typing its name and some arguments, which answers by printing text and leaving behind a number. Text out, number behind. That tiny surface is why CLIs refuse to die: they can be typed by a human in a hurry, chained by a script, run by a cron job, and executed unattended by a build pipeline — all with the same code and zero clicks.

By the end of this part you will have two new files: `src/logger.ts`, a tiny leveled logger that writes timestamped lines to **stderr** so the tool's actual output (stdout) stays clean for piping; and `src/cli.ts`, a dependency-free command dispatcher with three commands (`protein`, `validate`, `summary`), flag parsing written by hand, and a small but real **exit-code contract** — `0` ok, `1` validation findings with errors, `2` usage error, `3` unreadable file. The zero-dependency part is a philosophy statement, not a shortcut: parsing `process.argv` by hand is a genuinely good teaching exercise, and an empty `dependencies` block means nothing in your supply chain can break, shrink or surprise you. Part 1 installed exactly two dev tools — `typescript` and `@types/node` — and that is all this project will ever need.

## Concept: Why the Library Needs a Face

The CLI grows around three **commands** — the words that pick what the tool does — and each command is a thin face over an engine you already built:

| Command | Job | Engine it calls |
| ------- | --- | --------------- |
| `protein` | Print daily and per-meal protein targets | `calculateProteinTargets` (Part 2) |
| `validate` | Check a week-plan JSON against the book's rules | `parseWeekPlan` + `validateWeekPlan` (Part 3) |
| `summary` | Print the weekly numbers table | `summarizeWeek` (Part 3) |

Each command takes its own **flags** — the `--weight 161`, `--plan somefile.json` style name/value pairs you have seen in tools like `git --version` or `npm install --save`. Designing the flags *is* designing the user interface: `--plan` names a file because validate and summary both need one; `--weight` and `--unit` travel together because humans think in pounds but the book's formulas think in kilograms; `--goal` gets a default (`maintain`) because the tool should be useful with one argument typed. One vocabulary note before we continue, because it confuses everyone at first: we run our tool through npm as `npm run cli -- validate --plan …`, and that lone `--` is npm's separator meaning "everything after this belongs to *our* script, not to npm." Without it, npm keeps `--help`-style flags for itself. We will hit this live in the troubleshooting digest; for now, memorize the pattern: **`npm run cli -- <command> <flags>`**.

## Concept: Two Streams — stdout for Data, stderr for Logs

Every command-line process, everywhere, on every OS, has two output conveyor belts attached, called **streams**, and both land in your terminal by default — which is exactly why so few people ever learn they are different:

```text
                    ┌──────────────────────────────────────────────┐
 planner validate   │  stdout  →  the report (data)                │ → terminal,
 --plan week.json   │            findings, summaries, targets      │   or the NEXT
                    │                                              │   command in
                    │  stderr  →  the log (noise)                  │ → a pipe, a
                    │            timestamps, levels, chatter       │   file, the void
                    └──────────────────────────────────────────────┘
```

**stdout** (standard output) carries the *product* — what the user asked for. For `validate`, that is the findings report; for `summary`, the numbers table. It is the stream pipes carry forward. **stderr** (standard error) carries *everything else* — progress notes, machinery chatter, log lines. It reaches the terminal too, so humans still see it, but it does **not** travel through a pipe. (A third stream, **stdin** — standard input, what a pipe delivers *into* a program — exists, but this CLI never reads it; we mention it only so the map in your head is complete.)

Why does the split matter *here*? Because a CLI that mixes logs into stdout poisons its own product. Watch what breaks: you want to filter the summary with another tool via a **pipe** (the `|`, which sends stdout of the left command into stdin of the right one) — `planner summary --plan week.json | grep strength`. If our log lines rode stdout, `grep` would receive timestamped chatter mixed into the table and the automation would be broken. With the split done right, stdout contains *only* data, and logging can be as chatty as it wants. This is the convention every serious tool follows (`git`, `curl`, `docker`, `tsc`), and it is why our logger in Step 1 writes with `process.stderr.write` rather than `console.log`. The analogy that sticks: stdout is the **waiter** bringing your actual order to the table; stderr is the **kitchen radio** — orders, timers, banter. You hear both in the dining room, but only the plate goes to the customer, and only the plate can be photographed and forwarded. In Step 3 we will take exactly that photograph: run the CLI with `2>/dev/null` (stderr into the void) and watch the report arrive alone and intact.

## Concept: Log Levels — A Volume Knob, Not a Switch

If we write log lines at all, we immediately face: *which* lines, *when*? Debugging wants every gory detail; daily use wants a one-line confirmation; a cron job wants nothing but failures. The standard answer is **log levels** — every message carries a label saying how urgent it is, and the process holds a single knob saying how urgent a message must be before it is worth printing. Our logger uses the industry-standard five levels, ordered quietest-to-loudest:

| Level | Number | Reads as | Example |
| ----- | ------ | -------- | ------- |
| `debug` | 10 | "for the curious developer" | (reserved for future deep detail) |
| `info`  | 20 | "normal operation, worth one line" | `validating "Beginner Week" — 7 sessions` |
| `warn`  | 30 | "something looks off, but we carried on" | (unused by the CLI today) |
| `error` | 40 | "something failed" | `cannot read plan file: missing.json` |
| `silent`| ∞  | "print no logs at all" | — |

The numbers are not decoration — they make the knob a simple comparison. The process picks a **threshold** level; the logger prints a message only if the message's number is greater than or equal to the threshold's number. Run at `info` (the default), a `debug` message (10 < 20) is swallowed while `error` (40 ≥ 20) prints; run at `silent`, the threshold is infinity and nothing survives. That is why the logger's core is literally `if (LEVELS[minLevel] < threshold) return;`.

Two habits in this design are worth copying into every project you ever build. First, **one level per process, chosen at startup**: our CLI sets it from the `--verbose` flag or the `LOG_LEVEL` **environment variable** (a name→value string the shell passes to every program it starts — you may have met `PATH`). Today `--verbose` turns the knob to `debug` even though this build logs nothing at `debug` level; the wiring exists so your future debugging sessions only need to flip a flag, not restructure code. Second, **every line is timestamped and prefixed** (`2026-…Z [planner] INFO …`): the ISO timestamp is UTC — the trailing `Z` means "Zulu"/UTC, so the log always speaks UTC whatever your local clock says — and it sorts correctly as plain text; the `[planner]` prefix means that if this log ever lands in a file beside other tools' logs, `grep '\[planner\]'` finds our lines instantly. Cheap to write, priceless at 2am.

## Concept: argv as a Tiny State Machine

When you run `npm run cli -- validate --plan fixtures/beginner-week.json`, Node ultimately starts our program with an array of strings — `process.argv` (argv = "argument vector", vector being old-speak for list):

```text
process.argv = [ "node", "…/dist/src/cli.js", "validate", "--plan", "fixtures/beginner-week.json" ]
                  argv[0]        argv[1]                  argv[2]      argv[3]   argv[4]
```

The first two entries describe *how node was invoked* (the interpreter, the script) — never interesting to us, so the very first line of parsing is `process.argv.slice(2)`: "give me everything from index 2 onward." What remains is the user's actual words: `["validate", "--plan", "fixtures/beginner-week.json"]`. The classic beginner answer for turning that into meaning is regex soup or string splitting — brittle and unreadable. The classic *engineering* answer is a **state machine**: walk the tokens left to right, and let where-you-are decide what the next token means. Ours has exactly two states:

```text
        ┌────────────────────── looking for meaning ───────────────────────┐
        │                                                                  │
 token: "--plan"                  token: "fixtures/…json"                │
   → remember flag name                 → if the previous token was      │
     → switch to state:                     a flag expecting a value,     │
       "expecting flag value"               attach it; else it is the     │
                                            COMMAND (first bare word      │
                                            wins, later ones are ignored) │
   ─────────────────────────── loop until tokens run out ─────────────────┘
```

Concretely, the parser's rules are: `--help`/`-h`, `--version` and `--verbose` are **known switches** remembered as `flags.set("help", "true")`-style entries that never consume the next token; any other `--something` starts a **flag** — if the *next* token exists and does not begin with `--`, it is this flag's value and both tokens are consumed (`--plan fixtures/x.json` → `plan = fixtures/x.json`), and if the next token is another flag or nothing, the flag is remembered with an empty string, which later becomes "missing required flag" rather than a crash; and the first bare token (no `--` prefix) becomes the **command** — `validate` — with later bare tokens politely ignored. Everything lands in a `Map<string, string>` called `flags` (a Map is JavaScript's proper key→value dictionary) plus one `command` string. When you read the real code you will find a 20-line `for` loop; the state machine is not ceremony, it is an accurate description of the loop's two moods — and naming it means the edge cases (a flag at the end with no value, a flag followed immediately by another flag) have obvious right answers instead of accidental ones.

## Concept: Exit Codes — A Contract With Every Shell

Here is the quiet superpower of CLI programs: when a process finishes, it leaves behind one integer — its **exit code** (also "exit status"). The terminal usually hides it, but every script, scheduler and CI pipeline alive reads it: in `bash`, the special variable `$?` holds the previous command's code, `&&` runs the next command only if the code was 0, and `||` runs it only if it was not. Exit codes are how machines ask "did that work?" without parsing a single line of text. A thoughtful CLI therefore treats its exit codes as a **published contract**, like the rule codes from Part 3 — and here is the planner's, straight from the top of `src/cli.ts`:

| Code | Meaning | Triggered by |
| ---- | ------- | ------------ |
| `0` | Success. | `protein` and `summary` computed and printed; `validate` passed or produced findings **without errors**; `--version`; `--help` when a command was also given. |
| `1` | The input was structurally fine but **failed safety validation** — at least one `error`-severity finding. | `validate` on a plan like `overloaded-week.json`. |
| `2` | **Usage error** — the human asked wrongly. | Unknown command; missing required flag; a `ValidationError` from the Part 2/3 engines (bad `--weight`, bad goal, malformed JSON); `--help` with no command (no command *is* a usage error — the help text is printed to be helpful, but the code still says 2). |
| `3` | The **plan file could not be read** — wrong path, missing file, permission denied. | `validate --plan missing.json`. |

Notice the split between 1, 2 and 3 — it is Part 3's layering showing up in shell-facing clothing. A plan that parses but breaks rules is **exit 1**: the *plan* is the problem, fix the plan. A mistyped flag or corrupt JSON is **exit 2**: the *request* is the problem, fix the invocation. An unreadable file is **exit 3**: the *environment* is the problem, fix the path. Three different ailments, three different numbers, so a script can tell them apart with arithmetic instead of grep. The wiring inside `main()` follows this map:

```text
 parse argv ──► --version? ── print, exit 0
     │
     ├─► --help or no command? ── print HELP, exit 2 (0 only if a command was given too)
     │
     ├─► dispatch to protein / validate / summary inside try { … }
     │        └── success ── print result, exit 0 (or 1 if validate found errors)
     │
     └── catch, in strict order:
            ValidationError?      ── log it, print usage hint, exit 2
            code === ENOENT_USER? ── log it, exit 3
            anything else?        ── log full stack, exit 2
```

One deliberate detail to appreciate: the file-read failure is *renamed* before it is thrown. Node's own missing-file error carries the code `ENOENT` (an old Unix name: "Error NO ENTry"); we wrap it in a fresh error with code `ENOENT_USER`, because in the catch block we want a *promise-grade* distinction between "a file we were told to read is missing" (exit 3) and any other unexpected disaster — owning the string `ENOENT_USER` means the check can never be fooled by some deeper library's unrelated `ENOENT`. And note the exit code for a *warnings-only* validation run: `0`. The plan is legal; advice is not failure. Only `error`-severity findings flip the exit to 1 — exactly the severity semantics we set in stone in Part 3. This is what "severity is a promise" looks like end to end.

## Step 1: `src/logger.ts` — the stderr voice

1. **The Target** — create `tutorials/planner/src/logger.ts` (~55 lines): the five log levels with numeric weights, a `parseLogLevel` helper that turns junk into a sane default, and `createLogger`, which returns an object with `debug/info/warn/error` methods. After this step, `npm run build` must succeed and a scratch script must demonstrate the threshold behavior live.

2. **The Concept** — two small-but-important choices in the implementation deserve naming before you paste. First, the logger writes with `process.stderr.write(...)` instead of `console.error`: both can reach stderr, but `console.*` methods run arguments through Node's *inspector* (formatting objects, joining with spaces) — behavior we do not want to inherit; we want byte-exact control of the line format (`timestamp [prefix] LEVEL message`). Second, the logger appends its own `\n` (newline), because `process.stderr.write` does *not* add one for you — a logger that forgot this would print all its lines run together into one long worm. Also notice what the logger *never* takes as an argument: file contents, absolute paths, anything user-shaped beyond a plan's name and session count. That is the secret-hygiene habit from the header comment in action — logs get pasted into bug reports and screenshots, and the data they must never contain is other people's data. (We return to this in Part 5's hardening checklist.)

3. **The Implementation** — create the file `tutorials/planner/src/logger.ts` with exactly this content:

```ts
// Tiny leveled logger. Engineering habits from the tutorial series:
// - logs go to stderr so CLI stdout stays pipe-friendly
// - one level per process, set by --verbose / LOG_LEVEL
// - never log secrets or absolute user paths more than necessary

export type LogLevel = "debug" | "info" | "warn" | "error" | "silent";

const LEVELS: Record<Exclude<LogLevel, "silent">, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

export interface LoggerOptions {
  level?: LogLevel;
  /** Prefix for every line, e.g. "planner". */
  prefix?: string;
}

export interface Logger {
  debug(message: string): void;
  info(message: string): void;
  warn(message: string): void;
  error(message: string): void;
  readonly level: LogLevel;
}

export function parseLogLevel(raw: string | undefined): LogLevel {
  const value = (raw ?? "info").toLowerCase();
  if (value === "debug" || value === "info" || value === "warn" || value === "error" || value === "silent") {
    return value;
  }
  return "info";
}

export function createLogger(options: LoggerOptions = {}): Logger {
  const level = options.level ?? "info";
  const prefix = options.prefix ?? "planner";
  const threshold = level === "silent" ? Number.POSITIVE_INFINITY : LEVELS[level];

  function write(minLevel: Exclude<LogLevel, "silent">, message: string): void {
    if (LEVELS[minLevel] < threshold) return;
    const stamp = new Date().toISOString();
    process.stderr.write(`${stamp} [${prefix}] ${minLevel.toUpperCase()} ${message}\n`);
  }

  return {
    level,
    debug: (m) => write("debug", m),
    info: (m) => write("info", m),
    warn: (m) => write("warn", m),
    error: (m) => write("error", m),
  };
}
```

   Walking the details in order: `Exclude<LogLevel, "silent">` is a TypeScript **utility type** — "the LogLevel union minus silent" — which exists because `silent` has no number; it becomes `Number.POSITIVE_INFINITY` (larger than every number, so nothing prints) and no message can ever *be* silent-level. `parseLogLevel(raw ?? "info")` uses `??` (nullish coalescing: "use the left value unless it is `null` or `undefined`"), lowercases, and whitelists — junk like `"WAT"` becomes `"info"` rather than a crash, because logs must never be the thing that breaks the program. And `createLogger` closes over `level`, `prefix` and `threshold`, with the four returned methods all funneling into one `write` — one place owns the line format, forever.

4. **The Verification** — build, then hear the logger speak. From `tutorials/planner`:

```bash
npm run build
```

   Expected output (banner, then silence):

```text
> @stronger-after-40/planner@1.0.0 build
> tsc -p tsconfig.json
```

   Then create the file `tutorials/planner/scratch-logger.mjs` with exactly this content:

```js
// scratch-logger.mjs — temporary Part 4 check: hear the logger's levels.
// Delete this file after running it.
import { createLogger } from "./dist/src/logger.js";

const log = createLogger({ level: "info", prefix: "planner" });
log.info("hello from the logger");
log.debug("you will not see this at info level");
log.error("something went wrong");
```

   Run it with `node scratch-logger.mjs`. Expected output — two log lines, and *nothing else*:

```text
2026-12-21T01:02:20.986Z [planner] INFO hello from the logger
2026-12-21T01:02:20.988Z [planner] ERROR something went wrong
```

   Your timestamps will differ — they are real times; the format must match (`ISO timestamp, space, [planner], space, LEVEL, space, message`). Read the demonstration honestly: you called `debug` *and* it stayed silent, because 10 < 20 — the threshold did its job — while the error (40 ≥ 20) sailed through. Now prove where the lines *went*:

```bash
node scratch-logger.mjs 1>/dev/null
```

   Expected output: the same two lines, still visible — proving they never rode stdout. (`1>/dev/null` sends stdout into `/dev/null`, the Unix void: writes go in, nothing comes out.) Then clean up with `rm scratch-logger.mjs`. Troubleshooting tips: nothing prints at all — check that you did not call `log.debug` only; at the default `info` level debug lines are *correctly* invisible. `ERR_MODULE_NOT_FOUND … dist/src/logger.js` — run `npm run build` first; the scratch script imports the compiled output, exactly like Part 3's scratch check. Two lines glued into one — the `\n` is missing from the template string; the logger must append it itself.

## Step 2: `src/cli.ts` — the face and the contract

1. **The Target** — create `tutorials/planner/src/cli.ts` (~200 lines): the HELP text, the argv state machine, the three commands, the issue formatter, the file-reading wrapper, and the exit-code mapping. After this step, every command in the HELP text must run and exit with the documented code.

2. **The Concept** — the file has six stations, top to bottom, and each station makes a promise. (1) The **header comment and HELP text** document the exit codes right where maintainers will read them; `HELP` is a template string ending in `.trim()` (chopping the leading/trailing newlines) so printing it is a one-liner. (2) **`parseArgs`** is the two-state argv machine from the concept section, returning `{ command, flags }`. (3) **`requireFlag`** fetches a flag and throws a `ValidationError` with `field: "--plan"` if it is missing or empty — note the elegance: Part 1's exception type is *reused for flag problems*, so one error type, one catch block, one exit code (2) for every "the human asked wrongly" situation. (4) **`formatIssues`** turns each `Issue` into one printed block: an icon (`✗` error, `!` warning, `·` info), the severity in capitals, the stable code, an optional `(Day)` tag, then the message indented five spaces — icons are one visual character each so the report scans like a checklist, and the indentation pairs each explanation with its finding. (5) **`readPlanFile`** is the boundary where disk meets engine: `readFile` (from `node:fs/promises`, the promise-based file API) → `JSON.parse` → `parseWeekPlan`; read failures are re-thrown as `ENOENT_USER` (exit 3), JSON syntax failures are re-thrown as `ValidationError` (exit 2), and structural failures fall straight out of Part 3's parser as `ValidationError` (exit 2). (6) **`main()` and the catch ladder** dispatch, print, exit; and if anything throws, three questions in strict order: Is it a `ValidationError`? Is it `ENOENT_USER`? Anything else (log the full stack, exit 2). The order matters because the more specific checks must win over the fallback.

   Two TypeScript details deserve their own sentence each. `exitWith(code: number): never` — the `never` return type tells the compiler "this call ends everything", which is why the `switch` needs no `break`s and TypeScript can prove every path exits or throws. And the file ends with bare `await main();` — **top-level await**, legal in ES modules, letting the entry point be six characters instead of a `.then()` pyramid.

3. **The Implementation** — create the file `tutorials/planner/src/cli.ts` with exactly this content:

```ts
// The planner CLI — the command-line face of the Stronger After 40 toolkit.
//
// Exit codes (a small but real engineering contract):
//   0  success
//   1  the plan (or input) was structurally fine but failed safety validation
//   2  usage error — bad flags or malformed JSON
//   3  file could not be read
//
// This file is deliberately dependency-free: process.argv parsing is a
// teaching exercise in itself (see tutorials/part-04-cli-and-logging.md).

import { readFile } from "node:fs/promises";
import { calculateProteinTargets } from "./protein.js";
import { parseWeekPlan, summarizeWeek, validateWeekPlan } from "./schedule.js";
import { createLogger, parseLogLevel } from "./logger.js";
import { ValidationError, type Issue, type WeekPlan } from "./types.js";

const VERSION = "1.0.0";

const HELP = `
planner — Stronger After 40 weekly training toolkit

USAGE
  planner protein --weight <kg|lb value> [--unit kg|lb] [--goal maintain|fat-loss|strength-gain] [--meals 3]
  planner validate --plan <file.json>
  planner summary  --plan <file.json>
  planner --help | --version

EXAMPLES
  planner protein --weight 161 --unit lb --goal fat-loss
  planner validate --plan fixtures/beginner-week.json

EXIT CODES
  0 ok   1 validation issues found   2 usage error   3 unreadable file
`.trim();

interface ParsedArgs {
  command: string | null;
  flags: Map<string, string>;
}

function parseArgs(argv: readonly string[]): ParsedArgs {
  const flags = new Map<string, string>();
  let command: string | null = null;

  for (let i = 0; i < argv.length; i++) {
    const token = argv[i] ?? "";
    if (token === "--help" || token === "-h") {
      flags.set("help", "true");
    } else if (token === "--version") {
      flags.set("version", "true");
    } else if (token === "--verbose") {
      flags.set("verbose", "true");
    } else if (token.startsWith("--")) {
      const value = argv[i + 1];
      if (value === undefined || value.startsWith("--")) {
        flags.set(token.slice(2), "");
      } else {
        flags.set(token.slice(2), value);
        i++;
      }
    } else if (command === null) {
      command = token;
    }
  }
  return { command, flags };
}

function requireFlag(flags: Map<string, string>, name: string): string {
  const value = flags.get(name);
  if (value === undefined || value === "") {
    throw new ValidationError(`missing required flag --${name}`, `--${name}`);
  }
  return value;
}

function formatIssues(issues: readonly Issue[]): string[] {
  return issues.map((issue) => {
    const icon = issue.severity === "error" ? "✗" : issue.severity === "warning" ? "!" : "·";
    const day = issue.day ? ` (${issue.day})` : "";
    return ` ${icon} [${issue.severity.toUpperCase()}] ${issue.code}${day}
     ${issue.message}`;
  });
}

async function readPlanFile(path: string): Promise<WeekPlan> {
  let text: string;
  try {
    text = await readFile(path, "utf8");
  } catch {
    const err = new Error(`cannot read plan file: ${path}`);
    (err as NodeJS.ErrnoException).code = "ENOENT_USER";
    throw err;
  }
  let json: unknown;
  try {
    json = JSON.parse(text) as unknown;
  } catch (err) {
    throw new ValidationError(`file is not valid JSON: ${(err as Error).message}`, "plan.json");
  }
  return parseWeekPlan(json);
}

function exitWith(code: number): never {
  process.exit(code);
}

async function main(): Promise<void> {
  const { command, flags } = parseArgs(process.argv.slice(2));
  const logger = createLogger({
    level: flags.get("verbose") === "true" ? "debug" : parseLogLevel(process.env.LOG_LEVEL),
    prefix: "planner",
  });

  if (flags.get("version") === "true") {
    process.stdout.write(`planner ${VERSION}\n`);
    exitWith(0);
  }
  if (flags.get("help") === "true" || command === null) {
    process.stdout.write(HELP + "\n");
    exitWith(command === null ? 2 : 0);
  }

  try {
    switch (command) {
      case "protein": {
        const weight = Number(requireFlag(flags, "weight"));
        const unit = (flags.get("unit") ?? "kg") as "kg" | "lb";
        const goal = (flags.get("goal") ?? "maintain") as "maintain" | "fat-loss" | "strength-gain";
        const meals = Number(flags.get("meals") ?? 3);
        const targets = calculateProteinTargets({
          weight,
          unit,
          goal,
          mealsPerDay: meals,
        });
        process.stdout.write(
          [
            `Daily protein target (${targets.goal}, ${targets.weightKg} kg):`,
            `  ${targets.minGramsPerDay}–${targets.maxGramsPerDay} g per day  (${targets.minGramsPerKg}–${targets.maxGramsPerKg} g/kg)`,
            `  ≈ ${targets.perMealGrams} g per meal across ${targets.mealsPerDay} meals`,
            "",
            ...targets.notes.map((n) => `  • ${n}`),
            "",
          ].join("\n"),
        );
        exitWith(0);
      }

      case "validate": {
        const plan = await readPlanFile(requireFlag(flags, "plan"));
        const issues = validateWeekPlan(plan);
        const errors = issues.filter((i) => i.severity === "error");
        logger.info(`validating "${plan.name}" — ${plan.sessions.length} sessions`);
        if (issues.length === 0) {
          process.stdout.write(`✓ "${plan.name}" passes every rule from the book.\n`);
          exitWith(0);
        }
        process.stdout.write(`"${plan.name}" — ${issues.length} finding(s):\n`);
        process.stdout.write(formatIssues(issues).join("\n") + "\n");
        exitWith(errors.length > 0 ? 1 : 0);
      }

      case "summary": {
        const plan = await readPlanFile(requireFlag(flags, "plan"));
        const sum = summarizeWeek(plan);
        process.stdout.write(
          [
            `Week "${plan.name}" summary`,
            `  total minutes:      ${sum.totalMinutes}`,
            `  easy / hard:        ${sum.easyMinutes} / ${sum.hardMinutes}  (hard share ${Math.round(sum.hardShare * 100)}%)`,
            `  strength sessions:  ${sum.strengthSessions}`,
            `  aerobic minutes:    ${sum.aerobicMinutes}`,
            "  per discipline:",
            ...Object.entries(sum.perDiscipline)
              .filter(([, mins]) => mins > 0)
              .map(([d, mins]) => `    ${d.padEnd(12)} ${mins}`),
            "",
          ].join("\n"),
        );
        exitWith(0);
      }

      default: {
        process.stdout.write(`unknown command: ${String(command)}\n\n${HELP}\n`);
        exitWith(2);
      }
    }
  } catch (err) {
    if (err instanceof ValidationError) {
      logger.error(`${err.field}: ${err.message}`);
      process.stdout.write(`usage error (${err.field}): ${err.message}\n\n${HELP}\n`);
      exitWith(2);
    }
    if ((err as NodeJS.ErrnoException).code === "ENOENT_USER") {
      logger.error((err as Error).message);
      exitWith(3);
    }
    logger.error(`unexpected failure: ${(err as Error).stack ?? (err as Error).message}`);
    exitWith(2);
  }
}

await main();
```

   Three spots to read twice, because they are the ones interviewers and code reviewers ask about. The summary's column alignment uses `d.padEnd(12)` — *padEnd* pads a string with trailing spaces up to 12 characters — so `strength` and `walking` line up in a column without anyone counting spaces by hand, and the `.filter(([, mins]) => mins > 0)` above it hides the disciplines the week did not use, keeping the table honest about what was actually trained. The validate command **logs before it reports**: the INFO line goes out after validation succeeds but before the findings print, so if you ever capture both streams into one file, the log line lands just above the report it describes. And warnings-only validate **exits 0**: `exitWith(errors.length > 0 ? 1 : 0)` counts errors only — a plan with three warnings and no errors is a passing plan, because exit 1 is reserved for the severity the book marked non-negotiable.

4. **The Verification** — build and take the protein command for a spin, the Part 2 engine wearing its new face:

```bash
npm run cli -- protein --weight 161 --unit lb --goal fat-loss
```

   Expected output (exit code `0`; npm prints a few of its own banner lines above this when running through `npm run cli` — those are npm talking about the script, not our program, and they go to stderr):

```text
Daily protein target (fat-loss, 73.03 kg):
  100–115 g per day  (1.4–1.6 g/kg)
  ≈ 35 g per meal across 3 meals

  • Spread protein across the day — 3–4 protein feedings beat one large dinner (anabolic resistance, Chapter 7).
  • Aim for roughly 35 g per meal; the book's healthy band is 25–40 g per meal.
  • Pair each protein anchor with 8–10 g of fiber from vegetables, berries, or beans.
  • In a calorie deficit, keep protein at the upper end to protect lean mass and tame rebound hunger.
```

   Trace where each number came from: 161 lb ÷ 2.2046 = **73.03 kg** (the Part 2 conversion, rounded to two decimals); fat-loss tightens the band to 1.4–1.6 g/kg; 73.03 × 1.4 = 102.2 → rounded to the nearest 5 g = **100**; 73.03 × 1.6 = 116.8 → **115**; the per-meal aim is the daily midpoint ÷ 3 meals, rounded to 5 g → **35**. Nothing in the printout is decoration — every figure is the Part 2 module speaking through new pipes. Confirm the contract while you are here with `npm run cli -- --version`, which prints exactly `planner 1.0.0` and exits 0. Troubleshooting tips: npm's own help page appears instead of the planner's — you forgot the `--` separator (see the digest below). `Missing script: "cli"` — wrong folder; the script lives in `tutorials/planner/package.json`. `error TS2304: Cannot find name 'process'` — `@types/node` is missing; run `npm install` in the planner folder.

## Step 3: The Full Command Surface, Verified

1. **The Target** — every remaining documented behavior, exercised with exact outputs: `validate` on a passing plan (exit 0), `validate` on the overloaded plan (exit 1), `summary` on the intermediate plan (exit 0), the stdout/stderr split demonstrated live, and all three failure paths — bad flag value (exit 2), malformed JSON (exit 2), unreadable file (exit 3).

2. **The Concept** — so far we have verified happy paths; this step verifies the *character* of the tool. Professional habit: a failure path you have never run is a failure path that does not work, no matter how confident the code looks. We will deliberately feed the CLI each kind of bad day it can have and check two things each time — the exact human output and the exact exit code — because the exit code is the part machines rely on. Two shell tricks you will learn by using: `echo $?` prints the previous command's exit code (zero is success in Unix tradition), and `2>/dev/null` diverts stderr so you can watch each stream separately.

3. **The Implementation** — no new code; this step is pure verification. Run each command below from `tutorials/planner` and compare byte-for-byte.

4. **The Verification** — first, the passing plan — one info finding, exit 0:

```bash
npm run cli -- validate --plan fixtures/beginner-week.json; echo "exit=$?"
```

   Expected output (your timestamp will differ; every other byte is exact):

```text
2026-12-21T00:40:50.233Z [planner] INFO validating "Beginner Week — Form First" — 7 sessions
"Beginner Week — Form First" — 1 finding(s):
 · [INFO] I_AEROBIC_BUILDUP
     60 aerobic minutes this week. Fine for a starting block — build toward ~150 moderate minutes over 4–6 weeks.
exit=0
```

   Two lines went to **stdout** (the report and its findings) and the INFO line went to **stderr** — you see both here only because the terminal shows both streams by default. Prove the split by throwing stderr into the void:

```bash
npm run cli -- validate --plan fixtures/beginner-week.json 2>/dev/null
```

   Expected output — the log line is gone, the product survives untouched (this is the pipe-friendliness promise, demonstrated: anything a script might consume is on stdout, and nothing that might scare it is):

```text
"Beginner Week — Form First" — 1 finding(s):
 · [INFO] I_AEROBIC_BUILDUP
     60 aerobic minutes this week. Fine for a starting block — build toward ~150 moderate minutes over 4–6 weeks.
```

   Now the broken plan — the overloaded fixture from Part 3, all seven findings, exit 1:

```bash
npm run cli -- validate --plan fixtures/overloaded-week.json; echo "exit=$?"
```

   Expected output (timestamp will differ; exit code `1`):

```text
2026-12-21T00:40:50.265Z [planner] INFO validating "Overloaded Week — What Not To Do" — 7 sessions
"Overloaded Week — What Not To Do" — 7 finding(s):
 ✗ [ERROR] E_STRENGTH_CONSECUTIVE (Tue)
     Strength on Mon is followed by strength on Tue. Space strength days (e.g., Mon/Thu/Sat) so muscles can rebuild.
 ✗ [ERROR] E_STRENGTH_CONSECUTIVE (Wed)
     Strength on Tue is followed by strength on Wed. Space strength days (e.g., Mon/Thu/Sat) so muscles can rebuild.
 ✗ [ERROR] E_HIIT_CONSECUTIVE (Fri)
     HIIT on Thu and Fri are back-to-back. Central nervous system resets need a day between intervals.
 ! [WARNING] W_TWO_RESTS_IN_A_ROW
     Sat and Sun are both rest days. Muscles grow when you rest, but the habit dies when you vanish — swap one for mobility.
 ! [WARNING] W_TOO_MUCH_HARD
     96% of minutes are "hard". Keep roughly 80% easy and conversational; most 40+ set-ups fail from too much intensity, not too little.
 ! [WARNING] W_NO_MOBILITY
     No yoga or mobility session found. 5–15 minutes of daily mobility keeps hips and shoulders honest.
 · [INFO] I_AEROBIC_BUILDUP
     60 aerobic minutes this week. Fine for a starting block — build toward ~150 moderate minutes over 4–6 weeks.
exit=1
```

   Compare this list against Part 3's preview table — it matches, finding for finding, in the validator's errors-first order: three `✗`, three `!`, one `·`. Then the numbers table (exit code `0`):

```bash
npm run cli -- summary --plan fixtures/intermediate-week.json; echo "exit=$?"
```

   Expected output:

```text
Week "Intermediate Week — Hybrid Engine" summary
  total minutes:      250
  easy / hard:        230 / 20  (hard share 8%)
  strength sessions:  3
  aerobic minutes:    55
  per discipline:
    strength     120
    walking      35
    hiit         20
    yoga         30
    mobility     45
```

   Every line cross-checks against Part 3's arithmetic: 45+35+45+35+20+40+30 = 250 total; the lone hard session gives 230 easy / 20 hard = 8%; three strength sessions (45+35+40 = 120 minutes); aerobic = walking 35 + hiit 20 = 55; the per-discipline table hides `jogging`, `kickboxing`, `balance` and `rest` because their minutes are zero — the filter doing its job.

   Now the three failure paths, one per exit code. First, a bad value — `"abc"` is not a weight, so `Number("abc")` produces `NaN` ("Not a Number", JavaScript's poisoned arithmetic result) and dies as a `ValidationError` from the Part 2 engine:

```bash
npm run cli -- protein --weight abc; echo "exit=$?"
```

   Expected stdout — a usage error naming the field, followed by the full HELP text (exit code `2`):

```text
usage error (weight): weight must be a positive number, received: NaN

planner — Stronger After 40 weekly training toolkit
```

   while stderr carries the same complaint in log clothing:

```text
2026-12-21T01:00:06.533Z [planner] ERROR weight: weight must be a positive number, received: NaN
```

   Note the field name surfacing twice — `usage error (weight)` on stdout, `weight: …` on stderr — because `ValidationError.field` (Part 1) was designed for exactly this double duty: machine-readable on the log line, human-readable in the usage hint. Second, unreadable file — a path that does not exist:

```bash
npm run cli -- validate --plan missing.json; echo "exit=$?"
```

   Expected output: nothing on stdout at all, this one ERROR line on stderr, exit code `3`:

```text
2026-12-21T01:00:07.737Z [planner] ERROR cannot read plan file: missing.json
```

   Third, malformed JSON — the file exists but is not parseable (make one with any two JSON fields separated by a space instead of a comma):

```bash
npm run cli -- validate --plan broken.json; echo "exit=$?"
```

   Expected stdout line (then HELP), exit code `2`:

```text
usage error (plan.json): file is not valid JSON: Expected ',' or '}' after property value in JSON at position 19 (line 1 column 20)
```

   with the matching stderr line:

```text
2026-12-21T01:09:18.120Z [planner] ERROR plan.json: file is not valid JSON: Expected ',' or '}' after property value in JSON at position 19 (line 1 column 20)
```

   Your position/column numbers will differ — they point into *your* broken file; the shape (`usage error (plan.json): file is not valid JSON: …`) must match. Three ailments, three exit codes: 2 for a bad request, 3 for a bad path. The contract is now proven, not just documented. Troubleshooting tips: an `exit=1` on a validate run you expected to pass — you are validating the overloaded fixture by muscle memory; check the `--plan` path you actually typed. The exit-code echo prints nothing — `echo $?` must run *immediately* after the command; anything in between overwrites it. Unicode icons look wrong (`✗` shows as `?` or a box) — that is the classic old-Windows-console codepage, not our bug; Windows Terminal, PowerShell 7, macOS and Linux render them fine, and the codes in brackets carry the real meaning regardless.

## Reading the Overloaded Report Line by Line

The overloaded run deserves a slow read, because every design decision from Parts 1–4 is on display in eight lines. The first line is the **stderr log entry** — ISO timestamp in UTC, the `[planner]` prefix for grepping across logs, the level, then the operation with the plan's *name and session count*, deliberately the only plan facts the log ever carries (file contents never enter the log; that is the secret-hygiene rule holding). Each finding block on stdout reads identically, which is the point — a report format you can learn once:

```text
 ✗ [ERROR] E_STRENGTH_CONSECUTIVE (Tue)
     Strength on Mon is followed by strength on Tue. Space strength days (e.g., Mon/Thu/Sat) so muscles can rebuild.
```

The leading space plus **icon** (`✗` errors, `!` warnings, `·` infos) lets the eye count the bad news before reading anything: three cross-marks, three bangs, one dot. **`[ERROR]`** is the severity, spelled out for accessibility — screen readers, and anyone who copies the text into a file where icons may mangle. **`E_STRENGTH_CONSECUTIVE`** is the stable code from Part 3, the part the website, the book's Chapter 11 and the Part 5 tests will key on. **`(Tue)`** is the optional `day` tag, present only when the finding belongs to a specific day. And the indented **message** is the validator's coaching voice: what broke, and what the book says to do instead. The *order* of the seven findings is not chance — it is Part 3's sort (errors, then warnings, then infos) meeting the validator's rule order within each severity, so the reader always sees the blocking problems first and the teaching notes last, exactly how a coach would deliver them.

## Exit Codes at Work in Real Scripts

The contract only matters if someone uses it, so here is the CLI living the life of a real tool. A pre-flight check that refuses to act on an unsafe week:

```bash
npm run cli -- validate --plan my-week.json || echo "Fix the week before printing."
```

The `||` reads "or else": if the validator exits non-zero (errors found, bad flags, or unreadable file), the echo runs. A pipeline tripwire — the website's future nightly check runs exactly this and fails the build if the echo ever prints, because the broken fixture exiting 0 would mean the validator has gone blind:

```bash
npm run cli -- validate --plan fixtures/overloaded-week.json && echo "UNREACHABLE: the broken fixture passed?!"
```

And the honest daily-driver version that distinguishes the failure kinds the contract promises (`"$1"` is the script's first argument — this is how the website will later pass uploaded plans to the planner):

```bash
npm run cli -- validate --plan "$1"; code=$?
if [ "$code" -eq 2 ]; then echo "I typed the command wrong (usage error)."; fi
if [ "$code" -eq 3 ]; then echo "The file path is wrong or unreadable."; fi
```

One integer, three explanations — that is the whole value of a documented exit-code contract.

## Troubleshooting Digest

**The `--` separator.** `npm run cli --help` does not reach our program — npm consumes `--help` itself, prints *npm's* help, exits 0 and teaches you nothing about the planner. The rule: everything npm should keep goes before the `--`, everything our script should see goes after it — so `npm run cli -- --help`, `npm run cli -- --version`, `npm run cli -- validate --plan …`. When you eventually run the compiled file directly (`node dist/src/cli.js --help`), no separator is needed because npm is out of the picture entirely.

**Relative paths resolve from where you stand.** `--plan fixtures/beginner-week.json` works from `tutorials/planner` because that is your *current working directory* — the folder the shell is standing in — not because the CLI knows where its own project lives. Run the same command from `tutorials/` and you will get exit 3 (`cannot read plan file: fixtures/beginner-week.json`). The CLI could resolve paths relative to its script location instead, but the Unix convention is deliberately *caller's cwd wins*: scripts calling this tool expect to say what they mean from where they are. When in doubt, `pwd` before blaming the program.

**stderr may look "empty" when you capture output.** If you run `npm run cli -- validate … > out.txt` and later wonder where the INFO line went — it is not in `out.txt`, and that is *correct*: `>` redirects stdout only. Use `2> err.txt` (or `&> all.txt` for both) when you want the logs too. The streams are separate for exactly this reason; do not fight the feature.

**`--verbose` changes nothing visible today — on purpose.** The flag correctly sets the logger's level to `debug`, but this build's CLI logs only at `info`, so the output is identical with and without it. The knob is wired now so that adding `logger.debug(...)` calls during Part 5 debugging requires zero plumbing changes. A flag that quietly works is better than a flag that lies; a flag whose effect is "reserved" is honest as long as the HELP text does not promise output it cannot show.

**`npm run cli` with no arguments prints help and exits 2.** That is correct behavior, not a bug: no command *is* a usage error, and the HELP text is printed to be kind. The same quirk applies to `npm run cli -- --help` alone; `--help` exits 0 only when a command is also present (try `npm run cli -- validate --help`).

## Deep Dive & Reference

### Trade-off analysis: the decisions inside this part

**`process.exit()` vs `process.exitCode`.** Our CLI ends each path with `process.exit(n)` — immediate, unambiguous, and safe here because everything we print is short and written synchronously before the call. The alternative is setting `process.exitCode = n` and letting the process end naturally, which guarantees Node flushes *all* pending async stdout writes — a real hazard when stdout is a pipe and the output is large (truncated logs are a classic Node bug report). A CLI printing megabytes of data, or writing files it has not awaited, should use `exitCode` plus a single natural exit; our command set does not need the ceremony, and early `exitWith` calls keep `main()` readable. Know the trade-off *before* you need it.

**Hand-rolled argv parsing vs a library.** `commander`/`yargs` would give us type-checked flags, auto-generated help, negation (`--no-cache`) and repeated flags (`--tag a --tag b`) for one `npm install`. What we paid instead: about twenty lines of `parseArgs`, a HELP string maintained by hand, and no automatic flag validation beyond `requireFlag`. What we gained: zero supply chain (nothing to audit, update or break), a teachable state machine, and compile-forever stability — the dependency-free promise this part opened with. For a three-command tool, hand-rolled wins; the moment you add a fourth command with nested flags, *seriously* reconsider.

**Text logs vs structured (JSON) logs.** Our logger prints human-formatted lines because a human is the primary consumer. Production server systems usually log JSON lines (one object per line) because *machines* are the consumer — dashboards aggregate `level` and `requestId` fields without regex. The design here anticipates the upgrade: one `write` function owns the line format, so going structured later is a five-line change, not a refactor.

### Reference: every flag the CLI accepts

| Flag | Commands | Default | Meaning |
| ---- | -------- | ------- | ------- |
| `--weight <value>` | `protein` | none — required | Body weight; units from `--unit`; validated by the Part 2 engine (positive, plausible adult range) |
| `--unit <kg\|lb>` | `protein` | `kg` | Weight unit; `lb` triggers the ÷2.2046 conversion |
| `--goal <maintain\|fat-loss\|strength-gain>` | `protein` | `maintain` | Goal preset; picks the g/kg band and the coaching notes |
| `--meals <1-8>` | `protein` | `3` | Meals per day used to spread the daily target |
| `--plan <file.json>` | `validate`, `summary` | none — required | Path to a week-plan file, resolved from the current directory |
| `--verbose` | all | off | Sets the logger threshold to `debug` (reserved wiring — see the digest) |
| `--help`, `-h` | all | — | Print HELP; exit 0 when a command was also given, exit 2 when alone |
| `--version` | all | — | Print `planner 1.0.0`, exit 0 |
| (no command) | — | — | Print HELP, exit 2 |

### Reference: the exit-code contract

| Code | Meaning | Exactly when |
| ---- | ------- | ------------ |
| `0` | Success | `protein`/`summary` printed; `validate` passed with no findings; `validate` findings with **zero errors** (warnings/infos only); `--version`; `--help` with a command |
| `1` | Validation failed | `validate` finished and at least one finding has severity `error` |
| `2` | Usage error | Unknown command; no command; missing required flag; any `ValidationError` (bad `--weight`, invalid goal/meals, **malformed JSON**); unexpected internal failure |
| `3` | Unreadable file | `readFile` failed for the `--plan` path (missing, wrong directory, permissions) |

### Reference: the log levels

| Level | Number | Written by the CLI today? | Survives `info`-level threshold? |
| ----- | ------ | ------------------------- | -------------------------------- |
| `debug` | 10 | No (reserved wiring) | No |
| `info`  | 20 | Yes — the `validating "…"` line | Yes |
| `warn`  | 30 | No (the findings report is stdout, not logs) | Yes |
| `error` | 40 | Yes — on every failure path | Yes |
| `silent`| ∞   | Settable via `LOG_LEVEL=silent` | Nothing prints |

## Where we go next

The planner is now a complete, working tool — engine, face, and contract. One thing still stands between it and "engineering-grade": proof that the next edit cannot silently break the last three parts' worth of rules. In [Part 5: Testing, Hardening & Wiring to the Website](./part-05-testing-and-hardening.md) we write the test suite — fifteen tests with the `node:test` runner built straight into Node, zero new dependencies — cover the edge cases we have been promising since Part 1 (NaN weights, 99 meals, the Sun→Mon week wrap), walk a hardening checklist, and wire the whole toolkit to the ecosystem: the website's Planner page, the FormForge 3D game, and the book's Chapter 11. The engine this part wore as a face is [Part 3: Parsing & Validating a Weekly Plan](./part-03-schedule-validation.md); the protein math it prints came from [Part 2: The Protein Calculator](./part-02-protein-calculator.md).

# Part 0: Introduction & Blueprint Orientation

Status: Completed [] | Active: [Part 0] | Next: [Part 1]

Welcome to the *Stronger After 40* engineering series. Over six parts you are going to do something a little unusual: take a fitness book off the shelf and turn its training-safety rules into a small, thoroughly tested TypeScript program called **the planner**. Not a slideshow about the rules — executable code that reads a week of training and answers, with receipts, whether that week is safe for a 40-plus body.

You do not need any programming experience beyond "I can install things and open a terminal." Every term is defined the first time it appears, every design decision is explained before the code that implements it, and every step ends with a command you can copy-paste and the exact output you should see. If a command ever produces something different, the troubleshooting notes tell you what went wrong and how to fix it.

## 1. The Product & What You Will Learn

### 1.1 The ecosystem in one paragraph

*Stronger After 40* is a fitness-book ecosystem written by Sean Wong, an ACTA-certified trainer based in Singapore (ACTA is Singapore's Advanced Certificate in Training and Assessment — the national credential for trainers and coaches). The ecosystem has four connected pieces, and this series is the piece that connects them:

- **The books** (`books/main-book.docx` and `books/companion-workbook.docx`) — the source of truth. The main book teaches the training system for adults over 40; the companion workbook contains the week-by-week templates and logs.
- **The tutorials** (this series, `tutorials/part-00-introduction.md` through `part-05-testing-and-hardening.md`) — teach beginners to encode the book's safety rules as a TypeScript toolkit.
- **The planner** (`tutorials/planner/`) — the toolkit you build in this series: protein targets, weekly-plan validation, and a friendly command-line interface.
- **The website** (`website/`, built separately from this series) — a React 19 site with the hub, the exercise library, the 3D game **FormForge**, and a content uploader, published to GitHub Pages.

A few physiological terms from the book are worth defining now, because the planner exists because of them:

- **Sarcopenia** — the gradual loss of muscle mass and strength that comes with age. It is why the book prescribes regular, non-consecutive strength days instead of "train hard whenever you feel like it."
- **Anabolic resistance** — the phenomenon where older muscles respond less enthusiastically to a given dose of protein or training stimulus. It is why the book says to spread protein across 3–4 feedings of 25–40 g each instead of one big dinner, and why Part 2 builds a protein calculator instead of a single magic number.
- **The traffic-light joint rule** — green means the movement feels clean and painless, yellow means modify the range of motion or the load, red means stop that movement today. The planner encodes this spirit with an intensity scale of `"easy"` and `"hard"`, and its validator will complain when hard efforts are stacked carelessly.

### 1.2 What you will build: the planner

The planner is a command-line **toolkit** — a small collection of TypeScript modules plus a program you run by typing commands into a terminal. A **command-line interface** (CLI) is a program driven by typed text commands rather than clicks; if you have ever typed `node --version`, you have used a CLI. By the end of the series the planner can do three things:

1. **Calculate protein targets** (`src/protein.ts`) — given a body weight, a unit, and a goal, it produces the book's recommended daily protein range and a practical per-meal aim.
2. **Validate a weekly plan** (`src/schedule.ts`) — given a JSON file describing a week of sessions, it checks the book's scheduling rules and reports every violation with a severity and a machine-readable code.
3. **Talk to a human** (`src/cli.ts` + `src/logger.ts`) — wrap both of the above in commands like `npm run cli -- protein --weight 73 --unit kg` that print answers a real trainee can act on tonight.

### 1.3 The rules you are encoding

Everything the planner enforces comes from the book's weekly blueprint. Here is the full list, and where each rule will live in code — this table is the map for the whole series:

| Rule from the book | Plain meaning | Encoded in |
| --- | --- | --- |
| Strength days are non-consecutive (Mon/Thu/Sat in the blueprint) | Never schedule strength on back-to-back days; muscles grow on the rest day between | `src/schedule.ts` |
| HIIT is never back-to-back | High-intensity intervals need at least one easy day between them | `src/schedule.ts` |
| Never two full rest days in a row | Momentum and mobility decay fast after 40; keep some daily movement even when resting | `src/schedule.ts` |
| The 80/20 intensity rule | Roughly 80% of cardio minutes easy, 20% or less hard | `src/schedule.ts` |
| About 150 minutes of moderate cardio per week | The minimum aerobic dose for heart and joint health | `src/schedule.ts` |
| Protein 1.2–1.6 g per kg of body weight, in 25–40 g per-meal doses | Beat anabolic resistance by spreading protein across the day | `src/protein.ts` |
| Traffic-light joint rule (green/yellow/red) | Progress only on green; yellow means modify; red means stop | encoded as `"easy"` / `"hard"` intensity + validator warnings |

The beginner strength menu the book starts with — Chair-to-Stand, Incline Push-Up, Band/Towel Row, Glute Bridge, Dead Bug, and Assisted Split Squat — is what a `"strength"` session on a Mon/Thu/Sat blueprint actually contains. Those exercise names come from the website's exercise library; you will see them again in week-plan fixture files.

For readers in Singapore: the book's companion resources point at HPB's MOVE IT programme and the Healthy 365 app, which list free community fitness classes near you — a practical way to fill the "easy cardio" slots the planner checks. The planner itself never needs the internet; that detail matters later when we talk about pure functions.

### 1.4 Six learning outcomes

By the end of this series you can:

1. **Explain the whole ecosystem end to end** — how prose rules in a .docx book become code in a planner, a website, and a 3D game, and why each layer exists.
2. **Set up a strict-mode TypeScript project from scratch** — `package.json`, `tsconfig.json`, and every compiler flag in your config explained in plain English, not copied blindly.
3. **Implement the book's protein rules as pure, deterministic TypeScript functions** — unit conversion, goal-based ranges, honest rounding, and validation errors that name the exact bad input.
4. **Parse and validate a week of training against the book's safety rules** — non-consecutive strength days, no back-to-back HIIT, no double rest days, the 80/20 rule, and the ~150-minute aerobic floor.
5. **Build a friendly CLI** that turns those functions into commands a non-programmer could run, with output designed for a tired person holding a phone.
6. **Test and harden the toolkit** — a `node --test` suite plus good/bad/overloaded fixture weeks, so wrong input fails loudly and safely instead of quietly lying to a trainee.

## 2. Target Audience & Prerequisites

This series assumes you can install software and open a terminal. It does **not** assume you have ever written TypeScript, used npm, or built anything with Node.js. Every part explains its terms before using them and shows its expected output after every command.

Exact prerequisites:

| Prerequisite | Why you need it | How to check |
| --- | --- | --- |
| Node.js 22 or newer | Runs the TypeScript compiler and the planner itself; Node 22+ can even run TypeScript files directly | `node --version` |
| npm (ships with Node) | Installs the TypeScript compiler and runs project scripts | `npm --version` |
| A terminal (Terminal.app, Windows Terminal, or the VS Code integrated terminal) | Everything in this series is driven by typed commands | open it and type `node --version` |
| VS Code or any editor you like | Creating and editing the project files | open it |
| Roughly 60–90 minutes per part | Each part is a working session, not a skim | — |

Check your versions now — paste these two commands into your terminal:

```bash
node --version
npm --version
```

Expected output (the patch numbers may differ; the `v22` or higher is what matters):

```text
v22.14.0
10.9.0
```

If `node --version` prints `v22.x.x`, `v23.x.x`, or `v24.x.x`, you are good. If Node is missing or older than 22, install the current LTS release from <https://nodejs.org> and run the check again. On Windows, use PowerShell or install Node inside WSL; on macOS and Linux, the nodejs.org installer is the least surprising path. If `node: command not found` appears, the installer's PATH change usually needs a fresh terminal window to take effect.

One vocabulary note before we continue: **Node.js** (or just "Node") is a program that runs JavaScript outside the browser — on your machine, on a server, anywhere. **TypeScript** is JavaScript plus a type system: same language at runtime, but with annotations that a program called the **compiler** checks before your code ever runs. **npm** is Node's package manager — it installs libraries (packages) and runs the scripts defined in a project.

## 3. End-to-End System Architecture

Before touching a single file, it helps to see the whole machine. The ecosystem is a pipeline: knowledge flows from the books into the tutorials, the tutorials drive the construction of the planner, the planner's compiled logic feeds the website, and everything public ends up on GitHub Pages.

```mermaid
flowchart TD
    subgraph BOOKS["1. Books — the source of truth"]
        MAIN["books/main-book.docx"]
        WB["books/companion-workbook.docx"]
    end

    subgraph TUT["2. Tutorials — this series"]
        SERIES["tutorials/part-00-introduction.md<br/>through part-05-testing-and-hardening.md"]
    end

    subgraph PLANNER["3. The planner — what you build here"]
        TYPES["src/types.ts"]
        PROTEIN["src/protein.ts"]
        SCHEDULE["src/schedule.ts"]
        LOGGER["src/logger.ts"]
        CLI["src/cli.ts"]
        TESTS["test/planner.test.ts"]
        FIXTURES["fixtures/beginner-week.json<br/>fixtures/intermediate-week.json<br/>fixtures/overloaded-week.json"]
    end

    subgraph SITE["4. Website — built separately"]
        WEB["website: React 19 + Vite + Tailwind + R3F"]
        HUB["hub / exercise library pages"]
        GAME["3D game: FormForge"]
        UPLOADER["content uploader"]
    end

    subgraph PUB["5. Publishing"]
        WORKFLOW[".github/workflows/deploy-pages.yml"]
        PAGES["GitHub Pages"]
    end

    MAIN --> SERIES
    WB --> SERIES
    SERIES --> TYPES
    SERIES --> PROTEIN
    SERIES --> SCHEDULE
    SERIES --> LOGGER
    SERIES --> CLI
    TYPES --> TESTS
    PROTEIN --> TESTS
    SCHEDULE --> TESTS
    FIXTURES --> TESTS
    PROTEIN --> WEB
    SCHEDULE --> WEB
    TYPES --> WEB
    WEB --> WORKFLOW
    WORKFLOW --> PAGES
```

The same pipeline, in ASCII, with the flow described in words:

```text
            +-------------------------------------------------------------+
            |  books/  (the rules, written in prose)                      |
            |    main-book.docx          companion-workbook.docx          |
            +------------------+------------------------------------------+
                               |  Part I-III rules: schedules, protein,
                               |  traffic-light joint rule
                               v
            +-------------------------------------------------------------+
            |  tutorials/  (this series — the teaching layer)             |
            |    part-00-introduction.md                                  |
            |    part-01-setup-and-types.md                               |
            |    part-02-protein-calculator.md                            |
            |    part-03-schedule-validation.md                           |
            |    part-04-cli-and-logging.md                               |
            |    part-05-testing-and-hardening.md                         |
            +------------------+------------------------------------------+
                               |  step-by-step build instructions
                               v
            +-------------------------------------------------------------+
            |  tutorials/planner/  (the executable rules)                 |
            |    src/types.ts        shared vocabulary                    |
            |    src/protein.ts      protein targets (Part 2)             |
            |    src/schedule.ts     week validation (Part 3)             |
            |    src/logger.ts       friendly output (Part 4)             |
            |    src/cli.ts          typed commands (Part 4)              |
            |    test/planner.test.ts  the test suite (Part 5)            |
            |    fixtures/*.json     sample weeks for tests (Parts 2-5)   |
            +------------------+------------------------------------------+
                               |  compiled dist/ + type declarations
                               v
            +-------------------------------------------------------------+
            |  website/  (React 19 + Vite + Tailwind + R3F, built apart)  |
            |    hub and library pages    3D game: FormForge              |
            |    content uploader         imports the planner's logic     |
            +------------------+------------------------------------------+
                               |  built site artifacts
                               v
            +-------------------------------------------------------------+
            |  .github/workflows/deploy-pages.yml                         |
            |    publishes everything public to GitHub Pages              |
            +-------------------------------------------------------------+
```

Reading the diagram from top to bottom:

- **Books → tutorials.** The books own the truth. The tutorials never invent rules; they translate them. When Part 2 writes `1.2–1.6` grams per kilogram, that number is quoted from Chapter 7 of the main book, and the code comment says so.
- **Tutorials → planner.** Each part of this series is a build session. The planner's five source files, its test suite, and its three fixture weeks are constructed one part at a time, always in a compiling, runnable state.
- **Planner → website.** The website is a separate React 19 project (React is the most widely used JavaScript library for building user interfaces; Vite is its build tool; Tailwind is a utility CSS framework; R3F — React Three Fiber — renders the 3D game FormForge). The website imports the planner's compiled output, so the protein numbers shown on a hub page and the week plans used by the content uploader come from exactly the same code you tested in a terminal. One implementation, two surfaces — no risk of the website quietly disagreeing with the book.
- **Website → GitHub Pages.** A GitHub Actions workflow (`deploy-pages.yml`) builds the site and publishes it to **GitHub Pages**, GitHub's free static-site hosting. Static means the published site is just files — no server of ours to maintain.

Why this architecture and not "write the website first"? Because rules you can run and test in a terminal are the cheapest possible place to get wrong ideas out of the system. A wrong protein formula found in Part 2 costs a re-run of a one-line command; the same wrong formula discovered inside a 3D game costs days.

## 4. Series Roadmap & Milestones

Each part is self-contained: it starts from the state the previous part left behind, and ends with something that compiles and runs. Every part states its milestone — the one command whose output proves you are on track.

| Part | Title | One-line goal | Milestone: you know it worked when |
| --- | --- | --- | --- |
| Part 0 | Introduction & Blueprint Orientation | Understand the ecosystem, the rules, and create the workspace skeleton | `find stronger-after-40 -type d` prints the full folder skeleton |
| Part 1 | Project Setup & Shared Types | Create `package.json`, `tsconfig.json`, and the shared vocabulary file `src/types.ts` | `npx tsc --noEmit` prints nothing and exits 0 |
| Part 2 | The Protein Calculator | Implement `src/protein.ts` (pure protein math) and the first fixture week | the inline check prints `minGramsPerDay: 90`, `maxGramsPerDay: 115`, `perMealGrams: 35` for a 73 kg trainee |
| Part 3 | Parsing and Validating a Weekly Plan | Build `src/schedule.ts`: parse a `WeekPlan` JSON file and enforce the book's weekly rules | `beginner-week.json` validates with zero errors and zero warnings |
| Part 4 | The Friendly CLI | Build `src/logger.ts` and `src/cli.ts` so humans can run the toolkit | `npm run demo` prints the protein answer plus both week validations |
| Part 5 | Testing and Hardening | Build `test/planner.test.ts` and the `intermediate` / `overloaded` fixture weeks | `npm test` is green across all three fixture weeks |

Two things worth noticing about that table. First, the planner is *always* green: no part leaves the project in a half-broken state, which is a deliberate teaching choice — real codebases are kept working between changes, and you will practice that rhythm from day one. Second, the milestones get more end-to-end as the series advances: Part 1's milestone checks the compiler, Part 5's milestone checks the whole system through its public commands.

## 5. How Each Part Teaches: the Four-Section Rhythm

Every implementation step in this series follows the same four movements, and once you recognize the rhythm, each part becomes predictable in the best way: you always know what you are building, why it exists, what the code looks like, and how to prove it worked. The four sections of every step are:

**1. The Target** — one or two sentences naming the exact file (or files) and behavior being built. After reading the Target you know precisely what will change on disk before a single line is written — no surprises, no scope drift mid-step.

**2. The Concept** — the plain-English explanation of what the thing is, why it matters, when you would reach for it, and how it works, always *before* the jargon and always with an analogy or a small diagram. This is the section that turns copy-pasting into understanding; skipping it is how programmers end up maintaining incantations they do not believe in.

**3. The Implementation** — the complete code, with the exact file path stated directly above the block and "why" comments inline. Every code block in this series is complete and runnable exactly as printed — there are no fragments, no "and the rest is similar", nothing left as homework. If a block would not run on your machine as-is, treat it as a bug in the series, not in you.

**4. The Verification** — copy-pasteable commands followed by the exact output you should see, plus troubleshooting notes for the ways the step commonly fails. The expected outputs in this series are real captured outputs from a working run, not aspirational fiction; where a value legitimately varies on your machine (install timings, version patch numbers, your own file paths), the text says so explicitly. If your output differs in any *non-flagged* way — a different gram count, a different error message — something drifted, and the troubleshooting notes tell you where to look first.

Two habits make the rhythm work for you. First, read the Concept before running anything, even when you are in a hurry — it is where the why lives, and the why is what transfers to the website project later. Second, never skip the Verification: in a series about a tool that validates other things, every step validates itself first.

You will meet this rhythm roughly once per file in Parts 1 through 5; Part 0 uses it once, immediately below, to build your workspace.

## 6. Your Workspace: Directory Tree & Setup

Here is the exact layout the whole series assumes. Copy it into your head; every later part refers to these paths.

```text
stronger-after-40/
├── README.md
├── books/
│   ├── main-book.docx
│   └── companion-workbook.docx
├── tutorials/
│   ├── part-00-introduction.md … part-05-testing-and-hardening.md
│   └── planner/                  # ← the project this series builds
│       ├── package.json
│       ├── tsconfig.json
│       ├── src/{types,protein,schedule,logger,cli}.ts
│       ├── test/planner.test.ts
│       └── fixtures/{beginner,intermediate,overloaded}-week.json
├── website/                      # React 19 + Vite + Tailwind + R3F (built separately)
└── .github/workflows/deploy-pages.yml
```

What each folder is for:

| Path | Purpose | Created in |
| --- | --- | --- |
| `stronger-after-40/README.md` | A short front door describing the ecosystem for anyone who opens the folder | Part 0 (you may create an empty file now or add content later) |
| `books/` | Holds the two .docx source books. If you have them, drop them in; if not, nothing breaks — the tutorials quote every rule the planner needs | Part 0 |
| `tutorials/` | This tutorial series itself, one markdown file per part | Part 0 |
| `tutorials/planner/` | The TypeScript project you build across the series | Part 0 (skeleton), Parts 1–5 (contents) |
| `tutorials/planner/src/` | The five source modules: `types.ts`, `protein.ts`, `schedule.ts`, `logger.ts`, `cli.ts` | Parts 1–4 |
| `tutorials/planner/test/` | The test suite built with Node's built-in test runner | Part 5 |
| `tutorials/planner/fixtures/` | Three sample week files (beginner, intermediate, overloaded) used by validation examples and tests | Parts 2 and 5 |
| `website/` | The React 19 + Vite + Tailwind + R3F site (hub, library, FormForge 3D game, content uploader) — a separate project, outside this series' scope | separate build |
| `.github/workflows/deploy-pages.yml` | The GitHub Actions workflow that publishes the website to GitHub Pages | separate build |

Notice the direction of dependency: `books/` depends on nothing; `tutorials/` points at the books; `planner/` implements what the tutorials teach; `website/` consumes the planner. Nothing ever points backwards. That one-way flow is what keeps the system honest — the code can never drift away from the book unnoticed, because the book is upstream of everything.

### Setup: create the skeleton

Time to touch a terminal. This is the series' first build step, and every build step in every part follows the same four-part rhythm: **The Target** (what we are changing), **The Concept** (why, before how), **The Implementation** (the exact code or commands), **The Verification** (proof it worked, with expected output).

**1. The Target** — an empty folder skeleton on your machine that matches the tree above. No code yet, just the directories and a README stub.

**2. The Concept** — why fix the layout now? Because a predictable layout is a document: when Part 5's test file lives at `test/planner.test.ts` in *every* reader's workspace, the tutorial can say "open `test/planner.test.ts`" and mean the same file on everyone's machine. The same discipline lets CI workflows, the website team, and future-you find things without hunting. The command we will use, `mkdir -p`, creates a directory and any missing parent directories in one shot, and never complains if something already exists — which makes it safe to re-run.

**3. The Implementation** — run these commands from the folder where you keep your code projects (for example `~/code` on macOS/Linux or `C:\code` on Windows). `node -v` is the same check as `node --version`; `-v` is just the short form.

```bash
node -v
mkdir -p stronger-after-40/books
mkdir -p stronger-after-40/tutorials/planner/src
mkdir -p stronger-after-40/tutorials/planner/test
mkdir -p stronger-after-40/tutorials/planner/fixtures
mkdir -p stronger-after-40/website
mkdir -p stronger-after-40/.github/workflows
cd stronger-after-40
```

**4. The Verification** — list every directory that now exists. `find` walks a folder tree; `-type d` means "directories only"; `sort` alphabetizes the output.

```bash
find stronger-after-40 -type d | sort
```

Expected output:

```text
stronger-after-40/.github
stronger-after-40/.github/workflows
stronger-after-40/books
stronger-after-40/tutorials
stronger-after-40/tutorials/planner
stronger-after-40/tutorials/planner/fixtures
stronger-after-40/tutorials/planner/src
stronger-after-40/tutorials/planner/test
stronger-after-40/website
```

Troubleshooting: if `find` prints nothing, you ran it from inside `stronger-after-40` — either `cd ..` first or run `find . -type d` instead. On Windows PowerShell the commands above work as written; if your editor's terminal refuses `mkdir -p`, you are in the old `cmd.exe` — switch to PowerShell. And if `node -v` printed nothing at all, revisit the version check in Section 2 before going further.

The files in the tree (`README.md`, the books, `package.json`, the source files) arrive as the series builds them — Part 1 creates the planner's first three files, and the later parts fill `src/`, `test/`, and `fixtures/` one deliberate step at a time. Empty folders are the correct state right now.

## Beginner Questions, Answered

Before the reference material, the questions beginners actually ask, answered plainly.

**Do I need to read the two books before starting?** No. The tutorials quote every rule the planner needs, with the chapter it came from, so the series is self-contained. The books are the upstream source of truth — if you own them, keep them nearby for the fuller explanations of sarcopenia, periodization, and the joint rule; if you do not, nothing in these six parts is blocked.

**Does my operating system matter?** No. The commands in this series are bash-style and work as printed on macOS and Linux terminals and in PowerShell on Windows. Where shells genuinely differ (mostly around `mkdir` and paths), the step's troubleshooting notes say so. On older Windows setups, the VS Code integrated terminal with PowerShell avoids the quirks of the legacy `cmd.exe`.

**I already write some TypeScript. Should I skim instead?** Skim the Concepts if you like, but run every Verification. The milestones are cumulative — Part 3 assumes the exact compiler flags from Part 1, and Part 4 assumes the exact module interfaces from Parts 2 and 3 — and the expected outputs are how you confirm your machine agrees with the series. Also give the Concept sections a chance anyway: they explain choices (why `as const` over enums, why pure functions) that experienced developers still get wrong.

**Can I stop in the middle of a part and come back tomorrow?** Yes. No part ever leaves the project in a broken state — the milestone command at the end of each part is the proof — and each part begins from exactly the state the previous one left behind. A half-finished part is the only thing that would break that promise, so if you must stop, stop at a section boundary.

**Why a terminal tool instead of a website or an app?** Short version: a CLI is the cheapest place to make the book's rules executable and provable, and every serious change starts there. The long version is the architecture section above — the website imports the planner's compiled logic, so the terminal work is not a detour from the "real" product; it is the engine the real product shares.

**What if my output differs from the expected output?** Separate the differences into harmless and harmful. Harmless: timing numbers, version patch numbers, your own absolute paths — the text flags each of these where it applies. Harmful: different gram values, different error text, a different exit code. That means a file drifted while copying, a command ran from the wrong directory, or a version mismatch; each part's troubleshooting digest covers its usual suspects, and the series' rule is that you fix the drift before moving on, because every later step assumes today's output.

**Is the planner medical advice?** No, and the book is careful about this too. The planner encodes the book's *educational* rules as a coach's checklist: it can tell you that a proposed week stacks two strength days together, or what 1.4 g/kg works out to in grams. It cannot see your joints, your bloodwork, or your history. For individual medical decisions, the traffic-light rule's red applies to the tool itself: see a qualified professional — in Singapore, an ACTA-certified trainer or a physiotherapist is the right first stop.

**Do I need all six parts to benefit?** Parts 0 through 3 form the complete core: ecosystem, project, protein math, and week validation. Part 4 adds the human-facing CLI and Part 5 the test suite, and both assume the earlier parts' code. If time is short, still do every part's Verification — a skipped verification is how a small drift becomes a mystery three parts later.

**How much TypeScript will I actually learn?** Enough to read, write, and test the planner with confidence — module setup, types and interfaces, unions from const arrays, classes for errors, pure function design, and the node:test suite. It is not a general TypeScript course; every language feature introduced exists because the planner needs it, which is also why it sticks.

## Glossary for Part 0

Every term below is defined again in context when it first appears in a later part; this table is the one-page reference to return to.

| Term | Plain-English definition |
| --- | --- |
| Ecosystem | The whole set of connected products: the books, this tutorial series, the planner, the website, and the publishing pipeline |
| Node.js | The program that runs JavaScript (and, via TypeScript, the planner) outside the browser — on your machine |
| npm | Node's package manager: installs dependencies into `node_modules/` and runs the scripts declared in `package.json` |
| Terminal | The text window where you type commands; everything in this series is driven from it |
| TypeScript | JavaScript plus a type system: the compiler checks your code's shapes and values before it runs |
| Compiler (`tsc`) | The program that checks TypeScript and emits plain JavaScript into `dist/` |
| Type | A precise description of what a value is allowed to be, checked mechanically by the compiler |
| ES module | The modern JavaScript module format (`import` / `export`), selected by `"type": "module"` in Part 1 |
| JSON | JavaScript Object Notation — the text format used for week plans, fixtures, and both config files |
| Fixture | A fixed, known sample file (like `beginner-week.json`) that later parts and tests always agree on |
| Validation | Checking that input obeys the rules, and reporting every violation with a severity and a stable code |
| CLI | Command-line interface: a program you drive by typing commands, like `npm run cli -- protein --weight 73` |
| CI (GitHub Actions) | Automation that runs on GitHub when code changes; the repo's workflow publishes the website |
| Static hosting (GitHub Pages) | Serving a site as plain files from GitHub's servers — no database, no backend to maintain |
| React 19 / R3F | The JavaScript library the website is built with, and React Three Fiber, its 3D layer used by FormForge |
| `dist/` | The folder of compiled JavaScript the compiler emits — what actually runs, as opposed to the TypeScript you write |
| Milestone | The one command at the end of a part whose exact output proves your workspace matches the series |
| Strict mode | The TypeScript compiler's most careful checking configuration; the series turns it on in Part 1 and never turns it off |

## Deep Dive & Reference

### Trade-off analysis: the decisions behind the architecture

Every architecture is a stack of "we chose X over Y because Z." Here are the four biggest calls in this ecosystem, made explicit:

- **CLI toolkit before website.** A terminal program has no UI to build, no browser quirks, no server — it is the fastest way to make the book's rules executable and provable with a single command. The website later reuses the planner's compiled logic instead of reimplementing it, so the investment is not thrown away. The cost: a CLI is less approachable for the average trainee than a web page — which is precisely why the website exists and why Part 4 obsesses over human-friendly output.
- **TypeScript over plain JavaScript.** The planner's whole job is catching wrong weeks and wrong numbers. JavaScript would let `discipline: "Strenth"` (typo included) slip through silently; TypeScript makes that a compile-time error before the program even runs. The cost is a compiler, a config file, and new vocabulary — Part 1 pays that cost slowly and explains every flag.
- **JSON files on disk over a database.** Week plans are small (a few kilobytes), human-readable, and diff-able in version control. A database would add a server process, credentials, and backup questions to a project whose data is "one person's week." The cost: no concurrent writers — irrelevant for a personal planning toolkit, and the fixture files double as test data at zero effort.
- **Rules as severities, not just pass/fail.** The book's rules differ in firmness: two strength days back-to-back is a hard error; a 78/22 intensity split is only drifting from 80/20. So the planner's `Issue` type (arriving in Part 1) carries `severity: "error" | "warning" | "info"` instead of a boolean. The cost: reporting code must sort and group issues — a small price for advice that matches the book's actual tone.

### Reference: ecosystem artifacts

| Artifact | What it is | Built by |
| --- | --- | --- |
| `books/main-book.docx` | The training system: blueprint, Chapter 7 protein guidance, joint rule | the book team (input to this series) |
| `books/companion-workbook.docx` | Week-by-week templates and logs | the book team (input to this series) |
| `tutorials/part-00 to part-05` | This teaching series | written as the series ships |
| `tutorials/planner/package.json` | Project manifest: name, scripts, dependencies | Part 1 |
| `tutorials/planner/tsconfig.json` | TypeScript compiler configuration | Part 1 |
| `tutorials/planner/src/types.ts` | Shared type vocabulary for every module | Part 1 |
| `tutorials/planner/src/protein.ts` | Pure protein-target math | Part 2 |
| `tutorials/planner/fixtures/beginner-week.json` | The beginner sample week used from Part 2 onward | Part 2 |
| `tutorials/planner/src/schedule.ts` | Week parsing + rule validation | Part 3 |
| `tutorials/planner/src/logger.ts` | Human-friendly console output | Part 4 |
| `tutorials/planner/src/cli.ts` | Command-line entry point | Part 4 |
| `tutorials/planner/test/planner.test.ts` | Test suite over all three fixtures | Part 5 |
| `tutorials/planner/fixtures/intermediate-week.json` and `overloaded-week.json` | A good-but-harder week and a rule-breaking week for tests | Part 5 |
| `website/` (React 19 hub, library, FormForge 3D game, content uploader) | The public face; imports the planner's compiled logic | separate build |
| `.github/workflows/deploy-pages.yml` | CI that publishes the site to GitHub Pages | separate build |

## Where we go next

You now hold the map: the books own the rules, this series teaches you to encode them, the planner is the encoding, and the website and GitHub Pages carry it to real trainees. Your workspace skeleton exists on disk.

Next up is the foundation everything else stands on: [Part 1: Project Setup & Shared Types](./part-01-setup-and-types.md), where you create `package.json`, tame the TypeScript compiler with `tsconfig.json`, and write the shared vocabulary file `src/types.ts` that every later module imports. After that comes [Part 2: The Protein Calculator](./part-02-protein-calculator.md), [Part 3: Parsing and Validating a Weekly Plan](./part-03-schedule-validation.md), [Part 4: The Friendly CLI](./part-04-cli-and-logging.md), and [Part 5: Testing and Hardening](./part-05-testing-and-hardening.md).

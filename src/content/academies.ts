// The six learning academies.
//
// Every lesson ports the original repository's material — the Main Book's
// eleven chapters, the Companion Workbook's labs, the Form School videos,
// the comics, the stories and the reference documents. Lesson reading
// content is resolved from src/content/generated/*.json via `sourceChapter`;
// knowledge checks are written against the book's own rules.

import type { AcademyDef } from "./types";

export const ACADEMIES: AcademyDef[] = [
  {
    id: "strength-foundations",
    title: "Strength Academy",
    tagline: "Muscle responds to mechanical tension at any age.",
    description:
      "What actually changes after 40, the weekly blueprint, the at-home exercise library and Form School for the Strength Six — everything you need to train safely at home with a chair, a wall and a towel.",
    icon: "dumbbell",
    accent: "evergreen",
    orderIndex: 1,
    courses: [
      {
        id: "over-40-body",
        title: "The Over-40 Body",
        description: "Sarcopenia, anabolic resistance and connective tissue — and why each responds to training.",
        sourceLabel: "Main Book — Chapter 1",
        lessons: [
          {
            id: "the-over-40-body",
            title: "The Over-40 Body",
            summary:
              "The three biological shifts after 40, the traffic-light rule, and the $0 Movement Zone you build in 15 minutes.",
            minutesEstimate: 12,
            sourceChapter: "ch-01",
            quiz: [
              {
                id: "q1",
                prompt: "Without resistance stimulus, adults lose roughly how much muscle per decade after 30?",
                options: ["1–2%", "3–8%", "10–15%", "Muscle does not decline"],
                answerIndex: 1,
                explanation:
                  "The book quotes 3–8% per decade, accelerating later in life — and muscle responds to mechanical tension at any age.",
              },
              {
                id: "q2",
                prompt: "A joint feels tight or pinches at the very end of a range of motion. Which traffic light is that?",
                options: ["Green — continue", "Yellow — reduce range, slow down, or regress", "Red — stop everything"],
                answerIndex: 1,
                explanation:
                  "End-range pinching or tightness is a yellow light: reduce the range, slow the tempo, or take the regression and reassess next session.",
              },
              {
                id: "q3",
                prompt: "What is the entire capital investment of the no-gym system?",
                options: [
                  "A $1,500 home gym",
                  "A 6×6-foot Movement Zone plus a chair, wall, towel, bottles and a backpack",
                  "A monthly studio membership",
                ],
                answerIndex: 1,
                explanation: "Chapter 1's $0 kit: clear floor, sturdy chair, wall space, towel/mat, water bottles, backpack.",
              },
            ],
          },
        ],
      },
      {
        id: "weekly-blueprint",
        title: "Your Weekly Blueprint",
        description: "The five pillars, the four scheduling rules and two ready-made weeks.",
        sourceLabel: "Main Book — Chapter 2",
        lessons: [
          {
            id: "your-weekly-blueprint",
            title: "Your Weekly Blueprint",
            summary:
              "Weekly targets for adults 40+, the four scheduling rules, the beginner and intermediate weeks, and the six progression levers.",
            minutesEstimate: 13,
            sourceChapter: "ch-02",
            quiz: [
              {
                id: "q1",
                prompt: "Which pattern is the classic strength-day spacing?",
                options: ["Mon/Wed/Fri back-to-back-ish", "Mon/Thu/Sat", "Six days in a row"],
                answerIndex: 1,
                explanation: "Rule 1: strength days are sacred and spaced — Mon/Thu/Sat gives a clean recovery day between.",
              },
              {
                id: "q2",
                prompt: "How many full rest days in a row are allowed while strength training?",
                options: ["None at all", "One — never two back-to-back", "Two, weekends are free"],
                answerIndex: 1,
                explanation:
                  "Muscles grow when you rest, but the habit dies when you vanish — never two full rest days in a row.",
              },
              {
                id: "q3",
                prompt: "How many progression levers should you pull at once?",
                options: ["As many as possible", "Exactly one per week", "Two for faster gains"],
                answerIndex: 1,
                explanation: "One variable per week keeps cause and effect readable — never stack levers.",
              },
            ],
          },
        ],
      },
      {
        id: "exercise-library",
        title: "The At-Home Exercise Library",
        description: "The Strength Six in full detail, plus the low-impact cardio five and balance/mobility essentials.",
        sourceLabel: "Main Book — Chapter 3",
        lessons: [
          {
            id: "the-exercise-library",
            title: "The At-Home Exercise Library",
            summary:
              "Seven-field instruction cards for the Strength Six — starting position, execution, breathing, mistakes, regression, progression.",
            minutesEstimate: 15,
            sourceChapter: "ch-03",
            quiz: [
              {
                id: "q1",
                prompt: "In the Chair-to-Stand, what should happen at the bottom?",
                options: [
                  "Collapse onto the seat to rest",
                  "Lightly tap the seat — do not collapse",
                  "Bounce off the seat for momentum",
                ],
                answerIndex: 1,
                explanation: "Tap, don't collapse — the chair caps depth; the drive back up is where the strength is built.",
              },
              {
                id: "q2",
                prompt: "Your knee complains today mid-set. What does the book say?",
                options: [
                  "Push through — no pain no gain",
                  "The regression IS the correct dose today",
                  "Stop training for a month",
                ],
                answerIndex: 1,
                explanation: "Regressions are prescriptions, not failures — yellow-light joints get the easier version today.",
              },
              {
                id: "q3",
                prompt: "For every low-impact cardio move, which rule always applies?",
                options: ["Jump higher for more burn", "One foot stays grounded, always", "Lock your knees between reps"],
                answerIndex: 1,
                explanation: "The low-impact five share one rule: one foot stays grounded, always.",
              },
            ],
          },
        ],
      },
      {
        id: "form-school",
        title: "Form School — The Strength Six",
        description: "Narrated form videos, fault frames and self-check checklists from Workbook Lab 3.",
        sourceLabel: "Workbook Lab 3 + website video series",
        lessons: [
          {
            id: "form-school-chair-to-stand",
            title: "Form School: Chair-to-Stand",
            summary: "Watch the narrated demo, learn the checkpoints, and film yourself from the side.",
            minutesEstimate: 8,
            videoUrl: "/content/videos/chair-squat.mp4",
            heroImage: "/content/forms/v-chair-squat-x.png",
            prefixBlocks: [
              { type: "paragraph", text: "The video version of the Chair-to-Stand form sequence — the same tempo rules the FormForge game scores. Watch once, then film one set from the side and compare with the checklist." },
            ],
            sourceChapter: "ch-lab-3-form-school-the-st",
            quiz: [
              {
                id: "q1",
                prompt: "Which of these is NOT a Chair-to-Stand checkpoint?",
                options: ["Heels planted", "Knees track over toes", "Bouncing off the seat for speed"],
                answerIndex: 2,
                explanation: "Bouncing is a common mistake — the checkpoint list ends with 'tap, no collapse'.",
              },
              {
                id: "q2",
                prompt: "Fault A (knees caving inward) — what is the fix?",
                options: ["Wider feet; cue 'spread the floor'", "Close the stance", "Stop squatting entirely"],
                answerIndex: 0,
                explanation: "The book's fix: reset your feet a touch wider and think 'spread the floor'.",
              },
            ],
          },
          {
            id: "form-school-glute-bridge",
            title: "Form School: Glute Bridge",
            summary: "Heels drive, ribs braced, one straight line — arching is not height.",
            minutesEstimate: 8,
            videoUrl: "/content/videos/glute-bridge.mp4",
            heroImage: "/content/forms/v-bridge-x.png",
            prefixBlocks: [
              { type: "paragraph", text: "At the top, ask: am I squeezing glutes or arching back? If your ribs flare toward the ceiling, lower an inch and re-squeeze. Height is not the goal; the straight line is." },
            ],
            sourceChapter: "ch-lab-3-form-school-the-st",
            quiz: [
              {
                id: "q1",
                prompt: "In the Glute Bridge, 'arching is not height' means:",
                options: [
                  "Lift higher with the lower back",
                  "The goal is knees-hips-shoulders in one line, driven by the heels",
                  "Only count reps above waist height",
                ],
                answerIndex: 1,
                explanation: "Fault C's ruling: pushed up by the heels, not arched up by the back.",
              },
            ],
          },
          {
            id: "form-school-dead-bug",
            title: "Form School: Dead Bug",
            summary: "The floor is the referee — the back stays glued down while the limbs move.",
            minutesEstimate: 8,
            videoUrl: "/content/videos/dead-bug.mp4",
            heroImage: "/content/forms/v-deadbug-x.png",
            prefixBlocks: [
              { type: "paragraph", text: "Opposite arm and leg extend while the lower back stays glued to the mat. If it lifts, shorten the reach — Fault D's ruling from the field guide." },
            ],
            sourceChapter: "ch-lab-3-form-school-the-st",
            quiz: [
              {
                id: "q1",
                prompt: "The lower back lifts off the floor during a Dead Bug reach. Correct response?",
                options: ["Extend further for more challenge", "Shorten the reach until the back stays flat", "Hold your breath"],
                answerIndex: 1,
                explanation: "The floor referees: shorten the reach — and never hold your breath.",
              },
            ],
          },
        ],
      },
      {
        id: "baseline-labs",
        title: "Workbook Labs 1–2 — Baseline & Week Design",
        description: "Audit your Movement Zone, record honest baselines, and design your training week.",
        sourceLabel: "Companion Workbook — Labs 1–2",
        lessons: [
          {
            id: "lab-1-baseline",
            title: "Lab 1 — Baseline & Your Movement Zone",
            summary: "Zone audit, six capability baseline tests and traffic-light calibration.",
            minutesEstimate: 14,
            sourceChapter: "ch-lab-1-baseline-your-move",
            quiz: [
              {
                id: "q1",
                prompt: "Progress in four weeks means:",
                options: [
                  "Only a bigger number",
                  "A better number OR the same number at a harder version",
                  "Nothing measurable",
                ],
                answerIndex: 1,
                explanation: "Both count: either the number improves or the same number is earned at a harder version.",
              },
              {
                id: "q2",
                prompt: "The chair test checks that your chair:",
                options: ["Is expensive", "Does not slide or wobble against a wall", "Has armrests"],
                answerIndex: 1,
                explanation: "Press it against a wall and rock it — if it slides, wobbles, or folds, it's a chair, not equipment.",
              },
            ],
          },
          {
            id: "lab-2-week-design",
            title: "Lab 2 — Design Your Training Week",
            summary: "The four rules from memory, your real week, and debugging a deliberately broken week.",
            minutesEstimate: 12,
            sourceChapter: "ch-lab-2-design-your-traini",
            quiz: [
              {
                id: "q1",
                prompt: "A colleague's week has strength Mon–Tue, HIIT Wed–Thu, nothing Fri–Sat, strength Sun. How many rules does it break?",
                options: ["One", "Three or more (strength consecutive, HIIT consecutive, two rests in a row)", "None"],
                answerIndex: 1,
                explanation:
                  "It breaks Rule 1 (strength back-to-back twice), Rule 2 (HIIT back-to-back) and Rule 4 (two full rests in a row).",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "cardio-flow-combat",
    title: "Cardio, Flow & Combat Academy",
    tagline: "Variety spreads the load; the Talk Test is your thermostat.",
    description:
      "The Hybrid 40+ Engine, ten ready-to-use workouts, the five-discipline movement library and cardio calibration — walking, jogging, HIIT, yoga and kickboxing as one weekly portfolio.",
    icon: "wind",
    accent: "sky",
    orderIndex: 2,
    courses: [
      {
        id: "ready-workouts",
        title: "Ready-to-Use Workouts",
        description: "Ten complete sessions covering every pillar — pick by time and energy, never guilt.",
        sourceLabel: "Main Book — Chapter 4",
        lessons: [
          {
            id: "ready-to-use-workouts",
            title: "Ready-to-Use Workouts",
            summary:
              "The session menu, the three-part anatomy of every workout, and the 10-minute Busy Day minimum dose.",
            minutesEstimate: 12,
            sourceChapter: "ch-04",
            quiz: [
              {
                id: "q1",
                prompt: "If you only have five minutes on a terrible day, what does the book recommend?",
                options: ["Skip it — 5 minutes is pointless", "Do the warm-up — a 5-minute warm-up that happens beats a 30-minute workout that doesn't", "Double up tomorrow"],
                answerIndex: 1,
                explanation: "On a terrible day the warm-up alone is a legitimate session.",
              },
              {
                id: "q2",
                prompt: "When is the pre-decided fallback for any planned session?",
                options: ["The 10-Minute Busy Day version", "A double session tomorrow", "A revenge workout"],
                answerIndex: 0,
                explanation: "Decide the fallback now, not on the day — decision fatigue is the real enemy of consistency.",
              },
            ],
          },
        ],
      },
      {
        id: "hybrid-engine",
        title: "The Hybrid 40+ Engine",
        description: "Five disciplines as a portfolio: weekly targets, the impact ladder, the Talk Test, 80/20.",
        sourceLabel: "Main Book — Chapter 5",
        lessons: [
          {
            id: "hybrid-engine",
            title: "The Hybrid 40+ Engine",
            summary:
              "Walking as compound interest, HIIT as growth investment, the Talk Test thermostat and the 80/20 intensity rule.",
            minutesEstimate: 10,
            sourceChapter: "ch-05",
            quiz: [
              {
                id: "q1",
                prompt: "During a jog you can speak a few words at a time. Talk Test says:",
                options: ["Easy", "Moderate — interval zone", "Vigorous"],
                answerIndex: 1,
                explanation: "Full sentences = easy; few words = moderate; single words = vigorous (the 20%).",
              },
              {
                id: "q2",
                prompt: "Your week is 30% hard minutes. What does the 80/20 rule say?",
                options: ["Perfect", "Above the ~25% warning line — convert one session to walking or yoga", "Add another HIIT day"],
                answerIndex: 1,
                explanation: "The planner flags W_TOO_MUCH_HARD above 25% hard share; easy days make hard days work.",
              },
              {
                id: "q3",
                prompt: "How often should running/walking shoes be replaced?",
                options: ["Every 500–800 km", "Never", "Only when they rip"],
                answerIndex: 0,
                explanation: "Shoes have odometers — dead cushioning transmits impact straight to joints.",
              },
            ],
          },
        ],
      },
      {
        id: "movement-library",
        title: "The Five-Discipline Movement Library",
        description: "Nine technique cards: posture walks, quiet jogs, grounded HIIT, yoga anchors, combat vocabulary.",
        sourceLabel: "Main Book — Chapter 6",
        lessons: [
          {
            id: "movement-library",
            title: "The Five-Discipline Movement Library",
            summary:
              "Technique cards for all five disciplines, from the mid-heel roll to the three-strike kickboxing vocabulary.",
            minutesEstimate: 13,
            sourceChapter: "ch-06",
            quiz: [
              {
                id: "q1",
                prompt: "If your jog is audible from the next room, you are:",
                options: ["Training hard enough", "Landing hard in front of your hips — shorten the stride", "Perfectly fine"],
                answerIndex: 1,
                explanation: "Quiet feet, quick feet: land under your centre of mass and let cadence rise.",
              },
              {
                id: "q2",
                prompt: "In Tree Pose, the sole of the lifted foot goes:",
                options: ["Against the knee joint", "Against the ankle kickstand or calf — never the knee", "On the floor"],
                answerIndex: 1,
                explanation: "Never press against the knee joint itself — ankle kickstand or calf only.",
              },
              {
                id: "q3",
                prompt: "Kickboxing power comes from:",
                options: ["The shoulders", "Hip rotation with a returning guard", "Locked elbows"],
                answerIndex: 1,
                explanation: "Power from the hips, speed arrives last, and hyperextension is a red light.",
              },
            ],
          },
        ],
      },
      {
        id: "cardio-lab",
        title: "Workbook Lab 4 — Cardio Calibration",
        description: "Calibrate walking, jogging, HIIT, yoga and kickboxing to your own week.",
        sourceLabel: "Companion Workbook — Lab 4",
        lessons: [
          {
            id: "lab-4-cardio-calibration",
            title: "Lab 4 — Cardio, Flow & Combat Calibration",
            summary: "Assign the five disciplines real minutes and audit your hard share.",
            minutesEstimate: 10,
            sourceChapter: "ch-lab-4-cardio-flow-combat",
            quiz: [
              {
                id: "q1",
                prompt: "Which discipline pairing does the book recommend on rest or post-run days?",
                options: ["HIIT", "Yoga", "Another strength session"],
                answerIndex: 1,
                explanation: "Yoga pairs perfectly with rest and post-run days — mobility, balance, flexibility, sleep.",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "nutrition-protein",
    title: "Nutrition & Protein Academy",
    tagline: "1.2–1.6 g/kg, 25–40 g per meal — protein first, not calorie-obsessed.",
    description:
      "Protein maths you can do in your head, the hand portioning method, and a week of protein-forward meals. Educational estimates, not medical or dietetic advice.",
    icon: "utensils",
    accent: "amber",
    orderIndex: 3,
    courses: [
      {
        id: "protein-first",
        title: "Protein-First Nutrition",
        description: "Why protein needs rise after 40, your daily target, and the hand method.",
        sourceLabel: "Main Book — Chapter 7",
        lessons: [
          {
            id: "protein-first-nutrition",
            title: "Protein-First Nutrition",
            summary:
              "Anabolic resistance, the 1.2–1.6 g/kg range, per-meal spreading, the hand method and the week of meal templates.",
            minutesEstimate: 12,
            sourceChapter: "ch-07",
            quiz: [
              {
                id: "q1",
                prompt: "The evidence-informed daily protein range for active adults 40+ is:",
                options: ["0.4–0.6 g/kg", "1.2–1.6 g/kg", "2.5–3.0 g/kg"],
                answerIndex: 1,
                explanation: "1.2–1.6 g/kg daily (floor raised to 1.4 for fat-loss and strength blocks), 25–40 g per meal.",
              },
              {
                id: "q2",
                prompt: "The quick field method for your daily protein estimate is:",
                options: ["weight (lb) ÷ 2.2 × 1.4", "weight (kg) × 0.4", "body weight in stones × 2"],
                answerIndex: 0,
                explanation: "lb ÷ 2.2 × 1.4 — a midpoint estimate in grams per day.",
              },
              {
                id: "q3",
                prompt: "Why spread protein across 3–4 meals instead of one large dinner?",
                options: [
                  "It tastes better",
                  "Each feeding is a separate muscle-protein-synthesis signal (anabolic resistance)",
                  "Dinner protein is wasted entirely",
                ],
                answerIndex: 1,
                explanation: "Spreading beats cramming: 25–40 g per feeding maximally switches on muscle protein synthesis.",
              },
            ],
          },
        ],
      },
      {
        id: "fuel-lab",
        title: "Workbook Lab 5 — Fuel Engineering",
        description: "Protein drills and meal anchors from the workbook.",
        sourceLabel: "Companion Workbook — Lab 5",
        lessons: [
          {
            id: "lab-5-fuel-sleep",
            title: "Lab 5 — Fuel & Sleep Engineering",
            summary: "Protein drills, hand-method practice and sleep hygiene engineering.",
            minutesEstimate: 10,
            sourceChapter: "ch-lab-5-fuel-sleep-enginee",
            quiz: [
              {
                id: "q1",
                prompt: "Which supporting habit makes the protein work harder per meal?",
                options: ["8–10 g of fibre alongside the anchor", "Skipping breakfast", "Zero carbs all day"],
                answerIndex: 0,
                explanation: "Pair each anchor with 8–10 g of fibre — steadies energy and feeds satiety.",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "recovery-sleep",
    title: "Recovery & Healthy Ageing Academy",
    tagline: "Training breaks tissue down; sleep rebuilds it.",
    description:
      "Sleep hygiene, hydration, recovery-day engineering and rest-day wisdom — the cheapest performance enhancers on the market.",
    icon: "moon",
    accent: "indigo",
    orderIndex: 4,
    courses: [
      {
        id: "sleep-hydration",
        title: "Sleep & Hydration — The Secret Weapons",
        description: "The sleep hygiene checklist, hydration as joint lubrication, and the deload protocol.",
        sourceLabel: "Main Book — Chapter 8",
        lessons: [
          {
            id: "sleep-and-hydration",
            title: "The Secret Weapons: Sleep & Hydration",
            summary:
              "Protect wake time first, cool dark room, caffeine cut-off, 2–3 litres of water, and scheduled recovery days.",
            minutesEstimate: 10,
            sourceChapter: "ch-08",
            quiz: [
              {
                id: "q1",
                prompt: "Which anchor sets the whole circadian rhythm?",
                options: ["Bedtime", "Consistent wake time", "Melatonin gummies"],
                answerIndex: 1,
                explanation: "Wake time anchors the rhythm; bedtime follows it. Protect it like a strength day.",
              },
              {
                id: "q2",
                prompt: "How long before bed should caffeine be cut off?",
                options: ["1 hour", "8–10 hours", "Caffeine is always fine"],
                answerIndex: 1,
                explanation: "Caffeine cut-off 8–10 hours before bed; alcohol near bedtime fragments deep sleep.",
              },
              {
                id: "q3",
                prompt: "The urine hydration check aims for:",
                options: ["Fully clear", "Pale straw — not dark yellow, not fully clear", "Dark yellow"],
                answerIndex: 1,
                explanation: "Pale straw is the target; roughly 2–3 litres daily, more with sweat-heavy sessions.",
              },
            ],
          },
        ],
      },
      {
        id: "recovery-protocol",
        title: "The Recovery-Day Protocol",
        description: "Recovery is training: the checklist, the deload, and what not to do.",
        sourceLabel: "Main Book — Chapter 8 (recovery day)",
        lessons: [
          {
            id: "recovery-day-protocol",
            title: "The Recovery-Day Protocol",
            summary: "A recovery day is a training day whose job is adaptation — run the checklist.",
            minutesEstimate: 8,
            sourceChapter: "ch-08",
            prefixBlocks: [
              { type: "heading", level: 3, text: "The recovery-day checklist" },
              {
                type: "list",
                ordered: false,
                items: [
                  "An easy 20–30 minute walk.",
                  "10 minutes of mobility.",
                  "2–3 litres of water across the day.",
                  "Protein on target (three to four feedings).",
                  "Lights-out on schedule.",
                ],
              },
              {
                type: "paragraph",
                text: "What <strong>not</strong> to do: compensate with a hard session, or confuse stillness on the sofa with recovery. Match the format to the fatigue — stressed means mind-body and walking, not intervals.",
              },
            ],
            quiz: [
              {
                id: "q1",
                prompt: "Adaptation happens:",
                options: ["During workouts", "On rest days, during sleep", "Only in the gym"],
                answerIndex: 1,
                explanation: "Training seven days a week is training six days a week with extra inflammation.",
              },
              {
                id: "q2",
                prompt: "A deload week means:",
                options: ["Stop training entirely", "Same rhythm, 30–40% less volume, every 4–6 weeks", "Double volume"],
                answerIndex: 1,
                explanation: "It is not a reward you earn, it is a plan you keep — capacity swallows the deficit before it swallows you.",
              },
            ],
          },
        ],
      },
      {
        id: "rest-stories",
        title: "Stories — Rest Is Training",
        description: "Kiko the robot learns the recovery protocol the hard way.",
        sourceLabel: "Website story series",
        lessons: [
          {
            id: "kiko-learns-to-rest",
            title: "Story — Kiko Learns to Rest",
            summary: "A training robot with excellent hardware and terrible firmware discovers rest days.",
            minutesEstimate: 5,
            sourceChapter: "kiko-learns-to-rest",
            heroImage: "/content/books/html/img/main-book-fig21.png",
            quiz: [
              {
                id: "q1",
                prompt: "Kiko's new firmware line says:",
                options: [
                  "Never rest — streaks are everything",
                  "Rest days are scheduled training; missing them is a bug, not a feature",
                  "Rest only when injured",
                ],
                answerIndex: 1,
                explanation: "Red means stop the movement, not stop everything — and rest is on the menu.",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "consistency-habits",
    title: "Consistency & Habits Academy",
    tagline: "Motivation is weather; systems are climate.",
    description:
      "The plateau diagnostic, travel protocols, the never-miss-twice rule and the four habit levers — plus the comics that keep it human.",
    icon: "calendar-check",
    accent: "amber",
    orderIndex: 5,
    courses: [
      {
        id: "consistency-for-life",
        title: "Staying Consistent for Life",
        description: "Debug plateaus, travel without losing momentum, and build habits that survive real life.",
        sourceLabel: "Main Book — Chapter 9",
        lessons: [
          {
            id: "staying-consistent",
            title: "Staying Consistent for Life",
            summary:
              "The plateau diagnostic table, travel minimums, the never-miss-twice rule, the four habit levers and the 90-day arc.",
            minutesEstimate: 14,
            sourceChapter: "ch-09",
            quiz: [
              {
                id: "q1",
                prompt: "The rule that saves programs when life detonates your calendar:",
                options: ["Never miss twice", "Train through injuries", "Double every session"],
                answerIndex: 0,
                explanation: "One missed workout is life; two in a row is the start of a worse habit — the second slot gets the 10-minute version.",
              },
              {
                id: "q2",
                prompt: "Strength stalled for 4+ weeks with the same stimulus. First fix:",
                options: [
                  "Slow the eccentric tempo, add band tension, verify protein",
                  "Triple the volume",
                  "Quit strength for a month",
                ],
                answerIndex: 0,
                explanation: "Match the symptom to the fix in the plateau diagnostic — and change exactly one variable.",
              },
              {
                id: "q3",
                prompt: "The four habit levers are:",
                options: [
                  "Cue, tiny routine, identity, environment",
                  "Willpower, motivation, discipline, guilt",
                  "Alarm, app, tracker, rewards",
                ],
                answerIndex: 0,
                explanation: "Systems beat motivation: remove the daily decision, shrink the start, add cues, shape the environment.",
              },
            ],
          },
        ],
      },
      {
        id: "consistency-lab",
        title: "Workbook Lab 6 — Plateau Debugging",
        description: "Consistency engineering: design your habit system on paper.",
        sourceLabel: "Companion Workbook — Lab 6",
        lessons: [
          {
            id: "lab-6-consistency",
            title: "Lab 6 — Consistency Engineering & Plateau Debugging",
            summary: "The habit-lever worksheet and the plateau repair exercise.",
            minutesEstimate: 9,
            sourceChapter: "ch-lab-6-consistency-engine",
            quiz: [
              {
                id: "q1",
                prompt: "Habit stacking works because:",
                options: [
                  "It removes the daily decision by attaching to an existing routine",
                  "It uses willpower",
                  "Apps are required",
                ],
                answerIndex: 0,
                explanation: "'After I brush my teeth, I do two minutes of mobility' — anchoring beats willpower.",
              },
            ],
          },
        ],
      },
      {
        id: "comics-stories",
        title: "Comics & Stories",
        description: "The Weekend Hero and The Two-Day Rule — the system's failure modes, drawn.",
        sourceLabel: "Website comic & story series",
        lessons: [
          {
            id: "comic-the-weekend-hero",
            title: "Comic — The Weekend Hero",
            summary: "Everything on Monday, nothing by Wednesday. Mei learns the 10-minute minimum dose.",
            minutesEstimate: 4,
            heroImage: "/content/comics/comic-1-the-hero-week-1.png",
            prefixBlocks: [
              {
                type: "paragraph",
                text: "Mei goes from zero to hero every Monday — and by Wednesday the streak is dead. The 80/20 rule and the 10-minute dose exist to prevent exactly this. A rhythm you keep for decades beats a streak you defend for a month.",
              },
            ],
            quiz: [
              {
                id: "q1",
                prompt: "The Weekend Hero's failure mode is:",
                options: [
                  "Training too little",
                  "All the week's intensity packed into Monday, then vanishing",
                  "Sleeping too much",
                ],
                answerIndex: 1,
                explanation: "Most 40+ set-ups fail from too much intensity in too few days — spread the load.",
              },
            ],
          },
          {
            id: "comic-traffic-light",
            title: "Comic — The Traffic Light",
            summary: "The second comic in the series: act on the colour, not on your ego.",
            minutesEstimate: 4,
            heroImage: "/content/comics/comic-2-traffic-light.png",
            prefixBlocks: [
              {
                type: "paragraph",
                text: "Every sensation mid-exercise sorts into green, yellow or red — and the rule is to act on the colour, not on your ego. Yellow lights are negotiable; red lights are not.",
              },
            ],
            quiz: [
              {
                id: "q1",
                prompt: "Sharp, catching, radiating pain or swelling means:",
                options: ["Yellow — slow down", "Red — stop the movement immediately", "Green — push on"],
                answerIndex: 1,
                explanation: "Red lights stop the movement; persistent red lights go to a qualified clinician.",
              },
            ],
          },
          {
            id: "story-two-day-rule",
            title: "Story — The Two-Day Rule",
            summary: "Missing once is life; missing twice is the start of a new habit.",
            minutesEstimate: 4,
            sourceChapter: "the-two-day-rule",
            quiz: [
              {
                id: "q1",
                prompt: "The Two-Day Rule states:",
                options: [
                  "Never train two days in a row",
                  "Never miss twice — one miss is life, two starts a habit",
                  "Rest exactly two days per week",
                ],
                answerIndex: 1,
                explanation: "The schedule resumes at the next session, never at a punishment session.",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "planning-singapore",
    title: "Planning & Singapore Playbook Academy",
    tagline: "Rules you can execute are rules you cannot fool.",
    description:
      "HPB MOVE IT as the free group-fitness layer, the planner toolkit that validates your weeks, and the workbook labs that bridge them — plus the complete source-manual quick reference.",
    icon: "map",
    accent: "rose",
    orderIndex: 6,
    courses: [
      {
        id: "move-it",
        title: "HPB MOVE IT — Your Free Group-Fitness Layer",
        description: "Singapore's free instructor-led sessions and how to weave them into the system.",
        sourceLabel: "Main Book — Chapter 10",
        lessons: [
          {
            id: "hpb-move-it",
            title: "HPB MOVE IT: Your Free Group-Fitness Layer",
            summary:
              "The MOVE IT programme lineup, booking via Healthy 365, and the two-classes-plus-one-strength template.",
            minutesEstimate: 12,
            sourceChapter: "ch-10",
            quiz: [
              {
                id: "q1",
                prompt: "MOVE IT classes are booked through:",
                options: ["A gym membership", "The Healthy 365 app", "Walk-in only"],
                answerIndex: 1,
                explanation: "Healthy 365 doubles as scheduling hub and rewards tracker with Healthpoints and MVPA tracking.",
              },
              {
                id: "q2",
                prompt: "The book's complete weekly template with MOVE IT:",
                options: [
                  "Five HIIT classes",
                  "Two HPB classes (one cardio/interval, one mind-body) + one home strength session + one mobility/walk day",
                  "Only classes, no home training",
                ],
                answerIndex: 1,
                explanation: "Classes give aerobic base and accountability; they will not alone build maximal strength.",
              },
            ],
          },
        ],
      },
      {
        id: "planner-toolkit",
        title: "The Planner Toolkit",
        description: "The book's rules as executable code: WeekPlan data, validator codes, severity semantics.",
        sourceLabel: "Main Book — Chapter 11",
        lessons: [
          {
            id: "planner-toolkit",
            title: "The Planner Toolkit",
            summary:
              "The data model, the validator's error/warning/info codes, and where the ecosystem lives.",
            minutesEstimate: 11,
            sourceChapter: "ch-11",
            quiz: [
              {
                id: "q1",
                prompt: "E_STRENGTH_CONSECUTIVE fires when:",
                options: [
                  "Strength days are not adjacent — correct behaviour",
                  "Strength days touch (e.g. Mon+Tue)",
                  "There are zero strength days",
                ],
                answerIndex: 1,
                explanation: "Errors block, warnings advise, infos teach. E_MISSING_STRENGTH covers zero strength days.",
              },
              {
                id: "q2",
                prompt: "Severity semantics in the validator:",
                options: [
                  "All findings are equal",
                  "Errors block, warnings advise, infos teach",
                  "Warnings block the week",
                ],
                answerIndex: 1,
                explanation: "The tool states each finding, cites the rule, and lets scripts react via exit codes.",
              },
            ],
          },
        ],
      },
      {
        id: "singapore-labs",
        title: "Workbook Labs 7–8 — Singapore & Capstone",
        description: "The MOVE IT trial lab and the capstone that bridges to the planner.",
        sourceLabel: "Companion Workbook — Labs 7–8",
        lessons: [
          {
            id: "lab-7-singapore-playbook",
            title: "Lab 7 — The Singapore Playbook",
            summary: "Plan your own MOVE IT two-week trial with backup slots.",
            minutesEstimate: 8,
            sourceChapter: "ch-lab-7-the-singapore-play",
            quiz: [
              {
                id: "q1",
                prompt: "The trial structure the workbook asks you to run:",
                options: [
                  "One consistent time slot plus one backup, reviewed after two weeks",
                  "Ten different classes in one day",
                  "Whatever is closest",
                ],
                answerIndex: 0,
                explanation: "After two weeks, review which format you looked forward to and which venue was easiest — then double down.",
              },
            ],
          },
          {
            id: "lab-8-capstone",
            title: "Lab 8 — Capstone: Your 4-Week Plan",
            summary: "Re-test your baselines, assemble the 4-week plan, and meet your week as JSON.",
            minutesEstimate: 14,
            sourceChapter: "ch-lab-8-capstone-your-4-we",
            quiz: [
              {
                id: "q1",
                prompt: "Lab 8's planner bridge asks you to:",
                options: [
                  "Represent your designed week as a WeekPlan JSON and validate it",
                  "Delete the validator",
                  "Train only from apps",
                ],
                answerIndex: 0,
                explanation: "A week written in prose can argue with you; a WeekPlan parsed from JSON matches the types or fails loudly.",
              },
            ],
          },
        ],
      },
      {
        id: "reference",
        title: "Quick Reference",
        description: "Every rule the ecosystem executes, on one card.",
        sourceLabel: "Source Manual",
        lessons: [
          {
            id: "source-manual",
            title: "Source Manual — Quick Reference Card",
            summary: "Weekly targets, scheduling rules, 80/20, protein maths, traffic lights, validator codes.",
            minutesEstimate: 6,
            sourceChapter: "source-manual",
            quiz: [
              {
                id: "q1",
                prompt: "The weekly cardio target for adults 40+ is:",
                options: ["~150 min moderate (or 75 min vigorous)", "300 min hard", "No target"],
                answerIndex: 0,
                explanation: "~150 moderate minutes, built over 4–6 weeks in starting blocks (I_AEROBIC_BUILDUP).",
              },
              {
                id: "q2",
                prompt: "Balance work after 40:",
                options: ["Optional", "3+ days, 2–5 minutes", "Only for athletes"],
                answerIndex: 1,
                explanation: "Fall insurance — the pillar with the best return per minute invested.",
              },
            ],
          },
        ],
      },
    ],
  },
];

/** Flat list of every lesson definition (for integrity checks and the seed). */
export function allLessons() {
  return ACADEMIES.flatMap((a) =>
    a.courses.flatMap((c) =>
      c.lessons.map((l) => ({ academy: a, course: c, lesson: l })),
    ),
  );
}

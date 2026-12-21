// The 12-week transformation journey — ported from the book's 90-day arc
// (Chapter 9: days 1–30 form, 31–60 volume, 61–90 identity), the workbook's
// baseline re-test labs, the deload protocol (Chapter 8) and the weekly
// targets (Chapter 2). Each user tracks completion independently.

export interface JourneyTask {
  key: string;
  label: string;
  kind: "training" | "learning" | "habit" | "reflection" | "milestone";
  /** Lesson ids from the academies that satisfy a learning task. */
  lessonIds?: string[];
}

export interface JourneyWeek {
  weekNumber: number;
  title: string;
  theme: string;
  trainingObjectives: string[];
  learningObjectives: string[];
  tasks: JourneyTask[];
  habits: { habitKey: string; label: string; target: string }[];
  reflectionPrompt: string;
  checkpoint: string;
}

export const JOURNEY: JourneyWeek[] = [
  {
    weekNumber: 1,
    title: "Form First",
    theme: "Set up the system, not the streak.",
    trainingObjectives: [
      "Run two full-body strength sessions on non-consecutive days (Mon/Thu).",
      "Take one 20–30 minute easy walk on at least three days.",
    ],
    learningObjectives: [
      "Read Chapter 1 — The Over-40 Body.",
      "Read Chapter 2 — Your Weekly Blueprint.",
    ],
    tasks: [
      { key: "w1-assessment", label: "Complete your fitness assessment and generate your plan", kind: "milestone" },
      { key: "w1-read-ch1", label: "Read The Over-40 Body", kind: "learning", lessonIds: ["the-over-40-body"] },
      { key: "w1-read-ch2", label: "Read Your Weekly Blueprint", kind: "learning", lessonIds: ["your-weekly-blueprint"] },
      { key: "w1-strength-1", label: "Complete your first strength session", kind: "training" },
      { key: "w1-strength-2", label: "Complete your second strength session", kind: "training" },
      { key: "w1-zone", label: "Clear your 6×6-ft Movement Zone and run the chair test", kind: "habit" },
    ],
    habits: [
      { habitKey: "morning_mobility", label: "2 minutes of mobility after brushing teeth", target: "5+ days" },
    ],
    reflectionPrompt:
      "Which functional goal from Chapter 1's Table 1.1 is yours — the version with a person in it, not a mirror? Write it where you will see it.",
    checkpoint: "Two strength sessions completed, spaced apart. Your Movement Zone is ready.",
  },
  {
    weekNumber: 2,
    title: "The Weekly Blueprint",
    theme: "A training week is a portfolio, not a punishment.",
    trainingObjectives: [
      "Keep the strength pattern (Mon/Thu/Sat).",
      "Add the morning mobility flow and one brisk 20-minute walk.",
    ],
    learningObjectives: ["Read Chapter 3 — The At-Home Exercise Library."],
    tasks: [
      { key: "w2-read-ch3", label: "Read The At-Home Exercise Library", kind: "learning", lessonIds: ["the-exercise-library"] },
      { key: "w2-strength-1", label: "Strength session 1", kind: "training" },
      { key: "w2-strength-2", label: "Strength session 2", kind: "training" },
      { key: "w2-walks", label: "Three easy walks logged", kind: "training" },
      { key: "w2-fallback", label: "Write your 10-minute fallback card and put it in the Zone", kind: "habit" },
    ],
    habits: [
      { habitKey: "morning_mobility", label: "Morning mobility", target: "5+ days" },
      { habitKey: "balance_drill", label: "Balance drill (2–5 min)", target: "3+ days" },
    ],
    reflectionPrompt: "Which session felt best by time and energy — and which did you pick by guilt?",
    checkpoint: "All four scheduling rules honoured for one full week.",
  },
  {
    weekNumber: 3,
    title: "Protein First",
    theme: "Give every meal a visible protein anchor.",
    trainingObjectives: [
      "Keep the strength rhythm while adding protein on target.",
      "One low-impact cardio circuit (20 minutes).",
    ],
    learningObjectives: ["Read Chapter 7 — Protein-First Nutrition.", "Complete Workbook Lab 5."],
    tasks: [
      { key: "w3-read-ch7", label: "Read Protein-First Nutrition", kind: "learning", lessonIds: ["protein-first-nutrition"] },
      { key: "w3-target", label: "Compute your protein target in Nutrition & Protein", kind: "milestone" },
      { key: "w3-log-3", label: "Log protein on three different days", kind: "habit" },
      { key: "w3-strength-1", label: "Strength session 1", kind: "training" },
      { key: "w3-strength-2", label: "Strength session 2", kind: "training" },
    ],
    habits: [
      { habitKey: "morning_mobility", label: "Morning mobility", target: "5+ days" },
      { habitKey: "water_litres", label: "2–3 litres of water", target: "6+ days" },
    ],
    reflectionPrompt: "Which meal was easiest to anchor with 25–40 g of protein — and which needs a new default?",
    checkpoint: "Protein target set and logged on at least three days.",
  },
  {
    weekNumber: 4,
    title: "Form School",
    theme: "Film yourself; the phone is laboratory equipment.",
    trainingObjectives: [
      "Film one set of Chair-to-Stand and Glute Bridge from the side.",
      "Re-test your Lab 1 baselines and record the numbers.",
    ],
    learningObjectives: [
      "Complete Form School lessons (Chair-to-Stand, Glute Bridge, Dead Bug).",
      "Complete Workbook Lab 3 checklist.",
    ],
    tasks: [
      { key: "w4-form-school", label: "Complete the three Form School lessons", kind: "learning", lessonIds: ["form-school-chair-to-stand", "form-school-glute-bridge", "form-school-dead-bug"] },
      { key: "w4-film", label: "Film one set from the side for two Strength Six exercises", kind: "milestone" },
      { key: "w4-retest", label: "Re-test your baselines and record them in Progress", kind: "milestone" },
      { key: "w4-strength-1", label: "Strength session 1", kind: "training" },
      { key: "w4-strength-2", label: "Strength session 2", kind: "training" },
    ],
    habits: [
      { habitKey: "morning_mobility", label: "Morning mobility", target: "5+ days" },
      { habitKey: "sleep_hours", label: "7–8 hours of sleep", target: "5+ nights" },
    ],
    reflectionPrompt: "What did the side-view video reveal that the mirror never showed?",
    checkpoint: "Month-one checkpoint: form videos reviewed, baselines re-tested.",
  },
  {
    weekNumber: 5,
    title: "The Hybrid Engine",
    theme: "Alternate impact, rhythm and movement planes.",
    trainingObjectives: [
      "Add the third discipline: one zero-jump HIIT or kickboxing session.",
      "Use the Talk Test on every aerobic block.",
    ],
    learningObjectives: ["Read Chapter 5 — The Hybrid 40+ Engine.", "Read Chapter 6 — The Movement Library."],
    tasks: [
      { key: "w5-read-ch5", label: "Read The Hybrid 40+ Engine", kind: "learning", lessonIds: ["hybrid-engine"] },
      { key: "w5-read-ch6", label: "Read The Five-Discipline Movement Library", kind: "learning", lessonIds: ["movement-library"] },
      { key: "w5-hiit", label: "One zero-jump HIIT session (never back-to-back with strength)", kind: "training" },
      { key: "w5-strength-1", label: "Strength session 1", kind: "training" },
      { key: "w5-strength-2", label: "Strength session 2", kind: "training" },
    ],
    habits: [
      { habitKey: "balance_drill", label: "Balance drill", target: "3+ days" },
      { habitKey: "water_litres", label: "2–3 litres of water", target: "6+ days" },
    ],
    reflectionPrompt: "Count last week's hard minutes honestly. Is your hard share inside 20–25%?",
    checkpoint: "Five disciplines appear in your week; hard share within the 80/20 rule.",
  },
  {
    weekNumber: 6,
    title: "Deload & Sleep",
    theme: "Same rhythm, 30–40% less volume — capacity swallows the deficit.",
    trainingObjectives: [
      "Run the deload: same schedule, lighter sessions.",
      "Protect the sleep checklist on at least five nights.",
    ],
    learningObjectives: ["Read Chapter 8 — Sleep & Hydration.", "Read the Recovery-Day Protocol."],
    tasks: [
      { key: "w6-read-ch8", label: "Read Sleep & Hydration", kind: "learning", lessonIds: ["sleep-and-hydration"] },
      { key: "w6-recovery", label: "Read the Recovery-Day Protocol", kind: "learning", lessonIds: ["recovery-day-protocol"] },
      { key: "w6-deload", label: "Complete the deload week (lighter sessions)", kind: "training" },
      { key: "w6-waketime", label: "Fixed wake time, weekends included", kind: "habit" },
      { key: "w6-lesson-kiko", label: "Read the story: Kiko Learns to Rest", kind: "learning", lessonIds: ["kiko-learns-to-rest"] },
    ],
    habits: [
      { habitKey: "sleep_hours", label: "7–8 hours of sleep", target: "5+ nights" },
      { habitKey: "evening_winddown", label: "Evening wind-down stretch", target: "4+ nights" },
    ],
    reflectionPrompt: "What changed in your energy when the volume dropped for a week?",
    checkpoint: "Deload completed without vanishing — the rhythm survived on purpose.",
  },
  {
    weekNumber: 7,
    title: "Consistency Engineering",
    theme: "Never miss twice; every session has a fallback.",
    trainingObjectives: [
      "One session replaced by its 10-minute fallback is still a win.",
      "Keep two strength sessions in the diary.",
    ],
    learningObjectives: ["Read Chapter 9 — Staying Consistent for Life.", "Complete Workbook Lab 6."],
    tasks: [
      { key: "w7-read-ch9", label: "Read Staying Consistent for Life", kind: "learning", lessonIds: ["staying-consistent"] },
      { key: "w7-lab6", label: "Complete Workbook Lab 6", kind: "learning", lessonIds: ["lab-6-consistency"] },
      { key: "w7-strength-1", label: "Strength session 1", kind: "training" },
      { key: "w7-strength-2", label: "Strength session 2", kind: "training" },
      { key: "w7-comic", label: "Read the comics: The Weekend Hero & The Traffic Light", kind: "learning", lessonIds: ["comic-the-weekend-hero", "comic-traffic-light"] },
    ],
    habits: [
      { habitKey: "morning_mobility", label: "Morning mobility", target: "5+ days" },
      { habitKey: "steps", label: "Daily walks", target: "6+ days" },
    ],
    reflectionPrompt: "Write your cue-routine pair: 'After I ___, I do ___.' Install it this week.",
    checkpoint: "The habit system has spare parts: cue, tiny routine, identity, environment.",
  },
  {
    weekNumber: 8,
    title: "Two Months In — Progress Check",
    theme: "Month-two checkpoint: measure what matters.",
    trainingObjectives: [
      "Re-test the six baselines from Lab 1.",
      "Record weight and measurements in Progress.",
    ],
    learningObjectives: ["Review your Progress charts and add one milestone."],
    tasks: [
      { key: "w8-retest", label: "Re-test baselines and record in Progress", kind: "milestone" },
      { key: "w8-measure", label: "Log weight + one measurement this week", kind: "milestone" },
      { key: "w8-strength-1", label: "Strength session 1", kind: "training" },
      { key: "w8-strength-2", label: "Strength session 2", kind: "training" },
      { key: "w8-milestone", label: "Record one milestone you are proud of", kind: "reflection" },
    ],
    habits: [
      { habitKey: "sleep_hours", label: "7–8 hours of sleep", target: "5+ nights" },
      { habitKey: "balance_drill", label: "Balance drill", target: "3+ days" },
    ],
    reflectionPrompt: "Numbers beat feelings: which baseline moved, and which lever do you credit?",
    checkpoint: "Capability markers measured — either a better number or the same number at a harder version.",
  },
  {
    weekNumber: 9,
    title: "Community & Climate",
    theme: "Accountability beats motivation — borrow some.",
    trainingObjectives: [
      "One group or outdoor session (HPB MOVE IT class, park session, or family activity).",
      "Keep the home strength rhythm.",
    ],
    learningObjectives: ["Read Chapter 10 — HPB MOVE IT.", "Complete Workbook Lab 7."],
    tasks: [
      { key: "w9-read-ch10", label: "Read HPB MOVE IT", kind: "learning", lessonIds: ["hpb-move-it"] },
      { key: "w9-lab7", label: "Complete Workbook Lab 7", kind: "learning", lessonIds: ["lab-7-singapore-playbook"] },
      { key: "w9-group", label: "Attend one group/outdoor session", kind: "training" },
      { key: "w9-strength-1", label: "Strength session 1", kind: "training" },
      { key: "w9-strength-2", label: "Strength session 2", kind: "training" },
    ],
    habits: [
      { habitKey: "morning_mobility", label: "Morning mobility", target: "5+ days" },
      { habitKey: "water_litres", label: "2–3 litres of water", target: "6+ days" },
    ],
    reflectionPrompt: "Which format did you look forward to — and which venue was easiest to reach?",
    checkpoint: "One external accountability layer added to the system.",
  },
  {
    weekNumber: 10,
    title: "Progress One Lever",
    theme: "Form first, then one lever per step.",
    trainingObjectives: [
      "Pull exactly one progression lever (tempo: 3–4 s lowering) on your hardest exercise.",
      "Third strength session or longer walk-jog session if recovered.",
    ],
    learningObjectives: ["Read Chapter 11 — The Planner Toolkit.", "Validate your current week in the Training Planner."],
    tasks: [
      { key: "w10-read-ch11", label: "Read The Planner Toolkit", kind: "learning", lessonIds: ["planner-toolkit"] },
      { key: "w10-lever", label: "Add 3–4 s lowering to one exercise", kind: "training" },
      { key: "w10-validate", label: "Validate this week's plan with the planner", kind: "milestone" },
      { key: "w10-strength-1", label: "Strength session 1", kind: "training" },
      { key: "w10-strength-2", label: "Strength session 2", kind: "training" },
    ],
    habits: [
      { habitKey: "morning_mobility", label: "Morning mobility", target: "5+ days" },
      { habitKey: "sleep_hours", label: "7–8 hours of sleep", target: "5+ nights" },
    ],
    reflectionPrompt: "Which lever did you pull, and what changed in the last two reps?",
    checkpoint: "One lever pulled cleanly — never two at once.",
  },
  {
    weekNumber: 11,
    title: "Peak Week",
    theme: "Own the tempo; earn the effort.",
    trainingObjectives: [
      "Run the full 30-minute strength circuit at your current progression.",
      "One longer aerobic session (40+ minutes easy).",
    ],
    learningObjectives: ["Review the Ready-to-Use Workouts menu."],
    tasks: [
      { key: "w11-circuit", label: "Full 30-minute strength circuit", kind: "training" },
      { key: "w11-aerobic", label: "One 40+ minute easy aerobic session", kind: "training" },
      { key: "w11-strength-1", label: "Strength session 1", kind: "training" },
      { key: "w11-strength-2", label: "Strength session 2", kind: "training" },
      { key: "w11-workouts", label: "Read Ready-to-Use Workouts", kind: "learning", lessonIds: ["ready-to-use-workouts"] },
    ],
    habits: [
      { habitKey: "morning_mobility", label: "Morning mobility", target: "5+ days" },
      { habitKey: "evening_winddown", label: "Evening wind-down", target: "4+ nights" },
    ],
    reflectionPrompt: "Where were you in week 1 — and what can you do now that you could not then?",
    checkpoint: "Hardest week of the programme, absorbed without red lights.",
  },
  {
    weekNumber: 12,
    title: "Capstone & Identity",
    theme: "Become someone who trains for life.",
    trainingObjectives: [
      "Final re-test: all six baselines, recorded.",
      "Draft your next cycle (4, 8 or 12 weeks) from the planner.",
    ],
    learningObjectives: ["Complete Workbook Lab 8 — the capstone."],
    tasks: [
      { key: "w12-lab8", label: "Complete the Lab 8 capstone", kind: "learning", lessonIds: ["lab-8-capstone"] },
      { key: "w12-retest", label: "Final baseline re-test recorded", kind: "milestone" },
      { key: "w12-nextplan", label: "Generate your next training plan", kind: "milestone" },
      { key: "w12-celebrate", label: "Write the week-12 reflection and one milestone", kind: "reflection" },
    ],
    habits: [
      { habitKey: "morning_mobility", label: "Morning mobility", target: "5+ days" },
      { habitKey: "sleep_hours", label: "7–8 hours of sleep", target: "5+ nights" },
    ],
    reflectionPrompt:
      "Say the identity sentence out loud: 'I am someone who trains for life.' What evidence from these 12 weeks supports it?",
    checkpoint: "Transformation complete — the system transfers to you. Generate your next cycle.",
  },
];

export function getJourneyWeek(weekNumber: number): JourneyWeek | undefined {
  return JOURNEY.find((w) => w.weekNumber === weekNumber);
}

// Protein food reference — ported from the book's meal templates
// (Chapter 7, Table 7.2) and the portioning hand method (7.3).

export interface ProteinFood {
  name: string;
  serving: string;
  proteinG: number;
  slot: ("breakfast" | "lunch" | "dinner" | "snack")[];
  note?: string;
}

export const PROTEIN_FOODS: ProteinFood[] = [
  { name: "Greek yogurt, plain", serving: "1 cup (200 g)", proteinG: 20, slot: ["breakfast", "snack"], note: "Add berries and chia." },
  { name: "Eggs", serving: "2 whole + ½ cup egg whites", proteinG: 32, slot: ["breakfast"], note: "Scramble with spinach." },
  { name: "Cottage cheese", serving: "½ cup (113 g)", proteinG: 14, slot: ["breakfast", "snack"] },
  { name: "Whey or plant protein shake", serving: "1 scoop with water/milk", proteinG: 25, slot: ["breakfast", "snack"] },
  { name: "Mediterranean tuna salad wrap", serving: "1 can tuna (140 g)", proteinG: 30, slot: ["lunch"] },
  { name: "Tofu & edamame grain bowl", serving: "150 g firm tofu + ½ cup edamame", proteinG: 28, slot: ["lunch"], note: "Plant-based anchor." },
  { name: "Chickpea salad wrap", serving: "1 cup chickpeas", proteinG: 15, slot: ["lunch"] },
  { name: "Baked salmon", serving: "1 fillet (150 g)", proteinG: 34, slot: ["dinner"], note: "Roast potatoes and broccoli alongside." },
  { name: "Chicken thigh or breast", serving: "1 palm-sized portion (120 g)", proteinG: 32, slot: ["lunch", "dinner"] },
  { name: "Turkey or lentil chili", serving: "1 bowl (300 g)", proteinG: 27, slot: ["dinner"] },
  { name: "Tempeh", serving: "100 g", proteinG: 19, slot: ["lunch", "dinner"] },
  { name: "Roasted chickpeas", serving: "½ cup", proteinG: 8, slot: ["snack"] },
  { name: "Edamame, steamed", serving: "1 cup in pods", proteinG: 12, slot: ["snack"] },
  { name: "Turkey roll-ups", serving: "3 slices + cheese", proteinG: 18, slot: ["snack"] },
  { name: "Sardines on toast", serving: "1 tin (90 g)", proteinG: 22, slot: ["lunch", "snack"], note: "Bones in = bonus calcium." },
  { name: "Milk, fresh", serving: "1 glass (250 ml)", proteinG: 9, slot: ["breakfast", "snack"] },
];

/** The hand method (Chapter 7.3) as a reference card. */
export const HAND_METHOD = [
  { part: "1–2 palms", what: "Protein anchor — chicken, fish, eggs, Greek yogurt, tofu, tempeh, lean meat" },
  { part: "1–2 fists", what: "Vegetables" },
  { part: "0–1 cupped hand", what: "Smart carbs — oats, rice, potatoes, fruit, legumes (more on HIIT/jog days, lighter on recovery days)" },
  { part: "1 thumb", what: "Healthy fats — olive oil, nuts, avocado, seeds" },
];

export const NUTRITION_EDUCATION_NOTES = [
  "Protein targets in this app are general educational estimates — not medical or dietetic advice.",
  "If you manage a medical condition (kidney disease, diabetes), ask a registered dietitian before changing protein or hydration habits.",
  "Aim for the daily range, not perfection: consistency across weeks beats a single perfect day.",
];

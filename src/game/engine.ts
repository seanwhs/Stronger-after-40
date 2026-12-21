// FormForge — pure game logic for the 3D training simulator.
// Ported verbatim from the original repository's website/src/game/engine.ts.
// The scoring encodes the book's tempo rules: slow controlled lowering,
// honest depth, no rushing. Same values the planner validates at week level.

export type Phase = "down" | "hold" | "up" | "rest";

export interface Challenge {
  id: string;
  name: string;
  blurb: string;
  reps: number;
  /** seconds of each phase — the metronome the player matches */
  downSecs: number;
  holdSecs: number;
  upSecs: number;
  /** tolerated timing error (seconds) for a green rating */
  tolerance: number;
  cue: string;
  tip: string;
}

export const CHALLENGES: Challenge[] = [
  {
    id: "learn",
    name: "First Contact",
    blurb: "Learn the Chair-to-Stand rhythm. Generous windows, three reps.",
    reps: 3,
    downSecs: 3,
    holdSecs: 1,
    upSecs: 2,
    tolerance: 0.9,
    cue: "Hinge hips back, chest proud — tap, don't collapse.",
    tip: "Green light: effort you can breathe through. The chair caps your depth, so focus on tempo.",
  },
  {
    id: "tempo",
    name: "Tempo Master",
    blurb: "Four-second lowering — the eccentric multiplier from Chapter 2.",
    reps: 5,
    downSecs: 4,
    holdSecs: 1,
    upSecs: 2,
    tolerance: 0.7,
    cue: "Lower for 4 seconds. Slow eccentric, quiet landing.",
    tip: "Slowing the lowering phase multiplies muscle tension without adding weight — the safest progression lever.",
  },
  {
    id: "endurance",
    name: "Endurance Eight",
    blurb: "Eight clean reps. Streak bonus for back-to-back greens.",
    reps: 8,
    downSecs: 3,
    holdSecs: 0.5,
    upSecs: 1.5,
    tolerance: 0.8,
    cue: "Own the rhythm: nobody scores by rushing.",
    tip: "Two strength days per week, never back-to-back — this set is the work; tomorrow's walk is where you grow.",
  },
];

export interface RepScore {
  index: number;
  rating: "green" | "yellow" | "red";
  points: number;
  messages: string[];
  /** how close actual phase durations were to targets */
  downErr: number;
  holdErr: number;
  upErr: number;
  depthOk: boolean;
}

export interface GameState {
  challenge: Challenge;
  repIndex: number;
  phase: Phase;
  phaseStart: number;
  /** 0..1 target depth of the current phase (for the ghost overlay) */
  targetDepth: number;
  /** 0..1 depth the player currently holds */
  depth: number;
  pressStart: number;
  downDuration: number;
  upDuration: number;
  holdDuration: number;
  score: number;
  streak: number;
  bestStreak: number;
  scores: RepScore[];
  finished: boolean;
  lastFeedback: string | null;
  feedbackFlash: "green" | "yellow" | "red" | null;
}

export function createGame(challenge: Challenge, now: number): GameState {
  return {
    challenge,
    repIndex: 0,
    phase: "rest",
    phaseStart: now,
    targetDepth: 0,
    depth: 0,
    pressStart: 0,
    downDuration: 0,
    upDuration: 0,
    holdDuration: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    scores: [],
    finished: false,
    lastFeedback: challenge.tip,
    feedbackFlash: null,
  };
}

export const DEPTH_MAX = 0.94; // "tap the seat" depth
export const DEPTH_MIN_GREEN = 0.72; // honest depth window
export const DEPTH_TOO_DEEP = 0.985;

/** Called once per frame while a key/button is held. */
export function press(state: GameState, now: number): void {
  if (state.finished) return;
  if (state.phase === "rest") {
    state.phase = "down";
    state.phaseStart = now;
    state.pressStart = now;
    state.downDuration = 0;
    state.holdDuration = 0;
    state.upDuration = 0;
  }
  const held = (now - state.pressStart) / 1000;
  const elapsed = (now - state.phaseStart) / 1000;
  if (state.phase === "down") {
    state.downDuration = held;
    // depth follows how long you've been descending, capped by DEPTH_MAX
    const t = Math.min(1, elapsed / state.challenge.downSecs);
    state.targetDepth = t * DEPTH_MAX;
    state.depth = Math.min(DEPTH_MAX, state.depth + 0.016 * (1 + held * 0.2));
    if (elapsed >= state.challenge.downSecs) {
      state.phase = "hold";
      state.phaseStart = now;
      state.holdDuration = 0;
    }
  } else if (state.phase === "hold") {
    state.holdDuration = held;
    state.targetDepth = DEPTH_MAX;
    state.depth = Math.min(DEPTH_MAX, state.depth + 0.012);
  }
}

/** Called once per frame while the key/button is NOT held. */
export function releaseTick(state: GameState, now: number, dt: number): void {
  if (state.finished || state.phase === "rest") return;
  const held = (now - state.pressStart) / 1000;
  if (state.phase === "down") {
    state.downDuration = held;
    // released early — snap to the up phase from current depth
    finishRep(state, now);
    return;
  }
  if (state.phase === "hold") {
    // released at/after the hold — begin the up phase
    state.upDuration = 0;
    state.phase = "up";
    state.phaseStart = now;
  }
  if (state.phase === "up") {
    state.upDuration = held - state.downDuration - state.holdDuration;
    state.depth = Math.max(0, state.depth - dt * 1.6);
    state.targetDepth = 0;
    if (state.depth <= 0.001) {
      state.depth = 0;
      finishRep(state, now);
    }
  }
}

function finishRep(state: GameState, now: number): void {
  const c = state.challenge;
  const tol = c.tolerance;
  const downErr = Math.abs(state.downDuration - c.downSecs);
  const holdErr = Math.abs(state.holdDuration - c.holdSecs);
  const upErr = Math.abs(state.upDuration - c.upSecs);
  const depthOk = state.depth >= DEPTH_MIN_GREEN && state.depth <= DEPTH_TOO_DEEP;
  const messages: string[] = [];

  let rating: RepScore["rating"] = "green";
  if (!depthOk) {
    rating = "red";
    messages.push(
      state.depth < DEPTH_MIN_GREEN
        ? "Too shallow — tap the seat. Depth is the exercise."
        : "Too deep — that is past the chair. Control beats range.",
    );
  }
  if (downErr > tol) {
    rating = rating === "red" ? "red" : "yellow";
    messages.push(
      state.downDuration < c.downSecs
        ? `Lowered too fast (${state.downDuration.toFixed(1)}s vs ${c.downSecs}s) — slow the eccentric.`
        : `Lowered too slowly (${state.downDuration.toFixed(1)}s vs ${c.downSecs}s) — keep it moving.`,
    );
  }
  if (holdErr > tol && c.holdSecs > 0) {
    rating = rating === "red" ? "red" : "yellow";
    messages.push(c.holdSecs > 0 ? "Missed the top pause — squeeze, then rise." : "");
  }
  if (upErr > tol * 1.4) {
    rating = rating === "red" ? "red" : "yellow";
    messages.push("Rushed the rise — drive through mid-foot, then stand tall.");
  }
  if (messages.length === 0) {
    messages.push("Clean rep. Honest depth, honest tempo.");
  }

  const base = rating === "green" ? 100 : rating === "yellow" ? 55 : 15;
  const depthBonus = depthOk ? 20 : 0;
  const streakBonus = rating === "green" ? state.streak * 5 : 0;
  const points = base + depthBonus + streakBonus;

  state.score += points;
  state.streak = rating === "green" ? state.streak + 1 : 0;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  state.scores.push({
    index: state.repIndex + 1,
    rating,
    points,
    messages: messages.filter(Boolean),
    downErr,
    holdErr,
    upErr,
    depthOk,
  });
  state.lastFeedback = messages.filter(Boolean).join(" ");
  state.feedbackFlash = rating;

  state.repIndex += 1;
  if (state.repIndex >= c.reps) {
    state.finished = true;
  } else {
    state.phase = "rest";
    state.targetDepth = 0;
    state.phaseStart = now;
  }
}

export function totalPossible(challenge: Challenge): number {
  return challenge.reps * 120 + challenge.reps * 20 + (challenge.reps * (challenge.reps - 1) * 5) / 2;
}

export function gradePercent(state: GameState): number {
  const max = totalPossible(state.challenge);
  return Math.round((state.score / max) * 100);
}

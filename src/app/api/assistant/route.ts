import { NextResponse } from "next/server";
import { getVerifiedUserId, getPreferences } from "@/lib/auth";
import * as learning from "@/lib/data/learning";
import { aiChatSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Daily message cap per user — basic abuse protection (see SECURITY.md). */
const DAILY_MESSAGE_LIMIT = 30;

const SYSTEM_PROMPT = `You are the Stronger After 40 study assistant — an educational guide for adults aged 40 and above learning about strength, mobility, cardio, protein-first nutrition, sleep and recovery.

Hard rules:
- Educational guidance only. NEVER diagnose medical conditions, never prescribe treatment or medication, never interpret symptoms as medical advice.
- If a user describes sharp, radiating, or persistent pain, tell them to stop the activity and consult a qualified clinician.
- Ground answers in the Stronger After 40 system when relevant: the Strength Six (Chair-to-Stand, Incline Push-Up, Band/Towel Row, Glute Bridge, Dead Bug, Assisted Split Squat), the traffic-light rule (green continue / yellow regress / red stop), the four scheduling rules, the 80/20 intensity rule, 1.2–1.6 g/kg protein with 25–40 g per meal, and never two full rest days in a row.
- Keep answers concise (under 250 words), warm, and practical for adults 40+. Use plain language.
- You are AI-generated educational guidance, not a coach, doctor or physiotherapist. State that plainly when the question borders on personal medical judgement.`;

function aiConfig() {
  const baseUrl = process.env.AI_BASE_URL?.trim();
  const apiKey = process.env.AI_API_KEY?.trim();
  const model = process.env.AI_MODEL?.trim();
  if (!baseUrl || !apiKey || !model) return null;
  return { baseUrl, apiKey, model };
}

export async function POST(request: Request) {
  const userId = await getVerifiedUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  }

  const config = aiConfig();
  if (!config) {
    return NextResponse.json(
      {
        error:
          "The AI assistant is not configured on this deployment. It stays optional — everything else in the app works without it. Set AI_BASE_URL, AI_API_KEY and AI_MODEL server-side to enable it.",
      },
      { status: 503 },
    );
  }

  const prefs = await getPreferences(userId);
  if (prefs && prefs.aiAssistantEnabled === false) {
    return NextResponse.json({ error: "The AI assistant is switched off in your settings." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const parsed = aiChatSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request: message too long or malformed." }, { status: 400 });
  }
  const { message, conversationId } = parsed.data;

  const used = await learning.countTodayAiMessages(userId);
  if (used >= DAILY_MESSAGE_LIMIT) {
    return NextResponse.json(
      { error: `Daily limit reached (${DAILY_MESSAGE_LIMIT} messages). It resets at midnight.` },
      { status: 429 },
    );
  }

  // Resolve or create the conversation (ownership-checked in data layer).
  let convId = conversationId ?? null;
  if (convId) {
    const history = await learning.getMessages(convId, userId);
    if (history.length === 0) convId = null; // not owned or empty — start fresh
  }
  if (!convId) {
    const conv = await learning.createConversation(userId, message.slice(0, 60));
    convId = conv.id;
  }
  const history = await learning.getMessages(convId, userId);

  await learning.addMessage(convId, userId, "user", message);

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 45_000);
    const upstream = await fetch(`${config.baseUrl.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        temperature: 0.5,
        max_tokens: 600,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          ...history.slice(-12).map((m) => ({ role: m.role, content: m.content })),
          { role: "user", content: message },
        ],
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!upstream.ok) {
      return NextResponse.json(
        { error: "The AI provider returned an error. Try again shortly." },
        { status: 502 },
      );
    }
    const payload = (await upstream.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const reply = payload.choices?.[0]?.message?.content?.trim();
    if (!reply) {
      return NextResponse.json({ error: "Empty response from the AI provider." }, { status: 502 });
    }

    await learning.addMessage(convId, userId, "assistant", reply);
    await learning.incrementAiUsage(userId);

    return NextResponse.json({
      conversationId: convId,
      reply,
      remainingToday: Math.max(0, DAILY_MESSAGE_LIMIT - used - 1),
      note: "AI-generated educational guidance — not medical advice.",
    });
  } catch {
    return NextResponse.json(
      { error: "Could not reach the AI provider. Try again shortly." },
      { status: 502 },
    );
  }
}

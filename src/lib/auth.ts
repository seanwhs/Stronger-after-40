// Server-side identity helpers.
//
// RULE: the user id ALWAYS comes from Clerk's verified session — never from a
// form field, query parameter or client-supplied payload. Every data-access
// function takes the id produced here, which is what makes per-user data
// isolation enforceable in one place. See SECURITY.md.

import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { profiles, userPreferences } from "@/lib/db/schema";

/** The verified Clerk user id, or null when signed out. */
export async function getVerifiedUserId(): Promise<string | null> {
  const { userId } = await auth();
  return userId ?? null;
}

/**
 * Require a signed-in user id (for server actions and route handlers).
 * Throws instead of redirecting so callers can surface safe errors.
 */
export async function requireUserId(): Promise<string> {
  const userId = await getVerifiedUserId();
  if (!userId) {
    throw new Error("UNAUTHENTICATED");
  }
  return userId;
}

/**
 * Require a signed-in user for a page render — redirects to sign-in.
 * Returns the verified id plus the caller's display name when known.
 */
export async function requirePageUser(): Promise<{ userId: string; displayName: string | null }> {
  const userId = await getVerifiedUserId();
  if (!userId) redirect("/sign-in");
  const user = await currentUser();
  const name =
    user?.firstName ?? user?.username ?? (user?.emailAddresses[0]?.emailAddress.split("@")[0] ?? null);
  return { userId, displayName: name ?? null };
}

/**
 * Idempotently ensure the profile + preference rows exist for the verified
 * Clerk user. Called on first authenticated render (and cheap afterwards).
 */
export async function ensureProfile(userId: string, displayName?: string | null): Promise<void> {
  const db = getDb();
  await db
    .insert(profiles)
    .values({ clerkUserId: userId, displayName: displayName ?? null })
    .onConflictDoNothing({ target: profiles.clerkUserId });
  await db
    .insert(userPreferences)
    .values({ clerkUserId: userId })
    .onConflictDoNothing({ target: userPreferences.clerkUserId });
}

/** Load the caller's profile (server-side only). */
export async function getProfile(userId: string) {
  const db = getDb();
  const rows = await db.select().from(profiles).where(eq(profiles.clerkUserId, userId)).limit(1);
  return rows[0] ?? null;
}

/** Load the caller's preferences (server-side only). */
export async function getPreferences(userId: string) {
  const db = getDb();
  const rows = await db
    .select()
    .from(userPreferences)
    .where(eq(userPreferences.clerkUserId, userId))
    .limit(1);
  return rows[0] ?? null;
}

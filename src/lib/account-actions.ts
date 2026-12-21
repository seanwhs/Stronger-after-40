"use server";

// Account-level server actions: full data deletion (DB side).
// Deleting the Clerk account itself is done by the user through Clerk's
// account management UI (UserButton → Manage account), which is the safest
// path and needs no extra backend permissions.

import { revalidatePath } from "next/cache";
import { requireUserId } from "@/lib/auth";
import { deleteAccountData } from "@/lib/data/account";

export type ActionResult = { ok: true } | { ok: false; error: string };

export async function deleteAccountAction(): Promise<ActionResult> {
  try {
    const userId = await requireUserId();
    await deleteAccountData(userId);
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "Deletion failed" };
  }
}

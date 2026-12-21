import { NextResponse } from "next/server";
import { getVerifiedUserId } from "@/lib/auth";
import { exportUserData } from "@/lib/data/account";

export const dynamic = "force-dynamic";

/** Personal data export — the caller's own records only, as a JSON download. */
export async function GET() {
  const userId = await getVerifiedUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
  }
  const data = await exportUserData(userId);
  return new NextResponse(JSON.stringify(data, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="stronger-after-40-export-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}

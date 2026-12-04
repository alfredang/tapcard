import { NextResponse } from "next/server";
import { getMobileUserId } from "@/lib/mobile-auth";
import { analyticsSummary } from "@/lib/analytics-summary";

// ─────────────────────────────────────────────────────────────────────────────
// Mobile analytics summary — aggregates the signed-in user's card events
// (views, taps) for the app's "card performance" screen, plus the people
// captured: leads (every Lead row — card form, app scans, imports — not only
// LEAD_SUBMIT events) and saved contacts. Read-only; events are ingested
// publicly from the card page via /api/analytics. Same numbers as the web
// /analytics page (src/lib/analytics-summary.ts).
// ─────────────────────────────────────────────────────────────────────────────

export async function GET(req: Request) {
  const userId = getMobileUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(await analyticsSummary(userId));
}

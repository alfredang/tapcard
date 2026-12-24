import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getMobileUserId } from "@/lib/mobile-auth";
import { authorizeUrl, linkedinConfigured, signState } from "@/lib/linkedin-connect";

// POST { cardId } → { url }: LinkedIn's sign-in page for the app to open in
// its sign-in sheet. See src/lib/linkedin-connect.ts for the whole flow.

const schema = z.object({ cardId: z.string().min(1) });

export async function POST(req: Request) {
  const userId = getMobileUserId(req);
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!linkedinConfigured()) {
    return NextResponse.json(
      { error: "LinkedIn photos aren't switched on for LahLah Card yet.", configured: false },
      { status: 503 },
    );
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "cardId is required" }, { status: 400 });
  const card = await prisma.card.findUnique({
    where: { id: parsed.data.cardId },
    select: { userId: true },
  });
  if (!card || card.userId !== userId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ url: authorizeUrl(signState(userId, parsed.data.cardId)) });
}

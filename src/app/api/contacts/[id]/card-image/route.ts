import { NextResponse } from "next/server";
import { getUserId } from "@/lib/session";
import { deleteCardImage, getCardImage, putCardImage } from "@/lib/contact-card-image";

// A contact's scanned business-card photo for the web CRM (session cookie).
// GET streams it (usable as an <img src>), PUT stores the raw image body,
// DELETE removes it.

type Ctx = { params: Promise<{ id: string }> };
const unauthorized = () => NextResponse.json({ error: "Unauthorized" }, { status: 401 });

export async function GET(_req: Request, { params }: Ctx) {
  const userId = await getUserId();
  if (!userId) return unauthorized();
  return getCardImage(userId, (await params).id);
}

export async function PUT(req: Request, { params }: Ctx) {
  const userId = await getUserId();
  if (!userId) return unauthorized();
  return putCardImage(req, userId, (await params).id);
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const userId = await getUserId();
  if (!userId) return unauthorized();
  return deleteCardImage(userId, (await params).id);
}

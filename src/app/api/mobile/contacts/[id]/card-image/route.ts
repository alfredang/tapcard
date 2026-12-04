import { NextResponse } from "next/server";
import { getMobileUserId } from "@/lib/mobile-auth";
import { deleteCardImage, getCardImage, putCardImage } from "@/lib/contact-card-image";

// A contact's scanned business-card photo for the apps (bearer token).
// GET streams it, PUT stores the raw image body, DELETE removes it.

type Ctx = { params: Promise<{ id: string }> };
const unauthorized = () => NextResponse.json({ error: "Unauthorized" }, { status: 401 });

export async function GET(req: Request, { params }: Ctx) {
  const userId = getMobileUserId(req);
  if (!userId) return unauthorized();
  return getCardImage(userId, (await params).id);
}

export async function PUT(req: Request, { params }: Ctx) {
  const userId = getMobileUserId(req);
  if (!userId) return unauthorized();
  return putCardImage(req, userId, (await params).id);
}

export async function DELETE(req: Request, { params }: Ctx) {
  const userId = getMobileUserId(req);
  if (!userId) return unauthorized();
  return deleteCardImage(userId, (await params).id);
}

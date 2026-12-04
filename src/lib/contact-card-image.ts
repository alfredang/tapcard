import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

// ─────────────────────────────────────────────────────────────────────────────
// A contact's scanned business-card photo. Stored with the account (its own
// table, ContactCardImage) so it follows the user to any phone and shows on
// the web CRM. The apps upload the JPEG they captured; reads stream it back.
// Shared by /api/contacts/[id]/card-image (web session) and
// /api/mobile/contacts/[id]/card-image (bearer token).
// ─────────────────────────────────────────────────────────────────────────────

/// Biggest photo accepted. The apps send ~1600 px JPEGs (a few hundred KB).
export const CARD_IMAGE_MAX_BYTES = 4 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic"];

/// `cardImageAt` on a contact: when its card photo last changed (ISO), or null.
/// Clients compare it with their cached copy to know when to download again.
export const cardImageInclude = { cardImage: { select: { updatedAt: true } } } as const;

export function withCardImageAt<T extends { cardImage?: { updatedAt: Date } | null }>(
  contact: T,
): Omit<T, "cardImage"> & { cardImageAt: string | null } {
  const { cardImage, ...rest } = contact;
  return { ...rest, cardImageAt: cardImage?.updatedAt.toISOString() ?? null };
}

async function owned(userId: string, contactId: string) {
  const contact = await prisma.contact.findUnique({
    where: { id: contactId },
    select: { userId: true },
  });
  return contact?.userId === userId;
}

export async function getCardImage(userId: string, contactId: string) {
  if (!(await owned(userId, contactId))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const image = await prisma.contactCardImage.findUnique({ where: { contactId } });
  if (!image) return NextResponse.json({ error: "No card photo" }, { status: 404 });
  return new NextResponse(new Uint8Array(image.data), {
    headers: {
      "Content-Type": image.mimeType,
      "Cache-Control": "private, max-age=86400",
      "Last-Modified": image.updatedAt.toUTCString(),
    },
  });
}

/// Body: the raw image bytes, with its Content-Type.
export async function putCardImage(req: Request, userId: string, contactId: string) {
  if (!(await owned(userId, contactId))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const mimeType = (req.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  if (!TYPES.includes(mimeType)) {
    return NextResponse.json({ error: "Send a JPEG, PNG, WebP or HEIC image" }, { status: 415 });
  }
  const bytes = new Uint8Array(await req.arrayBuffer());
  if (bytes.byteLength === 0) {
    return NextResponse.json({ error: "Empty image" }, { status: 400 });
  }
  if (bytes.byteLength > CARD_IMAGE_MAX_BYTES) {
    return NextResponse.json({ error: "The photo is too large (4 MB max)" }, { status: 413 });
  }
  const image = await prisma.contactCardImage.upsert({
    where: { contactId },
    create: { contactId, data: bytes, mimeType },
    update: { data: bytes, mimeType },
    select: { updatedAt: true },
  });
  return NextResponse.json({ cardImageAt: image.updatedAt.toISOString() });
}

export async function deleteCardImage(userId: string, contactId: string) {
  if (!(await owned(userId, contactId))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  await prisma.contactCardImage.deleteMany({ where: { contactId } });
  return NextResponse.json({ ok: true });
}

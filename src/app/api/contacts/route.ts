import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getUserId } from "@/lib/session";
import { contactSchema } from "@/lib/validators";
import { cardImageInclude, withCardImageAt } from "@/lib/contact-card-image";
import { withWhatsappDefault } from "@/lib/contact-defaults";

export async function GET(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const q = new URL(req.url).searchParams.get("q")?.trim();
  const contacts = await prisma.contact.findMany({
    where: {
      userId,
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { company: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    include: cardImageInclude,
  });
  return NextResponse.json({ contacts: contacts.map(withCardImageAt) });
}

// Create a contact. `fromLeadId`: the web matched this person to a lead and
// the user chose "Update": the lead becomes this contact (the client sends
// the merged fields) and is removed from the Leads inbox, like the apps.
export async function POST(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 },
    );
  }
  const fromLeadId =
    body && typeof body.fromLeadId === "string" && body.fromLeadId ? body.fromLeadId : null;
  if (fromLeadId) {
    const lead = await prisma.lead.findUnique({ where: { id: fromLeadId }, select: { userId: true } });
    if (lead?.userId !== userId) return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  }

  const contact = await prisma.$transaction(async (tx) => {
    const created = await tx.contact.create({
      data: { ...withWhatsappDefault(parsed.data), userId },
      include: cardImageInclude,
    });
    if (fromLeadId) await tx.lead.delete({ where: { id: fromLeadId } });
    return created;
  });
  return NextResponse.json({ contact: withCardImageAt(contact) });
}

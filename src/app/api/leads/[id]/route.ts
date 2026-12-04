import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getUserId } from "@/lib/session";
import { contactSchema } from "@/lib/validators";
import { cardImageInclude, withCardImageAt } from "@/lib/contact-card-image";
import { withWhatsappDefault } from "@/lib/contact-defaults";

type Ctx = { params: Promise<{ id: string }> };

const schema = z.object({
  status: z
    .enum(["NEW", "CONTACTED", "QUALIFIED", "CONVERTED", "ARCHIVED"])
    .optional(),
  convert: z.boolean().optional(),
  // Convert into an existing contact (the web matched the lead to it and the
  // user chose "Update"): `contact` holds the merged fields. The lead is then
  // deleted, as in the apps.
  into: z.string().min(1).optional(),
  contact: contactSchema.partial().optional(),
});

export async function PATCH(req: Request, { params }: Ctx) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  const lead = await prisma.lead.findUnique({ where: { id } });
  if (!lead || lead.userId !== userId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  }

  // Merge the lead into a contact the user already has, then drop the lead.
  if (parsed.data.convert && parsed.data.into) {
    const into = parsed.data.into;
    const target = await prisma.contact.findUnique({ where: { id: into }, select: { userId: true } });
    if (target?.userId !== userId) {
      return NextResponse.json({ error: "Contact not found" }, { status: 404 });
    }
    const contact = await prisma.$transaction(async (tx) => {
      const merged = await tx.contact.update({
        where: { id: into },
        data: parsed.data.contact ?? {},
        include: cardImageInclude,
      });
      await tx.lead.delete({ where: { id } });
      return merged;
    });
    return NextResponse.json({ lead: null, deleted: true, contact: withCardImageAt(contact) });
  }

  // Convert a lead into a new CRM contact.
  if (parsed.data.convert) {
    const contact = await prisma.contact.create({
      data: withWhatsappDefault({
        userId,
        name: lead.name,
        company: lead.company,
        email: lead.email,
        phone: lead.phone,
        notes: lead.message,
      }),
      include: cardImageInclude,
    });
    const updated = await prisma.lead.update({
      where: { id },
      data: { status: "CONVERTED", contactId: contact.id },
    });
    return NextResponse.json({ lead: updated, contact: withCardImageAt(contact) });
  }

  const updated = await prisma.lead.update({
    where: { id },
    data: { status: parsed.data.status },
  });
  return NextResponse.json({ lead: updated });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const lead = await prisma.lead.findUnique({ where: { id } });
  if (!lead || lead.userId !== userId) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  await prisma.lead.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}

import { prisma } from "@/lib/db";
import { getUserId } from "@/lib/session";
import { parseNotes } from "@/lib/contact-notes";

function csvCell(value: unknown) {
  const s = value == null ? "" : String(value);
  return `"${s.replace(/"/g, '""')}"`;
}

export async function GET() {
  const userId = await getUserId();
  if (!userId) return new Response("Unauthorized", { status: 401 });

  const contacts = await prisma.contact.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });

  const headers = [
    "Name",
    "Company",
    "Position",
    "Email",
    "Phone",
    "WhatsApp",
    "Address",
    "Office",
    "Website",
    "LinkedIn",
    "Categories",
    "Opportunities",
    "Notes",
    "Created",
  ];
  const rows = contacts.map((c) => {
    // Office / Website / LinkedIn live in the notes as labelled lines.
    const n = parseNotes(c.notes);
    return [
      c.name,
      c.company,
      c.position,
      c.email,
      c.phone,
      c.whatsapp,
      c.address,
      n.office,
      n.website,
      n.linkedin,
      c.tags,
      n.opportunities,
      c.notes,
      c.createdAt.toISOString(),
    ]
      .map(csvCell)
      .join(",");
  });
  const csv = [headers.map(csvCell).join(","), ...rows].join("\r\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="contacts.csv"',
    },
  });
}

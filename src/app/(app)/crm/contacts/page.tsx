import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { getUserPrefs } from "@/lib/user-prefs";
import { cardImageInclude, withCardImageAt } from "@/lib/contact-card-image";
import { ContactsClient } from "@/components/crm/contacts-client";

export const metadata = { title: "Contacts — Tapcard" };

export default async function ContactsPage() {
  const user = await requireUser();
  const [contacts, leads, prefs] = await Promise.all([
    prisma.contact.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: cardImageInclude,
    }),
    prisma.lead.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    }),
    getUserPrefs(user.id!),
  ]);

  return (
    <ContactsClient
      countryCode={prefs.countryCode}
      initialTags={prefs.contactTags}
      initialContacts={contacts.map((c) => {
        const row = withCardImageAt(c);
        return {
          id: row.id,
          name: row.name,
          company: row.company,
          position: row.position,
          email: row.email,
          phone: row.phone,
          whatsapp: row.whatsapp,
          address: row.address,
          notes: row.notes,
          tags: row.tags,
          avatarUrl: row.avatarUrl,
          cardImageAt: row.cardImageAt,
          createdAt: row.createdAt.toISOString(),
        };
      })}
      initialLeads={leads.map((l) => ({
        id: l.id,
        name: l.name,
        company: l.company,
        email: l.email,
        phone: l.phone,
        message: l.message,
        status: l.status,
        createdAt: l.createdAt.toISOString(),
      }))}
    />
  );
}

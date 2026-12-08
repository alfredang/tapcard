import { prisma } from "@/lib/db";

/**
 * A contactId from the apps, kept only when it is one of the user's own
 * contacts. undefined = not sent (leave as is); null = clear the link.
 * Returns false when the id belongs to someone else.
 */
export async function ownedContactId(
  userId: string,
  contactId: string | null | undefined,
): Promise<string | null | undefined | false> {
  if (contactId === undefined) return undefined;
  if (!contactId) return null;
  const contact = await prisma.contact.findFirst({ where: { id: contactId, userId }, select: { id: true } });
  return contact ? contact.id : false;
}

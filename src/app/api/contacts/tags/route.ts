import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getUserId } from "@/lib/session";
import { updateUserPrefs } from "@/lib/user-prefs";
import { cleanTag, joinTags, sameTag, splitTags } from "@/lib/contact-tags";

// ─────────────────────────────────────────────────────────────────────────────
// Rename or delete a contact category on every contact that has it, and save
// the account's category list (prefs contactTags) in the same request.
//   POST { action: "rename", tag, to, list }  — renaming onto another
//        category's name merges the two
//   POST { action: "delete", tag, list }      — the contacts are kept
// `list` is the full ordered category list after the change. Adding and
// reordering only change the list: PATCH /api/settings { contactTags }.
// Mirrors the iOS app's AccountStore.renameTag / deleteTag.
// ─────────────────────────────────────────────────────────────────────────────

const name = z.string().trim().min(1).max(40);
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("rename"), tag: name, to: name, list: z.array(z.string()).max(100) }),
  z.object({ action: z.literal("delete"), tag: name, list: z.array(z.string()).max(100) }),
]);

export async function POST(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid input" }, { status: 400 });
  }
  const input = parsed.data;
  const from = input.tag;
  const to = input.action === "rename" ? cleanTag(input.to) : "";
  if (input.action === "rename" && !to) {
    return NextResponse.json({ error: "Enter a category name" }, { status: 400 });
  }

  const retag = (tags: string[]): string[] | null => {
    if (!tags.some((t) => sameTag(t, from))) return null;
    if (input.action === "delete") return tags.filter((t) => !sameTag(t, from));
    const out: string[] = [];
    for (const t of tags) {
      const renamed = sameTag(t, from) ? to : t;
      if (!out.some((o) => sameTag(o, renamed))) out.push(renamed);
    }
    return out;
  };

  const candidates = await prisma.contact.findMany({
    where: { userId, tags: { contains: from, mode: "insensitive" } },
    select: { id: true, tags: true },
  });
  const updates = candidates.flatMap((c) => {
    const next = retag(splitTags(c.tags));
    return next ? [{ id: c.id, tags: joinTags(next) }] : [];
  });
  await prisma.$transaction(
    updates.map((u) => prisma.contact.update({ where: { id: u.id }, data: { tags: u.tags } })),
  );

  const saved = await updateUserPrefs(userId, {
    contactTags: input.list.map(cleanTag).filter(Boolean),
  });
  if ("error" in saved) return NextResponse.json({ error: saved.error }, { status: 400 });
  return NextResponse.json({ contacts: updates, contactTags: saved.prefs.contactTags });
}

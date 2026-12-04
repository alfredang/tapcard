// ─────────────────────────────────────────────────────────────────────────────
// Categories for contacts. Port of the iOS app's ContactTags.swift (1.7.0).
//
// A contact's categories are its `tags`: a comma-separated string shared by
// the apps and the web. The pick list is the account's `contactTags` pref
// (User.contactTags, ordered); empty means "use the defaults". Pure — safe in
// client components (the server-side parser is parseTags in user-prefs.ts).
// ─────────────────────────────────────────────────────────────────────────────

export const DEFAULT_CONTACT_TAGS = ["Work", "Personal", "Business", "Clients", "Investors"];
export const TAG_MAX_LENGTH = 30;

/// "work, VIP ,, Work" → ["work", "VIP"]: trimmed, blanks and repeats
/// (ignoring case) dropped, order kept.
export function splitTags(raw: string | null | undefined): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of (raw ?? "").split(",")) {
    const tag = part.trim();
    if (!tag || seen.has(tag.toLowerCase())) continue;
    seen.add(tag.toLowerCase());
    out.push(tag);
  }
  return out;
}

export function joinTags(tags: string[]): string {
  return tags.join(", ");
}

/// A category name as typed: trimmed, inner spaces collapsed, no commas (the
/// separator), at most 30 characters. "" when nothing is left.
export function cleanTag(name: string): string {
  return name.replace(/,/g, " ").split(/\s+/).filter(Boolean).join(" ").slice(0, TAG_MAX_LENGTH);
}

export function sameTag(a: string, b: string): boolean {
  return a.toLowerCase() === b.toLowerCase();
}

export function hasTag(tags: string | null | undefined, tag: string): boolean {
  return splitTags(tags).some((t) => sameTag(t, tag));
}

/// The pick list to show: the saved one (or the defaults), plus any tag a
/// contact carries that it lacks — one typed elsewhere, say.
export function categoryOptions(saved: string[], contacts: { tags: string | null }[]): string[] {
  const list = saved.length ? [...saved] : [...DEFAULT_CONTACT_TAGS];
  for (const c of contacts) {
    for (const tag of splitTags(c.tags)) {
      if (!list.some((t) => sameTag(t, tag))) list.push(tag);
    }
  }
  return list;
}

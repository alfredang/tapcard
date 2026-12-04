import { internationalDigits } from "@/lib/whatsapp";
import { composeNotes, HISTORY_PREFIX, parseNotes, type ContactNotes } from "@/lib/contact-notes";
import { joinTags, splitTags } from "@/lib/contact-tags";

// ─────────────────────────────────────────────────────────────────────────────
// No duplicate contacts. Port of the iOS app's ContactMerge.swift (1.7.0) —
// keep the two in step.
//
// A new person (typed on the web, or a lead being converted) is matched
// against the saved contacts and the leads inbox: email, then phone (the same
// last 8 digits), then full name (two words or more). A match is updated
// instead of duplicated: values the new entry adds or changes win, and the
// values they replace are kept in the notes on a dated line
// ("Before the card scanned on 4 Dec 2026: Email: … · Company: …").
// Pure — used by the CRM client.
// ─────────────────────────────────────────────────────────────────────────────

export interface ContactFields {
  name: string;
  company: string | null;
  position: string | null;
  email: string | null;
  phone: string | null;
  whatsapp: string | null;
  address: string | null;
  notes: string | null;
  tags: string | null;
}

export interface LeadFields {
  id: string;
  name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  message: string | null;
}

export type ContactMatch<C, L> = { kind: "contact"; record: C } | { kind: "lead"; record: L };

export function leadToContact(lead: Omit<LeadFields, "id">): ContactFields {
  return {
    name: lead.name,
    company: lead.company,
    position: null,
    email: lead.email,
    phone: lead.phone,
    whatsapp: null,
    address: null,
    notes: lead.message,
    tags: null,
  };
}

const s = (v: string | null | undefined) => (v ?? "").trim();

export function normalizedEmail(v: string | null | undefined) {
  return s(v).toLowerCase();
}

function phoneKey(v: string | null | undefined, countryCode: string) {
  return internationalDigits(s(v), countryCode);
}

/// Same number, allowing for one side missing the country code.
export function samePhone(a: string, b: string) {
  if (a === b) return true;
  if (a.length < 8 || b.length < 8) return false;
  return a.slice(-8) === b.slice(-8);
}

const TITLES = new Set(["dr", "mr", "mrs", "ms", "mdm", "miss", "prof", "sir", "er"]);

/// "HA Nhat Minh", "Nhat Minh Ha" and "Dr. Hà Nhật Minh" all give the same
/// key: lower-cased, accents folded, titles dropped, word order ignored.
export function nameKey(v: string | null | undefined): Set<string> {
  const folded = s(v)
    .toLowerCase()
    .replace(/đ/g, "d")
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
  const words = folded.split(/[^\p{L}]+/u).filter((w) => w && !TITLES.has(w));
  return new Set(words);
}

function sameSet(a: Set<string>, b: Set<string>) {
  if (a.size !== b.size) return false;
  for (const x of a) if (!b.has(x)) return false;
  return true;
}

/// 3 = same email, 2 = same phone, 1 = same full name (two words or more).
export function matchScore(a: ContactFields, b: ContactFields, countryCode: string): number {
  const emailA = normalizedEmail(a.email);
  if (emailA && emailA === normalizedEmail(b.email)) return 3;

  const phones = (c: ContactFields) =>
    [c.phone, c.whatsapp].map((p) => phoneKey(p, countryCode)).filter(Boolean);
  const phonesB = phones(b);
  if (phones(a).some((pa) => phonesB.some((pb) => samePhone(pa, pb)))) return 2;

  const nameA = nameKey(a.name);
  if (nameA.size >= 2 && sameSet(nameA, nameKey(b.name))) return 1;
  return 0;
}

/// The record this new entry most likely is, or null for someone new. A saved
/// contact always wins over a lead; within each, email beats phone beats name.
export function bestMatch<C extends ContactFields & { id: string }, L extends LeadFields>(
  captured: ContactFields,
  contacts: C[],
  leads: L[],
  countryCode: string,
  exclude?: { contactId?: string; leadId?: string },
): ContactMatch<C, L> | null {
  function best<T>(items: T[], asContact: (t: T) => ContactFields): T | null {
    let top: { score: number; item: T } | null = null;
    for (const item of items) {
      const score = matchScore(captured, asContact(item), countryCode);
      if (score > 0 && score > (top?.score ?? 0)) top = { score, item };
    }
    return top?.item ?? null;
  }
  const contact = best(
    contacts.filter((c) => c.id !== exclude?.contactId),
    (c) => c,
  );
  if (contact) return { kind: "contact", record: contact };
  const lead = best(
    leads.filter((l) => l.id !== exclude?.leadId),
    leadToContact,
  );
  if (lead) return { kind: "lead", record: lead };
  return null;
}

type Kind = "name" | "text" | "email" | "phone" | "url";

function same(a: string, b: string, kind: Kind, countryCode: string) {
  switch (kind) {
    case "name":
      return sameSet(nameKey(a), nameKey(b));
    case "email":
      return normalizedEmail(a) === normalizedEmail(b);
    case "phone":
      return samePhone(phoneKey(a, countryCode), phoneKey(b, countryCode));
    case "url": {
      const key = (u: string) =>
        u
          .trim()
          .toLowerCase()
          .replace(/^https?:\/\//, "")
          .replace(/^www\./, "")
          .replace(/\/+$/, "");
      return key(a) === key(b);
    }
    case "text": {
      const squash = (t: string) => t.toLowerCase().split(/\s+/).filter(Boolean).join(" ");
      return squash(a) === squash(b);
    }
  }
}

/// The date as iOS writes it in the history line ("4 Dec 2026").
export function historyDate(date: Date) {
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/// `base` updated with a new entry for the same person. Fields the entry adds
/// or changes take the new value; replaced values are kept in the notes,
/// dated. Tags are the union (base's first). Returns the labels changed, and
/// the "Label: old value" pairs it replaced.
export function mergeContact(
  base: ContactFields,
  captured: ContactFields,
  countryCode: string,
  date = new Date(),
): { contact: ContactFields; changes: string[]; replaced: string[] } {
  const result: ContactFields = { ...base };
  const baseNotes = parseNotes(base.notes);
  const capturedNotes = parseNotes(captured.notes);
  const notes: ContactNotes = { ...baseNotes, history: [...baseNotes.history] };
  const changes: string[] = [];
  const previous: string[] = [];

  type Column = "name" | "position" | "company" | "email" | "phone" | "whatsapp" | "address";
  type NoteField = "office" | "website" | "linkedin";
  const fields: [string, Kind, { column: Column } | { note: NoteField }][] = [
    ["Name", "name", { column: "name" }],
    ["Position", "text", { column: "position" }],
    ["Company", "text", { column: "company" }],
    ["Email", "email", { column: "email" }],
    ["Phone", "phone", { column: "phone" }],
    ["WhatsApp", "phone", { column: "whatsapp" }],
    ["Address", "text", { column: "address" }],
    ["Office", "phone", { note: "office" }],
    ["Website", "url", { note: "website" }],
    ["LinkedIn", "url", { note: "linkedin" }],
  ];
  for (const [label, kind, where] of fields) {
    const next = "column" in where ? s(captured[where.column]) : capturedNotes[where.note].trim();
    const old = "column" in where ? s(base[where.column]) : baseNotes[where.note].trim();
    if (!next) continue;
    const put = (v: string) => {
      if ("column" in where) result[where.column] = v;
      else notes[where.note] = v;
    };
    if (same(old, next, kind, countryCode)) {
      // Same number, but the new entry spells it out in full ("+84 …").
      if (kind === "phone" && next.startsWith("+") && !old.startsWith("+")) put(next);
      continue;
    }
    if (old) previous.push(`${label}: ${old}`);
    put(next);
    changes.push(label);
  }

  // Opportunities: keep ours, add any lines the entry brings (a lead's
  // message), then a dated line with what was replaced.
  const have = new Set(
    notes.opportunities.split("\n").map((l) => l.trim().toLowerCase()),
  );
  const added = capturedNotes.opportunities
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !have.has(l.toLowerCase()));
  if (added.length) {
    notes.opportunities = [notes.opportunities, ...added].filter(Boolean).join("\n");
    changes.push("Opportunities");
  }
  if (previous.length) {
    notes.history.push(`${HISTORY_PREFIX} ${historyDate(date)}: ${previous.join(" · ")}`);
  }
  result.notes = composeNotes(notes);

  // Categories picked on the new entry are added to the record's own.
  const baseTags = splitTags(base.tags);
  const union = splitTags([...baseTags, ...splitTags(captured.tags)].join(","));
  if (union.length > baseTags.length) changes.push("Categories");
  result.tags = joinTags(union);
  return { contact: result, changes, replaced: previous };
}

// ─────────────────────────────────────────────────────────────────────────────
// The structure inside a contact's `notes`. Port of the iOS app's
// ContactNotes.swift (1.7.0) — keep the two in step.
//
// Contact has no office-phone, website or LinkedIn columns, so those travel as
// labelled lines in `notes` ("Office: …", "Website: …", "LinkedIn: …"), which
// is how scanned cards have always saved them. The form reads them into their
// own fields (the Company section) and writes them back in the same form. The
// rest of the notes is the contact's opportunities (free text), followed by
// any "Before the card scanned on …" lines a re-scan or merge added.
// ─────────────────────────────────────────────────────────────────────────────

export interface ContactNotes {
  office: string;
  website: string;
  linkedin: string;
  /// Free text: follow-ups, opportunities.
  opportunities: string;
  /// "Before the card scanned on …: Email: … · Company: …", oldest first.
  history: string[];
}

export const HISTORY_PREFIX = "Before the card scanned on";

const LABELS = [
  ["Office:", "office"],
  ["Website:", "website"],
  ["LinkedIn:", "linkedin"],
] as const;

export function parseNotes(notes: string | null | undefined): ContactNotes {
  const out: ContactNotes = { office: "", website: "", linkedin: "", opportunities: "", history: [] };
  const free: string[] = [];
  lines: for (const raw of (notes ?? "").split("\n")) {
    const line = raw.trim();
    if (line.startsWith(HISTORY_PREFIX)) {
      out.history.push(line);
      continue;
    }
    for (const [label, key] of LABELS) {
      if (out[key] || !line.toLowerCase().startsWith(label.toLowerCase())) continue;
      const value = line.slice(label.length).trim();
      if (value) {
        out[key] = value;
        continue lines;
      }
    }
    free.push(raw);
  }
  out.opportunities = free.join("\n").trim();
  return out;
}

/// Back to the `notes` string: labelled lines, opportunities, history.
export function composeNotes(n: ContactNotes): string {
  const parts: string[] = [];
  for (const [label, key] of LABELS) {
    const value = n[key].trim();
    if (value) parts.push(`${label} ${value}`);
  }
  const text = n.opportunities.trim();
  if (text) parts.push(text);
  parts.push(...n.history);
  return parts.join("\n");
}

/// "seatown.com" → https://seatown.com; "" when it isn't a web address.
export function webUrl(raw: string | null | undefined): string {
  const text = (raw ?? "").trim();
  if (!text.includes(".") || /\s/.test(text)) return "";
  const full = /^https?:\/\//i.test(text) ? text : `https://${text}`;
  try {
    const url = new URL(full);
    return url.hostname.includes(".") ? url.toString() : "";
  } catch {
    return "";
  }
}

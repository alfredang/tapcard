"use client";

import { useCallback, useMemo, useState } from "react";
import {
  Search,
  Plus,
  Download,
  Pencil,
  Trash2,
  Building2,
  UserCheck,
  Inbox,
  Sparkles,
  Loader2,
  Users,
  SlidersHorizontal,
  Tag,
  UserRoundCheck,
} from "lucide-react";
import { Surface, Badge } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { toast } from "@/components/ui/toast";
import { relativeTime } from "@/lib/utils";
import { initials } from "@/lib/avatar";
import { parseNotes } from "@/lib/contact-notes";
import { categoryOptions, cleanTag, hasTag, sameTag, splitTags } from "@/lib/contact-tags";
import {
  bestMatch,
  leadToContact,
  mergeContact,
  type ContactFields,
  type ContactMatch,
} from "@/lib/contact-merge";
import { ContactForm, type ContactDraft } from "@/components/crm/contact-form";
import { ContactQuickActions, contactLinks } from "@/components/crm/contact-actions";
import { CategoryManager, saveTagList } from "@/components/crm/category-manager";
import { CardPhotoThumb, PhotoLightbox, cardImageSrc, uploadCardImage } from "@/components/crm/card-photo";
import { TagChip } from "@/components/crm/tag-chips";

/** Contact avatar with a coloured initials fallback when no image is set. */
function ContactAvatar({ name, src }: { name: string; src?: string | null }) {
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt=""
        loading="lazy"
        className="border-border h-10 w-10 shrink-0 rounded-full border object-cover"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="bg-primary/10 text-primary flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
    >
      {initials(name)}
    </span>
  );
}

export interface ContactRow {
  id: string;
  name: string;
  company: string | null;
  position: string | null;
  email: string | null;
  phone: string | null;
  whatsapp: string | null;
  address: string | null;
  notes: string | null;
  tags: string | null;
  avatarUrl: string | null;
  /// When the scanned business-card photo last changed; null = none.
  cardImageAt: string | null;
  createdAt: string;
}

export interface LeadRow {
  id: string;
  name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  message: string | null;
  status: string;
  createdAt: string;
}

const EMPTY: ContactDraft = {
  name: "",
  company: null,
  position: null,
  email: null,
  phone: null,
  whatsapp: null,
  address: null,
  notes: null,
  tags: null,
};

/// A new person matched someone already saved: "Update <name>" or "Save as new".
type MergeState =
  | {
      source: "form";
      captured: ContactFields;
      photo: File | null;
      match: ContactMatch<ContactRow, LeadRow>;
      merged: ContactFields;
      changes: string[];
      replaced: string[];
    }
  | {
      source: "lead";
      lead: LeadRow;
      match: ContactMatch<ContactRow, LeadRow>;
      merged: ContactFields;
      changes: string[];
      replaced: string[];
    };

const listFormat = new Intl.ListFormat("en", { style: "long", type: "conjunction" });

async function jsonOrThrow(res: Response, fallback: string) {
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || fallback);
  return json;
}

export function ContactsClient({
  initialContacts,
  initialLeads,
  initialTags,
  countryCode,
}: {
  initialContacts: ContactRow[];
  initialLeads: LeadRow[];
  /// The account's saved category list (prefs contactTags); [] = defaults.
  initialTags: string[];
  countryCode: string;
}) {
  const [tab, setTab] = useState<"contacts" | "leads">("contacts");
  const [contacts, setContacts] = useState(initialContacts);
  const [leads, setLeads] = useState(initialLeads);
  const [savedTags, setSavedTags] = useState(initialTags);
  const [query, setQuery] = useState("");
  const [filterTag, setFilterTag] = useState<string | null>(null);
  const [form, setForm] = useState<{ draft: ContactDraft; key: number } | null>(null);
  const [saving, setSaving] = useState(false);
  const [merge, setMerge] = useState<MergeState | null>(null);
  const [merging, setMerging] = useState(false);
  const [managerOpen, setManagerOpen] = useState(false);
  const [zoom, setZoom] = useState<string | null>(null);
  const [insights, setInsights] = useState<
    Record<string, { score: number; rating: string; summary: string; suggestedFollowUp: string }>
  >({});
  const [scoring, setScoring] = useState<string | null>(null);
  const [confirmDel, setConfirmDel] = useState<{ kind: "contact" | "lead"; id: string } | null>(null);

  const tagOptions = useMemo(() => categoryOptions(savedTags, contacts), [savedTags, contacts]);
  const openLeadRows = useMemo(() => leads.filter((l) => l.status !== "CONVERTED"), [leads]);

  const upsert = useCallback((saved: ContactRow) => {
    setContacts((list) =>
      list.some((c) => c.id === saved.id)
        ? list.map((c) => (c.id === saved.id ? { ...c, ...saved } : c))
        : [saved, ...list],
    );
  }, []);
  const dropLead = (id: string) => setLeads((list) => list.filter((l) => l.id !== id));

  async function scoreLead(id: string) {
    setScoring(id);
    try {
      const res = await fetch("/api/ai/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadId: id }),
      });
      if (res.ok) {
        const { insight } = await res.json();
        setInsights((m) => ({ ...m, [id]: insight }));
      } else {
        toast.error("Couldn't score this lead. Try again.");
      }
    } catch {
      toast.error("Couldn't score this lead. Try again.");
    } finally {
      setScoring(null);
    }
  }

  const filtered = contacts.filter((c) => {
    if (filterTag && !hasTag(c.tags, filterTag)) return false;
    if (!query) return true;
    const q = query.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.company?.toLowerCase().includes(q) ||
      c.email?.toLowerCase().includes(q) ||
      c.phone?.toLowerCase().includes(q) ||
      c.tags?.toLowerCase().includes(q)
    );
  });

  const openForm = (draft: ContactDraft) => setForm({ draft, key: Date.now() });
  const closeForm = useCallback(() => setForm(null), []);

  // ─── Categories ─────────────────────────────────────────────────────────

  function applyTagList(list: string[]) {
    setSavedTags(list);
    setFilterTag((tag) => (tag && !list.some((t) => sameTag(t, tag)) ? null : tag));
  }

  async function addTag(name: string): Promise<string | null> {
    const clean = cleanTag(name);
    if (!clean) return null;
    const existing = tagOptions.find((t) => sameTag(t, clean));
    if (existing) return existing;
    const list = [...tagOptions, clean];
    setSavedTags(list);
    try {
      setSavedTags(await saveTagList(list));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't save the category");
    }
    return clean;
  }

  // ─── Saving ─────────────────────────────────────────────────────────────

  async function attachPhoto(contact: ContactRow, photo: File | null): Promise<ContactRow> {
    if (!photo) return contact;
    try {
      return { ...contact, cardImageAt: await uploadCardImage(contact.id, photo) };
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't upload the card photo");
      return contact;
    }
  }

  async function createContact(fields: ContactFields, photo: File | null, fromLeadId?: string) {
    const res = await fetch("/api/contacts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...fields, ...(fromLeadId ? { fromLeadId } : {}) }),
    });
    const { contact } = await jsonOrThrow(res, "Couldn't save contact. Please try again.");
    const saved = await attachPhoto(contact, photo);
    upsert(saved);
    if (fromLeadId) dropLead(fromLeadId);
    return saved;
  }

  async function updateContact(id: string, fields: ContactFields, photo: File | null) {
    const res = await fetch(`/api/contacts/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(fields),
    });
    const { contact } = await jsonOrThrow(res, "Couldn't save contact. Please try again.");
    const saved = await attachPhoto(contact, photo);
    upsert(saved);
    return saved;
  }

  async function submitForm(fields: ContactFields, photo: File | null) {
    if (!form) return;
    const id = form.draft.id;
    // A new person who is already in Contacts or Leads: ask before saving.
    if (!id) {
      const match = bestMatch(fields, contacts, openLeadRows, countryCode);
      if (match) {
        const base = match.kind === "contact" ? match.record : leadToContact(match.record);
        const { contact: merged, changes, replaced } = mergeContact(base, fields, countryCode);
        setMerge({ source: "form", captured: fields, photo, match, merged, changes, replaced });
        return;
      }
    }
    setSaving(true);
    try {
      if (id) await updateContact(id, fields, null);
      else await createContact(fields, photo);
      setForm(null);
      toast.success(id ? "Contact updated" : "Contact added");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't save contact. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  // ─── Merge: "Update <name>" / "Save as new" ──────────────────────────────

  async function mergeUpdate() {
    if (!merge) return;
    setMerging(true);
    try {
      const name = merge.match.record.name;
      if (merge.source === "form") {
        if (merge.match.kind === "contact") {
          await updateContact(merge.match.record.id, merge.merged, merge.photo);
        } else {
          await createContact(merge.merged, merge.photo, merge.match.record.id);
        }
        setForm(null);
      } else if (merge.match.kind === "contact") {
        const res = await fetch(`/api/leads/${merge.lead.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ convert: true, into: merge.match.record.id, contact: merge.merged }),
        });
        const { contact } = await jsonOrThrow(res, "Couldn't update the contact.");
        upsert(contact);
        dropLead(merge.lead.id);
        setTab("contacts");
      }
      setMerge(null);
      toast.success(`${name} updated`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't update the contact.");
    } finally {
      setMerging(false);
    }
  }

  async function mergeSaveAsNew() {
    if (!merge) return;
    setMerging(true);
    try {
      if (merge.source === "form") {
        await createContact(merge.captured, merge.photo);
        setForm(null);
        toast.success("Contact added");
      } else {
        await convertLeadAsNew(merge.lead);
      }
      setMerge(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't save contact. Please try again.");
    } finally {
      setMerging(false);
    }
  }

  // ─── Leads ──────────────────────────────────────────────────────────────

  async function convertLeadAsNew(lead: LeadRow) {
    const res = await fetch(`/api/leads/${lead.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ convert: true }),
    });
    const { contact } = await jsonOrThrow(res, "Couldn't convert this lead.");
    upsert(contact);
    setLeads((list) => list.map((l) => (l.id === lead.id ? { ...l, status: "CONVERTED" } : l)));
    toast.success(`${contact.name} added to contacts`);
  }

  async function convertLead(lead: LeadRow) {
    // Someone already in Contacts gets the lead's details instead of a
    // second entry (leads aren't matched against other leads, as in the app).
    const captured = leadToContact(lead);
    const match = bestMatch(captured, contacts, [] as LeadRow[], countryCode);
    if (match) {
      const { contact: merged, changes, replaced } = mergeContact(
        match.record as ContactRow,
        captured,
        countryCode,
      );
      setMerge({ source: "lead", lead, match, merged, changes, replaced });
      return;
    }
    try {
      await convertLeadAsNew(lead);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't convert this lead.");
    }
  }

  async function doDelete() {
    if (!confirmDel) return;
    const { kind, id } = confirmDel;
    setConfirmDel(null);
    if (kind === "contact") {
      setContacts((list) => list.filter((c) => c.id !== id));
      const res = await fetch(`/api/contacts/${id}`, { method: "DELETE" });
      if (res.ok) toast.success("Contact deleted");
      else toast.error("Couldn't delete contact");
    } else {
      dropLead(id);
      const res = await fetch(`/api/leads/${id}`, { method: "DELETE" });
      if (res.ok) toast.success("Lead deleted");
      else toast.error("Couldn't delete lead");
    }
  }

  const openLeads = openLeadRows.length;

  return (
    <div>
      <PageHeader title="Contacts & Leads" description="Manage your relationships and captured leads.">
        <Button variant="outline" size="sm" asChild>
          <a href="/api/contacts/export" download>
            <Download className="h-4 w-4" /> Export CSV
          </a>
        </Button>
        <Button size="sm" onClick={() => openForm(EMPTY)}>
          <Plus className="h-4 w-4" /> Add contact
        </Button>
      </PageHeader>

      <div className="bg-surface-2 mb-4 flex items-center gap-2 rounded-lg p-1">
        <TabBtn active={tab === "contacts"} onClick={() => setTab("contacts")}>
          <UserCheck className="h-4 w-4" /> Contacts ({contacts.length})
        </TabBtn>
        <TabBtn active={tab === "leads"} onClick={() => setTab("leads")}>
          <Inbox className="h-4 w-4" /> Leads ({openLeads})
        </TabBtn>
      </div>

      {tab === "contacts" ? (
        <>
          <div className="relative mb-3">
            <Search className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, company, email or phone…"
              className="pl-9"
            />
          </div>

          {/* Category filter bar */}
          <div className="mb-4 flex items-center gap-2 overflow-x-auto pb-1" role="group" aria-label="Filter by category">
            <TagChip title="All" count={contacts.length} selected={filterTag === null} onClick={() => setFilterTag(null)} />
            {tagOptions.map((tag) => {
              const on = filterTag !== null && sameTag(filterTag, tag);
              return (
                <TagChip
                  key={tag}
                  title={tag}
                  count={contacts.filter((c) => hasTag(c.tags, tag)).length}
                  selected={on}
                  onClick={() => setFilterTag(on ? null : tag)}
                />
              );
            })}
            <button
              type="button"
              onClick={() => setManagerOpen(true)}
              className="bg-primary/10 text-primary hover:bg-primary/15 flex h-8 w-9 shrink-0 items-center justify-center rounded-full transition"
              aria-label="Edit categories"
              title="Edit categories"
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>
          </div>

          {contacts.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No contacts yet"
              description="Add contacts manually, scan cards in the LahLah Card app, or convert captured leads."
              action={
                <Button onClick={() => openForm(EMPTY)}>
                  <Plus className="h-4 w-4" /> Add your first contact
                </Button>
              }
            />
          ) : filtered.length === 0 ? (
            filterTag && !query ? (
              <EmptyState
                icon={Tag}
                title={`No contacts in ${filterTag}`}
                description={`Open a contact and pick ${filterTag} under Categories to add it here.`}
              />
            ) : (
              <Surface className="text-muted-foreground p-10 text-center text-sm">
                No contacts match “{query}”{filterTag ? ` in ${filterTag}` : ""}.
              </Surface>
            )
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((c) => {
                const tags = splitTags(c.tags);
                const links = contactLinks(c, parseNotes(c.notes).office, countryCode);
                const photo = c.cardImageAt ? cardImageSrc(c.id, c.cardImageAt) : null;
                return (
                  <Surface key={c.id} className="flex flex-col p-4">
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => openForm(c)}
                        className="flex min-w-0 items-center gap-3 text-left"
                        aria-label={`Open ${c.name}`}
                      >
                        <ContactAvatar name={c.name} src={c.avatarUrl} />
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{c.name}</p>
                          {(c.position || c.company) && (
                            <p className="text-muted-foreground truncate text-xs">
                              {[c.position, c.company].filter(Boolean).join(" · ")}
                            </p>
                          )}
                        </div>
                      </button>
                      <div className="flex shrink-0 items-start gap-1">
                        {photo && <CardPhotoThumb src={photo} onOpen={() => setZoom(photo)} />}
                        <button
                          onClick={() => openForm(c)}
                          className="text-muted-foreground hover:bg-surface-2 hover:text-foreground rounded-md p-1 transition-colors"
                          aria-label="Edit contact"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setConfirmDel({ kind: "contact", id: c.id })}
                          className="text-muted-foreground hover:bg-danger/10 hover:text-danger rounded-md p-1 transition-colors"
                          aria-label="Delete contact"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                    <div className="text-muted-foreground mt-3 space-y-1.5 text-xs">
                      {c.email && <p className="truncate">{c.email}</p>}
                      {c.phone && <p>{c.phone}</p>}
                      {c.company && (
                        <p className="flex items-center gap-1.5">
                          <Building2 className="h-3.5 w-3.5 shrink-0" /> {c.company}
                        </p>
                      )}
                    </div>
                    {tags.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {tags.map((t) => (
                          <Badge key={t} tone="primary">
                            {t}
                          </Badge>
                        ))}
                      </div>
                    )}
                    <div className="mt-auto pt-3">
                      <ContactQuickActions links={links} />
                    </div>
                  </Surface>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <div className="space-y-3">
          {leads.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title="No leads yet"
              description="When someone fills in the contact form on your shared card, they'll show up here."
            />
          ) : (
            leads.map((l) => {
              const insight = insights[l.id];
              return (
                <Surface key={l.id} className="p-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold">{l.name}</p>
                        <Badge tone={l.status === "CONVERTED" ? "success" : "warning"}>{l.status}</Badge>
                      </div>
                      <p className="text-muted-foreground text-xs">
                        {[l.company, l.email, l.phone].filter(Boolean).join(" · ")}
                      </p>
                      {l.message && <p className="text-muted-foreground mt-1 text-sm">“{l.message}”</p>}
                    </div>
                    <span className="text-muted-foreground text-xs">{relativeTime(l.createdAt)}</span>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => scoreLead(l.id)} disabled={scoring === l.id}>
                        {scoring === l.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                        AI score
                      </Button>
                      {l.status !== "CONVERTED" && (
                        <Button size="sm" variant="outline" onClick={() => convertLead(l)}>
                          <UserCheck className="h-4 w-4" /> Convert
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" onClick={() => setConfirmDel({ kind: "lead", id: l.id })} aria-label="Delete lead">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {insight && (
                    <div className="border-primary/30 bg-primary/5 mt-3 rounded-lg border p-3">
                      <div className="flex items-center gap-2">
                        <Badge
                          tone={insight.rating === "Hot" ? "danger" : insight.rating === "Warm" ? "warning" : "default"}
                        >
                          {insight.rating} · {insight.score}/100
                        </Badge>
                      </div>
                      <p className="mt-2 text-sm">{insight.summary}</p>
                      <p className="text-muted-foreground mt-1 text-xs">
                        <span className="text-foreground font-medium">Next step:</span> {insight.suggestedFollowUp}
                      </p>
                    </div>
                  )}
                </Surface>
              );
            })
          )}
        </div>
      )}

      <Modal open={form !== null} onClose={closeForm} title={form?.draft.id ? "Edit contact" : "Add contact"}>
        {form && (
          <ContactForm
            key={form.key}
            initial={form.draft}
            tagOptions={tagOptions}
            countryCode={countryCode}
            saving={saving}
            onAddTag={addTag}
            onSubmit={submitForm}
            onCancel={closeForm}
            onPhotoChange={(id, cardImageAt) =>
              setContacts((list) => list.map((c) => (c.id === id ? { ...c, cardImageAt } : c)))
            }
          />
        )}
      </Modal>

      <MergeDialog state={merge} busy={merging} onUpdate={mergeUpdate} onSaveNew={mergeSaveAsNew} onCancel={() => setMerge(null)} />

      <CategoryManager
        open={managerOpen}
        onClose={() => setManagerOpen(false)}
        tags={tagOptions}
        contacts={contacts}
        onTagsChange={applyTagList}
        onContactsRetagged={(updates) => {
          const byId = new Map(updates.map((u) => [u.id, u.tags]));
          setContacts((list) => list.map((c) => (byId.has(c.id) ? { ...c, tags: byId.get(c.id)! } : c)));
        }}
      />

      <PhotoLightbox src={zoom} onClose={() => setZoom(null)} />

      <ConfirmDialog
        open={confirmDel !== null}
        title={confirmDel?.kind === "lead" ? "Delete lead?" : "Delete contact?"}
        message="This can't be undone."
        onConfirm={doDelete}
        onCancel={() => setConfirmDel(null)}
      />
    </div>
  );
}

/// "Already in your contacts": what the update adds, and "Save as new" when
/// the match is wrong. Mirrors the iOS merge banner.
function MergeDialog({
  state,
  busy,
  onUpdate,
  onSaveNew,
  onCancel,
}: {
  state: MergeState | null;
  busy: boolean;
  onUpdate: () => void;
  onSaveNew: () => void;
  onCancel: () => void;
}) {
  if (!state) return null;
  const name = state.match.record.name;
  const isLead = state.match.kind === "lead";
  const parts = state.changes.map((c) => (c === "Opportunities" || c === "Categories" ? c.toLowerCase() : c));
  if (state.source === "form" && state.photo) parts.push("card photo");
  const target = isLead ? `Updating moves ${name} from Leads to Contacts` : `Updating ${name}`;
  const summary = parts.length
    ? `${target} with the new ${listFormat.format(parts)}.${
        state.replaced.length ? " The old details are listed under Opportunities." : ""
      }`
    : `Nothing new to add. ${isLead ? `Updating moves ${name} to Contacts as is.` : `${name} stays as is.`}`;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="merge-title">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={busy ? undefined : onCancel} />
      <div className="border-border bg-surface relative z-10 w-full max-w-sm rounded-2xl border p-6 text-center shadow-2xl">
        <div className="bg-primary/10 text-primary mx-auto flex h-14 w-14 items-center justify-center rounded-full">
          <UserRoundCheck className="h-6 w-6" />
        </div>
        <h2 id="merge-title" className="mt-4 text-lg font-bold">
          {name} is already in your {isLead ? "leads" : "contacts"}
        </h2>
        <p className="text-muted-foreground mt-1 text-sm">{summary}</p>
        <div className="mt-5 flex flex-col gap-2">
          <Button onClick={onUpdate} loading={busy}>
            Update {name}
          </Button>
          <Button variant="outline" onClick={onSaveNew} disabled={busy}>
            Save as new
          </Button>
          <Button variant="ghost" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}

function TabBtn({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition ${
        active ? "bg-background text-foreground shadow" : "text-muted-foreground"
      }`}
    >
      {children}
    </button>
  );
}

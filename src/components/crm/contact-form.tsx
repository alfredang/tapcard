"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ExternalLink, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { composeNotes, parseNotes, webUrl, type ContactNotes } from "@/lib/contact-notes";
import { cleanTag, joinTags, sameTag, splitTags } from "@/lib/contact-tags";
import { whatsappFromMobile } from "@/lib/contact-defaults";
import type { ContactFields } from "@/lib/contact-merge";
import { ContactActionBar, contactLinks, hasLinks } from "@/components/crm/contact-actions";
import { TagChip } from "@/components/crm/tag-chips";
import {
  CardPhotoField,
  cardImageSrc,
  deleteCardImage,
  uploadCardImage,
} from "@/components/crm/card-photo";

// ─────────────────────────────────────────────────────────────────────────────
// Add / edit a contact — the web twin of the iOS ContactEditSheet (1.7.0):
// card photo, Call · WhatsApp · Email, then Person, Company, Reach them,
// Categories and Opportunities. Office, website and LinkedIn live in `notes`
// as labelled lines (contact-notes.ts) and are edited here as fields.
// ─────────────────────────────────────────────────────────────────────────────

export interface ContactDraft extends ContactFields {
  id?: string;
  cardImageAt?: string | null;
}

type Column = "name" | "position" | "company" | "email" | "phone" | "whatsapp" | "address";

export function ContactForm({
  initial,
  tagOptions,
  countryCode,
  saving,
  onAddTag,
  onSubmit,
  onCancel,
  onPhotoChange,
}: {
  initial: ContactDraft;
  tagOptions: string[];
  countryCode: string;
  saving: boolean;
  /// Add a category to the account's list; returns the name as stored.
  onAddTag: (name: string) => Promise<string | null>;
  /// `photo`: a card photo chosen for a contact that isn't saved yet.
  onSubmit: (fields: ContactFields, photo: File | null) => void;
  onCancel: () => void;
  /// A saved contact's photo was uploaded or removed.
  onPhotoChange: (id: string, cardImageAt: string | null) => void;
}) {
  const [fields, setFields] = useState<Record<Column, string>>(() => ({
    name: initial.name ?? "",
    position: initial.position ?? "",
    company: initial.company ?? "",
    email: initial.email ?? "",
    phone: initial.phone ?? "",
    // WhatsApp defaults to the mobile (never the office line).
    whatsapp: whatsappFromMobile(initial.whatsapp, initial.phone),
    address: initial.address ?? "",
  }));
  const [details, setDetails] = useState<ContactNotes>(() => parseNotes(initial.notes));
  const [tags, setTags] = useState<string[]>(() => splitTags(initial.tags));
  const [addingTag, setAddingTag] = useState(false);
  const [newTag, setNewTag] = useState("");

  const [cardImageAt, setCardImageAt] = useState(initial.cardImageAt ?? null);
  /// A photo picked for a contact that isn't saved yet, with its preview URL.
  const [pending, setPending] = useState<{ file: File; url: string } | null>(null);
  const pendingUrl = useRef<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  useEffect(
    () => () => {
      if (pendingUrl.current) URL.revokeObjectURL(pendingUrl.current);
    },
    [],
  );
  function setPendingPhoto(file: File | null) {
    if (pendingUrl.current) URL.revokeObjectURL(pendingUrl.current);
    const url = file ? URL.createObjectURL(file) : null;
    pendingUrl.current = url;
    setPending(file && url ? { file, url } : null);
  }

  const photoSrc = initial.id
    ? cardImageAt
      ? cardImageSrc(initial.id, cardImageAt)
      : null
    : (pending?.url ?? null);

  const links = useMemo(
    () => contactLinks(fields, details.office, countryCode),
    [fields, details.office, countryCode],
  );
  const website = webUrl(details.website);

  const options = useMemo(
    () => [...tagOptions, ...tags.filter((t) => !tagOptions.some((o) => sameTag(o, t)))],
    [tagOptions, tags],
  );
  const selected = (tag: string) => tags.some((t) => sameTag(t, tag));
  const toggle = (tag: string) =>
    setTags((list) => (selected(tag) ? list.filter((t) => !sameTag(t, tag)) : [...list, tag]));

  const set = (key: Column) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setFields((f) => ({ ...f, [key]: e.target.value }));
  const setDetail = (key: "office" | "website" | "linkedin" | "opportunities") =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setDetails((d) => ({ ...d, [key]: e.target.value }));

  async function addTag() {
    const name = cleanTag(newTag);
    setAddingTag(false);
    setNewTag("");
    if (!name) return;
    const stored = await onAddTag(name);
    if (stored) setTags((list) => (list.some((t) => sameTag(t, stored)) ? list : [...list, stored]));
  }

  async function pickPhoto(file: File) {
    if (!initial.id) {
      setPendingPhoto(file);
      return;
    }
    setPhotoBusy(true);
    try {
      const at = await uploadCardImage(initial.id, file);
      setCardImageAt(at);
      onPhotoChange(initial.id, at);
      toast.success("Card photo saved");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't upload the card photo");
    } finally {
      setPhotoBusy(false);
    }
  }

  async function removePhoto() {
    if (!initial.id) {
      setPendingPhoto(null);
      return;
    }
    setPhotoBusy(true);
    try {
      await deleteCardImage(initial.id);
      setCardImageAt(null);
      onPhotoChange(initial.id, null);
      toast.success("Card photo removed");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't remove the card photo");
    } finally {
      setPhotoBusy(false);
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = (v: string) => v.trim() || null;
    onSubmit(
      {
        name: fields.name.trim(),
        position: trimmed(fields.position),
        company: trimmed(fields.company),
        email: trimmed(fields.email),
        phone: trimmed(fields.phone),
        whatsapp: trimmed(fields.whatsapp),
        address: trimmed(fields.address),
        notes: composeNotes(details),
        // Always sent, so removing the last category clears it.
        tags: joinTags(tags),
      },
      initial.id ? null : (pending?.file ?? null),
    );
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <CardPhotoField src={photoSrc} busy={photoBusy} onPick={pickPhoto} onRemove={removePhoto} />

      {hasLinks(links) && <ContactActionBar links={links} />}

      <Group title="Person">
        <Field label="Name">
          {(id) => <Input id={id} value={fields.name} onChange={set("name")} required maxLength={120} />}
        </Field>
        <Field label="Position">
          {(id) => <Input id={id} value={fields.position} onChange={set("position")} />}
        </Field>
      </Group>

      <Group title="Company">
        <Field label="Company name">
          {(id) => <Input id={id} value={fields.company} onChange={set("company")} />}
        </Field>
        <Field label="Office no.">
          {(id) => <Input id={id} type="tel" value={details.office} onChange={setDetail("office")} />}
        </Field>
        <Field label="Website" wide>
          {(id) => (
            <div className="flex gap-2">
              <Input
                id={id}
                value={details.website}
                onChange={setDetail("website")}
                placeholder="company.com"
                autoCapitalize="none"
                spellCheck={false}
              />
              {website && (
                <Button asChild variant="outline" size="icon" className="shrink-0">
                  <a href={website} target="_blank" rel="noopener noreferrer" aria-label="Open website" title="Open website">
                    <ExternalLink />
                  </a>
                </Button>
              )}
            </div>
          )}
        </Field>
      </Group>

      <Group title="Reach them">
        <Field label="Email">
          {(id) => <Input id={id} type="email" value={fields.email} onChange={set("email")} />}
        </Field>
        <Field label="Mobile">
          {(id) => <Input id={id} type="tel" value={fields.phone} onChange={set("phone")} />}
        </Field>
        <Field
          label="WhatsApp"
          action={
            !fields.whatsapp.trim() && fields.phone.trim() ? (
              <button
                type="button"
                className="text-primary text-xs font-semibold hover:underline"
                onClick={() => setFields((f) => ({ ...f, whatsapp: f.phone.trim() }))}
              >
                Same as mobile
              </button>
            ) : null
          }
        >
          {(id) => <Input id={id} type="tel" value={fields.whatsapp} onChange={set("whatsapp")} />}
        </Field>
        <Field label="LinkedIn">
          {(id) => (
            <Input
              id={id}
              value={details.linkedin}
              onChange={setDetail("linkedin")}
              placeholder="linkedin.com/in/…"
              autoCapitalize="none"
              spellCheck={false}
            />
          )}
        </Field>
        <Field label="Address" wide>
          {(id) => <Input id={id} value={fields.address} onChange={set("address")} />}
        </Field>
      </Group>

      <Group title="Categories" grid={false}>
        <div className="flex flex-wrap gap-2">
          {options.map((tag) => (
            <TagChip key={tag} title={tag} selected={selected(tag)} onClick={() => toggle(tag)} />
          ))}
          {addingTag ? (
            <span className="inline-flex items-center gap-1">
              <Input
                autoFocus
                value={newTag}
                maxLength={30}
                onChange={(e) => setNewTag(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void addTag();
                  } else if (e.key === "Escape") {
                    e.stopPropagation();
                    setAddingTag(false);
                  }
                }}
                onBlur={() => void addTag()}
                placeholder="Category name"
                aria-label="New category name"
                className="h-8 w-40"
              />
            </span>
          ) : (
            <TagChip title="New" icon={Plus} selected={false} onClick={() => setAddingTag(true)} />
          )}
        </div>
      </Group>

      <Group title="Opportunities" grid={false}>
        <Textarea
          value={details.opportunities}
          onChange={setDetail("opportunities")}
          placeholder="e.g. Follow up to discuss training opportunities"
          aria-label="Opportunities"
          rows={4}
        />
        {details.history.length > 0 && (
          <ul className="text-muted-foreground mt-2 space-y-1 text-xs">
            {details.history.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        )}
      </Group>

      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" loading={saving} disabled={!fields.name.trim()}>
          Save contact
        </Button>
      </div>
    </form>
  );
}

function Group({ title, grid = true, children }: { title: string; grid?: boolean; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="text-muted-foreground mb-2 text-xs font-semibold tracking-wide uppercase">{title}</legend>
      {grid ? <div className="grid gap-3 sm:grid-cols-2">{children}</div> : children}
    </fieldset>
  );
}

function Field({
  label,
  wide,
  action,
  children,
}: {
  label: string;
  wide?: boolean;
  action?: React.ReactNode;
  children: (id: string) => React.ReactNode;
}) {
  const id = useId();
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <div className="flex items-center justify-between">
        <Label htmlFor={id}>{label}</Label>
        {action}
      </div>
      {children(id)}
    </div>
  );
}

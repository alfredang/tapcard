"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Check, Pencil, Plus, Tag, Trash2, X } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { toast } from "@/components/ui/toast";
import { cleanTag, hasTag, sameTag } from "@/lib/contact-tags";

// ─────────────────────────────────────────────────────────────────────────────
// Add, rename, reorder and delete contact categories (iOS TagManagerView).
// Renaming or deleting updates every contact that has the category, on the
// server in one request (/api/contacts/tags); adding and reordering save the
// list (prefs contactTags), shared with the apps.
// ─────────────────────────────────────────────────────────────────────────────

export async function saveTagList(list: string[]): Promise<string[]> {
  const res = await fetch("/api/settings", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ contactTags: list }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "Couldn't save the categories");
  return json.settings.contactTags as string[];
}

export function CategoryManager({
  open,
  onClose,
  tags,
  contacts,
  onTagsChange,
  onContactsRetagged,
}: {
  open: boolean;
  onClose: () => void;
  /// The category list as shown (saved list, or the defaults, plus learned tags).
  tags: string[];
  contacts: { id: string; tags: string | null }[];
  onTagsChange: (list: string[]) => void;
  onContactsRetagged: (updates: { id: string; tags: string }[]) => void;
}) {
  const [newName, setNewName] = useState("");
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameText, setRenameText] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [working, setWorking] = useState(false);

  const count = (tag: string) => contacts.filter((c) => hasTag(c.tags, tag)).length;
  const plural = (n: number) => `${n} contact${n === 1 ? "" : "s"}`;

  async function run(change: () => Promise<void>) {
    setWorking(true);
    try {
      await change();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't update the categories");
    } finally {
      setWorking(false);
    }
  }

  function saveList(list: string[]) {
    const previous = tags;
    onTagsChange(list);
    return run(async () => {
      try {
        onTagsChange(await saveTagList(list));
      } catch (e) {
        onTagsChange(previous);
        throw e;
      }
    });
  }

  function add(e: React.FormEvent) {
    e.preventDefault();
    const name = cleanTag(newName);
    if (!name) return;
    setNewName("");
    if (tags.some((t) => sameTag(t, name))) return;
    void saveList([...tags, name]);
  }

  function move(index: number, by: -1 | 1) {
    const to = index + by;
    if (to < 0 || to >= tags.length) return;
    const list = [...tags];
    [list[index], list[to]] = [list[to], list[index]];
    void saveList(list);
  }

  async function retag(body: Record<string, unknown>) {
    const res = await fetch("/api/contacts/tags", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.error || "Couldn't update the category");
    onContactsRetagged(json.contacts);
    onTagsChange(json.contactTags);
  }

  function rename(old: string) {
    const to = cleanTag(renameText);
    setRenaming(null);
    if (!to || to === old) return;
    // Renaming onto another category's name merges the two.
    const merging = tags.some((t) => sameTag(t, to) && !sameTag(t, old));
    const list = merging ? tags.filter((t) => !sameTag(t, old)) : tags.map((t) => (sameTag(t, old) ? to : t));
    void run(async () => {
      await retag({ action: "rename", tag: old, to, list });
      toast.success(`Renamed to ${to}`);
    });
  }

  function remove(tag: string) {
    setConfirmDelete(null);
    void run(async () => {
      await retag({ action: "delete", tag, list: tags.filter((t) => !sameTag(t, tag)) });
      toast.success(`Deleted ${tag}`);
    });
  }

  return (
    <Modal open={open} onClose={onClose} title="Categories">
      <p className="text-muted-foreground mb-3 text-sm">
        Rename, reorder or delete a category. Changes apply to every contact in it, here and in the
        LahLah Card app.
      </p>
      <ul className="divide-border border-border divide-y rounded-lg border" aria-busy={working}>
        {tags.map((tag, i) => (
          <li key={tag} className="flex items-center gap-2 px-3 py-2">
            {renaming === tag ? (
              <form
                className="flex flex-1 items-center gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  rename(tag);
                }}
              >
                <Input
                  autoFocus
                  value={renameText}
                  maxLength={30}
                  onChange={(e) => setRenameText(e.target.value)}
                  aria-label={`New name for ${tag}`}
                  className="h-9"
                />
                <Button type="submit" size="icon" variant="ghost" aria-label="Save name" disabled={working}>
                  <Check />
                </Button>
                <Button type="button" size="icon" variant="ghost" aria-label="Cancel" onClick={() => setRenaming(null)}>
                  <X />
                </Button>
              </form>
            ) : (
              <>
                <Tag className="text-primary h-4 w-4 shrink-0" />
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{tag}</span>
                <span className="text-muted-foreground text-xs">{count(tag)}</span>
                <IconBtn label={`Move ${tag} up`} disabled={working || i === 0} onClick={() => move(i, -1)}>
                  <ArrowUp className="h-4 w-4" />
                </IconBtn>
                <IconBtn
                  label={`Move ${tag} down`}
                  disabled={working || i === tags.length - 1}
                  onClick={() => move(i, 1)}
                >
                  <ArrowDown className="h-4 w-4" />
                </IconBtn>
                <IconBtn
                  label={`Rename ${tag}`}
                  disabled={working}
                  onClick={() => {
                    setRenameText(tag);
                    setRenaming(tag);
                  }}
                >
                  <Pencil className="h-4 w-4" />
                </IconBtn>
                <IconBtn label={`Delete ${tag}`} disabled={working} danger onClick={() => setConfirmDelete(tag)}>
                  <Trash2 className="h-4 w-4" />
                </IconBtn>
              </>
            )}
          </li>
        ))}
        {tags.length === 0 && (
          <li className="text-muted-foreground px-3 py-4 text-center text-sm">No categories yet.</li>
        )}
      </ul>

      <form onSubmit={add} className="mt-3 flex gap-2">
        <Input
          value={newName}
          maxLength={30}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New category"
          aria-label="New category name"
        />
        <Button type="submit" variant="secondary" disabled={working || !cleanTag(newName)}>
          <Plus className="h-4 w-4" /> Add
        </Button>
      </form>

      <div className="mt-4 flex justify-end">
        <Button type="button" onClick={onClose}>
          Done
        </Button>
      </div>

      <ConfirmDialog
        open={confirmDelete !== null}
        title={`Delete “${confirmDelete ?? ""}”?`}
        message={
          confirmDelete && count(confirmDelete) > 0
            ? `It is removed from ${plural(count(confirmDelete))}. The contacts are kept.`
            : "No contacts are in this category."
        }
        confirmLabel="Delete category"
        onConfirm={() => confirmDelete && remove(confirmDelete)}
        onCancel={() => setConfirmDelete(null)}
      />
    </Modal>
  );
}

function IconBtn({
  label,
  disabled,
  danger,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  danger?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`text-muted-foreground rounded-md p-1.5 transition disabled:opacity-30 ${
        danger ? "hover:bg-danger/10 hover:text-danger" : "hover:bg-surface-2 hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}

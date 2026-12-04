"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, RefreshCw, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";

// ─────────────────────────────────────────────────────────────────────────────
// The scanned business-card photo on a contact (iOS 1.7.0). Stored with the
// account (ContactCardImage) and served by /api/contacts/{id}/card-image; the
// URL carries `cardImageAt` so a replaced photo is fetched again rather than
// read from the browser cache.
// ─────────────────────────────────────────────────────────────────────────────

export function cardImageSrc(contactId: string, cardImageAt: string) {
  return `/api/contacts/${contactId}/card-image?v=${encodeURIComponent(cardImageAt)}`;
}

const MAX_BYTES = 4 * 1024 * 1024;
const MAX_DIM = 1600;

/// The bytes to upload: JPEG/PNG/WebP re-encoded as a ≤1600 px JPEG (the size
/// the apps send); HEIC as is, since browsers can't draw it.
export async function prepareCardImage(file: File): Promise<Blob> {
  const type = file.type.toLowerCase();
  if (type === "image/heic" || type === "image/heif") {
    if (file.size > MAX_BYTES) throw new Error("The photo is too large (4 MB max)");
    return new Blob([file], { type: "image/heic" });
  }
  if (!["image/jpeg", "image/png", "image/webp"].includes(type)) {
    throw new Error("Choose a JPEG, PNG, WebP or HEIC image");
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new window.Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("That image couldn't be read"));
      image.src = url;
    });
    const scale = Math.min(1, MAX_DIM / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("That image couldn't be read");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    if (!blob) throw new Error("That image couldn't be read");
    if (blob.size > MAX_BYTES) throw new Error("The photo is too large (4 MB max)");
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/// PUT the photo; returns the new cardImageAt.
export async function uploadCardImage(contactId: string, file: File): Promise<string> {
  const blob = await prepareCardImage(file);
  const res = await fetch(`/api/contacts/${contactId}/card-image`, {
    method: "PUT",
    headers: { "Content-Type": blob.type },
    body: blob,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "Couldn't upload the card photo");
  return json.cardImageAt as string;
}

export async function deleteCardImage(contactId: string) {
  const res = await fetch(`/api/contacts/${contactId}/card-image`, { method: "DELETE" });
  if (!res.ok) throw new Error("Couldn't remove the card photo");
}

/// Full-screen view of a card photo. Click or Escape closes it.
export function PhotoLightbox({ src, onClose }: { src: string | null; onClose: () => void }) {
  useEffect(() => {
    if (!src) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [src, onClose]);
  if (!src) return null;
  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Business card photo"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute top-4 right-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
        aria-label="Close"
      >
        <X className="h-5 w-5" />
      </button>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="Business card" className="max-h-[90vh] max-w-full rounded-lg object-contain shadow-2xl" />
    </div>
  );
}

/// A small card-shaped thumbnail for the contact list.
export function CardPhotoThumb({ src, onOpen }: { src: string; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="border-border h-10 w-16 shrink-0 overflow-hidden rounded-md border bg-white transition hover:opacity-90"
      aria-label="View business card photo"
      title="View business card photo"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
    </button>
  );
}

/// The photo at the top of the contact form, with Upload / Replace / Remove.
/// `src` is the stored (or pending) photo; the parent does the saving.
export function CardPhotoField({
  src,
  busy,
  onPick,
  onRemove,
}: {
  src: string | null;
  busy?: boolean;
  onPick: (file: File) => void;
  onRemove: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [zoom, setZoom] = useState<string | null>(null);
  return (
    <div>
      {src ? (
        <button
          type="button"
          onClick={() => setZoom(src)}
          className="border-border block w-full overflow-hidden rounded-lg border bg-white"
          aria-label="Enlarge business card photo"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="Business card" className="max-h-56 w-full object-contain" />
        </button>
      ) : null}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" variant="outline" onClick={() => input.current?.click()} loading={busy}>
          {src ? <RefreshCw className="h-4 w-4" /> : <ImagePlus className="h-4 w-4" />}
          {src ? "Replace card photo" : "Add card photo"}
        </Button>
        {src && (
          <Button type="button" size="sm" variant="ghost" onClick={onRemove} disabled={busy}>
            <Trash2 className="h-4 w-4" /> Remove
          </Button>
        )}
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) onPick(file);
          }}
        />
      </div>
      <PhotoLightbox src={zoom} onClose={() => setZoom(null)} />
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { Mail, MessageCircle, Phone } from "lucide-react";
import { cn } from "@/lib/utils";
import { internationalDigits, internationalPhone } from "@/lib/whatsapp";

// ─────────────────────────────────────────────────────────────────────────────
// Call · WhatsApp · Email for a saved contact. Port of the iOS app's
// ContactActions.swift (1.7.0): numbers get the account's default country
// code; WhatsApp chats with the WhatsApp number, else the mobile (never the
// office line); Call asks mobile or office when both are set.
// ─────────────────────────────────────────────────────────────────────────────

export interface ContactLinks {
  calls: { label: string; number: string; href: string }[];
  whatsapp: string;
  email: string;
}

export function contactLinks(
  c: { phone?: string | null; whatsapp?: string | null; email?: string | null },
  office: string,
  countryCode: string,
): ContactLinks {
  const seen = new Set<string>();
  const calls: ContactLinks["calls"] = [];
  for (const [label, raw] of [
    ["Mobile", c.phone],
    ["Office", office],
  ] as const) {
    const number = internationalPhone(raw, countryCode);
    if (number.length < 8 || seen.has(number)) continue;
    seen.add(number);
    calls.push({ label, number, href: `tel:${number}` });
  }
  const waRaw = (c.whatsapp ?? "").trim() || (c.phone ?? "").trim();
  const digits = internationalDigits(waRaw, countryCode);
  const address = (c.email ?? "").trim();
  return {
    calls,
    whatsapp: digits.length >= 7 ? `https://wa.me/${digits}` : "",
    email: address.includes("@") && !/\s/.test(address) ? `mailto:${address}` : "",
  };
}

export function hasLinks(l: ContactLinks) {
  return l.calls.length > 0 || Boolean(l.whatsapp) || Boolean(l.email);
}

const COLORS = {
  call: "bg-[#34C759]",
  whatsapp: "bg-[#25D366]",
  email: "gradient-primary",
};

/// The row of three tiles at the top of a contact. A tile with nothing to
/// use is dimmed.
export function ContactActionBar({ links }: { links: ContactLinks }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      <CallTile calls={links.calls} />
      <Tile label="WhatsApp" icon={MessageCircle} color={COLORS.whatsapp} href={links.whatsapp} external />
      <Tile label="Email" icon={Mail} color={COLORS.email} href={links.email} />
    </div>
  );
}

function tileClass(enabled: boolean) {
  return cn(
    "flex w-full flex-col items-center gap-1.5 rounded-lg border border-border bg-surface-2/50 py-2.5 text-xs font-medium transition",
    enabled ? "hover:border-primary/40 hover:bg-surface-2" : "pointer-events-none opacity-50",
  );
}

function TileIcon({ icon: Icon, color, enabled }: { icon: typeof Phone; color: string; enabled: boolean }) {
  return (
    <span
      className={cn(
        "flex h-9 w-9 items-center justify-center rounded-full text-white",
        enabled ? color : "bg-muted-foreground/40",
      )}
    >
      <Icon className="h-4 w-4" />
    </span>
  );
}

function Tile({
  label,
  icon,
  color,
  href,
  external,
}: {
  label: string;
  icon: typeof Phone;
  color: string;
  href: string;
  external?: boolean;
}) {
  const enabled = Boolean(href);
  return (
    <a
      href={href || undefined}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      aria-disabled={!enabled}
      aria-label={enabled ? label : `${label}, not available`}
      className={tileClass(enabled)}
    >
      <TileIcon icon={icon} color={color} enabled={enabled} />
      {label}
    </a>
  );
}

function CallTile({ calls }: { calls: ContactLinks["calls"] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  if (calls.length <= 1) {
    return <Tile label="Call" icon={Phone} color={COLORS.call} href={calls[0]?.href ?? ""} />;
  }
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={tileClass(true)}
      >
        <TileIcon icon={Phone} color={COLORS.call} enabled />
        Call
      </button>
      {open && (
        <div
          role="menu"
          className="border-border bg-surface absolute top-full left-0 z-10 mt-1 w-56 rounded-lg border p-1 shadow-xl"
        >
          {calls.map((c) => (
            <a
              key={c.href}
              role="menuitem"
              href={c.href}
              onClick={() => setOpen(false)}
              className="hover:bg-surface-2 flex items-center justify-between gap-2 rounded-md px-3 py-2 text-sm"
            >
              <span className="flex items-center gap-2">
                <Phone className="text-muted-foreground h-3.5 w-3.5" /> {c.label}
              </span>
              <span className="text-muted-foreground text-xs">{c.number}</span>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

/// Compact icon buttons for a contact in the list.
export function ContactQuickActions({ links }: { links: ContactLinks }) {
  const btn =
    "flex h-8 w-8 items-center justify-center rounded-full border border-border text-muted-foreground transition hover:border-primary/40 hover:text-primary";
  return (
    <div className="flex items-center gap-1.5">
      {links.calls.map((c) => (
        <a key={c.href} href={c.href} className={btn} aria-label={`Call ${c.label.toLowerCase()}`} title={`Call ${c.label.toLowerCase()} ${c.number}`}>
          <Phone className="h-3.5 w-3.5" />
        </a>
      ))}
      {links.whatsapp && (
        <a
          href={links.whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(btn, "hover:text-[#25D366]")}
          aria-label="Chat on WhatsApp"
          title="Chat on WhatsApp"
        >
          <MessageCircle className="h-3.5 w-3.5" />
        </a>
      )}
      {links.email && (
        <a href={links.email} className={btn} aria-label="Send email" title="Send email">
          <Mail className="h-3.5 w-3.5" />
        </a>
      )}
    </div>
  );
}

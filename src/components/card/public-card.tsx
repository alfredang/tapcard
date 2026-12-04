"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { UserPlus, Loader2, CheckCircle2, Share2, Check, QrCode, X } from "lucide-react";
import { CardView } from "@/components/card/card-view";
import { getTheme } from "@/lib/themes";
import { qrDataUrl } from "@/lib/qr";
import { appUrl } from "@/lib/utils";
import { WHATSAPP_PRESETS, whatsappLink, whatsappNumber } from "@/lib/whatsapp";
import { toast } from "@/components/ui/toast";
import { resolveAccent, type CardData } from "@/lib/card";

export function PublicCard({ card }: { card: CardData }) {
  const slug = card.slug!;
  const t = getTheme(card.theme);
  const accent = resolveAccent(card.accentColor, t.accent);
  const search = useSearchParams();
  const [showLead, setShowLead] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [qr, setQr] = useState<string>();
  // Arrived from a "connect on WhatsApp" QR (?wa=1). We hand off to wa.me and
  // keep the card underneath, so a visitor without WhatsApp still lands on the
  // full card instead of a dead-end App Store page.
  // The wa.me link itself, for the "Open WhatsApp" button: iOS only opens
  // the app from a tap, not from the scripted redirect below.
  const [waHandoff, setWaHandoff] = useState<string>();

  // Render the QR lazily, the first time the modal opens.
  useEffect(() => {
    if (!showQr || qr) return;
    qrDataUrl(appUrl(`/c/${slug}?src=qr`), {
      dark: "#19112d",
      light: "#ffffff",
      width: 640,
    }).then(setQr);
  }, [showQr, qr, slug]);

  const shareUrl = appUrl(`/c/${slug}`);

  // Fire analytics on mount: a view, plus a QR scan when arriving via ?src=qr.
  useEffect(() => {
    track(slug, "VIEW");
    if (search.get("src") === "qr") track(slug, "QR_SCAN");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ?wa=1 — the card's QR is a "message me on WhatsApp" code. Try the app
  // directly; if WhatsApp isn't installed the redirect simply doesn't take and
  // the visitor is left on this card, which is the point of routing through it.
  useEffect(() => {
    if (search.get("wa") !== "1") return;
    const target = whatsappLink(
      whatsappNumber(card),
      WHATSAPP_PRESETS.connect(card.fullName, {
        company: card.company,
        linkedin: card.linkedin,
        cardUrl: shareUrl,
      }),
      card.countryCode,
    );
    if (!target) return;
    // One-off hand-off on mount: shows the "opening WhatsApp" note.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setWaHandoff(target);
    track(slug, "WHATSAPP_CLICK", { src: "qr" });
    const timer = setTimeout(() => {
      window.location.href = target;
    }, 600);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onTrack = (type: string, meta?: Record<string, string>) =>
    track(slug, type, meta);

  // Forward this card to someone else: wa.me with no number opens WhatsApp's
  // chat picker. (Addressing it to the owner's own number made no sense.)
  const waShare = `https://wa.me/?text=${encodeURIComponent(
    WHATSAPP_PRESETS.share(shareUrl, card.fullName),
  )}`;

  async function share() {
    if (navigator.share) {
      await navigator.share({ title: card.fullName, url: shareUrl }).catch(() => {});
    } else {
      try {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        toast.success("Link copied to clipboard!");
        setTimeout(() => setCopied(false), 2000);
      } catch {
        toast.error("Couldn't copy the link.");
      }
    }
  }

  return (
    <div
      className="flex min-h-screen flex-col items-center px-4 py-8"
      style={{ background: t.pageBg }}
    >
      <div className="w-full max-w-sm space-y-4">
        {waHandoff && (
          <div
            className="rounded-xl px-4 py-3 text-center text-sm"
            style={{ background: t.chipBg, color: t.text, border: `1px solid ${t.cardBorder}` }}
          >
            <p className="font-medium">Opening WhatsApp…</p>
            <a
              href={waHandoff}
              className="mt-2 inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold"
              style={{ background: "#25D366", color: "#fff" }}
            >
              Open WhatsApp chat
            </a>
            <p className="mt-2 text-xs opacity-70">
              No WhatsApp? Save the contact below instead.
            </p>
          </div>
        )}

        <CardView card={card} vcfHref={appUrl(`/api/c/${slug}/vcf`)} onTrack={onTrack} />

        {/* Lead capture */}
        {showLead ? (
          <LeadForm slug={slug} accent={accent} theme={t} onClose={() => setShowLead(false)} />
        ) : (
          <button
            onClick={() => setShowLead(true)}
            className="flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold shadow-lg"
            style={{ background: accent, color: "#fff" }}
          >
            <UserPlus className="h-4 w-4" /> Exchange details
          </button>
        )}

        <div className="flex gap-2">
          <button
            onClick={() => setShowQr(true)}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium"
            style={{
              background: t.chipBg,
              color: t.text,
              border: `1px solid ${t.cardBorder}`,
            }}
          >
            <QrCode className="h-4 w-4" /> QR code
          </button>
          <button
            onClick={share}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium"
            style={{
              background: t.chipBg,
              color: t.text,
              border: `1px solid ${t.cardBorder}`,
            }}
          >
            {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
            {copied ? "Copied!" : "Share"}
          </button>
          {waShare && (
            <a
              href={waShare}
              target="_blank"
              rel="noreferrer"
              className="flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium"
              style={{
                background: t.chipBg,
                color: t.text,
                border: `1px solid ${t.cardBorder}`,
              }}
            >
              Send via WhatsApp
            </a>
          )}
        </div>
      </div>

      {/* Fullscreen QR — show the phone, get scanned, done. */}
      {showQr && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/70 px-6 backdrop-blur-sm"
          onClick={() => setShowQr(false)}
          role="dialog"
          aria-label="QR code"
        >
          <div
            className="w-full max-w-xs rounded-3xl bg-white p-6 text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {qr ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qr} alt={`QR code for ${card.fullName}'s card`} className="mx-auto w-full rounded-xl" />
            ) : (
              <div className="flex aspect-square items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-black/30" />
              </div>
            )}
            <p className="mt-3 text-base font-semibold text-black">{card.fullName}</p>
            <p className="mt-0.5 text-xs text-black/50">Scan to get my card</p>
          </div>
          <button
            onClick={() => setShowQr(false)}
            aria-label="Close"
            className="mt-6 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      )}
    </div>
  );
}

function track(slug: string, type: string, meta?: Record<string, string>) {
  const payload = JSON.stringify({ slug, type, meta });
  try {
    if (navigator.sendBeacon) {
      navigator.sendBeacon(
        "/api/analytics",
        new Blob([payload], { type: "application/json" }),
      );
      return;
    }
  } catch {}
  fetch("/api/analytics", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: payload,
    keepalive: true,
  }).catch(() => {});
}

function LeadForm({
  slug,
  accent,
  theme,
  onClose,
}: {
  slug: string;
  accent: string;
  theme: ReturnType<typeof getTheme>;
  onClose: () => void;
}) {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    company: "",
    message: "",
  });
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string>();

  function update(key: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(undefined);
    const res = await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug, ...form }),
    });
    setLoading(false);
    if (!res.ok) {
      setError("Couldn't send. Please try again.");
      return;
    }
    setDone(true);
  }

  const inputStyle: React.CSSProperties = {
    background: theme.cardBg,
    color: theme.text,
    border: `1px solid ${theme.cardBorder}`,
    // Drives the focus ring colour for the arbitrary Tailwind `focus-visible:ring-2`.
    ["--tw-ring-color" as string]: accent,
  };
  const inputClass = "w-full rounded-lg px-3 py-2 text-sm focus:outline-none focus-visible:ring-2";

  if (done) {
    return (
      <div
        className="flex flex-col items-center gap-2 rounded-xl p-6 text-center"
        style={{ background: theme.cardBg, color: theme.text, border: `1px solid ${theme.cardBorder}` }}
      >
        <CheckCircle2 className="h-10 w-10" style={{ color: accent }} />
        <p className="font-semibold">Thanks — your details were sent!</p>
        <p className="text-sm" style={{ color: theme.subtext }}>
          You&apos;ll hear back soon.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="space-y-2.5 rounded-xl p-4"
      style={{ background: theme.cardBg, color: theme.text, border: `1px solid ${theme.cardBorder}` }}
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">Leave your details</p>
        <button
          type="button"
          onClick={onClose}
          className="text-xs"
          style={{ color: theme.subtext }}
        >
          Cancel
        </button>
      </div>
      <input
        required
        aria-label="Your name"
        placeholder="Your name"
        value={form.name}
        onChange={update("name")}
        className={inputClass}
        style={inputStyle}
      />
      <input
        type="email"
        aria-label="Email"
        placeholder="Email"
        value={form.email}
        onChange={update("email")}
        className={inputClass}
        style={inputStyle}
      />
      <input
        type="tel"
        aria-label="Phone"
        placeholder="Phone"
        value={form.phone}
        onChange={update("phone")}
        className={inputClass}
        style={inputStyle}
      />
      <input
        aria-label="Company"
        placeholder="Company"
        value={form.company}
        onChange={update("company")}
        className={inputClass}
        style={inputStyle}
      />
      <textarea
        aria-label="Message (optional)"
        placeholder="Message (optional)"
        value={form.message}
        onChange={update("message")}
        rows={2}
        className={inputClass}
        style={inputStyle}
      />
      {error && <p className="text-xs text-danger">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        className="flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold disabled:opacity-60"
        style={{ background: accent, color: "#fff" }}
      >
        {loading && <Loader2 className="h-4 w-4 animate-spin" />}
        Send my details
      </button>
    </form>
  );
}

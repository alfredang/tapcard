// ─────────────────────────────────────────────────────────────────────────────
// WhatsApp defaults to the mobile (iOS 1.7.0): nothing can check whether a
// number is on WhatsApp, and a mobile usually is. Never the office line.
// ─────────────────────────────────────────────────────────────────────────────

export function whatsappFromMobile(whatsapp: string | null | undefined, phone: string | null | undefined) {
  const wa = (whatsapp ?? "").trim();
  if (wa) return wa;
  const mobile = (phone ?? "").trim();
  return mobile.replace(/\D/g, "").length >= 6 ? mobile : wa;
}

/// A new contact's fields with an empty WhatsApp filled from the mobile.
export function withWhatsappDefault<T extends { whatsapp?: string | null; phone?: string | null }>(
  data: T,
): T {
  const whatsapp = whatsappFromMobile(data.whatsapp, data.phone);
  return whatsapp ? { ...data, whatsapp } : data;
}

import { prisma } from "@/lib/db";

// ─────────────────────────────────────────────────────────────────────────────
// One analytics summary for the apps (GET /api/mobile/analytics) and the web
// /analytics page, so both show the same numbers.
//   views    — VIEW events on the user's cards
//   taps     — QR scans + clicks on the card (WhatsApp, email, phone, …)
//   leads    — Lead rows: everyone in the Leads list, however they arrived
//              (card form, app, import), not only LEAD_SUBMIT events
//   contacts — saved contacts (the CRM)
// Each also for the last 30 days.
// ─────────────────────────────────────────────────────────────────────────────

export const TAP_TYPES = [
  "QR_SCAN",
  "WHATSAPP_CLICK",
  "EMAIL_CLICK",
  "WEBSITE_CLICK",
  "PHONE_CLICK",
  "SOCIAL_CLICK",
  "VCF_DOWNLOAD",
] as const;

/// Display names, in display order. Clients fall back to their own label for
/// a type missing here.
export const EVENT_LABELS: Record<string, string> = {
  VIEW: "Card views",
  QR_SCAN: "QR scans",
  WHATSAPP_CLICK: "WhatsApp clicks",
  VCF_DOWNLOAD: "Contact downloads",
  EMAIL_CLICK: "Email clicks",
  PHONE_CLICK: "Phone clicks",
  WEBSITE_CLICK: "Website clicks",
  SOCIAL_CLICK: "Social clicks",
  LEAD_SUBMIT: "Lead forms sent",
};

export interface Counts {
  views: number;
  taps: number;
  leads: number;
  contacts: number;
}

export interface AnalyticsSummary {
  totals: Counts;
  last30d: Counts;
  /// Kept for app builds before 1.7.0.
  last30dViews: number;
  byType: Record<string, number>;
  labels: Record<string, string>;
  cards: { id: string; name: string; slug: string; views: number; taps: number; leads: number }[];
}

const isTap = (t: string) => (TAP_TYPES as readonly string[]).includes(t);

export async function analyticsSummary(userId: string): Promise<AnalyticsSummary> {
  const since = new Date(Date.now() - 30 * 86_400_000);
  const cards = await prisma.card.findMany({
    where: { userId },
    select: { id: true, fullName: true, slug: true },
  });
  const cardIds = cards.map((c) => c.id);
  const events = { cardId: { in: cardIds } };

  const [byTypeRows, recentRows, byCardRows, leads, leads30, contacts, contacts30, leadsByCard] =
    await Promise.all([
      prisma.analyticsEvent.groupBy({ by: ["type"], where: events, _count: { _all: true } }),
      prisma.analyticsEvent.groupBy({
        by: ["type"],
        where: { ...events, createdAt: { gte: since } },
        _count: { _all: true },
      }),
      prisma.analyticsEvent.groupBy({
        by: ["cardId", "type"],
        where: events,
        _count: { _all: true },
      }),
      prisma.lead.count({ where: { userId } }),
      prisma.lead.count({ where: { userId, createdAt: { gte: since } } }),
      prisma.contact.count({ where: { userId } }),
      prisma.contact.count({ where: { userId, createdAt: { gte: since } } }),
      prisma.lead.groupBy({ by: ["cardId"], where: { userId }, _count: { _all: true } }),
    ]);

  const byType: Record<string, number> = {};
  for (const row of byTypeRows) byType[row.type] = row._count._all;
  const recent: Record<string, number> = {};
  for (const row of recentRows) recent[row.type] = row._count._all;
  const taps = (counts: Record<string, number>) =>
    Object.entries(counts).reduce((n, [t, c]) => (isTap(t) ? n + c : n), 0);

  const perCard = new Map<string, { views: number; taps: number }>();
  for (const row of byCardRows) {
    const entry = perCard.get(row.cardId) ?? { views: 0, taps: 0 };
    if (row.type === "VIEW") entry.views += row._count._all;
    else if (isTap(row.type)) entry.taps += row._count._all;
    perCard.set(row.cardId, entry);
  }
  const leadCount = new Map(leadsByCard.map((r) => [r.cardId, r._count._all]));

  return {
    totals: { views: byType.VIEW ?? 0, taps: taps(byType), leads, contacts },
    last30d: { views: recent.VIEW ?? 0, taps: taps(recent), leads: leads30, contacts: contacts30 },
    last30dViews: recent.VIEW ?? 0,
    byType,
    labels: EVENT_LABELS,
    cards: cards
      .map((c) => ({
        id: c.id,
        name: c.fullName,
        slug: c.slug,
        views: perCard.get(c.id)?.views ?? 0,
        taps: perCard.get(c.id)?.taps ?? 0,
        leads: leadCount.get(c.id) ?? 0,
      }))
      .sort((a, b) => b.views - a.views),
  };
}

import { Eye, MousePointerClick, UserPlus, Users, BarChart3 } from "lucide-react";
import { requireUser } from "@/lib/session";
import { analyticsSummary } from "@/lib/analytics-summary";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/app/page-header";
import { StatCard } from "@/components/app/stat-card";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata = { title: "Analytics — Tapcard" };

// The same numbers as the apps' Analytics screen (src/lib/analytics-summary.ts):
// views and taps on your cards, leads (everyone in the Leads list, however
// they arrived) and saved contacts — all time and for the last 30 days.

const HEADLINE = [
  { key: "views", label: "Views", icon: Eye, tone: "primary" },
  { key: "taps", label: "Taps", icon: MousePointerClick, tone: "warning" },
  { key: "leads", label: "Leads", icon: UserPlus, tone: "success" },
  { key: "contacts", label: "Contacts", icon: Users, tone: "default" },
] as const;

export default async function AnalyticsPage() {
  const user = await requireUser();
  const summary = await analyticsSummary(user.id!);
  const { totals, last30d, byType, labels, cards } = summary;

  // Every labelled type, in the label order, then any unlabelled type seen.
  const types = [
    ...Object.keys(labels),
    ...Object.keys(byType).filter((t) => !(t in labels)),
  ];
  const label = (t: string) =>
    labels[t] ?? t.toLowerCase().replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
  const events = types.reduce((sum, t) => sum + (byType[t] ?? 0), 0);
  const maxCount = Math.max(1, ...types.map((t) => byType[t] ?? 0));

  return (
    <div>
      <PageHeader
        title="Analytics"
        description="Views, taps and the people your cards bring in — the same numbers as the Tapcard app."
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {HEADLINE.map((h) => (
          <StatCard
            key={h.key}
            icon={h.icon}
            label={h.label}
            value={totals[h.key]}
            tone={h.tone}
            hint="All time"
          />
        ))}
      </div>

      <h2 className="text-muted-foreground mt-6 mb-3 text-xs font-semibold tracking-wide uppercase">
        Last 30 days
      </h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {HEADLINE.map((h) => (
          <div key={h.key} className="border-border bg-surface/60 rounded-lg border px-4 py-3">
            <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
              <h.icon className="h-3.5 w-3.5" /> {h.label}
            </p>
            <p className="mt-1 text-xl font-semibold">{last30d[h.key]}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Engagement breakdown</CardTitle>
          </CardHeader>
          {events === 0 ? (
            <EmptyState
              icon={BarChart3}
              title="No activity yet"
              description="Once you share a card and people open it, their views, scans and clicks appear here."
              className="border-0 py-8"
            />
          ) : (
            <div className="space-y-3">
              {types.map((t) => {
                const value = byType[t] ?? 0;
                return (
                  <div key={t}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="text-muted-foreground">{label(t)}</span>
                      <span className="font-medium">{value}</span>
                    </div>
                    <div className="bg-muted h-2 overflow-hidden rounded-full">
                      <div
                        className="gradient-primary h-full transition-all"
                        style={{ width: `${(value / maxCount) * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Per-card performance</CardTitle>
          </CardHeader>
          {cards.length === 0 ? (
            <EmptyState
              icon={Eye}
              title="No cards yet"
              description="Create a card to see its performance here."
              className="border-0 py-8"
            />
          ) : (
            <div className="divide-border divide-y">
              {cards.map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{c.name}</p>
                    <p className="text-muted-foreground truncate text-xs">/c/{c.slug}</p>
                  </div>
                  <div className="flex gap-4 text-right text-xs">
                    <Metric value={c.views} label="views" />
                    <Metric value={c.taps} label="taps" />
                    <Metric value={c.leads} label="leads" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

function Metric({ value, label }: { value: number; label: string }) {
  return (
    <div>
      <p className="font-semibold">{value}</p>
      <p className="text-muted-foreground">{label}</p>
    </div>
  );
}

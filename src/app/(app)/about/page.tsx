import Link from "next/link";
import { Globe, HelpCircle, Info, MessageSquareHeart, Shield, Smartphone } from "lucide-react";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/app/page-header";
import { FeedbackForm } from "@/components/app/feedback-form";

export const metadata = { title: "About" };

const APP_STORE_URL = "https://apps.apple.com/us/app/tertiary-tapcard/id6780261599";

// About + Feedback: the web twin of the iOS app's About tab (1.7.0).
export default function AboutPage() {
  const links = [
    { href: "https://www.tertiaryinfotech.com", label: "tertiaryinfotech.com", icon: Globe, external: true },
    { href: APP_STORE_URL, label: "LahLah Card on the App Store", icon: Smartphone, external: true },
    { href: "/help", label: "Help & Support", icon: HelpCircle, external: false },
    { href: "/privacy", label: "Privacy Policy", icon: Shield, external: false },
  ];

  return (
    <div>
      <PageHeader title="About" description="What LahLah Card is, and a line to the team behind it." />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-6">
          <div className="mb-3 flex items-center gap-2">
            <Info className="text-primary h-4 w-4" />
            <h2 className="font-semibold">About LahLah Card</h2>
          </div>
          <p className="text-muted-foreground text-sm leading-relaxed">
            LahLah Card turns any paper business card into a live digital card. Scan a card in the app
            and it&apos;s read on your phone; review the details, pick one of 20 illustrated designs,
            and publish a shareable page with its own link and QR code. Capture leads from people
            who view it, keep contacts, categories and follow-ups organised in the built-in planner,
            and watch views, taps and leads in Analytics — on the web or in the app, on one account.
          </p>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Developer</dt>
              <dd className="text-right font-medium">Tertiary Infotech Academy Pte Ltd</dd>
            </div>
          </dl>
          <ul className="mt-4 space-y-2">
            {links.map((l) => (
              <li key={l.href}>
                <Link
                  href={l.href}
                  {...(l.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="text-primary inline-flex items-center gap-2 text-sm font-medium hover:underline"
                >
                  <l.icon className="h-4 w-4" /> {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        <Card id="feedback" className="p-6">
          <div className="mb-3 flex items-center gap-2">
            <MessageSquareHeart className="text-primary h-4 w-4" />
            <h2 className="font-semibold">Feedback</h2>
          </div>
          <FeedbackForm />
        </Card>
      </div>
    </div>
  );
}

import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toast";

const sans = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

const SITE_URL = "https://lahlahcard.tertiaryinfotech.com";
const DESCRIPTION =
  "Create, share and track smart digital business cards with a built-in CRM. Share by QR code, save to contacts, capture leads and manage your pipeline. Free plan, no app required.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "LahLah Card - Smart Digital Business Cards with a Built-in CRM",
    template: "%s | LahLah Card",
  },
  description: DESCRIPTION,
  keywords: [
    "digital business card",
    "QR business card",
    "virtual business card",
    "electronic business card",
    "networking app",
    "lead capture",
    "business card CRM",
  ],
  // "./" resolves to each route's own path. A bare "/" here made /help and
  // /privacy canonicalise to the homepage. 2026-12-03.
  alternates: { canonical: "./" },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "LahLah Card",
    title: "LahLah Card - Smart Digital Business Cards with a Built-in CRM",
    description: DESCRIPTION,
    images: [{ url: "/screenshot.png", width: 1200, height: 630, alt: "LahLah Card" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "LahLah Card - Smart Digital Business Cards with a Built-in CRM",
    description: DESCRIPTION,
    images: ["/screenshot.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
};

// viewport-fit=cover lets the app shell pad for the notch / home indicator
// (env(safe-area-inset-*)) instead of leaving dead bands on phones.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fcfaff" },
    { media: "(prefers-color-scheme: dark)", color: "#0c0916" },
  ],
};

// Apply the saved theme before paint to avoid a flash. Light is the default.
const themeInit = `(function(){try{var t=localStorage.getItem('theme');if(t==='dark'){document.documentElement.classList.add('dark');}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${sans.variable} h-full`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body className="min-h-full antialiased">
        {children}
        <Toaster />
      </body>
    </html>
  );
}

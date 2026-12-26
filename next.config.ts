import type { NextConfig } from "next";
import { assertProductionEnv } from "./src/lib/env-check";

// Fail a misconfigured production build loudly, here, rather than shipping an
// app that silently emits dead card links or hides the Google button. Skipped
// in dev, and for a local `npm run build` you can opt out with SKIP_ENV_CHECK=1.
if (process.env.NODE_ENV === "production" && process.env.SKIP_ENV_CHECK !== "1") {
  assertProductionEnv();
}

// The site moved from tapcard. to lahlahcard.tertiaryinfotech.com on 2026-12-26.
// The old host must keep answering for good: printed QR codes point at it, and
// installed iOS/Android apps call its /api routes (a redirect would drop their
// POST bodies and bearer tokens), so /api stays served there.
const OLD_HOST = [{ type: "host" as const, value: "tapcard.tertiaryinfotech.com" }];
const NEW_ORIGIN = "https://lahlahcard.tertiaryinfotech.com";

const nextConfig: NextConfig = {
  output: "standalone",
  images: {
    // Allow remote avatars/logos pasted as URLs in the builder.
    remotePatterns: [{ protocol: "https", hostname: "**" }],
  },
  async redirects() {
    // The pricing cards' "/mo" label was serialised into the RSC payload as a
    // bare string; Googlebot read it as a link and reported /mo as "Not found
    // (404)". The label now reads "per month"; this catches the old URL. 2026-12-21.
    return [
      { source: "/mo", destination: "/", permanent: true },
      {
        source: "/:path((?!api/|_next/).*)",
        has: OLD_HOST,
        destination: `${NEW_ORIGIN}/:path`,
        permanent: true,
      },
      // Google still returns to the old host (AUTH_REDIRECT_PROXY_URL, see
      // docs/DEPLOYMENT.md). The sign-in cookies live on the new one.
      {
        source: "/api/auth/callback/:path*",
        has: OLD_HOST,
        destination: `${NEW_ORIGIN}/api/auth/callback/:path*`,
        permanent: false,
      },
    ];
  },
  async headers() {
    // Search Console listed fonts, icons and the manifest as "Crawled -
    // currently not indexed" on the tertiaryinfotech.com domain property.
    // noindex moves them out of that report; browsers are unaffected. 2026-12-03.
    const noindex = [{ key: "X-Robots-Tag", value: "noindex" }];
    return [
      { source: "/_next/static/:path*", headers: noindex },
      { source: "/favicon.ico", headers: noindex },
      { source: "/manifest.webmanifest", headers: noindex },
      { source: "/manifest.json", headers: noindex },
    ];
  },
};

export default nextConfig;

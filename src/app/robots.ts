import type { MetadataRoute } from "next";

const SITE_URL = "https://lahlahcard.tertiaryinfotech.com";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Signed-in surfaces and API routes carry no search value.
        // /login and /register stay crawlable on purpose: blocking them got
        // them "Indexed, though blocked by robots.txt" because Google could
        // never read their noindex. Their pages set robots noindex instead.
        // Fonts: Google filed them as "Crawled - currently not indexed" pages;
        // a noindex header does not clear them.
        disallow: ["/api/", "/dashboard", "/_next/static/media/*.woff2$"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}

import { createHmac, timingSafeEqual } from "crypto";
import { prisma } from "@/lib/db";
import { appUrl } from "@/lib/utils";
import { importLinkedInPhotoToCard } from "@/lib/linkedin-photo";

// ─────────────────────────────────────────────────────────────────────────────
// "Use my LinkedIn photo" from the apps, without a trip to the website.
//
//   1. The app POSTs /api/mobile/linkedin/connect { cardId } (bearer token) and
//      gets LinkedIn's sign-in URL back.
//   2. It opens that URL in the system sign-in sheet (ASWebAuthenticationSession
//      / Custom Tab). The person approves LahLah Card in LinkedIn: one tap when
//      they're already signed in to LinkedIn in the browser.
//   3. LinkedIn returns to /api/mobile/linkedin/callback, which links LinkedIn
//      to the account (the same Account row the web's LinkedIn sign-in makes),
//      puts the profile photo on the card, and hands back to the app at
//      tapcard://linkedin?status=ok (or status=error&message=…).
//
// Needs LINKEDIN_CLIENT_ID / LINKEDIN_CLIENT_SECRET (a LinkedIn app with the
// "Sign In with LinkedIn using OpenID Connect" product) and the redirect URL
// <app url>/api/mobile/linkedin/callback registered on it.
// ─────────────────────────────────────────────────────────────────────────────

const STATE_TTL_MS = 15 * 60_000;
export const APP_RETURN_URL = "tapcard://linkedin";

export function linkedinConfigured() {
  return Boolean(process.env.LINKEDIN_CLIENT_ID && process.env.LINKEDIN_CLIENT_SECRET);
}

export const linkedinRedirectUri = () => appUrl("/api/mobile/linkedin/callback");

function hmac(data: string) {
  return createHmac("sha256", `linkedin-connect:${process.env.AUTH_SECRET ?? ""}`)
    .update(data)
    .digest("base64url");
}

/// A short-lived, signed "user X wants LinkedIn on card Y" for the OAuth state.
export function signState(userId: string, cardId: string) {
  const data = Buffer.from(
    JSON.stringify({ u: userId, c: cardId, e: Date.now() + STATE_TTL_MS }),
  ).toString("base64url");
  return `${data}.${hmac(data)}`;
}

export function verifyState(state: string): { userId: string; cardId: string } | null {
  const [data, sig] = state.split(".");
  if (!data || !sig) return null;
  const expected = Buffer.from(hmac(data));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const { u, c, e } = JSON.parse(Buffer.from(data, "base64url").toString());
    if (typeof u !== "string" || typeof c !== "string" || typeof e !== "number") return null;
    if (e < Date.now()) return null;
    return { userId: u, cardId: c };
  } catch {
    return null;
  }
}

export function authorizeUrl(state: string) {
  const url = new URL("https://www.linkedin.com/oauth/v2/authorization");
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", process.env.LINKEDIN_CLIENT_ID ?? "");
  url.searchParams.set("redirect_uri", linkedinRedirectUri());
  url.searchParams.set("state", state);
  url.searchParams.set("scope", "openid profile email");
  return url.toString();
}

/// Exchange LinkedIn's code, link LinkedIn to the user, and set the card's
/// photo. Returns an error message for the person, or null on success.
export async function finishLinkedInConnect(
  code: string,
  userId: string,
  cardId: string,
): Promise<string | null> {
  const tokenRes = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: linkedinRedirectUri(),
      client_id: process.env.LINKEDIN_CLIENT_ID ?? "",
      client_secret: process.env.LINKEDIN_CLIENT_SECRET ?? "",
    }),
    cache: "no-store",
  }).catch(() => null);
  if (!tokenRes?.ok) return "LinkedIn didn't accept the sign-in. Please try again.";
  const token = (await tokenRes.json().catch(() => ({}))) as {
    access_token?: string;
    expires_in?: number;
    id_token?: string;
    scope?: string;
  };
  if (!token.access_token) return "LinkedIn didn't accept the sign-in. Please try again.";

  const info = await fetch("https://api.linkedin.com/v2/userinfo", {
    headers: { Authorization: `Bearer ${token.access_token}` },
    cache: "no-store",
  }).catch(() => null);
  const profile = info?.ok ? ((await info.json().catch(() => ({}))) as { sub?: string }) : {};
  if (!profile.sub) return "LinkedIn didn't return your profile. Please try again.";

  const fields = {
    access_token: token.access_token,
    expires_at: token.expires_in ? Math.floor(Date.now() / 1000) + token.expires_in : null,
    id_token: token.id_token ?? null,
    scope: token.scope ?? "openid profile email",
    token_type: "bearer",
  };
  const existing = await prisma.account.findUnique({
    where: { provider_providerAccountId: { provider: "linkedin", providerAccountId: profile.sub } },
    select: { userId: true },
  });
  if (existing && existing.userId !== userId) {
    return "That LinkedIn account is connected to a different LahLah Card account.";
  }
  await prisma.account.upsert({
    where: { provider_providerAccountId: { provider: "linkedin", providerAccountId: profile.sub } },
    create: { userId, type: "oidc", provider: "linkedin", providerAccountId: profile.sub, ...fields },
    update: fields,
  });

  const result = await importLinkedInPhotoToCard(userId, cardId);
  return result.ok ? null : result.error;
}

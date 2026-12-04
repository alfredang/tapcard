import { NextResponse } from "next/server";
import { APP_RETURN_URL, finishLinkedInConnect, verifyState } from "@/lib/linkedin-connect";

// LinkedIn's redirect after the person approves (or cancels) in the app's
// sign-in sheet. Always ends by handing back to the app:
// tapcard://linkedin?status=ok | status=cancelled | status=error&message=…

function backToApp(status: string, message?: string) {
  const url = new URL(APP_RETURN_URL);
  url.searchParams.set("status", status);
  if (message) url.searchParams.set("message", message);
  return NextResponse.redirect(url.toString(), 302);
}

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const state = verifyState(params.get("state") ?? "");
  if (!state) return backToApp("error", "The LinkedIn sign-in expired. Please try again.");
  const error = params.get("error");
  if (error) {
    return error === "user_cancelled_login" || error === "user_cancelled_authorize"
      ? backToApp("cancelled")
      : backToApp("error", params.get("error_description") ?? "LinkedIn sign-in failed.");
  }
  const code = params.get("code");
  if (!code) return backToApp("error", "LinkedIn sign-in failed.");
  const failure = await finishLinkedInConnect(code, state.userId, state.cardId);
  return failure ? backToApp("error", failure) : backToApp("ok");
}

import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getAppUrl } from "@/lib/config";
import { DESK_REDIRECT_PATH } from "@/lib/desk";
import { buildMicrosoftAuthUrl, getMicrosoftCredentials } from "@/lib/provider-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATE_COOKIE = "desk_ms_state";

/** Start Microsoft 365 sign-in for the Desk app. No other account is needed. */
export async function GET(req: NextRequest) {
  const origin = getAppUrl(req);
  if (!getMicrosoftCredentials().configured) {
    return NextResponse.redirect(new URL("/desk?error=not_configured", origin));
  }
  const state = crypto.randomUUID();
  const jar = await cookies();
  jar.set(STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });
  return NextResponse.redirect(buildMicrosoftAuthUrl(origin, state, `${origin}${DESK_REDIRECT_PATH}`));
}

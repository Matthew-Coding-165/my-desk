import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getAppUrl } from "@/lib/config";
import { DESK_REDIRECT_PATH } from "@/lib/desk";
import { exchangeMicrosoftCode, fetchMicrosoftMe } from "@/lib/provider-auth";
import { updateStore } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STATE_COOKIE = "desk_ms_state";

export async function GET(req: NextRequest) {
  const origin = getAppUrl(req);
  const jar = await cookies();
  const expected = jar.get(STATE_COOKIE)?.value;
  const state = req.nextUrl.searchParams.get("state") ?? "";
  const code = req.nextUrl.searchParams.get("code");
  const error = req.nextUrl.searchParams.get("error");
  const clear = () =>
    jar.set(STATE_COOKIE, "", { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 0 });

  if (error || !code || !state || !expected || state !== expected) {
    clear();
    return NextResponse.redirect(new URL(`/desk?error=${error === "access_denied" ? "denied" : "failed"}`, origin));
  }
  try {
    const tokens = await exchangeMicrosoftCode(code, origin, `${origin}${DESK_REDIRECT_PATH}`);
    const profile = await fetchMicrosoftMe(tokens.access_token);
    const email = profile.mail || profile.userPrincipalName || undefined;
    updateStore((store) => {
      store.settings = store.settings ?? {};
      store.settings.deskMicrosoft = {
        email,
        name: profile.displayName || email,
        tokens: {
          accessToken: tokens.access_token,
          refreshToken: tokens.refresh_token,
          expiresAt: Date.now() + (tokens.expires_in ?? 3600) * 1000,
          scope: tokens.scope,
        },
        connectedAt: new Date().toISOString(),
      };
    });
    clear();
    return NextResponse.redirect(new URL("/desk?connected=1", origin));
  } catch (err) {
    console.error("[desk] Microsoft callback failed", err);
    clear();
    return NextResponse.redirect(new URL("/desk?error=failed", origin));
  }
}

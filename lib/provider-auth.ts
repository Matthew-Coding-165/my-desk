import { readStore } from "./store";

/** Microsoft Entra ID (Microsoft 365) OAuth + Graph helpers. Server-only. */

export class ProviderAuthError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = "ProviderAuthError";
    this.code = code;
  }
}

export interface MicrosoftCredentials {
  configured: boolean;
  source: "stored" | "env" | "none";
  clientId: string;
  clientSecret: string;
  tenantId: string;
}

/** Read-only delegated Graph scopes (plus offline_access so sign-in lasts). */
export const MICROSOFT_SCOPES = [
  "openid",
  "profile",
  "email",
  "offline_access",
  "User.Read",
  "Mail.Read",
  "Calendars.Read",
  "Files.Read.All",
  "Tasks.Read",
];

export function getMicrosoftCredentials(): MicrosoftCredentials {
  try {
    const stored = readStore().settings?.microsoft;
    if (stored?.clientId && stored?.clientSecret) {
      return {
        configured: true,
        source: "stored",
        clientId: stored.clientId,
        clientSecret: stored.clientSecret,
        tenantId: stored.tenantId?.trim() || "common",
      };
    }
  } catch {
    // fall back to env
  }
  const clientId = process.env.MICROSOFT_CLIENT_ID?.trim() ?? "";
  const clientSecret = process.env.MICROSOFT_CLIENT_SECRET?.trim() ?? "";
  const tenantId = process.env.MICROSOFT_TENANT_ID?.trim() || "common";
  if (clientId && clientSecret) {
    return { configured: true, source: "env", clientId, clientSecret, tenantId };
  }
  return { configured: false, source: "none", clientId: "", clientSecret: "", tenantId };
}

function cleanOrigin(origin: string): string {
  return origin.replace(/\/+$/, "");
}

export function microsoftRedirectUri(origin: string): string {
  return `${cleanOrigin(origin)}/api/desk/callback`;
}

function microsoftBase(tenantId: string): string {
  const override = process.env.MICROSOFT_BASE_URL?.trim().replace(/\/+$/, "");
  if (override) return `${override}/${encodeURIComponent(tenantId || "common")}`;
  return `https://login.microsoftonline.com/${encodeURIComponent(tenantId || "common")}`;
}

export function buildMicrosoftAuthUrl(origin: string, state: string, redirectUri?: string): string {
  const creds = getMicrosoftCredentials();
  const url = new URL(`${microsoftBase(creds.tenantId)}/oauth2/v2.0/authorize`);
  url.searchParams.set("client_id", creds.clientId);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("redirect_uri", redirectUri ?? microsoftRedirectUri(origin));
  url.searchParams.set("response_mode", "query");
  url.searchParams.set("scope", MICROSOFT_SCOPES.join(" "));
  url.searchParams.set("state", state);
  url.searchParams.set("prompt", "select_account");
  return url.toString();
}

interface MicrosoftTokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in?: number;
  scope?: string;
}

async function tokenRequest(body: URLSearchParams): Promise<MicrosoftTokenResponse> {
  const creds = getMicrosoftCredentials();
  body.set("client_id", creds.clientId);
  body.set("client_secret", creds.clientSecret);
  body.set("scope", MICROSOFT_SCOPES.join(" "));
  const res = await fetch(`${microsoftBase(creds.tenantId)}/oauth2/v2.0/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    let codeName = `http_${res.status}`;
    try {
      const parsed = JSON.parse(text) as { error?: string };
      if (parsed.error) codeName = parsed.error;
    } catch {
      // keep status fallback
    }
    throw new ProviderAuthError(codeName, `Microsoft token request failed (${res.status}): ${text.slice(0, 240)}`);
  }
  return (await res.json()) as MicrosoftTokenResponse;
}

export async function exchangeMicrosoftCode(code: string, origin: string, redirectUri?: string): Promise<MicrosoftTokenResponse> {
  return tokenRequest(
    new URLSearchParams({
      code,
      redirect_uri: redirectUri ?? microsoftRedirectUri(origin),
      grant_type: "authorization_code",
    }),
  );
}

export async function refreshMicrosoftToken(refreshToken: string): Promise<MicrosoftTokenResponse> {
  return tokenRequest(
    new URLSearchParams({
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  );
}

export interface MicrosoftProfile {
  displayName?: string;
  mail?: string;
  userPrincipalName?: string;
}

export async function fetchMicrosoftMe(accessToken: string): Promise<MicrosoftProfile> {
  const graphBase = (process.env.MICROSOFT_GRAPH_BASE_URL?.trim() || "https://graph.microsoft.com/v1.0").replace(/\/+$/, "");
  const res = await fetch(`${graphBase}/me?$select=displayName,mail,userPrincipalName`, {
    headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new ProviderAuthError(`graph_${res.status}`, `Microsoft Graph /me failed (${res.status})`);
  return (await res.json()) as MicrosoftProfile;
}

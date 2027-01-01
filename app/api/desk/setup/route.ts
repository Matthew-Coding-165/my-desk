import { NextResponse } from "next/server";
import { badRequest, readJson } from "@/lib/http";
import { getMicrosoftCredentials } from "@/lib/provider-auth";
import { updateStore } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * One-time setup by a family member: save the Microsoft Entra app credentials.
 * Only works while Microsoft is not configured yet (env vars always win).
 * Keep this Desk deployment private — see SETUP.md.
 */
export async function POST(req: Request) {
  if (getMicrosoftCredentials().configured) {
    return NextResponse.json({ error: "Microsoft 365 is already set up. To change it, ask whoever looks after this app." }, { status: 409 });
  }
  const body = await readJson<{ clientId?: unknown; clientSecret?: unknown; tenantId?: unknown }>(req);
  if (!body) return badRequest("Invalid JSON body");
  const clientId = typeof body.clientId === "string" ? body.clientId.trim() : "";
  const clientSecret = typeof body.clientSecret === "string" ? body.clientSecret.trim() : "";
  const tenantRaw = typeof body.tenantId === "string" ? body.tenantId.trim() : "";
  const tenantId = tenantRaw || "common";
  if (clientId.length < 8) return badRequest("Paste the Application (client) ID from Microsoft Entra.");
  if (clientSecret.length < 6) return badRequest("Paste the client secret Value from Microsoft Entra.");
  if (!/^[A-Za-z0-9.-]+$/.test(tenantId)) return badRequest("Tenant ID should be a directory ID, your QuadReal domain, common, organizations or consumers.");
  updateStore((store) => {
    store.settings = store.settings ?? {};
    store.settings.microsoft = { clientId, clientSecret, tenantId, updatedAt: new Date().toISOString() };
  });
  return NextResponse.json({ ok: true });
}

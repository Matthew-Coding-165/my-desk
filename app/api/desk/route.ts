import { NextResponse } from "next/server";
import { fetchDeskData } from "@/lib/desk";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Desk home data. Returns a "not connected" shape (not an error) so the page can show one big Connect button. */
export async function GET() {
  try {
    return NextResponse.json(await fetchDeskData());
  } catch (err) {
    console.error("[desk] data load failed", err);
    return NextResponse.json({ connected: false, configured: false, mail: [], unreadCount: 0, todayEvents: [], upcomingEvents: [], files: [], tasks: [], errors: {}, syncedAt: new Date().toISOString() }, { status: 200 });
  }
}

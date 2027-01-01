import { NextResponse } from "next/server";
import { updateStore } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  updateStore((store) => {
    if (store.settings?.deskMicrosoft) delete store.settings.deskMicrosoft;
  });
  return NextResponse.json({ ok: true });
}

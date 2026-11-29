import { NextResponse } from "next/server";
import { safe } from "@/lib/http";
import { listPendingResets } from "@/lib/store";

export const GET = safe(async (request) => {
  const passcode = process.env.ADMIN_PASSCODE;
  if (!passcode || request.headers.get("x-admin-passcode") !== passcode) {
    return NextResponse.json({ error: "Wrong passcode." }, { status: 401 });
  }

  return NextResponse.json({ ok: true, requests: await listPendingResets() });
});

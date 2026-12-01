import { NextResponse } from "next/server";
import { safe } from "@/lib/http";
import { authSession } from "@/lib/vendorAuth";
import { setSessionRole } from "@/lib/store";

export const PATCH = safe(async (request) => {
  const session = await authSession(request);
  if (!session) {
    return NextResponse.json({ error: "Sign in again." }, { status: 401 });
  }
  const body = await request.json().catch(() => null);
  if (body?.role !== "staff") {
    return NextResponse.json({ error: "Invalid role." }, { status: 400 });
  }
  const token = request.headers.get("x-vendor-token");
  await setSessionRole(token, "staff");
  return NextResponse.json({ ok: true, role: "staff" });
});

import { NextResponse } from "next/server";
import { safe } from "@/lib/http";
import { authSession, checkPin, lockMessage } from "@/lib/vendorAuth";
import { clearFailures, registerFailure, setSessionRole } from "@/lib/store";
import { validPin4 } from "@/lib/credentials";

export const POST = safe(async (request) => {
  const session = await authSession(request);
  if (!session) {
    return NextResponse.json({ error: "Sign in again." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const code = String(body?.code || "").trim();
  const { vendor } = session;
  if (vendor.managerLockedUntil && vendor.managerLockedUntil > Date.now()) {
    return NextResponse.json({ error: lockMessage(vendor.managerLockedUntil) }, { status: 429 });
  }
  if (!vendor.hasManager) {
    return NextResponse.json({ error: "Manager access is not set up yet.", needsSetup: true }, { status: 409 });
  }
  if (!validPin4(code)) {
    return NextResponse.json({ error: "Enter your 4-digit manager PIN." }, { status: 400 });
  }
  if (!checkPin(code, vendor.managerSalt, vendor.managerHash)) {
    await registerFailure(vendor.slug, "manager");
    return NextResponse.json({ error: "Wrong manager PIN." }, { status: 403 });
  }

  await clearFailures(vendor.slug, "manager");
  const token = request.headers.get("x-vendor-token");
  await setSessionRole(token, "manager");
  return NextResponse.json({
    ok: true,
    role: "manager",
    mustSetup: vendor.pinMustChange,
  });
});

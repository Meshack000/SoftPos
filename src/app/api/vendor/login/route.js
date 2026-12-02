import { NextResponse } from "next/server";
import { clearFailures, createSession, getVendorByLogin, registerFailure } from "@/lib/store";
import { checkPin, lockMessage } from "@/lib/vendorAuth";
import { safe } from "@/lib/http";

export const POST = safe(async (request) => {
  const body = await request.json().catch(() => null);
  const identifier = String(body?.identifier ?? body?.username ?? "").trim().toLowerCase();
  const password = String(body?.password || "");

  const vendor = await getVendorByLogin(identifier);
  if (vendor?.pinLockedUntil && vendor.pinLockedUntil > Date.now()) {
    return NextResponse.json({ error: lockMessage(vendor.pinLockedUntil) }, { status: 429 });
  }
  if (!vendor || !checkPin(password, vendor.pinSalt, vendor.pinHash)) {
    if (vendor) await registerFailure(vendor.slug, "pin");
    return NextResponse.json({ error: "Wrong login details or password." }, { status: 401 });
  }
  await clearFailures(vendor.slug, "pin");
  const token = await createSession(vendor.slug);
  return NextResponse.json({
    ok: true,
    slug: vendor.slug,
    name: vendor.name,
    username: vendor.username,
    plan: vendor.plan,
    token,
    role: "staff",
    mustSetup: !vendor.hasManager,
  });
});

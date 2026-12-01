import { NextResponse } from "next/server";
import { clearFailures, createSession, getVendor, registerFailure } from "@/lib/store";
import { validSlug, checkPin, lockMessage } from "@/lib/vendorAuth";
import { safe } from "@/lib/http";

export const POST = safe(async (request) => {
  const body = await request.json().catch(() => null);
  const slug = String(body?.slug || "").trim().toLowerCase();
  const pin = String(body?.pin || "").trim();

  const vendor = validSlug(slug) ? await getVendor(slug) : null;
  if (vendor?.pinLockedUntil && vendor.pinLockedUntil > Date.now()) {
    return NextResponse.json({ error: lockMessage(vendor.pinLockedUntil) }, { status: 429 });
  }
  if (!vendor || !checkPin(pin, vendor.pinSalt, vendor.pinHash)) {
    if (vendor) await registerFailure(vendor.slug, "pin");
    return NextResponse.json({ error: "Wrong vendor code or PIN." }, { status: 401 });
  }
  await clearFailures(vendor.slug, "pin");
  const token = await createSession(vendor.slug);
  return NextResponse.json({
    ok: true,
    slug: vendor.slug,
    name: vendor.name,
    plan: vendor.plan,
    token,
    role: "staff",
  });
});

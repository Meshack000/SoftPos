import { NextResponse } from "next/server";
import { safe } from "@/lib/http";
import { authVendor, checkPin } from "@/lib/vendorAuth";
import { maskContact, normalizeContact } from "@/lib/contact";
import { setRecovery } from "@/lib/store";

function toRecovery(vendor) {
  if (!vendor.recoveryType || !vendor.recoveryContact) return null;
  return {
    type: vendor.recoveryType,
    masked: maskContact(vendor.recoveryType, vendor.recoveryContact),
  };
}

export const GET = safe(async (request) => {
  const vendor = await authVendor(request);
  if (!vendor) {
    return NextResponse.json({ error: "Sign in again." }, { status: 401 });
  }
  return NextResponse.json({ ok: true, recovery: toRecovery(vendor) });
});

export const PATCH = safe(async (request) => {
  const vendor = await authVendor(request);
  if (!vendor) {
    return NextResponse.json({ error: "Sign in again." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if (!checkPin(body?.pin, vendor.pinSalt, vendor.pinHash)) {
    return NextResponse.json({ error: "Wrong PIN." }, { status: 403 });
  }

  const recovery = normalizeContact(body?.contact);
  if (!recovery) {
    return NextResponse.json(
      { error: "Enter a valid email or Ghana phone number." },
      { status: 400 }
    );
  }

  const updatedVendor = await setRecovery(vendor.slug, {
    type: recovery.type,
    contact: recovery.value,
  });
  return NextResponse.json({ ok: true, recovery: toRecovery(updatedVendor) });
});

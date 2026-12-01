import { NextResponse } from "next/server";
import { safe } from "@/lib/http";
import { authManager, authSession, deny, checkPin } from "@/lib/vendorAuth";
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
  const manager = await authManager(request);
  if (!manager) {
    const session = await authSession(request);
    return deny(session);
  }
  const vendor = manager.vendor;
  return NextResponse.json({ ok: true, recovery: toRecovery(vendor) });
});

export const PATCH = safe(async (request) => {
  const manager = await authManager(request);
  if (!manager) {
    const session = await authSession(request);
    return deny(session);
  }
  const vendor = manager.vendor;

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

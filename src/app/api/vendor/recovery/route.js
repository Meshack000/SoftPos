import { NextResponse } from "next/server";
import { safe } from "@/lib/http";
import { authManager, authSession, deny, checkPin, lockMessage } from "@/lib/vendorAuth";
import { registerFailure, clearFailures } from "@/lib/store";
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
  if (vendor.managerLockedUntil && vendor.managerLockedUntil > Date.now()) {
    return NextResponse.json({ error: lockMessage(vendor.managerLockedUntil) }, { status: 429 });
  }
  if (!checkPin(body?.pin, vendor.managerSalt, vendor.managerHash)) {
    await registerFailure(vendor.slug, "manager");
    return NextResponse.json({ error: "Wrong manager PIN." }, { status: 403 });
  }
  await clearFailures(vendor.slug, "manager");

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

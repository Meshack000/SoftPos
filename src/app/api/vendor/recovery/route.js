import { NextResponse } from "next/server";
import { safe } from "@/lib/http";
import { authManager, authSession, deny, checkPin, lockMessage } from "@/lib/vendorAuth";
import { registerFailure, clearFailures } from "@/lib/store";
import {
  maskRecovery,
  normalizeEmail,
  parseRecovery,
  serializeRecovery,
} from "@/lib/contact";
import { normalizePhone } from "@/lib/phone";
import { setRecovery } from "@/lib/store";

function toRecovery(vendor) {
  const parsed = parseRecovery(vendor.recoveryType, vendor.recoveryContact);
  if (!parsed.email && !parsed.phone) return null;
  const masked = maskRecovery(parsed);
  return {
    email: parsed.email,
    phone: parsed.phone,
    maskedEmail: masked.email,
    maskedPhone: masked.phone,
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

  const emailInput = String(body?.email ?? "").trim();
  const phoneInput = String(body?.phone ?? "").trim();
  const email = emailInput ? normalizeEmail(emailInput) : "";
  const phone = phoneInput ? normalizePhone(phoneInput) : "";

  if (emailInput && !email) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }
  if (phoneInput && !phone) {
    return NextResponse.json(
      { error: "Enter a valid Ghana phone number, like 0241234567." },
      { status: 400 }
    );
  }
  if (!email && !phone) {
    return NextResponse.json(
      { error: "Add a recovery email or phone number." },
      { status: 400 }
    );
  }

  const updatedVendor = await setRecovery(vendor.slug, serializeRecovery({ email, phone }));
  return NextResponse.json({ ok: true, recovery: toRecovery(updatedVendor) });
});

import { NextResponse } from "next/server";
import { safe } from "@/lib/http";
import { authManager, authSession, deny, checkPin, hashPin, lockMessage } from "@/lib/vendorAuth";
import { deleteOtherSessions, deletePasskeysForVendor, updateVendorPassword, registerFailure, clearFailures } from "@/lib/store";
import { validatePassword } from "@/lib/credentials";

export const PATCH = safe(async (request) => {
  const manager = await authManager(request);
  if (!manager) {
    const session = await authSession(request);
    return deny(session);
  }
  const vendor = manager.vendor;

  const body = await request.json().catch(() => null);
  const managerPin = String(body?.managerPin || "");
  const newPassword = String(body?.newPassword || "");
  const confirmPassword = String(body?.confirmPassword || "");

  if (vendor.managerLockedUntil && vendor.managerLockedUntil > Date.now()) {
    return NextResponse.json({ error: lockMessage(vendor.managerLockedUntil) }, { status: 429 });
  }
  if (!checkPin(managerPin, vendor.managerSalt, vendor.managerHash)) {
    await registerFailure(vendor.slug, "manager");
    return NextResponse.json({ error: "Wrong manager PIN." }, { status: 403 });
  }
  await clearFailures(vendor.slug, "manager");
  const passwordError = validatePassword(newPassword, vendor.username);
  if (passwordError) return NextResponse.json({ error: passwordError }, { status: 400 });
  if (newPassword !== confirmPassword) {
    return NextResponse.json({ error: "The new passwords do not match." }, { status: 400 });
  }
  if (checkPin(newPassword, vendor.pinSalt, vendor.pinHash)) {
    return NextResponse.json({ error: "Choose a new password, different from the current password." }, { status: 400 });
  }

  const { salt, hash } = hashPin(newPassword);
  await updateVendorPassword(vendor.slug, { salt, hash });
  await deletePasskeysForVendor(vendor.slug);
  await deleteOtherSessions(vendor.slug, request.headers.get("x-vendor-token"));
  return NextResponse.json({ ok: true });
});

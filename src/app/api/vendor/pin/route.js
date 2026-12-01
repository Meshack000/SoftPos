import { NextResponse } from "next/server";
import { safe } from "@/lib/http";
import { authManager, authSession, deny, checkPin, hashPin, isEasyCode } from "@/lib/vendorAuth";
import { deleteOtherSessions, updateVendorPin } from "@/lib/store";

export const PATCH = safe(async (request) => {
  const manager = await authManager(request);
  if (!manager) {
    const session = await authSession(request);
    return deny(session);
  }
  const vendor = manager.vendor;

  const body = await request.json().catch(() => null);
  const currentPin = String(body?.currentPin || "");
  const newPin = String(body?.newPin || "");
  const confirmPin = String(body?.confirmPin || "");

  if (!checkPin(currentPin, vendor.pinSalt, vendor.pinHash)) {
    return NextResponse.json({ error: "Wrong current PIN." }, { status: 403 });
  }
  if (!/^\d{6}$/.test(newPin)) {
    return NextResponse.json(
      { error: "PIN must be exactly 6 digits." },
      { status: 400 }
    );
  }
  if (newPin !== confirmPin) {
    return NextResponse.json(
      { error: "The new PINs do not match." },
      { status: 400 }
    );
  }
  if (newPin === currentPin) {
    return NextResponse.json(
      { error: "Choose a different PIN." },
      { status: 400 }
    );
  }
  if (isEasyCode(newPin)) {
    return NextResponse.json(
      { error: "That PIN is too easy to guess." },
      { status: 400 }
    );
  }

  const { salt, hash } = hashPin(newPin);
  await updateVendorPin(vendor.slug, { pinSalt: salt, pinHash: hash, mustChange: false });
  await deleteOtherSessions(vendor.slug, request.headers.get("x-vendor-token"));
  return NextResponse.json({ ok: true });
});

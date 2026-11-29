import { NextResponse } from "next/server";
import { safe } from "@/lib/http";
import { authVendor, checkPin, hashPin } from "@/lib/vendorAuth";
import { updateVendorPin } from "@/lib/store";

export const PATCH = safe(async (request) => {
  const vendor = await authVendor(request);
  if (!vendor) {
    return NextResponse.json({ error: "Sign in again." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const currentPin = String(body?.currentPin || "");
  const newPin = String(body?.newPin || "");
  const confirmPin = String(body?.confirmPin || "");

  if (!checkPin(currentPin, vendor.pinSalt, vendor.pinHash)) {
    return NextResponse.json({ error: "Wrong current PIN." }, { status: 403 });
  }
  if (!/^\d{4,}$/.test(newPin)) {
    return NextResponse.json(
      { error: "PIN must be at least 4 digits." },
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
  if (/^(\d)\1+$/.test(newPin) || newPin === "123456" || newPin === "654321") {
    return NextResponse.json(
      { error: "That PIN is too easy to guess." },
      { status: 400 }
    );
  }

  const { salt, hash } = hashPin(newPin);
  await updateVendorPin(vendor.slug, { pinSalt: salt, pinHash: hash });
  return NextResponse.json({ ok: true });
});

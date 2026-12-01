import { NextResponse } from "next/server";
import { safe } from "@/lib/http";
import { authManager, deny, hashPin, isEasyCode } from "@/lib/vendorAuth";
import { deleteOtherSessions, updateManagerCode, updateVendorPin } from "@/lib/store";

export const POST = safe(async (request) => {
  const session = await authManager(request);
  if (!session) {
    return deny(await (async () => {
      const { authSession } = await import("@/lib/vendorAuth");
      return authSession(request);
    })());
  }

  const body = await request.json().catch(() => null);
  const newCode = String(body?.newCode || "");
  const confirmCode = String(body?.confirmCode || "");
  const newPin = String(body?.newPin || "");
  const confirmPin = String(body?.confirmPin || "");
  if (!/^\d{6}$/.test(newCode) || !/^\d{6}$/.test(confirmCode) ||
      !/^\d{6}$/.test(newPin) || !/^\d{6}$/.test(confirmPin)) {
    return NextResponse.json({ error: "All four codes must be exactly 6 digits." }, { status: 400 });
  }
  if (newCode !== confirmCode) {
    return NextResponse.json({ error: "The new manager codes do not match." }, { status: 400 });
  }
  if (newPin !== confirmPin) {
    return NextResponse.json({ error: "The new shop PINs do not match." }, { status: 400 });
  }
  if (isEasyCode(newCode) || isEasyCode(newPin)) {
    return NextResponse.json({ error: "The manager code or shop PIN is too easy to guess." }, { status: 400 });
  }
  if (newCode === newPin) {
    return NextResponse.json({ error: "The manager code must differ from the shop PIN." }, { status: 400 });
  }

  const codeAuth = hashPin(newCode);
  const pinAuth = hashPin(newPin);
  await updateManagerCode(session.vendor.slug, {
    salt: codeAuth.salt,
    hash: codeAuth.hash,
    mustChange: false,
  });
  await updateVendorPin(session.vendor.slug, {
    pinSalt: pinAuth.salt,
    pinHash: pinAuth.hash,
    mustChange: false,
  });
  const token = request.headers.get("x-vendor-token");
  await deleteOtherSessions(session.vendor.slug, token);
  return NextResponse.json({ ok: true });
});

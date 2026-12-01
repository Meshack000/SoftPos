import { NextResponse } from "next/server";
import { safe } from "@/lib/http";
import { authManager, deny, authSession, checkPin, hashPin, lockMessage } from "@/lib/vendorAuth";
import { deleteOtherSessions, updateManagerCode, registerFailure, clearFailures } from "@/lib/store";
import { validPin4, isEasyPin } from "@/lib/credentials";

export const PATCH = safe(async (request) => {
  const manager = await authManager(request);
  if (!manager) {
    const session = await authSession(request);
    return deny(session);
  }
  const body = await request.json().catch(() => null);
  const currentPin = String(body?.currentPin || "");
  const newPin = String(body?.newPin || "");
  const confirmPin = String(body?.confirmPin || "");
  if (manager.vendor.managerLockedUntil && manager.vendor.managerLockedUntil > Date.now()) {
    return NextResponse.json({ error: lockMessage(manager.vendor.managerLockedUntil) }, { status: 429 });
  }
  if (!checkPin(currentPin, manager.vendor.managerSalt, manager.vendor.managerHash)) {
    await registerFailure(manager.vendor.slug, "manager");
    return NextResponse.json({ error: "Wrong manager PIN." }, { status: 403 });
  }
  await clearFailures(manager.vendor.slug, "manager");
  if (!validPin4(newPin)) {
    return NextResponse.json({ error: "Manager PIN must be exactly 4 digits." }, { status: 400 });
  }
  if (newPin !== confirmPin) {
    return NextResponse.json({ error: "The new PINs do not match." }, { status: 400 });
  }
  if (newPin === currentPin) {
    return NextResponse.json({ error: "Choose a different manager PIN." }, { status: 400 });
  }
  if (isEasyPin(newPin)) {
    return NextResponse.json({ error: "That PIN is too easy to guess." }, { status: 400 });
  }
  const auth = hashPin(newPin);
  await updateManagerCode(manager.vendor.slug, { salt: auth.salt, hash: auth.hash });
  const token = request.headers.get("x-vendor-token");
  await deleteOtherSessions(manager.vendor.slug, token);
  return NextResponse.json({ ok: true });
});

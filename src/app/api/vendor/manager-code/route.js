import { NextResponse } from "next/server";
import { safe } from "@/lib/http";
import { authManager, deny, authSession, checkPin, hashPin, isEasyCode } from "@/lib/vendorAuth";
import { deleteOtherSessions, updateManagerCode } from "@/lib/store";

export const PATCH = safe(async (request) => {
  const manager = await authManager(request);
  if (!manager) {
    const session = await authSession(request);
    return deny(session);
  }
  const body = await request.json().catch(() => null);
  const currentCode = String(body?.currentCode || "");
  const newCode = String(body?.newCode || "");
  const confirmCode = String(body?.confirmCode || "");
  if (!checkPin(currentCode, manager.vendor.managerSalt, manager.vendor.managerHash)) {
    return NextResponse.json({ error: "Wrong current manager code." }, { status: 403 });
  }
  if (!/^\d{6}$/.test(newCode)) {
    return NextResponse.json({ error: "Manager code must be exactly 6 digits." }, { status: 400 });
  }
  if (newCode !== confirmCode) {
    return NextResponse.json({ error: "The new codes do not match." }, { status: 400 });
  }
  if (newCode === currentCode) {
    return NextResponse.json({ error: "Choose a different manager code." }, { status: 400 });
  }
  if (isEasyCode(newCode)) {
    return NextResponse.json({ error: "That code is too easy to guess." }, { status: 400 });
  }
  const auth = hashPin(newCode);
  await updateManagerCode(manager.vendor.slug, { salt: auth.salt, hash: auth.hash });
  const token = request.headers.get("x-vendor-token");
  await deleteOtherSessions(manager.vendor.slug, token);
  return NextResponse.json({ ok: true });
});

import { NextResponse } from "next/server";
import { safe } from "@/lib/http";
import { authSession } from "@/lib/vendorAuth";
import { checkPin, hashPin } from "@/lib/vendorAuth";
import { setManagerAccess, deleteOtherSessions, deletePasskeysForVendor, setSessionRole, getVendorByUsername } from "@/lib/store";
import { normalizeUsername, validateUsername, validatePassword, validPin4, isEasyPin } from "@/lib/credentials";

export const POST = safe(async (request) => {
  const session = await authSession(request);
  if (!session) return NextResponse.json({ error: "Sign in again." }, { status: 401 });
  const { vendor } = session;
  if (vendor.hasManager) {
    return NextResponse.json({ error: "Manager access is already set up." }, { status: 409 });
  }
  const body = await request.json().catch(() => null);
  const managerPin = String(body?.managerPin || "");
  const confirmPin = String(body?.confirmPin || "");
  const password = String(body?.password || "");
  const confirmPassword = String(body?.confirmPassword || "");
  let username = vendor.username;

  if (!validPin4(managerPin) || isEasyPin(managerPin)) {
    return NextResponse.json({ error: "Manager PIN must be 4 digits and not easy to guess." }, { status: 400 });
  }
  if (managerPin !== confirmPin) {
    return NextResponse.json({ error: "The manager PINs do not match." }, { status: 400 });
  }
  if (!username) {
    username = normalizeUsername(body?.username);
    const usernameError = validateUsername(username);
    if (usernameError) return NextResponse.json({ error: usernameError }, { status: 400 });
    if (await getVendorByUsername(username)) {
      return NextResponse.json({ error: "That username is taken." }, { status: 409 });
    }
  }
  const passwordError = validatePassword(password, username);
  if (passwordError) return NextResponse.json({ error: passwordError }, { status: 400 });
  if (password !== confirmPassword) {
    return NextResponse.json({ error: "The new passwords do not match." }, { status: 400 });
  }
  if (checkPin(password, vendor.pinSalt, vendor.pinHash)) {
    return NextResponse.json({ error: "Choose a new password, different from the temporary one." }, { status: 400 });
  }

  const managerAuth = hashPin(managerPin);
  const passwordAuth = hashPin(password);
  await setManagerAccess(vendor.slug, {
    managerSalt: managerAuth.salt,
    managerHash: managerAuth.hash,
    passwordSalt: passwordAuth.salt,
    passwordHash: passwordAuth.hash,
    username,
  });
  await deletePasskeysForVendor(vendor.slug);
  const token = request.headers.get("x-vendor-token");
  await setSessionRole(token, "manager");
  await deleteOtherSessions(vendor.slug, token);
  return NextResponse.json({ ok: true, role: "manager" });
});

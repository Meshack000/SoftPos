import { NextResponse } from "next/server";
import { saveVendor, getVendorByUsername } from "@/lib/store";
import { makeSlug, hashPin } from "@/lib/vendorAuth";
import { normalizeUsername, validateUsername, validatePassword } from "@/lib/credentials";
import { NETWORKS, normalizePhone } from "@/lib/phone";
import { normalizeEmail, serializeRecovery } from "@/lib/contact";
import { createSubaccount } from "@/lib/paystack";
import { safe } from "@/lib/http";

// Creates a vendor and their Paystack payout account. Staff only.
export const POST = safe(async (request) => {
  const expected = process.env.ADMIN_PASSCODE;
  if (!expected) {
    return NextResponse.json(
      { error: "ADMIN_PASSCODE is missing. Add it to .env.local and restart the server." },
      { status: 500 }
    );
  }
  if (request.headers.get("x-admin-passcode") !== expected) {
    return NextResponse.json({ error: "Wrong passcode." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const name = String(body?.name || "").trim();
  const username = normalizeUsername(body?.username);
  const password = String(body?.password || "");
  const phone = normalizePhone(body?.phone);
  const confirmPhone = normalizePhone(body?.confirmPhone);
  const recoveryEmailInput = String(body?.recoveryEmail || "").trim();
  const recoveryPhoneInput = String(body?.recoveryPhone ?? body?.contact ?? "").trim();
  const recoveryEmail = recoveryEmailInput ? normalizeEmail(recoveryEmailInput) : "";
  const recoveryPhone = recoveryPhoneInput ? normalizePhone(recoveryPhoneInput) : null;
  const network = String(body?.network || "");

  if (!name || name.length < 2 || name.length > 40) {
    return NextResponse.json(
      { error: "Shop name must be 2 to 40 characters." },
      { status: 400 }
    );
  }
  const usernameError = validateUsername(username);
  if (usernameError) return NextResponse.json({ error: usernameError }, { status: 400 });
  if (await getVendorByUsername(username)) {
    return NextResponse.json({ error: "That username is taken." }, { status: 409 });
  }
  const passwordError = validatePassword(password, username);
  if (passwordError) return NextResponse.json({ error: passwordError }, { status: 400 });
  if (!phone) {
    return NextResponse.json(
      { error: "Enter a valid Ghana MoMo number for the vendor, like 0241234567." },
      { status: 400 }
    );
  }
  if (phone !== confirmPhone) {
    return NextResponse.json(
      { error: "The two MoMo numbers don't match. Check them carefully." },
      { status: 400 }
    );
  }
  if (recoveryEmailInput && !recoveryEmail) {
    return NextResponse.json(
      { error: "Enter a valid recovery email address." },
      { status: 400 }
    );
  }
  if (recoveryPhoneInput && !recoveryPhone) {
    return NextResponse.json(
      { error: "Enter a valid recovery phone number, like 0241234567." },
      { status: 400 }
    );
  }
  if (!NETWORKS[network]) {
    return NextResponse.json({ error: "Choose the vendor's MoMo network." }, { status: 400 });
  }

  // Early testing: if there is no real Paystack key yet, skip the payout account.
  const key = process.env.PAYSTACK_SECRET_KEY || "";
  const hasPaystack = key.startsWith("sk_");
  let sub = { ok: true, code: "pending", accountName: "" };
  if (hasPaystack) {
    sub = await createSubaccount({ businessName: name, phone, network });
    if (!sub.ok || !sub.code) {
      return NextResponse.json(
        { error: sub.message || "Paystack could not set up this vendor's payout account." },
        { status: 502 }
      );
    }
  }

  const slug = makeSlug(name);
  const passwordAuth = hashPin(password);
  const recovery = serializeRecovery({ email: recoveryEmail, phone: recoveryPhone });

  try {
    await saveVendor({
      slug,
      name,
      username,
      pinSalt: passwordAuth.salt,
      pinHash: passwordAuth.hash,
      payoutPhone: phone,
      payoutNetwork: network,
      recoveryType: recovery.type,
      recoveryContact: recovery.contact,
      subaccountCode: sub.code,
    });
  } catch (error) {
    if (error.message === "USERNAME_TAKEN") {
      return NextResponse.json({ error: "That username is taken." }, { status: 409 });
    }
    throw error;
  }

  return NextResponse.json({
    ok: true,
    slug,
    name,
    username,
    payoutName: sub.accountName,
  });
});

import { NextResponse } from "next/server";
import { saveVendor } from "@/lib/store";
import { makeSlug, makePin, hashPin } from "@/lib/vendorAuth";
import { NETWORKS, normalizePhone } from "@/lib/phone";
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
  const phone = normalizePhone(body?.phone);
  const confirmPhone = normalizePhone(body?.confirmPhone);
  const contactInput = String(body?.contact || "").trim();
  const recoveryContact = contactInput ? normalizePhone(contactInput) : null;
  const network = String(body?.network || "");

  if (!name || name.length > 60) {
    return NextResponse.json(
      { error: "Enter the vendor's business name (up to 60 characters)." },
      { status: 400 }
    );
  }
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
  if (contactInput && !recoveryContact) {
    return NextResponse.json(
      { error: "Enter a valid personal phone number, like 0241234567." },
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
  const pin = makePin();
  const managerCode = makePin();
  const { salt, hash } = hashPin(pin);
  const managerAuth = hashPin(managerCode);

  await saveVendor({
    slug,
    name,
    pinSalt: salt,
    pinHash: hash,
    managerSalt: managerAuth.salt,
    managerHash: managerAuth.hash,
    payoutPhone: phone,
    payoutNetwork: network,
    recoveryType: recoveryContact ? "phone" : null,
    recoveryContact,
    subaccountCode: sub.code,
  });

  // The PIN is returned once, here. We only store a hash of it.
  return NextResponse.json({
    ok: true,
    slug,
    name,
    pin,
    managerCode,
    payoutName: sub.accountName,
  });
});

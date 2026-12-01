import { NextResponse } from "next/server";
import { safe } from "@/lib/http";
import { authSession, authManager, deny, checkPin, lockMessage } from "@/lib/vendorAuth";
import { maskPhone, updateVendorPayout, registerFailure, clearFailures } from "@/lib/store";
import { NETWORKS, normalizePhone } from "@/lib/phone";
import { createSubaccount, updateSubaccount } from "@/lib/paystack";

function toProfile(vendor) {
  return {
    name: vendor.name,
    username: vendor.username,
    slug: vendor.slug,
    logo: vendor.logo,
    plan: vendor.plan,
    mustChangePin: vendor.pinMustChange,
    payoutMasked: maskPhone(vendor.payoutPhone),
    payoutNetwork: vendor.payoutNetwork,
    paystackConnected: vendor.subaccountCode !== "pending",
  };
}

function toMaskedRecovery(vendor) {
  if (!vendor.recoveryContact || !vendor.recoveryType) return null;
  const contact = String(vendor.recoveryContact);
  if (vendor.recoveryType === "phone") return `${contact.slice(0, 3)}****${contact.slice(-3)}`;
  const at = contact.indexOf("@");
  return at > 1 ? `${contact.slice(0, 2)}***${contact.slice(at - 1)}` : "***";
}

export const GET = safe(async (request) => {
  const session = await authSession(request);
  if (!session) return NextResponse.json({ error: "Sign in again." }, { status: 401 });
  const base = {
    role: session.role,
    name: session.vendor.name,
    username: session.vendor.username,
    slug: session.vendor.slug,
    plan: session.vendor.plan,
    logo: session.vendor.logo,
  };
  if (session.role !== "manager") {
    return NextResponse.json({ ok: true, profile: base });
  }
  return NextResponse.json({
    ok: true,
    profile: {
      ...base,
      payoutMasked: maskPhone(session.vendor.payoutPhone),
      payoutNetwork: session.vendor.payoutNetwork,
      paystackConnected: session.vendor.subaccountCode !== "pending",
      recovery: toMaskedRecovery(session.vendor),
    },
  });
});

export const PATCH = safe(async (request) => {
  const manager = await authManager(request);
  if (!manager) {
    const session = await authSession(request);
    return deny(session);
  }
  const vendor = manager.vendor;

  const body = await request.json().catch(() => null);
  const phone = normalizePhone(body?.phone);
  const confirmPhone = normalizePhone(body?.confirmPhone);
  const network = String(body?.network || "");

  if (!phone || !confirmPhone) {
    return NextResponse.json(
      { error: "Enter a valid Ghana MoMo number, like 0241234567." },
      { status: 400 }
    );
  }
  if (phone !== confirmPhone) {
    return NextResponse.json(
      { error: "The two MoMo numbers don't match. Check them carefully." },
      { status: 400 }
    );
  }
  if (!NETWORKS[network]) {
    return NextResponse.json({ error: "Choose a valid MoMo network." }, { status: 400 });
  }
  if (vendor.managerLockedUntil && vendor.managerLockedUntil > Date.now()) {
    return NextResponse.json({ error: lockMessage(vendor.managerLockedUntil) }, { status: 429 });
  }
  if (!checkPin(body?.pin, vendor.managerSalt, vendor.managerHash)) {
    await registerFailure(vendor.slug, "manager");
    return NextResponse.json({ error: "Wrong manager PIN." }, { status: 403 });
  }
  await clearFailures(vendor.slug, "manager");
  if (phone === vendor.payoutPhone && network === vendor.payoutNetwork) {
    return NextResponse.json(
      { error: "That is already your payout number." },
      { status: 400 }
    );
  }

  let subaccountCode = vendor.subaccountCode;
  const hasPaystack = (process.env.PAYSTACK_SECRET_KEY || "").startsWith("sk_");
  if (hasPaystack) {
    const result =
      vendor.subaccountCode === "pending"
        ? await createSubaccount({ businessName: vendor.name, phone, network })
        : await updateSubaccount({ code: vendor.subaccountCode, phone, network });
    if (!result.ok || (vendor.subaccountCode === "pending" && !result.code)) {
      return NextResponse.json(
        { error: result.message || "Paystack could not update your payout number." },
        { status: 502 }
      );
    }
    if (result.code) subaccountCode = result.code;
  }

  const updatedVendor = await updateVendorPayout(vendor.slug, {
    phone,
    network,
    subaccountCode,
  });
  return NextResponse.json({ ok: true, profile: toProfile(updatedVendor) });
});

import { NextResponse } from "next/server";
import { safe } from "@/lib/http";
import { authVendor, checkPin } from "@/lib/vendorAuth";
import { maskPhone, updateVendorPayout } from "@/lib/store";
import { NETWORKS, normalizePhone } from "@/lib/phone";
import { createSubaccount, updateSubaccount } from "@/lib/paystack";

function toProfile(vendor) {
  return {
    name: vendor.name,
    slug: vendor.slug,
    logo: vendor.logo,
    plan: vendor.plan,
    mustChangePin: vendor.pinMustChange,
    payoutMasked: maskPhone(vendor.payoutPhone),
    payoutNetwork: vendor.payoutNetwork,
    paystackConnected: vendor.subaccountCode !== "pending",
  };
}

export const GET = safe(async (request) => {
  const vendor = await authVendor(request);
  if (!vendor) {
    return NextResponse.json({ error: "Sign in again." }, { status: 401 });
  }
  return NextResponse.json({ ok: true, profile: toProfile(vendor) });
});

export const PATCH = safe(async (request) => {
  const vendor = await authVendor(request);
  if (!vendor) {
    return NextResponse.json({ error: "Sign in again." }, { status: 401 });
  }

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
  if (!checkPin(body?.pin, vendor.pinSalt, vendor.pinHash)) {
    return NextResponse.json({ error: "Wrong PIN." }, { status: 403 });
  }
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

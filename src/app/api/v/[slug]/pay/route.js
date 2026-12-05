import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import {
  createCustomerRequest,
  lockRequestForPayment,
  maskPhone,
  savePayment,
  toPublic,
  updateRequest,
  getVendor,
} from "@/lib/store";
import { chargeMobileMoney, mapChargeStatus, isTestMode } from "@/lib/paystack";
import { NETWORKS, normalizePhone } from "@/lib/phone";
import { validSlug } from "@/lib/vendorAuth";
import { safe } from "@/lib/http";

export const POST = safe(async (request, { params }) => {
  const { slug } = await params;
  if (!validSlug(slug)) {
    return NextResponse.json(
      { error: "This vendor card isn't recognised." },
      { status: 404 }
    );
  }

  const body = await request.json().catch(() => null);
  const rawAmount = body?.amount;
  const amount =
    typeof rawAmount === "number" && Number.isFinite(rawAmount)
      ? Math.round(rawAmount * 100) / 100
      : NaN;
  const phone = normalizePhone(body?.phone);
  const network = String(body?.network || "");

  if (!Number.isFinite(amount) || amount < 1 || amount > 5000) {
    return NextResponse.json(
      { error: "Enter an amount between GH₵1 and GH₵5,000." },
      { status: 400 }
    );
  }
  if (!phone) {
    return NextResponse.json(
      { error: "Enter a valid Ghana mobile number, like 0241234567." },
      { status: 400 }
    );
  }
  if (!NETWORKS[network]) {
    return NextResponse.json({ error: "Choose your MoMo network." }, { status: 400 });
  }

  const vendor = await getVendor(slug);
  if (!vendor) {
    return NextResponse.json(
      { error: "This vendor card isn't recognised." },
      { status: 404 }
    );
  }
  if (
    !isTestMode() &&
    (!vendor.subaccountCode || vendor.subaccountCode === "pending")
  ) {
    return NextResponse.json(
      { error: "This vendor isn't set up to receive payments yet." },
      { status: 409 }
    );
  }

  const sale = await createCustomerRequest(slug, amount);
  const reference = `sp_${randomUUID().replace(/-/g, "")}`;
  const locked = await lockRequestForPayment(sale.id, {
    reference,
    maskedPhone: maskPhone(phone),
  });
  if (!locked) {
    return NextResponse.json(
      { error: "This payment was just taken, or has expired. Ask the vendor to enter the amount again." },
      { status: 409 }
    );
  }

  let result;
  try {
    result = await chargeMobileMoney({
      reference,
      amount: sale.amount,
      phone,
      network,
      email: `${phone}@softpos.app`,
      subaccount: vendor.subaccountCode,
    });
  } catch (err) {
    await updateRequest(sale.id, { status: "open", reference: null });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }

  if (!result.ok) {
    await updateRequest(sale.id, { status: "open", reference: null });
    return NextResponse.json(
      { error: result.message || "Paystack could not start this payment." },
      { status: 502 }
    );
  }

  const mapped = mapChargeStatus(result.data?.status);
  const unsupported = mapped === "unsupported";
  const status = unsupported ? "failed" : mapped;
  const message = unsupported
    ? "This network asked for an extra step that Vendor Pay doesn't support yet."
    : result.data?.display_text || "";

  const payment = await savePayment({
    reference,
    requestId: sale.id,
    slug,
    vendorName: vendor.name,
    phone,
    network,
    amount: sale.amount,
    status,
    message,
  });

  if (status === "success") await updateRequest(sale.id, { status: "paid", message: "" });
  else if (status === "failed") {
    await updateRequest(sale.id, { status: "failed", message });
  }

  return NextResponse.json({
    ok: true,
    testMode: isTestMode(),
    payment: toPublic(payment),
  });
});

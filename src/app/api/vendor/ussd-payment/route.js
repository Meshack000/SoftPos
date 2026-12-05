import { NextResponse } from "next/server";
import { authVendor } from "@/lib/vendorAuth";
import {
  getRequest,
  createRequest,
  lockRequestForPayment,
  updateRequest,
  savePayment,
  maskPhone,
} from "@/lib/store";
import {
  chargeMobileMoney,
  createPaymentReference,
  isTestMode,
  mapChargeStatus,
} from "@/lib/paystack";
import { NETWORKS, normalizePhone } from "@/lib/phone";
import { safe } from "@/lib/http";

// The vendor requests a mobile-money payment for a customer.
export const POST = safe(async (request) => {
  const vendor = await authVendor(request);
  if (!vendor) {
    return NextResponse.json({ error: "Sign in again." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const { phone, amount, network } = body || {};

  // Validate phone
  const normalizedPhone = normalizePhone(phone);
  if (!normalizedPhone) {
    return NextResponse.json(
      { error: "Enter a valid Ghana mobile number, like 0241234567." },
      { status: 400 }
    );
  }
  if (!NETWORKS[network]) {
    return NextResponse.json({ error: "Choose your MoMo network." }, { status: 400 });
  }

  if (!amount || amount <= 0) {
    return NextResponse.json({ error: "Enter an amount above zero." }, { status: 400 });
  }

  // In live mode the vendor must have a real payout account, or the money
  // would land in the platform account. In test mode we let it through so
  // the payment flow can be tested before payouts are connected.
  if (
    !isTestMode() &&
    (!vendor.subaccountCode || vendor.subaccountCode === "pending")
  ) {
    return NextResponse.json(
      {
        error:
          "Connect a payout account before taking payments. Go to Profile → Payout details.",
      },
      { status: 409 }
    );
  }

  // Check if there's an existing pending request for this vendor
  if (vendor.currentRequestId) {
    const current = await getRequest(vendor.currentRequestId);
    if (current && current.status === "pending") {
      return NextResponse.json(
        { error: "A payment is already waiting for approval. Wait for it to finish." },
        { status: 409 }
      );
    }
  }

  // Create a new request
  const requestData = await createRequest(vendor.slug, amount);
  if (!requestData) {
    return NextResponse.json(
      { error: "Could not create this request. Try again." },
      { status: 500 }
    );
  }

  // Lock the request in one step so a double tap or two buyers can't charge twice
  const locked = await lockRequestForPayment(requestData.id, {
    reference: createPaymentReference(),
    maskedPhone: normalizedPhone,
  });

  if (!locked) {
    // Reset the request status if lock failed
    await updateRequest(requestData.id, { status: "open" });
    return NextResponse.json(
      { error: "This payment was just taken, or has expired. Ask the vendor to enter the amount again." },
      { status: 409 }
    );
  }

  // Start the mobile-money charge through Paystack.
  let result;
  try {
    result = await chargeMobileMoney({
      reference: locked.reference,
      amount: locked.amount,
      phone: normalizedPhone,
      network,
      // Paystack requires an email. We don't collect one, so we make a placeholder.
      email: `${normalizedPhone}@softpos.app`,
      subaccount: vendor.subaccountCode,
    });
  } catch (err) {
    // Reset request status on error
    await updateRequest(requestData.id, { status: "open" });
    return NextResponse.json({ error: err.message }, { status: 500 });
  }

  if (!result.ok) {
    await updateRequest(requestData.id, { status: "open", reference: null });
    const diagnostics = [
      `Paystack HTTP ${result.httpStatus ?? "unknown"}`,
      `API status ${result.apiStatus === null ? "unknown" : result.apiStatus}`,
      result.data?.status ? `charge status ${result.data.status}` : null,
      result.failureReason
        ? `provider reason: ${String(result.failureReason).replace(/[\r\n]/g, " ").slice(0, 200)}`
        : null,
    ]
      .filter(Boolean)
      .join("; ");
    return NextResponse.json(
      {
        error: `${result.message || "Paystack could not start this mobile-money payment."} (${diagnostics})`,
      },
      { status: 502 }
    );
  }

  const mapped = mapChargeStatus(result.data?.status);
  const unsupported = mapped === "unsupported";
  const status = unsupported ? "failed" : mapped;
  const message = unsupported
    ? "This network asked for an extra step that Vendor Pay doesn't support yet."
    : result.data?.display_text || "";

  // Save the payment
  const payment = await savePayment({
    reference: locked.reference,
    requestId: requestData.id,
    slug: vendor.slug,
    vendorName: vendor.name,
    phone: normalizedPhone,
    network,
    amount: locked.amount,
    status,
    message,
  });

  // If successful, update the request to paid; if failed, update to failed
  if (status === "success") {
    await updateRequest(requestData.id, { status: "paid", message: "" });
  } else if (status === "failed") {
    await updateRequest(requestData.id, { status: "failed", message });
  }

  return NextResponse.json({
    ok: true,
    testMode: payment.testMode,
    payment: {
      reference: payment.reference,
      status: payment.status,
      message: payment.message || "",
      amount: payment.amount,
      vendorName: payment.vendorName,
      network: payment.network,
      maskedPhone: maskPhone(normalizedPhone),
    },
    ussd: true,
  });
});
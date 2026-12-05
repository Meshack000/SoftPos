import { NextResponse } from "next/server";
import { safe } from "@/lib/http";
import { authVendor } from "@/lib/vendorAuth";
import { getTodayStats, listVendorPayments, maskPhone } from "@/lib/store";

export const GET = safe(async (request) => {
  const vendor = await authVendor(request);
  if (!vendor) {
    return NextResponse.json({ error: "Sign in again." }, { status: 401 });
  }

  const limit = vendor.plan === "premium" ? 100 : 10;
  const payments = await listVendorPayments(vendor.slug, limit);
  const items = payments.map((payment) => ({
    id: payment.reference,
    amount: payment.amount,
    status: payment.status,
    testMode: payment.testMode,
    network: payment.network,
    maskedPhone: maskPhone(payment.phone),
    createdAt: payment.createdAt,
    paidAt: payment.paidAt,
  }));

  return NextResponse.json({
    ok: true,
    today: await getTodayStats(vendor.slug),
    plan: vendor.plan,
    items,
  });
});

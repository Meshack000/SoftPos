import { NextResponse } from "next/server";
import { safe } from "@/lib/http";
import {
  completeReset,
  deleteSessionsForVendor,
  getResetRequest,
  updateVendorPin,
} from "@/lib/store";
import { hashPin, makePin } from "@/lib/vendorAuth";

export const POST = safe(async (request, { params }) => {
  const passcode = process.env.ADMIN_PASSCODE;
  if (!passcode || request.headers.get("x-admin-passcode") !== passcode) {
    return NextResponse.json({ error: "Wrong passcode." }, { status: 401 });
  }

  const { id } = await params;
  const reset = await getResetRequest(id);
  if (!reset || reset.status !== "pending") {
    return NextResponse.json({ error: "Reset request not found." }, { status: 404 });
  }

  const pin = makePin();
  const { salt, hash } = hashPin(pin);
  await updateVendorPin(reset.slug, {
    pinSalt: salt,
    pinHash: hash,
    mustChange: true,
  });
  await deleteSessionsForVendor(reset.slug);
  await completeReset(id);

  return NextResponse.json({ ok: true, slug: reset.slug, pin });
});

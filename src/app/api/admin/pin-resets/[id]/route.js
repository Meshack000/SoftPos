import { NextResponse } from "next/server";
import { safe } from "@/lib/http";
import {
  completeReset,
  deletePasskeysForVendor,
  deleteSessionsForVendor,
  getResetRequest,
  getVendor,
  updateVendorPassword,
} from "@/lib/store";
import { hashPin } from "@/lib/vendorAuth";
import { generateTempPassword } from "@/lib/credentials";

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
  const password = generateTempPassword();
  const auth = hashPin(password);
  await updateVendorPassword(reset.slug, { salt: auth.salt, hash: auth.hash });
  await deletePasskeysForVendor(reset.slug);
  await deleteSessionsForVendor(reset.slug);
  await completeReset(id);
  const vendor = await getVendor(reset.slug);
  return NextResponse.json({ ok: true, username: vendor?.username || "", password });
});

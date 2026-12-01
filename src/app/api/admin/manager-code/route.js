import { NextResponse } from "next/server";
import { safe } from "@/lib/http";
import { hashPin, makePin } from "@/lib/vendorAuth";
import { clearFailures, deleteSessionsForVendor, getVendor, updateManagerCode } from "@/lib/store";

export const POST = safe(async (request) => {
  if (request.headers.get("x-admin-passcode") !== process.env.ADMIN_PASSCODE) {
    return NextResponse.json({ error: "Wrong passcode." }, { status: 401 });
  }
  const body = await request.json().catch(() => null);
  const slug = String(body?.slug || "").trim();
  const vendor = await getVendor(slug);
  if (!vendor) {
    return NextResponse.json({ error: "Vendor not found." }, { status: 404 });
  }
  const code = makePin();
  const auth = hashPin(code);
  await updateManagerCode(slug, { salt: auth.salt, hash: auth.hash, mustChange: true });
  await deleteSessionsForVendor(slug);
  await clearFailures(slug, "manager");
  return NextResponse.json({ ok: true, slug, name: vendor.name, code });
});

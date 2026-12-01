import { NextResponse } from "next/server";
import { safe } from "@/lib/http";
import { clearFailures, deletePasskeysForVendor, deleteSessionsForVendor, getVendorByLogin, clearManager } from "@/lib/store";

export const POST = safe(async (request) => {
  if (request.headers.get("x-admin-passcode") !== process.env.ADMIN_PASSCODE) {
    return NextResponse.json({ error: "Wrong passcode." }, { status: 401 });
  }
  const body = await request.json().catch(() => null);
  const username = String(body?.username || "").trim();
  const vendor = await getVendorByLogin(username);
  if (!vendor) {
    return NextResponse.json({ error: "Vendor not found." }, { status: 404 });
  }
  await clearManager(vendor.slug);
  await deletePasskeysForVendor(vendor.slug);
  await deleteSessionsForVendor(vendor.slug);
  await clearFailures(vendor.slug, "manager");
  return NextResponse.json({ ok: true, name: vendor.name, username: vendor.username });
});

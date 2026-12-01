import { NextResponse } from "next/server";
import { safe } from "@/lib/http";
import { authManager, authSession, deny } from "@/lib/vendorAuth";
import { updateVendorLogo } from "@/lib/store";

export const PATCH = safe(async (request) => {
  const manager = await authManager(request);
  if (!manager) {
    const session = await authSession(request);
    return deny(session);
  }
  const vendor = manager.vendor;

  const body = await request.json().catch(() => null);
  const logo = body?.logo;
  const validPrefix =
    typeof logo === "string" &&
    [
      "data:image/jpeg;base64,",
      "data:image/png;base64,",
      "data:image/webp;base64,",
    ].some((prefix) => logo.startsWith(prefix));
  if (!validPrefix || logo.length >= 200000) {
    return NextResponse.json(
      { error: "Choose a smaller image." },
      { status: 400 }
    );
  }

  await updateVendorLogo(vendor.slug, logo);
  return NextResponse.json({ ok: true, logo });
});

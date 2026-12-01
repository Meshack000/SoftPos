import { NextResponse } from "next/server";
import { safe } from "@/lib/http";
import { authManager, authSession, deny } from "@/lib/vendorAuth";
import { countPasskeys, deletePasskeysForVendor } from "@/lib/store";

export const GET = safe(async (request) => {
  const session = await authSession(request);
  if (!session) return deny(null);
  return NextResponse.json({ ok: true, count: await countPasskeys(session.vendor.slug) });
});

export const DELETE = safe(async (request) => {
  const manager = await authManager(request);
  if (!manager) {
    const session = await authSession(request);
    return deny(session);
  }
  await deletePasskeysForVendor(manager.vendor.slug);
  return NextResponse.json({ ok: true });
});

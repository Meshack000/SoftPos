import { NextResponse } from "next/server";
import { safe } from "@/lib/http";
import { authSession, deny } from "@/lib/vendorAuth";
import { countPasskeys, deletePasskeysForVendor } from "@/lib/store";

export const GET = safe(async (request) => {
  const session = await authSession(request);
  if (!session) return deny(null);
  return NextResponse.json({ ok: true, count: await countPasskeys(session.vendor.slug) });
});

export const DELETE = safe(async (request) => {
  const session = await authSession(request);
  if (!session) return deny(null);
  await deletePasskeysForVendor(session.vendor.slug);
  return NextResponse.json({ ok: true });
});

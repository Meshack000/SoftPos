import { NextResponse } from "next/server";
import { safe } from "@/lib/http";
import { deleteSession } from "@/lib/store";

export const POST = safe(async (request) => {
  const token = request.headers.get("x-vendor-token");
  if (token) await deleteSession(token);
  return NextResponse.json({ ok: true });
});
